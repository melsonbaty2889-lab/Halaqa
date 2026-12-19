import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Award, Flame, Star, Lock, Sparkles, Target, Zap, X } from 'lucide-react';
import confetti from 'canvas-confetti';
import { UI } from '@/theme/styles';

const BADGE_CONFIGS = [
  { id: 'hifzSpark', key: 'hifzSpark', icon: Flame },
  { id: 'juzMastery', key: 'juzMastery', icon: Star },
  { id: 'weeklyActive', key: 'weeklyActive', icon: Award },
  { id: 'qaidaMaster', key: 'qaidaMaster', icon: Award }
];

export default function StudentBadges({ badges = [], streakDays = 0 }) {
  const { t, i18n } = useTranslation();
  const [selectedBadge, setSelectedBadge] = useState(null);
  const isRTL = i18n.dir() === 'rtl';

  const unlockedKeys = new Set(badges.map(b => b.key || b.id));

  const handleBadgeClick = (badge, isUnlocked) => {
    setSelectedBadge({ ...badge, isUnlocked });
    if (isUnlocked) {
      confetti({
        particleCount: 90,
        spread: 70,
        origin: { y: 0.6 },
        colors: ['#f59e0b', '#fbbf24', '#10b981']
      });
    }
  };

  const questTarget = 7;
  const questProgress = Math.min(100, Math.round((streakDays / questTarget) * 100));

  return (
    <div className="space-y-4" style={{ direction: isRTL ? 'rtl' : 'ltr' }}>
      {/* 1. التحدي الأسبوعي */}
      <div className={`${UI.card} rounded-2xl p-4 shadow-lg space-y-3`}>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 border border-semantic-borderCard rounded-xl bg-semantic-surfaceInput text-semantic-actionPrimary">
              <Target className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider block text-semantic-actionPrimary">
                {t('gamification.weeklyQuest', 'التحدي الأسبوعي')}
              </span>
              <p className="text-xs font-semibold text-semantic-textPrimary">
                {t('gamification.defaultQuest', 'الالتزام بالتحفيظ طوال الأسبوع')}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1 border border-semantic-borderCard px-2.5 py-1 rounded-xl text-xs font-extrabold bg-semantic-surfaceInput text-semantic-actionPrimary">
            <Zap className="w-3.5 h-3.5 fill-current" />
            <span>+50 {t('gamification.pts', 'نقطة')}</span>
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="flex justify-between items-center text-xs font-bold">
            <span className="text-semantic-textMuted">{t('gamification.progress', 'التقدم')}</span>
            <span className="font-mono text-semantic-actionPrimary">
              {streakDays} / {questTarget} ({questProgress}%)
            </span>
          </div>
          <div className="w-full rounded-full h-2.5 border border-semantic-borderCard overflow-hidden bg-semantic-surfaceInput">
            <div
              className="h-full rounded-full transition-all duration-500 bg-semantic-actionPrimary"
              style={{ width: `${questProgress}%` }}
            />
          </div>
        </div>
      </div>

      {/* 2. شبكة الشارات والأوسمة */}
      <div className={`${UI.card} rounded-2xl p-5 shadow-lg space-y-4`}>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2.5 border border-semantic-borderCard rounded-xl bg-semantic-surfaceInput text-semantic-actionPrimary">
              <Award className="w-5 h-5" />
            </div>
            <h3 className="text-sm font-bold text-semantic-textPrimary">
              {t('gamification.badgesTitle', 'شارات التميز والإتقان')}
            </h3>
          </div>
          <span className="text-xs font-bold border border-semantic-borderCard px-3 py-1 rounded-full bg-semantic-surfaceInput text-semantic-actionPrimary">
            {badges.length} / {BADGE_CONFIGS.length}
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {BADGE_CONFIGS.map((badgeItem) => {
            const isUnlocked = unlockedKeys.has(badgeItem.key) || unlockedKeys.has(badgeItem.id);
            const Icon = badgeItem.icon;
            const title = t(`gamification.badges.${badgeItem.key}.title`, badgeItem.id);
            const desc = t(`gamification.badges.${badgeItem.key}.desc`, '');

            return (
              <div
                key={badgeItem.id}
                onClick={() => handleBadgeClick({ ...badgeItem, title, desc }, isUnlocked)}
                className={`relative flex flex-col items-center justify-between p-4 rounded-xl border text-center cursor-pointer transition-all duration-300 hover:scale-105 active:scale-95 ${
                  isUnlocked
                    ? 'bg-semantic-surfaceInput border-semantic-actionPrimary/40'
                    : 'bg-semantic-surfaceCard border-semantic-borderCard opacity-40 grayscale'
                }`}
              >
                {isUnlocked && (
                  <span className="absolute -top-2 text-[9px] font-black px-2 py-0.5 rounded-full uppercase flex items-center gap-1 shadow-sm bg-semantic-actionPrimary text-semantic-bgPage">
                    <Sparkles className="w-2.5 h-2.5" />
                    {t('gamification.acquired', 'مكتسب')}
                  </span>
                )}
                {!isUnlocked && (
                  <Lock
                    className="w-4 h-4 absolute top-2.5 text-semantic-textMuted"
                    style={{ left: isRTL ? 'auto' : '0.625rem', right: isRTL ? '0.625rem' : 'auto' }}
                  />
                )}

                <div
                  className={`mt-2 p-3 rounded-2xl border transition-colors ${
                    isUnlocked
                      ? 'bg-semantic-surfaceCard border-semantic-actionPrimary/40 text-semantic-actionPrimary'
                      : 'bg-semantic-surfaceInput border-semantic-borderCard text-semantic-textMuted'
                  }`}
                >
                  <Icon className="w-6 h-6" />
                </div>

                <div className="w-full mt-3">
                  <h4 className="text-xs font-bold text-semantic-textPrimary">
                    {title}
                  </h4>
                  <p className="text-[10px] mt-1 line-clamp-2 text-semantic-textMuted">
                    {desc}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 3. نافذة العرض والتفاصيل التفاعلية */}
      {selectedBadge && (
        <div className="fixed inset-0 backdrop-blur-sm z-50 flex items-center justify-center p-4 bg-black/70">
          <div className={`${UI.card} rounded-2xl p-6 max-w-sm w-full text-center space-y-4 shadow-2xl relative`}>
            <button
              type="button"
              onClick={() => setSelectedBadge(null)}
              className="absolute top-4 p-1 rounded-lg border border-semantic-borderCard bg-semantic-surfaceInput text-semantic-textMuted text-xs"
              style={{
                left: isRTL ? '1rem' : 'auto',
                right: isRTL ? 'auto' : '1rem'
              }}
            >
              <X className="w-4 h-4" />
            </button>

            <div
              className={`p-4 border rounded-full w-20 h-20 mx-auto flex items-center justify-center shadow-inner ${
                selectedBadge.isUnlocked
                  ? 'bg-semantic-surfaceInput border-semantic-actionPrimary/40 text-semantic-actionPrimary'
                  : 'bg-semantic-surfaceInput border-semantic-borderCard text-semantic-textMuted'
              }`}
            >
              <selectedBadge.icon className="w-10 h-10" />
            </div>

            <div className="space-y-1">
              <h3 className="text-base font-bold text-semantic-textPrimary">
                {selectedBadge.title}
              </h3>
              <p className="text-xs leading-relaxed text-semantic-textMuted">
                {selectedBadge.desc}
              </p>
            </div>

            <button
              type="button"
              onClick={() => setSelectedBadge(null)}
              className="w-full py-2.5 text-xs font-bold rounded-xl border border-semantic-borderCard bg-semantic-surfaceInput text-semantic-textPrimary transition-opacity hover:opacity-90"
            >
              {t('common.close', 'إغلاق')}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
```[cite: 9, 11]

### 2. `src/components/Gamification/AchievementChart.jsx` (كامل)
```jsx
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
