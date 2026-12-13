import { useState, useEffect, useRef, ChangeEvent, FormEvent, useCallback } from 'react';
import { supabase } from '@/lib/supabase';

// ── Types & Interfaces ──────────────────────────────────────────

export interface AcademyNames {
  ar?: string;
  en?: string;
  tr?: string;
  fr?: string;
  ur?: string;
  id?: string;
  [key: string]: string | undefined;
}

export interface AcademyFormData {
  names: AcademyNames;
  slug: string;
  logo_url: string;
  tagline: string;
  description: string;
  brand_color: string;

  contact_email: string;
  contact_phone: string;
  website: string;
  country_code: string;

  currency: string;
  timezone: string;
  language_code: string;
  calendar_type: string;
  billing_cycle_type: string;
  billing_due_day: number;
  billing_cycle_days: number;
  weekend_days: string[];

  learning_type: string;
  default_qiraat: string;
  teaching_methodology: string;

  allow_self_registration: boolean;
  require_approval: boolean;
  max_students_per_group: number | null;
}

export interface ToastState {
  message: string;
  type: 'success' | 'error' | 'info';
}

export interface RawAcademyData {
  id: string;
  name?: AcademyNames | string | null;
  slug?: string | null;
  logo_url?: string | null;
  tagline?: string | null;
  description?: string | null;
  brand_color?: string | null;
  contact_email?: string | null;
  contact_phone?: string | null;
  website?: string | null;
  country_code?: string | null;
  currency?: string | null;
  timezone?: string | null;
  language_code?: string | null;
  calendar_type?: string | null;
  billing_cycle_type?: string | null;
  billing_due_day?: number | null;
  billing_cycle_days?: number | null;
  weekend_days?: string[] | null;
  learning_type?: string | null;
  default_qiraat?: string | null;
  teaching_methodology?: string | null;
  allow_self_registration?: boolean | null;
  require_approval?: boolean | null;
  max_students_per_group?: number | null;
  [key: string]: unknown;
}

export const INITIAL_ACADEMY_FORM: AcademyFormData = {
  names: {
    ar: '',
    en: '',
    tr: '',
    fr: '',
    ur: '',
    id: '',
  },
  slug: '',
  logo_url: '',
  tagline: '',
  description: '',
  brand_color: '',

  contact_email: '',
  contact_phone: '',
  website: '',
  country_code: 'EG',

  currency: 'EGP',
  timezone: 'Africa/Cairo',
  language_code: 'ar',
  calendar_type: 'gregorian',
  billing_cycle_type: 'first_of_month',
  billing_due_day: 1,
  billing_cycle_days: 30,
  weekend_days: ['friday', 'saturday'],

  learning_type: 'online',
  default_qiraat: 'hafs_an_asem',
  teaching_methodology: 'mashreqi',

  allow_self_registration: true,
  require_approval: true,
  max_students_per_group: null,
};

// ── Main Hook ───────────────────────────────────────────────────

