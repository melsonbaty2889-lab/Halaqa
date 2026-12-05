/* src/components/Teachers/ArchivedSlotsSection.jsx */
import React from 'react';
import { RotateCcw } from 'lucide-react';
import { normalizeDayValue } from '@/constants/days';
import { buildConvertedSlotDisplay } from '@/utils/scheduleTimeUtils';
import { formatSlotsCountText, isolateLtrText } from '@/utils/teacherAvailabilityHelpers';

export default function ArchivedSlotsSection({
  archivedSlots = [],
  daysMap = {},
  activeTimezone,
  academyTimeFormat,
  currentLang,
  isRtl,
  isArabic,
  formatTimezoneLabel,
  onRestoreSlot,
  t
}) {
  const renderSlotRangeText = (slotDisplay) => (
    <span
      dir={isRtl ? 'rtl' : 'ltr'}
      className="inline-block text-xs font-bold text-semantic-textPrimary whitespace-nowrap"
    >
      {isRtl ? (
        <>
          <span>{isolateLtrText(slotDisplay.displayEnd)}</span>
          <span className="mx-1 text-semantic-textMuted">-</span>
          <span>{isolateLtrText(slotDisplay.displayStart)}</span>
        </>
      ) : (
        <>
          <span>{isolateLtrText(slotDisplay.displayStart)}</span>
          <span className="mx-1 text-semantic-textMuted">-</span>
          <span>{isolateLtrText(slotDisplay.displayEnd)}</span>
        </>
      )}
    </span>
  );

  return (
    <div className="bg-semantic-surfaceCard p-2.5 rounded-xl border border-semantic-borderCard space-y-2">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-bold text-semantic-textPrimary">
          {t('teachers.archivedSlotsTitle', 'الفترات المؤرشفة')}
        </span>
        <span className="text-[11px] text-semantic-textMuted">
          <bdi>{formatSlotsCountText(archivedSlots.length, t, isArabic)}</bdi>
        </span>
      </div>

      {archivedSlots.length === 0 ? (
        <p className="text-xs text-semantic-textMuted py-2 px-3 text-center rounded-lg bg-semantic-surfaceInput/30">
          {t('teachers.noArchivedSlots', 'لا توجد فترات مؤرشفة لهذا المعلم.')}
        </p>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {archivedSlots.map((item) => {
            const slotDisplay = buildConvertedSlotDisplay({
              startTime: item.start_time,
              endTime: item.end_time,
              sourceTz: item.timezone,
              targetTz: activeTimezone,
              timeFormat: academyTimeFormat,
              locale: currentLang,
              formatTimezoneLabel
            });
            const dayKey = normalizeDayValue(item.day_of_week) || item.day_of_week;

            return (
              <div
                key={item.id}
                className="p-2.5 rounded-xl border border-semantic-borderCard bg-semantic-surfaceInput/25 flex items-center justify-between gap-2"
              >
                <div className="flex flex-col gap-0.5 min-w-0 text-start">
                  <span className="text-[11px] font-bold text-semantic-textSecondary">
                    {daysMap[dayKey] || dayKey}
                  </span>
                  {renderSlotRangeText(slotDisplay)}
                  <span className="text-[10px] text-semantic-textMuted">
                    {slotDisplay.durationText ? (
                      <bdi>{slotDisplay.durationText}</bdi>
                    ) : (
                      ''
                    )}
                    {slotDisplay.hasDifferentSavedTimezone && (
                      <>
                        {slotDisplay.durationText ? ' • ' : ''}
                        <bdi>
                          {`${t('teachers.originalTime', 'الأصل')}: ${slotDisplay.originalStart} - ${slotDisplay.originalEnd} (${slotDisplay.sourceTimezoneLabel})`}
                        </bdi>
                      </>
                    )}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => onRestoreSlot(item.id)}
                  className="px-2.5 py-1.5 rounded-lg bg-semantic-actionPrimary/15 text-semantic-actionPrimary hover:bg-semantic-actionPrimary/25 text-xs font-bold flex items-center gap-1 shrink-0 transition-colors cursor-pointer"
                  title={t('teachers.restoreSlot', 'استرجاع')}
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>{t('teachers.restoreSlot', 'استرجاع')}</span>
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
