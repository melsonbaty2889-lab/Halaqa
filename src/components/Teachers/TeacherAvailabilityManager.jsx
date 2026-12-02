/* src/components/Teachers/TeacherAvailabilityManager.jsx */
import React, { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/lib/supabase';
import { Calendar, Clock, Plus, Save, Trash2, CheckCircle2, AlertCircle, Power, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { UI } from '@/theme/styles';
import { Select } from '@/components/UI';
import CustomTimePicker from '@/components/UI/CustomTimePicker';
import { getDaysOptions } from '@/constants/days';

const createEmptySlot = (defaultDay = 'Saturday') => ({
  tempId: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
  day_of_week: defaultDay,
  start_time: '16:00',
  end_time: '18:00'
});

const formatTimeDisplay = (timeStr, timeFormat = '12h', isAr = true) => {
  if (!timeStr || typeof timeStr !== 'string') return '';
  const parts = timeStr.split(':');
  if (parts.length < 2) return timeStr;

  const hours24 = Number(parts[0]);
  const minutes = String(parts[1]).padStart(2, '0');
  if (Number.isNaN(hours24)) return timeStr;

  if (timeFormat === '24h') {
    return `${String(hours24).padStart(2, '0')}:${minutes}`;
  }

  const period = hours24 >= 12 ? (isAr ? 'م' : 'PM') : (isAr ? 'ص' : 'AM');
  const hours12 = hours24 % 12 === 0 ? 12 : hours24 % 12;
  return `${String(hours12).padStart(2, '0')}:${minutes} ${period}`;
};

export default function TeacherAvailabilityManager({ academyId, teacherId }) {
  const { t, i18n } = useTranslation();
  const currentLang = String(i18n?.language || 'ar').toLowerCase();
  const isRtl = ['ar', 'ur'].some((lang) => currentLang.startsWith(lang));
  const isAr = currentLang.startsWith('ar');

  const [teachers, setTeachers] = useState([]);
  const [selectedTeacher, setSelectedTeacher] = useState(teacherId || '');
  const [availabilityList, setAvailabilityList] = useState([]);
  const [draftSlots, setDraftSlots] = useState([createEmptySlot('Saturday')]);
  const [academyTimeFormat, setAcademyTimeFormat] = useState('12h');
  const [academyTimezone, setAcademyTimezone] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState(null);

  const daysOptions = getDaysOptions(t);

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
      if (data && data.length > 0) {
        setTeachers(data);
        setSelectedTeacher((prev) => prev || (!teacherId ? data[0].id : prev));
      }
    } catch (err) {
      console.error('خطأ في جلب قائمة المعلمين:', err.message);
    }
  }, [academyId, teacherId]);

  const fetchAvailability = useCallback(
    async (tId) => {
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
    const targetId = teacherId || selectedTeacher;
    if (targetId) {
      fetchAvailability(targetId);
    }
  }, [teacherId, selectedTeacher, fetchAvailability]);

  const handleAddDraftSlot = () => {
    const lastSlot = draftSlots[draftSlots.length - 1];
    setDraftSlots((prev) => [
      ...prev,
      createEmptySlot(lastSlot?.day_of_week || 'Saturday')
    ]);
  };

  const handleUpdateDraftSlot = (tempId, field, value) => {
    setDraftSlots((prev) =>
      prev.map((slot) => (slot.tempId === tempId ? { ...slot, [field]: value } : slot))
    );
  };

  const handleRemoveDraftSlot = (tempId) => {
    if (draftSlots.length === 1) return;
    setDraftSlots((prev) => prev.filter((slot) => slot.tempId !== tempId));
  };

  const hasInternalOverlap = (slots) => {
    for (let i = 0; i < slots.length; i += 1) {
      for (let j = i + 1; j < slots.length; j += 1) {
        if (slots[i].day_of_week === slots[j].day_of_week) {
          const isOverlapping =
            slots[i].start_time < slots[j].end_time &&
            slots[j].start_time < slots[i].end_time;
          if (isOverlapping) return true;
        }
      }
    }
    return false;
  };

  const handleAddAvailability = async (e) => {
    e.preventDefault();
    const targetTeacher = teacherId || selectedTeacher;

    if (!targetTeacher) {
      setMessage({ type: 'error', text: t('teachers.selectTeacherFirst', 'يرجى اختيار المعلم أولاً.') });
      return;
    }

    if (!academyId) {
      setMessage({ type: 'error', text: t('teachers.missingAcademyId', 'تعذر تحديد الأكاديمية الحالية للحفظ.') });
      return;
    }

    const hasInvalidRange = draftSlots.some((slot) => slot.start_time >= slot.end_time);
    if (hasInvalidRange) {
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
      const rowsToInsert = draftSlots.map((slot) => ({
        academy_id: academyId,
        teacher_id: targetTeacher,
        day_of_week: slot.day_of_week,
        start_time: slot.start_time,
        end_time: slot.end_time,
        timezone: academyTimezone || 'UTC',
        is_active: true
      }));

      const { error } = await supabase
        .from('teacher_availability')
        .insert(rowsToInsert);

      if (error) throw error;

      setMessage({ type: 'success', text: t('teachers.availabilityAddedSuccess', 'تم حفظ مواعيد التوفر بنجاح!') });
      setDraftSlots([createEmptySlot('Saturday')]);
      fetchAvailability(targetTeacher);
    } catch (err) {
      setMessage({ type: 'error', text: t('common.errorOccurred', 'حدث خطأ أثناء الحفظ: ') + err.message });
    } finally {
      setLoading(false);
    }
  };

  const handleToggleSlotStatus = async (id, currentStatus) => {
    const targetTeacher = teacherId || selectedTeacher;
    try {
      const { error } = await supabase
        .from('teacher_availability')
        .update({ is_active: !currentStatus })
        .eq('id', id);

      if (error) throw error;
      fetchAvailability(targetTeacher);
    } catch (err) {
      console.error('خطأ في تحديث حالة الموعد:', err.message);
    }
  };

  const handleDelete = async (id) => {
    const targetTeacher = teacherId || selectedTeacher;
    try {
      const { error } = await supabase
        .from('teacher_availability')
        .update({
          is_archived: true,
          archived_at: new Date().toISOString()
        })
        .eq('id', id);

      if (error) throw error;
      fetchAvailability(targetTeacher);
    } catch (err) {
      console.error('خطأ في الحذف:', err.message);
    }
  };

  const teacherSelectOptions = teachers.map((item) => ({
    value: item.id,
    label: item.name
  }));

  const timeFormatLabel =
    academyTimeFormat === '24h'
      ? t('settings.timeFormat24h', '24 ساعة')
      : t('settings.timeFormat12h', '12 ساعة (ص / م)');

  return (
    <div
      dir={isRtl ? 'rtl' : 'ltr'}
      className="w-full flex flex-col gap-5"
    >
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
              onChange={(v) => setSelectedTeacher(v)}
              options={teacherSelectOptions}
            />
          </div>
        </div>
      )}

      {message && (
        <div className={`p-3 rounded-xl flex items-center gap-2 text-xs font-bold ${
          message.type === 'success'
            ? 'bg-semantic-successBg text-semantic-success border border-semantic-successBorder/30'
            : 'bg-semantic-dangerBg text-semantic-danger border border-semantic-danger/30'
        }`}>
          {message.type === 'success' ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertCircle className="w-4 h-4 shrink-0" />}
          <span>{message.text}</span>
        </div>
      )}

      <form onSubmit={handleAddAvailability} className="bg-semantic-surfaceInput/40 p-3.5 rounded-xl border border-semantic-borderCard space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs sm:text-sm font-bold text-semantic-actionPrimary">
            <Plus className="w-4 h-4" />
            <span>{t('teachers.addNewSlot', 'إضافة فترات توفر جديدة')}</span>
          </div>

          <button
            type="button"
            onClick={handleAddDraftSlot}
            className="text-xs font-bold px-3 py-1.5 rounded-lg bg-semantic-actionPrimary/15 text-semantic-actionPrimary border border-semantic-actionPrimary/30 hover:bg-semantic-actionPrimary/25 transition-colors flex items-center gap-1 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{t('teachers.addAnotherSlot', 'إضافة فترة أخرى')}</span>
          </button>
        </div>

        <div className="space-y-3">
          {draftSlots.map((slot, index) => (
            <div
              key={slot.tempId}
              className="p-3 rounded-xl bg-semantic-surfaceCard border border-semantic-borderCard space-y-2.5"
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-semantic-textSecondary">
                  {t('teachers.slotNumber', 'الفترة')} #<bdi>{index + 1}</bdi>
                </span>
                {draftSlots.length > 1 && (
                  <button
                    type="button"
                    onClick={() => handleRemoveDraftSlot(slot.tempId)}
                    className="p-1 rounded-lg text-semantic-danger hover:bg-semantic-dangerBg transition-colors cursor-pointer"
                    title={t('common.remove', 'إزالة')}
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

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
          ))}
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

      <div className="flex flex-col gap-3">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1.5">
          <h3 className="text-xs font-bold text-semantic-textSecondary">
            {t('teachers.registeredSlots', 'جدول المواعيد المسجلة')} (<bdi>{availabilityList.length}</bdi>)
          </h3>
          {(academyTimezone || academyTimeFormat) && (
            <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-semantic-textMuted">
              {academyTimezone && <bdi>{academyTimezone}</bdi>}
              {academyTimezone && academyTimeFormat && <span>•</span>}
              <bdi>{timeFormatLabel}</bdi>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {availabilityList.length === 0 ? (
            <p className="text-xs text-semantic-textMuted py-6 col-span-2 text-center bg-semantic-surfaceCard rounded-xl border border-semantic-borderCard">
              {t('teachers.noSlotsFound', 'لا توجد مواعيد توفر مسجلة لهذا المعلم.')}
            </p>
          ) : (
            availabilityList.map((item) => {
              const startFormatted = formatTimeDisplay(item.start_time, academyTimeFormat, isAr);
              const endFormatted = formatTimeDisplay(item.end_time, academyTimeFormat, isAr);
              const effectiveTimezone = academyTimezone || item.timezone;
              const hasDifferentSavedTimezone =
                Boolean(item.timezone) &&
                Boolean(academyTimezone) &&
                item.timezone !== academyTimezone;

              return (
                <div
                  key={item.id}
                  className={`p-3.5 bg-semantic-surfaceCard rounded-xl border border-semantic-borderCard flex items-center justify-between transition-opacity ${
                    item.is_active === false ? 'opacity-60' : 'opacity-100'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className={`p-2 rounded-lg ${item.is_active !== false ? 'bg-semantic-actionPrimary/10 text-semantic-actionPrimary' : 'bg-semantic-surfaceInput text-semantic-textSecondary'}`}>
                      <Clock className="w-4 h-4" />
                    </div>
                    <div className="flex flex-col gap-0.5">
                      <span className="text-xs font-bold text-semantic-textPrimary">
                        {daysOptions.find((d) => d.value === item.day_of_week)?.label || item.day_of_week}
                      </span>
                      <span className="text-[11px] text-semantic-textSecondary">
                        {t('teachers.fromPrefix', 'من')} <bdi>{startFormatted}</bdi> {t('teachers.toPrefix', 'إلى')} <bdi>{endFormatted}</bdi>
                      </span>
                      {effectiveTimezone && (
                        <span className="text-[10px] text-semantic-textMuted">
                          <bdi>{effectiveTimezone}</bdi>
                          {hasDifferentSavedTimezone && (
                            <>
                              {' • '}
                              <bdi>
                                {t('teachers.savedTimezone', 'مسجل:')} {item.timezone}
                              </bdi>
                            </>
                          )}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleToggleSlotStatus(item.id, item.is_active)}
                      className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                        item.is_active !== false
                          ? 'bg-semantic-successBg text-semantic-success hover:bg-semantic-success/20'
                          : 'bg-semantic-surfaceInput text-semantic-textSecondary hover:bg-semantic-borderCard'
                      }`}
                      title={item.is_active !== false ? t('common.active', 'نشط') : t('common.inactive', 'غير نشط')}
                    >
                      <Power className="w-4 h-4" />
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDelete(item.id)}
                      className="p-1.5 rounded-lg bg-semantic-dangerBg text-semantic-danger hover:bg-semantic-danger/20 transition-colors cursor-pointer"
                      title={t('common.delete', 'حذف')}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
