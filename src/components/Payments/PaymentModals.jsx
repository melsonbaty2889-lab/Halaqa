import React from 'react';
import { useTranslation } from 'react-i18next';
import { UI } from '@/theme/styles';
import Modal from '@/components/UI/Modal';
import Input from '@/components/UI/Input';
import {
  CreditCard,
  MessageSquare,
  Sparkles,
  Building2,
  Target,
  Banknote,
  RotateCcw,
  Save,
  Send
} from 'lucide-react';

const RTL_LANGUAGES = new Set(['ar', 'ur']);

const useLocaleDirection = (dir) => {
  const { t, i18n } = useTranslation();
  const currentLang = (i18n.language || 'ar').split('-')[0].toLowerCase();
  const isRtl = dir ? dir === 'rtl' : RTL_LANGUAGES.has(currentLang);
  return { t, activeDir: isRtl ? 'rtl' : 'ltr' };
};

export function CollectModal({
  isOpen,
  onClose,
  student,
  amount,
  setAmount,
  method,
  setMethod,
  notes,
  setNotes,
  onConfirm,
  currencySymbol = 'USD',
  dir
}) {
  const { t, activeDir } = useLocaleDirection(dir);

  if (!isOpen || !student) return null;

  const paymentMethods = [
    { id: 'cash', label: t('payments.methods.cash', 'نقدي') },
    { id: 'bank', label: t('payments.methods.bank', 'تحويل بنكي') },
    { id: 'wallet', label: t('payments.methods.wallet', 'محفظة إلكترونية') }
  ];

  return (
    <Modal
      open={isOpen}
      onClose={onClose}
      title={
        <span className="inline-flex items-center gap-2">
          <CreditCard size={18} className="text-semantic-actionPrimary shrink-0" />
          <span>{t('payments.collectModal.modalTitle', 'تسجيل وتحصيل الاشتراك')}</span>
        </span>
      }
      style={{ maxWidth: 440 }}
    >
      <div dir={activeDir} className="space-y-4">
        <p className="text-xs text-semantic-textSecondary m-0">
          {t('payments.collectModal.studentPrefix', 'الطالب:')}{' '}
          <span className="text-semantic-textPrimary font-bold">{student.name}</span>
        </p>

        <Input
          label={t('payments.collectModal.receivedAmount', {
            defaultValue: 'المبلغ المستلم ({{currency}})',
            currency: currencySymbol
          })}
          type="number"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          style={{ fontSize: '1.1rem', fontWeight: 700, textAlign: 'center' }}
        />

        <div>
          <label className="block text-xs font-semibold text-semantic-actionPrimary mb-1.5">
            {t('payments.collectModal.paymentMethod', 'طريقة الدفع')}
          </label>
          <div className="flex gap-2">
            {paymentMethods.map((m) => {
              const isSelected = method === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setMethod(m.id)}
                  className={`flex-1 py-2 px-2 rounded-xl border text-xs font-semibold transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-semantic-actionPrimary text-semantic-textPrimary border-semantic-actionPrimary'
                      : 'bg-semantic-surfaceInput text-semantic-textSecondary border-semantic-borderInput hover:border-semantic-borderHover'
                  }`}
                >
                  {m.label}
                </button>
              );
            })}
          </div>
        </div>

        <Input
          label={t('payments.collectModal.notesLabel', 'ملاحظات')}
          type="text"
          placeholder={t('payments.collectModal.notesPlaceholder', 'أدخل أي ملاحظات إن وجدت...')}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
        />

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setAmount(String(student.expectedAmount ?? 0))}
            className="flex-1 py-2 px-3 rounded-xl border border-semantic-successBorder bg-semantic-successBg text-semantic-success text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Banknote size={14} />
            <span>{t('payments.collectModal.fullAmount', 'كامل المبلغ')}</span>
          </button>

          <button
            type="button"
            onClick={() => setAmount('0')}
            className="flex-1 py-2 px-3 rounded-xl border border-semantic-danger/30 bg-semantic-dangerBg text-semantic-danger text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <RotateCcw size={14} />
            <span>{t('payments.collectModal.resetAmount', 'تصفير السداد')}</span>
          </button>
        </div>

        <div className="flex items-center justify-end gap-2 pt-2 border-t border-semantic-borderCard">
          <button
            type="button"
            onClick={onClose}
            className={`${UI.btnSecondary} w-auto px-4`}
          >
            {t('common.cancel', 'إلغاء')}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`${UI.btnEmerald} w-auto px-5`}
          >
            <Save size={14} />
            <span>{t('payments.collectModal.saveCollection', 'حفظ التحصيل')}</span>
          </button>
        </div>
      </div>
    </Modal>
  );
}

export function WhatsAppModal({
  isOpen,
  onClose,
  message,
  setMessage,
  tone,
  onToneChange,
  onSend,
  dir
}) {
  const { t, activeDir } = useLocaleDirection(dir);

  if (!isOpen) return null;

  const tones = [
    { id: 'encouraging', label: t('payments.whatsapp.tones.friendly', 'ودية'), icon: Sparkles },
    { id: 'official', label: t('payments.whatsapp.tones.official', 'رسمية'), icon: Building2 },
    { id: 'direct', label: t('payments.whatsapp.tones.direct', 'مباشرة'), icon: Target }
  ];

  return (
    <Modal
      open={isOpen}
      onClose={onClose}
      title={
        <span className="inline-flex items-center gap-2">
          <MessageSquare size={18} className="text-semantic-success shrink-0" />
          <span>{t('payments.whatsapp.reminderTitle', 'مراجعة رسالة التذكير')}</span>
        </span>
      }
      style={{ maxWidth: 500 }}
    >
      <div dir={activeDir} className="space-y-4">
        <div className="flex gap-2 flex-wrap">
          {tones.map((toneItem) => {
            const IconComponent = toneItem.icon;
            const isSelected = tone === toneItem.id;
            return (
              <button
                key={toneItem.id}
                type="button"
                onClick={() => onToneChange(toneItem.id)}
                className={`py-2 px-3 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 transition-all cursor-pointer ${
                  isSelected
                    ? 'bg-semantic-successBg text-semantic-success border-semantic-successBorder'
                    : 'bg-semantic-surfaceInput text-semantic-textSecondary border-semantic-borderInput hover:border-semantic-borderHover'
                }`}
              >
                <IconComponent size={13} />
                <span>{toneItem.label}</span>
              </button>
            );
          })}
        </div>

        <Input
          as="textarea"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          rows={6}
          style={{ lineHeight: 1.6, marginBottom: 0 }}
        />

        <div className="flex items-center justify-end gap-2 pt-2 border-t border-semantic-borderCard">
          <button
            type="button"
            onClick={onClose}
            className={`${UI.btnSecondary} w-auto px-4`}
          >
            {t('common.cancel', 'إلغاء')}
          </button>
          <button
            type="button"
            onClick={onSend}
            className={`${UI.btnEmerald} w-auto px-5`}
          >
            <Send size={14} />
            <span>{t('payments.whatsapp.openAndSend', 'فتح واتساب والإرسال')}</span>
          </button>
        </div>
      </div>
    </Modal>
  );
  }
