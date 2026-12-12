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

  const expectedNum = Number(collectStudent?.expectedAmount) || 0;
  const enteredNum = parseFloat(collectAmount);
  const hasValidAmount = Number.isFinite(enteredNum) && enteredNum > 0;
  const isOverExpected = expectedNum > 0 && hasValidAmount && enteredNum > expectedNum;
  const activeCurrency = collectStudent?.currency || currencySymbol;

  const existingRecord = collectStudent?.record;
  const existingAmountNum = existingRecord ? Number(existingRecord.amount) || 0 : 0;
  const remainingAmount =
    existingRecord && existingRecord.status !== 'completed' && existingAmountNum < expectedNum
      ? Math.max(0, expectedNum - existingAmountNum)
      : 0;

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

        <div>
          <Input
            label={t('payments.collectModal.amountLabel', {
              defaultValue: 'المبلغ المدفوع ({{currency}})',
              currency: activeCurrency
            })}
            type="number"
            inputMode="decimal"
            step="any"
            value={collectAmount}
            onChange={(e) => onAmountChange(e.target.value)}
            style={{ fontSize: '1.1rem', fontWeight: 800, color: 'var(--color-success)' }}
          />

          {(remainingAmount > 0 || expectedNum > 0) && (
            <div className="flex items-center gap-2 flex-wrap mt-1.5">
              {remainingAmount > 0 && (
                <button
                  type="button"
                  onClick={() => onAmountChange(String(remainingAmount))}
                  className="px-2.5 py-1 rounded-lg border border-semantic-borderInput bg-semantic-surfaceInput hover:border-semantic-actionPrimary text-[11px] font-bold text-semantic-textPrimary transition-all cursor-pointer"
                >
                  {t('payments.collectModal.fillRemaining', {
                    defaultValue: 'سداد المتبقي ({{amount}} {{currency}})',
                    amount: remainingAmount,
                    currency: activeCurrency
                  })}
                </button>
              )}

              {expectedNum > 0 && (
                <button
                  type="button"
                  onClick={() => onAmountChange(String(expectedNum))}
                  className="px-2.5 py-1 rounded-lg border border-semantic-borderInput bg-semantic-surfaceInput hover:border-semantic-actionPrimary text-[11px] font-bold text-semantic-textSecondary hover:text-semantic-textPrimary transition-all cursor-pointer"
                >
                  {t('payments.collectModal.fillFull', {
                    defaultValue: 'كامل الاشتراك ({{amount}} {{currency}})',
                    amount: expectedNum,
                    currency: activeCurrency
                  })}
                </button>
              )}
            </div>
          )}

          {isOverExpected && (
            <p className="text-[11px] font-semibold text-semantic-warning mt-1.5 mb-0">
              {t('payments.collectModal.overExpectedWarning', {
                defaultValue:
                  'تنبيه: المبلغ المدخل أكبر من قيمة الاشتراك المعتادة ({{expected}} {{currency}}). سيتم حفظه كما هو.',
                expected: expectedNum,
                currency: activeCurrency
              })}
            </p>
          )}
        </div>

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
