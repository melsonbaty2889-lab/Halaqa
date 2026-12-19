import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Trophy, Flame, Award, Target, Zap, Star } from 'lucide-react';
import { PageLayout } from '@/components/UI';
import StudentBadges from './StudentBadges';
import AchievementChart from './AchievementChart';
import { UI } from '@/theme/styles';

export default function GamificationStreaks({
  badges = [],
  quest = null,
  weeklyData = [],
  leaderboard = []
}) {
  const { t, i18n } = useTranslation();
  const [activeTab, setActiveTab] = useState('leaderboard');
  const isRTL = i18n.dir() === 'rtl';

  const currentQuest = quest || {
    description: t('gamification.defaultQuest', 'الالتزام بالتحفيظ طوال الأسبوع'),
    current: 0,
    target: 7,
    rewardPoints: 50
  };
  const safeTarget = Math.max(Number(currentQuest.target) || 1, 1);
  const percentage = Math.min(
    Math.max(Math.round(((Number(currentQuest.current) || 0) / safeTarget) * 100), 0),
    100
  );

  return (
    <div className="p-4 max-w-5xl mx-auto">
      <PageLayout
        title={t('gamification.title', 'التحفيز والأوسمة')}
        subtitle={t('gamification.subtitle', 'متابعة نقاط الإنجاز وشارات التميز')}
        icon={Trophy}
        hideToolbar
        isRtl={isRTL}
        t={t}
      >
        <div className="space-y-4">
          {/* أزرار التبويبات */}
          <div className={`${UI.card} rounded-2xl p-2 shadow-lg`}>
            <div className="grid grid-cols-3 gap-1 p-1 rounded-xl border border-semantic-borderCard bg-semantic-surfaceInput">
              <button
                type="button"
                onClick={() => setActiveTab('leaderboard')}
                className={`flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-xs font-bold transition-all border cursor-pointer ${
                  activeTab === 'leaderboard'
                    ? 'bg-semantic-surfaceCard text-semantic-actionPrimary border-semantic-actionPrimary/40'
                    : 'bg-transparent text-semantic-textMuted border-transparent'
                }`}
              >
                <Trophy className="w-3.5 h-3.5" />
                <span>{t('gamification.tabs.leaderboard', 'لوحة المتصدرين')}</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('streaks')}
                className={`flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-xs font-bold transition-all border cursor-pointer ${
                  activeTab === 'streaks'
                    ? 'bg-semantic-surfaceCard text-semantic-actionPrimary border-semantic-actionPrimary/40'
                    : 'bg-transparent text-semantic-textMuted border-transparent'
                }`}
              >
                <Flame className="w-3.5 h-3.5" />
                <span>{t('gamification.tabs.streaks', 'سلاسل المواظبة')}</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('badges')}
                className={`flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-xs font-bold transition-all border cursor-pointer ${
                  activeTab === 'badges'
                    ? 'bg-semantic-surfaceCard text-semantic-actionPrimary border-semantic-actionPrimary/40'
                    : 'bg-transparent text-semantic-textMuted border-transparent'
                }`}
              >
                <Award className="w-3.5 h-3.5" />
                <span>{t('gamification.tabs.badges', 'الأوسمة والبادجات')}</span>
              </button>
            </div>
          </div>

          {/* 1. قائمة المتصدرين */}
          {activeTab === 'leaderboard' && (
            <div className={`${UI.card} rounded-2xl p-4 shadow-lg space-y-3`}>
              {leaderboard.length === 0 ? (
                <div className="text-center py-8 text-xs text-semantic-textMuted">
                  <Trophy className="w-8 h-8 mx-auto mb-2 opacity-30" />
                  <p>{t('gamification.noLeaderboardData', 'جاري تحديث نقاط لوحة المتصدرين...')}</p>
                </div>
              ) : (
                leaderboard.map((item, idx) => (
                  <div
                    key={item.id || idx}
                    className="flex items-center justify-between p-3 rounded-xl border border-semantic-borderCard bg-semantic-surfaceInput"
                  >
                    <div className="flex items-center gap-3">
                      <span className="w-6 text-center font-bold text-xs text-semantic-actionPrimary">
                        #{idx + 1}
                      </span>
                      <div className="w-8 h-8 rounded-full border border-semantic-borderCard flex items-center justify-center text-xs font-bold bg-semantic-surfaceCard text-semantic-textPrimary">
                        {item.full_name?.[0] || 'S'}
                      </div>
                      <span className="text-xs font-semibold text-semantic-textPrimary">
                        {item.full_name || t('gamification.student', 'طالب')}
                      </span>
                    </div>
                    <div className="flex items-center gap-1 text-xs font-bold text-semantic-actionPrimary">
                      <Star className="w-3.5 h-3.5 fill-current" />
                      <span>{item.points || 0}</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {/* 2. التحدي والمخطط البياني */}
          {activeTab === 'streaks' && (
            <div className="space-y-4">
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
                        {currentQuest.description}
                      </p>
                    </div>
                  </div>
                  {currentQuest.rewardPoints > 0 && (
                    <div className="flex items-center gap-1 border border-semantic-borderCard px-2.5 py-1 rounded-xl text-xs font-extrabold bg-semantic-surfaceInput text-semantic-actionPrimary">
                      <Zap className="w-3.5 h-3.5 fill-current" />
                      <span>+{currentQuest.rewardPoints}</span>
                    </div>
                  )}
                </div>

                <div className="space-y-1.5">
                  <div className="flex justify-between items-center text-xs font-bold">
                    <span className="text-semantic-textMuted">{t('gamification.progress', 'التقدم')}</span>
                    <span className="font-mono text-semantic-actionPrimary">
                      {currentQuest.current} / {currentQuest.target} ({percentage}%)
                    </span>
                  </div>
                  <div className="w-full rounded-full h-2.5 border border-semantic-borderCard overflow-hidden bg-semantic-surfaceInput">
                    <div
                      className="h-full rounded-full transition-all duration-500 bg-semantic-actionPrimary"
                      style={{ width: `${percentage}%` }}
                    />
                  </div>
                </div>
              </div>

              <AchievementChart weeklyData={weeklyData} />
            </div>
          )}

          {/* 3. الشارات والأوسمة */}
          {activeTab === 'badges' && (
            <StudentBadges badges={badges} />
          )}
        </div>
      </PageLayout>
    </div>
  );
}
