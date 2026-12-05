/* src/components/Teachers/AddAvailabilitySlotForm.jsx */
import React from 'react';
import { Save } from 'lucide-react';
import { UI } from '@/theme/styles';
import { Select } from '@/components/UI';
import CustomTimePicker from '@/components/UI/CustomTimePicker';
import { formatClockDuration } from '@/utils/timeUtils';

export default function AddAvailabilitySlotForm({
  draftSlots = [],
  daysOptions = [],
  academyTimeFormat = '12h',
  currentLang = 'ar',
  loading = false,
  onUpdateSlot,
  onSubmit,
  t
}) {
  return (
    <form
      onSubmit={onSubmit}
      className="bg-semantic-surfaceInput/35 p-2.5 rounded-xl border border-semantic-borderCard space-y-2"
    >
      {draftSlots.map((slot) => {
        const durationText = formatClockDuration(
          slot.start_time,
          slot.end_time,
          currentLang
        );

        return (
          <div
            key={slot.tempId}
            className="p-2.5 rounded-xl bg-semantic-surfaceCard border border-semantic-borderCard space-y-2"
          >
            {durationText && (
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] text-semantic-textMuted">
                  <bdi>{durationText}</bdi>
                </span>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
              <div>
                <label className="block text-[11px] text-semantic-textSecondary mb-1">
                  {t('teachers.day', 'اليوم')}
                </label>
                <Select
                  title={t('teachers.day', 'اليوم')}
                  placeholder={t('selectPlaceholder', 'اختر...')}
                  value={slot.day_of_week}
                  onChange={(v) => onUpdateSlot(slot.tempId, 'day_of_week', v)}
                  options={daysOptions}
                />
              </div>

              <div>
                <label className="block text-[11px] text-semantic-textSecondary mb-1">
                  {t('teachers.fromTime', 'من')}
                </label>
                <CustomTimePicker
                  value={slot.start_time}
                  timeFormat={academyTimeFormat}
                  onChange={(v) => onUpdateSlot(slot.tempId, 'start_time', v)}
                />
              </div>

              <div>
                <label className="block text-[11px] text-semantic-textSecondary mb-1">
                  {t('teachers.toTime', 'إلى')}
                </label>
                <CustomTimePicker
                  value={slot.end_time}
                  timeFormat={academyTimeFormat}
                  onChange={(v) => onUpdateSlot(slot.tempId, 'end_time', v)}
                />
              </div>
            </div>
          </div>
        );
      })}

      <button
        type="submit"
        disabled={loading}
        className={`${UI.btnPrimary} flex items-center justify-center gap-1.5 cursor-pointer w-full sm:w-auto px-5 py-2 text-xs`}
      >
        <Save className="w-4 h-4" />
        <span>
          {loading
            ? t('common.saving', 'جاري الحفظ...')
            : t('common.save', 'حفظ')}
        </span>
      </button>
    </form>
  );
                }
