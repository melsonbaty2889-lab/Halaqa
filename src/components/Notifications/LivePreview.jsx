/* src/components/Notifications/LivePreview.jsx */
import React from 'react';
import { useTranslation } from 'react-i18next';
import { MessageSquare } from 'lucide-react';

export default function LivePreview({
  isRtl,
  title,
  templateTitle,
  currentAcademyDisplayName = 'A',
  previewText,
  channelLabel
}) {
  const { t, i18n } = useTranslation();
  const resolvedRtl = typeof isRtl === 'boolean'
    ? isRtl
    : (i18n?.dir ? i18n.dir() === 'rtl' : true);

  const cleanName = (currentAcademyDisplayName || '').trim();
  const displayChar = cleanName ? cleanName.charAt(0).toUpperCase() : 'A';
  const statusBadge = t('comm.preview_encrypted', 'مشفّر');
  const liveLabel = t('comm.preview_live', 'الآن • معاينة مباشرة');
  const headerLabel = t('comm.preview_header', 'معاينة الرسالة لدى المستلم');

  return (
    <div
      dir={resolvedRtl ? 'rtl' : 'ltr'}
      className="w-full max-w-[320px] rounded-2xl overflow-hidden bg-semantic-surfaceCard border border-semantic-borderCard shadow-main font-cairo"
    >
      <div className="h-1 bg-semantic-actionPrimary" />
      <div className="p-4 flex flex-col items-center">
        <div className="w-12 h-1 rounded-full mb-4 bg-semantic-borderInput" />
        <div className="text-[11px] font-bold mb-3 flex items-center gap-1.5 text-semantic-textPrimary">
          <MessageSquare size={13} className="text-semantic-success shrink-0" />
          <span>{headerLabel}</span>
        </div>
        <div className="w-full rounded-xl p-3.5 min-h-[280px] flex flex-col justify-between bg-semantic-surfaceInput border border-semantic-borderInput min-w-0">
          <div className="min-w-0">
            <div className="flex items-center gap-2 pb-2.5 mb-2.5 border-b border-semantic-borderInput min-w-0">
              <div className="w-7 h-7 rounded-full flex items-center justify-center text-[11px] font-bold bg-semantic-success/10 text-semantic-success border border-semantic-success/20 shrink-0">
                {displayChar}
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-[11px] font-bold truncate text-semantic-textPrimary">
                  {title || templateTitle || currentAcademyDisplayName}
                </div>
                <div className="text-[9px] text-semantic-textSecondary truncate">
                  {channelLabel ? `${channelLabel} • ${liveLabel}` : liveLabel}
                </div>
              </div>
            </div>
            <div className="text-[11px] whitespace-pre-wrap leading-relaxed text-semantic-textPrimary break-words">
              {previewText}
            </div>
          </div>
          <div className="mt-4 pt-2 border-t border-semantic-borderInput flex items-center justify-between gap-2 text-[9px] text-semantic-textSecondary min-w-0">
            <span className="truncate">{currentAcademyDisplayName}</span>
            <span className="font-bold tracking-wider text-semantic-success shrink-0">{statusBadge}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
