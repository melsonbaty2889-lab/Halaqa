/* src/components/Teachers/AddStaffModal.jsx */
import React, { useState, useEffect, useMemo } from 'react';
import { supabase } from '@/lib/supabase';
import { UserPlus, Award, Wallet, CheckCircle2, AlertCircle } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import Modal from '@/components/UI/Modal';
import { UI } from '@/theme/styles';
import { Input, Select } from '@/components/UI';
import PhoneInput from '@/components/UI/PhoneInput';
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
  isTeaching: true,
  country: '',
  timezone: '',
  ijazat: [],
  compensationType: '',
  hourlyRate: '',
  monthlySalary: '',
  currency: ''
};

const extractValue = (val) => (val && typeof val === 'object' && 'target' in val ? val.target.value : val);

export default function AddStaffModal({
  isOpen,
  open,
  onClose,
  onSuccess,
  onSubmit,
  handleSubmit: propsHandleSubmit,
  academyId
}) {
  const { t, i18n } = useTranslation();
  const currentLang = String(i18n?.language || 'ar').toLowerCase();
  const isRtl = ['ar', 'ur'].some((lang) => currentLang.startsWith(lang));

  const [formData, setFormData] = useState(INITIAL_FORM_DATA);
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', message: '' });

  const isModalVisible = Boolean(isOpen || open);

  useEffect(() => {
    if (!isModalVisible) return;
    setFeedback({ type: '', message: '' });
    setFormData(INITIAL_FORM_DATA);
  }, [isModalVisible]);

  const titlesList = useMemo(() => getStaffTitles(t), [t]);
  const allowedSpecializations = useMemo(() => titlesList.map((item) => item.value), [titlesList]);
  const timezoneOptions = useMemo(() => getTimezoneOptions(t), [t]);
  const ijazatOptions = useMemo(() => getIjazatOptions(t), [t]);
  const allowedIjazaIds = useMemo(() => new Set(ijazatOptions.map((item) => item.id)), [ijazatOptions]);
  const currenciesList = useMemo(() => getCurrencies(t), [t]);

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
      { value: 'teacher', label: t('staff.roles.teacher', 'معلّم / محفّظ (إدارة الحلقات المسندة)') },
      { value: 'admin', label: t('staff.roles.admin', 'مدير أكاديمية (تحكم وإدارة كاملة)') }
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
      setFeedback({ type: 'error', message: t('staff.errors.nameRequired', 'يرجى إدخال اسم الكادر كاملاً') });
      return;
    }

    setLoading(true);
    setFeedback({ type: '', message: '' });

    try {
      const submitCallback = propsHandleSubmit || onSubmit;

      if (submitCallback) {
        await submitCallback(formData);
      } else {
        const dbEmploymentType = ['volunteer', 'hourly', 'monthly'].includes(formData.compensationType)
          ? formData.compensationType
          : 'monthly';

        const parsedHourly =
          dbEmploymentType === 'hourly' ? Math.max(0, parseFloat(formData.hourlyRate) || 0) : 0;

        const parsedMonthly =
          dbEmploymentType === 'monthly'
            ? Math.max(0, parseFloat(formData.monthlySalary || formData.hourlyRate) || 0)
            : 0;

        const fullPhoneNumber = formData.phone
          ? `${formData.countryCode || ''}${formData.phone}`.trim()
          : null;

        const fallbackSpecialization = allowedSpecializations[0] || 'quran_teacher';
        const rawTitle = formData.title || (formData.role === 'admin' ? 'admin' : fallbackSpecialization);
        const validSpecialization = allowedSpecializations.includes(rawTitle)
          ? rawTitle
          : fallbackSpecialization;

        const validIjazas = formData.isTeaching
          ? (formData.ijazat || []).filter((item) => allowedIjazaIds.has(item))
          : [];

        const { data: teacherData, error: teacherError } = await supabase
          .from('teachers')
          .insert([
            {
              name: formData.name.trim(),
              email: formData.email.trim() || null,
              phone: fullPhoneNumber,
              specialization: validSpecialization,
              is_teaching: Boolean(formData.isTeaching),
              country: formData.country || null,
              timezone: formData.timezone || 'UTC',
              ijazas: validIjazas,
              employment_type: dbEmploymentType,
              hourly_rate: parsedHourly,
              monthly_salary: parsedMonthly,
              academy_id: academyId || null,
              metadata: {
                currency: formData.currency || null,
                system_role: formData.role || 'teacher',
                selected_title: formData.title || null
              }
            }
          ])
          .select()
          .single();

        if (teacherError) throw teacherError;

        if (teacherData && academyId) {
          const { error: relError } = await supabase
            .from('academy_teachers')
            .upsert(
              [{ academy_id: academyId, teacher_id: teacherData.id, is_active: true }],
              { onConflict: 'academy_id,teacher_id' }
            );
          if (relError) throw relError;
        }
      }

      setFeedback({ type: 'success', message: t('staff.success.saved', 'تمت إضافة البيانات بنجاح!') });
      setTimeout(() => {
        if (onSuccess) onSuccess();
        onClose();
      }, 1200);
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err.message || t('common.errorOccurred', 'حدث خطأ أثناء حفظ البيانات، يرجى المحاولة لاحقاً')
      });
    } finally {
      setLoading(false);
    }
  };

  const selectPlaceholder = t('selectPlaceholder', 'اختر...');
  const isHourly = formData.compensationType === 'hourly';

  return (
    <Modal open={isModalVisible} onClose={onClose} title={t('staff.addTitle', 'إضافة كادر تعليمي / إداري جديد')}>
      <form onSubmit={onSubmitForm} className="flex flex-col flex-1 min-h-0 text-start" dir={isRtl ? 'rtl' : 'ltr'}>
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
                {t('staff.fields.fullName', 'الاسم الكامل')} <span className="text-semantic-actionPrimary">*</span>
              </label>
              <Input type="text" required value={formData.name} onChange={(v) => handleChange('name', v)} />
            </div>

            <div>
              <label className="block text-xs font-bold text-semantic-textPrimary mb-1">
                {t('staff.fields.title', 'الصفة / المسمى العلمي')}
              </label>
              <Select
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
                {t('staff.fields.country', 'بلد الإقامة')}
              </label>
              <Select
                placeholder={selectPlaceholder}
                value={formData.country}
                onChange={(v) => handleChange('country', v)}
                options={countryOptions}
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-semantic-textPrimary mb-1">
                {t('staff.fields.timezone', 'المنطقة الزمنية')}
              </label>
              <Select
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
              <Input type="email" value={formData.email} onChange={(v) => handleChange('email', v)} dir="ltr" />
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

          <div>
            <label className="block text-xs font-bold text-semantic-textPrimary mb-1">
              {t('staff.fields.role', 'صلاحيات لوحة التحكم')}
            </label>
            <Select
              placeholder={selectPlaceholder}
              value={formData.role}
              onChange={(v) => handleChange('role', v)}
              options={roleOptions}
            />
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
              <span>{t('staff.financial.title', 'المستحقات المالية')}</span>
            </label>

            <div className="space-y-2.5">
              <Select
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
                          ? t('staff.financial.hourlyPlaceholder', 'أدخل الأجر بالساعة (مثال: 50)')
                          : t('staff.financial.monthlyPlaceholder', 'أدخل المبلغ (مثال: 3000)')
                      }
                      value={isHourly ? formData.hourlyRate : formData.monthlySalary}
                      onChange={(v) => handleChange(isHourly ? 'hourlyRate' : 'monthlySalary', extractValue(v))}
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-semantic-textSecondary mb-1">
                      {t('staff.financial.currency', 'عملة التعامل')}
                    </label>
                    <Select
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
            <UserPlus size={14} />
            <span>{loading ? t('common.saving', 'جاري الحفظ...') : t('staff.actions.save', 'حفظ البيانات')}</span>
          </button>
        </div>
      </form>
    </Modal>
  );
}
