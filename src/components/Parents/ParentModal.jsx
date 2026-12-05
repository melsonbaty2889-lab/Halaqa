/* src/components/Parents/ParentModal.jsx */
import React, { useState, useEffect } from 'react';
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
  isRtl = true
}) {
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
      setErrorMsg('يرجى كتابة الاسم ورقم الهاتف على الأقل');
      return;
    }

    try {
      setLoading(true);
      setErrorMsg('');

      const payload = {
        name: cleanName,
        phone: cleanPhone,
        email: cleanEmail || null
      };

      const targetAcademyId = academyId || parentToEdit?.academy_id || null;
      if (targetAcademyId) {
        payload.academy_id = targetAcademyId;
      }

      let result;
      if (parentToEdit?.id) {
        result = await supabase
          .from('parents')
          .update(payload)
          .eq('id', parentToEdit.id)
          .select()
          .single();
      } else {
        result = await supabase
          .from('parents')
          .insert([payload])
          .select()
          .single();
      }

      if (result.error) throw result.error;

      if (onSaved) onSaved(result.data);
      onClose();
    } catch (err) {
      console.error('خطأ في حفظ بيانات ولي الأمر:', err);
      if (err?.code === '23505') {
        setErrorMsg('رقم الهاتف مسجل بالفعل لولي أمر آخر في هذه الأكاديمية');
      } else {
        setErrorMsg(err?.message || 'حدث خطأ أثناء حفظ البيانات');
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
      title={parentToEdit ? 'تعديل بيانات ولي الأمر' : 'إضافة ولي أمر جديد'}
    >
      <form
        onSubmit={handleSubmit}
        dir={isRtl ? 'rtl' : 'ltr'}
        className="flex flex-col gap-3.5 text-start font-['Cairo',system-ui,sans-serif]"
      >
        {errorMsg && (
          <div className="p-3 rounded-xl bg-semantic-dangerBg border border-semantic-danger/40 text-semantic-danger text-xs font-bold flex items-center gap-2">
            <AlertCircle size={15} className="shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        <div>
          <label className="block text-xs font-bold text-semantic-textPrimary mb-1">
            الاسم الكامل <span className="text-semantic-actionPrimary">*</span>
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
              placeholder="اسم ولي الأمر"
              required
              className="w-full ps-9 pe-3 py-2.5 rounded-xl bg-semantic-surfaceInput border border-semantic-borderCard text-xs text-semantic-textPrimary focus:outline-none focus:border-semantic-actionPrimary"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold text-semantic-textPrimary mb-1">
            رقم الهاتف <span className="text-semantic-actionPrimary">*</span>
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
              placeholder="010xxxxxxxx"
              required
              className="w-full ps-9 pe-3 py-2.5 rounded-xl bg-semantic-surfaceInput border border-semantic-borderCard text-xs text-semantic-textPrimary text-start focus:outline-none focus:border-semantic-actionPrimary"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold text-semantic-textPrimary mb-1">
            البريد الإلكتروني (اختياري)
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
              placeholder="example@mail.com"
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
            إلغاء
          </button>
          <button
            type="submit"
            disabled={loading}
            className={`${UI.btnPrimary} text-xs py-2 px-5 rounded-xl font-extrabold flex items-center gap-1.5 cursor-pointer`}
          >
            <Save size={14} />
            <span>{loading ? 'جاري الحفظ...' : 'حفظ'}</span>
          </button>
        </div>
      </form>
    </Modal>
  );
}
