import React, { useState, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Clock, X } from 'lucide-react';
import { UI } from '@/theme/styles';

export default function ExtendTrialModal({
  extendModalAcademy,
  onClose,
  onExtend,
  getSafeText
}) {
  const { t, i18n } = useTranslation();
  const [customDays, setCustomDays] = useState('');

  const isRTL = useMemo(() => {
    const lang = (i18n?.language || 'ar').toLowerCase();
    if (typeof i18n?.dir === 'function') {
      return i18n.dir(lang) === 'rtl';
    }
    return ['ar', 'ur'].some((code) => lang.startsWith(code));
  }, [i18n]);

  const translate = (key, fallback) => {
    if (typeof t === 'function') {
      return t(key, { defaultValue: fallback });
    }
    return fallback;
  };

  if (!extendModalAcademy) return null;

  const resolveSafeText = (val, defaultVal = '') => {
    if (typeof getSafeText === 'function') {
      return getSafeText(val, defaultVal);
    }
    if (!val) return defaultVal;
    if (typeof val === 'string') return val;
    if (typeof val === 'object') return val.ar || val.en || defaultVal;
    return String(val);
  };

  const handleCustomSubmit = (e) => {
    e.preventDefault();
    const days = parseInt(customDays, 10);
    if (Number.isFinite(days) && days > 0 && typeof onExtend === 'function') {
      onExtend(extendModalAcademy.id, days);
      setCustomDays('');
    }
  };

  const handlePresetExtend = (days) => {
    if (typeof onExtend === 'function') {
      onExtend(extendModalAcademy.id, days);
    }
  };

  return (
    <div
      className="fixed inset-0 bg-semantic-bgPage/80 backdrop-blur-md flex items-center justify-center z-[2000] p-4 transition-all duration-300 font-cairo"
      dir={isRTL ? 'rtl' : 'ltr'}
    >
      <div className="card-surface border border-semantic-borderCard rounded-2xl p-6 max-w-sm w-full text-center shadow-main relative space-y-4">
        {/* زر الإغلاق العلوي */}
        <button
          type="button"
          onClick={onClose}
          aria-label={translate('common.close', 'إغلاق')}
          className="absolute top-4 end-4 text-semantic-textMuted hover:text-semantic-textPrimary transition-colors cursor-pointer"
        >
          <X size={18} />
        </button>

        {/* الأيقونة والترويسة */}
        <div className="p-3 rounded-2xl w-fit mx-auto mb-1 flex items-center justify-center bg-semantic-surfaceSecondary text-semantic-actionPrimary border border-semantic-borderCard">
          <Clock size={24} />
        </div>

        <div>
          <h3 className="m-0 text-base font-bold text-semantic-textPrimary">
            {translate('superAdmin.extendSubscriptionTitle', 'تمديد اشتراك الأكاديمية')}
          </h3>
          <p className="text-semantic-actionPrimary text-xs font-semibold mt-1">
            {resolveSafeText(extendModalAcademy.name)}
          </p>
        </div>

        {/* خيارات الأيام السريعة */}
        <div className="grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={() => handlePresetExtend(7)}
            className="p-2.5 rounded-xl cursor-pointer font-bold text-xs transition-all bg-semantic-surfaceInput border border-semantic-borderInput text-semantic-textPrimary hover:border-semantic-borderHover active:scale-[0.98]"
          >
            {translate('superAdmin.extend7Days', '+7 أيام')}
          </button>

          <button
            type="button"
            onClick={() => handlePresetExtend(14)}
            className="p-2.5 rounded-xl cursor-pointer font-bold text-xs transition-all bg-semantic-surfaceInput border border-semantic-borderInput text-semantic-textPrimary hover:border-semantic-borderHover active:scale-[0.98]"
          >
            {translate('superAdmin.extend14Days', '+14 يوماً')}
          </button>

          <button
            type="button"
            onClick={() => handlePresetExtend(30)}
            className="p-2.5 rounded-xl cursor-pointer font-bold text-xs transition-all bg-semantic-surfaceSecondary border border-semantic-actionPrimary/40 text-semantic-actionPrimary hover:border-semantic-actionPrimary active:scale-[0.98]"
          >
            {translate('superAdmin.extend30Days', '+30 يوماً')}
          </button>
        </div>

        {/* إدخال عدد أيام مخصص */}
        <form onSubmit={handleCustomSubmit} className="pt-3 border-t border-semantic-borderCard space-y-2">
          <label className="block text-xs font-medium text-semantic-textSecondary text-start">
            {translate('superAdmin.customDaysLabel', 'عدد أيام مخصص:')}
          </label>
          <div className="flex gap-2">
            <input
              type="number"
              min="1"
              placeholder={translate('superAdmin.customDaysPlaceholder', 'مثال: 60')}
              value={customDays}
              onChange={(e) => setCustomDays(e.target.value)}
              className={`${UI.input} flex-1 text-xs`}
            />
            <button
              type="submit"
              disabled={!customDays}
              className="px-4 py-2 bg-semantic-actionPrimary hover:bg-semantic-actionPrimaryHover disabled:opacity-40 text-semantic-textPrimary rounded-xl text-xs font-bold transition-all cursor-pointer"
            >
              {translate('common.confirm', 'تأكيد')}
            </button>
          </div>
        </form>

        {/* زر الإلغاء */}
        <button
          type="button"
          onClick={onClose}
          className="w-full bg-transparent border-0 text-semantic-textMuted hover:text-semantic-textPrimary cursor-pointer text-xs transition-colors py-1"
        >
          {translate('common.cancel', 'إلغاء')}
        </button>
      </div>
    </div>
  );
}
