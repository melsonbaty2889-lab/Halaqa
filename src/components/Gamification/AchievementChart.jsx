import React from 'react';
import { useTranslation } from 'react-i18next';
import { BookOpen, Calendar } from 'lucide-react';
import { UI } from '@/theme/styles';

export default function AchievementChart({ weeklyData = [] }) {
  const { t, i18n } = useTranslation();
  const isRTL = i18n.dir() === 'rtl';

  const totalPages = weeklyData.reduce((acc, curr) => acc + (curr.pages || 0), 0);
  const maxPages = Math.max(...weeklyData.map(d => d.pages || 0), 1);
  const peakItem = weeklyData.reduce(
    (prev, current) => ((prev.pages || 0) > (current.pages || 0) ? prev : current),
    { pages: 0 }
  );

  return (
    <div className={`${UI.card} rounded-2xl p-4 shadow-lg space-y-4`} style={{ direction: isRTL ? 'rtl' : 'ltr' }}>
      {/* الهيدر */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-bold text-semantic-textPrimary">
            {t('gamification.chartTitle', 'مخطط الإنجاز الأسبوعي')}
          </h3>
          <p className="text-[11px] mt-0.5 text-semantic-textMuted">
            {t('gamification.chartSubtitle', 'إجمالي الصفحات المقروءة وأيام الذروة')}
          </p>
        </div>
      </div>

      {/* الكروت الإحصائية */}
      <div className="grid grid-cols-2 gap-2">
        <div className="p-2.5 rounded-xl border border-semantic-borderCard bg-semantic-surfaceInput flex items-center gap-2.5">
          <BookOpen className="w-4 h-4 shrink-0 text-semantic-actionPrimary" />
          <div>
            <span className="text-[10px] block leading-none mb-1 text-semantic-textMuted">
              {t('gamification.totalWeekly', 'المجموع الأسبوعي')}
            </span>
            <span className="text-xs font-bold text-semantic-textPrimary">
              {totalPages} {t('gamification.pages', 'صفحة')}
            </span>
          </div>
        </div>

        <div className="p-2.5 rounded-xl border border-semantic-borderCard bg-semantic-surfaceInput flex items-center gap-2.5">
          <Calendar className="w-4 h-4 shrink-0 text-semantic-actionPrimary" />
          <div>
            <span className="text-[10px] block leading-none mb-1 text-semantic-textMuted">
              {t('gamification.peakDay', 'أعلى يوم إنجاز')}
            </span>
            <span className="text-xs font-bold text-semantic-actionPrimary">
              {peakItem.dayKey ? t(`gamification.days.${peakItem.dayKey}`, peakItem.dayKey) : '-'} ({peakItem.pages || 0})
            </span>
          </div>
        </div>
      </div>

      {/* الرسم البياني للأعمدة */}
      <div className="pt-2">
        {weeklyData.length === 0 ? (
          <p className="text-xs text-center py-4 text-semantic-textMuted">
            {t('common.noResults', 'لا توجد بيانات متاحة')}
          </p>
        ) : (
          <div className="h-24 w-full flex items-end justify-between gap-1.5 px-1">
            {weeklyData.map((item, idx) => {
              const pagesCount = item.pages || 0;
              const heightPercent = maxPages > 0 ? (pagesCount / maxPages) * 100 : 0;

              return (
                <div key={idx} className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end">
                  <div className="w-full relative group flex items-end justify-center h-full">
                    <div
                      className={`w-full border-t-2 rounded-t-sm transition-all duration-300 hover:opacity-80 ${
                        pagesCount > 0
                          ? 'bg-semantic-actionPrimary/25 border-semantic-actionPrimary'
                          : 'bg-semantic-surfaceInput border-semantic-borderCard'
                      }`}
                      style={{ height: pagesCount > 0 ? `${Math.max(heightPercent, 8)}%` : '2px' }}
                    />
                  </div>
                  <span className="text-[10px] font-medium text-semantic-textMuted">
                    {t(`gamification.days.${item.dayKey}`, item.dayKey)}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
