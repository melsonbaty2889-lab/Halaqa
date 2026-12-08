import React from 'react';
import { useTranslation } from 'react-i18next';
import {
  Building2,
  X,
  MessageCircle,
  Users,
  BookOpen,
  History,
  Globe,
  Calendar,
  PhoneCall
} from 'lucide-react';

export default function AcademyDrawerDetails({
  selectedAcademyDetails,
  onClose,
  deepStats,
  academyStatsLoading,
  handleWhatsAppClick,
  setPhoneModalData,
  setInputPhone,
  getSafeText
}) {
  const { t } = useTranslation();

  if (!selectedAcademyDetails) return null;

  const resolveSafeText = (val, defaultVal = '') => {
    if (typeof getSafeText === 'function') {
      return getSafeText(val, defaultVal);
    }
    if (!val) return defaultVal;
    if (typeof val === 'string') return val;
    if (typeof val === 'object') return val.ar || val.en || defaultVal;
    return String(val);
  };

  const academyName = resolveSafeText(selectedAcademyDetails.name, t('common.academy', 'أكاديمية'));
  const ownerName = resolveSafeText(selectedAcademyDetails.ownerProfile?.full_name, t('superAdmin.unknownOwner', 'غير معروف'));
  const ownerEmail = resolveSafeText(selectedAcademyDetails.ownerProfile?.email, '-');
  const countryName = resolveSafeText(
    selectedAcademyDetails.country || selectedAcademyDetails.country_code,
    t('superAdmin.unspecifiedCountry', 'غير محدد')
  );

  const createdDate = selectedAcademyDetails.created_at
    ? new Date(selectedAcademyDetails.created_at).toLocaleDateString('ar-EG')
    : '';

  return (
    <div
      className="fixed inset-0 z-[3000] flex justify-start bg-semantic-bgPage/80 backdrop-blur-md transition-all duration-300 font-cairo"
      dir="rtl"
    >
      <div className="w-full max-w-md h-full p-6 overflow-y-auto flex flex-col shadow-main transition-transform duration-300 card-surface border-s border-semantic-borderCard">

        {/* الهيدر العلوي */}
        <div className="flex justify-between items-center mb-6 pb-4 border-b border-semantic-borderCard">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl flex items-center justify-center bg-semantic-surfaceSecondary text-semantic-actionPrimary border border-semantic-borderCard">
              <Building2 size={22} />
            </div>
            <div>
              <h3 className="m-0 text-semantic-textPrimary text-base font-bold leading-tight">
                {academyName}
              </h3>
              <div className="flex items-center gap-2 mt-1 text-[11px] text-semantic-textSecondary">
                <span className="flex items-center gap-1">
                  <Globe size={12} className="text-semantic-textMuted" />
                  {countryName}
                </span>
                {createdDate && (
                  <>
                    <span>•</span>
                    <span className="flex items-center gap-1">
                      <Calendar size={12} className="text-semantic-textMuted" />
                      {createdDate}
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={t('common.close', 'إغلاق')}
            className="p-2 rounded-lg text-semantic-textMuted hover:text-semantic-textPrimary transition-colors cursor-pointer bg-semantic-surfaceInput border border-semantic-borderInput"
          >
            <X size={18} />
          </button>
        </div>

        {/* بطاقة المالك والتواصل */}
        <div className="rounded-2xl p-4 mb-5 border border-semantic-borderCard bg-semantic-surfaceInput/40 backdrop-blur-sm transition-all">
          <p className="m-0 text-[11px] font-semibold text-semantic-textSecondary mb-1">
            {t('superAdmin.academyOwner', 'مالك الأكاديمية')}
          </p>
          <h4 className="m-0 text-semantic-textPrimary text-sm font-bold mb-0.5">
            {ownerName}
          </h4>
          <p className="m-0 text-xs text-semantic-textMuted mb-3 break-all font-mono">
            {ownerEmail}
          </p>

          {selectedAcademyDetails.ownerProfile?.phone ? (
            <button
              type="button"
              onClick={() => handleWhatsAppClick(selectedAcademyDetails.ownerProfile.phone, academyName)}
              className="w-full flex items-center justify-center gap-2 border-0 py-2.5 px-4 rounded-xl font-bold text-xs cursor-pointer transition-all active:scale-[0.98] shadow-md bg-semantic-success hover:bg-brandEmerald-dark text-semantic-textPrimary"
            >
              <MessageCircle size={16} />
              <span>{t('superAdmin.whatsappDirect', 'تواصل مباشر عبر الواتساب')}</span>
            </button>
          ) : (
            <div className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-semantic-dangerBg border border-semantic-danger/30">
              <p className="m-0 text-[11px] text-semantic-danger font-medium">
                {t('superAdmin.noOwnerPhone', 'لا يوجد رقم هاتف مسجل للمالك')}
              </p>
              <button
                type="button"
                onClick={() => {
                  setPhoneModalData({
                    ownerId: selectedAcademyDetails.owner_id,
                    academyName,
                    currentPhone: resolveSafeText(selectedAcademyDetails.ownerProfile?.phone)
                  });
                  setInputPhone(resolveSafeText(selectedAcademyDetails.ownerProfile?.phone));
                }}
                className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-bold cursor-pointer transition-colors bg-semantic-surfaceCard text-semantic-danger border border-semantic-danger/30 hover:opacity-90"
              >
                <PhoneCall size={13} />
                <span>{t('superAdmin.addPhoneNumber', '+ إضافة رقم')}</span>
              </button>
            </div>
          )}
        </div>

        {/* المؤشرات (KPIs) */}
        <div className="grid grid-cols-2 gap-3 mb-6">
          <div className="p-3.5 rounded-2xl text-center border border-semantic-borderCard bg-semantic-surfaceInput/40">
            <div className="p-2 rounded-xl w-fit mx-auto mb-1.5 bg-semantic-successBg text-semantic-success border border-semantic-successBorder">
              <Users size={18} />
            </div>
            <p className="m-0 text-[11px] font-medium text-semantic-textSecondary">
              {t('superAdmin.totalStudents', 'إجمالي الطلاب')}
            </p>
            <h3 className="m-0 mt-1 text-semantic-textPrimary text-lg font-extrabold tracking-tight">
              {academyStatsLoading ? '...' : (deepStats?.studentsCount ?? 0)}
            </h3>
          </div>

          <div className="p-3.5 rounded-2xl text-center border border-semantic-borderCard bg-semantic-surfaceInput/40">
            <div className="p-2 rounded-xl w-fit mx-auto mb-1.5 bg-semantic-surfaceSecondary text-semantic-actionPrimary border border-semantic-borderCard">
              <BookOpen size={18} />
            </div>
            <p className="m-0 text-[11px] font-medium text-semantic-textSecondary">
              {t('superAdmin.studyHalaqat', 'الحلقات الدراسية')}
            </p>
            <h3 className="m-0 mt-1 text-semantic-textPrimary text-lg font-extrabold tracking-tight">
              {academyStatsLoading ? '...' : (deepStats?.halaqatCount ?? 0)}
            </h3>
          </div>
        </div>

        {/* سجل المدفوعات والاشتراكات */}
        <h4 className="text-semantic-textPrimary text-xs font-bold mb-3 flex items-center gap-2 tracking-wide">
          <History size={15} className="text-semantic-actionPrimary" />
          <span>{t('superAdmin.subscriptionsHistory', 'سجل المدفوعات والاشتراكات')}</span>
        </h4>

        <div className="flex-1 overflow-y-auto space-y-2.5 pe-1">
          {!deepStats?.payments || deepStats.payments.length === 0 ? (
            <div className="p-6 text-center rounded-2xl border border-dashed border-semantic-borderCard bg-semantic-surfaceInput/20">
              <p className="m-0 text-xs text-semantic-textMuted">
                {t('superAdmin.noSubscriptionsHistory', 'لا يوجد سجل مدفوعات أو اشتراكات حتى الآن')}
              </p>
            </div>
          ) : (
            deepStats.payments.map((p) => {
              const statusStr = resolveSafeText(p.status);
              const isActive = statusStr === 'active' || statusStr === 'approved';
              const isTrialSub = statusStr === 'trial';
              const planDuration = resolveSafeText(p.plan_duration) === 'yearly'
                ? t('subscription.periods.yearly', 'اشتراك سنوي')
                : t('subscription.periods.monthly', 'اشتراك شهري');
              const price = resolveSafeText(p.price, '0');
              const currency = resolveSafeText(p.currency, 'EGP');

              const statusLabel = isActive
                ? t('superAdmin.statusActive', 'نشط')
                : isTrialSub
                  ? t('superAdmin.statusTrial', 'تجريبي')
                  : t('superAdmin.statusPending', 'معلق');

              const badgeStyle = isActive
                ? 'bg-semantic-successBg text-semantic-success border border-semantic-successBorder'
                : 'bg-semantic-surfaceSecondary text-semantic-actionPrimary border border-semantic-actionPrimary/30';

              return (
                <div
                  key={p.id}
                  className="p-3 rounded-xl border border-semantic-borderCard bg-semantic-surfaceInput/40 text-xs transition-all hover:border-semantic-borderHover"
                >
                  <div className="flex justify-between items-center text-semantic-textPrimary mb-1.5">
                    <span className="font-bold">
                      {planDuration}
                    </span>
                    <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${badgeStyle}`}>
                      {statusLabel}
                    </span>
                  </div>
                  <div className="flex justify-between items-center text-semantic-textSecondary text-[11px] font-mono pt-1 border-t border-semantic-borderCard">
                    <span className="font-semibold text-semantic-textPrimary">
                      {price} {currency}
                    </span>
                    <span>
                      {p.created_at ? new Date(p.created_at).toLocaleDateString('ar-EG') : ''}
                    </span>
                  </div>
                </div>
              );
            })
          )}
        </div>

      </div>
    </div>
  );
}
