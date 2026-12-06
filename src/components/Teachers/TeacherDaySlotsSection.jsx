/* src/components/Teachers/TeacherDaySlotsSection.jsx */
import React from 'react';
import { Clock, Pencil, Power, Trash2, X, Check, BookOpen } from 'lucide-react';
import { Select } from '@/components/UI';
import CustomTimePicker from '@/components/UI/CustomTimePicker';
import { buildConvertedSlotDisplay } from '@/utils/scheduleTimeUtils';
import {
  formatSlotsCountText,
  isolateLtrText,
  resolveHalaqaTitle
} from '@/utils/teacherAvailabilityHelpers';

export default function TeacherDaySlotsSection({
  activeDayKey,
  dayLabel,
  daySlots = [],
  dayHalaqas = [],
  daysOptions = [],
  editingSlotId,
  editDraft,
  onChangeEditDraft,
  onStartEdit,
  onCancelEdit,
  onSaveEdit,
  onToggleSlotActive,
  onArchiveSlot,
  loading = false,
  activeTimezone,
  academyTimeFormat,
  currentLang,
  isRtl,
  isArabic,
  formatTimezoneLabel,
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
          {dayLabel || activeDayKey}
        </span>
        <span className="text-[11px] text-semantic-textMuted">
          <bdi>{formatSlotsCountText(daySlots.length, t, isArabic)}</bdi>
        </span>
      </div>

      {daySlots.length === 0 ? (
        <p className="text-xs text-semantic-textMuted py-2 px-3 text-center rounded-lg bg-semantic-surfaceInput/30">
          {t('teachers.noSlotsForDay', 'لا توجد فترات مسجلة في هذا اليوم.')}
        </p>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {daySlots.map((item) => {
            const slotDisplay = buildConvertedSlotDisplay({
              startTime: item.start_time,
              endTime: item.end_time,
              sourceTz: item.timezone,
              targetTz: activeTimezone,
              timeFormat: academyTimeFormat,
              locale: currentLang,
              formatTimezoneLabel
            });
            const isSlotActive = item.is_active !== false;

            if (editingSlotId === item.id) {
              return (
                <div
                  key={item.id}
                  className="p-2.5 rounded-xl border border-semantic-actionPrimary/50 bg-semantic-surfaceInput/50 space-y-2 sm:col-span-2"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <div>
                      <label className="block text-[11px] text-semantic-textSecondary mb-1">
                        {t('teachers.day', 'اليوم')}
                      </label>
                      <Select
                        title={t('teachers.day', 'اليوم')}
                        value={editDraft.day_of_week}
                        onChange={(v) => onChangeEditDraft('day_of_week', v)}
                        options={daysOptions}
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-semantic-textSecondary mb-1">
                        {t('teachers.fromTime', 'من')}
                      </label>
                      <CustomTimePicker
                        value={editDraft.start_time}
                        timeFormat={academyTimeFormat}
                        onChange={(v) => onChangeEditDraft('start_time', v)}
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-semantic-textSecondary mb-1">
                        {t('teachers.toTime', 'إلى')}
                      </label>
                      <CustomTimePicker
                        value={editDraft.end_time}
                        timeFormat={academyTimeFormat}
                        onChange={(v) => onChangeEditDraft('end_time', v)}
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-1.5">
                    <button
                      type="button"
                      onClick={onCancelEdit}
                      className="px-2.5 py-1 rounded-lg text-xs font-bold bg-semantic-surfaceInput text-semantic-textSecondary hover:bg-semantic-borderCard cursor-pointer flex items-center gap-1"
                    >
                      <X className="w-3.5 h-3.5" />
                      <span>{t('common.cancel', 'إلغاء')}</span>
                    </button>
                    <button
                      type="button"
                      disabled={loading}
                      onClick={() => onSaveEdit(item.id)}
                      className="px-2.5 py-1 rounded-lg text-xs font-bold bg-semantic-actionPrimary text-white hover:opacity-90 cursor-pointer flex items-center gap-1"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>{t('common.save', 'حفظ')}</span>
                    </button>
                  </div>
                </div>
              );
            }

            return (
              <div
                key={item.id}
                className={`p-2.5 rounded-xl border flex items-center justify-between gap-2 transition-opacity ${
                  isSlotActive
                    ? 'bg-semantic-surfaceInput/40 border-semantic-borderCard opacity-100'
                    : 'bg-semantic-surfaceInput/20 border-semantic-borderCard opacity-60'
                }`}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <div
                    className={`p-1.5 rounded-lg shrink-0 ${
                      isSlotActive
                        ? 'bg-semantic-actionPrimary/15 text-semantic-actionPrimary'
                        : 'bg-semantic-surfaceInput text-semantic-textSecondary'
                    }`}
                  >
                    <Clock className="w-3.5 h-3.5" />
                  </div>

                  <div className="flex flex-col gap-0.5 min-w-0 text-start">
                    {renderSlotRangeText(slotDisplay)}
                    <span className="text-[10px] text-semantic-textSecondary">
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
                </div>

                <div className="flex items-center gap-1.5 shrink-0 flex-wrap">
                  <button
                    type="button"
                    disabled={loading}
                    onClick={() => onStartEdit(item)}
                    className="px-2 py-1 rounded-lg bg-semantic-surfaceInput text-semantic-textPrimary hover:bg-semantic-borderCard disabled:opacity-50 transition-colors cursor-pointer flex items-center gap-1 text-[11px] font-bold"
                    title={t('common.edit', 'تعديل')}
                  >
                    <Pencil className="w-3 h-3 shrink-0" />
                    <span>{t('common.edit', 'تعديل')}</span>
                  </button>

                  <button
                    type="button"
                    disabled={loading}
                    onClick={() => onToggleSlotActive(item)}
                    className={`px-2 py-1 rounded-lg disabled:opacity-50 transition-colors cursor-pointer flex items-center gap-1 text-[11px] font-bold border ${
                      isSlotActive
                        ? 'bg-semantic-successBg text-semantic-success border-semantic-successBorder/30 hover:bg-semantic-success/20'
                        : 'bg-semantic-surfaceInput text-semantic-textSecondary border-semantic-borderCard hover:bg-semantic-borderCard'
                    }`}
                    title={
                      isSlotActive
                        ? t('common.active', 'نشط')
                        : t('common.inactive', 'غير نشط')
                    }
                  >
                    <Power className="w-3 h-3 shrink-0" />
                    <span>
                      {isSlotActive
                        ? t('common.active', 'نشط')
                        : t('common.inactive', 'غير نشط')}
                    </span>
                  </button>

                  <button
                    type="button"
                    disabled={loading}
                    onClick={() => onArchiveSlot(item.id)}
                    className="px-2 py-1 rounded-lg bg-semantic-dangerBg text-semantic-danger border border-semantic-danger/30 hover:bg-semantic-danger/20 disabled:opacity-50 transition-colors cursor-pointer flex items-center gap-1 text-[11px] font-bold"
                    title={t('teachers.archive', 'أرشفة')}
                  >
                    <Trash2 className="w-3 h-3 shrink-0" />
                    <span>{t('teachers.archive', 'أرشفة')}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {dayHalaqas.length > 0 && (
        <div className="pt-2 border-t border-semantic-borderCard/70 space-y-1.5">
          <div className="flex items-center gap-1.5 text-[11px] font-bold text-semantic-textSecondary">
            <BookOpen className="w-3.5 h-3.5 text-semantic-actionPrimary shrink-0" />
            <span>
              {t('teachers.scheduledHalaqasForDay', 'الحلقات المجدولة في هذا اليوم')}
            </span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {dayHalaqas.map((h) => {
              const hDisplay = buildConvertedSlotDisplay({
                startTime: h.start_time,
                endTime: h.end_time,
                sourceTz: activeTimezone,
                targetTz: activeTimezone,
                timeFormat: academyTimeFormat,
                locale: currentLang,
                formatTimezoneLabel
              });
              const titleText = resolveHalaqaTitle(h, currentLang, isRtl);

              return (
                <div
                  key={h.id}
                  className="px-2.5 py-1 rounded-lg bg-semantic-surfaceInput/50 border border-semantic-borderCard text-[11px] flex items-center gap-1.5 text-semantic-textPrimary"
                >
                  <span className="font-bold">{titleText}</span>
                  {h.start_time && h.end_time && (
                    <>
                      <span className="opacity-40">•</span>
                      {renderSlotRangeText(hDisplay)}
                    </>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
