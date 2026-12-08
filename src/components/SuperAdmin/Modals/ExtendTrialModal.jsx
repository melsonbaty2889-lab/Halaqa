import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Clock, X, Check } from 'lucide-react';
import { UI } from '@/theme/styles';

export default function ExtendTrialModal({
  extendModalAcademy,
  onClose,
  onExtend,
  getSafeText,
  processingId
}) {
  const { t } = useTranslation();
  const [customDays, setCustomDays] = useState('');
  const [selectedDays, setSelectedDays] = useState(null);

  useEffect(() => {
    setSelectedDays(null);
    setCustomDays('');
  }, [extendModalAcademy?.id]);

  if (!extendModalAcademy) return null;

  const isExtending =
    Boolean(processingId) &&
    (processingId === extendModalAcademy.id ||
      processingId === `extend-${extendModalAcademy.id}` ||
      processingId === 'extend');

  const resolveSafeText = (val, defaultVal = '') => {
    if (typeof getSafeText === 'function') {
      return getSafeText(val, defaultVal);
    }
    if (!val) return defaultVal;
    if (typeof val === 'string') return val;
    if (typeof val === 'object') return val.ar || val.en || defaultVal;
    return String(val);
  };

  const presetOptions = [
    { days: 7, label: t('superAdmin.extend7Days', '+7 أيام') },
    { days: 14, label: t('superAdmin.extend14Days', '+14 يوماً') },
    { days: 30, label: t('superAdmin.extend30Days', '+30 يوماً') }
  ];

  const handleSelectPreset = (days) => {
    setCustomDays('');
    setSelectedDays((prev) => (prev === days ? null : days));
  };

  const handleCustomChange = (e) => {
    const val = e.target.value;
    setCustomDays(val);
    const parsed = parseInt(val, 10);
    setSelectedDays(Number.isFinite(parsed) && parsed > 0 ? parsed : null);
  };

  const handleConfirmExtend = (e) => {
    e.preventDefault();
    if (!Number.isFinite(selectedDays) || selectedDays <= 0 || typeof onExtend !== 'function') {
      return;
    }
    onExtend(extendModalAcademy.id, selectedDays);
  };

  return (
    <div
      className="fixed inset-0 bg-semantic-bgPage/80 backdrop-blur-md flex items-center justify-center z-[2000] p-4 transition-all duration-300 font-cairo"
      dir="rtl"
    >
      <div className="card-surface border border-semantic-borderCard rounded-2xl p-6 max-w-sm w-full text-center shadow-main relative space-y-4">
        {/* زر الإغلاق العلوي */}
        <button
          type="button"
          onClick={onClose}
          disabled={isExtending}
          aria-label={t('common.close', 'إغلاق')}
          className="absolute top-4 end-4 text-semantic-textMuted hover:text-semantic-textPrimary disabled:opacity-40 transition-colors cursor-pointer"
        >
          <X size={18} />
        </button>

        {/* الأيقونة والترويسة */}
        <div className="p-3 rounded-2xl w-fit mx-auto mb-1 flex items-center justify-center bg-semantic-surfaceSecondary text-semantic-actionPrimary border border-semantic-borderCard">
          <Clock size={24} />
        </div>

        <div>
          <h3 className="m-0 text-base font-bold text-semantic-textPrimary">
            {t('superAdmin.extendSubscriptionTitle', 'تمديد اشتراك الأكاديمية')}
          </h3>
          <p className="text-semantic-actionPrimary text-xs font-semibold mt-1">
            {resolveSafeText(extendModalAcademy.name)}
          </p>
        </div>

        {/* خيارات الأيام السريعة (تحديد فقط دون تطبيق فوري) */}
        <div className="grid grid-cols-3 gap-2">
          {presetOptions.map(({ days, label }) => {
            const isSelected = selectedDays === days && customDays === '';
            return (
              <button
                key={days}
                type="button"
                disabled={isExtending}
                onClick={() => handleSelectPreset(days)}
                aria-pressed={isSelected}
                className={`p-2.5 rounded-xl cursor-pointer font-bold text-xs transition-all active:scale-[0.98] disabled:opacity-50 flex items-center justify-center gap-1 ${
                  isSelected
                    ? 'bg-semantic-actionPrimary text-semantic-textPrimary border border-semantic-actionPrimary ring-2 ring-semantic-actionPrimary/40 shadow-main'
                    : 'bg-semantic-surfaceInput border border-semantic-borderInput text-semantic-textPrimary hover:border-semantic-borderHover'
                }`}
              >
                {isSelected && <Check size={13} className="shrink-0" />}
                <span>{label}</span>
              </button>
            );
          })}
        </div>

        {/* إدخال عدد أيام مخصص وتأكيد المدة المختارة */}
        <form onSubmit={handleConfirmExtend} className="pt-3 border-t border-semantic-borderCard space-y-2">
          <label className="block text-xs font-medium text-semantic-textSecondary text-start">
            {t('superAdmin.customDaysLabel', 'عدد أيام مخصص:')}
          </label>
          <div className="flex gap-2">
            <input
              type="number"
              min="1"
              disabled={isExtending}
              placeholder={t('superAdmin.customDaysPlaceholder', 'مثال: 60')}
              value={customDays}
              onChange={handleCustomChange}
              className={`${UI.input} flex-1 text-xs`}
            />
            <button
              type="submit"
              disabled={!selectedDays || isExtending}
              className="px-4 py-2 bg-semantic-actionPrimary hover:bg-semantic-actionPrimaryHover disabled:opacity-40 text-semantic-textPrimary rounded-xl text-xs font-bold transition-all cursor-pointer shrink-0"
            >
              {isExtending ? '...' : t('common.confirm', 'تأكيد')}
            </button>
          </div>

          {selectedDays && !isExtending && (
            <p className="m-0 text-[11px] font-semibold text-semantic-textSecondary text-start">
              {t('superAdmin.selectedDurationLabel', 'المدة المحددة: {{days}} يوم — اضغط تأكيد للتطبيق', {
                days: selectedDays
              })}
            </p>
          )}
        </form>

        {/* زر الإلغاء */}
        <button
          type="button"
          onClick={onClose}
          disabled={isExtending}
          className="w-full bg-transparent border-0 text-semantic-textMuted hover:text-semantic-textPrimary disabled:opacity-40 cursor-pointer text-xs transition-colors py-1"
        >
          {t('common.cancel', 'إلغاء')}
        </button>
      </div>
    </div>
  );
}
