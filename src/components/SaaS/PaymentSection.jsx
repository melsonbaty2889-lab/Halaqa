import React, { useState, useRef, useCallback, useMemo, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Upload, ShieldCheck, X, Wallet, Tag } from 'lucide-react';
import { UI } from '@/theme/styles';
import PaymentMethods from './components/PaymentMethods';

export default function PaymentSection({
  region = 'EGP',
  txId = '',
  setTxId,
  isSubmitted = false,
  loading = false,
  onSubmit,
  isRTL = false,
  finalPrice = 0,
  currency = '',
  appliedDiscount = 0
}) {
  const { t } = useTranslation();
  const [selectedGateway, setSelectedGateway] = useState(null);
  const [receiptFile, setReceiptFile] = useState(null);
  const fileInputRef = useRef(null);

  const normalizedRegion = useMemo(() => {
    if (region === 'egypt' || region === 'EGP') return 'EGP';
    if (region === 'gcc' || region === 'SAR') return 'SAR';
    return 'USD';
  }, [region]);

  const isManualPayment = useMemo(() => {
    return Boolean(selectedGateway?.isManual || selectedGateway?.accountNumber);
  }, [selectedGateway]);

  const handleSelectGateway = useCallback((gateway) => {
    setSelectedGateway(gateway || null);
  }, []);

  useEffect(() => {
    if (!isManualPayment && receiptFile) {
      setReceiptFile(null);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  }, [isManualPayment, receiptFile]);

  const handleRemoveFile = useCallback((e) => {
    e.stopPropagation();
    setReceiptFile(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  }, []);

  const handleFileChange = useCallback((e) => {
    const file = e?.target?.files?.[0] || null;
    setReceiptFile(file);
  }, []);

  const handleFormSubmit = useCallback((e) => {
    e?.preventDefault();
    if (typeof onSubmit === 'function') {
      onSubmit(
        selectedGateway?.id || null,
        isManualPayment,
        receiptFile
      );
    }
  }, [onSubmit, selectedGateway, isManualPayment, receiptFile]);

  const safeFinalPrice = Number.isFinite(Number(finalPrice)) ? Number(finalPrice) : 0;

  return (
    <div
      className={`${UI.card} max-w-xl mx-auto shadow-2xl space-y-5 p-4 sm:p-6`}
      dir={isRTL ? 'rtl' : 'ltr'}
    >
      <PaymentMethods
        region={normalizedRegion}
        onSelectPayment={handleSelectGateway}
      />

      {isManualPayment && (
        <div className="bg-semantic-bgMain border border-semantic-borderCard rounded-xl p-4 space-y-4 transition-all duration-200">
          <div className="bg-semantic-bgCard border border-semantic-actionPrimary/30 p-3 rounded-lg flex items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2">
              <Wallet size={16} className="text-semantic-actionPrimary shrink-0" />
              <span className="font-bold text-semantic-textPrimary">
                {t('subscription.requiredAmount', 'المبلغ المطلوب تحويله:')}
              </span>
            </div>
            <div className="text-end">
              <span className="font-mono text-sm sm:text-base font-extrabold text-semantic-actionPrimary">
                {safeFinalPrice.toLocaleString()} {currency}
              </span>
              {appliedDiscount > 0 && (
                <span className="text-[10px] text-semantic-success flex items-center gap-1 justify-end mt-0.5">
                  <Tag size={10} />
                  {t('subscription.discountNotice', 'متضمن الخصم')} ({appliedDiscount}%)
                </span>
              )}
            </div>
          </div>

          <div className="space-y-1">
            <label className={`${UI.subtitle} block font-bold text-xs`}>
              {t('subscription.txIdLabel', 'رقم عملية التحويل / المرجع (اختياري)')}
            </label>
            <input
              type="text"
              value={txId}
              onChange={(e) => setTxId?.(e.target.value)}
              placeholder={t('subscription.txIdPlaceholder', 'أدخل رقم المعاملة أو اسم المحوِّل')}
              className={UI.input}
            />
          </div>

          <div className="space-y-1">
            <label className={`${UI.subtitle} block font-bold text-xs`}>
              {t('subscription.attachReceipt', 'إرفاق صورة إشعار التحويل:')}
            </label>

            <div className="relative flex items-center">
              <label className="w-full flex items-center justify-center p-3 bg-semantic-bgCard border border-dashed border-semantic-borderInput rounded-lg cursor-pointer text-xs gap-2 min-h-[44px] transition-all hover:border-semantic-actionPrimary">
                <Upload size={16} className="text-semantic-success shrink-0" />
                <span
                  className={`truncate max-w-[220px] sm:max-w-[280px] ${
                    receiptFile ? 'text-semantic-success font-bold' : 'text-semantic-textMuted font-normal'
                  }`}
                >
                  {receiptFile ? receiptFile.name : t('subscription.selectReceiptFile', 'اختر ملف الإشعار أو التقط صورة')}
                </span>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*,.pdf"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>

              {receiptFile && (
                <button
                  type="button"
                  onClick={handleRemoveFile}
                  aria-label={t('common.remove', 'إزالة الملف')}
                  className="absolute inline-end-2 p-1.5 rounded-full bg-red-500/20 text-red-400 hover:bg-red-500/30 hover:text-red-300 transition-colors cursor-pointer"
                >
                  <X size={14} />
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      <div className="border border-semantic-successBorder/30 bg-semantic-successBg/10 text-semantic-success p-2.5 rounded-xl text-center text-xs font-bold">
        {t('subscription.secureNotice', 'دفع آمن وفوري - يتم تفعيل الترخيص تلقائياً.')}
      </div>

      {isSubmitted ? (
        <div className="border border-semantic-successBorder/40 bg-semantic-successBg/20 text-semantic-success p-3.5 rounded-xl text-center text-xs sm:text-sm font-extrabold flex items-center justify-center gap-2">
          <ShieldCheck size={18} className="shrink-0" />
          <span>{t('subscription.orderReceived', 'تم استلام الطلب وستتم المراجعة والتفعيل فوراً')}</span>
        </div>
      ) : (
        <button
          type="button"
          onClick={handleFormSubmit}
          disabled={loading}
          aria-label={t('subscription.proceedToPayment', 'تأكيد وإتمام الطلب')}
          className={`${UI.btnEmerald} w-full py-3.5 px-6 rounded-xl text-xs sm:text-sm font-black transition-all flex items-center justify-center gap-2 shadow-lg shadow-emerald-950/20 ${
            loading ? 'opacity-60 cursor-not-allowed' : 'hover:brightness-110 cursor-pointer'
          }`}
        >
          {loading
            ? t('common.processing', 'جاري المعالجة...')
            : t('subscription.proceedToPayment', 'تأكيد وإتمام الطلب')}
        </button>
      )}
    </div>
  );
}
