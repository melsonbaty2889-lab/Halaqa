/* src/hooks/useStudentForm.ts */
import { useState, useEffect, useCallback, useRef, ChangeEvent, FormEvent } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { parsePhoneNumber, detectUserCountryCode, normalizePhone } from '@/utils/formatters';
import { COUNTRIES_LIST } from '@/constants/countries';

export interface StudentFormData {
  name: Record<string, string>;
  gender: 'male' | 'female' | string;
  birth_date: string;
  country: string;
  nationality: string;
  halaqa_id: string;
  curriculum_level_id: string;
  preferred_riwayah: string;
  current_juz: number | null | string;
  memorization_system: string;
  plan_id: string;
  subscription_system: string;
  subscription_fee: string;
  parent_id: string;
  parent_name: string;
  parent_phone_country: string;
  parent_phone: string;
  parent_whatsapp_country: string;
  parent_whatsapp: string;
  notes_text: string;
}

export interface StudentToEdit {
  id?: string;
  academy_id?: string;
  name?: Record<string, string> | string | null;
  full_name?: string;
  gender?: string;
  birth_date?: string | null;
  country?: string | null;
  nationality?: string | null;
  halaqa_id?: string | null;
  curriculum_level_id?: string | null;
  preferred_riwayah?: string | null;
  current_juz?: number | null;
  memorization_system?: string | null;
  plan_id?: string | null;
  subscription_system?: string | null;
  parent_id?: string | null;
  parent_name?: string | null;
  parent_phone?: string | null;
  parent_whatsapp?: string | null;
  notes?: { text?: string; subscription_fee?: number | string | null; parent_whatsapp?: string | null } | string | null;
  [key: string]: any;
}

export type TranslateFunction = (key: string, fallback?: string) => string;

export interface UseStudentFormProps {
  isOpen?: boolean;
  studentToEdit?: StudentToEdit | null;
  academyId?: string | null;
  defaultCountry?: string | null;
  onSuccess?: (data: any) => void | Promise<void>;
  onClose?: () => void;
  t?: TranslateFunction;
  currentLang?: string;
}

const isValidAcademyIdValue = (id?: string | null): id is string =>
  Boolean(
    id &&
      id !== 'undefined' &&
      id !== 'null' &&
      id !== 'temp_no_academy' &&
      typeof id === 'string' &&
      id.trim() !== ''
  );

const resolveRecordName = (rawName: any, currentLang: string): string => {
  if (!rawName) return '';
  if (typeof rawName === 'string') return rawName;
  if (typeof rawName === 'object') {
    return (
      rawName[currentLang] ||
      rawName.ar ||
      rawName.en ||
      Object.values(rawName).find((v) => typeof v === 'string' && v.trim() !== '') ||
      ''
    );
  }
  return '';
};

const initialFormState: StudentFormData = {
  name: { ar: '', en: '', tr: '', fr: '', ur: '', id: '' },
  gender: 'male',
  birth_date: '',
  country: '',
  nationality: '',
  halaqa_id: '',
  curriculum_level_id: '',
  preferred_riwayah: '',
  current_juz: null,
  memorization_system: '',
  plan_id: '',
  subscription_system: 'monthly',
  subscription_fee: '',
  parent_id: '',
  parent_name: '',
  parent_phone_country: '',
  parent_phone: '',
  parent_whatsapp_country: '',
  parent_whatsapp: '',
  notes_text: '',
};

