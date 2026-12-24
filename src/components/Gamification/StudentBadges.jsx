import React, { useState, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Award, Sparkles, Target, Zap, X } from 'lucide-react';
import confetti from 'canvas-confetti';
import { UI } from '@/theme/styles';

const SUPPORTED_LANGS = ['ar', 'en', 'fr', 'tr', 'ur', 'id'];

const resolveLocalizedText = (val, lang = 'ar') => {
  if (!val) return '';
  if (typeof val === 'string') return val;
  if (typeof val === 'object') {
    const order = [lang, ...SUPPORTED_LANGS.filter((l) => l !== lang)];
    for (const k of order) {
      if (val[k]) return val[k];
    }
    return Object.values(val).find(Boolean) || '';
  }
  return String(val);
};

export default function StudentBadges({ badges = [], streakDays = 0, quest = null }) {
  const { t, i18n } = useTranslation();
  const [selectedBadge, setSelectedBadge] = useState(null);
  const isRTL = i18n.dir() === 'rtl';
  const currentLang = String(i18n?.language || 'ar').split('-')[0].toLowerCase();

  const safeBadges = useMemo(() => (Array.isArray(badges) ? badges : []), [badges]);

  const questDescription =
    quest?.description || t('gamification.defaultQuest', 'الالتزام بالتحفيظ طوال الأسبوع');
  const questTarget = Math.max(Number(quest?.target) || 7, 1);
  const questCurrent = Number(quest?.current ?? streakDays ?? 0);
  const questRewardPoints = Number(quest?.rewardPoints ?? 50);
  const questProgress = Math.min(100, Math.max(0, Math.round((questCurrent / questTarget) * 100)));

  const handleBadgeClick = (item) => {
    setSelectedBadge(item);
    confetti({
      particleCount: 90,
      spread: 70,
      origin: { y: 0.6 },
      colors: ['#f59e0b', '#fbbf24', '#10b981']
    });
  };

  return (
    <div className="space-y-4" style={{ direction: isRTL ? 'rtl' : 'ltr' }}>
      {/* 1. التحدي الأسبوعي */}
      <div className={`${UI.card} rounded-2xl p-4 shadow-lg space-y-3`}>
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="p-2 border border-semantic-borderCard rounded-xl bg-semantic-surfaceInput text-semantic-actionPrimary shrink-0">
              <Target className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <span className="text-[10px] font-bold uppercase tracking-wider block text-semantic-actionPrimary">
                {t('gamification.weeklyQuest', 'التحدي الأسبوعي')}
              </span>
              <p className="text-xs font-semibold text-semantic-textPrimary truncate">
                {questDescription}
              </p>
            </div>
          </div>
          {questRewardPoints > 0 && (
            <div className="flex items-center gap-1 border border-semantic-borderCard px-2.5 py-1 rounded-xl text-xs font-extrabold bg-semantic-surfaceInput text-semantic-actionPrimary shrink-0">
              <Zap className="w-3.5 h-3.5 fill-current" />
              <span dir="ltr">+{questRewardPoints}</span>
            </div>
          )}
        </div>

        <div className="space-y-1.5">
          <div className="flex justify-between items-center text-xs font-bold">
            <span className="text-semantic-textMuted">{t('gamification.progress', 'التقدم')}</span>
            <span dir="ltr" className="font-mono text-semantic-actionPrimary">
              {questCurrent} / {questTarget} ({questProgress}%)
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

      {/* 2. شارات الأكاديمية المكتسبة */}
      <div className={`${UI.card} rounded-2xl p-5 shadow-lg space-y-4`}>
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="p-2.5 border border-semantic-borderCard rounded-xl bg-semantic-surfaceInput text-semantic-actionPrimary">
              <Award className="w-5 h-5" />
            </div>
            <h3 className="text-sm font-bold text-semantic-textPrimary">
              {t('gamification.badgesTitle', 'شارات التميز والإتقان')}
            </h3>
          </div>
          <span
            dir="ltr"
            className="text-xs font-bold font-mono border border-semantic-borderCard px-3 py-1 rounded-full bg-semantic-surfaceInput text-semantic-actionPrimary"
          >
            {safeBadges.length}
          </span>
        </div>

        {safeBadges.length === 0 ? (
          <div className="text-center py-8 text-xs text-semantic-textMuted">
            {t('gamification.noBadgesYet', 'لا توجد شارات مكتسبة لهذا الطالب في الأكاديمية حالياً.')}
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {safeBadges.map((row, idx) => {
              const title =
                resolveLocalizedText(row.badge_titles, currentLang) ||
                resolveLocalizedText(row.badge?.titles, currentLang) ||
                row.badge?.title ||
                t('gamification.acquiredBadge', 'وسام مكتسب');
              const desc =
                resolveLocalizedText(row.badge_descriptions, currentLang) ||
                resolveLocalizedText(row.badge?.descriptions, currentLang) ||
                row.reason ||
                '';
              const pts = row.badge_points_rewarded ?? row.badge?.points_rewarded;
              const detailDesc = pts
                ? `${desc}${desc ? ' • ' : ''}+${pts} ${t('gamification.pts', 'نقطة')}`
                : desc;

              return (
                <div
                  key={row.id || row.badge_id || idx}
                  onClick={() => handleBadgeClick({ title, desc: detailDesc })}
                  className="relative flex flex-col items-center justify-between p-4 rounded-xl border text-center cursor-pointer transition-all duration-300 hover:scale-105 active:scale-95 bg-semantic-surfaceInput border-semantic-actionPrimary/40"
                >
                  <span className="absolute -top-2 text-[9px] font-black px-2 py-0.5 rounded-full uppercase flex items-center gap-1 shadow-sm bg-semantic-actionPrimary text-semantic-bgPage">
                    <Sparkles className="w-2.5 h-2.5" />
                    {t('gamification.acquired', 'مكتسب')}
                  </span>

                  <div className="mt-2 p-3 rounded-2xl border transition-colors bg-semantic-surfaceCard border-semantic-actionPrimary/40 text-semantic-actionPrimary">
                    <Award className="w-6 h-6" />
                  </div>

                  <div className="w-full mt-3">
                    <h4 className="text-xs font-bold text-semantic-textPrimary">{title}</h4>
                    {desc && (
                      <p className="text-[10px] mt-1 line-clamp-2 text-semantic-textMuted">{desc}</p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* 3. نافذة التفاصيل */}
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

            <div className="p-4 border rounded-full w-20 h-20 mx-auto flex items-center justify-center shadow-inner bg-semantic-surfaceInput border-semantic-actionPrimary/40 text-semantic-actionPrimary">
              <Award className="w-10 h-10" />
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
