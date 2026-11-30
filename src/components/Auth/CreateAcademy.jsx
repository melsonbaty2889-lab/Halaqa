import React, { useState, useMemo, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import AuthLayout, { APP_SUBTITLES } from './AuthLayout';
import LanguageSwitcher from '@/components/UI/LanguageSwitcher';
import { PrimaryButton } from '@/components/UI/AuthButtons';
import Toast from '@/components/UI/Toast';
import { useToast } from '@/hooks/useToast';
import { useCreateAcademy } from '@/hooks/useCreateAcademy';
import { useAcademy } from '@/context/AcademyContext';
import Select from '@/components/UI/Select.jsx';
import { COUNTRIES_LIST } from '@/constants/countries.js';
import { supabase } from '@/lib/supabase';
import { Building2, CheckCircle2, Globe, AlertCircle, LogOut } from 'lucide-react';

function extractLatinSlugPart(name) {
  return String(name || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 30);
}

export default function CreateAcademy({ onSubmitAcademy }) {
  const { t, i18n } = useTranslation();
  const { toastState, showToast, hideToast } = useToast();
  const { refreshStatus } = useAcademy() || {};

  const currentLang = i18n?.language?.split('-')[0] || 'ar';
  const isRtl = ['ar', 'ur'].includes(currentLang);
  const isAr = currentLang === 'ar';

  const appSubtitle = APP_SUBTITLES[currentLang] || APP_SUBTITLES.ar;

  const [academyData, setAcademyData] = useState({
    name: '',
    country_code: 'EG',
  });
  const [nameError, setNameError] = useState('');
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const updateField = (field, value) => {
    setAcademyData((prev) => ({ ...prev, [field]: value }));
    if (field === 'name' && nameError) {
      setNameError('');
    }
  };

  const {
    isSubmitting,
    isSuccess,
    errorMsg,
    handleSubmit: submitHookHandler,
  } = useCreateAcademy(async (data) => {
    if (typeof refreshStatus === 'function') {
      await refreshStatus();
    }

    if (typeof onSubmitAcademy === 'function') {
      await onSubmitAcademy({
        ...data,
        ...academyData,
      });
    }
  });

  useEffect(() => {
    if (errorMsg) {
      showToast(errorMsg, 'error');
    }
  }, [errorMsg, showToast]);

  const countryOptions = useMemo(() => {
    return (COUNTRIES_LIST || []).map((country) => ({
      label: `${country.flag} ${isAr ? country.nameAr : country.nameEn}`,
      value: country.code,
    }));
  }, [isAr]);

  const trimmedName = academyData.name.trim();
  const latinSlugPart = useMemo(() => extractLatinSlugPart(trimmedName), [trimmedName]);
  const slugPreview = latinSlugPart ? `${latinSlugPart}-xxxxx` : 'academy-xxxxx';
  const hasNonLatinOnlySlug = trimmedName.length > 0 && !latinSlugPart;

  const currentHost = typeof window !== 'undefined' ? window.location.host : 'localhost';

  const handleFormSubmit = (e) => {
    e.preventDefault();
    if (trimmedName.length < 3) {
      setNameError(
        t('academy.name_min_length', 'يرجى إدخال اسم للأكاديمية لا يقل عن 3 أحرف')
      );
      return;
    }
    setNameError('');
    submitHookHandler(e, {
      ...academyData,
      name: trimmedName,
    });
  };

  const handleLogout = async () => {
    if (isLoggingOut || isSubmitting) return;
    setIsLoggingOut(true);
    try {
      await supabase.auth.signOut();
    } catch (err) {
      console.error('Logout error:', err);
      showToast(t('errors.generic', 'حدث خطأ أثناء تسجيل الخروج'), 'error');
    } finally {
      setIsLoggingOut(false);
    }
  };

  if (isSuccess) {
    return (
      <AuthLayout langBtn={<LanguageSwitcher />} subtitle={appSubtitle}>
        <div
          className="flex flex-col items-center justify-center py-6 text-center"
          dir={isRtl ? 'rtl' : 'ltr'}
        >
          <div className="w-12 h-12 rounded-full flex items-center justify-center mb-3 border bg-semantic-successBg border-semantic-successBorder text-semantic-success">
            <CheckCircle2 size={28} />
          </div>
          <h2 className="text-base font-bold mb-1 text-semantic-textPrimary">
            {t('academy.created_success', 'تم إنشاء الأكاديمية بنجاح!')}
          </h2>
          <p className="text-xs font-medium text-semantic-textSecondary">
            {t('common.preparing_dashboard', 'جاري تجهيز لوحة التحكم...')}
          </p>
        </div>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout langBtn={<LanguageSwitcher />} subtitle={appSubtitle}>
      <div className="w-full" dir={isRtl ? 'rtl' : 'ltr'}>
        <div className="flex flex-col items-center mb-4 text-center">
          <h2 className="text-lg sm:text-xl font-extrabold tracking-tight mb-1 text-semantic-textPrimary">
            {t('academy.create_title', 'إنشاء أكاديمية جديدة')}
          </h2>
          <p className="text-xs font-medium leading-relaxed max-w-xs mx-auto m-0 text-semantic-textSecondary">
            {t('academy.create_subtitle', 'قم بإدخال البيانات الأساسية لتأسيس المقرأة أو الأكاديمية')}
          </p>
        </div>

        {errorMsg && (
          <div
            className="mb-4 p-3 rounded-xl flex items-center gap-2 text-xs border transition-all bg-semantic-dangerBg border-semantic-danger text-semantic-danger"
            role="alert"
          >
            <AlertCircle size={16} className="shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleFormSubmit} className="space-y-3.5" noValidate>
          <div className="space-y-1">
            <label className="text-xs font-bold flex items-center gap-1.5 text-semantic-textPrimary">
              <Building2 size={13} className="text-semantic-actionPrimary" />
              <span>{t('academy.name', 'اسم الأكاديمية')} *</span>
            </label>
            <input
              type="text"
              value={academyData.name}
              onChange={(e) => updateField('name', e.target.value)}
              placeholder={t('academy.name_placeholder', 'أدخل اسم الأكاديمية')}
              className={`w-full px-3.5 min-h-[44px] text-xs rounded-xl border outline-none transition-all text-start bg-semantic-surfaceInput text-semantic-textPrimary placeholder:text-semantic-textMuted ${
                nameError
                  ? 'border-semantic-danger focus:border-semantic-danger'
                  : 'border-semantic-borderInput focus:border-semantic-actionPrimary'
              }`}
              required
              autoFocus
            />

            {nameError && (
              <p className="text-[11px] font-medium pt-0.5 text-semantic-danger" role="alert">
                {nameError}
              </p>
            )}

            <div className="flex items-center gap-1.5 px-1 pt-0.5 text-[10px] font-mono tracking-tight text-semantic-textSecondary">
              <Globe size={11} className="text-semantic-actionPrimary shrink-0" />
              <span className="truncate" dir="ltr">
                {currentHost}/{slugPreview}
              </span>
            </div>

            {hasNonLatinOnlySlug && (
              <p className="text-[10px] px-1 text-semantic-textMuted">
                {t(
                  'academy.auto_slug_note',
                  'سيتم توليد رابط إنجليزي تلقائي لعدم وجود أحرف لاتينية في الاسم'
                )}
              </p>
            )}
          </div>

          <div className="overflow-visible">
            <Select
              title={t('settings.country', 'الدولة')}
              value={academyData.country_code}
              onChange={(val) => updateField('country_code', val)}
              options={countryOptions}
            />
          </div>

          <div className="pt-2">
            <PrimaryButton loading={isSubmitting} disabled={!trimmedName}>
              {t('academy.finish_setup', 'تأكيد وتأسيس الأكاديمية')}
            </PrimaryButton>
          </div>

          <div className="pt-1 flex justify-center">
            <button
              type="button"
              onClick={handleLogout}
              disabled={isSubmitting || isLoggingOut}
              className="inline-flex items-center gap-1.5 text-xs font-medium py-1.5 px-3 rounded-lg transition-colors text-semantic-textSecondary hover:text-semantic-textPrimary disabled:opacity-50"
            >
              <LogOut size={14} />
              <span>
                {isLoggingOut
                  ? t('auth.logging_out', 'جاري تسجيل الخروج...')
                  : t('auth.logout', 'تسجيل الخروج')}
              </span>
            </button>
          </div>
        </form>
      </div>

      <Toast
        isOpen={toastState.isOpen}
        message={toastState.message}
        type={toastState.type}
        onClose={hideToast}
      />
    </AuthLayout>
  );
                }