export const useStudentForm = ({
  isOpen = false,
  studentToEdit = null,
  academyId = null,
  defaultCountry = null,
  onSuccess,
  onClose,
  t,
  currentLang = 'ar',
}: UseStudentFormProps = {}) => {
  const queryClient = useQueryClient();
  const [formData, setFormData] = useState<StudentFormData>(initialFormState);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [showParentFields, setShowParentFields] = useState<boolean>(false);
  const [isWhatsappManuallyEdited, setIsWhatsappManuallyEdited] = useState<boolean>(false);

  const isMounted = useRef<boolean>(true);

  useEffect(() => {
    isMounted.current = true;
    return () => {
      isMounted.current = false;
    };
  }, []);

  const translate = useCallback(
    (key: string, fallback: string) => (t ? t(key, fallback) : fallback),
    [t]
  );

  const getCountryCodeFromDial = useCallback((rawPhone: string, fallbackCountry?: string) => {
    const { dialCode, phone } = parsePhoneNumber(rawPhone);
    let code = '';
    if (dialCode) {
      const found = COUNTRIES_LIST.find((c) => c.dialCode === dialCode);
      if (found) code = found.code;
    }
    if (!code) code = fallbackCountry || detectUserCountryCode() || '';
    return { code, phone: phone || rawPhone };
  }, []);

  useEffect(() => {
    if (!isOpen) return;

    const preferredDefaultCountry = (defaultCountry || detectUserCountryCode() || '').toUpperCase();

    if (studentToEdit) {
      let nameObj: Record<string, string> = { ar: '', en: '', tr: '', fr: '', ur: '', id: '' };

      if (typeof studentToEdit.name === 'object' && studentToEdit.name !== null) {
        nameObj = { ...nameObj, ...studentToEdit.name };
      } else if (typeof studentToEdit.name === 'string') {
        nameObj[currentLang] = studentToEdit.name;
      } else if (studentToEdit.full_name) {
        nameObj[currentLang] = studentToEdit.full_name;
      }

      const notesObj =
        typeof studentToEdit.notes === 'object' && studentToEdit.notes !== null
          ? studentToEdit.notes
          : { text: typeof studentToEdit.notes === 'string' ? studentToEdit.notes : '' };

      const rawPhone = studentToEdit.parent_phone || studentToEdit.parents?.phone || '';
      const rawWhatsapp = studentToEdit.parent_whatsapp || notesObj?.parent_whatsapp || '';

      const phoneParsed = getCountryCodeFromDial(rawPhone, preferredDefaultCountry);
      const whatsappParsed = getCountryCodeFromDial(rawWhatsapp, preferredDefaultCountry);

      const savedFee =
        notesObj?.subscription_fee !== undefined && notesObj?.subscription_fee !== null
          ? String(notesObj.subscription_fee)
          : '';

      const hasParentData = Boolean(
        studentToEdit.parent_name ||
          studentToEdit.parents?.name ||
          studentToEdit.parent_id ||
          studentToEdit.parents?.id
      );

      if (isMounted.current) {
        setFormData({
          name: nameObj,
          gender: studentToEdit.gender || 'male',
          birth_date: studentToEdit.birth_date || '',
          country: studentToEdit.country || preferredDefaultCountry,
          nationality: studentToEdit.nationality || '',
          halaqa_id: studentToEdit.halaqa_id || '',
          curriculum_level_id: studentToEdit.curriculum_level_id || '',
          preferred_riwayah: studentToEdit.preferred_riwayah || '',
          current_juz: studentToEdit.current_juz ?? null,
          memorization_system: studentToEdit.memorization_system || '',
          plan_id: studentToEdit.plan_id || '',
          subscription_system: studentToEdit.subscription_system || 'monthly',
          subscription_fee: savedFee,
          parent_id: studentToEdit.parent_id || studentToEdit.parents?.id || '',
          parent_name: studentToEdit.parent_name || studentToEdit.parents?.name || '',
          parent_phone_country: phoneParsed.code,
          parent_phone: phoneParsed.phone,
          parent_whatsapp_country: whatsappParsed.code,
          parent_whatsapp: whatsappParsed.phone,
          notes_text: notesObj.text || '',
        });

        setIsWhatsappManuallyEdited(Boolean(rawWhatsapp && rawWhatsapp !== rawPhone));
        setShowParentFields(hasParentData);
      }
    } else if (isMounted.current) {
      setFormData({
        ...initialFormState,
        country: preferredDefaultCountry,
        parent_phone_country: preferredDefaultCountry,
        parent_whatsapp_country: preferredDefaultCountry,
      });
      setShowParentFields(false);
      setIsWhatsappManuallyEdited(false);
    }

    if (isMounted.current) {
      setErrors({});
      setSubmitError(null);
    }
  }, [studentToEdit, isOpen, currentLang, defaultCountry, getCountryCodeFromDial]);

  const handleNameChange = (langKey: string, value: string) => {
    setFormData((prev) => ({
      ...prev,
      name: {
        ...prev.name,
        [langKey]: value,
      },
    }));
  };

  const handleDateChange = (date: Date | null) => {
    let bDate = '';
    if (date && !isNaN(date.getTime())) {
      const year = date.getFullYear();
      const month = String(date.getMonth() + 1).padStart(2, '0');
      const day = String(date.getDate()).padStart(2, '0');
      bDate = `${year}-${month}-${day}`;
    }

    setFormData((prev) => ({ ...prev, birth_date: bDate }));
  };

  const handlePhoneCountryChange = (code: string) => {
    setFormData((prev) => ({
      ...prev,
      parent_phone_country: code,
      ...(!isWhatsappManuallyEdited ? { parent_whatsapp_country: code } : {}),
    }));
  };

  const handlePhoneChange = (e: ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setFormData((prev) => ({
      ...prev,
      parent_phone: val,
      ...(!isWhatsappManuallyEdited ? { parent_whatsapp: val } : {}),
    }));
  };

  const handleWhatsappCountryChange = (code: string) => {
    setIsWhatsappManuallyEdited(true);
    setFormData((prev) => ({ ...prev, parent_whatsapp_country: code }));
  };

  const handleWhatsappChange = (e: ChangeEvent<HTMLInputElement>) => {
    setIsWhatsappManuallyEdited(true);
    setFormData((prev) => ({ ...prev, parent_whatsapp: e.target.value }));
  };

  const handleCopyPhoneToWhatsapp = () => {
    setIsWhatsappManuallyEdited(false);
    setFormData((prev) => ({
      ...prev,
      parent_whatsapp_country: prev.parent_phone_country,
      parent_whatsapp: prev.parent_phone,
    }));
  };

  const validate = (): boolean => {
    const newErrors: Record<string, string> = {};
    const hasAnyName = Object.values(formData.name).some((v) => v && v.trim().length > 0);

    if (!hasAnyName) {
      newErrors.name = translate(
        'students.val_name_required',
        'يرجى إدخال اسم الطالب'
      );
    }

    if (formData.current_juz !== null && formData.current_juz !== '') {
      const juzNum = Number(formData.current_juz);
      if (!Number.isInteger(juzNum) || juzNum < 1 || juzNum > 30) {
        newErrors.current_juz = translate(
          'students.val_juz_range',
          'الجزء يجب أن يكون بين 1 و30'
        );
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const saveStudentMutation = useMutation({
    mutationFn: async (targetAcademyId: string) => {
      const cleanedName: Record<string, string> = {};
      Object.entries(formData.name).forEach(([lang, val]) => {
        if (val && val.trim()) {
          cleanedName[lang] = val.trim();
        }
      });

      const normPhone = normalizePhone(formData.parent_phone, formData.parent_phone_country);
      const fullPhone = normPhone ? `+${normPhone}` : null;

      const normWhatsapp = normalizePhone(
        formData.parent_whatsapp,
        formData.parent_whatsapp_country
      );
      const fullWhatsapp = normWhatsapp ? `+${normWhatsapp}` : null;

      let resolvedParentId: string | null =
        showParentFields && formData.parent_id ? formData.parent_id : null;

      if (showParentFields && !resolvedParentId && fullPhone) {
        const parentNameForRpc =
          formData.parent_name.trim() ||
          cleanedName.ar ||
          cleanedName.en ||
          translate('students.default_parent_name', 'ولي أمر');

        const { data: parentRpc, error: parentRpcErr } = await supabase.rpc(
          'admin_upsert_role_member',
          {
            p_academy_id: targetAcademyId,
            p_role: 'parent',
            p_name: parentNameForRpc,
            p_email: null,
            p_phone: fullPhone,
            p_user_id: null,
          }
        );

        if (parentRpcErr) throw parentRpcErr;

        const parentRecordId = parentRpc?.record_id || null;
        if (parentRecordId) {
          resolvedParentId = parentRecordId;
          await supabase
            .from('parents')
            .update({
              country_code: formData.parent_phone_country || null,
              is_active: true,
            })
            .eq('id', parentRecordId);
        }
      }

      const existingNotes =
        typeof studentToEdit?.notes === 'object' && studentToEdit.notes !== null
          ? { ...studentToEdit.notes }
          : {};

      const notesPayload: Record<string, any> = {
        ...existingNotes,
      };

      if (formData.notes_text.trim()) {
        notesPayload.text = formData.notes_text.trim();
      } else {
        delete notesPayload.text;
      }

      if (fullWhatsapp) {
        notesPayload.parent_whatsapp = fullWhatsapp;
      } else {
        delete notesPayload.parent_whatsapp;
      }

      const trimmedFee = String(formData.subscription_fee ?? '').trim();
      if (trimmedFee !== '') {
        const parsedFee = Number(trimmedFee);
        if (Number.isFinite(parsedFee) && parsedFee >= 0) {
          notesPayload.subscription_fee = parsedFee;
        }
      } else {
        delete notesPayload.subscription_fee;
      }

      const juzNum =
        formData.current_juz !== null && formData.current_juz !== ''
          ? Number(formData.current_juz)
          : null;

      const payload: Record<string, any> = {
        academy_id: targetAcademyId,
        name: cleanedName,
        gender: formData.gender,
        birth_date: formData.birth_date || null,
        country: formData.country || null,
        nationality: formData.nationality || null,
        halaqa_id: formData.halaqa_id || null,
        curriculum_level_id: formData.curriculum_level_id || null,
        preferred_riwayah: formData.preferred_riwayah || null,
        current_juz: juzNum && juzNum >= 1 && juzNum <= 30 ? juzNum : null,
        memorization_system: formData.memorization_system || null,
        plan_id: formData.plan_id || null,
        subscription_system: formData.subscription_system || 'monthly',
        parent_id: resolvedParentId,
        notes: notesPayload,
        updated_at: new Date().toISOString(),
      };

      const displayName =
        cleanedName.ar ||
        cleanedName.en ||
        Object.values(cleanedName)[0] ||
        translate('students.default_name', 'طالب');

      let studentRecordId = studentToEdit?.id || null;

      if (!studentRecordId) {
        const { data: studentRpc, error: studentRpcErr } = await supabase.rpc(
          'admin_upsert_role_member',
          {
            p_academy_id: targetAcademyId,
            p_role: 'student',
            p_name: displayName,
            p_email: null,
            p_phone: fullPhone,
            p_gender: formData.gender || null,
            p_user_id: null,
            p_student_id: null,
          }
        );

        if (studentRpcErr) throw studentRpcErr;
        studentRecordId = studentRpc?.record_id || null;
        if (!studentRecordId) {
          throw new Error(translate('common.save_error', 'تعذر تحديد سجل الطالب'));
        }

        const isExistingStudentConflict =
          studentRpc?.action === 'linked_or_updated' || studentRpc?.action === 'already_linked';

        if (isExistingStudentConflict) {
          const { data: existingStudent } = await supabase
            .from('students')
            .select('name')
            .eq('id', studentRecordId)
            .maybeSingle();

          const existingName = resolveRecordName(existingStudent?.name, currentLang);
          const conflictMsg = existingName
            ? `رقم الهاتف مسجل بالفعل لطالب آخر باسم: ${existingName}. يرجى تعديل السجل الموجود بدلاً من إضافة سجل جديد.`
            : 'رقم الهاتف مسجل بالفعل لطالب آخر في هذه الأكاديمية';

          throw new Error(conflictMsg);
        }
      }

      const { data, error } = await supabase
        .from('students')
        .update({
          ...payload,
          ...(!studentToEdit?.id ? { status: 'active', is_archived: false } : {}),
        })
        .eq('id', studentRecordId)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: (_data, targetAcademyId) => {
      queryClient.invalidateQueries({ queryKey: ['students', targetAcademyId] });
      queryClient.invalidateQueries({ queryKey: ['halaqas', targetAcademyId] });
      queryClient.invalidateQueries({ queryKey: ['parents', targetAcademyId] });
    },
  });

  const handleSubmit = async (e?: FormEvent) => {
    if (e && typeof e.preventDefault === 'function') {
      e.preventDefault();
    }
    if (!validate()) return;

    const rawAcademyId = academyId || studentToEdit?.academy_id;
    if (!isValidAcademyIdValue(rawAcademyId)) {
      if (isMounted.current) {
        setSubmitError(
          translate('common.academy_required', 'خطأ: لم يتم تحديد الأكاديمية التابع لها الطالب')
        );
      }
      return;
    }

    if (isMounted.current) {
      setSubmitError(null);
    }

    try {
      const resultData = await saveStudentMutation.mutateAsync(rawAcademyId);
      if (onSuccess) await onSuccess(resultData);
      if (onClose) onClose();
    } catch (err: any) {
      console.error('Execution error in useStudentForm:', err);
      if (isMounted.current) {
        setSubmitError(err?.message || translate('common.save_error', 'حدث خطأ أثناء الحفظ'));
      }
    }
  };

  return {
    formData,
    setFormData,
    errors,
    submitError,
    error: submitError,
    isSubmitting: saveStudentMutation.isPending,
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
  };
};

export default useStudentForm;
