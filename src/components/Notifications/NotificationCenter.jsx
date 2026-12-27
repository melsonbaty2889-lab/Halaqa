/* src/components/Notifications/NotificationCenter.jsx */
import React, { useMemo, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { Bell, CheckCircle2, AlertCircle, Info, Trash2, CheckCheck, Loader2 } from 'lucide-react';
import { UI } from '@/theme/styles';
import { useNotifications } from '@/hooks/useNotifications';
import { resolveLocalizedText } from '@/utils/formatters';
import {
  NOTIFICATION_TYPES,
  getNotificationDirection,
  getNotificationTypeLabel,
  normalizeNotificationLocale,
} from '@/constants/notificationConstants';

const TYPE_STYLES = {
  [NOTIFICATION_TYPES.SYSTEM_ALERT]: {
    Icon: AlertCircle,
    cls: 'text-semantic-danger bg-semantic-danger/10 border-semantic-danger/20',
  },
  [NOTIFICATION_TYPES.RECITATION]: {
    Icon: CheckCircle2,
    cls: 'text-semantic-success bg-semantic-success/10 border-semantic-success/20',
  },
  [NOTIFICATION_TYPES.BADGE]: {
    Icon: CheckCircle2,
    cls: 'text-semantic-success bg-semantic-success/10 border-semantic-success/20',
  },
  [NOTIFICATION_TYPES.CERTIFICATE]: {
    Icon: CheckCircle2,
    cls: 'text-semantic-success bg-semantic-success/10 border-semantic-success/20',
  },
};

const formatNotificationDate = (value, lang) => {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const locale = normalizeNotificationLocale(lang, 'ar');
  return new Intl.DateTimeFormat(locale, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    numberingSystem: 'latn',
  }).format(date);
};

