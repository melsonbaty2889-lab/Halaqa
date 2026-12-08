import React from 'react';
import { useTranslation } from 'react-i18next';
import { MessageCircle, X } from 'lucide-react';
import { UI } from '@/theme/styles';

export default function AddPhoneModal({
  phoneModalData,
  onClose,
  onSave,
  inputPhone,
  setInputPhone,
  processingId,
  getSafeText
}) {
  const { t } = useTranslation();

  if (!phoneModalData) return null;

  const resolveSafeText = (val, defaultVal = '') => {
    if (typeof getSafeText === 'function') {
      return getSafeText(val, defaultVal);
    }
    if (!val) return defaultVal;
    if (typeof val === 'string') return val;
    if (typeof val === 'object') return val.ar || val.en || defaultVal;
    return String(val);
  };

  const academyName = resolveSafeText(
    phoneModalData.academyName,
    t('common.academy', 'الأكاديمية')
  );

  return (
    <div
      className="fixed inset-0 bg-semantic-bgPage/80 backdrop-blur-md flex items-center justify-center z-[4000] p-4 transition-all duration-300 font-cairo"
      dir="rtl"
    >
      <div className="card-surface border border-semantic-borderCard rounded-2xl p-6 max-w-sm w-full shadow-main transition-all space-y-4">

        {/* الترويسة */}
        <div className="flex justify-between items-center pb-3 border-b border-semantic-borderCard">
          <h3 className="m-0 text-base font-bold flex items-center gap-2 text-semantic-textPrimary">
            <MessageCircle size={20} className="text-semantic-success" />
            <span>{t('superAdmin.enterOwnerPhoneTitle', 'إدخال رقم هاتف المالك')}</span>
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('common.close', 'إغلاق')}
            className="text-semantic-textMuted hover:text-semantic-textPrimary transition-colors cursor-pointer p-1 rounded-lg"
          >
            <X size={18} />
          </button>
        </div>

        {/* النص التوضيحي */}
        <p className="text-semantic-textSecondary text-xs leading-relaxed">
          {t('superAdmin.enterOwnerPhoneDesc', 'أدخل رقم هاتف مالك أكاديمية ({{name}}) لتفعيل التواصل عبر الواتساب:', { name: academyName })}
        </p>

        {/* حقل الإدخال */}
        <div>
          <label className="block text-xs font-medium text-semantic-textSecondary mb-1.5">
            {t('superAdmin.phoneNumberLabel', 'رقم الهاتف:')}
          </label>
          <input
            type="tel"
            placeholder="201000000000"
            value={inputPhone}
            onChange={(e) => setInputPhone(e.target.value)}
            dir="ltr"
            className={`${UI.input} font-mono text-left`}
          />
        </div>

        {/* أزرار الإجراءات */}
        <div className="flex gap-2 pt-2">
          <button
            type="button"
            onClick={onSave}
            disabled={processingId === 'save-phone'}
            className="flex-1 py-2.5 px-4 bg-semantic-success hover:bg-brandEmerald-dark text-semantic-textPrimary rounded-xl font-bold cursor-pointer text-xs transition-all active:scale-[0.98] shadow-md disabled:opacity-50"
          >
            {processingId === 'save-phone'
              ? '...'
              : t('superAdmin.saveAndActivateWhatsapp', 'حفظ وتفعيل الواتساب')
            }
          </button>

          <button
            type="button"
            onClick={onClose}
            className="bg-transparent border border-semantic-borderInput hover:bg-semantic-surfaceSecondary text-semantic-textSecondary hover:text-semantic-textPrimary px-4 py-2.5 rounded-xl cursor-pointer text-xs transition-colors"
          >
            {t('common.cancel', 'إلغاء')}
          </button>
        </div>

      </div>
    </div>
  );
}
