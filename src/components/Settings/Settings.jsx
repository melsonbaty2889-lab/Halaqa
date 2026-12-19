// src/components/Settings/Settings.jsx
import React, { useState, useEffect, useRef } from 'react';
import { Building, ShieldCheck, FileText, Save, RotateCcw, Loader2, CheckCircle2, AlertCircle, X, Settings as SettingsIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { supabase } from '@/lib/supabase';
import { useAcademy } from '@/context/AcademyContext';
import { normalizeDayValue } from '@/constants/days';
import { PageLayout } from '@/components/UI';
import IdentityTab from './IdentityTab';
import ContactRegionalTab from './ContactRegionalTab';
import QuranicPoliciesTab from './QuranicPoliciesTab';
import DataBackupTab from './DataBackupTab';
import AcademyDocumentsManager from './AcademyDocumentsManager';

const normalizeWeekendArray = (input, fallback = ['friday', 'saturday']) => {
  let raw = [];
  if (Array.isArray(input)) {
    raw = input;
  } else if (typeof input === 'string') {
    try {
      const parsed = JSON.parse(input);
      raw = Array.isArray(parsed) ? parsed : [];
    } catch {
      raw = [];
    }
  }

  const normalized = Array.from(
    new Set(
      raw
        .map((item) => normalizeDayValue(item).toLowerCase())
        .filter(Boolean)
    )
  );

  return normalized.length > 0 ? normalized : fallback;
};

const normalizeTimeFormat = (input, fallback = '12h') => {
  return input === '24h' ? '24h' : fallback === '24h' ? '24h' : '12h';
};

const normalizeBillingCycleType = (input, fallback = 'first_of_month') => {
  const allowed = new Set(['first_of_month', 'fixed_day', 'enrollment_day', 'cycle_days']);
  return allowed.has(input) ? input : fallback;
};

const normalizeDueDay = (input, fallback = 1) => {
  const num = Number(input);
  if (!Number.isFinite(num)) return fallback;
  return Math.min(28, Math.max(1, Math.round(num)));
};

const normalizeCycleDays = (input, fallback = 30) => {
  const num = Number(input);
  if (!Number.isFinite(num) || num <= 0) return fallback;
  return Math.min(365, Math.round(num));
};

const generateSmartSlug = (names, rawSlug, currentId) => {
  if (rawSlug && !rawSlug.startsWith('academy-')) {
    const cleanedCustom = rawSlug
      .toLowerCase()
      .trim()
      .replace(/\s+/g, '-')
      .replace(/[^\w\-]+/g, '')
      .replace(/\-\-+/g, '-');
    if (cleanedCustom) return cleanedCustom;
  }

  const candidateName = names?.en || names?.tr || names?.fr || names?.id || names?.ar || names?.ur;

  if (candidateName && candidateName.trim() !== '') {
    const cleaned = candidateName
      .toLowerCase()
      .trim()
      .replace(/\s+/g, '-')
      .replace(/[^\w\-]+/g, '')
      .replace(/\-\-+/g, '-');
    if (cleaned) return cleaned;
  }

  const shortId = currentId ? String(currentId).slice(0, 8) : Math.random().toString(36).substring(2, 8);
  return `academy-${shortId}`;
};

export default function Settings({
  academyId: propAcademyId,
  session,
  currentCurrency,
  currentTimezone,
  currentCountryCode,
  onCurrencyChange,
  onTimezoneChange,
  onAcademyUpdate
}) {
  const { t, i18n } = useTranslation();

  const academyContext = useAcademy() || {};
  const { academy, currentAcademy, academyId: contextAcademyId, updateAcademyState } = academyContext;

  const cachedAcademyId = typeof window !== 'undefined'
    ? (localStorage.getItem('active_academy_id') || localStorage.getItem('academy_id'))
    : null;

  const activeAcademy = academy || currentAcademy || {};
  const targetAcademyId = propAcademyId || contextAcademyId || activeAcademy?.id || cachedAcademyId || null;
  const currentUserRole =
    academyContext?.userRole ||
    academyContext?.role ||
    session?.user?.user_metadata?.role ||
    session?.user?.app_metadata?.role ||
    null;

  const canViewAcademyDocuments = ['super_admin', 'admin', 'manager'].includes(
    String(currentUserRole || '').toLowerCase()
  );

  const currentLang = String(i18n?.language || 'ar').toLowerCase();
  const rtlLanguages = ['ar', 'ur'];
  const isRtl =
    (typeof i18n?.dir === 'function' && i18n.dir() === 'rtl') ||
    rtlLanguages.some((lang) => currentLang.startsWith(lang));

  const [activeStep, setActiveStep] = useState('general');
  const [toastMessage, setToastMessage] = useState(null);
  const toastTimeoutRef = useRef(null);

  const showToast = (text, type = 'success') => {
    if (toastTimeoutRef.current) {
      clearTimeout(toastTimeoutRef.current);
    }
    setToastMessage({ text, type });
    toastTimeoutRef.current = setTimeout(() => {
      setToastMessage(null);
    }, 4000);
  };

  useEffect(() => {
    return () => {
      if (toastTimeoutRef.current) {
        clearTimeout(toastTimeoutRef.current);
      }
    };
  }, []);

  const fileInputRef = useRef(null);
  const importInputRef = useRef(null);
  const isDirtyRef = useRef(false);
  const initialDataRef = useRef({});

  const [formData, setFormData] = useState({
    name: { ar: '', en: '', tr: '', fr: '', ur: '', id: '' },
    slug: '',
    my_referral_code: '',
    description: '',
    logo_url: '',
    currency: currentCurrency || 'EGP',
    timezone: currentTimezone || 'Africa/Cairo',
    country_code: currentCountryCode || 'EG',
    phone_country_code: currentCountryCode || 'EG',
    calendar_type: 'gregorian',
    billing_cycle_type: 'first_of_month',
    billing_due_day: 1,
    billing_cycle_days: 30,
    time_format: '12h',
    contact_email: '',
    contact_phone: '',
    website: '',
    weekend_days: ['friday', 'saturday'],
    default_qiraat: 'hafs_an_asem',
    teaching_methodology: 'mashreqi',
    learning_type: 'online',
    max_students_per_group: null,
    allow_self_registration: true,
    require_approval: true
  });

  const [initialData, setInitialData] = useState({});
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [loadingData, setLoadingData] = useState(true);
  const [saving, setSaving] = useState(false);
  const [isDirty, setIsDirty] = useState(false);

  const syncDirtyState = (nextFormData) => {
    const hasChanged = JSON.stringify(nextFormData) !== JSON.stringify(initialDataRef.current);
    isDirtyRef.current = hasChanged;
    setIsDirty(hasChanged);
  };

  const handleSetFormData = (updater) => {
    setFormData((prev) => {
      const nextValue = typeof updater === 'function' ? updater(prev) : updater;
      syncDirtyState(nextValue);
      return nextValue;
    });
  };

  useEffect(() => {
    let isSubscribed = true;

    async function loadAcademySettings() {
      if (!targetAcademyId) {
        if (isSubscribed) setLoadingData(false);
        return;
      }

      try {
        if (isSubscribed) setLoadingData(true);

        const [academyRes, extraSettingsRes] = await Promise.all([
          supabase
            .from('academies')
            .select('*')
            .eq('id', targetAcademyId)
            .maybeSingle(),
          supabase
            .from('settings')
            .select('key, value')
            .eq('academy_id', targetAcademyId)
            .in('key', ['time_format', 'billing_cycle_type', 'billing_due_day', 'billing_cycle_days'])
        ]);

        if (academyRes.error) throw academyRes.error;
        if (extraSettingsRes.error) throw extraSettingsRes.error;

        const data = academyRes.data;
        const settingsMap = new Map(
          (extraSettingsRes.data || []).map((row) => [row.key, row.value])
        );

        if (data && isSubscribed) {
          let parsedName = { ar: '', en: '', tr: '', fr: '', ur: '', id: '' };

          if (typeof data.name === 'object' && data.name !== null) {
            parsedName = { ...parsedName, ...data.name };
          } else if (typeof data.name === 'string') {
            try {
              const jsonParsed = JSON.parse(data.name);
              if (typeof jsonParsed === 'object' && jsonParsed !== null) {
                parsedName = { ...parsedName, ...jsonParsed };
              } else {
                parsedName.ar = data.name;
                parsedName.en = data.name;
              }
            } catch {
              parsedName.ar = data.name;
              parsedName.en = data.name;
            }
          }

          const loadedWeekendDays = normalizeWeekendArray(data.weekend_days, ['friday', 'saturday']);
          const loadedTimeFormat = normalizeTimeFormat(settingsMap.get('time_format'), '12h');
          const loadedBillingCycleType = normalizeBillingCycleType(
            settingsMap.get('billing_cycle_type') ?? data.billing_cycle_type,
            'first_of_month'
          );
          const loadedBillingDueDay = normalizeDueDay(
            settingsMap.get('billing_due_day') ?? data.billing_due_day,
            1
          );
          const loadedBillingCycleDays = normalizeCycleDays(
            settingsMap.get('billing_cycle_days') ?? data.billing_cycle_days,
            30
          );

          const loaded = {
            ...data,
            name: parsedName,
            slug: data.slug || `academy-${String(targetAcademyId).slice(0, 8)}`,
            my_referral_code: data.my_referral_code || '',
            description: data.description || '',
            logo_url: data.logo_url || '',
            currency: data.currency || currentCurrency || 'EGP',
            timezone: data.timezone || currentTimezone || 'Africa/Cairo',
            country_code: data.country_code || currentCountryCode || 'EG',
            phone_country_code:
              data.phone_country_code || data.country_code || currentCountryCode || 'EG',
            calendar_type: data.calendar_type || 'gregorian',
            billing_cycle_type: loadedBillingCycleType,
            billing_due_day: loadedBillingDueDay,
            billing_cycle_days: loadedBillingCycleDays,
            time_format: loadedTimeFormat,
            contact_email: data.contact_email || '',
            contact_phone: data.contact_phone || '',
            website: data.website || '',
            weekend_days: loadedWeekendDays,
            default_qiraat: data.default_qiraat || 'hafs_an_asem',
            teaching_methodology: data.teaching_methodology || 'mashreqi',
            learning_type: data.learning_type || 'online',
            max_students_per_group: data.max_students_per_group ?? null,
            allow_self_registration: data.allow_self_registration ?? true,
            require_approval: data.require_approval ?? true
          };

          if (!isDirtyRef.current) {
            setFormData(loaded);
            setInitialData(loaded);
            initialDataRef.current = loaded;
          }
        }
      } catch (err) {
        console.error('Error fetching academy settings:', err);
      } finally {
        if (isSubscribed) setLoadingData(false);
      }
    }

    loadAcademySettings();

    return () => {
      isSubscribed = false;
    };
  }, [targetAcademyId, currentCurrency, currentTimezone, currentCountryCode]);

  const updateField = (field, value) => {
    setFormData((prev) => {
      const updated = { ...prev, [field]: value };
      syncDirtyState(updated);
      return updated;
    });

    if (field === 'currency' && typeof onCurrencyChange === 'function') {
      onCurrencyChange(value);
    }

    if (field === 'timezone' && typeof onTimezoneChange === 'function') {
      onTimezoneChange(value);
    }
  };

  const handleNameChange = (lang, value) => {
    setFormData((prev) => {
      const currentName = prev.name || {};
      const updatedName = { ...currentName, [lang]: value };

      let newSlug = prev.slug;
      if (!prev.slug || prev.slug.startsWith('academy-')) {
        newSlug = generateSmartSlug(updatedName, '', targetAcademyId);
      }

      const updated = { ...prev, name: updatedName, slug: newSlug };
      syncDirtyState(updated);
      return updated;
    });
  };

  const handleLogoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file || !targetAcademyId) return;

    try {
      setUploadingLogo(true);

      const { data: existingFiles } = await supabase.storage
        .from('avatars')
        .list('logos', { search: `logo-${targetAcademyId}` });

      if (existingFiles && existingFiles.length > 0) {
        const filesToRemove = existingFiles.map((f) => `logos/${f.name}`);
        await supabase.storage.from('avatars').remove(filesToRemove);
      }

      const fileExt = file.name.split('.').pop();
      const fileName = `logo-${targetAcademyId}-${Date.now()}.${fileExt}`;
      const filePath = `logos/${fileName}`;

      const { error: uploadError } = await supabase.storage
        .from('avatars')
        .upload(filePath, file, { cacheControl: '0', upsert: true });

      if (uploadError) throw uploadError;

      const { data: publicUrlData } = supabase.storage
        .from('avatars')
        .getPublicUrl(filePath);

      const newLogoUrl = publicUrlData.publicUrl;

      const { error: dbError } = await supabase
        .from('academies')
        .update({ logo_url: newLogoUrl })
        .eq('id', targetAcademyId);

      if (dbError) throw dbError;

      setFormData((prev) => {
        const next = { ...prev, logo_url: newLogoUrl };
        syncDirtyState(next);
        return next;
      });
      setInitialData((prev) => {
        const nextInitial = { ...prev, logo_url: newLogoUrl };
        initialDataRef.current = nextInitial;
        return nextInitial;
      });

      if (typeof updateAcademyState === 'function') {
        updateAcademyState({ id: targetAcademyId, logo_url: newLogoUrl });
      }

      if (typeof onAcademyUpdate === 'function') {
        onAcademyUpdate({ id: targetAcademyId, logo_url: newLogoUrl });
      }

      showToast(t('settings.logoUploadSuccess', 'تم رفع الشعار بنجاح'), 'success');
    } catch (error) {
      console.error('Error uploading logo:', error);
      showToast(t('settings.logoUploadError', 'تعذر رفع الشعار'), 'error');
    } finally {
      setUploadingLogo(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleRemoveLogo = async () => {
    if (!targetAcademyId) return;

    try {
      const { data: existingFiles } = await supabase.storage
        .from('avatars')
        .list('logos', { search: `logo-${targetAcademyId}` });

      if (existingFiles && existingFiles.length > 0) {
        const filesToRemove = existingFiles.map((f) => `logos/${f.name}`);
        await supabase.storage.from('avatars').remove(filesToRemove);
      }

      await supabase
        .from('academies')
        .update({ logo_url: null })
        .eq('id', targetAcademyId);

      setFormData((prev) => {
        const next = { ...prev, logo_url: '' };
        syncDirtyState(next);
        return next;
      });
      setInitialData((prev) => {
        const nextInitial = { ...prev, logo_url: '' };
        initialDataRef.current = nextInitial;
        return nextInitial;
      });

      if (typeof updateAcademyState === 'function') {
        updateAcademyState({ id: targetAcademyId, logo_url: null });
      }

      if (fileInputRef.current) fileInputRef.current.value = '';

      showToast(t('settings.logoRemoveSuccess', 'تم حذف الشعار بنجاح'), 'success');
    } catch (error) {
      console.error('Error removing logo:', error);
      showToast(t('settings.logoRemoveError', 'تعذر حذف الشعار'), 'error');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!targetAcademyId || saving) return;

    const hasAnyName = Object.values(formData.name || {}).some(
      (n) => n && typeof n === 'string' && n.trim() !== ''
    );

    if (!hasAnyName) {
      showToast(t('settings.nameRequired', 'اسم الأكاديمية مطلوب'), 'error');
      return;
    }

    try {
      setSaving(true);

      const cleanSlug = generateSmartSlug(formData.name, formData.slug, targetAcademyId);
      const normalizedWeekend = normalizeWeekendArray(formData.weekend_days, ['friday', 'saturday']);
      const normalizedTimeFormat = normalizeTimeFormat(formData.time_format, '12h');
      const safeBillingCycleType = normalizeBillingCycleType(formData.billing_cycle_type, 'first_of_month');
      const safeDueDay = normalizeDueDay(formData.billing_due_day, 1);
      const safeCycleDays = normalizeCycleDays(formData.billing_cycle_days, 30);
      const rawMax = formData.max_students_per_group;
      const parsedMaxStudents =
        rawMax === '' || rawMax === null || rawMax === undefined
          ? null
          : Math.max(1, Number(rawMax));

      const updatePayload = {
        name: formData.name,
        slug: cleanSlug,
        description: formData.description,
        logo_url: formData.logo_url,
        currency: formData.currency,
        timezone: formData.timezone,
        country_code: formData.country_code ? formData.country_code.toUpperCase() : null,
        phone_country_code: formData.phone_country_code
          ? String(formData.phone_country_code).toUpperCase()
          : null,
        calendar_type: formData.calendar_type || 'gregorian',
        contact_email: formData.contact_email,
        contact_phone: formData.contact_phone,
        website: formData.website,
        weekend_days: normalizedWeekend,
        default_qiraat: formData.default_qiraat || 'hafs_an_asem',
        teaching_methodology: formData.teaching_methodology,
        learning_type: formData.learning_type,
        max_students_per_group: parsedMaxStudents,
        allow_self_registration: Boolean(formData.allow_self_registration),
        require_approval: Boolean(formData.require_approval)
      };

      const { error } = await supabase
        .from('academies')
        .update(updatePayload)
        .eq('id', targetAcademyId);

      if (error) throw error;

      const nowIso = new Date().toISOString();
      const { error: settingsError } = await supabase
        .from('settings')
        .upsert(
          [
            {
              academy_id: targetAcademyId,
              key: 'time_format',
              value: normalizedTimeFormat,
              value_type: 'string',
              updated_at: nowIso
            },
            {
              academy_id: targetAcademyId,
              key: 'billing_cycle_type',
              value: safeBillingCycleType,
              value_type: 'string',
              updated_at: nowIso
            },
            {
              academy_id: targetAcademyId,
              key: 'billing_due_day',
              value: String(safeDueDay),
              value_type: 'number',
              updated_at: nowIso
            },
            {
              academy_id: targetAcademyId,
              key: 'billing_cycle_days',
              value: String(safeCycleDays),
              value_type: 'number',
              updated_at: nowIso
            }
          ],
          { onConflict: 'academy_id,key' }
        );

      if (settingsError) throw settingsError;

      const syncedBillingFields = {
        billing_cycle_type: safeBillingCycleType,
        billing_due_day: safeDueDay,
        billing_cycle_days: safeCycleDays,
        time_format: normalizedTimeFormat
      };

      const committedFormData = {
        ...formData,
        ...updatePayload,
        ...syncedBillingFields
      };

      setFormData(committedFormData);
      setInitialData(committedFormData);
      initialDataRef.current = committedFormData;
      isDirtyRef.current = false;
      setIsDirty(false);

      showToast(t('settings.saveSuccess', 'تم حفظ الإعدادات بنجاح'), 'success');

      if (typeof updateAcademyState === 'function') {
        updateAcademyState({ ...updatePayload, ...syncedBillingFields, id: targetAcademyId });
      }

      if (typeof onAcademyUpdate === 'function') {
        onAcademyUpdate({ ...updatePayload, ...syncedBillingFields, id: targetAcademyId });
      }
    } catch (error) {
      console.error('Error saving settings:', error);
      showToast(t('settings.saveError', 'حدث خطأ أثناء الحفظ'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDiscardChanges = () => {
    if (initialDataRef.current?.timezone && typeof onTimezoneChange === 'function') {
      onTimezoneChange(initialDataRef.current.timezone);
    }
    if (initialDataRef.current?.currency && typeof onCurrencyChange === 'function') {
      onCurrencyChange(initialDataRef.current.currency);
    }
    setFormData(initialDataRef.current);
    isDirtyRef.current = false;
    setIsDirty(false);
  };

  const steps = [
    {
      id: 'general',
      label: t('settings.generalStep', 'المعلومات العامة'),
      icon: Building
    },
    {
      id: 'system',
      label: t('settings.systemStep', 'إعدادات النظام'),
      icon: ShieldCheck
    },
    ...(canViewAcademyDocuments
      ? [
          {
            id: 'documents',
            label: t('settings.documentsStep', 'مستندات الأكاديمية'),
            icon: FileText
          }
        ]
      : [])
  ];

  return (
    <PageLayout
      title={t('settings.title', 'إعدادات الأكاديمية')}
      subtitle={t('settings.subtitle', 'إدارة الهوية والسياسات والبيانات')}
      icon={SettingsIcon}
      hideToolbar
      isLoading={loadingData && !formData.slug}
      isRtl={isRtl}
      t={t}
    >
      <div className="w-full max-w-5xl mx-auto space-y-6 text-start">
        <div className="flex border-b border-semantic-borderCard gap-2 overflow-x-auto custom-scrollbar scroll-smooth">
          {steps.map((step) => {
            const Icon = step.icon;
            const isActive = activeStep === step.id;
            return (
              <button
                key={step.id}
                type="button"
                onClick={() => setActiveStep(step.id)}
                className={`flex items-center gap-2 px-4 py-3 text-xs font-bold transition-all border-b-2 -mb-[1px] whitespace-nowrap cursor-pointer ${
                  isActive
                    ? 'border-semantic-actionPrimary text-semantic-actionPrimary font-extrabold bg-semantic-surfaceInput/20 rounded-t-lg'
                    : 'border-transparent text-semantic-textSecondary hover:text-semantic-textPrimary'
                }`}
              >
                <Icon size={16} />
                <span>{step.label}</span>
              </button>
            );
          })}
        </div>

        <form onSubmit={handleSubmit} className="space-y-6 !overflow-visible">
          {toastMessage && (
            <div
              className={`p-4 rounded-xl text-xs font-bold flex items-center justify-between transition-all shadow-md animate-in fade-in slide-in-from-top-2 ${
                toastMessage.type === 'success'
                  ? 'bg-semantic-success/10 border border-semantic-success/30 text-semantic-success'
                  : 'bg-semantic-error/10 border border-semantic-error/30 text-semantic-error'
              }`}
            >
              <div className="flex items-center gap-2">
                {toastMessage.type === 'success' ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
                <span>{toastMessage.text}</span>
              </div>
              <button
                type="button"
                onClick={() => setToastMessage(null)}
                className="opacity-70 hover:opacity-100 cursor-pointer p-1"
              >
                <X size={14} />
              </button>
            </div>
          )}

          <div className={`space-y-6 !overflow-visible ${activeStep === 'general' ? 'block' : 'hidden'}`}>
            <IdentityTab
              formData={formData}
              updateField={updateField}
              handleNameChange={handleNameChange}
              handleLogoUpload={handleLogoUpload}
              handleRemoveLogo={handleRemoveLogo}
              uploadingLogo={uploadingLogo}
              fileInputRef={fileInputRef}
            />
            <ContactRegionalTab formData={formData} updateField={updateField} />
          </div>

          <div className={`space-y-6 !overflow-visible ${activeStep === 'system' ? 'block' : 'hidden'}`}>
            <QuranicPoliciesTab formData={formData} updateField={updateField} />
            <DataBackupTab
              formData={formData}
              setFormData={handleSetFormData}
              importInputRef={importInputRef}
              showToast={showToast}
            />
          </div>

          {activeStep !== 'documents' && (
            <div className="flex flex-row items-center justify-between gap-3 pt-5 border-t border-semantic-borderCard w-full">
              <button
                type="submit"
                disabled={saving}
                className={`bg-semantic-actionPrimary hover:bg-semantic-actionPrimary/90 text-white text-xs px-6 py-3 flex items-center justify-center gap-2 cursor-pointer shadow-md rounded-xl font-bold transition-all ${
                  saving ? 'opacity-50 cursor-not-allowed' : 'hover:scale-[1.01]'
                }`}
              >
                {saving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
                <span>{saving ? t('common.saving', 'جاري الحفظ...') : t('common.save', 'حفظ')}</span>
              </button>

              <div className="min-h-[38px] flex items-center">
                {isDirty && (
                  <button
                    type="button"
                    onClick={handleDiscardChanges}
                    className="bg-semantic-surfaceInput hover:bg-semantic-surfaceInput/80 text-semantic-textSecondary hover:text-semantic-textPrimary border border-semantic-borderInput text-xs px-4 py-2.5 flex items-center justify-center gap-1.5 cursor-pointer rounded-xl font-medium transition-all animate-in fade-in"
                  >
                    <RotateCcw size={14} />
                    <span>{t('common.discard', 'إلغاء التغييرات')}</span>
                  </button>
                )}
              </div>
            </div>
          )}
        </form>

        {canViewAcademyDocuments && activeStep === 'documents' && (
          <div className="space-y-6 !overflow-visible">
            <AcademyDocumentsManager
              academyId={targetAcademyId}
              userRole={currentUserRole}
              onNotify={showToast}
            />
          </div>
        )}
      </div>
    </PageLayout>
  );
}
