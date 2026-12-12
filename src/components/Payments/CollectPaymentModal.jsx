import React from 'react';
import { useTranslation } from 'react-i18next';
import { UI } from '@/theme/styles';
import Input from '@/components/UI/Input';
import Modal from '@/components/UI/Modal';

export default function CollectPaymentModal({
  open,
  onClose,
  activeDir = 'rtl',
  currencySymbol = 'USD',
  collectStudent,
  collectAmount,
  onAmountChange,
  collectMethodsList = [],
  paymentMethod,
  onMethodChange,
  paymentNotes,
  onNotesChange,
  saveError = '',
  saving = false,
  onConfirm
}) {
  const { t } = useTranslation();

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={t('payments.collectModal.title', 'تسجيل دفعة اشتراك')}
    >
      <div dir={activeDir} className="space-y-3">
        <Input
          label={t('payments.collectModal.studentLabel', 'الطالب')}
          type="text"
          disabled
          value={collectStudent?.name || ''}
        />

        <Input
          label={t('payments.collectModal.amountLabel', {
            defaultValue: 'المبلغ المدفوع ({{currency}})',
            currency: collectStudent?.currency || currencySymbol
          })}
          type="number"
          value={collectAmount}
          onChange={(e) => onAmountChange(e.target.value)}
          style={{ fontSize: '1.1rem', fontWeight: 800, color: 'var(--color-success)' }}
        />

        <div>
          <label className="block text-xs font-semibold text-semantic-actionPrimary mb-1.5">
            {t('payments.collectModal.paymentMethod', 'طريقة الدفع')}
          </label>
          <div className="flex gap-2 flex-wrap">
            {collectMethodsList.map((m) => {
              const isSelected = paymentMethod === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => onMethodChange(m.id)}
                  className={`flex-1 min-w-[90px] py-2 px-2.5 rounded-xl border text-xs font-semibold transition-all cursor-pointer ${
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
          as="textarea"
          value={paymentNotes}
          onChange={(e) => onNotesChange(e.target.value)}
          rows={2}
        />

        {saveError && <p className={UI.errorText}>{saveError}</p>}

        <div className="flex items-center gap-2.5 pt-1">
          <button
            type="button"
            disabled={saving}
            onClick={onConfirm}
            className={`${UI.btnEmerald} flex-1`}
          >
            {saving
              ? t('payments.collectModal.saving', 'جاري الحفظ...')
              : t('payments.collectModal.save', 'حفظ الدفعة')}
          </button>
          <button
            type="button"
            onClick={onClose}
            className={`${UI.btnSecondary} w-auto px-5`}
          >
            {t('common.cancel', 'إلغاء')}
          </button>
        </div>
      </div>
    </Modal>
  );
                                                }
