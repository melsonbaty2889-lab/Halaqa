import React, { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { UI } from '@/theme/styles';
import Input from '@/components/UI/Input';
import Modal from '@/components/UI/Modal';
import { getCurrenciesMap } from '@/constants/currencies';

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

  const currenciesMap = useMemo(() => getCurrenciesMap(t), [t]);
  const activeCurrency = collectStudent?.currency || currencySymbol;

  const formatCompactNumber = (val) => {
    const num = Number(val);
    if (!Number.isFinite(num)) return '0';
    const decimals = currenciesMap[activeCurrency]?.decimals ?? 2;
    return new Intl.NumberFormat('en-US', {
      minimumFractionDigits: 0,
      maximumFractionDigits: decimals
    }).format(num);
  };

  const expectedNum = Number(collectStudent?.expectedAmount) || 0;
  const enteredNum = parseFloat(collectAmount);
  const hasValidAmount = Number.isFinite(enteredNum) && enteredNum > 0;
  const isOverExpected = expectedNum > 0 && hasValidAmount && enteredNum > expectedNum;

  const existingRecord = collectStudent?.record;
  const existingAmountNum = existingRecord ? Number(existingRecord.amount) || 0 : 0;
  const remainingAmount =
    existingRecord && existingRecord.status !== 'completed' && existingAmountNum < expectedNum
      ? Math.max(0, expectedNum - existingAmountNum)
      : 0;

  const handleAddRemaining = () => {
    if (remainingAmount <= 0) return;
    const currentNum = parseFloat(collectAmount);
    const baseNum = Number.isFinite(currentNum) && currentNum > 0 ? currentNum : existingAmountNum;
    const nextTotal = Math.min(expectedNum, baseNum + remainingAmount);
    onAmountChange(String(nextTotal > 0 ? nextTotal : remainingAmount));
  };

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
            disabled={saving}
            value={collectAmount}
            onChange={(e) => onAmountChange(e.target.value)}
            style={{ fontSize: '1.1rem', fontWeight: 800, color: 'var(--color-success)' }}
          />

          {(remainingAmount > 0 || expectedNum > 0) && (
            <div className="flex items-center gap-2 flex-wrap mt-1.5">
              {remainingAmount > 0 && (
                <button
                  type="button"
                  disabled={saving}
                  onClick={handleAddRemaining}
                  className="px-2.5 py-1 rounded-lg border border-semantic-borderInput bg-semantic-surfaceInput hover:border-semantic-actionPrimary disabled:opacity-50 disabled:pointer-events-none text-[11px] font-bold text-semantic-textPrimary transition-all cursor-pointer"
                >
                  {t('payments.collectModal.addRemaining', {
                    defaultValue: 'إضافة المتبقي (+{{amount}} {{currency}})',
                    amount: formatCompactNumber(remainingAmount),
                    currency: activeCurrency
                  })}
                </button>
              )}

              {expectedNum > 0 && (
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => onAmountChange(String(expectedNum))}
                  className="px-2.5 py-1 rounded-lg border border-semantic-borderInput bg-semantic-surfaceInput hover:border-semantic-actionPrimary disabled:opacity-50 disabled:pointer-events-none text-[11px] font-bold text-semantic-textSecondary hover:text-semantic-textPrimary transition-all cursor-pointer"
                >
                  {t('payments.collectModal.fillFull', {
                    defaultValue: 'كامل الاشتراك ({{amount}} {{currency}})',
                    amount: formatCompactNumber(expectedNum),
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
                expected: formatCompactNumber(expectedNum),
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
                  disabled={saving}
                  onClick={() => onMethodChange(m.id)}
                  className={`flex-1 min-w-[90px] py-2 px-2.5 rounded-xl border text-xs font-semibold disabled:opacity-50 disabled:pointer-events-none transition-all cursor-pointer ${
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
          disabled={saving}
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
            disabled={saving}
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
