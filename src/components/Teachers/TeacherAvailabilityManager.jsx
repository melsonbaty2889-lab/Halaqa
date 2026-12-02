/* src/components/Teachers/TeacherAvailabilityManager.jsx */
import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { supabase } from '@/lib/supabase';
import { Calendar, Clock, Plus, Save, Trash2, CheckCircle2, AlertCircle, Power, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { UI } from '@/theme/styles';
import { Select } from '@/components/UI';
import CustomTimePicker from '@/components/UI/CustomTimePicker';
import { getDaysOptions } from '@/constants/days';
import { DEFAULT_TIMEZONE, formatTimeWithFormat, parseClockMinutes } from '@/utils/timeUtils';
import { formatDigits } from '@/utils/formatters';

const WEEK_ORDER = [
  'Saturday',
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday'
];

const QUICK_TIME_PRESETS = [
  { id: 'afternoon', labelAr: 'فترة العصر (16:00 - 18:00)', labelEn: 'Afternoon (16:00 - 18:00)', start: '16:00', end: '18:00' },
  { id: 'evening', labelAr: 'فترة المساء (19:00 - 21:00)', labelEn: 'Evening (19:00 - 21:00)', start: '19:00', end: '21:00' },
  { id: 'morning', labelAr: 'فترة الصباح (09:00 - 11:00)', labelEn: 'Morning (09:00 - 11:00)', start: '09:00', end: '11:00' }
];

const createEmptySlot = (defaultDay = 'Saturday', start_time = '16:00', end_time = '18:00') => ({
  tempId: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
  day_of_week: defaultDay,
  start_time,
  end_time
});

function formatSlotDuration(startTime, endTime, isRtl) {
  const startMins = parseClockMinutes(startTime);
  const endMins = parseClockMinutes(endTime);
  if (startMins === null || endMins === null || endMins <= startMins) return '';

  const diff = endMins - startMins;
  const hours = Math.floor(diff / 60);
  const mins = diff % 60;

  if (hours > 0 && mins > 0) {
    return formatDigits(isRtl ? `${hours} س و ${mins} د` : `${hours}h ${mins}m`);
  }
  if (hours > 0) {
    return formatDigits(isRtl ? `${hours} ساعة` : `${hours}h`);
  }
  return formatDigits(isRtl ? `${mins} دقيقة` : `${mins}m`);
}

export default function TeacherAvailabilityManager({ academyId, teacherId }) {
  const { t, i18n } = useTranslation();
  const currentLang = String(i18n?.language || 'ar').toLowerCase();
  const isRtl = ['ar', 'ur'].some((lang) => currentLang.startsWith(lang));

  const [teachers, setTeachers] = useState([]);
  const [selectedTeacher, setSelectedTeacher] = useState(teacherId || '');
  const [availabilityList, setAvailabilityList] = useState([]);
  const [selectedDayTab, setSelectedDayTab] = useState('Saturday');
  const [draftSlots, setDraftSlots] = useState([createEmptySlot('Saturday')]);
  const [academyTimeFormat, setAcademyTimeFormat] = useState('12h');
  const [academyTimezone, setAcademyTimezone] = useState(DEFAULT_TIMEZONE);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState(null);

  const activeTeacherId = teacherId || selectedTeacher;
  const activeTimezone = academyTimezone || DEFAULT_TIMEZONE;
  const daysOptions = getDaysOptions(t);

  const orderedDays = useMemo(() => {
    const map = Object.fromEntries(daysOptions.map((d) => [d.value, d.label]));
    const ordered = WEEK_ORDER.filter((key) => Boolean(map[key])).map((key) => ({
      value: key,
      label: map[key]
    }));
    daysOptions.forEach((d) => {
      if (!ordered.some((item) => item.value === d.value)) {
        ordered.push(d);
      }
    });
    return ordered;
  }, [daysOptions]);

  const daysMap = useMemo(
    () => Object.fromEntries(orderedDays.map((d) => [d.value, d.label])),
    [orderedDays]
  );

  const slotsByDay = useMemo(() => {
    const grouped = {};
    orderedDays.forEach((d) => {
      grouped[d.value] = [];
    });
    availabilityList.forEach((slot) => {
      if (!grouped[slot.day_of_week]) {
        grouped[slot.day_of_week] = [];
      }
      grouped[slot.day_of_week].push(slot);
    });
    return grouped;
  }, [orderedDays, availabilityList]);

  const visibleDaySlots = useMemo(
    () => slotsByDay[selectedDayTab] || [],
    [slotsByDay, selectedDayTab]
  );

  const teacherSelectOptions = useMemo(
    () => teachers.map((item) => ({ value: item.id, label: item.name })),
    [teachers]
  );

  const hasLegacyTimezoneSlots = useMemo(
    () => availabilityList.some((item) => Boolean(item.timezone) && item.timezone !== activeTimezone),
    [availabilityList, activeTimezone]
  );

  const fetchAcademyDisplaySettings = useCallback(async () => {
    if (!academyId) return;
    try {
      const [settingsRes, academyRes] = await Promise.all([
        supabase
          .from('settings')
          .select('value')
          .eq('academy_id', academyId)
          .eq('key', 'time_format')
          .maybeSingle(),
        supabase
          .from('academies')
          .select('timezone')
          .eq('id', academyId)
          .maybeSingle()
      ]);

      if (!settingsRes.error && settingsRes.data?.value) {
        setAcademyTimeFormat(settingsRes.data.value === '24h' ? '24h' : '12h');
      }
      if (!academyRes.error && academyRes.data?.timezone) {
        setAcademyTimezone(academyRes.data.timezone);
      }
    } catch (err) {
      console.error('خطأ في جلب إعدادات التوقيت للأكاديمية:', err.message);
    }
  }, [academyId]);

  const fetchTeachers = useCallback(async () => {
    try {
      let query = supabase
        .from('teachers')
        .select('id, name')
        .eq('is_archived', false)
        .order('name', { ascending: true });

      if (academyId) {
        query = query.eq('academy_id', academyId);
      }

      const { data, error } = await query;
      if (error) throw error;
      if (data?.length > 0) {
        setTeachers(data);
        setSelectedTeacher((prev) => prev || (!teacherId ? data[0].id : prev));
      }
    } catch (err) {
      console.error('خطأ في جلب قائمة المعلمين:', err.message);
    }
  }, [academyId, teacherId]);

  const fetchAvailability = useCallback(
    async (tId) => {
      if (!tId) return;
      try {
        let query = supabase
          .from('teacher_availability')
          .select('*')
          .eq('teacher_id', tId)
          .eq('is_archived', false)
          .order('day_of_week', { ascending: true })
          .order('start_time', { ascending: true });

        if (academyId) {
          query = query.eq('academy_id', academyId);
        }

        const { data, error } = await query;
        if (error) throw error;
        setAvailabilityList(data || []);
      } catch (err) {
        console.error('خطأ في جلب مواعيد التوفر:', err.message);
      }
    },
    [academyId]
  );

  useEffect(() => {
    fetchAcademyDisplaySettings();
  }, [fetchAcademyDisplaySettings]);

  useEffect(() => {
    if (!teacherId) {
      fetchTeachers();
    }
  }, [teacherId, fetchTeachers]);

  useEffect(() => {
    if (activeTeacherId) {
      fetchAvailability(activeTeacherId);
    }
  }, [activeTeacherId, fetchAvailability]);

  const handleSelectDayTab = (dayKey) => {
    setSelectedDayTab(dayKey);
    setDraftSlots((prev) =>
      prev.length === 1
        ? [{ ...prev[0], day_of_week: dayKey }]
        : prev
    );
  };

  const handleApplyPreset = (preset) => {
    setDraftSlots((prev) => {
      const targetDay = prev[prev.length - 1]?.day_of_week || selectedDayTab || 'Saturday';
      return [
        ...prev,
        createEmptySlot(targetDay, preset.start, preset.end)
      ];
    });
  };

  const handleAddDraftSlot = () => {
    const lastSlot = draftSlots[draftSlots.length - 1];
    setDraftSlots((prev) => [
      ...prev,
      createEmptySlot(lastSlot?.day_of_week || selectedDayTab || 'Saturday')
    ]);
  };

  const handleUpdateDraftSlot = (tempId, field, value) => {
    setDraftSlots((prev) =>
      prev.map((slot) => {
        if (slot.tempId !== tempId) return slot;
        const updated = { ...slot, [field]: value };
        if (field === 'day_of_week') {
          setSelectedDayTab(value);
        }
        return updated;
      })
    );
  };

  const handleRemoveDraftSlot = (tempId) => {
    if (draftSlots.length === 1) return;
    setDraftSlots((prev) => prev.filter((slot) => slot.tempId !== tempId));
  };

  const hasInternalOverlap = (slots) => {
    for (let i = 0; i < slots.length; i += 1) {
      for (let j = i + 1; j < slots.length; j += 1) {
        if (
          slots[i].day_of_week === slots[j].day_of_week &&
          slots[i].start_time < slots[j].end_time &&
          slots[j].start_time < slots[i].end_time
        ) {
          return true;
        }
      }
    }
    return false;
  };

  const updateSlotRecord = async (id, updates, errorLabel) => {
    try {
      const { error } = await supabase
        .from('teacher_availability')
        .update(updates)
        .eq('id', id);

      if (error) throw error;
      if (activeTeacherId) {
        fetchAvailability(activeTeacherId);
      }
    } catch (err) {
      console.error(errorLabel, err.message);
    }
  };

  const handleAddAvailability = async (e) => {
    e.preventDefault();

    if (!activeTeacherId) {
      setMessage({ type: 'error', text: t('teachers.selectTeacherFirst', 'يرجى اختيار المعلم أولاً.') });
      return;
    }

    if (!academyId) {
      setMessage({ type: 'error', text: t('teachers.missingAcademyId', 'تعذر تحديد الأكاديمية الحالية للحفظ.') });
      return;
    }

    if (draftSlots.some((slot) => slot.start_time >= slot.end_time)) {
      setMessage({ type: 'error', text: t('teachers.invalidTimeRange', 'وقت النهاية يجب أن يكون بعد وقت البداية في جميع الفترات.') });
      return;
    }

    if (hasInternalOverlap(draftSlots)) {
      setMessage({ type: 'error', text: t('teachers.overlappingSlotsError', 'يوجد تداخل بين فترتين في نفس اليوم ضمن القائمة المضافة.') });
      return;
    }

    setLoading(true);
    setMessage(null);

    try {
      const firstDay = draftSlots[0]?.day_of_week || selectedDayTab || 'Saturday';
      const rowsToInsert = draftSlots.map((slot) => ({
        academy_id: academyId,
        teacher_id: activeTeacherId,
        day_of_week: slot.day_of_week,
        start_time: slot.start_time,
        end_time: slot.end_time,
        timezone: activeTimezone,
        is_active: true
      }));

      const { error } = await supabase
        .from('teacher_availability')
        .insert(rowsToInsert);

      if (error) throw error;

      setMessage({ type: 'success', text: t('teachers.availabilityAddedSuccess', 'تم حفظ مواعيد التوفر بنجاح!') });
      setSelectedDayTab(firstDay);
      setDraftSlots([createEmptySlot(firstDay)]);
      fetchAvailability(activeTeacherId);
    } catch (err) {
      setMessage({ type: 'error', text: t('common.errorOccurred', 'حدث خطأ أثناء الحفظ: ') + err.message });
    } finally {
      setLoading(false);
    }
  };

  const timeFormatLabel =
    academyTimeFormat === '24h'
      ? t('settings.timeFormat24h', '24 ساعة')
      : t('settings.timeFormat12h', '12 ساعة (ص / م)');

  return (
    <div dir={isRtl ? 'rtl' : 'ltr'} className="w-full flex flex-col gap-4">
      {!teacherId && teachers.length > 0 && (
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-semantic-borderCard pb-3">
          <div className="flex items-center gap-2">
            <Calendar className="w-5 h-5 text-semantic-actionPrimary" />
            <span className="text-sm font-bold text-semantic-textPrimary">
              {t('teachers.selectTeacher', 'اختر المعلم')}
            </span>
          </div>
          <div className="w-full sm:w-64">
            <Select
              title={t('teachers.selectTeacher', 'اختر المعلم')}
              placeholder={t('teachers.selectTeacher', 'اختر المعلم')}
              value={selectedTeacher}
              onChange={setSelectedTeacher}
              options={teacherSelectOptions}
            />
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-xl bg-semantic-surfaceCard border border-semantic-borderCard text-[11px]">
        <span className="font-bold text-semantic-textSecondary">
          {t('teachers.registeredSlots', 'المواعيد المسجلة')}: <bdi>{availabilityList.length}</bdi>
        </span>
        <div className="flex flex-wrap items-center gap-1.5 text-semantic-textMuted">
          <bdi>{activeTimezone}</bdi>
          <span>•</span>
          <bdi>{timeFormatLabel}</bdi>
        </div>
      </div>

      {message && (
        <div
          className={`p-3 rounded-xl flex items-center gap-2 text-xs font-bold ${
            message.type === 'success'
              ? 'bg-semantic-successBg text-semantic-success border border-semantic-successBorder/30'
              : 'bg-semantic-dangerBg text-semantic-danger border border-semantic-danger/30'
          }`}
        >
          {message.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0" />
          )}
          <span>{message.text}</span>
        </div>
      )}

      {/* شريط أيام الأسبوع بأسلوب حجوزات العيادات والمواعيد */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {orderedDays.map((day) => {
          const dayCount = (slotsByDay[day.value] || []).length;
          const isSelected = selectedDayTab === day.value;

          return (
            <button
              key={day.value}
              type="button"
              onClick={() => handleSelectDayTab(day.value)}
              className={`px-3 py-2 rounded-xl border text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                isSelected
                  ? 'bg-semantic-actionPrimary text-white border-semantic-actionPrimary'
                  : 'bg-semantic-surfaceCard text-semantic-textPrimary border-semantic-borderCard hover:bg-semantic-surfaceInput'
              }`}
            >
              <span>{day.label}</span>
              <span
                className={`px-1.5 py-0.5 rounded-md text-[10px] ${
                  isSelected
                    ? 'bg-white/20 text-white'
                    : 'bg-semantic-surfaceInput text-semantic-textSecondary'
                }`}
              >
                <bdi>{dayCount}</bdi>
              </span>
            </button>
          );
        })}
      </div>

      {/* فترات اليوم المختار بأسلوب أزرار حجز واضحة */}
      <div className="bg-semantic-surfaceCard p-3.5 rounded-xl border border-semantic-borderCard space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-bold text-semantic-textPrimary">
            {t('teachers.dayScheduleTitle', 'مواعيد يوم')} {daysMap[selectedDayTab] || selectedDayTab}
          </span>
          <span className="text-[11px] text-semantic-textMuted">
            <bdi>{visibleDaySlots.length}</bdi> {t('teachers.slotsWord', 'فترات')}
          </span>
        </div>

        {hasLegacyTimezoneSlots && (
          <p className="text-[11px] text-semantic-textMuted">
            {t(
              'teachers.legacyTimezoneHint',
              'بعض المواعيد القديمة محفوظة بتوقيت مختلف؛ يظهر التوقيت الأصلي المحفوظ أسفل كل فترة.'
            )}
          </p>
        )}

        {visibleDaySlots.length === 0 ? (
          <p className="text-xs text-semantic-textMuted py-4 text-center rounded-xl bg-semantic-surfaceInput/40 border border-semantic-borderCard">
            {t('teachers.noSlotsForDay', 'لا توجد فترات مسجلة في هذا اليوم.')}
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {visibleDaySlots.map((item) => {
              const startFormatted = formatTimeWithFormat(item.start_time, academyTimeFormat, currentLang);
              const endFormatted = formatTimeWithFormat(item.end_time, academyTimeFormat, currentLang);
              const durationText = formatSlotDuration(item.start_time, item.end_time, isRtl);
              const hasDifferentSavedTimezone = Boolean(item.timezone) && item.timezone !== activeTimezone;
              const isSlotActive = item.is_active !== false;

              return (
                <div
                  key={item.id}
                  className={`p-3 rounded-xl border flex items-center justify-between gap-2 transition-opacity ${
                    isSlotActive
                      ? 'bg-semantic-surfaceInput/50 border-semantic-borderCard opacity-100'
                      : 'bg-semantic-surfaceInput/20 border-semantic-borderCard opacity-60'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className={`p-2 rounded-lg shrink-0 ${
                        isSlotActive
                          ? 'bg-semantic-actionPrimary/15 text-semantic-actionPrimary'
                          : 'bg-semantic-surfaceInput text-semantic-textSecondary'
                      }`}
                    >
                      <Clock className="w-4 h-4" />
                    </div>

                    <div className="flex flex-col gap-0.5 min-w-0">
                      <span className="text-xs font-bold text-semantic-textPrimary">
                        <bdi>{startFormatted}</bdi> - <bdi>{endFormatted}</bdi>
                      </span>
                      <span className="text-[11px] text-semantic-textSecondary">
                        {durationText ? <bdi>{durationText}</bdi> : ''}
                        {hasDifferentSavedTimezone && (
                          <>
                            {durationText ? ' • ' : ''}
                            <bdi>
                              {t('teachers.savedTimezone', 'مسجل:')} {item.timezone}
                            </bdi>
                          </>
                        )}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        updateSlotRecord(
                          item.id,
                          { is_active: !isSlotActive },
                          'خطأ في تحديث حالة الموعد:'
                        )
                      }
                      className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                        isSlotActive
                          ? 'bg-semantic-successBg text-semantic-success hover:bg-semantic-success/20'
                          : 'bg-semantic-surfaceInput text-semantic-textSecondary hover:bg-semantic-borderCard'
                      }`}
                      title={isSlotActive ? t('common.active', 'نشط') : t('common.inactive', 'غير نشط')}
                    >
                      <Power className="w-4 h-4" />
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        updateSlotRecord(
                          item.id,
                          { is_archived: true, archived_at: new Date().toISOString() },
                          'خطأ في الحذف:'
                        )
                      }
                      className="p-1.5 rounded-lg bg-semantic-dangerBg text-semantic-danger hover:bg-semantic-danger/20 transition-colors cursor-pointer"
                      title={t('common.delete', 'حذف')}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* إضافة فترات جديدة مع قوالب وقت سريعة */}
      <form
        onSubmit={handleAddAvailability}
        className="bg-semantic-surfaceInput/40 p-3.5 rounded-xl border border-semantic-borderCard space-y-3"
      >
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs sm:text-sm font-bold text-semantic-textPrimary whitespace-nowrap">
            {t('teachers.addNewSlot', 'إضافة فترة توفر')}
          </span>

          <button
            type="button"
            onClick={handleAddDraftSlot}
            className="text-xs font-bold px-3 py-1.5 rounded-lg bg-semantic-actionPrimary/15 text-semantic-actionPrimary border border-semantic-actionPrimary/30 hover:bg-semantic-actionPrimary/25 transition-colors flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5 shrink-0" />
            <bdi>{t('teachers.addAnotherSlot', 'إضافة فترة')}</bdi>
          </button>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {QUICK_TIME_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => handleApplyPreset(preset)}
              className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-semantic-surfaceCard text-semantic-textSecondary border border-semantic-borderCard hover:border-semantic-actionPrimary/40 hover:text-semantic-actionPrimary transition-colors cursor-pointer"
            >
              <bdi>{isRtl ? preset.labelAr : preset.labelEn}</bdi>
            </button>
          ))}
        </div>

        <div className="space-y-2.5">
          {draftSlots.map((slot, index) => {
            const durationText = formatSlotDuration(slot.start_time, slot.end_time, isRtl);

            return (
              <div
                key={slot.tempId}
                className="p-3 rounded-xl bg-semantic-surfaceCard border border-semantic-borderCard space-y-2.5"
              >
                {(draftSlots.length > 1 || durationText) && (
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold text-semantic-textSecondary">
                      {draftSlots.length > 1 ? (
                        <>
                          {t('teachers.slotNumber', 'الفترة')} #<bdi>{index + 1}</bdi>
                        </>
                      ) : (
                        t('teachers.slotDurationLabel', 'المدة')
                      )}
                      {durationText && (
                        <span className="text-semantic-textMuted font-normal">
                          {' '}
                          (<bdi>{durationText}</bdi>)
                        </span>
                      )}
                    </span>

                    {draftSlots.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveDraftSlot(slot.tempId)}
                        className="p-1 rounded-lg text-semantic-danger hover:bg-semantic-dangerBg transition-colors cursor-pointer shrink-0"
                        title={t('common.remove', 'إزالة')}
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs text-semantic-textSecondary mb-1">
                      {t('teachers.day', 'اليوم')}
                    </label>
                    <Select
                      title={t('teachers.day', 'اليوم')}
                      placeholder={t('selectPlaceholder', 'اختر...')}
                      value={slot.day_of_week}
                      onChange={(v) => handleUpdateDraftSlot(slot.tempId, 'day_of_week', v)}
                      options={daysOptions}
                    />
                  </div>

                  <div>
                    <label className="block text-xs text-semantic-textSecondary mb-1">
                      {t('teachers.fromTime', 'من الساعة')}
                    </label>
                    <CustomTimePicker
                      value={slot.start_time}
                      onChange={(v) => handleUpdateDraftSlot(slot.tempId, 'start_time', v)}
                    />
                  </div>

                  <div>
                    <label className="block text-xs text-semantic-textSecondary mb-1">
                      {t('teachers.toTime', 'إلى الساعة')}
                    </label>
                    <CustomTimePicker
                      value={slot.end_time}
                      onChange={(v) => handleUpdateDraftSlot(slot.tempId, 'end_time', v)}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <button
          type="submit"
          disabled={loading}
          className={`${UI.btnPrimary} flex items-center justify-center gap-1.5 cursor-pointer w-full sm:w-auto px-6`}
        >
          <Save className="w-4 h-4" />
          <span>{loading ? t('common.saving', 'جاري الحفظ...') : t('teachers.saveSlot', 'حفظ مواعيد التوفر')}</span>
        </button>
      </form>
    </div>
  );
}
