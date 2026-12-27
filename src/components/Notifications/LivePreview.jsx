/* src/components/Notifications/LivePreview.jsx */
import React, { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { MessageSquare, Mail, Bell } from 'lucide-react';
import { resolveLocalizedText } from '@/utils/formatters';
import {
  NOTIFICATION_CHANNELS,
  getNotificationDirection,
} from '@/constants/notificationConstants';

const getInitials = (text) => {
  const clean = String(text || '').trim();
  if (!clean) return 'A';
  const chars = Array.from(clean);
  return chars[0].toUpperCase();
};

export default function LivePreview({
  isRtl,
  title,
  templateTitle,
  currentAcademyDisplayName = '',
  previewText,
  channelLabel,
  activeChannel = NOTIFICATION_CHANNELS.WHATSAPP,
  compact = false,
}) {
  const { t, i18n } = useTranslation();
  const currentLang = i18n.language || 'ar';

  const resolvedRtl =
    typeof isRtl === 'boolean'
      ? isRtl
      : i18n?.dir
      ? i18n.dir() === 'rtl'
      : getNotificationDirection(currentLang) === 'rtl';

  const academyLabel = useMemo(
    () =>
      resolveLocalizedText(
        currentAcademyDisplayName,
        currentLang,
        t('comm.academy_default', 'الأكاديمية')
      ),
    [currentAcademyDisplayName, currentLang, t]
  );

  const headingText = useMemo(
    () =>
      resolveLocalizedText(title, currentLang, '') ||
      resolveLocalizedText(templateTitle, currentLang, '') ||
      academyLabel,
    [title, templateTitle, academyLabel, currentLang]
  );

  const bodyText = useMemo(
    () => resolveLocalizedText(previewText, currentLang, ''),
    [previewText, currentLang]
  );

  const displayChar = useMemo(() => getInitials(academyLabel), [academyLabel]);

  const statusBadge = t('comm.preview_encrypted', 'مشفّر');
  const liveLabel = t('comm.preview_live', 'معاينة مباشرة');
  const headerLabel = t('comm.preview_header', 'معاينة الرسالة لدى المستلم');

  const ChannelIcon =
    activeChannel === NOTIFICATION_CHANNELS.EMAIL
      ? Mail
      : activeChannel === NOTIFICATION_CHANNELS.APP
      ? Bell
      : MessageSquare;

  const channelAccentClass =
    activeChannel === NOTIFICATION_CHANNELS.EMAIL
      ? 'text-semantic-actionPrimary'
      : activeChannel === NOTIFICATION_CHANNELS.APP
      ? 'text-semantic-textSecondary'
      : 'text-semantic-success';

  const badgeToneClass =
    activeChannel === NOTIFICATION_CHANNELS.EMAIL
      ? 'bg-semantic-actionPrimary/10 text-semantic-actionPrimary border-semantic-actionPrimary/20'
      : activeChannel === NOTIFICATION_CHANNELS.APP
      ? 'bg-semantic-surfaceCard text-semantic-textSecondary border-semantic-borderCard'
      : 'bg-semantic-success/10 text-semantic-success border-semantic-success/20';

  return (
    <div
      dir={resolvedRtl ? 'rtl' : 'ltr'}
      className={`w-full ${
        compact ? 'max-w-none' : 'max-w-sm'
      } rounded-2xl overflow-hidden bg-semantic-surfaceCard border border-semantic-borderCard shadow-main`}
    >
      <div className="h-1 bg-semantic-actionPrimary" />
      <div className="p-3.5 sm:p-4 flex flex-col items-center">
        <div className="w-10 h-1 rounded-full mb-3 bg-semantic-borderInput" />

        <div className="text-[11px] font-bold mb-2.5 flex items-center gap-1.5 text-semantic-textPrimary">
          <ChannelIcon size={13} className={`${channelAccentClass} shrink-0`} />
          <span>{headerLabel}</span>
        </div>

        <div className="w-full rounded-xl p-3 min-h-[240px] max-h-[380px] flex flex-col justify-between bg-semantic-surfaceInput border border-semantic-borderInput min-w-0">
          <div className="min-w-0 flex-1 flex flex-col">
            <div className="flex items-center gap-2 pb-2 mb-2 border-b border-semantic-borderInput min-w-0 shrink-0">
              <div
                className={`w-7 h-7 rounded-full flex items-center justify-center text-[11px] font-bold border shrink-0 ${badgeToneClass}`}
              >
                {displayChar}
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-xs font-bold truncate text-semantic-textPrimary">
                  {headingText}
                </div>
                <div className="text-[10px] text-semantic-textSecondary truncate">
                  {channelLabel ? `${channelLabel} • ${liveLabel}` : liveLabel}
                </div>
              </div>
            </div>

            <div className="text-xs whitespace-pre-wrap leading-relaxed text-semantic-textPrimary break-words overflow-y-auto pr-0.5">
              {bodyText || t('comm.preview_empty', 'معاينة نص الرسالة ستظهر هنا...')}
            </div>
          </div>

          <div className="mt-3 pt-2 border-t border-semantic-borderInput flex items-center justify-between gap-2 text-[10px] text-semantic-textSecondary min-w-0 shrink-0">
            <span className="truncate">{academyLabel}</span>
            <span className={`font-bold shrink-0 ${channelAccentClass}`}>{statusBadge}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
