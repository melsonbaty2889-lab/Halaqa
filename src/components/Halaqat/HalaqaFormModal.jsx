/* src/components/Halaqat/HalaqaFormModal.jsx */
import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Save, AlertCircle, Calendar, Clock, BookOpen } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import Modal from '@/components/UI/Modal';
import { UI } from '@/theme/styles';
import { Input, Select, CustomTimePicker } from '@/components/UI';
import { supabase } from '@/lib/supabase';
import { getTrackOptions, getTargetAudienceOptions, getHalaqaTypeOptions } from './HalaqaConstants';
import { isStartTimeBeforeEndTime } from '@/utils/dateUtils';
import {
  DEFAULT_TIMEZONE,
  getBrowserTimezone,
  normalizeTimeFormat,
  formatConvertedSlotRange,
  parseClockMinutes
} from '@/utils/timeUtils';
import { getDaysOptions, normalizeDayValue } from '@/constants/days';
import { useAcademy } from '@/context/AcademyContext';
import {
  useTeacherAvailability,
  checkHalaqaAgainstTeacherSchedule
} from '@/hooks/useTeacherAvailability';

const toSafeLocalizedText = (val, currentLang, isRtl) => {
  if (!val) return '';
  if (typeof val === 'string') return val;
  if (typeof val === 'number') return String(val);
  if (typeof val === 'object') {
    return (
      val[currentLang] ||
      (isRtl ? val.ar || val.en : val.en || val.ar) ||
      val.tr ||
      val.fr ||
      val.ur ||
      val.id ||
      Object.values(val).find((v) => typeof v === 'string' && v.trim() !== '') ||
      ''
    );
  }
  return '';
};

const resolveHalaqaDisplayName = (halaqa, currentLang, isRtl) => {
  if (!halaqa) return '';
  return toSafeLocalizedText(halaqa.name, currentLang, isRtl);
};

