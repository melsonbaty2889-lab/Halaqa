// src/components/Logs/RealtimeAudit.jsx
import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import {
  ShieldAlert,
  Search,
  RefreshCw,
  Code2,
  ChevronDown,
  ChevronUp,
  ChevronRight,
  ChevronLeft,
  Loader2,
  Users,
  Sparkles,
  Code,
  Copy,
  Filter,
  CheckCircle2
} from 'lucide-react';
import CustomDatePicker from '@/components/UI/CustomDatePicker';
import { supabase } from '@/lib/supabase';
import { useAcademy } from '@/context/AcademyContext';
import { UI } from '@/theme/styles';

import { SUPPORTED_LANGS } from './logs.config';
import OperationBadge from './OperationBadge';
import CompactDiffViewer from './CompactDiffViewer';

const parseJsonSafe = (val) => {
  if (!val) return null;
  if (typeof val === 'object') return val;
  if (typeof val === 'string') {
    const trimmed = val.trim();
    if (
      (trimmed.startsWith('{') && trimmed.endsWith('}')) ||
      (trimmed.startsWith('[') && trimmed.endsWith(']'))
    ) {
      try {
        return JSON.parse(trimmed);
      } catch {
        return null;
      }
    }
  }
  return null;
};

export default function RealtimeAudit({ session, userRole }) {
  const { t, i18n } = useTranslation();
  const academyContext = useAcademy() || {};
  const academyId = academyContext.academyId || academyContext.academy?.id || null;

  const currentLang = useMemo(() => {
    const rawLang = String(i18n?.language || 'ar').toLowerCase().split('-')[0];
    return SUPPORTED_LANGS.includes(rawLang) ? rawLang : 'ar';
  }, [i18n?.language]);

  const isRtl = useMemo(() => {
    if (typeof i18n?.dir === 'function') {
      return i18n.dir(currentLang) === 'rtl';
    }
    return ['ar', 'ur'].includes(currentLang);
  }, [i18n, currentLang]);

  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedOperation, setSelectedOperation] = useState('ALL');
  const [selectedUser, setSelectedUser] = useState('ALL');
  const [dateRange, setDateRange] = useState([null, null]);
  const [startDate, endDate] = dateRange;
  const [expandedLogId, setExpandedLogId] = useState(null);
  const [showRawJsonMap, setShowRawJsonMap] = useState({});

  const [isAdvancedMode, setIsAdvancedMode] = useState(false);
  const [onlyChanged, setOnlyChanged] = useState(true);

  const [toast, setToast] = useState(null);
  const showToast = useCallback((message, type = 'success') => {
    setToast({ message: String(message), type });
    setTimeout(() => setToast(null), 3500);
  }, []);

  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  const safeTranslate = useCallback(
    (key, fallback = '') => {
      if (typeof t !== 'function') return String(fallback || key || '');
      const res = t(key, { defaultValue: fallback || key });
      if (typeof res === 'object' && res !== null) {
        return (
          res[currentLang] ||
          res.ar ||
          res.en ||
          Object.values(res).find((v) => typeof v === 'string') ||
          String(fallback || key || '')
        );
      }
      return String(res || fallback || key || '');
    },
    [t, currentLang]
  );

  const parseName = useCallback(
    (rawName) => {
      if (!rawName) return null;
      if (typeof rawName === 'object' && rawName !== null) {
        const order = [currentLang, ...SUPPORTED_LANGS.filter((l) => l !== currentLang)];
        for (const code of order) {
          if (typeof rawName[code] === 'string' && rawName[code].trim() !== '') {
            return rawName[code].trim();
          }
        }
        const fallbackVal = Object.values(rawName).find(
          (v) => typeof v === 'string' && v.trim() !== ''
        );
        return fallbackVal ? fallbackVal.trim() : null;
      }
      if (typeof rawName === 'string') {
        const trimmed = rawName.trim();
        if (trimmed.startsWith('{') && trimmed.endsWith('}')) {
          const parsed = parseJsonSafe(trimmed);
          if (parsed && typeof parsed === 'object') {
            return parseName(parsed);
          }
        }
        return trimmed !== '' ? trimmed : null;
      }
      return null;
    },
    [currentLang]
  );

  const resolveLogAcademyId = useCallback((log) => {
    if (!log) return null;
    if (log.academy_id) return String(log.academy_id);
    const newObj = parseJsonSafe(log.new_data);
    if (newObj?.academy_id) return String(newObj.academy_id);
    const oldObj = parseJsonSafe(log.old_data);
    if (oldObj?.academy_id) return String(oldObj.academy_id);
    return null;
  }, []);

  const getProfileName = useCallback(
    (log) => {
      if (!log) return safeTranslate('logs.systemUser', 'النظام الآلي');

      const profile = log.profiles;
      const academyName =
        parseName(log.academies?.name) || parseName(profile?.academies?.name);

      if (profile && typeof profile === 'object') {
        const name = parseName(profile.full_name) || parseName(profile.name);

        if (profile.role === 'admin') {
          if (academyName) {
            return `${safeTranslate('roles.admin', 'مدير الأكاديمية')} ${academyName}`;
          }
          return safeTranslate('roles.admin', 'مدير الأكاديمية');
        }

        if (name) return name;

        switch (profile.role) {
          case 'super_admin':
            return safeTranslate('roles.super_admin', 'سوبر أدمن');
          case 'teacher':
            return safeTranslate('roles.teacher', 'معلم');
          case 'student':
            return safeTranslate('roles.student', 'طالب');
          case 'parent':
            return safeTranslate('roles.parent', 'ولي أمر');
          default:
            return safeTranslate('common.user', 'مستخدم');
        }
      }

      if (log.changed_by && typeof log.changed_by === 'string') {
        return `${safeTranslate('logs.supervisor', 'مشرف')} (${log.changed_by.substring(0, 6)})`;
      }

      return safeTranslate('logs.systemUser', 'النظام الآلي');
    },
    [parseName, safeTranslate]
  );

  const getTableName = useCallback(
    (tableName) => {
      if (!tableName) return '';
      if (typeof tableName !== 'string') return String(tableName);
      return safeTranslate(`tables.${tableName}`, tableName);
    },
    [safeTranslate]
  );

  const fetchAuditLogs = useCallback(async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('audit_logs')
        .select(`
          id,
          academy_id,
          table_name,
          record_id,
          old_data,
          new_data,
          operation,
          changed_by,
          created_at,
          ip_address,
          academies:academy_id ( id, name ),
          profiles:changed_by ( id, full_name, role )
        `)
        .order('created_at', { ascending: false })
        .limit(250);

      if (error) throw error;

      const rows = Array.isArray(data) ? data : [];
      const effectiveRole = String(
        userRole || session?.user?.user_metadata?.role || ''
      ).toLowerCase();

      const scopedRows =
        academyId && effectiveRole !== 'super_admin'
          ? rows.filter((row) => {
              const rowAcademyId = resolveLogAcademyId(row);
              return !rowAcademyId || rowAcademyId === String(academyId);
            })
          : rows;

      setLogs(scopedRows);
    } catch (err) {
      console.error('Fetch audit_logs error:', err);
      showToast(
        err?.message || safeTranslate('logs.fetchError', 'حدث خطأ أثناء جلب البيانات'),
        'error'
      );
      setLogs([]);
    } finally {
      setLoading(false);
    }
  }, [
    academyId,
    userRole,
    session?.user?.user_metadata?.role,
    resolveLogAcademyId,
    safeTranslate,
    showToast
  ]);

  useEffect(() => {
    let active = true;
    const guardTimer = setTimeout(() => {
      if (active) setLoading(false);
    }, 5000);

    fetchAuditLogs().finally(() => {
      clearTimeout(guardTimer);
    });

    const channel = supabase
      .channel(`realtime_audit_changes_${academyId || 'all'}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'audit_logs' },
        (payload) => {
          if (!active || !payload?.new) return;
          const incoming = payload.new;
          const incomingAcademyId = resolveLogAcademyId(incoming);
          const effectiveRole = String(
            userRole || session?.user?.user_metadata?.role || ''
          ).toLowerCase();

          if (
            academyId &&
            effectiveRole !== 'super_admin' &&
            incomingAcademyId &&
            incomingAcademyId !== String(academyId)
          ) {
            return;
          }

          setLogs((prev) => {
            if (prev.some((item) => item.id === incoming.id)) return prev;
            return [incoming, ...prev];
          });
          showToast(
            `${safeTranslate('logs.realtime', 'مباشر')}: ${safeTranslate('logs.title', 'سجل العمليات')}`,
            'success'
          );
        }
      )
      .subscribe();

    return () => {
      active = false;
      clearTimeout(guardTimer);
      if (channel && typeof supabase.removeChannel === 'function') {
        supabase.removeChannel(channel);
      }
    };
  }, [
    academyId,
    userRole,
    session?.user?.user_metadata?.role,
    fetchAuditLogs,
    resolveLogAcademyId,
    safeTranslate,
    showToast
  ]);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, selectedOperation, selectedUser, startDate, endDate]);

  const stats = useMemo(() => {
    const today = new Date().toISOString().split('T')[0];
    const todayLogs = logs.filter(
      (l) => l.created_at && String(l.created_at).startsWith(today)
    );
    return {
      todayTotal: todayLogs.length,
      inserts: todayLogs.filter((l) => l.operation === 'INSERT').length,
      updates: todayLogs.filter((l) => l.operation === 'UPDATE').length,
      deletes: todayLogs.filter((l) => l.operation === 'DELETE').length
    };
  }, [logs]);

  const uniqueUsers = useMemo(() => {
    const userMap = new Map();
    logs.forEach((log) => {
      if (log.changed_by) {
        const name = getProfileName(log);
        userMap.set(String(log.changed_by), String(name));
      }
    });
    return Array.from(userMap.entries()).map(([id, name]) => ({ id, name }));
  }, [logs, getProfileName]);

  const filteredLogs = useMemo(() => {
    const q = searchTerm.toLowerCase().trim();
    return logs.filter((log) => {
      const tableName = String(log.table_name || '');
      const translatedTable = getTableName(tableName);
      const userName = String(getProfileName(log));

      const matchesSearch =
        !q ||
        translatedTable.toLowerCase().includes(q) ||
        tableName.toLowerCase().includes(q) ||
        userName.toLowerCase().includes(q);

      const matchesOp = selectedOperation === 'ALL' || log.operation === selectedOperation;
      const matchesUser =
        selectedUser === 'ALL' || String(log.changed_by || '') === String(selectedUser);

      let matchesDate = true;
      if (startDate && endDate && log.created_at) {
        const logDate = new Date(log.created_at);
        const start = new Date(startDate);
        start.setHours(0, 0, 0, 0);
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        matchesDate = logDate >= start && logDate <= end;
      }

      return matchesSearch && matchesOp && matchesUser && matchesDate;
    });
  }, [logs, searchTerm, selectedOperation, selectedUser, startDate, endDate, getTableName, getProfileName]);

  const totalPages = Math.ceil(filteredLogs.length / itemsPerPage) || 1;
  const paginatedLogs = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return filteredLogs.slice(start, start + itemsPerPage);
  }, [filteredLogs, currentPage]);

  const formatHumanActionSentence = useCallback(
    (log) => {
      const userName = getProfileName(log);
      const tableName = getTableName(log.table_name);

      const newObj = parseJsonSafe(log.new_data);
      const oldObj = parseJsonSafe(log.old_data);

      const getTitle = (obj) => {
        if (!obj || typeof obj !== 'object') return '';
        return (
          parseName(obj.full_name) ||
          parseName(obj.name) ||
          parseName(obj.title) ||
          ''
        );
      };

      const entityTitle = getTitle(newObj) || getTitle(oldObj);
      const entityText = entityTitle ? ` (${entityTitle})` : '';

      if (log.operation === 'INSERT') {
        return (
          <span>
            {safeTranslate('logs.sentence.insertPrefix', 'قام')}{' '}
            <strong className="text-semantic-textPrimary font-semibold">{userName}</strong>{' '}
            {safeTranslate('logs.sentence.insertBody', 'بإضافة سجل جديد في')}{' '}
            <strong className="text-semantic-actionPrimary">{tableName}</strong>
            {entityText}
          </span>
        );
      }
      if (log.operation === 'UPDATE') {
        return (
          <span>
            {safeTranslate('logs.sentence.updatePrefix', 'قام')}{' '}
            <strong className="text-semantic-textPrimary font-semibold">{userName}</strong>{' '}
            {safeTranslate('logs.sentence.updateBody', 'بتحديث')}{' '}
            <strong className="text-semantic-actionPrimary">{tableName}</strong>
            {entityText}
          </span>
        );
      }
      if (log.operation === 'DELETE') {
        return (
          <span>
            {safeTranslate('logs.sentence.deletePrefix', 'قام')}{' '}
            <strong className="text-semantic-textPrimary font-semibold">{userName}</strong>{' '}
            {safeTranslate('logs.sentence.deleteBody', 'بحذف عنصر من')}{' '}
            <strong className="text-semantic-danger">{tableName}</strong>
            {entityText}
          </span>
        );
      }
      return `${log.operation || ''} - ${tableName}`;
    },
    [getProfileName, getTableName, parseName, safeTranslate]
  );

  const normalizedLogForDiff = useCallback((log) => {
    return {
      ...log,
      old_data: parseJsonSafe(log.old_data),
      new_data: parseJsonSafe(log.new_data)
    };
  }, []);

  return (
    <div
      dir={isRtl ? 'rtl' : 'ltr'}
      className="min-h-screen p-2.5 sm:p-6 bg-transparent text-semantic-textPrimary select-none relative space-y-3 sm:space-y-4"
    >
      {toast && (
        <div
          className={`fixed bottom-4 left-4 z-50 flex items-center gap-2 px-4 py-3 rounded-xl shadow-2xl bg-semantic-surfaceCard border text-xs font-medium text-semantic-textPrimary backdrop-blur-md ${
            toast.type === 'error'
              ? 'border-semantic-danger/40'
              : 'border-semantic-actionPrimary/40'
          }`}
        >
          <CheckCircle2
            size={15}
            className={
              toast.type === 'error' ? 'text-semantic-danger' : 'text-semantic-actionPrimary'
            }
          />
          <span>{toast.message}</span>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col gap-3 pb-3 border-b border-semantic-borderCard">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-semantic-actionPrimary/10 text-semantic-actionPrimary border border-semantic-actionPrimary/20 shadow-[0_0_12px_var(--color-action-primary-glow)]">
              <ShieldAlert size={20} />
            </div>
            <div>
              <h1 className={UI.title}>
                {safeTranslate('logs.title', 'سجل العمليات المباشر')}
              </h1>
              <p className={`${UI.subtitle} text-[11px] hidden sm:block`}>
                {safeTranslate('logs.subtitle', 'متابعة التغييرات في الأكاديمية لحظة بلحظة')}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={fetchAuditLogs}
              aria-label={safeTranslate('common.refresh', 'تحديث')}
              title={safeTranslate('common.refresh', 'تحديث')}
              className="p-2 rounded-xl bg-semantic-surfaceInput border border-semantic-borderInput text-semantic-textSecondary hover:text-semantic-textPrimary transition-all cursor-pointer"
            >
              <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
            </button>
          </div>
        </div>

        {/* View Switcher */}
        <div className="grid grid-cols-2 gap-1 bg-semantic-surfaceCard p-1 rounded-xl border border-semantic-borderCard backdrop-blur-md">
          <button
            type="button"
            onClick={() => setIsAdvancedMode(false)}
            className={`py-1.5 sm:py-2 text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
              !isAdvancedMode
                ? 'bg-semantic-actionPrimary text-semantic-textPrimary shadow-[0_0_12px_var(--color-action-primary-glow)]'
                : 'text-semantic-textSecondary hover:text-semantic-textPrimary'
            }`}
          >
            <Sparkles size={14} />
            <span>{safeTranslate('logs.managerMode', 'وضع المدير (مبسط)')}</span>
          </button>
          <button
            type="button"
            onClick={() => setIsAdvancedMode(true)}
            className={`py-1.5 sm:py-2 text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
              isAdvancedMode
                ? 'bg-semantic-actionPrimary text-semantic-textPrimary shadow-[0_0_12px_var(--color-action-primary-glow)]'
                : 'text-semantic-textSecondary hover:text-semantic-textPrimary'
            }`}
          >
            <Code size={14} />
            <span>{safeTranslate('logs.developerMode', 'وضع المطور (متقدم)')}</span>
          </button>
        </div>
      </div>

      {/* Stats Section */}
      <div className="grid grid-cols-3 gap-2">
        <button
          type="button"
          onClick={() => setSelectedOperation('ALL')}
          className={`p-2.5 sm:p-3 rounded-xl border text-start transition-all cursor-pointer ${
            selectedOperation === 'ALL'
              ? 'bg-semantic-surfaceCard border-semantic-actionPrimary shadow-[0_0_12px_var(--color-action-primary-glow)]'
              : 'bg-semantic-surfaceCard border-semantic-borderCard'
          }`}
        >
          <span className="text-[10px] sm:text-xs text-semantic-textSecondary block truncate">
            {safeTranslate('logs.todayTotal', 'إجمالي اليوم')}
          </span>
          <span className="text-sm sm:text-xl font-black text-semantic-textPrimary">
            {stats.todayTotal}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setSelectedOperation('UPDATE')}
          className={`p-2.5 sm:p-3 rounded-xl border text-start transition-all cursor-pointer ${
            selectedOperation === 'UPDATE' || selectedOperation === 'INSERT'
              ? 'bg-semantic-surfaceCard border-semantic-actionPrimary shadow-[0_0_12px_var(--color-action-primary-glow)]'
              : 'bg-semantic-surfaceCard border-semantic-borderCard'
          }`}
        >
          <span className="text-[10px] sm:text-xs text-semantic-textSecondary block truncate">
            {safeTranslate('logs.todayModifications', 'تعديلات اليوم')}
          </span>
          <span className="text-sm sm:text-xl font-black text-semantic-textPrimary">
            {stats.inserts + stats.updates}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setSelectedOperation('DELETE')}
          className={`p-2.5 sm:p-3 rounded-xl border text-start transition-all cursor-pointer ${
            selectedOperation === 'DELETE'
              ? 'bg-semantic-surfaceCard border-semantic-danger/50 shadow-[0_0_12px_var(--color-danger-bg)]'
              : 'bg-semantic-surfaceCard border-semantic-borderCard'
          }`}
        >
          <span className="text-[10px] sm:text-xs text-semantic-textSecondary block truncate">
            {safeTranslate('logs.todayDeletes', 'حذف اليوم')}
          </span>
          <span className="text-sm sm:text-xl font-black text-semantic-danger">
            {stats.deletes}
          </span>
        </button>
      </div>

      {/* Filters Bar */}
      <div className="p-3 rounded-xl bg-semantic-surfaceCard border border-semantic-borderCard backdrop-blur-md space-y-2.5 relative z-20">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <div className="relative flex items-center">
            <Search
              size={14}
              className={`absolute ${
                isRtl ? 'right-3' : 'left-3'
              } text-semantic-textSecondary pointer-events-none`}
            />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder={safeTranslate(
                'logs.searchPlaceholder',
                'بحث باسم القسم، الطالب، أو المشرف...'
              )}
              className={`w-full bg-semantic-surfaceInput border border-semantic-borderInput rounded-xl py-2 text-xs text-semantic-textPrimary placeholder:text-semantic-textSecondary focus:outline-none focus:border-semantic-actionPrimary ${
                isRtl ? 'pr-9 pl-3' : 'pl-9 pr-3'
              }`}
            />
          </div>

          <div className="relative flex items-center">
            <Users
              size={14}
              className={`absolute ${
                isRtl ? 'right-3' : 'left-3'
              } text-semantic-textSecondary pointer-events-none`}
            />
            <select
              value={selectedUser}
              onChange={(e) => setSelectedUser(e.target.value)}
              className={`w-full bg-semantic-surfaceInput border border-semantic-borderInput rounded-xl py-2 text-xs text-semantic-textPrimary focus:outline-none appearance-none cursor-pointer ${
                isRtl ? 'pr-9 pl-7' : 'pl-9 pr-7'
              }`}
            >
              <option value="ALL">
                {safeTranslate('logs.allUsers', 'جميع المشرفين')} ({uniqueUsers.length})
              </option>
              {uniqueUsers.map((u) => (
                <option key={String(u.id)} value={String(u.id)}>
                  {String(u.name)}
                </option>
              ))}
            </select>
            <ChevronDown
              size={13}
              className={`absolute ${
                isRtl ? 'left-3' : 'right-3'
              } text-semantic-textSecondary pointer-events-none`}
            />
          </div>
        </div>

        <div className="relative z-30">
          <CustomDatePicker
            selectsRange={true}
            startDate={startDate}
            endDate={endDate}
            onChange={(update) => setDateRange(update)}
            placeholderText={safeTranslate('logs.dateRangePlaceholder', 'اختر نطاق التاريخ...')}
            isArabic={isRtl}
            className="w-full bg-semantic-surfaceInput border border-semantic-borderInput text-xs text-semantic-textPrimary rounded-xl py-2 px-3 focus:outline-none"
          />
        </div>

        {/* Operations & Filter Toggles */}
        <div className="flex items-center justify-between gap-1.5 overflow-x-auto scrollbar-none pt-1">
          <div className="flex items-center gap-1.5">
            {[
              { id: 'ALL', label: safeTranslate('logs.allOps', 'الكل') },
              { id: 'INSERT', label: safeTranslate('logs.insertOp', 'إضافة') },
              { id: 'UPDATE', label: safeTranslate('logs.updateOp', 'تعديل') },
              { id: 'DELETE', label: safeTranslate('logs.deleteOp', 'حذف') }
            ].map((op) => (
              <button
                key={op.id}
                type="button"
                onClick={() => setSelectedOperation(op.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
                  selectedOperation === op.id
                    ? 'bg-semantic-actionPrimary text-semantic-textPrimary font-bold shadow-[0_0_10px_var(--color-action-primary-glow)]'
                    : 'bg-semantic-surfaceInput text-semantic-textSecondary border border-semantic-borderInput hover:text-semantic-textPrimary'
                }`}
              >
                {op.label}
              </button>
            ))}
          </div>

          {!isAdvancedMode && (
            <button
              type="button"
              onClick={() => setOnlyChanged(!onlyChanged)}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all flex items-center gap-1.5 cursor-pointer ${
                onlyChanged
                  ? 'bg-semantic-actionPrimary/10 text-semantic-actionPrimary border border-semantic-actionPrimary/30'
                  : 'bg-semantic-surfaceInput text-semantic-textSecondary border border-semantic-borderInput'
              }`}
            >
              <Filter size={12} />
              <span>
                {onlyChanged
                  ? safeTranslate('logs.hideUnchanged', 'الحقول المعدلة فقط')
                  : safeTranslate('logs.showUnchanged', 'جميع الحقول')}
              </span>
            </button>
          )}
        </div>
      </div>

      {/* Feed Area */}
      <div className="space-y-2 relative z-10">
        {loading ? (
          <div className="p-12 text-center text-xs text-semantic-textSecondary bg-semantic-surfaceCard rounded-xl border border-semantic-borderCard flex flex-col items-center gap-3">
            <Loader2 size={24} className="animate-spin text-semantic-actionPrimary" />
            <span>{safeTranslate('logs.loading', 'جاري تحميل البيانات...')}</span>
          </div>
        ) : paginatedLogs.length === 0 ? (
          <div className="p-8 text-center text-xs text-semantic-textSecondary bg-semantic-surfaceCard rounded-xl border border-dashed border-semantic-borderCard">
            {safeTranslate('logs.noLogs', 'لا توجد سجلات تطابق خيارات البحث الحالية')}
          </div>
        ) : (
          paginatedLogs.map((log) => {
            const isExpanded = expandedLogId === log.id;
            const showRaw = Boolean(showRawJsonMap[log.id]);
            const normalizedRow = normalizedLogForDiff(log);

            return (
              <div
                key={log.id}
                className="rounded-xl bg-semantic-surfaceCard border border-semantic-borderCard overflow-hidden shadow-sm backdrop-blur-md"
              >
                <div
                  onClick={() => setExpandedLogId(isExpanded ? null : log.id)}
                  className="p-3 sm:p-3.5 flex items-center justify-between gap-3 cursor-pointer hover:bg-semantic-surfaceInput/50 transition-colors"
                >
                  <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                    <OperationBadge operation={log.operation} t={t} />
                    <div className="truncate">
                      <div className="text-xs sm:text-sm text-semantic-textPrimary truncate">
                        {formatHumanActionSentence(log)}
                      </div>
                      <div className="flex items-center gap-2 text-[10px] sm:text-xs text-semantic-textSecondary mt-0.5">
                        <span className="font-mono">
                          {log.created_at
                            ? new Date(log.created_at).toLocaleTimeString(currentLang, {
                                hour: '2-digit',
                                minute: '2-digit'
                              })
                            : ''}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {isExpanded ? (
                      <ChevronUp size={18} className="text-semantic-textSecondary" />
                    ) : (
                      <ChevronDown size={18} className="text-semantic-textSecondary" />
                    )}
                  </div>
                </div>

                {isExpanded && (
                  <div className="p-3.5 border-t border-semantic-borderCard bg-semantic-surfaceInput space-y-3">
                    <div className="flex items-center justify-between border-b border-semantic-borderCard pb-2 gap-2 flex-wrap">
                      <span className="text-[10px] text-semantic-textSecondary font-mono">
                        ID: #{log.id}
                      </span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setShowRawJsonMap((prev) => ({ ...prev, [log.id]: !prev[log.id] }));
                        }}
                        className="text-[10px] font-bold text-semantic-textSecondary hover:text-semantic-textPrimary flex items-center gap-1 bg-semantic-surfaceCard px-2 py-1 rounded-lg border border-semantic-borderCard cursor-pointer"
                      >
                        <Code2 size={12} />
                        <span>
                          {showRaw
                            ? safeTranslate('logs.showFormatted', 'عرض التنسيق المنسق')
                            : safeTranslate('logs.showRaw', 'عرض JSON الخام')}
                        </span>
                      </button>
                    </div>

                    {showRaw ? (
                      <div className="relative bg-semantic-surfaceInput/90 backdrop-blur-md p-3 rounded-xl border border-semantic-borderInput font-mono text-[11px] overflow-x-auto text-semantic-actionPrimary dir-ltr">
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard?.writeText(JSON.stringify(log, null, 2));
                            showToast(
                              safeTranslate('logs.copied', 'تم نسخ كود JSON'),
                              'success'
                            );
                          }}
                          className="absolute top-2 right-2 p-1.5 rounded-lg bg-semantic-surfaceInput text-semantic-textSecondary hover:text-semantic-textPrimary cursor-pointer"
                        >
                          <Copy size={13} />
                        </button>
                        <pre>{JSON.stringify(log, null, 2)}</pre>
                      </div>
                    ) : (
                      <CompactDiffViewer
                        log={normalizedRow}
                        isAdvancedMode={isAdvancedMode}
                        onlyChanged={onlyChanged}
                        t={t}
                      />
                    )}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Pagination */}
      {!loading && filteredLogs.length > 0 && (
        <div className="p-3 rounded-xl bg-semantic-surfaceCard border border-semantic-borderCard backdrop-blur-md flex items-center justify-between text-xs text-semantic-textSecondary relative z-10">
          <span>
            {safeTranslate('logs.page', 'صفحة')} {currentPage}{' '}
            {safeTranslate('logs.of', 'من')} {totalPages}
          </span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setCurrentPage((p) => Math.max(p - 1, 1))}
              disabled={currentPage === 1}
              className="p-1.5 rounded-lg bg-semantic-surfaceInput text-semantic-textPrimary disabled:opacity-30 hover:bg-semantic-borderInput cursor-pointer"
            >
              {isRtl ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
            </button>
            <button
              type="button"
              onClick={() => setCurrentPage((p) => Math.min(p + 1, totalPages))}
              disabled={currentPage === totalPages}
              className="p-1.5 rounded-lg bg-semantic-surfaceInput text-semantic-textPrimary disabled:opacity-30 hover:bg-semantic-borderInput cursor-pointer"
            >
              {isRtl ? <ChevronLeft size={16} /> : <ChevronRight size={16} />}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