export function useAcademySettings(
  currentAcademyId?: string | null,
  isRtl: boolean = true,
  refreshStatus?: (() => Promise<void> | void) | null,
  onCurrencyChange?: ((currency: string) => void) | null
) {
  const [formData, setFormData] = useState<AcademyFormData>(INITIAL_ACADEMY_FORM);
  const [initialData, setInitialData] = useState<AcademyFormData>(INITIAL_ACADEMY_FORM);
  const [rawAcademyData, setRawAcademyData] = useState<RawAcademyData | null>(null);

  const [loading, setLoading] = useState<boolean>(true);
  const [saving, setSaving] = useState<boolean>(false);
  const [uploadingLogo, setUploadingLogo] = useState<boolean>(false);
  const [toast, setToast] = useState<ToastState | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const importInputRef = useRef<HTMLInputElement | null>(null);
  const toastTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const isValidAcademyId = Boolean(
    currentAcademyId &&
    currentAcademyId !== 'undefined' &&
    typeof currentAcademyId === 'string' &&
    currentAcademyId.trim() !== ''
  );

  const isDirty = JSON.stringify(formData) !== JSON.stringify(initialData);

  const showToast = useCallback((message: string, type: 'success' | 'error' | 'info' = 'success') => {
    if (toastTimeoutRef.current) {
      clearTimeout(toastTimeoutRef.current);
    }
    setToast({ message, type });
    toastTimeoutRef.current = setTimeout(() => setToast(null), 4000);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimeoutRef.current) {
        clearTimeout(toastTimeoutRef.current);
      }
    };
  }, []);

  const fetchAcademySettings = useCallback(async () => {
    if (!isValidAcademyId) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('academies')
        .select('*')
        .eq('id', currentAcademyId!)
        .maybeSingle();

      if (error) throw error;

      if (data) {
        const academyData = data as RawAcademyData;
        setRawAcademyData(academyData);

        let parsedNames: AcademyNames = { ar: '', en: '', tr: '', fr: '', ur: '', id: '' };

        if (typeof academyData.name === 'object' && academyData.name !== null) {
          parsedNames = { ...parsedNames, ...academyData.name };
        } else if (typeof academyData.name === 'string') {
          try {
            const parsed = JSON.parse(academyData.name);
            if (typeof parsed === 'object' && parsed !== null) {
              parsedNames = { ...parsedNames, ...parsed };
            } else {
              parsedNames.ar = academyData.name;
              parsedNames.en = academyData.name;
            }
          } catch {
            parsedNames.ar = academyData.name;
            parsedNames.en = academyData.name;
          }
        }

        const rawMax = academyData.max_students_per_group;
        const parsedMax =
          rawMax === null || rawMax === undefined || String(rawMax).trim() === ''
            ? null
            : Number.isNaN(Number(rawMax))
              ? null
              : Number(rawMax);

        const fetched: AcademyFormData = {
          names: parsedNames,
          slug: academyData.slug || '',
          logo_url: academyData.logo_url || '',
          tagline: academyData.tagline || '',
          description: academyData.description || '',
          brand_color: academyData.brand_color || '',

          contact_email: academyData.contact_email || '',
          contact_phone: academyData.contact_phone || '',
          website: academyData.website || '',
          country_code: academyData.country_code || 'EG',

          currency: academyData.currency || 'EGP',
          timezone: academyData.timezone || 'Africa/Cairo',
          language_code: academyData.language_code || 'ar',
          calendar_type: academyData.calendar_type || 'gregorian',
          billing_cycle_type: academyData.billing_cycle_type || 'first_of_month',
          billing_due_day: Number(academyData.billing_due_day) || 1,
          billing_cycle_days: Number(academyData.billing_cycle_days) || 30,
          weekend_days: Array.isArray(academyData.weekend_days) ? academyData.weekend_days : ['friday', 'saturday'],

          learning_type: academyData.learning_type || 'online',
          default_qiraat: academyData.default_qiraat || 'hafs_an_asem',
          teaching_methodology: academyData.teaching_methodology || 'mashreqi',

          allow_self_registration: academyData.allow_self_registration ?? true,
          require_approval: academyData.require_approval ?? true,
          max_students_per_group: parsedMax,
        };

        setFormData(fetched);
        setInitialData(fetched);
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Unknown error';
      showToast(
        isRtl ? `حدث خطأ أثناء جلب البيانات: ${message}` : `Error fetching data: ${message}`,
        'error'
      );
    } finally {
      setLoading(false);
    }
  }, [currentAcademyId, isValidAcademyId, isRtl, showToast]);

  useEffect(() => {
    fetchAcademySettings();
  }, [fetchAcademySettings]);

  const updateField = <K extends keyof AcademyFormData>(field: K, value: AcademyFormData[K]) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleNameChange = (lang: string, value: string) => {
    const generatedSlug = value
      .trim()
      .toLowerCase()
      .replace(/\s+/g, '-')
      .replace(/[^\w\-]+/g, '');

    setFormData((prev) => {
      const updatedNames = {
        ...prev.names,
        [lang]: value,
      };
      const hasCustomSlug = prev.slug && !prev.slug.startsWith('academy-') && prev.slug !== initialData.slug;
      return {
        ...prev,
        names: updatedNames,
        slug: hasCustomSlug ? prev.slug : generatedSlug || prev.slug,
      };
    });
  };

  const handleLogoUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!isValidAcademyId) {
      showToast(
        isRtl ? 'تعذر رفع الشعار: معرّف الأكاديمية غير صالح' : 'Cannot upload logo: Invalid Academy ID',
        'error'
      );
      return;
    }

    if (!file.type.startsWith('image/')) {
      showToast(isRtl ? 'يرجى اختيار ملف صورة صالح' : 'Please select a valid image file', 'error');
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      showToast(isRtl ? 'حجم الصورة يجب ألا يتجاوز 2 ميجابايت' : 'Image size must not exceed 2MB', 'error');
      return;
    }

    try {
      setUploadingLogo(true);
      const fileExt = file.name.split('.').pop();
      const fileName = `logos/logo-${currentAcademyId}-${Date.now()}.${fileExt}`;

      const { error: uploadError } = await supabase.storage
        .from('avatars')
        .upload(fileName, file, { upsert: true });

      if (uploadError) throw new Error(`[Storage] ${uploadError.message}`);

      const { data } = supabase.storage.from('avatars').getPublicUrl(fileName);
      const publicUrl = data?.publicUrl;

      if (!publicUrl) throw new Error(isRtl ? 'تعذر الحصول على رابط الصورة العام' : 'Failed to get public image URL');

      setFormData((prev) => ({ ...prev, logo_url: publicUrl }));

      const { error: dbError } = await supabase
        .from('academies')
        .update({ logo_url: publicUrl, updated_at: new Date().toISOString() })
        .eq('id', currentAcademyId!);

      if (dbError) throw new Error(`[Database] ${dbError.message}`);

      if (refreshStatus) await refreshStatus();

      showToast(isRtl ? 'تم رفع الشعار بنجاح' : 'Logo uploaded successfully');
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Unknown error';
      showToast((isRtl ? 'فشل رفع الشعار: ' : 'Logo upload failed: ') + message, 'error');
    } finally {
      setUploadingLogo(false);
    }
  };

  const handleRemoveLogo = async () => {
    setFormData((prev) => ({ ...prev, logo_url: '' }));
    if (isValidAcademyId) {
      await supabase
        .from('academies')
        .update({ logo_url: '', updated_at: new Date().toISOString() })
        .eq('id', currentAcademyId!);

      if (refreshStatus) await refreshStatus();
    }
    showToast(isRtl ? 'تم حذف الشعار بنجاح' : 'Logo removed successfully');
  };

  const handleSave = async (e?: FormEvent) => {
    if (e) e.preventDefault();

    if (!isValidAcademyId) {
      showToast(
        isRtl ? 'تعذّر الحفظ: لم يتم التعرف على معرّف الأكاديمية' : 'Save failed: Invalid Academy ID',
        'error'
      );
      return;
    }

    const hasAnyName = Object.values(formData.names).some((name) => name && name.trim() !== '');
    if (!hasAnyName) {
      showToast(
        isRtl ? 'يرجى إدخال اسم الأكاديمية بلغة واحدة على الأقل' : 'Please enter academy name in at least one language',
        'error'
      );
      return;
    }

    try {
      setSaving(true);

      const fallbackName = Object.values(formData.names).find((n) => n && n.trim() !== '') || '';
      const namePayload: AcademyNames = {
        ar: formData.names.ar?.trim() || fallbackName,
        en: formData.names.en?.trim() || fallbackName,
        tr: formData.names.tr?.trim() || fallbackName,
        fr: formData.names.fr?.trim() || fallbackName,
        ur: formData.names.ur?.trim() || fallbackName,
        id: formData.names.id?.trim() || fallbackName,
      };

      let formattedSlug = formData.slug.trim().toLowerCase().replace(/[^a-z0-9-]/g, '');
      if (!formattedSlug) {
        formattedSlug = `academy-${String(currentAcademyId).slice(0, 8)}`;
      }

      const rawWebsite = formData.website?.trim() || '';
      const websitePayload = !rawWebsite
        ? null
        : /^https?:\/\//i.test(rawWebsite)
          ? rawWebsite
          : `https://${rawWebsite}`;

      const rawMaxSave = formData.max_students_per_group;
      const maxStudentsPayload =
        rawMaxSave === null || rawMaxSave === undefined || String(rawMaxSave).trim() === ''
          ? null
          : Math.max(1, Number(rawMaxSave));

      const safeDueDay = Math.min(28, Math.max(1, Number(formData.billing_due_day) || 1));
      const safeCycleDays = Math.max(1, Number(formData.billing_cycle_days) || 30);

      const updatePayload = {
        name: namePayload,
        slug: formattedSlug,
        logo_url: formData.logo_url || null,
        tagline: formData.tagline || null,
        description: formData.description || null,
        brand_color: formData.brand_color || null,

        contact_email: formData.contact_email || null,
        contact_phone: formData.contact_phone || null,
        website: websitePayload,
        country_code: formData.country_code,

        currency: formData.currency,
        timezone: formData.timezone,
        language_code: formData.language_code,
        calendar_type: formData.calendar_type,
        billing_cycle_type: formData.billing_cycle_type,
        billing_due_day: safeDueDay,
        billing_cycle_days: safeCycleDays,
        weekend_days: formData.weekend_days,

        learning_type: formData.learning_type,
        default_qiraat: formData.default_qiraat,
        teaching_methodology: formData.teaching_methodology,

        allow_self_registration: formData.allow_self_registration,
        require_approval: formData.require_approval,
        max_students_per_group: maxStudentsPayload,

        updated_at: new Date().toISOString(),
      };

      const { error } = await supabase
        .from('academies')
        .update(updatePayload)
        .eq('id', currentAcademyId!);

      if (error) throw error;

      const updatedInitial: AcademyFormData = {
        ...formData,
        website: websitePayload || '',
        billing_due_day: safeDueDay,
        billing_cycle_days: safeCycleDays,
        max_students_per_group: maxStudentsPayload,
      };

      setFormData(updatedInitial);
      setInitialData(updatedInitial);

      if (refreshStatus) await refreshStatus();

      localStorage.setItem('app_currency', formData.currency);
      window.dispatchEvent(new CustomEvent('currencyUpdated', { detail: formData.currency }));
      if (onCurrencyChange) onCurrencyChange(formData.currency);

      showToast(isRtl ? 'تم حفظ كافة الإعدادات بنجاح' : 'Settings saved successfully');
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Unknown error';
      showToast((isRtl ? 'حدث خطأ أثناء الحفظ: ' : 'Error saving: ') + message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDiscardChanges = () => {
    setFormData(initialData);
  };

  return {
    formData,
    setFormData,
    rawAcademyData,
    loading,
    saving,
    uploadingLogo,
    isDirty,
    toast,
    fileInputRef,
    importInputRef,
    updateField,
    handleNameChange,
    handleLogoUpload,
    handleRemoveLogo,
    handleSave,
    handleDiscardChanges,
    showToast,
    fetchAcademySettings,
  };
}

export default useAcademySettings;
