/* src/components/Teachers/AddStaffModal.jsx */
import React, { useState, useEffect, useMemo } from 'react';
import { supabase } from '@/lib/supabase';
import { UserPlus, Save, Award, Wallet, CheckCircle2, AlertCircle } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import Modal from '@/components/UI/Modal';
import { UI } from '@/theme/styles';
import { Input, Select } from '@/components/UI';
import PhoneInput from '@/components/UI/PhoneInput';
import { parsePhoneNumber, normalizePhone } from '@/utils/formatters';
import { COUNTRIES_LIST, COUNTRIES_MAP } from '@/constants/countries';
import { getTimezoneOptions } from '@/constants/timezones';
import { getCurrencies } from '@/constants/currencies';
import { getIjazatOptions } from '@/constants/ijazat';
import { getStaffTitles } from '@/constants/staffTitles';

const INITIAL_FORM_DATA = {
  name: '',
  email: '',
  phone: '',
  countryCode: '',
  role: '',
  title: '',
  teachingMode: 'online',
  experienceYears: '0',
  isTeaching: true,
  country: '',
  timezone: '',
  ijazat: [],
  compensationType: '',
  hourlyRate: '',
  monthlySalary: '',
  currency: ''
};

const ALLOWED_TEACHING_MODES = ['online', 'offline', 'hybrid'];

const extractValue = (val) =>
  val && typeof val === 'object' && 'target' in val ? val.target.value : val;

const parseTeacherPhone = (rawPhone) => {
  const clean = String(rawPhone || '').trim();
  if (!clean) return { countryCode: '', phone: '' };

  const { dialCode, phone } = parsePhoneNumber(clean);
  if (dialCode) {
    return {
      countryCode: dialCode,
      phone: phone || ''
    };
  }

  return { countryCode: '', phone: phone || clean };
};

const mapTeacherToForm = (teacher) => {
  if (!teacher) return INITIAL_FORM_DATA;
  const meta = teacher.metadata && typeof teacher.metadata === 'object' ? teacher.metadata : {};
  const compType = teacher.employment_type || '';
  const { countryCode, phone } = parseTeacherPhone(teacher.phone);
  const mappedRole =
    meta.system_role ||
    (teacher.specialization === 'manager' || teacher.specialization === 'admin'
      ? 'manager'
      : 'teacher');

  return {
    name: teacher.name || '',
    email: teacher.email || '',
    phone,
    countryCode,
    role: mappedRole,
    title: meta.selected_title || teacher.specialization || '',
    teachingMode: ALLOWED_TEACHING_MODES.includes(teacher.teaching_mode)
      ? teacher.teaching_mode
      : 'online',
    experienceYears:
      teacher.experience_years !== null && teacher.experience_years !== undefined
        ? String(teacher.experience_years)
        : '0',
    isTeaching:
      teacher.is_teaching !== undefined && teacher.is_teaching !== null
        ? Boolean(teacher.is_teaching)
        : mappedRole !== 'manager',
    country: teacher.country || '',
    timezone: teacher.timezone || '',
    ijazat: Array.isArray(teacher.ijazas) ? teacher.ijazas : [],
    compensationType: compType,
    hourlyRate: compType === 'hourly' && teacher.hourly_rate ? String(teacher.hourly_rate) : '',
    monthlySalary:
      compType === 'monthly' && teacher.monthly_salary ? String(teacher.monthly_salary) : '',
    currency: meta.currency || ''
  };
};

