/* src/components/Main/MainApp.jsx */
import React, { useState, useEffect, useRef, useMemo, useCallback, lazy, Suspense } from "react";
import { useTranslation } from 'react-i18next';
import { RefreshCw, AlertOctagon, MessageCircle, LogOut } from 'lucide-react';
import useIsMobile from '@/hooks/useIsMobile';
import { supabase } from '@/lib/supabase';
import { useAcademy } from '@/context/AcademyContext';
import { useHalaqas } from '@/hooks/useHalaqas';
import { ROLES } from '@/constants/roles';
import { UI } from '@/theme/styles.js';
import { PageSkeleton } from '@/components/UI/Skeleton';
import Sidebar from '@/components/Sidebar/Sidebar';
import BottomNav from '@/components/Sidebar/BottomNav';
import Header from '@/components/Header/Header';
import Dashboard from '@/components/Dashboard/Dashboard';
import SubscriptionPage from '@/components/SaaS/SubscriptionPage';
import AffiliateRewards from '@/components/SaaS/AffiliateRewards';

const OriginalEmeraldBackground = () => (
  <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden select-none">
    <div className="absolute inset-0 bg-gradient-to-br from-dark-bg/80 via-dark-card/60 to-dark-bg/90 backdrop-blur-[2px]" />
    <div className="absolute -top-[10%] -right-[10%] w-[650px] h-[650px] bg-brandEmerald-bg/25 rounded-full blur-[140px] animate-pulse" />
    <div className="absolute top-[25%] -left-[10%] w-[550px] h-[550px] bg-brandEmerald-bg/20 rounded-full blur-[130px]" />
    <div className="absolute -bottom-[10%] right-[15%] w-[650px] h-[650px] bg-brandEmerald-bg/15 rounded-full blur-[160px]" />
  </div>
);

const formatLocalizedText = (val, lang = 'ar') => {
  if (val === null || val === undefined) return '';
  if (typeof val === 'string' || typeof val === 'number') return String(val);
  if (typeof val === 'object') {
    return val[lang] || val.ar || val.en || Object.values(val)[0] || '';
  }
  return String(val);
};

