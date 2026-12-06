/* src/components/Logs/ActivityAuditLogs.jsx */
import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import {
  ShieldCheck,
  Activity,
  User,
  Clock,
  FileText,
  RefreshCw,
  ChevronDown,
  ChevronUp,
  Copy,
  CheckCircle2,
  Globe,
  Hash,
  Loader2,
  Search,
  Layers,
  X
} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAcademy } from '@/context/AcademyContext';
import { toHumanValue } from './logs.config';

const SUPPORTED_LANGS = ['ar', 'en', 'fr', 'tr', 'ur', 'id'];

const WORD_TOKENS_AR = {
  test: 'فحص',
  activity: 'نشاط',
  activities: 'الأنشطة',
  audit: 'تدقيق',
  log: 'سجل',
  logs: 'السجلات',
  check: 'تحقق',
  verify: 'تأكيد',
  system: 'النظام',
  general: 'عام',
  user: 'مستخدم',
  users: 'المستخدمون',
  profile: 'الملف الشخصي',
  profiles: 'الملفات الشخصية',
  academy: 'الأكاديمية',
  academies: 'الأكاديميات',
  halaqa: 'الحلقة',
  halaqas: 'الحلقات',
  student: 'الطالب',
  students: 'الطلاب',
  teacher: 'المعلم',
  teachers: 'المعلمون',
  parent: 'ولي الأمر',
  parents: 'أولياء الأمور',
  attendance: 'الحضور والغياب',
  exam: 'الاختبار',
  exams: 'الاختبارات',
  payment: 'المدفوعات',
  payments: 'المدفوعات',
  report: 'التقرير',
  reports: 'التقارير',
  setting: 'الإعدادات',
  settings: 'الإعدادات',
  role: 'الدور',
  roles: 'الأدوار',
  permission: 'الصلاحية',
  permissions: 'الصلاحيات',
  login: 'تسجيل دخول',
  logout: 'تسجيل خروج',
  create: 'إنشاء',
  created: 'تم إنشاء',
  add: 'إضافة',
  added: 'تمت إضافة',
  update: 'تحديث',
  updated: 'تم تحديث',
  edit: 'تعديل',
  edited: 'تم تعديل',
  delete: 'حذف',
  deleted: 'تم حذف',
  archive: 'أرشفة',
  archived: 'تمت أرشفة',
  restore: 'استعادة',
  restored: 'تمت استعادة',
  export: 'تصدير',
  exported: 'تم تصدير',
  import: 'استيراد',
  imported: 'تم استيراد',
  send: 'إرسال',
  sent: 'تم إرسال',
  notification: 'الإشعارات',
  notifications: 'الإشعارات',
  note: 'ملاحظة',
  notes: 'الملاحظات',
  reason: 'السبب',
  status: 'الحالة',
  type: 'النوع',
  id: 'المعرف',
  name: 'الاسم',
  title: 'العنوان',
  description: 'الوصف',
  message: 'الرسالة',
  date: 'التاريخ',
  time: 'الوقت',
  amount: 'المبلغ',
  count: 'العدد',
  ip: 'عنوان الشبكة',
  device: 'الجهاز',
  browser: 'المتصفح',
  source: 'المصدر',
  target: 'الهدف',
  details: 'التفاصيل',
};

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

const humanizeTokenDynamic = (rawKey, t, currentLang, safeT) => {
  const clean = String(rawKey || '').trim();
  if (!clean) return '';

  const parts = clean
    .replace(/([a-z])([A-Z])/g, '$1_$2')
    .replace(/[^a-zA-Z0-9\u0600-\u06FF]+/g, '_')
    .split('_')
    .map((p) => p.trim().toLowerCase())
    .filter(Boolean);

  if (parts.length === 0) return toHumanValue(clean, t, currentLang);

  if (currentLang === 'ar') {
    const mapped = parts.map((part) => WORD_TOKENS_AR[part] || part);
    const hasArabic = mapped.some((w) => /[\u0600-\u06FF]/.test(w));
    if (hasArabic) {
      return mapped.join(' ');
    }
  }

  return toHumanValue(clean, t, currentLang);
};

