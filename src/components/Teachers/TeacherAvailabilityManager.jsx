/* src/components/Teachers/TeacherAvailabilityManager.jsx */
import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { supabase } from '@/lib/supabase';
import { Calendar, RotateCcw, CheckCircle2, AlertCircle } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Select } from '@/components/UI';
import { DAYS_ENUM, getDaysOptions, normalizeDayValue } from '@/constants/days';
import { getTimezoneOptions } from '@/constants/timezones';
import { DEFAULT_TIMEZONE } from '@/utils/timeUtils';
import { getSlotRange, normalizeDbEndTime, hasTimeOverlap } from '@/utils/scheduleTimeUtils';
import {
  createEmptySlot,
  formatSlotsCountText,
  formatFriendlySaveError
} from '@/utils/teacherAvailabilityHelpers';
import { useTeacherAvailability } from '@/hooks/useTeacherAvailability';
import ArchivedSlotsSection from './ArchivedSlotsSection';
import TeacherDaySlotsSection from './TeacherDaySlotsSection';
import AddAvailabilitySlotForm from './AddAvailabilitySlotForm';

export default function TeacherAvailabilityManager({ academyId, teacherId }) {
  const { t, i18n } = useTranslation();
  const currentLang = String(i18n?.language || 'ar').toLowerCase();
  const isArabic = currentLang.startsWith('ar');
  const isRtl = ['ar', 'ur'].some((lang) => currentLang.startsWith(lang));

  const daysOptions = useMemo(() => getDaysOptions(t), [t]);
  const defaultDayKey = useMemo(
    () =>
      normalizeDayValue(DAYS_ENUM.SATURDAY) ||
      normalizeDayValue(daysOptions[0]?.value) ||
      DAYS_ENUM.SATURDAY,
    [daysOptions]
  );

  const [teachers, setTeachers] = useState([]);
  const [selectedTeacher, setSelectedTeacher] = useState(teacherId || '');
  const [showArchived, setShowArchived] = useState(false);
  const [selectedDayTab, setSelectedDayTab] = useState(defaultDayKey);
  const [draftSlots, setDraftSlots] = useState([createEmptySlot(defaultDayKey)]);
  const [editingSlotId, setEditingSlotId] = useState(null);
  const [editDraft, setEditDraft] = useState({
    day_of_week: defaultDayKey,
    start_time: '',
    end_time: ''
  });
  const [academyTimeFormat, setAcademyTimeFormat] = useState('12h');
  const [academyTimezone, setAcademyTimezone] = useState(DEFAULT_TIMEZONE);
  const [message, setMessage] = useState(null);

  useEffect(() => {
    if (teacherId) {
      setSelectedTeacher(teacherId);
    }
  }, [teacherId]);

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
    refetch: refetchAvailability,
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

  const daysMap = useMemo(() => {
    const map = {};
    daysOptions.forEach((d) => {
      const norm = normalizeDayValue(d.value) || d.value;
      map[norm] = d.label;
      map[d.value] = d.label;
    });
    return map;
  }, [daysOptions]);

  const slotsByDay = useMemo(() => {
    const grouped = {};
    daysOptions.forEach((d) => {
      const key = normalizeDayValue(d.value) || d.value;
      grouped[key] = [];
    });

    (availabilityList || []).forEach((slot) => {
      const key = normalizeDayValue(slot.day_of_week) || slot.day_of_week;
      if (!grouped[key]) grouped[key] = [];
      grouped[key].push(slot);
    });
    return grouped;
  }, [daysOptions, availabilityList]);

  const halaqasByDay = useMemo(() => {
    const grouped = {};
    daysOptions.forEach((d) => {
      const key = normalizeDayValue(d.value) || d.value;
      grouped[key] = [];
    });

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

  const activeDayKey = normalizeDayValue(selectedDayTab) || selectedDayTab || defaultDayKey;
  const visibleDaySlots = useMemo(
    () => slotsByDay[activeDayKey] || [],
    [slotsByDay, activeDayKey]
  );
  const visibleDayHalaqas = useMemo(
    () => halaqasByDay[activeDayKey] || [],
    [halaqasByDay, activeDayKey]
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
        const dayA = normalizeDayValue(slots[i].day_of_week) || slots[i].day_of_week;
        const dayB = normalizeDayValue(slots[j].day_of_week) || slots[j].day_of_week;
        if (
          dayA === dayB &&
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
    const normalized = normalizeDayValue(dayKey) || dayKey;
    setMessage(null);
    setShowArchived(false);
    setSelectedDayTab(normalized);
    setDraftSlots((prev) =>
      prev.length === 1 ? [{ ...prev[0], day_of_week: normalized }] : prev
    );
  };

  const handleUpdateDraftSlot = (tempId, field, value) => {
    setMessage(null);
    const normalizedVal =
      field === 'day_of_week' ? normalizeDayValue(value) || value : value;

    setDraftSlots((prev) =>
      prev.map((slot) => {
        if (slot.tempId !== tempId) return slot;
        if (field === 'day_of_week') setSelectedDayTab(normalizedVal);
        return { ...slot, [field]: normalizedVal };
      })
    );
  };

  const handleToggleSlotActive = async (item) => {
    const isSlotActive = item.is_active !== false;
    const res = await updateAvailabilitySlot(item.id, { is_active: !isSlotActive });
    if (!res.success) {
      console.error('خطأ في تحديث حالة الموعد:', res.error);
      return;
    }
    if (refetchAvailability) await refetchAvailability();
  };

  const handleArchiveSlot = async (id) => {
    const res = await archiveAvailabilitySlot(id);
    if (!res.success) {
      console.error('خطأ في الحذف:', res.error);
      return;
    }
    if (refetchAvailability) await refetchAvailability();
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
    if (refetchAvailability) await refetchAvailability();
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
      day_of_week: normalizeDayValue(item.day_of_week) || activeDayKey,
      start_time: item.start_time || '',
      end_time: item.end_time || ''
    });
  };

  const handleChangeEditDraft = (field, value) => {
    setEditDraft((prev) => ({
      ...prev,
      [field]: field === 'day_of_week' ? normalizeDayValue(value) || value : value
    }));
  };

  const handleSaveEditedSlot = async (id) => {
    const normalizedEditDay =
      normalizeDayValue(editDraft.day_of_week) || editDraft.day_of_week;
    const nextEdit = { ...editDraft, day_of_week: normalizedEditDay };

    const validationError = validateSlotsList([nextEdit]);
    if (validationError) {
      setMessage({ type: 'error', text: validationError });
      return;
    }

    const overlapsExisting = availabilityList.some(
      (item) =>
        item.id !== id &&
        (normalizeDayValue(item.day_of_week) || item.day_of_week) === normalizedEditDay &&
        hasTimeOverlap(
          nextEdit.start_time,
          nextEdit.end_time,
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
      day_of_week: normalizedEditDay,
      start_time: nextEdit.start_time,
      end_time: normalizeDbEndTime(nextEdit.start_time, nextEdit.end_time),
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
    setSelectedDayTab(normalizedEditDay);
    if (refetchAvailability) await refetchAvailability();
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

    const normalizedDrafts = draftSlots.map((slot) => ({
      ...slot,
      day_of_week: normalizeDayValue(slot.day_of_week) || slot.day_of_week
    }));

    const validationError = validateSlotsList(normalizedDrafts);
    if (validationError) {
      setMessage({ type: 'error', text: validationError });
      return;
    }

    const overlapsExisting = normalizedDrafts.some((draft) =>
      (availabilityList || []).some(
        (existing) =>
          (normalizeDayValue(existing.day_of_week) || existing.day_of_week) ===
            draft.day_of_week &&
          hasTimeOverlap(
            draft.start_time,
            draft.end_time,
            existing.start_time,
            existing.end_time
          )
      )
    );

    if (overlapsExisting) {
      setMessage({
        type: 'error',
        text: t(
          'teachers.overlappingSlotsError',
          'يوجد تعارض في المواعيد لنفس المعلم في هذا اليوم والوقت.'
        )
      });
      return;
    }

    setMessage(null);

    const firstDay = normalizedDrafts[0]?.day_of_week || activeDayKey;
    const rowsToInsert = normalizedDrafts.map((slot) => ({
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

    if (refetchAvailability) {
      await refetchAvailability();
    }

    setSelectedDayTab(firstDay);
    setDraftSlots([createEmptySlot(firstDay)]);
    setMessage({
      type: 'success',
      text: t(
        'teachers.availabilityAddedSuccess',
        'تم حفظ مواعيد التوفر بنجاح!'
      )
    });
  };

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
        <ArchivedSlotsSection
          archivedSlots={archivedList}
          daysMap={daysMap}
          activeTimezone={activeTimezone}
          academyTimeFormat={academyTimeFormat}
          currentLang={currentLang}
          isRtl={isRtl}
          isArabic={isArabic}
          formatTimezoneLabel={formatTimezoneLabel}
          onRestoreSlot={handleRestoreSlot}
          t={t}
        />
      ) : (
        <>
          <div className="flex gap-1.5 overflow-x-auto px-0.5 pb-0.5">
            {daysOptions.map((day) => {
              const dayKey = normalizeDayValue(day.value) || day.value;
              const dayCount = (slotsByDay[dayKey] || []).length;
              const dayHalaqasCount = (halaqasByDay[dayKey] || []).length;
              const isSelected = activeDayKey === dayKey;

              return (
                <button
                  key={day.value}
                  type="button"
                  onClick={() => handleSelectDayTab(dayKey)}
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

          <TeacherDaySlotsSection
            activeDayKey={activeDayKey}
            dayLabel={daysMap[activeDayKey]}
            daySlots={visibleDaySlots}
            dayHalaqas={visibleDayHalaqas}
            daysOptions={daysOptions}
            editingSlotId={editingSlotId}
            editDraft={editDraft}
            onChangeEditDraft={handleChangeEditDraft}
            onStartEdit={startEditingSlot}
            onCancelEdit={() => setEditingSlotId(null)}
            onSaveEdit={handleSaveEditedSlot}
            onToggleSlotActive={handleToggleSlotActive}
            onArchiveSlot={handleArchiveSlot}
            loading={loading}
            activeTimezone={activeTimezone}
            academyTimeFormat={academyTimeFormat}
            currentLang={currentLang}
            isRtl={isRtl}
            isArabic={isArabic}
            formatTimezoneLabel={formatTimezoneLabel}
            t={t}
          />

          {!editingSlotId && (
            <AddAvailabilitySlotForm
              draftSlots={draftSlots}
              daysOptions={daysOptions}
              academyTimeFormat={academyTimeFormat}
              currentLang={currentLang}
              loading={loading}
              onUpdateSlot={handleUpdateDraftSlot}
              onSubmit={handleAddAvailability}
              t={t}
            />
          )}
        </>
      )}
    </div>
  );
}
