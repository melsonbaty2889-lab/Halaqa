/* src/components/Logs/ActivityAuditLogs.jsx */
import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Activity,
  Clock,
  RefreshCw,
  ChevronDown,
  ChevronUp,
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
  check: 'تحقق',
  system: 'النظام',
  general: 'عام',
  user: 'مستخدم',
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
  login: 'سجل دخول',
  logout: 'سجل خروج',
  signin: 'سجل دخول',
  signout: 'سجل خروج',
  create: 'أنشأ',
  created: 'أنشأ',
  add: 'أضاف',
  added: 'أضاف',
  update: 'عدّل',
  updated: 'عدّل',
  edit: 'عدّل',
  edited: 'عدّل',
  delete: 'حذف',
  deleted: 'حذف',
  archive: 'أرشف',
  archived: 'أرشف',
  restore: 'استعاد',
  restored: 'استعاد',
  export: 'صدّر',
  exported: 'صدّر',
  import: 'استورد',
  imported: 'استورد',
  send: 'أرسل',
  sent: 'أرسل',
  note: 'ملاحظة',
  reason: 'السبب',
  status: 'الحالة',
  details: 'التفاصيل',
};

const ROLE_LABELS_AR = {
  admin: 'إدارة',
  super_admin: 'إدارة عليا',
  teacher: 'معلم',
  student: 'طالب',
  parent: 'ولي أمر',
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

const humanizeTokenDynamic = (rawKey, t, currentLang) => {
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
    if (mapped.some((w) => /[\u0600-\u06FF]/.test(w))) {
      return mapped.join(' ');
    }
  }

  return toHumanValue(clean, t, currentLang);
};

