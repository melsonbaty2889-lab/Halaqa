import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { supabase } from '@/lib/supabase';
import { getDashboardStats } from '@/lib/dashboardService';
import { useAcademy } from '@/context/AcademyContext';
import { ROLES, sanitizeRole, isSuperAdmin as checkIsSuperAdmin } from '@/constants/roles';
import { UI } from '@/theme/styles';
import { PageLayout } from '@/components/UI';

import { ShieldCheck, Loader2, Plus, ArrowRight, ArrowLeft, Building2, LayoutDashboard } from 'lucide-react';

// استيراد المكونات الفرعية المقسمة
import { WelcomeHeader } from './subcomponents/WelcomeHeader';
import { StatsOverview } from './subcomponents/StatsOverview';
import { TopPerformersCard } from './subcomponents/TopPerformersCard';
import { AtRiskStudentsCard } from './subcomponents/AtRiskStudentsCard';
import { ActiveHalaqasSection } from './subcomponents/ActiveHalaqasSection';

export default function Dashboard({
  session,
  userRole,
  setActiveTab,
  preloadedDashboardData
}) {
  const { i18n, t } = useTranslation();

  const academyContext = useAcademy() || {};
  const { academy, currentAcademy, academyId: contextAcademyId, setAcademy } = academyContext;

  const isArabic = !i18n.language || i18n.language.startsWith('ar');
  const isRtl = i18n.dir() === 'rtl' || isArabic;
  const currentLang = i18n.language || 'ar';

  const [loading, setLoading] = useState(true);
  const [selectedAdminAcademy, setSelectedAdminAcademy] = useState(null);
  const [stats, setStats] = useState({
    studentsCount: 0,
    academiesCount: 0,
    attendanceRate: null,
    totalSessions: 0,
    overdueCount: 0,
    activeHalaqasData: [],
    avgStreak: 0,
    atRiskStudents: [],
    lastSessionDate: null,
    topPerformers: []
  });

  const cleanRole = useMemo(() => sanitizeRole(userRole) || ROLES.ADMIN, [userRole]);
  const isSuperAdmin = checkIsSuperAdmin(cleanRole);

  const safeText = useCallback((val, fallback = '') => {
    if (val === null || val === undefined) return fallback;
    if (typeof val === 'string' || typeof val === 'number') return String(val);
    if (typeof val === 'object') {
      const langKey = currentLang.split('-')[0];
      const extracted = val[langKey] || val.ar || val.en;
      if (extracted && (typeof extracted === 'string' || typeof extracted === 'number')) {
        return String(extracted);
      }
      const firstVal = Object.values(val)[0];
      if (firstVal && (typeof firstVal === 'string' || typeof firstVal === 'number')) {
        return String(firstVal);
      }
      return fallback;
    }
    return fallback;
  }, [currentLang]);

  useEffect(() => {
    const handleAcademySelect = (event) => {
      if (event?.detail) {
        setSelectedAdminAcademy(event.detail);
      }
    };

    window.addEventListener('select-admin-academy', handleAcademySelect);
    return () => {
      window.removeEventListener('select-admin-academy', handleAcademySelect);
    };
  }, []);

  const cachedAcademyId = typeof window !== 'undefined'
    ? (localStorage.getItem('active_academy_id') || localStorage.getItem('academy_id'))
    : null;

  const academyId = isSuperAdmin
    ? (selectedAdminAcademy?.id || contextAcademyId || academy?.id || null)
    : (
        selectedAdminAcademy?.id ||
        contextAcademyId ||
        academy?.id ||
        currentAcademy?.id ||
        preloadedDashboardData?.academy_id ||
        preloadedDashboardData?.id ||
        session?.user?.user_metadata?.academy_id ||
        cachedAcademyId ||
        null
      );

  const rawUserName = session?.user?.user_metadata?.full_name ||
                      session?.user?.user_metadata?.name || '';

  const displayName = useMemo(() => {
    const parsedUserName = safeText(rawUserName);
    if (!parsedUserName || parsedUserName === 'Global Platform Admin' || parsedUserName.toLowerCase().includes('admin')) {
      return t('dashboard.platformAdmin', 'المشرف العام');
    }
    return parsedUserName;
  }, [rawUserName, safeText, t]);

  const fetchDashboardData = useCallback(async (showOverlay = true) => {
    if (!academyId || academyId === 'default') {
      setStats({
        studentsCount: 0,
        academiesCount: 0,
        attendanceRate: null,
        totalSessions: 0,
        overdueCount: 0,
        activeHalaqasData: [],
        avgStreak: 0,
        atRiskStudents: [],
        lastSessionDate: null,
        topPerformers: []
      });
      setLoading(false);
      return;
    }

    if (showOverlay) setLoading(true);
    try {
      const profile = {
        role: selectedAdminAcademy || isSuperAdmin ? ROLES.ADMIN : cleanRole,
        academy_id: academyId
      };
      const data = await getDashboardStats(supabase, profile);
      if (data) {
        setStats(data);
      }
    } catch (err) {
      console.error("Error loading dashboard data:", err);
    } finally {
      setLoading(false);
    }
  }, [academyId, cleanRole, selectedAdminAcademy, isSuperAdmin]);

  useEffect(() => {
    fetchDashboardData(true);
    if (!academyId || academyId === 'default' || !supabase) return;

    const filterCondition = `academy_id=eq.${academyId}`;
    let debounceTimer = null;

    const handleRealtimeChange = () => {
      if (debounceTimer) clearTimeout(debounceTimer);
      debounceTimer = setTimeout(() => {
        fetchDashboardData(false);
      }, 300);
    };

    let channel = null;

    try {
      if (typeof supabase.channel === 'function') {
        const channelName = `dashboard-realtime-${academyId}-${Date.now()}`;

        channel = supabase
          .channel(channelName)
          .on('postgres_changes', { event: '*', schema: 'public', table: 'attendance', filter: filterCondition }, handleRealtimeChange)
          .on('postgres_changes', { event: '*', schema: 'public', table: 'daily_progress', filter: filterCondition }, handleRealtimeChange)
          .on('postgres_changes', { event: '*', schema: 'public', table: 'payments', filter: filterCondition }, handleRealtimeChange)
          .on('postgres_changes', { event: '*', schema: 'public', table: 'halaqas', filter: filterCondition }, handleRealtimeChange)
          .on('postgres_changes', { event: '*', schema: 'public', table: 'student_streaks', filter: filterCondition }, handleRealtimeChange)
          .subscribe();
      }
    } catch (err) {
      console.error("Error in dashboard realtime setup:", err);
    }

    return () => {
      if (debounceTimer) clearTimeout(debounceTimer);
      if (channel && supabase && typeof supabase.removeChannel === 'function') {
        supabase.removeChannel(channel);
      }
    };
  }, [fetchDashboardData, academyId]);

  if (loading) {
    return (
      <div className="p-4 space-y-4 flex flex-col items-center justify-center min-h-[60vh] w-full bg-transparent text-semantic-textSecondary">
        <Loader2 className="animate-spin text-semantic-actionPrimary mb-2" size={36} />
        <p className="text-sm font-semibold">{t('common.loadingData', 'جاري تحميل البيانات...')}</p>
      </div>
    );
  }

  if (!academyId || academyId === 'default') {
    return (
      <PageLayout
        title={t('dashboard.title', 'لوحة التحكم')}
        icon={LayoutDashboard}
        hideToolbar
        isRtl={isRtl}
        containerClassName="pb-20"
        t={t}
      >
        <div className={`w-full p-6 ${UI.card} text-center space-y-3`}>
          <Building2 size={32} className="mx-auto text-semantic-textMuted" />
          <h2 className="text-base font-bold text-semantic-textPrimary m-0">
            {t('dashboard.noAcademySelectedTitle', 'لا توجد أكاديمية مرتبطة أو مختارة')}
          </h2>
          <p className="text-xs text-semantic-textSecondary m-0">
            {t('dashboard.noAcademySelectedDesc', 'يرجى إنشاء أكاديمية أو الانضمام إلى أكاديمية أولاً لعرض مؤشرات الأداء.')}
          </p>
        </div>
      </PageLayout>
    );
  }

  return (
    <PageLayout
      title={t('dashboard.title', 'لوحة التحكم')}
      icon={LayoutDashboard}
      hideToolbar
      isRtl={isRtl}
      containerClassName="pb-20"
      t={t}
    >
      <div className="w-full space-y-3 bg-transparent text-semantic-textPrimary">
        {isSuperAdmin && selectedAdminAcademy && (
          <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-xl border bg-semantic-actionPrimary/10 border-semantic-actionPrimary/30 text-semantic-actionPrimary">
            <span className="text-xs font-bold flex items-center gap-2">
              <ShieldCheck size={16} />
              <span>{t('dashboard.currentAcademy', 'الأكاديمية الحالية')}: {safeText(selectedAdminAcademy?.name, displayName)}</span>
            </span>
            <button
              type="button"
              onClick={() => {
                setSelectedAdminAcademy(null);
                if (typeof setAcademy === 'function') setAcademy(null);
              }}
              aria-label={t('common.back', 'الرجوع')}
              className={`${UI.btnSecondary} min-h-[30px] text-xs py-1 px-2.5 w-auto`}
            >
              {isRtl ? <ArrowRight size={14} /> : <ArrowLeft size={14} />}
              <span>{t('common.back', 'الرجوع')}</span>
            </button>
          </div>
        )}

        <WelcomeHeader displayName={displayName} userRole={cleanRole} t={t} />

        <section className="w-full">
          <button
            type="button"
            onClick={() => setActiveTab && setActiveTab('halaqas')}
            aria-label={t('dashboard.actions.startHalaqa', 'إطلاق حلقة تعليمية')}
            className={`${UI.btnPrimary} min-h-[44px] py-2.5 text-xs md:text-sm w-full flex items-center justify-center gap-2 shadow-sm`}
          >
            <Plus size={18} className="shrink-0" />
            <span className="font-extrabold whitespace-nowrap">{t('dashboard.actions.startHalaqa', 'إطلاق حلقة تعليمية')}</span>
          </button>
        </section>

        <StatsOverview stats={stats} userRole={cleanRole} t={t} />

        <section className="grid grid-cols-1 md:grid-cols-2 gap-3 w-full">
          <TopPerformersCard topPerformers={stats.topPerformers} setActiveTab={setActiveTab} t={t} safeText={safeText} />
          <AtRiskStudentsCard
            atRiskStudents={stats.atRiskStudents}
            lastSessionDate={stats.lastSessionDate}
            setActiveTab={setActiveTab}
            t={t}
            safeText={safeText}
          />
        </section>

        <ActiveHalaqasSection
          activeHalaqasData={stats.activeHalaqasData}
          safeText={safeText}
          isRtl={isRtl}
          setActiveTab={setActiveTab}
          t={t}
        />
      </div>
    </PageLayout>
  );
}
