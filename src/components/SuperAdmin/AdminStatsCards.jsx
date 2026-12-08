import React from 'react';
import { useTranslation } from 'react-i18next';
import { Building2, Clock, CheckCircle, DollarSign } from 'lucide-react';
import { formatCurrencyAmount } from '@/utils/subscriptionUtils';

export default function AdminStatsCards({ stats = {} }) {
  const { t } = useTranslation();

  const safeNumber = (val) => {
    if (typeof val === 'number') return Number.isFinite(val) ? val : 0;
    if (typeof val === 'string') return Number(val) || 0;
    return 0;
  };

  const safeStats = {
    totalAcademiesCount: safeNumber(stats?.totalAcademiesCount),
    pendingCount: safeNumber(stats?.pendingCount),
    activeCount: safeNumber(stats?.activeCount),
    totalRevenue: typeof stats?.totalRevenue === 'object' && stats?.totalRevenue !== null
      ? stats.totalRevenue
      : { EGP: safeNumber(stats?.totalRevenue) }
  };

  const revenueEntries = Object.entries(safeStats.totalRevenue);

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4 mb-5 font-cairo" dir="rtl">

      {/* 1. إجمالي الأكاديميات */}
      <div className="relative overflow-hidden card-surface p-3 sm:p-4 rounded-xl border border-semantic-borderCard shadow-main transition-all">
        <div className="absolute top-0 end-0 w-1 h-full bg-semantic-textSecondary" />
        <div className="flex items-center justify-between mb-1.5">
          <span className="text-[11px] sm:text-xs font-semibold text-semantic-textSecondary truncate">
            {t('superAdmin.totalAcademies', 'إجمالي الأكاديميات')}
          </span>
          <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-semantic-surfaceInput border border-semantic-borderInput flex items-center justify-center text-semantic-textPrimary shrink-0">
            <Building2 size={15} />
          </div>
        </div>
        <div className="text-xl sm:text-2xl font-black text-semantic-textPrimary">
          {safeStats.totalAcademiesCount}
        </div>
      </div>

      {/* 2. معلقة المراجعة */}
      <div className="relative overflow-hidden card-surface p-3 sm:p-4 rounded-xl border border-semantic-borderCard shadow-main transition-all">
        <div className="absolute top-0 end-0 w-1 h-full bg-semantic-actionPrimary" />
        <div className="flex items-center justify-between mb-1.5">
          <span className="text-[11px] sm:text-xs font-semibold text-semantic-textSecondary truncate">
            {t('superAdmin.pendingReview', 'معلقة المراجعة')}
          </span>
          <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-semantic-surfaceSecondary border border-semantic-actionPrimary/30 flex items-center justify-center text-semantic-actionPrimary shrink-0">
            <Clock size={15} />
          </div>
        </div>
        <div className="text-xl sm:text-2xl font-black text-semantic-actionPrimary">
          {safeStats.pendingCount}
        </div>
      </div>

      {/* 3. نشطة */}
      <div className="relative overflow-hidden card-surface p-3 sm:p-4 rounded-xl border border-semantic-borderCard shadow-main transition-all">
        <div className="absolute top-0 end-0 w-1 h-full bg-semantic-success" />
        <div className="flex items-center justify-between mb-1.5">
          <span className="text-[11px] sm:text-xs font-semibold text-semantic-textSecondary truncate">
            {t('superAdmin.activeAcademies', 'نشطة')}
          </span>
          <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-semantic-successBg border border-semantic-successBorder flex items-center justify-center text-semantic-success shrink-0">
            <CheckCircle size={15} />
          </div>
        </div>
        <div className="text-xl sm:text-2xl font-black text-semantic-success">
          {safeStats.activeCount}
        </div>
      </div>

      {/* 4. إجمالي الإيرادات */}
      <div className="relative overflow-hidden card-surface p-3 sm:p-4 rounded-xl border border-semantic-borderCard shadow-main transition-all">
        <div className="absolute top-0 end-0 w-1 h-full bg-semantic-actionPrimary" />
        <div className="flex items-center justify-between mb-1.5">
          <span className="text-[11px] sm:text-xs font-semibold text-semantic-textSecondary truncate">
            {t('superAdmin.totalRevenue', 'إجمالي الإيرادات')}
          </span>
          <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-semantic-surfaceSecondary border border-semantic-borderCard flex items-center justify-center text-semantic-actionPrimary shrink-0">
            <DollarSign size={15} />
          </div>
        </div>
        <div className="space-y-0.5">
          {revenueEntries.length === 0 ? (
            <div className="text-base sm:text-xl font-black text-semantic-textPrimary">
              {formatCurrencyAmount(0, 'EGP')}
            </div>
          ) : (
            revenueEntries.map(([currency, amount]) => (
              <div key={currency} className="text-sm sm:text-lg font-black text-semantic-textPrimary truncate">
                {formatCurrencyAmount(amount, currency)}
              </div>
            ))
          )}
        </div>
      </div>

    </div>
  );
}