const normalizeRoleKey = (log) => {
  const meta = log?.metadata && typeof log.metadata === 'object' ? log.metadata : {};
  const rawRole = String(log?.profiles?.role || meta.role || '').toLowerCase().trim();
  if (rawRole.includes('super')) return 'admin';
  if (rawRole.includes('admin')) return 'admin';
  if (rawRole.includes('teacher')) return 'teacher';
  if (rawRole.includes('student')) return 'student';
  if (rawRole.includes('parent')) return 'parent';
  return 'other';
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
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedEntity, setSelectedEntity] = useState('ALL');
  const [selectedRole, setSelectedRole] = useState('ALL');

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
      const name =
        extractLocalized(log?.profiles?.full_name) ||
        extractLocalized(log?.profiles?.name) ||
        extractLocalized(log?.actor_name) ||
        extractLocalized(meta.actor_name) ||
        extractLocalized(meta.user_name);

      const rawRole = String(log?.profiles?.role || meta.role || '').toLowerCase().trim();
      const roleLabel =
        currentLang === 'ar' && ROLE_LABELS_AR[rawRole]
          ? ROLE_LABELS_AR[rawRole]
          : rawRole
            ? safeT(`roles.${rawRole}`, '')
            : '';

      if (name) {
        return roleLabel ? `${name} (${roleLabel})` : name;
      }
      if (log?.user_id) {
        return safeT('common.user', 'مستخدم');
      }
      return safeT('logs.systemUser', 'النظام');
    },
    [extractLocalized, currentLang, safeT]
  );

  const resolveEntity = useCallback(
    (log) => {
      const meta = log?.metadata && typeof log.metadata === 'object' ? log.metadata : {};
      const rawEntity = String(
        log?.entity_type || log?.target_table || meta.entity_type || meta.table_name || ''
      ).trim();
      if (!rawEntity) return safeT('logs.generalEntity', 'عام');

      const translatedKey = `entities.${rawEntity}`;
      const fromEntities = safeT(translatedKey, '');
      if (fromEntities && fromEntities !== translatedKey) return fromEntities;

      const translatedTable = `tables.${rawEntity}`;
      const fromTables = safeT(translatedTable, '');
      if (fromTables && fromTables !== translatedTable) return fromTables;

      return humanizeTokenDynamic(rawEntity, t, currentLang);
    },
    [safeT, t, currentLang]
  );

  const resolveActivityLine = useCallback(
    (log) => {
      const meta = log?.metadata && typeof log.metadata === 'object' ? log.metadata : {};
      const direct =
        extractLocalized(log?.action_description) ||
        extractLocalized(meta.action_description) ||
        extractLocalized(meta.description) ||
        extractLocalized(meta.message);

      if (direct) return direct;

      const actor = resolveActor(log);
      const rawAction = String(log?.action || '').trim();

      let actionText = safeT('logs.activityItem', 'قام بنشاط');
      if (rawAction) {
        const actionKey = `actions.${rawAction}`;
        const translatedAction = safeT(actionKey, '');
        actionText =
          translatedAction && translatedAction !== actionKey
            ? translatedAction
            : humanizeTokenDynamic(rawAction, t, currentLang);
      }

      return `${actor} — ${actionText}`;
    },
    [extractLocalized, resolveActor, safeT, currentLang, t]
  );

  const resolveMetaLabel = useCallback(
    (key) => {
      const cleanKey = String(key || '').trim();
      if (!cleanKey) return '';
      const metaKey = `logs.meta.${cleanKey}`;
      const translated = safeT(metaKey, '');
      if (translated && translated !== metaKey) return translated;
      return humanizeTokenDynamic(cleanKey, t, currentLang);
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

  const roleFilters = useMemo(
    () => [
      { id: 'ALL', label: safeT('logs.roleAll', 'الجميع') },
      { id: 'teacher', label: safeT('roles.teacher', 'المعلمون') },
      { id: 'student', label: safeT('roles.student', 'الطلاب') },
      { id: 'parent', label: safeT('roles.parent', 'أولياء الأمور') },
      { id: 'admin', label: safeT('roles.admin', 'الإدارة') },
    ],
    [safeT]
  );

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

      if (selectedRole !== 'ALL' && normalizeRoleKey(log) !== selectedRole) {
        return false;
      }

      if (!q) return true;
      const line = String(resolveActivityLine(log)).toLowerCase();
      const entity = String(resolveEntity(log)).toLowerCase();
      const metaStr = JSON.stringify(meta).toLowerCase();

      return line.includes(q) || entity.includes(q) || metaStr.includes(q);
    });
  }, [activeLogs, searchQuery, selectedEntity, selectedRole, resolveActivityLine, resolveEntity]);

  const formatTimestamp = useCallback(
    (ts) => {
      if (!ts) return '';
      try {
        return new Date(ts).toLocaleString(currentLang, {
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

  return (
    <div
      dir={isRtl ? 'rtl' : 'ltr'}
      className="w-full bg-semantic-surfaceCard border border-semantic-borderCard rounded-2xl p-4 sm:p-5 shadow-main flex flex-col gap-3.5 text-start"
    >
      {/* العنوان */}
      <div className="flex items-center justify-between border-b border-semantic-borderCard pb-3 gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <Activity className="w-5 h-5 text-semantic-success shrink-0" />
          <div className="min-w-0">
            <h3 className="text-semantic-textPrimary font-bold text-sm sm:text-base truncate">
              {safeT('logs.simpleActivityTitle', 'سجل الأنشطة العامة')}
            </h3>
            <p className="text-[11px] text-semantic-textSecondary truncate">
              {safeT('logs.simpleActivitySubtitle', 'متابعة سريعة لحركات المعلمين والطلاب وأولياء الأمور')}
            </p>
          </div>
        </div>

        {!Array.isArray(externalLogs) && (
          <button
            type="button"
            onClick={fetchActivityLogs}
            aria-label={safeT('common.refresh', 'تحديث')}
            title={safeT('common.refresh', 'تحديث')}
            className="p-2 rounded-xl bg-semantic-surfaceInput border border-semantic-borderInput text-semantic-textSecondary hover:text-semantic-textPrimary transition-colors cursor-pointer shrink-0"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        )}
      </div>

      {/* فلتر حسب نوع الشخص */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
        {roleFilters.map((item) => {
          const active = selectedRole === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setSelectedRole(item.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-colors cursor-pointer border ${
                active
                  ? 'bg-semantic-actionPrimary text-semantic-textPrimary border-semantic-actionPrimary'
                  : 'bg-semantic-surfaceInput text-semantic-textSecondary border-semantic-borderInput hover:text-semantic-textPrimary'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      {/* البحث والقسم */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        <div className="relative flex items-center">
          <Search
            className={`w-3.5 h-3.5 absolute ${
              isRtl ? 'end-3' : 'start-3'
            } text-semantic-textSecondary pointer-events-none`}
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={safeT('logs.activitySearchPlaceholder', 'ابحث بالاسم أو النشاط...')}
            className="app-input text-xs"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label={safeT('common.clear', 'مسح')}
              className={`absolute ${
                isRtl ? 'start-2.5' : 'end-2.5'
              } text-semantic-textSecondary hover:text-semantic-textPrimary cursor-pointer`}
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="relative flex items-center">
          <Layers
            className={`w-3.5 h-3.5 absolute ${
              isRtl ? 'end-3' : 'start-3'
            } text-semantic-textSecondary pointer-events-none`}
          />
          <select
            value={selectedEntity}
            onChange={(e) => setSelectedEntity(e.target.value)}
            className="app-input text-xs appearance-none cursor-pointer"
          >
            <option value="ALL">
              {safeT('logs.allEntities', 'كل الأقسام')} ({filteredLogs.length})
            </option>
            {entityOptions.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* الأسطر والبطاقات البسيطة */}
      <div className="flex flex-col gap-2 max-h-[460px] overflow-y-auto">
        {loading ? (
          <div className="text-center py-8 text-semantic-textSecondary text-xs sm:text-sm flex flex-col items-center gap-2">
            <Loader2 className="w-5 h-5 animate-spin text-semantic-actionPrimary" />
            <span>{safeT('logs.loading', 'جاري التحميل...')}</span>
          </div>
        ) : filteredLogs.length === 0 ? (
          <div className="text-center py-8 text-semantic-textSecondary text-xs sm:text-sm">
            {safeT('logs.noActivityLogs', 'لا توجد أنشطة مسجلة حالياً')}
          </div>
        ) : (
          filteredLogs.map((log, index) => {
            const rowKey = log?.id || log?.entity_id || `${log?.created_at || 'row'}-${index}`;
            const isExpanded = expandedLogId === rowKey;
            const formattedTime = formatTimestamp(log?.created_at);
            const metaEntries = Object.entries(log?.metadata || {}).filter(
              ([k, v]) =>
                v !== null &&
                v !== undefined &&
                v !== '' &&
                !['actor_name', 'user_name', 'role', 'action_description', 'description', 'message'].includes(k)
            );

            return (
              <div
                key={rowKey}
                className="rounded-xl bg-semantic-surfaceInput border border-semantic-borderCard overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => setExpandedLogId(isExpanded ? null : rowKey)}
                  className="w-full p-3 flex items-center justify-between gap-2.5 text-start cursor-pointer hover:bg-semantic-surfaceSecondary/40 transition-colors"
                >
                  <div className="flex flex-col gap-1 min-w-0">
                    <span className="text-xs sm:text-sm font-bold text-semantic-textPrimary leading-snug">
                      {resolveActivityLine(log)}
                    </span>
                    <div className="flex items-center flex-wrap gap-2 text-[11px] text-semantic-textSecondary">
                      <span className="px-2 py-0.5 rounded-md bg-semantic-surfaceCard border border-semantic-borderCard text-semantic-textSecondary font-semibold">
                        {resolveEntity(log)}
                      </span>
                      {formattedTime && (
                        <span className="flex items-center gap-1 whitespace-nowrap">
                          <Clock className="w-3 h-3 text-semantic-textMuted shrink-0" />
                          <span>{formattedTime}</span>
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="shrink-0 text-semantic-textSecondary">
                    {isExpanded ? (
                      <ChevronUp className="w-4 h-4" />
                    ) : (
                      <ChevronDown className="w-4 h-4" />
                    )}
                  </div>
                </button>

                {isExpanded && (
                  <div className="px-3 pb-3 pt-2 border-t border-semantic-borderCard bg-semantic-surfaceCard space-y-2 text-xs">
                    {metaEntries.length > 0 ? (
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
                    ) : (
                      <div className="text-[11px] text-semantic-textSecondary">
                        {safeT('logs.noExtraDetails', 'لا توجد تفاصيل إضافية لهذا النشاط.')}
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