export default function ActivityAuditLogs({
  logs: externalLogs,
  session,
  userRole,
  isRtl: propIsRtl
}) {
  const { t, i18n } = useTranslation();
  const academyContext = useAcademy() || {};
  const academyId = academyContext.academyId || academyContext.academy?.id || null;

  const currentLang = useMemo(() => {
    const rawLang = String(i18n?.language || 'ar').toLowerCase().split('-')[0];
    return SUPPORTED_LANGS.includes(rawLang) ? rawLang : 'ar';
  }, [i18n?.language]);

  const isRtl = useMemo(() => {
    if (typeof propIsRtl === 'boolean') return propIsRtl;
    if (typeof i18n?.dir === 'function') {
      return i18n.dir(currentLang) === 'rtl';
    }
    return ['ar', 'ur'].includes(currentLang);
  }, [propIsRtl, i18n, currentLang]);

  const [fetchedLogs, setFetchedLogs] = useState([]);
  const [loading, setLoading] = useState(!Array.isArray(externalLogs));
  const [expandedLogId, setExpandedLogId] = useState(null);
  const [copiedId, setCopiedId] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedEntity, setSelectedEntity] = useState('ALL');

  const safeT = useCallback(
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

  const extractLocalized = useCallback(
    (val) => {
      if (val === null || val === undefined) return '';
      if (typeof val === 'string') {
        const parsed = parseJsonSafe(val);
        if (parsed && typeof parsed === 'object') {
          return extractLocalized(parsed);
        }
        return val.trim();
      }
      if (typeof val === 'number' || typeof val === 'boolean') return String(val);
      if (typeof val === 'object') {
        const order = [currentLang, ...SUPPORTED_LANGS.filter((l) => l !== currentLang)];
        for (const code of order) {
          if (typeof val[code] === 'string' && val[code].trim() !== '') {
            return val[code].trim();
          }
        }
        for (const namedKey of ['full_name', 'name', 'title', 'label', 'text']) {
          if (val[namedKey]) {
            const nested = extractLocalized(val[namedKey]);
            if (nested) return nested;
          }
        }
        const anyStr = Object.values(val).find(
          (v) => typeof v === 'string' && v.trim() !== ''
        );
        return anyStr ? anyStr.trim() : '';
      }
      return String(val);
    },
    [currentLang]
  );

  const enrichSingleLog = useCallback(async (rawLog) => {
    if (!rawLog) return null;
    let profileData = rawLog.profiles || null;
    let academyData = rawLog.academies || null;

    try {
      const tasks = [];
      if (rawLog.user_id && !profileData) {
        tasks.push(
          supabase
            .from('profiles')
            .select('id, full_name, role')
            .eq('id', rawLog.user_id)
            .maybeSingle()
            .then(({ data }) => {
              profileData = data || null;
            })
        );
      }
      if (rawLog.academy_id && !academyData) {
        tasks.push(
          supabase
            .from('academies')
            .select('id, name')
            .eq('id', rawLog.academy_id)
            .maybeSingle()
            .then(({ data }) => {
              academyData = data || null;
            })
        );
      }
      if (tasks.length > 0) {
        await Promise.allSettled(tasks);
      }
    } catch {
      // تجاهل أخطاء الإثراء الفرعية
    }

    return {
      ...rawLog,
      metadata: parseJsonSafe(rawLog.metadata) || {},
      profiles: profileData,
      academies: academyData,
    };
  }, []);

  const fetchActivityLogs = useCallback(async () => {
    setLoading(true);
    try {
      let query = supabase
        .from('activity_logs')
        .select(`
          id,
          academy_id,
          user_id,
          action,
          entity_type,
          entity_id,
          ip_address,
          created_at,
          metadata,
          academies:academy_id ( id, name ),
          profiles:user_id ( id, full_name, role )
        `)
        .order('created_at', { ascending: false })
        .limit(150);

      const effectiveRole = String(
        userRole || session?.user?.user_metadata?.role || ''
      ).toLowerCase();

      if (academyId && effectiveRole !== 'super_admin') {
        query = query.eq('academy_id', academyId);
      }

      const { data, error } = await query;
      if (error) throw error;

      const normalized = (Array.isArray(data) ? data : []).map((row) => ({
        ...row,
        metadata: parseJsonSafe(row.metadata) || {},
      }));
      setFetchedLogs(normalized);
    } catch (err) {
      console.error('Fetch activity_logs error:', err);
      setFetchedLogs([]);
    } finally {
      setLoading(false);
    }
  }, [academyId, userRole, session?.user?.user_metadata?.role]);

  useEffect(() => {
    if (Array.isArray(externalLogs)) {
      setLoading(false);
      return;
    }

    let active = true;
    const guardTimer = setTimeout(() => {
      if (active) setLoading(false);
    }, 5000);

    fetchActivityLogs().finally(() => {
      clearTimeout(guardTimer);
    });

    const channel = supabase
      .channel(`activity_audit_logs_${academyId || 'all'}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'activity_logs' },
        async (payload) => {
          if (!active || !payload?.new) return;
          const incoming = payload.new;
          const effectiveRole = String(
            userRole || session?.user?.user_metadata?.role || ''
          ).toLowerCase();

          if (
            academyId &&
            effectiveRole !== 'super_admin' &&
            incoming.academy_id &&
            incoming.academy_id !== academyId
          ) {
            return;
          }

          const enriched = await enrichSingleLog(incoming);
          if (!active || !enriched) return;

          setFetchedLogs((prev) => {
            if (prev.some((item) => item.id === enriched.id)) return prev;
            return [enriched, ...prev];
          });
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
    externalLogs,
    academyId,
    userRole,
    session?.user?.user_metadata?.role,
    fetchActivityLogs,
    enrichSingleLog
  ]);

  const activeLogs = useMemo(() => {
    if (Array.isArray(externalLogs)) {
      return externalLogs.map((row) => ({
        ...row,
        metadata: parseJsonSafe(row?.metadata) || {},
      }));
    }
    return fetchedLogs;
  }, [externalLogs, fetchedLogs]);

  const resolveActor = useCallback(
    (log) => {
      const meta = log?.metadata && typeof log.metadata === 'object' ? log.metadata : {};
      const fromProfile =
        extractLocalized(log?.profiles?.full_name) || extractLocalized(log?.profiles?.name);
      const fromMeta =
        extractLocalized(meta.actor_name) || extractLocalized(meta.user_name);
      const directActor = extractLocalized(log?.actor_name);

      if (fromProfile) return fromProfile;
      if (directActor) return directActor;
      if (fromMeta) return fromMeta;
      if (log?.user_id) {
        return `${safeT('common.user', 'User')} (${String(log.user_id).slice(0, 6)})`;
      }
      return safeT('logs.systemUser', 'System');
    },
    [extractLocalized, safeT]
  );

  const resolveEntity = useCallback(
    (log) => {
      const meta = log?.metadata && typeof log.metadata === 'object' ? log.metadata : {};
      const rawEntity = String(
        log?.entity_type || log?.target_table || meta.entity_type || meta.table_name || ''
      ).trim();
      if (!rawEntity) return safeT('logs.generalEntity', 'General');

      const translatedKey = `entities.${rawEntity}`;
      const translatedTable = `tables.${rawEntity}`;
      const human = humanizeTokenDynamic(rawEntity, t, currentLang, safeT);

      const fromEntities = safeT(translatedKey, '');
      if (fromEntities && fromEntities !== translatedKey) return fromEntities;

      const fromTables = safeT(translatedTable, '');
      if (fromTables && fromTables !== translatedTable) return fromTables;

      return human;
    },
    [safeT, t, currentLang]
  );

  const resolveSentence = useCallback(
    (log) => {
      const meta = log?.metadata && typeof log.metadata === 'object' ? log.metadata : {};
      const direct =
        extractLocalized(log?.action_description) ||
        extractLocalized(meta.action_description) ||
        extractLocalized(meta.description) ||
        extractLocalized(meta.message);

      if (direct) return direct;

      const actor = resolveActor(log);
      const entity = resolveEntity(log);
      const rawAction = String(log?.action || '').trim();

      let actionText = safeT('logs.activityItem', 'Activity');
      if (rawAction) {
        const actionKey = `actions.${rawAction}`;
        const translatedAction = safeT(actionKey, '');
        actionText =
          translatedAction && translatedAction !== actionKey
            ? translatedAction
            : humanizeTokenDynamic(rawAction, t, currentLang, safeT);
      }

      return `${actor} • ${actionText} (${entity})`;
    },
    [extractLocalized, resolveActor, resolveEntity, safeT, currentLang, t]
  );

  const resolveMetaLabel = useCallback(
    (key) => {
      const cleanKey = String(key || '').trim();
      if (!cleanKey) return '';
      const metaKey = `logs.meta.${cleanKey}`;
      const translated = safeT(metaKey, '');
      if (translated && translated !== metaKey) return translated;
      return humanizeTokenDynamic(cleanKey, t, currentLang, safeT);
    },
    [safeT, t, currentLang]
  );

  const entityOptions = useMemo(() => {
    const map = new Map();
    activeLogs.forEach((log) => {
      const meta = log?.metadata && typeof log.metadata === 'object' ? log.metadata : {};
      const raw = String(
        log?.entity_type || log?.target_table || meta.entity_type || meta.table_name || ''
      ).trim();
      if (raw && !map.has(raw)) {
        map.set(raw, resolveEntity(log));
      }
    });
    return Array.from(map.entries()).map(([value, label]) => ({ value, label }));
  }, [activeLogs, resolveEntity]);

  const filteredLogs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return activeLogs.filter((log) => {
      const meta = log?.metadata && typeof log.metadata === 'object' ? log.metadata : {};
      const rawEntity = String(
        log?.entity_type || log?.target_table || meta.entity_type || meta.table_name || ''
      ).trim();

      if (selectedEntity !== 'ALL' && rawEntity !== selectedEntity) {
        return false;
      }

      if (!q) return true;
      const sentence = String(resolveSentence(log)).toLowerCase();
      const actor = String(resolveActor(log)).toLowerCase();
      const entity = String(resolveEntity(log)).toLowerCase();
      const metaStr = JSON.stringify(meta).toLowerCase();

      return (
        sentence.includes(q) ||
        actor.includes(q) ||
        entity.includes(q) ||
        metaStr.includes(q)
      );
    });
  }, [activeLogs, searchQuery, selectedEntity, resolveSentence, resolveActor, resolveEntity]);

  const formatTimestamp = useCallback(
    (ts) => {
      if (!ts) return '';
      try {
        return new Date(ts).toLocaleString(currentLang, {
          year: 'numeric',
          month: 'short',
          day: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
        });
      } catch {
        return String(ts);
      }
    },
    [currentLang]
  );

  const handleCopyJson = useCallback((e, log, rowKey) => {
    e.stopPropagation();
    try {
      navigator.clipboard?.writeText(JSON.stringify(log, null, 2));
      setCopiedId(rowKey);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      // تجاهل خطأ النسخ
    }
  }, []);

  return (
    <div
      dir={isRtl ? 'rtl' : 'ltr'}
      className="w-full bg-semantic-surfaceCard border border-semantic-borderCard rounded-2xl p-4 sm:p-5 shadow-2xl flex flex-col gap-3.5 text-start"
    >
      <div className="flex items-center justify-between border-b border-semantic-borderCard pb-3 gap-2 flex-wrap">
        <div className="flex items-center gap-2 min-w-0">
          <Activity className="w-5 h-5 text-semantic-actionPrimary shrink-0" />
          <h3 className="text-semantic-textPrimary font-bold text-sm sm:text-base truncate">
            {safeT('logs.activityAndAuditTitle', 'Activity & Audit Logs')}
          </h3>
        </div>

        <div className="flex items-center gap-2.5 text-xs text-semantic-textSecondary shrink-0">
          <div className="flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-semantic-success shrink-0" />
            <span>{safeT('logs.securityMonitorActive', 'Security Monitor')}</span>
          </div>
          {!Array.isArray(externalLogs) && (
            <button
              type="button"
              onClick={fetchActivityLogs}
              aria-label={safeT('common.refresh', 'Refresh')}
              title={safeT('common.refresh', 'Refresh')}
              className="p-1.5 rounded-lg bg-semantic-surfaceInput border border-semantic-borderInput text-semantic-textSecondary hover:text-semantic-textPrimary transition-colors cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        <div className="relative flex items-center">
          <Search
            className={`w-3.5 h-3.5 absolute ${
              isRtl ? 'right-3' : 'left-3'
            } text-semantic-textSecondary pointer-events-none`}
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={safeT('logs.activitySearchPlaceholder', 'Search...')}
            className={`w-full bg-semantic-surfaceInput border border-semantic-borderInput rounded-xl py-2 text-xs text-semantic-textPrimary placeholder:text-semantic-textSecondary focus:outline-none focus:border-semantic-actionPrimary ${
              isRtl ? 'pr-8 pl-8' : 'pl-8 pr-8'
            }`}
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label={safeT('common.clear', 'Clear')}
              className={`absolute ${
                isRtl ? 'left-2.5' : 'right-2.5'
              } text-semantic-textSecondary hover:text-semantic-textPrimary cursor-pointer`}
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="relative flex items-center">
          <Layers
            className={`w-3.5 h-3.5 absolute ${
              isRtl ? 'right-3' : 'left-3'
            } text-semantic-textSecondary pointer-events-none`}
          />
          <select
            value={selectedEntity}
            onChange={(e) => setSelectedEntity(e.target.value)}
            className={`w-full bg-semantic-surfaceInput border border-semantic-borderInput rounded-xl py-2 text-xs text-semantic-textPrimary focus:outline-none appearance-none cursor-pointer ${
              isRtl ? 'pr-8 pl-7' : 'pl-8 pr-7'
            }`}
          >
            <option value="ALL">
              {safeT('logs.allEntities', 'All')} ({filteredLogs.length})
            </option>
            {entityOptions.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
          <ChevronDown
            className={`w-3.5 h-3.5 absolute ${
              isRtl ? 'left-2.5' : 'right-2.5'
            } text-semantic-textSecondary pointer-events-none`}
          />
        </div>
      </div>

      <div className="flex flex-col gap-2 max-h-[460px] overflow-y-auto">
        {loading ? (
          <div className="text-center py-8 text-semantic-textSecondary text-xs sm:text-sm flex flex-col items-center gap-2">
            <Loader2 className="w-5 h-5 animate-spin text-semantic-actionPrimary" />
            <span>{safeT('logs.loading', 'Loading...')}</span>
          </div>
        ) : filteredLogs.length === 0 ? (
          <div className="text-center py-8 text-semantic-textSecondary text-xs sm:text-sm">
            {safeT('logs.noActivityLogs', 'No activity logs')}
          </div>
        ) : (
          filteredLogs.map((log, index) => {
            const rowKey = log?.id || log?.entity_id || `${log?.created_at || 'row'}-${index}`;
            const isExpanded = expandedLogId === rowKey;
            const formattedTime = formatTimestamp(log?.created_at);
            const actorName = resolveActor(log);
            const hasActorInSentence = String(resolveSentence(log)).includes(actorName);
            const metaEntries = Object.entries(log?.metadata || {}).filter(
              ([k, v]) =>
                v !== null &&
                v !== undefined &&
                v !== '' &&
                !['actor_name', 'user_name', 'action_description', 'description', 'message'].includes(k)
            );

            return (
              <div
                key={rowKey}
                className="rounded-xl bg-semantic-surfaceInput/60 border border-semantic-borderCard overflow-hidden"
              >
                <div
                  onClick={() => setExpandedLogId(isExpanded ? null : rowKey)}
                  className="p-3 flex items-center justify-between gap-2.5 cursor-pointer hover:bg-semantic-surfaceInput transition-colors"
                >
                  <div className="flex items-start gap-2.5 min-w-0">
                    <div className="p-2 rounded-lg bg-semantic-actionPrimary/10 text-semantic-actionPrimary mt-0.5 shrink-0">
                      <FileText className="w-4 h-4" />
                    </div>
                    <div className="flex flex-col gap-1 min-w-0">
                      <span className="text-xs sm:text-sm font-bold text-semantic-textPrimary leading-snug">
                        {resolveSentence(log)}
                      </span>
                      <div className="flex items-center flex-wrap gap-x-3 gap-y-1 text-[11px] text-semantic-textSecondary">
                        {!hasActorInSentence && actorName && (
                          <span className="flex items-center gap-1 whitespace-nowrap">
                            <User className="w-3 h-3 text-semantic-textMuted shrink-0" />
                            <span>{actorName}</span>
                          </span>
                        )}
                        {formattedTime && (
                          <span className="flex items-center gap-1 whitespace-nowrap">
                            <Clock className="w-3 h-3 text-semantic-textMuted shrink-0" />
                            <span>{formattedTime}</span>
                          </span>
                        )}
                        {log?.ip_address && (
                          <span className="flex items-center gap-1 font-mono whitespace-nowrap">
                            <Globe className="w-3 h-3 text-semantic-textMuted shrink-0" />
                            <span>{String(log.ip_address)}</span>
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span className="px-2.5 py-1 rounded-md text-[10px] font-bold bg-semantic-surfaceCard text-semantic-textSecondary border border-semantic-borderCard whitespace-nowrap">
                      {resolveEntity(log)}
                    </span>
                    {isExpanded ? (
                      <ChevronUp className="w-4 h-4 text-semantic-textSecondary" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-semantic-textSecondary" />
                    )}
                  </div>
                </div>

                {isExpanded && (
                  <div className="p-3 border-t border-semantic-borderCard bg-semantic-surfaceCard/90 space-y-2.5 text-xs">
                    <div className="flex items-center justify-between gap-2 flex-wrap text-[11px] text-semantic-textSecondary">
                      <div className="flex items-center gap-3 flex-wrap font-mono">
                        {log?.id && (
                          <span className="flex items-center gap-1">
                            <Hash className="w-3 h-3 text-semantic-textMuted" />
                            <span>{String(log.id).slice(0, 8)}</span>
                          </span>
                        )}
                        {log?.entity_id && (
                          <span>
                            {safeT('logs.entityId', 'ID')}: {String(log.entity_id).slice(0, 8)}
                          </span>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={(e) => handleCopyJson(e, log, rowKey)}
                        className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-semantic-surfaceInput border border-semantic-borderInput text-[10px] font-bold text-semantic-textSecondary hover:text-semantic-textPrimary cursor-pointer"
                      >
                        {copiedId === rowKey ? (
                          <>
                            <CheckCircle2 className="w-3 h-3 text-semantic-success" />
                            <span>{safeT('logs.copied', 'Copied')}</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3 h-3" />
                            <span>{safeT('logs.copyJson', 'JSON')}</span>
                          </>
                        )}
                      </button>
                    </div>

                    {metaEntries.length > 0 && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                        {metaEntries.map(([k, v]) => (
                          <div
                            key={k}
                            className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-semantic-surfaceInput border border-semantic-borderInput text-[11px]"
                          >
                            <span className="text-semantic-textSecondary truncate">
                              {resolveMetaLabel(k)}
                            </span>
                            <span className="text-semantic-textPrimary font-semibold truncate">
                              {toHumanValue(v, t, currentLang)}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
