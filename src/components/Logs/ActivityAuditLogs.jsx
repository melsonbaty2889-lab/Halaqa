/* src/components/Logs/ActivityAuditLogs.jsx */
import React, { useMemo, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { ShieldCheck, Activity, User, Clock, FileText } from 'lucide-react';
import { toHumanValue } from './logs.config';

const SUPPORTED_LANGS = ['ar', 'en', 'fr', 'tr', 'ur', 'id'];

export default function ActivityAuditLogs({ logs = [], isRtl: propIsRtl }) {
  const { t, i18n } = useTranslation();

  const currentLang = useMemo(() => {
    const rawLang = String(i18n?.language || 'ar').toLowerCase();
    const matched = SUPPORTED_LANGS.find((code) => rawLang.startsWith(code));
    return matched || 'ar';
  }, [i18n?.language]);

  const isRtl = useMemo(() => {
    if (typeof propIsRtl === 'boolean') return propIsRtl;
    if (typeof i18n?.dir === 'function') {
      return i18n.dir(currentLang) === 'rtl';
    }
    return ['ar', 'ur'].includes(currentLang);
  }, [propIsRtl, i18n, currentLang]);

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
      if (typeof val === 'string' || typeof val === 'number') return String(val);
      if (typeof val === 'object') {
        return (
          val[currentLang] ||
          val.ar ||
          val.en ||
          SUPPORTED_LANGS.map((l) => val[l]).find(Boolean) ||
          Object.values(val).find((v) => typeof v === 'string' && v.trim() !== '') ||
          ''
        );
      }
      return String(val);
    },
    [currentLang]
  );

  const resolveDescription = useCallback(
    (log) => {
      const meta = log?.metadata && typeof log.metadata === 'object' ? log.metadata : {};
      const direct =
        extractLocalized(log?.action_description) ||
        extractLocalized(meta.action_description) ||
        extractLocalized(meta.description) ||
        extractLocalized(meta.message);

      if (direct) return direct;
      if (log?.action) {
        return safeT(`actions.${log.action}`, String(log.action));
      }
      return safeT('logs.activityItem', 'نشاط مسجل');
    },
    [extractLocalized, safeT]
  );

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
      if (log?.user_id) return `${safeT('common.user', 'مستخدم')} (${String(log.user_id).slice(0, 6)})`;
      return safeT('logs.systemUser', 'النظام الآلي');
    },
    [extractLocalized, safeT]
  );

  const resolveEntity = useCallback(
    (log) => {
      const meta = log?.metadata && typeof log.metadata === 'object' ? log.metadata : {};
      const rawEntity = log?.entity_type || log?.target_table || meta.entity_type || meta.table_name;
      if (!rawEntity) return safeT('logs.generalEntity', 'النظام');
      return safeT(`entities.${rawEntity}`, safeT(`tables.${rawEntity}`, toHumanValue(rawEntity)));
    },
    [safeT]
  );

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

  return (
    <div
      dir={isRtl ? 'rtl' : 'ltr'}
      className="w-full bg-semantic-surfaceCard border border-semantic-borderCard rounded-2xl p-5 shadow-2xl flex flex-col gap-4 text-start"
    >
      <div className="flex items-center justify-between border-b border-semantic-borderCard pb-3 gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <Activity className="w-5 h-5 text-semantic-actionPrimary shrink-0" />
          <h3 className="text-semantic-textPrimary font-bold text-base truncate">
            {safeT('logs.activityAndAuditTitle', 'سجلات النشاط والتدقيق')}
          </h3>
        </div>
        <div className="flex items-center gap-1.5 text-xs text-semantic-textSecondary shrink-0">
          <ShieldCheck className="w-4 h-4 text-semantic-success" />
          <span>{safeT('logs.securityMonitorActive', 'مراقب الأمان مفعل')}</span>
        </div>
      </div>

      <div className="flex flex-col gap-2 max-h-[400px] overflow-y-auto">
        {!Array.isArray(logs) || logs.length === 0 ? (
          <div className="text-center py-8 text-semantic-textSecondary text-sm">
            {safeT('logs.noActivityLogs', 'لا توجد سجلات نشاط مسجلة')}
          </div>
        ) : (
          logs.map((log, index) => {
            const key = log?.id || log?.entity_id || `${log?.created_at || 'row'}-${index}`;
            const formattedTime = formatTimestamp(log?.created_at);

            return (
              <div
                key={key}
                className="p-3 rounded-xl bg-semantic-surfaceInput/60 border border-semantic-borderCard flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <div className="p-2 rounded-lg bg-semantic-actionPrimary/10 text-semantic-actionPrimary mt-0.5 shrink-0">
                    <FileText className="w-4 h-4" />
                  </div>
                  <div className="flex flex-col gap-0.5 min-w-0">
                    <span className="text-xs font-bold text-semantic-textPrimary truncate">
                      {resolveDescription(log)}
                    </span>
                    <div className="flex items-center flex-wrap gap-3 text-[11px] text-semantic-textSecondary mt-1">
                      <span className="flex items-center gap-1">
                        <User className="w-3 h-3 text-semantic-textMuted" />
                        {resolveActor(log)}
                      </span>
                      {formattedTime && (
                        <span className="flex items-center gap-1 font-mono">
                          <Clock className="w-3 h-3 text-semantic-textMuted" />
                          {formattedTime}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="self-end sm:self-center shrink-0">
                  <span className="px-2.5 py-1 rounded-md text-[10px] font-semibold bg-semantic-surfaceSecondary text-semantic-textSecondary border border-semantic-borderCard">
                    {resolveEntity(log)}
                  </span>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
