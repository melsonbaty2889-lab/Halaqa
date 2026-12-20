import React from 'react';
import { useTranslation } from 'react-i18next';
import { ExternalLink, MessageCircle, PlusCircle, Check } from 'lucide-react';

const SUPPORTED_LANGUAGES = new Set(['ar', 'en', 'fr', 'tr', 'ur', 'id']);

const resolveNeutralLocale = (lang) => {
  const base = String(lang || 'ar').split('-')[0].toLowerCase();
  return SUPPORTED_LANGUAGES.has(base) ? base : 'ar';
};

const formatCardDate = (value, lang) => {
  if (!value) return '-';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '-';
  const locale = resolveNeutralLocale(lang);
  return new Intl.DateTimeFormat(locale, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    numberingSystem: 'latn'
  }).format(date);
};

export default function AcademyCard({
  academy,
  selectedAcademyIds = [],
  onToggleSelect,
  onOpenDrawer,
  onStatusToggle,
  onExtendClick,
  onWhatsAppClick,
  onOpenPhoneModal,
  onSelectAcademy,
  processingId,
  getSafeText
}) {
  const { t, i18n } = useTranslation();
  const currentLang = i18n?.language || 'ar';

  const isSelected = Array.isArray(selectedAcademyIds) && selectedAcademyIds.includes(academy?.id);

  const resolveSafeText = (val, defaultVal = '') => {
    if (typeof getSafeText === 'function') {
      return getSafeText(val, defaultVal);
    }
    if (!val) return defaultVal;
    if (typeof val === 'string') return val;
    if (typeof val === 'object') return val.ar || val.en || defaultVal;
    return String(val);
  };

  const academyName = resolveSafeText(academy?.name, t('common.unknown', 'غير معروف'));
  const ownerName = resolveSafeText(academy?.ownerProfile?.full_name, t('common.unknown', 'غير معروف'));
  const complexName = resolveSafeText(academy?.complex_name || academy?.metadata?.complex_name, '');

  // 1. استخراج أحدث اشتراك من المصفوفة المرفقة
  const subs = Array.isArray(academy?.saas_subscriptions)
    ? academy.saas_subscriptions
    : (academy?.subscriptions || []);
  const activeSub = subs.length > 0 ? subs[0] : (typeof subs === 'object' ? subs : null);

  // 2. البحث عن تاريخ الانتهاء بجميع مسارات التجميع
  const expiryDate =
    activeSub?.expires_at ||
    academy?.expires_at ||
    activeSub?.trial_ends_at ||
    academy?.trial_ends_at ||
    null;

  // 3. تحديد نوع الفعالية (هل هو اشتراك أم تجربة مجانية)
  const isTrial =
    !activeSub?.expires_at &&
    !academy?.expires_at &&
    Boolean(activeSub?.trial_ends_at || academy?.trial_ends_at);

  // 4. التسمية المناسبة
  const expiryLabel = isTrial
    ? t('superAdmin.trialEndsAt', 'انتهاء التجربة:')
    : t('superAdmin.subscriptionEndsAt', 'انتهاء الاشتراك:');

  const handleEnterAcademy = (e) => {
    e.preventDefault();
    e.stopPropagation();

    if (!academy?.id) return;

    if (typeof onSelectAcademy === 'function') {
      onSelectAcademy(academy);
    }
    window.dispatchEvent(new CustomEvent('select-admin-academy', { detail: academy }));
  };

  return (
    <div
      className={`card-surface p-3 sm:p-4 rounded-xl transition-all relative border font-cairo ${
        isSelected
          ? 'border-semantic-actionPrimary ring-1 ring-semantic-actionPrimary/50'
          : academy?.is_active
            ? 'border-semantic-borderCard'
            : 'border-semantic-danger/40 bg-semantic-dangerBg/10'
      }`}
      dir="rtl"
    >
      {/* رأس البطاقة */}
      <div className="flex items-start justify-between gap-2 mb-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-semantic-surfaceSecondary flex items-center justify-center text-semantic-actionPrimary border border-semantic-borderCard font-bold text-sm shrink-0 select-none">
            {academyName?.[0]?.toUpperCase() || 'A'}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              <h3 className="m-0 text-semantic-textPrimary font-bold text-sm truncate">
                {academyName}
              </h3>

              {/* تنبيه بصري في حال كانت الأكاديمية بدون مالك */}
              {!academy?.owner_id && (
                <span className="bg-semantic-surfaceSecondary text-semantic-actionPrimary border border-semantic-actionPrimary/30 text-[10px] px-2 py-0.5 rounded-full font-medium shrink-0">
                  {t('superAdmin.withoutOwner', 'بدون مالك')}
                </span>
              )}

              {academy?.is_active ? (
                <span className="bg-semantic-successBg text-semantic-success border border-semantic-successBorder text-[10px] px-2 py-0.5 rounded-full font-normal shrink-0">
                  {t('superAdmin.statusActive', 'نشط')}
                </span>
              ) : (
                <span className="bg-semantic-dangerBg text-semantic-danger border border-semantic-danger/30 text-[10px] px-2 py-0.5 rounded-full font-normal shrink-0">
                  {t('superAdmin.statusBlocked', 'محظور')}
                </span>
              )}
            </div>

            <div className="flex items-center justify-between mt-0.5">
              <p className="m-0 text-[11px] text-semantic-textSecondary truncate">
                <span className="text-semantic-textMuted">{t('superAdmin.ownerLabel', 'المالك:')}</span> {ownerName}
              </p>

              {/* زر سريع لتعيين مالك لو الأكاديمية بدون مالك */}
              {!academy?.owner_id && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    if (typeof onOpenPhoneModal === 'function') {
                      onOpenPhoneModal(academy);
                    }
                  }}
                  className="text-[10px] bg-semantic-surfaceSecondary text-semantic-actionPrimary hover:border-semantic-actionPrimary border border-semantic-borderCard px-2 py-0.5 rounded transition-colors cursor-pointer me-2 shrink-0"
                >
                  {t('superAdmin.assignOwner', 'تعيين مالك')}
                </button>
              )}
            </div>

            {complexName && (
              <p className="m-0 text-[11px] text-semantic-textMuted mt-0.5 truncate">
                <span>{t('superAdmin.complexLabel', 'المجمع:')}</span> {complexName}
              </p>
            )}
          </div>
        </div>

        {/* Checkbox */}
        <button
          type="button"
          onClick={() => academy?.id && typeof onToggleSelect === 'function' && onToggleSelect(academy.id)}
          className={`w-5 h-5 rounded border flex items-center justify-center transition-colors cursor-pointer shrink-0 mt-0.5 ${
            isSelected
              ? 'bg-semantic-actionPrimary border-semantic-actionPrimary text-semantic-textPrimary'
              : 'border-semantic-borderInput bg-semantic-surfaceInput hover:border-semantic-borderHover'
          }`}
          aria-label={t('common.select', 'تحديد')}
        >
          {isSelected && <Check size={12} strokeWidth={3} />}
        </button>
      </div>

      {/* تفاصيل التواريخ */}
      <div className="bg-semantic-surfaceInput/60 rounded-lg p-2.5 mb-3 text-[11px] sm:text-xs border border-semantic-borderInput space-y-1">
        <div className="flex justify-between items-center text-semantic-textSecondary">
          <span>{t('superAdmin.registrationDate', 'تاريخ التسجيل:')}</span>
          <span className="text-semantic-textPrimary font-medium">
            {formatCardDate(academy?.created_at, currentLang)}
          </span>
        </div>

        <div className="flex justify-between items-center text-semantic-textSecondary">
          <span>{expiryLabel}</span>
          <span
            className={`font-semibold ${
              expiryDate && new Date(expiryDate) < new Date()
                ? 'text-semantic-danger'
                : 'text-semantic-success'
            }`}
          >
            {formatCardDate(expiryDate, currentLang)}
          </span>
        </div>
      </div>

      {/* شريط الأزرار والإجراءات */}
      <div className="space-y-2 pt-2 border-t border-semantic-borderCard">
        <button
          type="button"
          onClick={handleEnterAcademy}
          className="w-full bg-semantic-success hover:bg-brandEmerald-dark text-semantic-textPrimary py-2 px-3 rounded-lg cursor-pointer text-xs font-bold flex items-center justify-center gap-1.5 transition-colors shadow-sm"
        >
          <ExternalLink size={14} />
          <span>{t('superAdmin.enterAcademy', 'دخول للأكاديمية')}</span>
        </button>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => typeof onOpenDrawer === 'function' && onOpenDrawer(academy)}
            className="flex-1 bg-semantic-surfaceInput hover:bg-semantic-surfaceSecondary text-semantic-textPrimary py-1.5 px-1 text-[11px] font-medium border border-semantic-borderInput rounded-lg transition-colors text-center truncate"
          >
            {t('common.details', 'التفاصيل')}
          </button>

          <button
            type="button"
            onClick={() => typeof onExtendClick === 'function' && onExtendClick(academy)}
            className="flex-1 bg-semantic-surfaceSecondary hover:border-semantic-actionPrimary text-semantic-actionPrimary border border-semantic-actionPrimary/30 py-1.5 px-1 text-[11px] font-semibold flex items-center justify-center gap-1 rounded-lg transition-colors truncate"
          >
            <PlusCircle size={12} className="shrink-0" />
            <span className="truncate">{t('superAdmin.extend', 'تمديد')}</span>
          </button>

          {academy?.ownerProfile?.phone ? (
            <button
              type="button"
              onClick={() => typeof onWhatsAppClick === 'function' && onWhatsAppClick(academy.ownerProfile.phone, academyName)}
              className="bg-semantic-successBg hover:opacity-90 text-semantic-success border border-semantic-successBorder p-1.5 rounded-lg cursor-pointer transition-colors flex items-center justify-center shrink-0"
              title={t('superAdmin.whatsappContact', 'تواصل واتساب')}
            >
              <MessageCircle size={15} />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => typeof onOpenPhoneModal === 'function' && onOpenPhoneModal(academy)}
              className="bg-semantic-surfaceInput text-semantic-textMuted border border-semantic-borderInput p-1.5 rounded-lg cursor-pointer hover:text-semantic-textPrimary transition-colors flex items-center justify-center shrink-0"
              title={t('superAdmin.addPhoneNumberTitle', 'إضافة رقم هاتف')}
            >
              <MessageCircle size={15} />
            </button>
          )}

          <button
            type="button"
            onClick={() => academy?.id && typeof onStatusToggle === 'function' && onStatusToggle(academy.id, academy.is_active)}
            disabled={processingId === academy.id}
            className={`flex-1 py-1.5 px-1 text-[11px] font-bold border rounded-lg cursor-pointer transition-colors text-center truncate ${
              academy?.is_active
                ? 'bg-semantic-dangerBg text-semantic-danger border-semantic-danger/30 hover:opacity-90'
                : 'bg-semantic-successBg text-semantic-success border-semantic-successBorder hover:opacity-90'
            }`}
          >
            {processingId === academy.id
              ? '...'
              : (academy?.is_active ? t('superAdmin.block', 'حظر') : t('superAdmin.activate', 'تفعيل'))}
          </button>
        </div>
      </div>
    </div>
  );
}
