/* src/components/Teachers/TeacherAvailabilityManager.jsx */
import React, { useState, useEffect } from 'react';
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

export default function TeacherAvailabilityManager({ academyId, teacherId }) {
  const { t, i18n } = useTranslation();
  const currentLang = i18n?.language || 'ar';
  const isRtl = ['ar', 'ur'].includes(currentLang);

  const [teachers, setTeachers] = useState([]);
  const [selectedTeacher, setSelectedTeacher] = useState(teacherId || '');
  const [availabilityList, setAvailabilityList] = useState([]);
  const [draftSlots, setDraftSlots] = useState([createEmptySlot('Saturday')]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState(null);

  const daysOptions = getDaysOptions(t);

  useEffect(() => {
    if (!teacherId) {
      fetchTeachers();
    }
  }, [teacherId]);

  useEffect(() => {
    const targetId = teacherId || selectedTeacher;
    if (targetId) {
      fetchAvailability(targetId);
    }
  }, [teacherId, selectedTeacher]);

  const fetchTeachers = async () => {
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
        if (!selectedTeacher && !teacherId) setSelectedTeacher(data[0].id);
      }
    } catch (err) {
      console.error('خطأ في جلب قائمة المعلمين:', err.message);
    }
  };

  const fetchAvailability = async (tId) => {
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
  };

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
        <h3 className="text-xs font-bold text-semantic-textSecondary">
          {t('teachers.registeredSlots', 'جدول المواعيد المسجلة')} (<bdi>{availabilityList.length}</bdi>)
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {availabilityList.length === 0 ? (
            <p className="text-xs text-semantic-textMuted py-6 col-span-2 text-center bg-semantic-surfaceCard rounded-xl border border-semantic-borderCard">
              {t('teachers.noSlotsFound', 'لا توجد مواعيد توفر مسجلة لهذا المعلم.')}
            </p>
          ) : (
            availabilityList.map((item) => (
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
                      <bdi>{item.start_time}</bdi> - <bdi>{item.end_time}</bdi>
                    </span>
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
            ))
          )}
        </div>
      </div>
    </div>
  );
}