const BlockedView = ({ academy, onLogout, isRtl = true }) => {
  const { t, i18n } = useTranslation();
  const currentLang = i18n?.language || 'ar';
  const academyName = formatLocalizedText(academy?.name, currentLang) || t('common.academy', 'الأكاديمية');
  const blockReason = formatLocalizedText(
    academy?.blocked_reason,
    currentLang
  ) || t('blocked_view.default_reason', 'تم تعليق حساب الأكاديمية مؤقتاً من قبل إدارة المنصة بسبب مراجعة الاشتراك أو الحساب.');

  const handleSupportContact = () => {
    const supportPhone = import.meta.env.VITE_SUPPORT_WHATSAPP || "201000000000";
    const msgTemplate = t('blocked_view.whatsapp_msg', 'السلام عليكم، أنا مالك أكاديمية ({{name}})، تم تعليق الحساب وأود الاستفسار والتفعيل.');
    const msg = encodeURIComponent(msgTemplate.replace('{{name}}', academyName));
    window.open(`https://wa.me/${supportPhone}?text=${msg}`, '_blank');
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 relative z-10 bg-dark-bg" dir={isRtl ? 'rtl' : 'ltr'}>
      <div className="max-w-md w-full bg-dark-card border border-appError/30 rounded-2xl p-6 text-center shadow-2xl space-y-5">
        <div className="w-16 h-16 rounded-full flex items-center justify-center mx-auto bg-appError/10 text-appError">
          <AlertOctagon size={36} />
        </div>
        <div>
          <h2 className={UI.title}>
            {t('blocked_view.title', 'تم تعليق حساب الأكاديمية')}
          </h2>
          <p className="text-sm font-semibold text-appError mt-1">{academyName}</p>
        </div>
        <div className="bg-dark-bg border border-appBorder-card p-4 rounded-xl text-xs leading-relaxed text-start text-appText-sub">
          {blockReason}
        </div>
        <div className="space-y-2 pt-2">
          <button
            type="button"
            onClick={handleSupportContact}
            className="w-full border-0 py-3 rounded-xl font-bold text-xs cursor-pointer flex items-center justify-center gap-2 transition-colors bg-brandEmerald text-white hover:bg-brandEmerald-dark"
          >
            <MessageCircle size={18} />
            {t('blocked_view.whatsapp_button', 'التواصل مع الإدارة عبر الواتساب')}
          </button>
          {onLogout && (
            <button
              type="button"
              onClick={onLogout}
              className={UI.btnSecondary}
            >
              <LogOut size={16} />
              {t('common.logout', 'تسجيل الخروج')}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

const safeLazy = (importFn) => {
  return lazy(() =>
    importFn().catch((error) => {
      console.error("🚨 Lazy Load Error:", error);
      return {
        default: () => (
          <div className="p-4 text-appError text-center font-semibold">
            تعذر تحميل هذا القسم، يرجى إعادة تنشيط الصفحة.
          </div>
        )
      };
    })
  );
};

const Students = safeLazy(() => import('@/components/Student/StudentsList.jsx'));
const Teachers = safeLazy(() => import('@/components/Teachers/Teachers.jsx'));
const Attendance = safeLazy(() => import('@/components/Attendance/Attendance.jsx'));
const Exams = safeLazy(() => import('@/components/Exams/Exams.jsx'));
const Payments = safeLazy(() => import('@/components/Payments/StudentPayments.jsx'));
const Settings = safeLazy(() => import('@/components/Settings/Settings.jsx'));
const CommunicationHub = safeLazy(() => import('@/components/Notifications/CommunicationHub.jsx'));
const Reports = safeLazy(() => import('@/components/Reports/Reports.jsx'));
const HalaqasManager = safeLazy(() => import('@/components/Halaqat/HalaqasManager.jsx'));
const RealtimeAudit = safeLazy(() => import('@/components/Logs/RealtimeAudit.jsx'));
const ActivityAuditLogs = safeLazy(() => import('@/components/Logs/ActivityAuditLogs.jsx'));
const Parents = safeLazy(() => import('@/components/Parents/ParentsManagement.jsx'));
const GamificationStreaks = safeLazy(() => import('@/components/Gamification/GamificationStreaks.jsx'));
const InteractiveQuran = safeLazy(() => import('@/components/Quran/InteractiveQuran.jsx'));
const AiRecitation = safeLazy(() => import('@/components/Quran/AiRecitation.jsx'));
const Curriculum = safeLazy(() => import('@/components/Curriculum/CurriculumManagement.jsx'));
const StudentDocuments = safeLazy(() => import('@/components/Student/StudentDocuments.jsx'));

const QuranAndAiRecitationHub = ({ academyId, students, session, userRole, isRtl, countryCode }) => {
  const { t } = useTranslation();
  const [activeSubTab, setActiveSubTab] = useState('mushaf');

  return (
    <div className="space-y-4 font-cairo" dir={isRtl ? 'rtl' : 'ltr'}>
      <div className="flex flex-wrap gap-2 p-1 rounded-xl border border-semantic-borderCard w-fit backdrop-blur-md bg-semantic-surfaceCard">
        <button
          type="button"
          onClick={() => setActiveSubTab('mushaf')}
          className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-bold transition-all cursor-pointer ${
            activeSubTab === 'mushaf'
              ? 'bg-brandEmerald text-semantic-textPrimary shadow-lg'
              : 'text-semantic-textSecondary hover:text-semantic-textPrimary'
          }`}
        >
          {t('quranHub.mushafTab', { defaultValue: 'المصحف وأصوات القراء' })}
        </button>
        <button
          type="button"
          onClick={() => setActiveSubTab('ai_recitation')}
          className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-bold transition-all cursor-pointer ${
            activeSubTab === 'ai_recitation'
              ? 'bg-brandEmerald text-semantic-textPrimary shadow-lg'
              : 'text-semantic-textSecondary hover:text-semantic-textPrimary'
          }`}
        >
          {t('quranHub.aiRecitationTab', { defaultValue: 'التسميع بالذكاء الاصطناعي' })}
        </button>
      </div>

      {activeSubTab === 'mushaf' ? (
        <InteractiveQuran isRtl={isRtl} countryCode={countryCode} />
      ) : (
        <AiRecitation
          academyId={academyId}
          students={students}
          session={session}
          userRole={userRole}
          isRtl={isRtl}
        />
      )}
    </div>
  );
};

const CommunicationsAndReportsHub = ({ academyId, isRtl, students, countryCode }) => {
  const { t } = useTranslation();
  const [activeSubTab, setActiveSubTab] = useState('communications');
  return (
    <div className="space-y-6 font-cairo">
      <div className="flex gap-2 p-1 rounded-xl border border-appBorder-card w-fit backdrop-blur-md bg-dark-card/60">
        <button
          type="button"
          onClick={() => setActiveSubTab('communications')}
          className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
            activeSubTab === 'communications'
              ? 'bg-brandEmerald text-white shadow-lg'
              : 'text-appText-sub hover:text-appText-main'
          }`}
        >
          {t('hub.communications', 'مركز التواصل والإشعارات')}
        </button>
        <button
          type="button"
          onClick={() => setActiveSubTab('reports')}
          className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
            activeSubTab === 'reports'
              ? 'bg-brandEmerald text-white shadow-lg'
              : 'text-appText-sub hover:text-appText-main'
          }`}
        >
          {t('hub.reports', 'التقارير الذكية')}
        </button>
      </div>
      {activeSubTab === 'communications' ? (
        <CommunicationHub currentAcademyId={academyId} isRtl={isRtl} />
      ) : (
        <Reports students={students} academyId={academyId} countryCode={countryCode} />
      )}
    </div>
  );
};

const LogsAndAuditHub = ({ session, userRole, isRtl, initialSubTab = 'audit' }) => {
  const { t } = useTranslation();
  const [activeSubTab, setActiveSubTab] = useState(initialSubTab);

  useEffect(() => {
    setActiveSubTab(initialSubTab);
  }, [initialSubTab]);

  return (
    <div className="space-y-4 font-cairo" dir={isRtl ? 'rtl' : 'ltr'}>
      <div className="flex flex-wrap gap-2 p-1 rounded-xl border border-appBorder-card w-fit backdrop-blur-md bg-dark-card/60">
        <button
          type="button"
          onClick={() => setActiveSubTab('audit')}
          className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-bold transition-all cursor-pointer ${
            activeSubTab === 'audit'
              ? 'bg-brandEmerald text-white shadow-lg'
              : 'text-appText-sub hover:text-appText-main'
          }`}
        >
          {t('logs.auditTabTitle', 'سجل العمليات والتعديلات')}
        </button>
        <button
          type="button"
          onClick={() => setActiveSubTab('activity')}
          className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-bold transition-all cursor-pointer ${
            activeSubTab === 'activity'
              ? 'bg-brandEmerald text-white shadow-lg'
              : 'text-appText-sub hover:text-appText-main'
          }`}
        >
          {t('logs.activityTabTitle', 'سجل الأنشطة العامة')}
        </button>
      </div>

      {activeSubTab === 'audit' ? (
        <RealtimeAudit session={session} userRole={userRole} />
      ) : (
        <ActivityAuditLogs session={session} userRole={userRole} isRtl={isRtl} />
      )}
    </div>
  );
};

