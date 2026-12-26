import React, { useState, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import { X, UserPlus, Edit3, Shield, BookOpen, User, AlertCircle, CreditCard } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { RIWAYAT_LIST } from '@/constants/riwayat';
import CustomDatePicker from '@/components/UI/CustomDatePicker';
import CountrySelect from '@/components/UI/CountrySelect';
import Select from '@/components/UI/Select';
import GenderSelect from '@/components/UI/GenderSelect';
import PhoneInput from '@/components/UI/PhoneInput';
import { useStudentForm } from '@/hooks/useStudentForm';

const parseLocalDate = (dateStr) => {
  if (!dateStr || typeof dateStr !== 'string') return null;
  const parts = dateStr.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return null;
  const [year, month, day] = parts;
  return new Date(year, month - 1, day);
};

const resolveLocalizedText = (rawVal, currentLang, isRtl) => {
  if (!rawVal) return '';
  if (typeof rawVal === 'string') return rawVal;
  if (typeof rawVal === 'object') {
    return (
      rawVal[currentLang] ||
      (isRtl ? rawVal.ar || rawVal.en : rawVal.en || rawVal.ar) ||
      rawVal.tr ||
      rawVal.fr ||
      rawVal.ur ||
      rawVal.id ||
      Object.values(rawVal).find((v) => typeof v === 'string' && v.trim() !== '') ||
      ''
    );
  }
  return '';
};

const AddStudentModal = ({
  isOpen,
  onClose,
  studentToEdit = null,
  academyId,
  halaqas = [],
  onSuccess,
}) => {
  const { t, i18n } = useTranslation();
  const currentLang = (i18n.language || 'ar').split('-')[0].toLowerCase();
  const isRtl = i18n.dir() === 'rtl';

  const [academyCountry, setAcademyCountry] = useState('');
  const [paymentPlans, setPaymentPlans] = useState([]);
  const [loadingPlans, setLoadingPlans] = useState(false);
  const [curriculumLevels, setCurriculumLevels] = useState([]);
  const [loadingLevels, setLoadingLevels] = useState(false);
  const [contactMode, setContactMode] = useState('student');

  useEffect(() => {
    let active = true;
    const targetAcademyId = academyId || studentToEdit?.academy_id;

    const loadAcademyCountry = async () => {
      if (!isOpen || !targetAcademyId) {
        if (active) setAcademyCountry('');
        return;
      }

      try {
        const { data, error } = await supabase
          .from('academies')
          .select('country')
          .eq('id', targetAcademyId)
          .maybeSingle();

        if (!error && active) {
          setAcademyCountry(data?.country ? String(data.country).toUpperCase() : '');
        }
      } catch (err) {
        console.error('Error fetching academy country:', err);
      }
    };

    loadAcademyCountry();
    return () => {
      active = false;
    };
  }, [isOpen, academyId, studentToEdit?.academy_id]);

  const {
    formData,
    setFormData,
    errors,
    submitError,
    isSubmitting,
    showParentFields,
    setShowParentFields,
    handleNameChange,
    handleDateChange,
    handlePhoneCountryChange,
    handlePhoneChange,
    handleWhatsappCountryChange,
    handleWhatsappChange,
    handleCopyPhoneToWhatsapp,
    handleSubmit,
  } = useStudentForm({
    isOpen,
    studentToEdit,
    academyId,
    defaultCountry: academyCountry,
    onSuccess,
    onClose,
    t,
    currentLang,
  });

  useEffect(() => {
    if (!isOpen || typeof document === 'undefined') return;

    const prevBodyOverflow = document.body.style.overflow;
    const prevHtmlOverflow = document.documentElement.style.overflow;
    const prevBodyOverscroll = document.body.style.overscrollBehavior;

    document.body.style.overflow = 'hidden';
    document.documentElement.style.overflow = 'hidden';
    document.body.style.overscrollBehavior = 'none';

    const onKeyDown = (e) => {
      if (e.key === 'Escape' && !isSubmitting) {
        onClose?.();
      }
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = prevBodyOverflow;
      document.documentElement.style.overflow = prevHtmlOverflow;
      document.body.style.overscrollBehavior = prevBodyOverscroll;
    };
  }, [isOpen, isSubmitting, onClose]);

  useEffect(() => {
    if (!isOpen) return;
    const hasExistingParent = Boolean(
      studentToEdit?.parent_name ||
        studentToEdit?.parent_phone ||
        studentToEdit?.parents?.name ||
        studentToEdit?.parents?.phone
    );
    setContactMode(hasExistingParent ? 'parent' : 'student');
    setShowParentFields(hasExistingParent);
  }, [isOpen, studentToEdit, setShowParentFields]);

  const handleContactModeChange = (mode) => {
    setContactMode(mode);
    setShowParentFields(mode === 'parent');
  };

  useEffect(() => {
    let active = true;
    const targetAcademyId = academyId || studentToEdit?.academy_id;

    const loadPlans = async () => {
      if (!isOpen || !targetAcademyId) {
        if (active) setPaymentPlans([]);
        return;
      }

      setLoadingPlans(true);
      try {
        const { data, error } = await supabase
          .from('payment_plans')
          .select('id, name, price, currency, duration_days, is_active, is_archived, metadata')
          .eq('academy_id', targetAcademyId)
          .order('created_at', { ascending: false });

        if (!error && Array.isArray(data) && active) {
          setPaymentPlans(
            data.filter(
              (plan) =>
                !plan.is_archived &&
                (plan.is_active !== false || plan.id === studentToEdit?.plan_id)
            )
          );
        }
      } catch (err) {
        console.error('Error fetching academy payment plans:', err);
      } finally {
        if (active) setLoadingPlans(false);
      }
    };

    loadPlans();
    return () => {
      active = false;
    };
  }, [isOpen, academyId, studentToEdit?.academy_id, studentToEdit?.plan_id]);

  useEffect(() => {
    let active = true;
    const targetAcademyId = academyId || studentToEdit?.academy_id;

    const loadCurriculumLevels = async () => {
      if (!isOpen || !targetAcademyId) {
        if (active) setCurriculumLevels([]);
        return;
      }

      setLoadingLevels(true);
      try {
        const { data: curriculaRows, error: currErr } = await supabase
          .from('curricula')
          .select('id, title')
          .eq('academy_id', targetAcademyId);

        if (currErr || !Array.isArray(curriculaRows) || curriculaRows.length === 0) {
          if (active) setCurriculumLevels([]);
          return;
        }

        const selectedHalaqa = (Array.isArray(halaqas) ? halaqas : []).find(
          (h) => String(h.id) === String(formData?.halaqa_id)
        );
        const preferredCurriculumId = selectedHalaqa?.curriculum_id || null;

        const targetCurriculumIds = preferredCurriculumId
          ? [preferredCurriculumId]
          : curriculaRows.map((c) => c.id);

        const { data: levelsRows, error: lvlErr } = await supabase
          .from('curriculum_levels')
          .select('id, curriculum_id, title, order_index')
          .in('curriculum_id', targetCurriculumIds)
          .order('order_index', { ascending: true });

        if (!lvlErr && active) {
          const currTitleMap = curriculaRows.reduce((acc, c) => {
            acc[c.id] = resolveLocalizedText(c.title, currentLang, isRtl);
            return acc;
          }, {});

          const formatted = (Array.isArray(levelsRows) ? levelsRows : []).map((lvl) => {
            const levelTitle =
              resolveLocalizedText(lvl.title, currentLang, isRtl) ||
              t('curriculum.levels.untitled', 'مستوى بدون عنوان');
            const currTitle = !preferredCurriculumId ? currTitleMap[lvl.curriculum_id] : '';
            return {
              value: lvl.id,
              label: currTitle ? `${currTitle} — ${levelTitle}` : levelTitle,
            };
          });

          setCurriculumLevels(formatted);
        }
      } catch (err) {
        console.error('Error fetching curriculum levels for student form:', err);
      } finally {
        if (active) setLoadingLevels(false);
      }
    };

    loadCurriculumLevels();
    return () => {
      active = false;
    };
  }, [isOpen, academyId, studentToEdit?.academy_id, halaqas, formData?.halaqa_id, currentLang, isRtl, t]);

  const handlePlanChange = (selectedPlanId) => {
    const cleanPlanId = selectedPlanId || '';
    const chosenPlan = paymentPlans.find((p) => String(p.id) === String(cleanPlanId));

    setFormData((prev) => ({
      ...prev,
      plan_id: cleanPlanId,
      subscription_fee:
        chosenPlan && chosenPlan.price !== undefined && chosenPlan.price !== null
          ? String(chosenPlan.price)
          : prev.subscription_fee,
    }));
  };

  const planOptions = useMemo(() => {
    return paymentPlans.map((plan) => {
      const title = resolveLocalizedText(plan.name, currentLang, isRtl) || plan.id;
      const meta =
        typeof plan?.metadata === 'object' && plan.metadata !== null ? plan.metadata : {};
      const extraDetails = [meta.track, meta.category || meta.age_group, meta.system]
        .filter(Boolean)
        .join(' • ');
      const priceLabel = `${plan.price ?? 0} ${plan.currency || ''}`.trim();
      const durationLabel = `${plan.duration_days || 30} ${t('common.days', 'يوم')}`;

      return {
        value: plan.id,
        label: `${title} (${priceLabel} / ${durationLabel})${extraDetails ? ` — ${extraDetails}` : ''}`,
      };
    });
  }, [paymentPlans, currentLang, isRtl, t]);

  const subscriptionSystemOptions = useMemo(
    () => [
      { label: t('paymentPlans.systems.monthly', 'شهري'), value: 'monthly' },
      { label: t('paymentPlans.systems.quarterly', 'ربع سنوي'), value: 'quarterly' },
      { label: t('paymentPlans.systems.yearly', 'سنوي'), value: 'yearly' },
      { label: t('paymentPlans.systems.per_session', 'بالحصة / الجلسة'), value: 'per_session' },
    ],
    [t]
  );

  if (!isOpen || typeof document === 'undefined') return null;

  const handleBackdropClick = (e) => {
    if (e.target === e.currentTarget && !isSubmitting) {
      onClose?.();
    }
  };

  return createPortal(
    <div
      onClick={handleBackdropClick}
      className="fixed inset-0 z-[9999] flex items-center justify-center p-3 pb-20 sm:p-4 bg-black/80 backdrop-blur-sm overscroll-none animate-in fade-in duration-200"
      dir={isRtl ? 'rtl' : 'ltr'}
      role="dialog"
      aria-modal="true"
    >
      <div className="bg-semantic-surfaceCard border border-semantic-borderCard rounded-2xl w-full max-w-2xl max-h-[calc(100dvh-6rem)] sm:max-h-[90vh] flex flex-col shadow-2xl relative text-semantic-textPrimary">
        {/* Header */}
        <div className="flex items-center justify-between p-4 sm:p-5 border-b border-semantic-borderCard bg-semantic-surfaceCard rounded-t-2xl shrink-0 z-20">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-semantic-actionPrimary/10 text-semantic-actionPrimary rounded-xl shrink-0">
              {studentToEdit ? <Edit3 className="w-5 h-5" /> : <UserPlus className="w-5 h-5" />}
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-semantic-textPrimary leading-snug">
                {studentToEdit
                  ? t('students.edit_title', 'تعديل بيانات الطالب')
                  : t('students.add_title', 'إضافة طالب جديد')}
              </h2>
              <p className="text-xs text-semantic-textSecondary">
                {t('students.modal_subtitle', 'إدخال البيانات الأساسية والدولية والعائلية')}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            aria-label={t('common.close', 'إغلاق')}
            title={t('common.close', 'إغلاق')}
            className="p-1.5 text-semantic-textSecondary hover:text-semantic-textPrimary rounded-lg hover:bg-semantic-surfaceInput transition-colors shrink-0 cursor-pointer disabled:opacity-50"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form
          id="add-student-form"
          onSubmit={handleSubmit}
          className="p-4 sm:p-6 space-y-6 overflow-y-auto overscroll-contain flex-1 custom-scrollbar min-h-0"
        >
          {submitError && (
            <div className="p-3 rounded-xl text-xs bg-semantic-danger/10 text-semantic-danger border border-semantic-danger/20 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{submitError}</span>
            </div>
          )}

          {/* 1. البيانات الأساسية */}
          <div className="space-y-4">
            <h3 className="text-xs font-semibold text-semantic-actionPrimary uppercase tracking-wider flex items-center gap-1.5">
              <User className="w-4 h-4" />
              <span>{t('students.basic_info', 'البيانات الأساسية')}</span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-semantic-textSecondary mb-1.5">
                  {t('students.name_ar', 'الاسم بالعربية')} *
                </label>
                <input
                  type="text"
                  value={formData.name.ar || ''}
                  onChange={(e) => handleNameChange('ar', e.target.value)}
                  placeholder={t('students.ph_name_ar', 'ادخل الاسم بالعربية')}
                  className={`w-full px-3 py-2.5 bg-semantic-surfaceInput border ${
                    errors.name ? 'border-semantic-error' : 'border-semantic-borderInput'
                  } rounded-xl text-semantic-textPrimary text-sm placeholder:text-semantic-textSecondary/50 focus:outline-none focus:border-semantic-actionPrimary transition-colors`}
                />
                {errors.name && (
                  <p className="text-semantic-error text-xs mt-1 flex items-center gap-1">
                    <AlertCircle className="w-3 h-3" />
                    <span>{errors.name}</span>
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-medium text-semantic-textSecondary mb-1.5">
                  {t('students.name_en', 'الاسم بالإنجليزية')}
                </label>
                <input
                  type="text"
                  value={formData.name.en || ''}
                  onChange={(e) => handleNameChange('en', e.target.value)}
                  placeholder={t('students.ph_name_en', 'Enter name in English')}
                  className="w-full px-3 py-2.5 bg-semantic-surfaceInput border border-semantic-borderInput rounded-xl text-semantic-textPrimary text-sm placeholder:text-semantic-textSecondary/50 focus:outline-none focus:border-semantic-actionPrimary transition-colors"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 relative z-40">
              <GenderSelect
                value={formData.gender}
                onChange={(val) => setFormData({ ...formData, gender: val })}
                error={errors.gender}
                activeRtl={isRtl}
              />

              <div className="sm:col-span-2">
                <CustomDatePicker
                  label={t('students.birth_date', 'تاريخ الميلاد')}
                  value={parseLocalDate(formData.birth_date)}
                  selectedDate={parseLocalDate(formData.birth_date)}
                  onChange={handleDateChange}
                  lang={isRtl ? 'ar' : 'en'}
                  showAge={true}
                  disableFuture={true}
                  placeholder={t('students.ph_birth_date', 'اختر تاريخ الميلاد...')}
                  t={t}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 relative z-30">
              <div>
                <label className="block text-xs font-medium text-semantic-textSecondary mb-1.5">
                  {t('students.country', 'دولة الإقامة')}
                </label>
                <CountrySelect
                  value={formData.country}
                  onChange={(code) => setFormData({ ...formData, country: code })}
                  isArabic={isRtl}
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-semantic-textSecondary mb-1.5">
                  {t('students.nationality', 'الجنسية')}
                </label>
                <CountrySelect
                  value={formData.nationality}
                  onChange={(code) => setFormData({ ...formData, nationality: code })}
                  isArabic={isRtl}
                  placeholder={t('students.ph_select_nationality', 'اختر الجنسية...')}
                />
              </div>
            </div>
          </div>

          {/* 2. الحلقة والتلاوة والمستوى */}
          <div className="space-y-4 pt-4 border-t border-semantic-borderCard relative z-20">
            <h3 className="text-xs font-semibold text-semantic-actionPrimary uppercase tracking-wider flex items-center gap-1.5">
              <BookOpen className="w-4 h-4" />
              <span>{t('students.halaqa_and_recitation', 'الحلقة والتلاوة والمستوى')}</span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 relative z-30">
              <div>
                <Select
                  label={t('students.select_halaqa', 'تسكين الحلقة')}
                  placeholder={t('students.ph_select_halaqa', 'اختر الحلقة...')}
                  value={formData.halaqa_id}
                  onChange={(val) => setFormData({ ...formData, halaqa_id: val })}
                  options={halaqas.map((h) => ({
                    value: h.id,
                    label:
                      typeof h.name === 'object' && h.name !== null
                        ? isRtl ? (h.name.ar || h.name.en || '') : (h.name.en || h.name.ar || '')
                        : h.name_ar || h.name || '',
                  }))}
                />
              </div>

              <div>
                <Select
                  label={t('students.curriculum_level', 'المستوى المنهجي')}
                  placeholder={
                    loadingLevels
                      ? t('loading', 'جاري التحميل...')
                      : t('students.ph_select_curriculum_level', 'اختر المستوى...')
                  }
                  value={formData.curriculum_level_id || ''}
                  onChange={(val) =>
                    setFormData({ ...formData, curriculum_level_id: val || null })
                  }
                  options={curriculumLevels}
                  disabled={loadingLevels}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 relative z-20">
              <div>
                <Select
                  label={t('students.preferred_riwayah', 'الرواية المفضلة')}
                  placeholder={t('students.ph_select_riwayah', 'اختر الرواية...')}
                  value={formData.preferred_riwayah}
                  onChange={(val) => setFormData({ ...formData, preferred_riwayah: val })}
                  options={(RIWAYAT_LIST || []).map((r) => ({
                    value: r.id,
                    label: isRtl ? r.nameAr || r.name : r.nameEn || r.nameAr || r.name,
                  }))}
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-semantic-textSecondary mb-1.5">
                  {t('students.current_juz', 'الجزء الحالي (1 - 30)')}
                </label>
                <input
                  type="number"
                  min="1"
                  max="30"
                  value={formData.current_juz ?? ''}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      current_juz: e.target.value ? parseInt(e.target.value, 10) : null,
                    })
                  }
                  placeholder="1 - 30"
                  className={`w-full px-3 py-2 bg-semantic-surfaceInput border ${
                    errors.current_juz ? 'border-semantic-error' : 'border-semantic-borderInput'
                  } rounded-xl text-semantic-textPrimary text-sm focus:outline-none focus:border-semantic-actionPrimary transition-colors`}
                />
                {errors.current_juz && (
                  <p className="text-semantic-error text-xs mt-1">{errors.current_juz}</p>
                )}
              </div>

              <div>
                <Select
                  label={t('students.memorization_system', 'نظام المراجعة/الحفظ')}
                  placeholder={t('students.ph_memorization_system', 'اختر النظام...')}
                  value={formData.memorization_system || ''}
                  onChange={(val) => setFormData({ ...formData, memorization_system: val })}
                  options={[
                    { label: t('students.sys_juz', 'أجزاء كاملة'), value: 'juz' },
                    { label: t('students.sys_pages', 'صفحات'), value: 'pages' },
                    { label: t('students.sys_quarters', 'أرباع'), value: 'quarters' },
                  ]}
                />
              </div>
            </div>
          </div>

          {/* 3. الاشتراك وخطة السعر */}
          <div className="space-y-4 pt-4 border-t border-semantic-borderCard relative z-10">
            <h3 className="text-xs font-semibold text-semantic-actionPrimary uppercase tracking-wider flex items-center gap-1.5">
              <CreditCard className="w-4 h-4" />
              <span>{t('students.subscription_and_plan', 'الاشتراك وخطة السعر')}</span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 relative z-20">
              <div>
                <Select
                  label={t('students.select_plan', 'خطة الاشتراك')}
                  placeholder={
                    loadingPlans
                      ? t('loading', 'جاري التحميل...')
                      : t('students.ph_select_plan', 'اختر خطة الأكاديمية...')
                  }
                  value={formData.plan_id || ''}
                  onChange={handlePlanChange}
                  options={planOptions}
                  disabled={loadingPlans}
                />
              </div>

              <div>
                <Select
                  label={t('students.subscription_system', 'نظام الاشتراك')}
                  placeholder={t('students.ph_subscription_system', 'اختر نظام الاشتراك...')}
                  value={formData.subscription_system || 'monthly'}
                  onChange={(val) => setFormData({ ...formData, subscription_system: val || 'monthly' })}
                  options={subscriptionSystemOptions}
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-semantic-textSecondary mb-1.5">
                  {t('students.subscription_fee', 'قيمة الاشتراك')}
                </label>
                <input
                  type="number"
                  min="0"
                  step="any"
                  value={formData.subscription_fee ?? ''}
                  onChange={(e) => setFormData({ ...formData, subscription_fee: e.target.value })}
                  placeholder={t('students.ph_subscription_fee', 'مثال: 200')}
                  className="w-full px-3 py-2 bg-semantic-surfaceInput border border-semantic-borderInput rounded-xl text-semantic-textPrimary text-sm focus:outline-none focus:border-semantic-actionPrimary transition-colors"
                />
              </div>
            </div>
          </div>

          {/* 4. بيانات التواصل وولي الأمر */}
          <div className="space-y-4 pt-4 border-t border-semantic-borderCard relative z-10">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-xs font-semibold text-semantic-actionPrimary uppercase tracking-wider flex items-center gap-1.5">
                <Shield className="w-4 h-4" />
                <span>{t('students.contact_and_guardian', 'بيانات التواصل وولي الأمر')}</span>
              </h3>

              <div className="inline-flex rounded-xl bg-semantic-surfaceInput p-1 border border-semantic-borderInput">
                <button
                  type="button"
                  onClick={() => handleContactModeChange('student')}
                  className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    contactMode === 'student'
                      ? 'bg-semantic-actionPrimary text-white'
                      : 'text-semantic-textSecondary hover:text-semantic-textPrimary'
                  }`}
                >
                  {t('students.contact_self', 'الطالب نفسه')}
                </button>
                <button
                  type="button"
                  onClick={() => handleContactModeChange('parent')}
                  className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    contactMode === 'parent'
                      ? 'bg-semantic-actionPrimary text-white'
                      : 'text-semantic-textSecondary hover:text-semantic-textPrimary'
                  }`}
                >
                  {t('students.contact_guardian', 'ولي الأمر / مسؤول')}
                </button>
              </div>
            </div>

            {contactMode === 'student' && (
              <div className="space-y-4 bg-semantic-surfaceInput/40 p-4 rounded-xl border border-semantic-borderCard">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
                  <div>
                    <PhoneInput
                      label={t('students.student_phone', 'هاتف الطالب')}
                      countryCode={formData.parent_phone_country}
                      phone={formData.parent_phone}
                      onCountryChange={handlePhoneCountryChange}
                      onPhoneChange={handlePhoneChange}
                      error={errors.parent_phone}
                      lang={currentLang}
                      activeRtl={isRtl}
                      t={t}
                    />
                  </div>

                  <div>
                    {formData.parent_phone && (
                      <div className="flex justify-end mb-1">
                        <button
                          type="button"
                          onClick={handleCopyPhoneToWhatsapp}
                          className="text-[11px] text-semantic-actionPrimary hover:underline transition-all cursor-pointer"
                        >
                          {t('common.same_as_phone', 'نفس الهاتف')}
                        </button>
                      </div>
                    )}
                    <PhoneInput
                      label={t('students.student_whatsapp', 'واتساب الطالب')}
                      countryCode={formData.parent_whatsapp_country}
                      phone={formData.parent_whatsapp}
                      onCountryChange={handleWhatsappCountryChange}
                      onPhoneChange={handleWhatsappChange}
                      error={errors.parent_whatsapp}
                      lang={currentLang}
                      activeRtl={isRtl}
                      t={t}
                    />
                  </div>
                </div>
              </div>
            )}

            {contactMode === 'parent' && (showParentFields || true) && (
              <div className="space-y-4 bg-semantic-surfaceInput/40 p-4 rounded-xl border border-semantic-borderCard">
                <div>
                  <label className="block text-xs font-medium text-semantic-textSecondary mb-1.5">
                    {t('students.parent_name', 'اسم ولي الأمر أو المسؤول')}
                  </label>
                  <input
                    type="text"
                    value={formData.parent_name}
                    onChange={(e) => setFormData({ ...formData, parent_name: e.target.value })}
                    placeholder={t('students.ph_parent_name', 'ادخل الاسم الكامل')}
                    className="w-full px-3 py-2 bg-semantic-surfaceInput border border-semantic-borderInput rounded-lg text-semantic-textPrimary text-sm placeholder:text-semantic-textSecondary/50 focus:outline-none focus:border-semantic-actionPrimary transition-colors"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
                  <div>
                    <PhoneInput
                      label={t('students.parent_phone', 'هاتف ولي الأمر')}
                      countryCode={formData.parent_phone_country}
                      phone={formData.parent_phone}
                      onCountryChange={handlePhoneCountryChange}
                      onPhoneChange={handlePhoneChange}
                      error={errors.parent_phone}
                      lang={currentLang}
                      activeRtl={isRtl}
                      t={t}
                    />
                  </div>

                  <div>
                    {formData.parent_phone && (
                      <div className="flex justify-end mb-1">
                        <button
                          type="button"
                          onClick={handleCopyPhoneToWhatsapp}
                          className="text-[11px] text-semantic-actionPrimary hover:underline transition-all cursor-pointer"
                        >
                          {t('common.same_as_phone', 'نفس الهاتف')}
                        </button>
                      </div>
                    )}
                    <PhoneInput
                      label={t('students.parent_whatsapp', 'واتساب ولي الأمر')}
                      countryCode={formData.parent_whatsapp_country}
                      phone={formData.parent_whatsapp}
                      onCountryChange={handleWhatsappCountryChange}
                      onPhoneChange={handleWhatsappChange}
                      error={errors.parent_whatsapp}
                      lang={currentLang}
                      activeRtl={isRtl}
                      t={t}
                    />
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* 5. ملاحظات */}
          <div>
            <label className="block text-xs font-medium text-semantic-textSecondary mb-1.5">
              {t('common.notes', 'ملاحظات إضافية')}
            </label>
            <textarea
              rows={2}
              value={formData.notes_text}
              onChange={(e) => setFormData({ ...formData, notes_text: e.target.value })}
              placeholder={t('students.ph_notes', 'أي ملاحظات تخص الطالب...')}
              className="w-full px-3 py-2 bg-semantic-surfaceInput border border-semantic-borderInput rounded-xl text-semantic-textPrimary text-sm placeholder:text-semantic-textSecondary/50 focus:outline-none focus:border-semantic-actionPrimary transition-colors resize-none"
            />
          </div>
        </form>

        {/* Footer */}
        <div className="flex items-center justify-end gap-3 p-4 sm:p-5 border-t border-semantic-borderCard bg-semantic-surfaceCard rounded-b-2xl shrink-0 z-20">
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="px-4 py-2 text-sm font-medium text-semantic-textSecondary hover:text-semantic-textPrimary transition-colors cursor-pointer disabled:opacity-50"
          >
            {t('common.cancel', 'إلغاء')}
          </button>
          <button
            type="submit"
            form="add-student-form"
            disabled={isSubmitting}
            className="px-6 py-2.5 bg-semantic-actionPrimary hover:bg-semantic-actionPrimary/90 text-white rounded-xl text-sm font-bold transition-all shadow-lg disabled:opacity-50 cursor-pointer"
          >
            {isSubmitting
              ? t('common.saving', 'جاري الحفظ...')
              : studentToEdit
              ? t('common.save_changes', 'حفظ التعديلات')
              : t('students.add_btn', 'إضافة الطالب')}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
};

export default AddStudentModal;