export default function NotificationCenter({
  userId = null,
  academyId = null,
  notifications: externalNotifications,
  onMarkAsRead,
  onDelete,
}) {
  const { t, i18n } = useTranslation();
  const currentLang = i18n.language || 'ar';
  const resolvedDirection = i18n?.dir ? i18n.dir() : getNotificationDirection(currentLang);
  const isRtl = resolvedDirection === 'rtl';

  const hookData = useNotifications(userId, academyId);
  const hasExternalList = Array.isArray(externalNotifications);
  const items = useMemo(
    () => (hasExternalList ? externalNotifications : hookData.notifications || []),
    [hasExternalList, externalNotifications, hookData.notifications]
  );
  const loading = hasExternalList ? false : Boolean(hookData.loading);

  const formatText = useCallback(
    (val) => {
      if (!val) return '';
      if (typeof val === 'string') return val;
      if (typeof hookData.formatText === 'function') {
        const formatted = hookData.formatText(val);
        if (formatted) return formatted;
      }
      return resolveLocalizedText(val, currentLang, '');
    },
    [hookData, currentLang]
  );

  const unreadCount = useMemo(
    () => items.filter((n) => !n?.is_read).length,
    [items]
  );

  const handleMarkOne = async (id) => {
    if (typeof onMarkAsRead === 'function') {
      await onMarkAsRead(id);
    } else if (typeof hookData.markAsRead === 'function') {
      await hookData.markAsRead(id);
    }
  };

  const handleMarkAll = async () => {
    if (typeof hookData.markAllAsRead === 'function') {
      await hookData.markAllAsRead();
    }
  };

  const canDelete = typeof onDelete === 'function' || typeof hookData.deleteNotification === 'function';

  const handleDeleteOne = async (id) => {
    if (typeof onDelete === 'function') {
      await onDelete(id);
    } else if (typeof hookData.deleteNotification === 'function') {
      await hookData.deleteNotification(id);
    }
  };

  return (
    <div
      dir={isRtl ? 'rtl' : 'ltr'}
      className={`${UI.card} w-full max-w-md p-4 sm:p-5 flex flex-col gap-4`}
    >
      <div className="flex items-center justify-between gap-2 border-b border-semantic-borderCard pb-3">
        <div className="flex items-center gap-2 min-w-0">
          <Bell className="w-5 h-5 text-semantic-actionPrimary shrink-0" />
          <h3 className="text-semantic-textPrimary font-bold text-sm sm:text-base truncate">
            {t('notifications.title', 'مركز الإشعارات')}
          </h3>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {unreadCount > 0 && userId && !hasExternalList && typeof hookData.markAllAsRead === 'function' && (
            <button
              type="button"
              onClick={handleMarkAll}
              className="px-2 py-1 rounded-lg text-[11px] font-bold bg-semantic-actionPrimary/10 text-semantic-actionPrimary border border-semantic-actionPrimary/20 hover:bg-semantic-actionPrimary/20 transition-colors flex items-center gap-1 cursor-pointer"
              title={t('notifications.markAllRead', 'تحديد الكل كمقروء')}
            >
              <CheckCheck className="w-3.5 h-3.5" />
              <span>{t('notifications.markAllShort', 'قراءة الكل')}</span>
            </button>
          )}
          <span className="text-xs px-2 py-0.5 rounded-full bg-semantic-surfaceInput border border-semantic-borderInput text-semantic-textSecondary">
            {items.length} {t('notifications.countLabel', 'إشعار')}
          </span>
        </div>
      </div>

      <div className="flex flex-col gap-2.5 max-h-[350px] overflow-y-auto pe-1">
        {loading ? (
          <div className="text-center py-8 text-semantic-textSecondary text-xs flex items-center justify-center gap-2">
            <Loader2 className="w-4 h-4 animate-spin text-semantic-actionPrimary" />
            <span>{t('common.loading', 'جارٍ التحميل...')}</span>
          </div>
        ) : items.length === 0 ? (
          <div className="text-center py-8 text-semantic-textSecondary text-xs sm:text-sm">
            {t('notifications.empty', 'لا توجد إشعارات جديدة حالياً')}
          </div>
        ) : (
          items.map((item) => {
            const notifType = item.notification_type || item.type || NOTIFICATION_TYPES.GENERAL;
            const styleCfg = TYPE_STYLES[notifType] || {
              Icon: Info,
              cls: 'text-semantic-actionPrimary bg-semantic-actionPrimary/10 border-semantic-actionPrimary/20',
            };
            const IconComponent = styleCfg.Icon;
            const titleText = formatText(item.title);
            const messageText = formatText(item.message);
            const typeLabel = getNotificationTypeLabel(notifType, t);
            const formattedDate = formatNotificationDate(item.created_at, currentLang);

            return (
              <div
                key={item.id}
                className={`p-3.5 rounded-xl border transition-all flex items-start justify-between gap-3 ${
                  item.is_read
                    ? 'bg-semantic-surfaceInput/40 border-semantic-borderCard opacity-75'
                    : 'bg-semantic-surfaceInput border-semantic-borderInput'
                }`}
              >
                <div className="flex items-start gap-3 min-w-0">
                  <div className={`p-1.5 rounded-lg border shrink-0 mt-0.5 ${styleCfg.cls}`}>
                    <IconComponent className="w-4 h-4" />
                  </div>
                  <div className="flex flex-col gap-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs sm:text-sm font-semibold text-semantic-textPrimary break-words">
                        {titleText}
                      </span>
                      {typeLabel && (
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-semantic-surfaceCard border border-semantic-borderCard text-semantic-textSecondary">
                          {typeLabel}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-semantic-textSecondary leading-relaxed break-words">
                      {messageText}
                    </p>
                    {formattedDate && (
                      <span className="text-[10px] text-semantic-textSecondary/80 mt-0.5">
                        {formattedDate}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  {!item.is_read && (
                    <button
                      type="button"
                      onClick={() => handleMarkOne(item.id)}
                      className="p-1.5 rounded-lg bg-semantic-success/10 text-semantic-success hover:bg-semantic-success/20 transition-colors cursor-pointer"
                      title={t('notifications.markRead', 'تعليم مقروء')}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                  {canDelete && (
                    <button
                      type="button"
                      onClick={() => handleDeleteOne(item.id)}
                      className="p-1.5 rounded-lg bg-semantic-danger/10 text-semantic-danger hover:bg-semantic-danger/20 transition-colors cursor-pointer"
                      title={t('common.delete', 'حذف')}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