export default function HalaqaFormModal({
  isOpen,
  open,
  onClose,
  formData = {},
  setFormData,
  handleSubmit,
  onSubmit,
  teachers = [],
  isSubmitting = false
}) {
  const { t, i18n } = useTranslation();
  const currentLang = String(i18n?.language || 'ar').toLowerCase();
  const isRtl = i18n?.dir
    ? i18n.dir() === 'rtl'
    : ['ar', 'ur'].some((lang) => currentLang.startsWith(lang));

  const academyContext = useAcademy() || {};
  const { academy, currentAcademy } = academyContext;
  const activeAcademy = academy || currentAcademy;

  const [timeError, setTimeError] = useState('');
  const [availabilityWarning, setAvailabilityWarning] = useState('');
  const [conflictWarning, setConflictWarning] = useState('');
  const [loading, setLoading] = useState(false);
  const [curriculaOptions, setCurriculaOptions] = useState([]);
  const [loadingCurricula, setLoadingCurricula] = useState(false);

  const daysOptions = getDaysOptions(t);

  const getStoredAcademyId = useCallback(() => {
    try {
      if (activeAcademy?.id) return activeAcademy.id;

      const activeAcademyId =
        localStorage.getItem('active_academy_id') || localStorage.getItem('academy_id');
      if (activeAcademyId) return activeAcademyId;

      const userSession =
        localStorage.getItem('supabase.auth.token') || localStorage.getItem('sb-access-token');
      if (userSession) {
        const parsed = JSON.parse(userSession);
        return parsed?.user?.user_metadata?.academy_id || parsed?.user?.academy_id || null;
      }
    } catch (e) {
      console.warn('Could not retrieve academy_id from storage', e);
    }
    return null;
  }, [activeAcademy?.id]);

  const resolvedAcademyId = formData?.academy_id || formData?.academyId || getStoredAcademyId();
  const academyTz = activeAcademy?.timezone || DEFAULT_TIMEZONE;
  const viewerTz = getBrowserTimezone(academyTz);
  const timeFormat = normalizeTimeFormat(activeAcademy?.time_format, '12h');

  const isVisible = Boolean(isOpen || open);

  const {
    slots: availabilitySlots,
    teacherHalaqas,
    loading: loadingAvailability
  } = useTeacherAvailability({
    academyId: resolvedAcademyId,
    teacherId: formData?.teacher_id,
    enabled: isVisible && Boolean(formData?.teacher_id)
  });

  useEffect(() => {
    if (isVisible) {
      setTimeError('');
      setAvailabilityWarning('');
      setConflictWarning('');
      setLoading(false);
    }
  }, [isVisible]);

  useEffect(() => {
    let active = true;
    async function fetchCurricula() {
      if (!isVisible || !resolvedAcademyId) {
        if (active) setCurriculaOptions([]);
        return;
      }
      setLoadingCurricula(true);
      try {
        const { data, error } = await supabase
          .from('curricula')
          .select('id, title, category, is_active')
          .eq('academy_id', resolvedAcademyId)
          .order('created_at', { ascending: true });

        if (!error && active) {
          const mapped = (Array.isArray(data) ? data : []).map((c) => {
            const label =
              toSafeLocalizedText(c.title, currentLang, isRtl) ||
              t('curriculum.untitled', 'منهج بدون عنوان');
            return {
              value: c.id,
              label
            };
          });
          setCurriculaOptions(mapped);
        }
      } catch (err) {
        console.warn('Could not fetch curricula for halaqa form:', err);
      } finally {
        if (active) setLoadingCurricula(false);
      }
    }
    fetchCurricula();
    return () => {
      active = false;
    };
  }, [isVisible, resolvedAcademyId, currentLang, isRtl, t]);

  const selectedDays = useMemo(
    () =>
      Array.from(
        new Set(
          (Array.isArray(formData?.days_of_week) ? formData.days_of_week : []).map(
            normalizeDayValue
          )
        )
      ).filter(Boolean),
    [formData?.days_of_week]
  );

  const selectedTeacherObj = useMemo(
    () =>
      (Array.isArray(teachers) ? teachers : []).find(
        (tch) => String(tch?.id || tch?.teacher_id) === String(formData?.teacher_id)
      ),
    [teachers, formData?.teacher_id]
  );

  useEffect(() => {
    if (
      !formData?.teacher_id ||
      parseClockMinutes(formData?.start_time || '') === null ||
      parseClockMinutes(formData?.end_time || '') === null
    ) {
      setAvailabilityWarning('');
      setConflictWarning('');
      return;
    }

    const evaluation = checkHalaqaAgainstTeacherSchedule({
      startTime: formData?.start_time,
      endTime: formData?.end_time,
      daysOfWeek: selectedDays,
      availabilitySlots,
      existingHalaqas: teacherHalaqas,
      excludeHalaqaId: formData?.id || null
    });

    if (evaluation.outsideAvailability && availabilitySlots.length > 0) {
      const hasDaySlots =
        selectedDays.length === 0 ||
        availabilitySlots.some((s) =>
          selectedDays.includes(normalizeDayValue(s?.day_of_week))
        );
      setAvailabilityWarning(
        hasDaySlots
          ? t(
              'halaqas.outsideTeacherAvailability',
              'تنبيه: وقت الحلقة المختار يقع خارج حدود فترة توفر المعلم.'
            )
          : t(
              'halaqas.noAvailabilityForSelectedDays',
              'لا توجد فترات توفر مسجلة للمعلم في الأيام المختارة.'
            )
      );
    } else {
      setAvailabilityWarning('');
    }

    if (evaluation.hasConflict) {
      const conflictNames = evaluation.conflictingHalaqas
        .map((h) => resolveHalaqaDisplayName(h, currentLang, isRtl))
        .filter(Boolean)
        .join('، ');
      setConflictWarning(
        conflictNames
          ? `${t(
              'halaqas.teacherScheduleConflict',
              'تنبيه: يوجد تعارض مع حلقة أخرى للمعلم في نفس الموعد:'
            )} ${conflictNames}`
          : t(
              'halaqas.teacherScheduleConflict',
              'تنبيه: يوجد تعارض مع حلقة أخرى للمعلم في نفس الموعد.'
            )
      );
    } else {
      setConflictWarning('');
    }
  }, [
    formData?.teacher_id,
    formData?.start_time,
    formData?.end_time,
    formData?.id,
    selectedDays,
    availabilitySlots,
    teacherHalaqas,
    currentLang,
    isRtl,
    t
  ]);

  const getDayLabel = (rawDay) => {
    const normalized = normalizeDayValue(rawDay);
    const found = daysOptions.find((d) => normalizeDayValue(d?.value) === normalized);
    return found ? found.label : rawDay;
  };

  const handleApplyAvailabilitySlot = (slot) => {
    const normalizedDay = normalizeDayValue(slot?.day_of_week);
    setFormData((prev) => {
      const existingDays = Array.isArray(prev?.days_of_week)
        ? Array.from(new Set(prev.days_of_week.map(normalizeDayValue))).filter(Boolean)
        : [];
      const nextDays =
        existingDays.length === 0 && normalizedDay ? [normalizedDay] : existingDays;

      return {
        ...prev,
        days_of_week: nextDays,
        start_time: slot?.start_time || prev?.start_time || '',
        end_time: slot?.end_time || prev?.end_time || ''
      };
    });

    if (
      slot?.start_time &&
      slot?.end_time &&
      isStartTimeBeforeEndTime(slot.start_time, slot.end_time)
    ) {
      setTimeError('');
    }
  };

  const getCurrentName = () => {
    if (typeof formData?.name_text === 'string' && formData.name_text.trim() !== '') {
      return formData.name_text;
    }
    if (typeof formData?.name === 'string') {
      return formData.name;
    }
    if (typeof formData?.name === 'object' && formData?.name !== null) {
      return (
        formData.name[currentLang] ||
        formData.name.ar ||
        formData.name.en ||
        formData.name.tr ||
        formData.name.fr ||
        formData.name.ur ||
        formData.name.id ||
        Object.values(formData.name)[0] ||
        ''
      );
    }
    return '';
  };

  const extractValue = (val) => {
    if (val && typeof val === 'object' && 'target' in val) {
      return val.target.value;
    }
    return val;
  };

  const handleChange = (field, val) => {
    const value = extractValue(val);
    setFormData((prev) => ({
      ...prev,
      [field]: value
    }));
  };

  const toggleDay = (dayValue) => {
    const normalizedTarget = normalizeDayValue(dayValue);
    setFormData((prev) => {
      const currentDays = (Array.isArray(prev?.days_of_week) ? prev.days_of_week : []).map(
        normalizeDayValue
      );
      const exists = currentDays.includes(normalizedTarget);

      const updatedDays = exists
        ? currentDays.filter((d) => d !== normalizedTarget)
        : [...currentDays, normalizedTarget];

      return { ...prev, days_of_week: Array.from(new Set(updatedDays)) };
    });
  };

  const validateTimes = (startTime, endTime) => {
    if (!startTime || !endTime) {
      setTimeError(t('timeRequiredError', 'يرجى تحديد وقت البدء ووقت الانتهاء للحلقة'));
      return false;
    }
    if (!isStartTimeBeforeEndTime(startTime, endTime)) {
      setTimeError(t('timeCheckError', 'وقت البدء يجب أن يكون قبل وقت الانتهاء'));
      return false;
    }
    setTimeError('');
    return true;
  };

  const handleTimeChange = (field, rawVal) => {
    const val = extractValue(rawVal);
    const newStartTime = field === 'start_time' ? val : formData?.start_time;
    const newEndTime = field === 'end_time' ? val : formData?.end_time;

    handleChange(field, val);
    if (newStartTime && newEndTime) {
      validateTimes(newStartTime, newEndTime);
    } else {
      setTimeError('');
    }
  };

  const handleNameChange = (val) => {
    const value = extractValue(val);
    setFormData((prev) => ({
      ...prev,
      name_text: value,
      name:
        typeof prev?.name === 'object' && prev?.name !== null
          ? { ...prev.name, [currentLang]: value, ar: value }
          : { [currentLang]: value, ar: value }
    }));
  };

  const trackOptions = getTrackOptions(t).filter((o) => o.value !== 'all');
  const audienceOptions = getTargetAudienceOptions(t).filter((o) => o.value !== 'all');
  const typeOptions = getHalaqaTypeOptions(t);

  const teacherSelectOptions = (Array.isArray(teachers) ? teachers : []).map((tch) => ({
    value: tch?.id || tch?.teacher_id,
    label:
      toSafeLocalizedText(tch?.name, currentLang, isRtl) ||
      toSafeLocalizedText(tch?.full_name, currentLang, isRtl) ||
      tch?.email ||
      t('unnamedTeacher', 'معلم بدون اسم')
  }));

  const onSubmitForm = async (e) => {
    if (e && e.preventDefault) {
      e.preventDefault();
    }

    if (loading || isSubmitting) return;

    const rawName = getCurrentName();
    if (!rawName || !rawName.trim()) {
      alert(t('enterHalaqaNameAlert', 'يرجى إدخال اسم الحلقة'));
      return;
    }

    const startTime = formData?.start_time;
    const endTime = formData?.end_time;
    if (!validateTimes(startTime, endTime)) {
      return;
    }

    if (!resolvedAcademyId) {
      alert(
        t(
          'academyErrorAlert',
          'خطأ: لم يتم التعرف على الأكاديمية الحالية، يرجى إعادة تسجيل الدخول.'
        )
      );
      return;
    }

    const cleanDays = Array.from(
      new Set(
        (Array.isArray(formData?.days_of_week) ? formData.days_of_week : []).map(
          normalizeDayValue
        )
      )
    ).filter(Boolean);

    if (formData?.teacher_id) {
      const evaluation = checkHalaqaAgainstTeacherSchedule({
        startTime,
        endTime,
        daysOfWeek: cleanDays,
        availabilitySlots,
        existingHalaqas: teacherHalaqas,
        excludeHalaqaId: formData?.id || null
      });

      if (evaluation.hasConflict) {
        setTimeError(
          t(
            'halaqas.teacherScheduleConflictBlock',
            'لا يمكن حفظ الحلقة لوجود تعارض في الموعد مع حلقة أخرى للمعلم.'
          )
        );
        return;
      }

      if (availabilitySlots.length > 0 && evaluation.outsideAvailability) {
        setTimeError(
          t(
            'halaqas.outsideTeacherAvailabilityBlock',
            'لا يمكن حفظ الحلقة لأن اليوم أو الوقت المختار خارج مواعيد توفر المعلم.'
          )
        );
        return;
      }
    }

    const formattedName =
      typeof formData?.name === 'object' && formData?.name !== null
        ? { ...formData.name, [currentLang]: rawName, ar: rawName }
        : { [currentLang]: rawName, ar: rawName };

    const payload = {
      ...formData,
      academy_id: resolvedAcademyId,
      name: formattedName,
      days_of_week: cleanDays,
      educational_track: formData?.educational_track || null,
      teaching_type: formData?.teaching_type || 'online',
      target_audience: formData?.target_audience || null,
      teacher_id: formData?.teacher_id || null,
      curriculum_id: formData?.curriculum_id || null,
      start_time: startTime,
      end_time: endTime,
      max_students: formData?.max_students ? parseInt(formData.max_students, 10) : null
    };

    delete payload.name_text;
    delete payload.track;
    delete payload.type;
    delete payload.academyId;

    const submitCallback = handleSubmit || onSubmit;
    if (submitCallback) {
      try {
        setLoading(true);
        await submitCallback(payload);
      } catch (err) {
        console.error('Error submitting halaqa form:', err);
      } finally {
        setLoading(false);
      }
    } else {
      alert(t('noSaveFuncAlert', 'خطأ: لم يتم ربط دالة الحفظ بالمودال!'));
    }
  };

  const showLoading = loading || isSubmitting;

  return (
    <Modal
      open={isVisible}
      onClose={onClose}
      title={
        formData?.id
          ? t('editHalaqaTitle', 'تعديل بيانات الحلقة')
          : t('createHalaqaTitle', 'إنشاء حلقة جديدة')
      }
    >
      <form
        onSubmit={onSubmitForm}
        className="flex flex-col flex-1 min-h-0 text-start"
        dir={isRtl ? 'rtl' : 'ltr'}
      >
        <div className="space-y-3 p-1 overflow-y-auto flex-1 pb-3 text-start">
          {/* اسم الحلقة */}
          <div>
            <label className="block text-xs font-bold text-semantic-textPrimary mb-1 text-start">
              {t('halaqaNameLabel', 'اسم الحلقة')}{' '}
              <span className="text-semantic-actionPrimary">*</span>
            </label>
            <Input
              type="text"
              required
              placeholder={t('halaqaNamePlaceholder', 'أدخل اسم الحلقة')}
              value={getCurrentName()}
              onChange={handleNameChange}
            />
          </div>

          {/* المنهج المرتبط بالحلقة */}
          <div>
            <label className="block text-xs font-bold text-semantic-textPrimary mb-1 flex items-center gap-1.5 text-start">
              <BookOpen size={13} className="text-semantic-actionPrimary shrink-0" />
              <span>{t('halaqas.curriculumLabel', 'المنهج المعتمد للحلقة')}</span>
            </label>
            <Select
              title={t('halaqas.curriculumLabel', 'المنهج المعتمد للحلقة')}
              placeholder={
                loadingCurricula
                  ? t('loading', 'جاري التحميل...')
                  : t('halaqas.curriculumPlaceholder', 'اختر المنهج (اختياري)...')
              }
              value={formData?.curriculum_id || ''}
              onChange={(v) => handleChange('curriculum_id', v || null)}
              options={curriculaOptions}
              disabled={loadingCurricula}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div>
              <label className="block text-xs font-bold text-semantic-textPrimary mb-1 text-start">
                {t('trackLabel', 'المسار التعليمي')}
              </label>
              <Select
                title={t('trackLabel', 'المسار التعليمي')}
                placeholder={t('selectPlaceholder', 'اختر...')}
                value={formData?.educational_track || ''}
                onChange={(v) => handleChange('educational_track', v)}
                options={trackOptions}
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-semantic-textPrimary mb-1 text-start">
                {t('teacherLabel', 'المعلم المسؤول')}
              </label>
              <Select
                title={t('teacherLabel', 'المعلم المسؤول')}
                placeholder={t('optionalPlaceholder', 'اختياري...')}
                value={formData?.teacher_id || ''}
                onChange={(v) => handleChange('teacher_id', v)}
                options={teacherSelectOptions}
              />
            </div>
          </div>

          {/* مواعيد توفر المعلم المختار */}
          {formData?.teacher_id && (
            <div className="p-3 rounded-xl bg-semantic-surfaceCard border border-semantic-borderCard space-y-2.5 text-start">
              <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-semantic-borderCard/60 text-xs">
                <span className="font-bold text-semantic-textPrimary flex items-center gap-1.5">
                  <Clock size={13} className="text-semantic-actionPrimary shrink-0" />
                  <span>{t('halaqas.teacherAvailabilityTitle', 'مواعيد توفر المعلم')}</span>
                </span>
                <span className="px-2 py-0.5 rounded-md bg-semantic-surfaceInput text-[10px] font-medium text-semantic-textSecondary">
                  <bdi>{viewerTz}</bdi>
                </span>
              </div>

              {loadingAvailability ? (
                <p className="text-[11px] text-semantic-textMuted py-1">
                  {t('loading', 'جاري التحميل...')}
                </p>
              ) : availabilitySlots.length === 0 ? (
                <p className="text-[11px] text-semantic-textMuted py-1">
                  {t(
                    'halaqas.noTeacherAvailability',
                    'لا توجد فترات توفر مسجلة لهذا المعلم حالياً.'
                  )}
                </p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  {availabilitySlots.map((slot) => {
                    const slotSourceTz =
                      slot?.timezone ||
                      selectedTeacherObj?.timezone ||
                      academyTz ||
                      DEFAULT_TIMEZONE;
                    const converted = formatConvertedSlotRange({
                      startTime: slot.start_time,
                      endTime: slot.end_time,
                      fromTimezone: slotSourceTz,
                      toTimezone: viewerTz,
                      timeFormat,
                      lang: currentLang
                    });
                    const dayText = getDayLabel(slot.day_of_week);
                    const isSlotApplied =
                      formData?.start_time === slot.start_time &&
                      formData?.end_time === slot.end_time;
                    const shiftNote =
                      converted.dayShift > 0
                        ? ` (${t('timezones.nextDayLabel', 'اليوم التالي')})`
                        : converted.dayShift < 0
                        ? ` (${t('timezones.prevDayLabel', 'اليوم السابق')})`
                        : '';

                    return (
                      <button
                        key={slot.id}
                        type="button"
                        onClick={() => handleApplyAvailabilitySlot(slot)}
                        className={`w-full px-2.5 py-2 rounded-xl text-[11px] font-semibold border transition-all cursor-pointer flex items-center justify-between gap-2 text-start ${
                          isSlotApplied
                            ? 'bg-semantic-actionPrimary/15 border-semantic-actionPrimary text-semantic-textPrimary'
                            : 'bg-semantic-surfaceInput/50 border-semantic-borderCard hover:border-semantic-actionPrimary text-semantic-textPrimary'
                        }`}
                      >
                        <span className="font-bold shrink-0">{dayText}</span>
                        <span
                          dir="ltr"
                          className="inline-flex items-center gap-1 text-[11px] font-bold text-semantic-textSecondary shrink-0"
                        >
                          <bdi>{converted.startFormatted}</bdi>
                          <span>-</span>
                          <bdi>{converted.endFormatted}</bdi>
                        </span>
                        {shiftNote && (
                          <span className="text-[10px] text-semantic-actionPrimary shrink-0">
                            {shiftNote}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* أيام الانعقاد */}
          <div>
            <label className="block text-xs font-bold text-semantic-textPrimary mb-1.5 flex items-center gap-1.5 text-start">
              <Calendar size={13} className="text-semantic-actionPrimary shrink-0" />
              <span>{t('daysOfWeekLabel', 'أيام انعقاد الحلقة')}</span>
            </label>
            <div className="flex flex-wrap gap-1.5 justify-start">
              {daysOptions.map((day) => {
                const normalizedDayVal = normalizeDayValue(day.value);
                const isSelected = selectedDays.includes(normalizedDayVal);

                return (
                  <button
                    key={day.value}
                    type="button"
                    onClick={() => toggleDay(day.value)}
                    className={`py-1.5 px-3 rounded-xl text-xs font-bold transition-all cursor-pointer border ${
                      isSelected
                        ? 'bg-semantic-actionPrimary text-white border-semantic-actionPrimary shadow-sm'
                        : 'bg-semantic-surfaceCard text-semantic-textSecondary border-semantic-borderCard hover:border-semantic-actionPrimary/50 hover:text-semantic-textPrimary'
                    }`}
                  >
                    {day.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div>
              <label className="block text-xs font-bold text-semantic-textPrimary mb-1 text-start">
                {t('targetAudienceLabel', 'الفئة المستهدفة')}
              </label>
              <Select
                title={t('targetAudienceLabel', 'الفئة المستهدفة')}
                placeholder={t('selectPlaceholder', 'اختر...')}
                value={formData?.target_audience || ''}
                onChange={(v) => handleChange('target_audience', v)}
                options={audienceOptions}
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-semantic-textPrimary mb-1 text-start">
                {t('halaqaTypeLabel', 'نمط انعقاد الحلقة')}
              </label>
              <Select
                title={t('halaqaTypeLabel', 'نمط انعقاد الحلقة')}
                placeholder={t('selectPlaceholder', 'اختر...')}
                value={formData?.teaching_type || ''}
                onChange={(v) => handleChange('teaching_type', v)}
                options={typeOptions}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <CustomTimePicker
              label={t('startTimeLabel', 'وقت البدء')}
              required
              value={formData?.start_time || ''}
              onChange={(val) => handleTimeChange('start_time', val)}
              error={Boolean(timeError)}
            />

            <CustomTimePicker
              label={t('endTimeLabel', 'وقت الانتهاء')}
              required
              value={formData?.end_time || ''}
              onChange={(val) => handleTimeChange('end_time', val)}
              error={Boolean(timeError)}
            />

            <div>
              <label className="block text-xs font-bold text-semantic-textPrimary mb-1 text-start">
                {t('maxStudentsLabel', 'الحد الأقصى للطلاب')}
              </label>
              <Input
                type="number"
                min="1"
                max="500"
                placeholder={t('enterNumberPlaceholder', 'أدخل العدد')}
                value={formData?.max_students ?? ''}
                onChange={(v) => handleChange('max_students', extractValue(v))}
              />
            </div>
          </div>

          {timeError && (
            <div className="p-2.5 rounded-xl bg-semantic-dangerBg text-semantic-danger text-xs flex items-center gap-2 border border-semantic-danger/30 text-start">
              <AlertCircle size={15} className="shrink-0 text-semantic-danger" />
              <span className="font-semibold">{timeError}</span>
            </div>
          )}

          {!timeError && conflictWarning && (
            <div className="p-2.5 rounded-xl bg-semantic-dangerBg text-semantic-danger text-xs flex items-center gap-2 border border-semantic-danger/30 text-start">
              <AlertCircle size={15} className="shrink-0 text-semantic-danger" />
              <span className="font-semibold">{conflictWarning}</span>
            </div>
          )}

          {!timeError && !conflictWarning && availabilityWarning && (
            <div className="p-2.5 rounded-xl bg-semantic-warningBg text-semantic-warning text-xs flex items-center gap-2 border border-semantic-warning/30 text-start">
              <AlertCircle size={15} className="shrink-0 text-semantic-warning" />
              <span className="font-semibold">{availabilityWarning}</span>
            </div>
          )}
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-semantic-borderCard pt-3 mt-auto shrink-0 bg-semantic-surfaceCard">
          <button
            type="button"
            onClick={onClose}
            disabled={showLoading}
            className={`${UI.btnSecondary} text-xs py-2.5 px-4 rounded-xl font-bold cursor-pointer`}
          >
            {t('cancel', 'إلغاء')}
          </button>
          <button
            type="submit"
            disabled={showLoading}
            className={`${UI.btnPrimary} text-xs py-2.5 px-6 rounded-xl font-extrabold transition-opacity flex items-center gap-1.5 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed`}
          >
            <Save size={14} className={showLoading ? 'animate-spin' : ''} />
            <span>
              {showLoading
                ? t('saving', 'جاري الحفظ...')
                : formData?.id
                ? t('saveChanges', 'حفظ التعديلات')
                : t('createNewHalaqa', 'إنشاء الحلقة')}
            </span>
          </button>
        </div>
      </form>
    </Modal>
  );
}
