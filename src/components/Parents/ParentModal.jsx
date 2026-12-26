/* src/components/Parents/ParentModal.jsx */
import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { supabase } from '@/lib/supabase';
import { User, Phone, Mail, Save, AlertCircle } from 'lucide-react';
import Modal from '@/components/UI/Modal';
import { UI } from '@/theme/styles';

const normalizeParentPhone = (raw) => String(raw || '').trim().replace(/\s+/g, '');

export default function ParentModal({
  isOpen,
  onClose,
  parentToEdit = null,
  academyId,
  onSaved,
  isRtl: propIsRtl
}) {
  const { t, i18n } = useTranslation();
  const currentLang = String(i18n?.language || 'ar').toLowerCase();
  const isRtl =
    typeof propIsRtl === 'boolean'
      ? propIsRtl
      : i18n?.dir
      ? i18n.dir() === 'rtl'
      : ['ar', 'ur'].some((lang) => currentLang.startsWith(lang));

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    if (parentToEdit) {
      setName(parentToEdit.name || '');
      setPhone(parentToEdit.phone || '');
      setEmail(parentToEdit.email || '');
    } else {
      setName('');
      setPhone('');
      setEmail('');
    }
    setErrorMsg('');
  }, [parentToEdit, isOpen]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const cleanName = name.trim();
    const cleanPhone = normalizeParentPhone(phone);
    const cleanEmail = email.trim();

    if (!cleanName || !cleanPhone) {
      setErrorMsg(t('parents.validation_name_phone', 'يرجى كتابة الاسم ورقم الهاتف على الأقل'));
      return;
    }

    try {
      setLoading(true);
      setErrorMsg('');

      const targetAcademyId = academyId || parentToEdit?.academy_id || null;
      if (!targetAcademyId) {
        throw new Error(t('parents.missing_academy', 'معرف الأكاديمية غير متوفر'));
      }

      const isEditMode = Boolean(parentToEdit?.id);

      const { data: rpcData, error: rpcError } = await supabase.rpc(
        'admin_upsert_role_member',
        {
          p_academy_id: targetAcademyId,
          p_role: 'parent',
          p_name: cleanName,
          p_email: cleanEmail || null,
          p_phone: cleanPhone,
          p_user_id: parentToEdit?.profile_id || null
        }
      );

      if (rpcError) throw rpcError;

      const recordId = rpcData?.record_id || parentToEdit?.id;
      const isExistingConflict =
        !isEditMode &&
        (rpcData?.action === 'linked_or_updated' || rpcData?.action === 'already_linked');

      if (isExistingConflict) {
        let existingName = '';
        if (recordId) {
          const { data: existingRow } = await supabase
            .from('parents')
            .select('name')
            .eq('id', recordId)
            .maybeSingle();
          existingName = existingRow?.name || '';
        }

        const rawMsg = existingName
          ? t(
              'parents.duplicate_phone_with_name',
              'رقم الهاتف مسجل بالفعل لولي أمر آخر باسم: {{name}}. يرجى تعديل السجل الموجود بدلاً من إضافة سجل جديد.'
            )
          : t(
              'parents.duplicate_phone',
              'رقم الهاتف مسجل بالفعل لولي أمر آخر في هذه الأكاديمية'
            );

        const normalizedRaw = String(rawMsg || '').trim();
        const isMissingOrLiteralKey =
          !normalizedRaw ||
          normalizedRaw === 'parents.duplicate_phone_with_name' ||
          normalizedRaw === 'duplicate_phone_with_name' ||
          normalizedRaw === 'parents.duplicate_phone' ||
          normalizedRaw === 'duplicate_phone';

        const safeMsg = isMissingOrLiteralKey
          ? existingName
            ? `رقم الهاتف مسجل بالفعل لولي أمر آخر باسم: ${existingName}. يرجى تعديل السجل الموجود بدلاً من إضافة سجل جديد.`
            : 'رقم الهاتف مسجل بالفعل لولي أمر آخر في هذه الأكاديمية'
          : normalizedRaw.replace(/\{\{\s*name\s*\}\}/g, existingName);

        setErrorMsg(safeMsg);
        return;
      }

      let savedData = rpcData;

      if (recordId) {
        const { data: updatedRow, error: updateError } = await supabase
          .from('parents')
          .update({
            name: cleanName,
            phone: cleanPhone,
            email: cleanEmail || null
          })
          .eq('id', recordId)
          .select()
          .single();

        if (updateError) throw updateError;
        if (updatedRow) {
          savedData = updatedRow;
        }
      }

      if (onSaved) onSaved(savedData);
      onClose();
    } catch (err) {
      console.error('خطأ في حفظ بيانات ولي الأمر:', err);
      if (err?.code === '23505') {
        setErrorMsg(
          t('parents.duplicate_phone', 'رقم الهاتف مسجل بالفعل لولي أمر آخر في هذه الأكاديمية')
        );
      } else {
        setErrorMsg(err?.message || t('common.save_error', 'حدث خطأ أثناء حفظ البيانات'));
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      open={Boolean(isOpen)}
      onClose={onClose}
      isRtl={isRtl}
      title={
        parentToEdit
          ? t('parents.edit_title', 'تعديل بيانات ولي الأمر')
          : t('parents.add_title', 'إضافة ولي أمر جديد')
      }
    >
      <form
        onSubmit={handleSubmit}
        dir={isRtl ? 'rtl' : 'ltr'}
        className="flex flex-col gap-3.5 text-start font-cairo"
      >
        {errorMsg && (
          <div className="p-3 rounded-xl bg-semantic-dangerBg border border-semantic-danger/40 text-semantic-danger text-xs font-bold flex items-center gap-2">
            <AlertCircle size={15} className="shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        <div>
          <label className="block text-xs font-bold text-semantic-textPrimary mb-1">
            {t('parents.full_name', 'الاسم الكامل')}{' '}
            <span className="text-semantic-actionPrimary">*</span>
          </label>
          <div className="relative">
            <User
              size={15}
              className="pointer-events-none absolute top-1/2 -translate-y-1/2 inset-inline-start-3 text-semantic-textSecondary"
            />
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={t('parents.name_placeholder', 'اسم ولي الأمر')}
              required
              className="w-full ps-9 pe-3 py-2.5 rounded-xl bg-semantic-surfaceInput border border-semantic-borderCard text-xs text-semantic-textPrimary focus:outline-none focus:border-semantic-actionPrimary"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold text-semantic-textPrimary mb-1">
            {t('parents.phone', 'رقم الهاتف')}{' '}
            <span className="text-semantic-actionPrimary">*</span>
          </label>
          <div className="relative">
            <Phone
              size={15}
              className="pointer-events-none absolute top-1/2 -translate-y-1/2 inset-inline-start-3 text-semantic-textSecondary"
            />
            <input
              type="text"
              dir="ltr"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder={t('common.phone_placeholder', 'xxxxxxxxxx')}
              required
              className="w-full ps-9 pe-3 py-2.5 rounded-xl bg-semantic-surfaceInput border border-semantic-borderCard text-xs text-semantic-textPrimary text-start focus:outline-none focus:border-semantic-actionPrimary"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold text-semantic-textPrimary mb-1">
            {t('parents.email_optional', 'البريد الإلكتروني (اختياري)')}
          </label>
          <div className="relative">
            <Mail
              size={15}
              className="pointer-events-none absolute top-1/2 -translate-y-1/2 inset-inline-start-3 text-semantic-textSecondary"
            />
            <input
              type="email"
              dir="ltr"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={t('parents.email_placeholder', 'example@mail.com')}
              className="w-full ps-9 pe-3 py-2.5 rounded-xl bg-semantic-surfaceInput border border-semantic-borderCard text-xs text-semantic-textPrimary text-start focus:outline-none focus:border-semantic-actionPrimary"
            />
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 pt-3 border-t border-semantic-borderCard mt-1">
          <button
            type="button"
            onClick={onClose}
            className={`${UI.btnSecondary} text-xs py-2 px-4 rounded-xl font-bold cursor-pointer`}
          >
            {t('common.cancel', 'إلغاء')}
          </button>
          <button
            type="submit"
            disabled={loading}
            className={`${UI.btnPrimary} text-xs py-2 px-5 rounded-xl font-extrabold flex items-center gap-1.5 cursor-pointer`}
          >
            <Save size={14} />
            <span>
              {loading ? t('common.saving', 'جاري الحفظ...') : t('common.save', 'حفظ')}
            </span>
          </button>
        </div>
      </form>
    </Modal>
  );
}
