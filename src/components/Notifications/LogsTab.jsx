/* src/components/Notifications/LogsTab.jsx */
import React from 'react';
import { History, RefreshCw, Loader2, AlertCircle } from 'lucide-react';
import { UI } from '@/theme/styles';
import { getNotificationTypeLabel } from '@/constants/notificationConstants';

const getStatusBadgeClass = (status) => {
  if (status === 'delivered' || status === 'sent' || status === 'read') {
    return 'bg-semantic-success/10 text-semantic-success border-semantic-success/20';
  }
  if (status === 'queued' || status === 'pending') {
    return 'bg-semantic-warning/10 text-semantic-warning border-semantic-warning/30';
  }
  return 'bg-semantic-danger/10 text-semantic-danger border-semantic-danger/30';
};

const getStatusLabel = (status, t) => {
  if (status === 'delivered') return t('comm.status_delivered', 'تم التسليم');
  if (status === 'read') return t('comm.status_read', 'تمت القراءة');
  if (status === 'sent') return t('comm.status_sent', 'تم الإرسال');
  if (status === 'queued') return t('comm.status_queued', 'في الانتظار');
  if (status === 'pending') return t('comm.status_pending', 'قيد التنفيذ');
  return status || t('comm.status_unknown', 'غير معروف');
};

const resolveLogType = (log) => {
  if (!log || typeof log !== 'object') return '';
  const metadataType =
    log.metadata && typeof log.metadata === 'object'
      ? log.metadata.trigger_event || log.metadata.notification_type || log.metadata.type
      : '';
  return (
    metadataType ||
    log.trigger_event ||
    log.notification_type ||
    log.event_type ||
    log.type ||
    ''
  );
};

export default function LogsTab({
  t,
  logs = [],
  loadingLogs = false,
  logsError = '',
  onRefresh,
  formatLogDateTime,
  currentLang,
}) {
  return (
    <div className={`${UI.card} p-3.5 sm:p-5`}>
      <div className="flex items-center justify-between gap-2 mb-3.5">
        <h2 className="text-xs font-bold text-semantic-actionPrimary flex items-center gap-1.5">
          <History size={14} />
          <span>{t('comm.logs_title', 'سجل الإرسال')}</span>
        </h2>

        <button
          type="button"
          onClick={onRefresh}
          className="px-2.5 py-1.5 rounded-lg text-[11px] font-bold flex items-center gap-1.5 cursor-pointer border border-semantic-borderCard text-semantic-textSecondary hover:text-semantic-textPrimary"
        >
          <RefreshCw size={12} className={loadingLogs ? 'animate-spin' : ''} />
          <span>{t('comm.refresh', 'تحديث')}</span>
        </button>
      </div>

      {logsError && (
        <div
          role="alert"
          className="mb-3 p-2.5 rounded-xl border border-semantic-danger/30 bg-semantic-danger/10 text-semantic-danger text-xs font-semibold flex items-center gap-2"
        >
          <AlertCircle size={15} className="shrink-0" />
          <span>{logsError}</span>
        </div>
      )}

      {loadingLogs ? (
        <div className="py-10 text-center">
          <Loader2 size={20} className="animate-spin mx-auto mb-2 text-semantic-actionPrimary" />
          <span className="text-xs text-semantic-textSecondary">
            {t('comm.fetching_logs', 'جاري التحميل...')}
          </span>
        </div>
      ) : logs.length === 0 ? (
        <div className="text-center py-8 rounded-xl border border-dashed border-semantic-borderInput bg-semantic-surfaceInput/40">
          <History className="w-9 h-9 mx-auto mb-2 text-semantic-textSecondary opacity-60" />
          <p className="text-xs text-semantic-textSecondary">
            {t('comm.no_logs', 'لا توجد سجلات إرسال')}
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-semantic-borderCard">
          <table className="w-full text-start text-xs text-semantic-textPrimary">
            <thead className="bg-semantic-surfaceInput/60">
              <tr className="border-b border-semantic-borderCard text-[11px] text-semantic-textSecondary">
                <th className="p-2.5 text-start font-bold whitespace-nowrap">
                  {t('comm.col_channel', 'القناة')}
                </th>
                <th className="p-2.5 text-start font-bold whitespace-nowrap">
                  {t('comm.col_type', 'النوع')}
                </th>
                <th className="p-2.5 text-start font-bold whitespace-nowrap">
                  {t('comm.col_status', 'الحالة')}
                </th>
                <th className="p-2.5 text-start font-bold whitespace-nowrap">
                  {t('comm.col_text', 'النص')}
                </th>
                <th className="p-2.5 text-start font-bold whitespace-nowrap">
                  {t('comm.col_date', 'التاريخ')}
                </th>
              </tr>
            </thead>
            <tbody>
              {logs.map((log) => {
                const logType = resolveLogType(log);
                return (
                  <tr
                    key={log.id}
                    className="border-b border-semantic-borderCard last:border-0 hover:bg-semantic-surfaceInput/50 transition-colors"
                  >
                    <td className="p-2.5 font-mono text-[10px] uppercase text-semantic-success">
                      {log.channel_used || '—'}
                    </td>
                    <td className="p-2.5 whitespace-nowrap text-semantic-textPrimary">
                      {logType ? getNotificationTypeLabel(logType, t) : t('comm.type_general', 'تقرير / إشعار')}
                    </td>
                    <td className="p-2.5">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold border whitespace-nowrap ${getStatusBadgeClass(
                          log.status
                        )}`}
                      >
                        {getStatusLabel(log.status, t)}
                      </span>
                    </td>
                    <td className="p-2.5 max-w-xs truncate text-semantic-textSecondary">
                      {log.sent_text || '—'}
                    </td>
                    <td className="p-2.5 text-[10px] text-semantic-textSecondary whitespace-nowrap">
                      {formatLogDateTime ? formatLogDateTime(log.created_at, currentLang) : log.created_at}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