export default function AddStaffModal({
  isOpen,
  open,
  onClose,
  onSuccess,
  onSubmit,
  handleSubmit: propsHandleSubmit,
  academyId,
  initialTeacher = null
}) {
  const { t, i18n } = useTranslation();
  const currentLang = String(i18n?.language || 'ar').toLowerCase();
  const isRtl = ['ar', 'ur'].some((lang) => currentLang.startsWith(lang));

  const isEditMode = Boolean(initialTeacher?.id);
  const [formData, setFormData] = useState(INITIAL_FORM_DATA);
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', message: '' });

  const isModalVisible = Boolean(isOpen || open);

  useEffect(() => {
    if (!isModalVisible) return;
    setFeedback({ type: '', message: '' });
    setFormData(isEditMode ? mapTeacherToForm(initialTeacher) : INITIAL_FORM_DATA);
  }, [isModalVisible, isEditMode, initialTeacher]);

  const titlesList = useMemo(() => getStaffTitles(t), [t]);
  const allowedSpecializations = useMemo(
    () => titlesList.map((item) => item.value),
    [titlesList]
  );
  const timezoneOptions = useMemo(() => getTimezoneOptions(t), [t]);
  const ijazatOptions = useMemo(() => getIjazatOptions(t), [t]);
  const allowedIjazaIds = useMemo(
    () => new Set(ijazatOptions.map((item) => item.id)),
    [ijazatOptions]
  );
  const currenciesList = useMemo(() => getCurrencies(t), [t]);

  const teachingModeOptions = useMemo(
    () => [
      { value: 'online', label: t('teachers.modeOnline', 'أونلاين') },
      { value: 'offline', label: t('teachers.modeOffline', 'حضوري') },
      { value: 'hybrid', label: t('teachers.modeHybrid', 'مدمج') }
    ],
    [t]
  );

  const currencyByCountry = useMemo(
    () =>
      currenciesList.reduce((acc, curr) => {
        if (curr.countryCode && !acc[curr.countryCode]) {
          acc[curr.countryCode] = curr.code;
        }
        return acc;
      }, {}),
    [currenciesList]
  );

  const roleOptions = useMemo(
    () => [
      { value: 'teacher', label: t('staff.roles.teacher', 'معلّم / محفّظ') },
      { value: 'manager', label: t('staff.roles.manager', 'مشرف إداري') }
    ],
    [t]
  );

  const countryOptions = useMemo(
    () =>
      COUNTRIES_LIST.map((c) => ({
        value: c.code,
        label: `${c.flag} ${currentLang.startsWith('en') ? c.nameEn : c.nameAr} (${c.dialCode})`
      })),
    [currentLang]
  );

  const compensationOptions = useMemo(
    () => [
      { value: 'volunteer', label: t('staff.compensation.volunteer', 'تطوعي (بدون مقابل مالي)') },
      { value: 'hourly', label: t('staff.compensation.hourly', 'أجر بالساعة / الحصة') },
      { value: 'monthly', label: t('staff.compensation.monthly', 'راتب شهري ثابت') }
    ],
    [t]
  );

  const currencyOptions = useMemo(
    () =>
      currenciesList.map((c) => ({
        value: c.code,
        label: `${c.code} (${c.symbol}) - ${c.name}`
      })),
    [currenciesList]
  );

  const handleChange = (field, val) => {
    const value = extractValue(val);
    setFormData((prev) => {
      const updated = { ...prev, [field]: value };

      if (field === 'role') {
        updated.isTeaching = value !== 'manager';
      }

      if (field === 'country') {
        const countryData = COUNTRIES_MAP[value];
        if (countryData?.timezone) updated.timezone = countryData.timezone;
        const matchedCurrency = currencyByCountry[value] || (value === 'TR' ? 'TRY' : '');
        if (matchedCurrency) updated.currency = matchedCurrency;
      }

      if (field === 'compensationType' && value === 'volunteer') {
        updated.hourlyRate = '';
        updated.monthlySalary = '';
      }

      return updated;
    });
  };

  const handleIjazatChange = (ijazaId) => {
    setFormData((prev) => ({
      ...prev,
      ijazat: prev.ijazat.includes(ijazaId)
        ? prev.ijazat.filter((i) => i !== ijazaId)
        : [...prev.ijazat, ijazaId]
    }));
  };

  const onSubmitForm = async (e) => {
    if (e?.preventDefault) e.preventDefault();

    if (!formData.name.trim()) {
      setFeedback({
        type: 'error',
        message: t('staff.errors.nameRequired', 'يرجى إدخال اسم الكادر كاملاً')
      });
      return;
    }

    setLoading(true);
    setFeedback({ type: '', message: '' });

    try {
      const submitCallback = propsHandleSubmit || onSubmit;

      if (submitCallback) {
        await submitCallback(formData, initialTeacher);
      } else {
        const dbEmploymentType = ['volunteer', 'hourly', 'monthly'].includes(
          formData.compensationType
        )
          ? formData.compensationType
          : 'monthly';

        const parsedHourly =
          dbEmploymentType === 'hourly' ? Math.max(0, parseFloat(formData.hourlyRate) || 0) : 0;

        const parsedMonthly =
          dbEmploymentType === 'monthly'
            ? Math.max(0, parseFloat(formData.monthlySalary || formData.hourlyRate) || 0)
            : 0;

        const rawPhone = String(formData.phone || '').trim();
        const dialDigits = String(formData.countryCode || '').replace(/\D/g, '');
        const countryObj = COUNTRIES_LIST.find(
          (c) => String(c.dialCode || '').replace(/\D/g, '') === dialDigits
        );
        const normalizedPhone = rawPhone
          ? normalizePhone(rawPhone, countryObj?.code || formData.countryCode || '')
          : '';
        const fullPhoneNumber = normalizedPhone ? `+${normalizedPhone}` : rawPhone || null;

        const fallbackSpecialization = allowedSpecializations[0] || 'quran_teacher';
        const rawTitle = formData.title || '';
        const validSpecialization = allowedSpecializations.includes(rawTitle)
          ? rawTitle
          : fallbackSpecialization;

        const validTeachingMode = ALLOWED_TEACHING_MODES.includes(formData.teachingMode)
          ? formData.teachingMode
          : 'online';

        const parsedExperience = Math.min(
          60,
          Math.max(0, parseInt(formData.experienceYears, 10) || 0)
        );

        const validIjazas = formData.isTeaching
          ? (formData.ijazat || []).filter((item) => allowedIjazaIds.has(item))
          : [];

        const existingMeta =
          isEditMode && initialTeacher?.metadata && typeof initialTeacher.metadata === 'object'
            ? initialTeacher.metadata
            : {};

        const payload = {
          name: formData.name.trim(),
          email: formData.email.trim() || null,
          phone: fullPhoneNumber,
          specialization: validSpecialization,
          teaching_mode: validTeachingMode,
          experience_years: parsedExperience,
          is_teaching: Boolean(formData.isTeaching),
          country: formData.country || null,
          timezone: formData.timezone || 'UTC',
          ijazas: validIjazas,
          employment_type: dbEmploymentType,
          hourly_rate: parsedHourly,
          monthly_salary: parsedMonthly,
          metadata: {
            ...existingMeta,
            currency: formData.currency || null,
            system_role: formData.role || 'teacher',
            selected_title: formData.title || validSpecialization
          }
        };

        const effectiveAcademyId = academyId || initialTeacher?.academy_id || null;
        if (!effectiveAcademyId && !isEditMode) {
          throw new Error(t('staff.errors.academyRequired', 'معرف الأكاديمية غير متوفر'));
        }

        let teacherId = initialTeacher?.id || null;
        let isExistingConflict = false;

        if (!isEditMode) {
          const { data: rpcData, error: rpcError } = await supabase.rpc(
            'admin_upsert_role_member',
            {
              p_academy_id: effectiveAcademyId,
              p_role: 'teacher',
              p_name: formData.name.trim(),
              p_email: formData.email.trim() || null,
              p_phone: fullPhoneNumber,
              p_user_id: initialTeacher?.user_id || null
            }
          );

          if (rpcError) throw rpcError;
          teacherId = rpcData?.record_id;
          if (!teacherId) {
            throw new Error(t('staff.errors.missingRecordId', 'تعذر تحديد سجل المعلم'));
          }

          isExistingConflict =
            rpcData?.action === 'linked_or_updated' || rpcData?.action === 'already_linked';

          if (isExistingConflict) {
            const { data: existingRow } = await supabase
              .from('teachers')
              .select('name')
              .eq('id', teacherId)
              .maybeSingle();

            const existingName = existingRow?.name || '';
            const rawMsg = existingName
              ? t(
                  'staff.errors.duplicateWithName',
                  'رقم الهاتف أو البريد مسجل بالفعل لكادر آخر باسم: {{name}}. يرجى تعديل السجل الموجود بدلاً من إضافة سجل جديد.'
                )
              : t(
                  'staff.errors.duplicate',
                  'رقم الهاتف أو البريد مسجل بالفعل لكادر آخر في هذه الأكاديمية'
                );

            const normalizedRaw = String(rawMsg || '').trim();
            const isMissingOrLiteralKey =
              !normalizedRaw ||
              normalizedRaw === 'staff.errors.duplicateWithName' ||
              normalizedRaw === 'staff.errors.duplicate' ||
              normalizedRaw === 'duplicateWithName' ||
              normalizedRaw === 'duplicate' ||
              normalizedRaw === 'fallbackMsg';

            const safeMsg = isMissingOrLiteralKey
              ? existingName
                ? `رقم الهاتف أو البريد مسجل بالفعل لكادر آخر باسم: ${existingName}. يرجى تعديل السجل الموجود بدلاً من إضافة سجل جديد.`
                : 'رقم الهاتف أو البريد مسجل بالفعل لكادر آخر في هذه الأكاديمية'
              : normalizedRaw.replace(/\{\{\s*name\s*\}\}/g, existingName);

            throw new Error(safeMsg);
          }
        }

        const { error: updateError } = await supabase
          .from('teachers')
          .update(payload)
          .eq('id', teacherId);

        if (updateError) throw updateError;

        if (effectiveAcademyId && teacherId && !isExistingConflict) {
          const { error: relError } = await supabase
            .from('academy_teachers')
            .upsert(
              [{ academy_id: effectiveAcademyId, teacher_id: teacherId, is_active: true }],
              { onConflict: 'academy_id,teacher_id' }
            );
          if (relError) throw relError;
        }
      }

      setFeedback({
        type: 'success',
        message: isEditMode
          ? t('staff.success.updated', 'تم تحديث البيانات بنجاح!')
          : t('staff.success.saved', 'تمت إضافة البيانات بنجاح!')
      });
      setTimeout(() => {
        if (onSuccess) onSuccess();
        onClose();
      }, 1200);
    } catch (err) {
      setFeedback({
        type: 'error',
        message:
          err.message ||
          t('common.errorOccurred', 'حدث خطأ أثناء حفظ البيانات، يرجى المحاولة لاحقاً')
      });
    } finally {
      setLoading(false);
    }
  };

  const selectPlaceholder = t('selectPlaceholder', 'اختر...');
  const titleFieldLabel = t('staff.fields.title', 'الصفة / المسمى العلمي');
  const teachingModeLabel = t('teachers.teachingMode', 'نظام التدريس');
  const countryLabel = t('staff.fields.country', 'بلد الإقامة');
  const timezoneLabel = t('staff.fields.timezone', 'المنطقة الزمنية');
  const roleFieldLabel = t('staff.fields.role', 'صلاحيات لوحة التحكم');
  const compensationLabel = t('staff.financial.title', 'المستحقات المالية');
  const currencyLabel = t('staff.financial.currency', 'عملة التعامل');
  const isHourly = formData.compensationType === 'hourly';
  const SubmitIcon = isEditMode ? Save : UserPlus;

  return (
    <Modal
      open={isModalVisible}
      onClose={onClose}
      title={
        isEditMode
          ? t('staff.editTitle', 'تعديل بيانات المعلم / الكادر')
          : t('staff.addTitle', 'إضافة كادر تعليمي / إداري جديد')
      }
    >
      <form
        onSubmit={onSubmitForm}
        className="flex flex-col flex-1 min-h-0 text-start"
        dir={isRtl ? 'rtl' : 'ltr'}
      >
        <div className="space-y-3.5 p-1 overflow-y-auto flex-1 pb-3">
          {feedback.message && (
            <div
              className={`p-3 rounded-xl text-xs font-bold mb-2 flex items-center gap-2 border ${
                feedback.type === 'success'
                  ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-400'
                  : 'bg-semantic-dangerBg border-semantic-danger/30 text-semantic-danger'
              }`}
            >
              {feedback.type === 'success' ? (
                <CheckCircle2 size={16} className="shrink-0" />
              ) : (
                <AlertCircle size={16} className="shrink-0" />
              )}
              <span>{feedback.message}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div>
              <label className="block text-xs font-bold text-semantic-textPrimary mb-1">
                {t('staff.fields.fullName', 'الاسم الكامل')}{' '}
                <span className="text-semantic-actionPrimary">*</span>
              </label>
              <Input
                type="text"
                required
                value={formData.name}
                onChange={(v) => handleChange('name', v)}
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-semantic-textPrimary mb-1">
                {titleFieldLabel}
              </label>
              <Select
                title={titleFieldLabel}
                placeholder={selectPlaceholder}
                value={formData.title}
                onChange={(v) => handleChange('title', v)}
                options={titlesList}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div>
              <label className="block text-xs font-bold text-semantic-textPrimary mb-1">
                {teachingModeLabel}
              </label>
              <Select
                title={teachingModeLabel}
                placeholder={selectPlaceholder}
                value={formData.teachingMode}
                onChange={(v) => handleChange('teachingMode', v)}
                options={teachingModeOptions}
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-semantic-textPrimary mb-1">
                {t('teachers.experienceYears', 'سنوات الخبرة')}
              </label>
              <Input
                type="number"
                min="0"
                max="60"
                value={formData.experienceYears}
                onChange={(v) => handleChange('experienceYears', v)}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div>
              <label className="block text-xs font-bold text-semantic-textPrimary mb-1">
                {countryLabel}
              </label>
              <Select
                title={countryLabel}
                placeholder={selectPlaceholder}
                value={formData.country}
                onChange={(v) => handleChange('country', v)}
                options={countryOptions}
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-semantic-textPrimary mb-1">
                {timezoneLabel}
              </label>
              <Select
                title={timezoneLabel}
                placeholder={selectPlaceholder}
                value={formData.timezone}
                onChange={(v) => handleChange('timezone', v)}
                options={timezoneOptions}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div>
              <label className="block text-xs font-bold text-semantic-textPrimary mb-1">
                {t('staff.fields.email', 'البريد الإلكتروني')}
              </label>
              <Input
                type="email"
                value={formData.email}
                onChange={(v) => handleChange('email', v)}
                dir="ltr"
              />
            </div>

            <div>
              <PhoneInput
                label={t('staff.fields.phone', 'رقم التواصل (واتساب)')}
                countryCode={formData.countryCode}
                phone={formData.phone}
                onCountryChange={(code) => handleChange('countryCode', code)}
                onPhoneChange={(v) => handleChange('phone', v)}
                lang={currentLang}
                isRtl={isRtl}
                t={t}
              />
            </div>
          </div>

          <div className="space-y-2.5">
            <div>
              <label className="block text-xs font-bold text-semantic-textPrimary mb-1">
                {roleFieldLabel}
              </label>
              <Select
                title={roleFieldLabel}
                placeholder={selectPlaceholder}
                value={formData.role}
                onChange={(v) => handleChange('role', v)}
                options={roleOptions}
              />
            </div>

            <label className="flex items-center gap-2.5 p-2.5 rounded-xl text-xs cursor-pointer transition border border-semantic-borderCard bg-semantic-surfaceInput/40 text-semantic-textPrimary">
              <input
                type="checkbox"
                checked={Boolean(formData.isTeaching)}
                onChange={(e) => handleChange('isTeaching', e.target.checked)}
                className="w-4 h-4 rounded border-semantic-borderInput bg-semantic-surfaceInput text-semantic-actionPrimary focus:ring-0 cursor-pointer shrink-0"
              />
              <span className="font-bold">
                {t(
                  'teachers.isTeachingLabel',
                  'معلم مباشر (يُدرّس حلقات / طلاب فعلياً)'
                )}
              </span>
            </label>
          </div>

          <div className="pt-1">
            <label className="text-xs font-bold text-semantic-actionPrimary mb-2 flex items-center gap-1.5">
              <Award className="w-4 h-4" />
              <span>{t('staff.ijazat.title', 'الإجازات والسند القرآني')}</span>
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2 bg-semantic-surfaceInput/40 p-3 rounded-xl border border-semantic-borderCard">
              {ijazatOptions.map((item) => {
                const isChecked = formData.ijazat.includes(item.id);
                return (
                  <label
                    key={item.id}
                    className={`flex items-center gap-2.5 p-2 rounded-xl text-xs cursor-pointer transition border ${
                      isChecked
                        ? 'bg-semantic-actionPrimary/15 border-semantic-actionPrimary/40 text-semantic-textPrimary font-bold shadow-sm'
                        : 'border-semantic-borderCard/50 text-semantic-textSecondary hover:text-semantic-textPrimary hover:bg-semantic-surfaceInput'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={isChecked}
                      onChange={() => handleIjazatChange(item.id)}
                      className="w-4 h-4 rounded border-semantic-borderInput bg-semantic-surfaceInput text-semantic-actionPrimary focus:ring-0 cursor-pointer shrink-0"
                    />
                    <span className="select-none leading-tight">
                      <bdi>{item.label}</bdi>
                    </span>
                  </label>
                );
              })}
            </div>
          </div>

          <div className="pt-1">
            <label className="text-xs font-bold text-semantic-textSecondary mb-2 flex items-center gap-1.5">
              <Wallet className="w-4 h-4 text-semantic-actionPrimary" />
              <span>{compensationLabel}</span>
            </label>

            <div className="space-y-2.5">
              <Select
                title={compensationLabel}
                placeholder={selectPlaceholder}
                value={formData.compensationType}
                onChange={(v) => handleChange('compensationType', v)}
                options={compensationOptions}
              />

              {formData.compensationType && formData.compensationType !== 'volunteer' && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 items-end">
                  <div className="sm:col-span-2">
                    <label className="block text-[11px] font-semibold text-semantic-textSecondary mb-1">
                      {isHourly
                        ? t('staff.financial.hourlyAmount', 'المبلغ المستحق عن كل ساعة / حصة')
                        : t('staff.financial.monthlyAmount', 'قيمة الراتب الشهري الثابت')}
                    </label>
                    <Input
                      type="number"
                      min="0"
                      step="0.01"
                      placeholder={
                        isHourly
                          ? t(
                              'staff.financial.hourlyPlaceholder',
                              'أدخل الأجر بالساعة (مثال: 50)'
                            )
                          : t(
                              'staff.financial.monthlyPlaceholder',
                              'أدخل المبلغ (مثال: 3000)'
                            )
                      }
                      value={isHourly ? formData.hourlyRate : formData.monthlySalary}
                      onChange={(v) =>
                        handleChange(isHourly ? 'hourlyRate' : 'monthlySalary', extractValue(v))
                      }
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-semantic-textSecondary mb-1">
                      {currencyLabel}
                    </label>
                    <Select
                      title={currencyLabel}
                      placeholder={selectPlaceholder}
                      value={formData.currency}
                      onChange={(v) => handleChange('currency', v)}
                      options={currencyOptions}
                    />
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-semantic-borderCard pt-3 mt-auto shrink-0 bg-semantic-surfaceCard">
          <button
            type="button"
            onClick={onClose}
            className={`${UI.btnSecondary} text-xs py-2.5 px-4 rounded-xl font-bold cursor-pointer`}
          >
            {t('common.cancel', 'إلغاء')}
          </button>
          <button
            type="submit"
            disabled={loading}
            className={`${UI.btnPrimary} text-xs py-2.5 px-6 rounded-xl font-extrabold transition-opacity flex items-center gap-1.5 cursor-pointer`}
          >
            <SubmitIcon size={14} />
            <span>
              {loading
                ? t('common.saving', 'جاري الحفظ...')
                : t('staff.actions.save', 'حفظ البيانات')}
            </span>
          </button>
        </div>
      </form>
    </Modal>
  );
}
