/* src/components/Teachers/TeacherAvailabilityManager.jsx */
import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { supabase } from '@/lib/supabase';
import {
  Calendar,
  Clock,
  Save,
  Trash2,
  CheckCircle2,
  AlertCircle,
  Power,
  X,
  Pencil,
  Check,
  RotateCcw,
  BookOpen
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { UI } from '@/theme/styles';
import { Select } from '@/components/UI';
import CustomTimePicker from '@/components/UI/CustomTimePicker';
import { DAYS_ENUM, getDaysOptions, normalizeDayValue } from '@/constants/days';
import { getTimezoneOptions } from '@/constants/timezones';
import { DEFAULT_TIMEZONE, formatClockDuration } from '@/utils/timeUtils';
import {
  getSlotRange,
  normalizeDbEndTime,
  hasTimeOverlap,
  buildConvertedSlotDisplay
} from '@/utils/scheduleTimeUtils';
import { useTeacherAvailability } from '@/hooks/useTeacherAvailability';

const createEmptySlot = (defaultDay = DAYS_ENUM.SATURDAY, start_time = '', end_time = '') => ({
  tempId: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
  day_of_week: defaultDay,
  start_time,
  end_time
});

const isolateLtrText = (text) => `\u2066${String(text ?? '')}\u2069`;

const formatSlotsCountText = (count, t, isArabic) => {
  const n = Number(count) || 0;
  if (!isArabic) {
    return `${n} ${n === 1 ? t('teachers.slotWordSingular', 'slot') : t('teachers.slotsWord', 'slots')}`;
  }
  if (n === 1) return t('teachers.slotOne', 'فترة واحدة');
  if (n === 2) return t('teachers.slotTwoOnly', 'فترتان');
  if (n === 0 || (n >= 3 && n <= 10)) return `${n} ${t('teachers.slotsWord', 'فترات')}`;
  return `${n} ${t('teachers.slotSingularUnit', 'فترة')}`;
};

const formatFriendlySaveError = (rawMessage, fallbackPrefix, overlapText, timeOrderText) => {
  const cleanMsg = String(rawMessage || '').trim();
  if (/overlap_error/i.test(cleanMsg)) {
    return cleanMsg.replace(/^.*?overlap_error\s*:\s*/i, '').trim() || overlapText;
  }
  if (/chk_teacher_availability_time_order/i.test(cleanMsg)) {
    return timeOrderText;
  }
  return `${fallbackPrefix}${cleanMsg}`;
};

const resolveHalaqaTitle = (halaqa, currentLang, isRtl) => {
  if (!halaqa) return '';
  if (typeof halaqa.name === 'object' && halaqa.name !== null) {
    return (
      halaqa.name[currentLang] ||
      (isRtl ? halaqa.name.ar || halaqa.name.en : halaqa.name.en || halaqa.name.ar) ||
      halaqa.name.tr ||
      halaqa.name.fr ||
      halaqa.name.ur ||
      halaqa.name.id ||
      Object.values(halaqa.name).find((v) => typeof v === 'string' && v.trim() !== '') ||
      ''
    );
  }
  return halaqa.name || '';
};

export default function TeacherAvailabilityManager({ academyId, teacherId }) {
  const { t, i18n } = useTranslation();
  const currentLang = String(i18n?.language || 'ar').toLowerCase();
  const isArabic = currentLang.startsWith('ar');
  const isRtl = ['ar', 'ur'].some((lang) => currentLang.startsWith(lang));

  const [teachers, setTeachers] = useState([]);
  const [selectedTeacher, setSelectedTeacher] = useState(teacherId || '');
  const [showArchived, setShowArchived] = useState(false);
  const [selectedDayTab, setSelectedDayTab] = useState(DAYS_ENUM.SATURDAY);
  const [draftSlots, setDraftSlots] = useState([createEmptySlot(DAYS_ENUM.SATURDAY)]);
  const [editingSlotId, setEditingSlotId] = useState(null);
  const [editDraft, setEditDraft] = useState({
    day_of_week: DAYS_ENUM.SATURDAY,
    start_time: '',
    end_time: ''
  });
  const [academyTimeFormat, setAcademyTimeFormat] = useState('12h');
  const [academyTimezone, setAcademyTimezone] = useState(DEFAULT_TIMEZONE);
  const [message, setMessage] = useState(null);

  useEffect(() => {
    if (!message || message.type !== 'success') return undefined;
    const timer = setTimeout(() => {
      setMessage((prev) => (prev?.type === 'success' ? null : prev));
    }, 3000);
    return () => clearTimeout(timer);
  }, [message]);

  const activeTeacherId = teacherId || selectedTeacher;
  const activeTimezone = academyTimezone || DEFAULT_TIMEZONE;

  const {
    slots: availabilityList,
    archivedSlots: archivedList,
    teacherHalaqas,
    isMutating: loading,
    addAvailabilitySlots,
    updateAvailabilitySlot,
    archiveAvailabilitySlot,
    restoreAvailabilitySlot,
    academyId: resolvedAcademyId
  } = useTeacherAvailability({
    academyId,
    teacherId: activeTeacherId,
    enabled: Boolean(activeTeacherId)
  });

  const effectiveAcademyId = resolvedAcademyId || academyId || null;

  const daysOptions = useMemo(() => getDaysOptions(t), [t]);
  const timezoneOptions = useMemo(() => getTimezoneOptions(t), [t]);

  const timezoneMap = useMemo(() => {
    const map = {};
    timezoneOptions.forEach((tz) => {
      map[tz.value] =
        String(tz.label || '').replace(/\s*\(UTC[^)]*\)\s*$/i, '').trim() || tz.value;
    });
    return map;
  }, [timezoneOptions]);

  const formatTimezoneLabel = useCallback(
    (tzValue) => (tzValue ? timezoneMap[tzValue] || tzValue : ''),
    [timezoneMap]
  );

  const daysMap = useMemo(
    () => Object.fromEntries(daysOptions.map((d) => [d.value, d.label])),
    [daysOptions]
  );

  const slotsByDay = useMemo(() => {
    const grouped = Object.fromEntries(daysOptions.map((d) => [d.value, []]));
    availabilityList.forEach((slot) => {
      const key = normalizeDayValue(slot.day_of_week) || slot.day_of_week;
      if (!grouped[key]) grouped[key] = [];
      grouped[key].push(slot);
    });
    return grouped;
  }, [daysOptions, availabilityList]);

  const halaqasByDay = useMemo(() => {
    const grouped = Object.fromEntries(daysOptions.map((d) => [d.value, []]));
    (teacherHalaqas || []).forEach((h) => {
      const days = Array.isArray(h?.days_of_week) ? h.days_of_week : [];
      days.forEach((rawDay) => {
        const key = normalizeDayValue(rawDay) || rawDay;
        if (!grouped[key]) grouped[key] = [];
        grouped[key].push(h);
      });
    });
    return grouped;
  }, [daysOptions, teacherHalaqas]);

  const visibleDaySlots = useMemo(
    () => slotsByDay[selectedDayTab] || [],
    [slotsByDay, selectedDayTab]
  );

  const visibleDayHalaqas = useMemo(
    () => halaqasByDay[selectedDayTab] || [],
    [halaqasByDay, selectedDayTab]
  );

  const teacherSelectOptions = useMemo(
    () => teachers.map((item) => ({ value: item.id, label: item.name })),
    [teachers]
  );

  const fetchAcademyDisplaySettings = useCallback(async () => {
    if (!effectiveAcademyId) return;
    try {
      const [settingsRes, academyRes] = await Promise.all([
        supabase
          .from('settings')
          .select('value')
          .eq('academy_id', effectiveAcademyId)
          .eq('key', 'time_format')
          .maybeSingle(),
        supabase
          .from('academies')
          .select('timezone')
          .eq('id', effectiveAcademyId)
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
  }, [effectiveAcademyId]);

  const fetchTeachers = useCallback(async () => {
    try {
      let query = supabase
        .from('teachers')
        .select('id, name')
        .eq('is_archived', false)
        .order('name', { ascending: true });
      if (effectiveAcademyId) query = query.eq('academy_id', effectiveAcademyId);

      const { data, error } = await query;
      if (error) throw error;
      if (data?.length > 0) {
        setTeachers(data);
        setSelectedTeacher((prev) => prev || (!teacherId ? data[0].id : prev));
      }
    } catch (err) {
      console.error('خطأ في جلب قائمة المعلمين:', err.message);
    }
  }, [effectiveAcademyId, teacherId]);

  useEffect(() => {
    fetchAcademyDisplaySettings();
  }, [fetchAcademyDisplaySettings]);

  useEffect(() => {
    if (!teacherId) fetchTeachers();
  }, [teacherId, fetchTeachers]);

  useEffect(() => {
    if (activeTeacherId) {
      setEditingSlotId(null);
      setShowArchived(false);
    }
  }, [activeTeacherId]);

  const validateSlotsList = (slots) => {
    if (slots.some((slot) => !slot.start_time || !slot.end_time)) {
      return t(
        'teachers.requiredTimeRange',
        'يرجى تحديد وقت البداية والنهاية لجميع الفترات.'
      );
    }
    if (slots.some((slot) => !getSlotRange(slot.start_time, slot.end_time))) {
      return t(
        'teachers.invalidTimeRange',
        'وقت النهاية يجب أن يكون بعد وقت البداية في جميع الفترات.'
      );
    }
    for (let i = 0; i < slots.length; i += 1) {
      for (let j = i + 1; j < slots.length; j += 1) {
        if (
          slots[i].day_of_week === slots[j].day_of_week &&
          hasTimeOverlap(
            slots[i].start_time,
            slots[i].end_time,
            slots[j].start_time,
            slots[j].end_time
          )
        ) {
          return t(
            'teachers.overlappingSlotsError',
            'يوجد تداخل بين فترتين في نفس اليوم ضمن القائمة المضافة.'
          );
        }
      }
    }
    return null;
  };

  const setSaveError = (rawErr, fallbackPrefix) => {
    setMessage({
      type: 'error',
      text: formatFriendlySaveError(
        rawErr,
        fallbackPrefix,
        t(
          'teachers.overlappingSlotsError',
          'يوجد تعارض في المواعيد لنفس المعلم في هذا اليوم والوقت.'
        ),
        t(
          'teachers.invalidTimeRange',
          'وقت النهاية يجب أن يكون بعد وقت البداية ضمن نفس اليوم.'
        )
      )
    });
  };

  const handleSelectDayTab = (dayKey) => {
    setMessage(null);
    setShowArchived(false);
    setSelectedDayTab(dayKey);
    setDraftSlots((prev) =>
      prev.length === 1 ? [{ ...prev[0], day_of_week: dayKey }] : prev
    );
  };

  const handleUpdateDraftSlot = (tempId, field, value) => {
    setMessage(null);
    setDraftSlots((prev) =>
      prev.map((slot) => {
        if (slot.tempId !== tempId) return slot;
        if (field === 'day_of_week') setSelectedDayTab(value);
        return { ...slot, [field]: value };
      })
    );
  };

  const handleToggleSlotActive = async (item) => {
    const isSlotActive = item.is_active !== false;
    const res = await updateAvailabilitySlot(item.id, { is_active: !isSlotActive });
    if (!res.success) {
      console.error('خطأ في تحديث حالة الموعد:', res.error);
    }
  };

  const handleArchiveSlot = async (id) => {
    const res = await archiveAvailabilitySlot(id);
    if (!res.success) {
      console.error('خطأ في الحذف:', res.error);
      return;
    }
    setMessage({
      type: 'success',
      text: t('teachers.availabilityArchivedSuccess', 'تم أرشفة الفترة بنجاح.')
    });
  };

  const handleRestoreSlot = async (id) => {
    const res = await restoreAvailabilitySlot(id);
    if (!res.success) {
      console.error('خطأ في استرجاع الموعد:', res.error);
      return;
    }
    setMessage({
      type: 'success',
      text: t(
        'teachers.availabilityRestoredSuccess',
        'تم استرجاع الفترة إلى المواعيد بنجاح.'
      )
    });
  };

  const startEditingSlot = (item) => {
    setMessage(null);
    setShowArchived(false);
    setEditingSlotId(item.id);
    setEditDraft({
      day_of_week: normalizeDayValue(item.day_of_week) || selectedDayTab || DAYS_ENUM.SATURDAY,
      start_time: item.start_time || '',
      end_time: item.end_time || ''
    });
  };

  const handleSaveEditedSlot = async (id) => {
    const validationError = validateSlotsList([editDraft]);
    if (validationError) {
      setMessage({ type: 'error', text: validationError });
      return;
    }

    const overlapsExisting = availabilityList.some(
      (item) =>
        item.id !== id &&
        (normalizeDayValue(item.day_of_week) || item.day_of_week) === editDraft.day_of_week &&
        hasTimeOverlap(
          editDraft.start_time,
          editDraft.end_time,
          item.start_time,
          item.end_time
        )
    );

    if (overlapsExisting) {
      setMessage({
        type: 'error',
        text: t(
          'teachers.overlappingSlotsError',
          'يوجد تداخل مع فترة أخرى في نفس اليوم.'
        )
      });
      return;
    }

    setMessage(null);

    const res = await updateAvailabilitySlot(id, {
      day_of_week: editDraft.day_of_week,
      start_time: editDraft.start_time,
      end_time: normalizeDbEndTime(editDraft.start_time, editDraft.end_time),
      timezone: activeTimezone
    });

    if (!res.success) {
      setSaveError(
        res.error,
        t('common.errorOccurred', 'حدث خطأ أثناء التحديث: ')
      );
      return;
    }

    setEditingSlotId(null);
    setSelectedDayTab(editDraft.day_of_week);
    setMessage({
      type: 'success',
      text: t('teachers.availabilityUpdatedSuccess', 'تم تحديث الموعد بنجاح.')
    });
  };

  const handleAddAvailability = async (e) => {
    e.preventDefault();

    if (!activeTeacherId) {
      setMessage({
        type: 'error',
        text: t('teachers.selectTeacherFirst', 'يرجى اختيار المعلم أولاً.')
      });
      return;
    }

    if (!effectiveAcademyId) {
      setMessage({
        type: 'error',
        text: t(
          'teachers.missingAcademyId',
          'تعذر تحديد الأكاديمية الحالية للحفظ.'
        )
      });
      return;
    }

    const validationError = validateSlotsList(draftSlots);
    if (validationError) {
      setMessage({ type: 'error', text: validationError });
      return;
    }

    setMessage(null);

    const firstDay = draftSlots[0]?.day_of_week || selectedDayTab || DAYS_ENUM.SATURDAY;
    const rowsToInsert = draftSlots.map((slot) => ({
      day_of_week: slot.day_of_week,
      start_time: slot.start_time,
      end_time: normalizeDbEndTime(slot.start_time, slot.end_time),
      timezone: activeTimezone,
      is_active: true
    }));

    const res = await addAvailabilitySlots(rowsToInsert);
    if (!res.success) {
      setSaveError(res.error, t('common.errorOccurred', 'حدث خطأ أثناء الحفظ: '));
      return;
    }

    setMessage({
      type: 'success',
      text: t(
        'teachers.availabilityAddedSuccess',
        'تم حفظ مواعيد التوفر بنجاح!'
      )
    });
    setSelectedDayTab(firstDay);
    setDraftSlots([createEmptySlot(firstDay)]);
  };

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

  const timeFormatLabel =
    academyTimeFormat === '24h'
      ? t('settings.timeFormat24h', '24 ساعة')
      : t('settings.timeFormat12h', '12 ساعة');

  const timezoneLabel = formatTimezoneLabel(activeTimezone);

  return (
    <div dir={isRtl ? 'rtl' : 'ltr'} className="w-full flex flex-col gap-2 text-start">
      {!teacherId && teachers.length > 0 && (
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-semantic-borderCard pb-2">
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-semantic-actionPrimary" />
            <span className="text-xs font-bold text-semantic-textPrimary">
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

      <div className="flex flex-wrap items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-semantic-surfaceInput/40 border border-semantic-borderCard text-[11px] text-semantic-textMuted">
        <div className="flex items-center gap-2">
          <span className="font-bold text-semantic-textSecondary shrink-0">
            <bdi>{formatSlotsCountText(availabilityList.length, t, isArabic)}</bdi>
          </span>
          <button
            type="button"
            onClick={() => setShowArchived((prev) => !prev)}
            className={`px-2 py-0.5 rounded-md border text-[10px] font-bold flex items-center gap-1 transition-colors cursor-pointer ${
              showArchived
                ? 'bg-semantic-actionPrimary text-white border-semantic-actionPrimary'
                : 'bg-semantic-surfaceCard text-semantic-textSecondary border-semantic-borderCard hover:bg-semantic-surfaceInput'
            }`}
          >
            <RotateCcw className="w-3 h-3" />
            <span>{t('teachers.archivedSlots', 'الأرشيف')}</span>
            <bdi>({archivedList.length})</bdi>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {timezoneLabel && <bdi>{timezoneLabel}</bdi>}
          {timezoneLabel && <span>•</span>}
          <bdi>{timeFormatLabel}</bdi>
        </div>
      </div>

      {message && (
        <div
          className={`p-2 rounded-xl flex items-center gap-2 text-xs font-bold ${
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

      {showArchived ? (
        <div className="bg-semantic-surfaceCard p-2.5 rounded-xl border border-semantic-borderCard space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-semantic-textPrimary">
              {t('teachers.archivedSlotsTitle', 'الفترات المؤرشفة')}
            </span>
            <span className="text-[11px] text-semantic-textMuted">
              <bdi>{formatSlotsCountText(archivedList.length, t, isArabic)}</bdi>
            </span>
          </div>

          {archivedList.length === 0 ? (
            <p className="text-xs text-semantic-textMuted py-2 px-3 text-center rounded-lg bg-semantic-surfaceInput/30">
              {t(
                'teachers.noArchivedSlots',
                'لا توجد فترات مؤرشفة لهذا المعلم.'
              )}
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {archivedList.map((item) => {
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
                      onClick={() => handleRestoreSlot(item.id)}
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
      ) : (
        <>
          <div className="flex gap-1.5 overflow-x-auto px-0.5 pb-0.5">
            {daysOptions.map((day) => {
              const dayCount = (slotsByDay[day.value] || []).length;
              const dayHalaqasCount = (halaqasByDay[day.value] || []).length;
              const isSelected = selectedDayTab === day.value;

              return (
                <button
                  key={day.value}
                  type="button"
                  onClick={() => handleSelectDayTab(day.value)}
                  className={`px-2.5 py-1.5 rounded-lg border text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-semantic-actionPrimary text-white border-semantic-actionPrimary'
                      : 'bg-semantic-surfaceCard text-semantic-textPrimary border-semantic-borderCard hover:bg-semantic-surfaceInput'
                  }`}
                >
                  <span>{day.label}</span>
                  <span
                    className={`px-1.5 py-0.5 rounded text-[10px] ${
                      isSelected
                        ? 'bg-white/20 text-white'
                        : 'bg-semantic-surfaceInput text-semantic-textSecondary'
                    }`}
                  >
                    <bdi>{dayCount}</bdi>
                  </span>
                  {dayHalaqasCount > 0 && (
                    <span
                      className={`px-1.5 py-0.5 rounded text-[10px] ${
                        isSelected
                          ? 'bg-white/20 text-white'
                          : 'bg-semantic-warningBg text-semantic-warning'
                      }`}
                    >
                      <bdi>{dayHalaqasCount}</bdi>
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <div className="bg-semantic-surfaceCard p-2.5 rounded-xl border border-semantic-borderCard space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-semantic-textPrimary">
                {daysMap[selectedDayTab] || selectedDayTab}
              </span>
              <span className="text-[11px] text-semantic-textMuted">
                <bdi>{formatSlotsCountText(visibleDaySlots.length, t, isArabic)}</bdi>
              </span>
            </div>

            {visibleDaySlots.length === 0 ? (
              <p className="text-xs text-semantic-textMuted py-2 px-3 text-center rounded-lg bg-semantic-surfaceInput/30">
                {t(
                  'teachers.noSlotsForDay',
                  'لا توجد فترات مسجلة في هذا اليوم.'
                )}
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {visibleDaySlots.map((item) => {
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
                              onChange={(v) =>
                                setEditDraft((prev) => ({ ...prev, day_of_week: v }))
                              }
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
                              onChange={(v) =>
                                setEditDraft((prev) => ({ ...prev, start_time: v }))
                              }
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] text-semantic-textSecondary mb-1">
                              {t('teachers.toTime', 'إلى')}
                            </label>
                            <CustomTimePicker
                              value={editDraft.end_time}
                              timeFormat={academyTimeFormat}
                              onChange={(v) =>
                                setEditDraft((prev) => ({ ...prev, end_time: v }))
                              }
                            />
                          </div>
                        </div>

                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => setEditingSlotId(null)}
                            className="px-2.5 py-1 rounded-lg text-xs font-bold bg-semantic-surfaceInput text-semantic-textSecondary hover:bg-semantic-borderCard cursor-pointer flex items-center gap-1"
                          >
                            <X className="w-3.5 h-3.5" />
                            <span>{t('common.cancel', 'إلغاء')}</span>
                          </button>
                          <button
                            type="button"
                            disabled={loading}
                            onClick={() => handleSaveEditedSlot(item.id)}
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

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => startEditingSlot(item)}
                          className="p-1.5 rounded-lg bg-semantic-surfaceInput text-semantic-textPrimary hover:bg-semantic-borderCard transition-colors cursor-pointer"
                          title={t('common.edit', 'تعديل')}
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>

                        <button
                          type="button"
                          onClick={() => handleToggleSlotActive(item)}
                          className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                            isSlotActive
                              ? 'bg-semantic-successBg text-semantic-success hover:bg-semantic-success/20'
                              : 'bg-semantic-surfaceInput text-semantic-textSecondary hover:bg-semantic-borderCard'
                          }`}
                          title={
                            isSlotActive
                              ? t('common.active', 'نشط')
                              : t('common.inactive', 'غير نشط')
                          }
                        >
                          <Power className="w-3.5 h-3.5" />
                        </button>

                        <button
                          type="button"
                          onClick={() => handleArchiveSlot(item.id)}
                          className="p-1.5 rounded-lg bg-semantic-dangerBg text-semantic-danger hover:bg-semantic-danger/20 transition-colors cursor-pointer"
                          title={t('common.delete', 'حذف')}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {visibleDayHalaqas.length > 0 && (
              <div className="pt-2 border-t border-semantic-borderCard/70 space-y-1.5">
                <div className="flex items-center gap-1.5 text-[11px] font-bold text-semantic-textSecondary">
                  <BookOpen className="w-3.5 h-3.5 text-semantic-actionPrimary shrink-0" />
                  <span>
                    {t('teachers.scheduledHalaqasForDay', 'الحلقات المجدولة في هذا اليوم')}
                  </span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {visibleDayHalaqas.map((h) => {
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

          {!editingSlotId && (
            <form
              onSubmit={handleAddAvailability}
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
                          onChange={(v) =>
                            handleUpdateDraftSlot(slot.tempId, 'day_of_week', v)
                          }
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
                          onChange={(v) =>
                            handleUpdateDraftSlot(slot.tempId, 'start_time', v)
                          }
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] text-semantic-textSecondary mb-1">
                          {t('teachers.toTime', 'إلى')}
                        </label>
                        <CustomTimePicker
                          value={slot.end_time}
                          timeFormat={academyTimeFormat}
                          onChange={(v) =>
                            handleUpdateDraftSlot(slot.tempId, 'end_time', v)
                          }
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
          )}
        </>
      )}
    </div>
  );
}
