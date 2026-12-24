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

const normalizeBadgeKey = (badge) =>
  String(
    badge?.key ||
      badge?.badge_key ||
      badge?.code ||
      badge?.badge_code ||
      badge?.badge_id ||
      badge?.id ||
      ''
  ).toLowerCase();

export default function StudentBadges({ badges = [], streakDays = 0 }) {
  const { t, i18n } = useTranslation();
  const [selectedBadge, setSelectedBadge] = useState(null);
  const isRTL = i18n.dir() === 'rtl';

  const safeBadges = Array.isArray(badges) ? badges : [];
  const unlockedKeys = new Set(safeBadges.map(normalizeBadgeKey).filter(Boolean));

  const unlockedCount = BADGE_CONFIGS.filter(
    (item) => unlockedKeys.has(item.key.toLowerCase()) || unlockedKeys.has(item.id.toLowerCase())
  ).length;
  const displayCount = Math.max(unlockedCount, safeBadges.length);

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
  const questProgress = Math.min(100, Math.round((Number(streakDays || 0) / questTarget) * 100));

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
            {displayCount} / {BADGE_CONFIGS.length}
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {BADGE_CONFIGS.map((badgeItem) => {
            const isUnlocked =
              unlockedKeys.has(badgeItem.key.toLowerCase()) ||
              unlockedKeys.has(badgeItem.id.toLowerCase());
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