export default function MainApp({ session, userRole, trialDaysLeft, isTrial = true, isActivated, onLogout }) {
  const { t, i18n } = useTranslation();
  const isRtl = i18n?.dir ? i18n.dir() === 'rtl' : true;
  const currentLang = i18n?.language || 'ar';

  const academyContext = useAcademy() || {};
  const { academy = null, academiesList = [], setAcademy = () => {} } = academyContext;
  const isMobile = useIsMobile(1024);

  const cachedAcademyId = typeof window !== 'undefined'
    ? (localStorage.getItem('active_academy_id') || localStorage.getItem('academy_id'))
    : null;

  const academyId = academy?.id || session?.user?.user_metadata?.academy_id || cachedAcademyId || null;
  const isAcademyActive = academy?.is_active ?? true;
  const userId = session?.user?.id || 'guest';
  const normalizedRole = (userRole || 'admin').toString().toLowerCase().trim();

  const tabStorageKey = useMemo(() => {
    return `smart_halaqa_tab:${userId}:${academyId || 'none'}:${normalizedRole}`;
  }, [userId, academyId, normalizedRole]);

  const halaqasHook = useHalaqas({ academyId }) || {};
  const {
    createHalaqa = async () => ({ success: false }),
    updateHalaqa = async () => ({ success: false }),
    toggleArchiveHalaqa = async () => ({ success: false }),
    filters = {},
    setFilters = () => {}
  } = halaqasHook;

  const getDefaultTabForRole = useCallback((role) => {
    const r = (role || 'admin').toString().toLowerCase().trim();
    switch (r) {
      case 'super_admin':
      case 'admin':
        return 'dashboard';
      case 'teacher':
        return 'halaqas';
      case 'student':
        return 'interactive_quran';
      case 'parent':
        return 'parents';
      default:
        return 'dashboard';
    }
  }, []);

  const readTabForContext = useCallback((storageKey, role) => {
    if (typeof window !== 'undefined') {
      try {
        localStorage.removeItem('smart_halaqa_tab');
        const savedTab = localStorage.getItem(storageKey);
        if (savedTab) return savedTab;
      } catch {
        // Ignored
      }
    }
    return getDefaultTabForRole(role);
  }, [getDefaultTabForRole]);

  const [activeTab, setActiveTab] = useState(() => readTabForContext(tabStorageKey, normalizedRole));

  const [selectedHalaqaId, setSelectedHalaqaId] = useState(null);
  const prevContextKeyRef = useRef(tabStorageKey);

  useEffect(() => {
    if (prevContextKeyRef.current !== tabStorageKey) {
      prevContextKeyRef.current = tabStorageKey;
      setSelectedHalaqaId(null);
      setActiveTab(readTabForContext(tabStorageKey, normalizedRole));
    }
  }, [tabStorageKey, normalizedRole, readTabForContext]);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem(tabStorageKey, activeTab);
      } catch {
        // Ignored
      }
    }
  }, [tabStorageKey, activeTab]);

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [students, setStudents] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [halaqas, setHalaqas] = useState([]);
  const [completedExamsCount, setCompletedExamsCount] = useState(0);
  const [loadingData, setLoadingData] = useState(true);

  const isPlatformAdmin = userRole === ROLES.SUPER_ADMIN || userRole === 'super_admin';
  const [currency, setCurrency] = useState(academy?.currency || (isPlatformAdmin ? "EGP" : "USD"));
  const [timezone, setTimezone] = useState(academy?.timezone || (isPlatformAdmin ? "Africa/Cairo" : "UTC"));
  const [countryCode, setCountryCode] = useState(academy?.country_code || (isPlatformAdmin ? "EG" : "US"));
  const [academyTime, setAcademyTime] = useState("");

  const fetchedAcademyIdRef = useRef(null);
  const isFetchingRef = useRef(false);

  const numberFormatter = useMemo(() => {
    try {
      return new Intl.NumberFormat(currentLang, { useGrouping: true });
    } catch (e) {
      return new Intl.NumberFormat('ar', { useGrouping: true });
    }
  }, [currentLang]);

  useEffect(() => {
    if (!isMobile) {
      setSidebarOpen(false);
    }
  }, [isMobile]);

  const handleTabChange = useCallback((tab) => {
    setActiveTab(tab);
    if (isMobile) {
      setSidebarOpen(false);
    }
  }, [isMobile]);

  const updateAcademyTime = useCallback(() => {
    try {
      const formatter = new Intl.DateTimeFormat(currentLang, {
        timeZone: timezone || 'UTC',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true
      });
      setAcademyTime(formatter.format(new Date()));
    } catch (e) {
      setAcademyTime(new Date().toLocaleTimeString());
    }
  }, [timezone, currentLang]);

  useEffect(() => {
    updateAcademyTime();
    const interval = setInterval(updateAcademyTime, 10000);
    return () => clearInterval(interval);
  }, [updateAcademyTime]);

  const handleTimezoneUpdate = useCallback((newTimezone) => {
    if (newTimezone) {
      setTimezone(newTimezone);
    }
  }, []);

  const fetchSubResources = useCallback(async (targetAcademyId, forceRefresh = false) => {
    if (!targetAcademyId) {
      setLoadingData(false);
      return;
    }
    if (!forceRefresh) {
      if (fetchedAcademyIdRef.current === targetAcademyId || isFetchingRef.current) {
        setLoadingData(false);
        return;
      }
    }
    isFetchingRef.current = true;

    if (!fetchedAcademyIdRef.current) {
      setLoadingData(true);
    }

    try {
      const { data: rels } = await supabase
        .from('academy_teachers')
        .select('teacher_id')
        .eq('academy_id', targetAcademyId);

      const teacherIds = rels?.map(r => r.teacher_id).filter(Boolean) || [];

      const [studentsRes, examsRes, teachersRes, halaqasRes] = await Promise.allSettled([
        supabase.from('students').select('*').eq('academy_id', targetAcademyId),
        supabase.from('exams').select('*', { count: 'exact', head: true }).eq('academy_id', targetAcademyId),
        teacherIds.length > 0
          ? supabase.from('teachers').select('*').in('id', teacherIds)
          : Promise.resolve({ data: [] }),
        supabase.from('halaqas').select('*').eq('academy_id', targetAcademyId)
      ]);

      setStudents(studentsRes.status === 'fulfilled' ? studentsRes.value.data || [] : []);
      setCompletedExamsCount(examsRes.status === 'fulfilled' ? examsRes.value.count ?? 0 : 0);
      setTeachers(teachersRes.status === 'fulfilled' ? teachersRes.value.data || [] : []);
      setHalaqas(halaqasRes.status === 'fulfilled' ? halaqasRes.value.data || [] : []);
      fetchedAcademyIdRef.current = targetAcademyId;
    } catch (error) {
      console.error("Error fetching sub-resources:", error);
    } finally {
      isFetchingRef.current = false;
      setLoadingData(false);
    }
  }, []);

  useEffect(() => {
    if (academy) {
      if (academy.currency) setCurrency(academy.currency);
      if (academy.timezone) setTimezone(academy.timezone);
      if (academy.country_code) setCountryCode(academy.country_code);
    }

    const safetyTimer = setTimeout(() => {
      setLoadingData(false);
    }, 1500);

    if (academyId) {
      fetchSubResources(academyId);
    } else {
      setLoadingData(false);
    }

    return () => clearTimeout(safetyTimer);
  }, [academyId, academy?.currency, academy?.timezone, academy?.country_code, fetchSubResources]);

  const handleSwitchAcademy = useCallback((newAcademyId) => {
    if (!newAcademyId || newAcademyId === academyId) return;
    const target = academiesList.find(a => a.id === newAcademyId);
    if (target) {
      fetchedAcademyIdRef.current = null;
      setAcademy(target);
    }
  }, [academyId, academiesList, setAcademy]);

  const handleDeleteStudent = useCallback(async (studentId) => {
    try {
      const { error } = await supabase
        .from('students')
        .delete()
        .eq('id', studentId);
      if (error) throw error;
      setStudents(prev => prev.filter(s => s.id !== studentId));
      return { success: true };
    } catch (error) {
      console.error("🚨 Error deleting student:", error);
      return { success: false, error: error.message };
    }
  }, []);

  if (!loadingData && !isPlatformAdmin && isAcademyActive === false) {
    return (
      <BlockedView
        academy={academy}
        onLogout={onLogout}
        isRtl={isRtl}
      />
    );
  }

  const enrichedHalaqas = useMemo(() => {
    if (!Array.isArray(halaqas)) return [];
    const unassignedLabel = t('halaqa.unassigned', 'غير معين');
    return halaqas.map(h => {
      const teacher = Array.isArray(teachers) ? teachers.find(t => t.id === h.teacher_id) : null;
      return {
        ...h,
        teacher_name: teacher ? formatLocalizedText(teacher.name, currentLang) : (h.teacher_name || unassignedLabel)
      };
    });
  }, [halaqas, teachers, currentLang, t]);

  const preloadedDashboardData = useMemo(() => {
    const rawAcademyName = academy?.name;
    const resolvedName = formatLocalizedText(rawAcademyName, currentLang) || t('common.academy', 'الأكاديمية');
    const globalAdminLabel = t('dashboard.global_admin', 'إدارة المنصة العامة');
    return {
      academyName: isPlatformAdmin
        ? globalAdminLabel
        : resolvedName,
      role: userRole || 'staff',
      is_activated: isAcademyActive,
      stats: {
        students: Array.isArray(students) ? students.length : 0,
        pending: Array.isArray(students) ? students.filter(s => s?.payment_status === 'unpaid' || s?.payment_status === 'pending').length : 0,
        activeHalagas: Array.isArray(halaqas) ? halaqas.filter(h => !h?.is_archived).length : 0,
        completedExams: completedExamsCount || 0
      }
    };
  }, [isPlatformAdmin, academy?.name, currentLang, userRole, isAcademyActive, students, halaqas, completedExamsCount, t]);

  const renderActiveTabContent = () => {
    const role = (userRole || 'admin').toString().toLowerCase().trim();
    const isAdmin = role === 'admin' || role === 'super_admin';
    const isTeacher = role === 'teacher' || isAdmin;
    const isParent = role === 'parent' || isAdmin;

    switch (activeTab) {
      case 'interactive_quran':
        return (
          <QuranAndAiRecitationHub
            academyId={academyId}
            students={students}
            session={session}
            userRole={userRole}
            isRtl={isRtl}
            countryCode={countryCode}
          />
        );
      case 'gamification':
      case 'gamification-streaks':
      case 'achievements':
      case 'rewards':
        return <GamificationStreaks academyId={academyId} isRtl={isRtl} initialTab="leaderboard" />;
      case 'streaks':
        return <GamificationStreaks academyId={academyId} isRtl={isRtl} initialTab="streaks" />;
      case 'badges':
        return <GamificationStreaks academyId={academyId} isRtl={isRtl} initialTab="badges" />;
      case 'dashboard':
        return isAdmin
          ? <Dashboard session={session} setActiveTab={handleTabChange} preloadedDashboardData={preloadedDashboardData} currency={currency} isActivated={isAcademyActive} />
          : (
            <QuranAndAiRecitationHub
              academyId={academyId}
              students={students}
              session={session}
              userRole={userRole}
              isRtl={isRtl}
              countryCode={countryCode}
            />
          );
      case 'subscriptions':
      case 'upgrade':
        return isAdmin
          ? <SubscriptionPage session={session} academyId={academyId} onBack={() => handleTabChange('dashboard')} />
          : (
            <QuranAndAiRecitationHub
              academyId={academyId}
              students={students}
              session={session}
              userRole={userRole}
              isRtl={isRtl}
              countryCode={countryCode}
            />
          );
      case 'payments':
      case 'finance':
        return isAdmin
          ? <Payments students={students} academyId={academyId} currency={currency} />
          : (
            <QuranAndAiRecitationHub
              academyId={academyId}
              students={students}
              session={session}
              userRole={userRole}
              isRtl={isRtl}
              countryCode={countryCode}
            />
          );
      case 'settings':
        return isAdmin ? (
          <Settings
            academyId={academyId}
            session={session}
            currentCurrency={currency}
            currentTimezone={timezone}
            currentCountryCode={countryCode}
            onCurrencyChange={(c) => setCurrency(c)}
            onTimezoneChange={handleTimezoneUpdate}
          />
        ) : (
          <QuranAndAiRecitationHub
            academyId={academyId}
            students={students}
            session={session}
            userRole={userRole}
            isRtl={isRtl}
            countryCode={countryCode}
          />
        );
      case 'realtime-audit':
      case 'audit_logs':
        return isAdmin ? (
          <LogsAndAuditHub
            session={session}
            userRole={userRole}
            isRtl={isRtl}
            initialSubTab="audit"
          />
        ) : (
          <QuranAndAiRecitationHub
            academyId={academyId}
            students={students}
            session={session}
            userRole={userRole}
            isRtl={isRtl}
            countryCode={countryCode}
          />
        );
      case 'activity-logs':
      case 'activity_logs':
        return isAdmin ? (
          <LogsAndAuditHub
            session={session}
            userRole={userRole}
            isRtl={isRtl}
            initialSubTab="activity"
          />
        ) : (
          <QuranAndAiRecitationHub
            academyId={academyId}
            students={students}
            session={session}
            userRole={userRole}
            isRtl={isRtl}
            countryCode={countryCode}
          />
        );
      case 'teachers':
        return isAdmin ? (
          <Teachers
            teachers={teachers}
            setTeachers={setTeachers}
            academyId={academyId}
            halaqas={enrichedHalaqas}
            onRefresh={() => fetchSubResources(academyId, true)}
            t={t}
            isRtl={isRtl}
          />
        ) : (
          <QuranAndAiRecitationHub
            academyId={academyId}
            students={students}
            session={session}
            userRole={userRole}
            isRtl={isRtl}
            countryCode={countryCode}
          />
        );

      case 'halaqas':
      case 'active-halaqas':
      case 'classes':
        return isTeacher ? (
          <HalaqasManager
            halaqas={enrichedHalaqas}
            teachers={teachers}
            students={students}
            academyId={academyId}
            filters={filters}
            setFilters={setFilters}
            isLoading={false}
            onRefresh={() => fetchSubResources(academyId, true)}
            error={null}
            isRtl={isRtl}
            isMobile={isMobile}
            onCreateHalaqa={async (data) => {
              const resolvedAcademyId = data?.academy_id || data?.academyId || academyId || session?.user?.user_metadata?.academy_id;

              if (!resolvedAcademyId) {
                console.error("🚨 Missing Academy ID in Create Halaqa:", { data, academyId, metadata: session?.user?.user_metadata });
                alert('خطأ: لم يتم التعرف على معرف الأكاديمية النشطة. يرجى إعادة اختيار الأكاديمية أو تنشيط الصفحة.');
                return { success: false, error: 'معرف الأكاديمية غير صالح أو مفقود' };
              }

              const res = await createHalaqa({
                ...data,
                academy_id: resolvedAcademyId,
                academyId: resolvedAcademyId
              });

              if (res && res.success !== false) {
                fetchSubResources(academyId, true);
              }
              return res;
            }}
            onUpdateHalaqa={async (data) => {
              const res = await updateHalaqa(data);
              if (res && res.success !== false) {
                fetchSubResources(academyId, true);
              }
              return res;
            }}
            onToggleArchiveHalaqa={async (halaqaId, currentArchived) => {
              const res = await toggleArchiveHalaqa(halaqaId, currentArchived);
              if (res && res.success !== false) {
                setHalaqas(prev =>
                  prev.map(h =>
                    h.id === halaqaId ? { ...h, is_archived: !currentArchived } : h
                  )
                );
              }
              return res;
            }}
            onNavigateToAttendance={(halaqaId) => {
              setSelectedHalaqaId(halaqaId);
              handleTabChange('attendance');
            }}
          />
        ) : (
          <QuranAndAiRecitationHub
            academyId={academyId}
            students={students}
            session={session}
            userRole={userRole}
            isRtl={isRtl}
            countryCode={countryCode}
          />
        );

      case 'attendance':
        return isTeacher ? (
          <Attendance
            students={students}
            academyId={academyId}
            timezone={timezone}
            halaqas={enrichedHalaqas}
            selectedHalaqaId={selectedHalaqaId}
          />
        ) : (
          <QuranAndAiRecitationHub
            academyId={academyId}
            students={students}
            session={session}
            userRole={userRole}
            isRtl={isRtl}
            countryCode={countryCode}
          />
        );
      case 'exams':
        return isTeacher ? (
          <Exams students={students} academyId={academyId} />
        ) : (
          <QuranAndAiRecitationHub
            academyId={academyId}
            students={students}
            session={session}
            userRole={userRole}
            isRtl={isRtl}
            countryCode={countryCode}
          />
        );
      case 'curriculum':
      case 'curricula':
      case 'curricula-islamic-studies':
      case 'curricula_islamic_studies':
        return isTeacher ? (
          <Curriculum
            academyId={academyId}
            students={students}
            halaqas={halaqas}
            isRtl={isRtl}
          />
        ) : (
          <QuranAndAiRecitationHub
            academyId={academyId}
            students={students}
            session={session}
            userRole={userRole}
            isRtl={isRtl}
            countryCode={countryCode}
          />
        );

      case 'students':
      case 'student-profile':
      case 'students-management':
        return isTeacher ? (
          <Students
            students={students}
            setStudents={setStudents}
            academyId={academyId}
            halaqas={enrichedHalaqas}
            onDeleteStudent={handleDeleteStudent}
            onRefresh={() => fetchSubResources(academyId, true)}
          />
        ) : (
          <QuranAndAiRecitationHub
            academyId={academyId}
            students={students}
            session={session}
            userRole={userRole}
            isRtl={isRtl}
            countryCode={countryCode}
          />
        );

      case 'parents':
      case 'parents-guardians':
      case 'parents-management':
        return isParent ? (
          <Parents
            academyId={academyId}
            students={students}
            isRtl={isRtl}
          />
        ) : (
          <QuranAndAiRecitationHub
            academyId={academyId}
            students={students}
            session={session}
            userRole={userRole}
            isRtl={isRtl}
            countryCode={countryCode}
          />
        );
      case 'documents':
      case 'student-documents':
      case 'documents-files':
        return (
          <StudentDocuments
            academyId={academyId}
            students={students}
            teachers={teachers}
            isRtl={isRtl}
          />
        );
      case 'communications-reports':
      case 'notifications_reports':
      case 'reports':
        return <CommunicationsAndReportsHub academyId={academyId} isRtl={isRtl} students={students} countryCode={countryCode} />;
      case 'referrals':
      case 'affiliate-rewards':
        return <AffiliateRewards academyId={academyId} currency={currency} isRtl={isRtl} currentLang={currentLang} />;
      default:
        return isAdmin
          ? <Dashboard session={session} setActiveTab={handleTabChange} preloadedDashboardData={preloadedDashboardData} currency={currency} isActivated={isAcademyActive} />
          : (
            <QuranAndAiRecitationHub
              academyId={academyId}
              students={students}
              session={session}
              userRole={userRole}
              isRtl={isRtl}
              countryCode={countryCode}
            />
          );
    }
  };

  return (
    <div
      className={`relative flex w-full select-none bg-transparent text-appText-main font-cairo ${
        isMobile ? 'min-h-screen overflow-x-hidden' : 'h-dvh overflow-hidden'
      }`}
      dir={isRtl ? 'rtl' : 'ltr'}
    >
      <OriginalEmeraldBackground />
      {isMobile && sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          onTouchMove={(e) => e.preventDefault()}
          className="fixed inset-0 bg-dark-bg/80 backdrop-blur-sm z-40 transition-opacity duration-300"
        />
      )}
      <Sidebar
        currentAcademyId={academyId}
        academy={academy}
        onSwitchAcademy={handleSwitchAcademy}
        activeTab={activeTab}
        setActiveTab={handleTabChange}
        sidebarOpen={sidebarOpen}
        setSidebarOpen={setSidebarOpen}
        isMobile={isMobile}
        isRtl={isRtl}
        t={t}
        userRole={userRole}
        trialDaysLeft={trialDaysLeft}
        isTrial={isTrial}
        accountActivated={isAcademyActive}
        numberFormatter={numberFormatter}
        timezone={timezone}
        academyTime={academyTime}
      />
      <div
        className={`flex flex-col flex-1 min-w-0 w-full relative z-10 ${
          isMobile ? 'min-h-screen overflow-x-hidden' : 'h-full min-h-0 overflow-hidden'
        }`}
      >
        <Header
          sidebarOpen={sidebarOpen}
          setSidebarOpen={setSidebarOpen}
          toggleSidebar={() => setSidebarOpen(!sidebarOpen)}
          isMobile={isMobile}
          isRtl={isRtl}
          t={t}
          currency={currency}
          setCurrency={setCurrency}
          countryCode={countryCode}
          i18n={i18n}
          activeTab={activeTab}
          setActiveTab={handleTabChange}
          userData={{
            name: session?.user?.user_metadata?.full_name || session?.user?.email || "",
            avatar: session?.user?.user_metadata?.avatar_url || ""
          }}
        />
        <main
          className={`flex-1 min-h-0 w-full max-w-7xl mx-auto box-border overflow-y-auto ${
            isMobile ? 'px-3 sm:px-5 py-3 pb-20' : 'px-4 sm:px-6 py-4 pb-6'
          }`}
        >
          <Suspense fallback={<PageSkeleton />}>
            {loadingData ? <PageSkeleton /> : renderActiveTabContent()}
          </Suspense>
        </main>
      </div>
      <BottomNav
        activeTab={activeTab}
        setActiveTab={handleTabChange}
        setSidebarOpen={setSidebarOpen}
        isRtl={isRtl}
      />
    </div>
  );
}
