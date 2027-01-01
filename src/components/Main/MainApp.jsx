/* src/components/Main/MainApp.jsx */
import React, { useState, useEffect, useRef, useMemo, useCallback, lazy, Suspense } from "react";
import { useTranslation } from 'react-i18next';
import { AlertOctagon, MessageCircle, LogOut, ArrowRight, ArrowLeft, ShieldCheck } from 'lucide-react';
import useIsMobile from '@/hooks/useIsMobile';
import useBadgesAndStreaks, { getLocalizedName } from '@/hooks/useBadgesAndStreaks';
import { supabase } from '@/lib/supabase';
import { useAcademy } from '@/context/AcademyContext';
import { useHalaqas } from '@/hooks/useHalaqas';
import { ROLES, sanitizeRole, isSuperAdmin, isAdmin as checkIsAdmin } from '@/constants/roles';
import { UI } from '@/theme/styles.js';
import { PageSkeleton } from '@/components/UI/Skeleton';
import Sidebar from '@/components/Sidebar/Sidebar';
import BottomNav from '@/components/Sidebar/BottomNav';
import Header from '@/components/Header/Header';
import Dashboard from '@/components/Dashboard/Dashboard';
import SubscriptionPage from '@/components/SaaS/SubscriptionPage';
import AffiliateRewards from '@/components/SaaS/AffiliateRewards';

const SUPPORTED_LANGUAGES = new Set(['ar', 'en', 'fr', 'tr', 'ur', 'id']);

const resolveNeutralLocale = (lang) => {
  const base = String(lang || 'ar').split('-')[0].toLowerCase();
  return SUPPORTED_LANGUAGES.has(base) ? base : 'ar';
};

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

const RoleWelcomeBanner = ({ role, onContinue, isRtl }) => {
  const { t } = useTranslation();
  const cleanRole = sanitizeRole(role) || ROLES.STUDENT;

  const config = {
    [ROLES.TEACHER]: {
      title: t('welcome.teacherTitle', 'أهلاً بك أيها المعلم'),
      subtitle: t('welcome.teacherDesc', 'جاهز لبدء حلقات اليوم ورصد الحضور والتسميع؟'),
      cta: t('welcome.teacherCta', 'الدخول إلى الحلقات'),
      targetTab: 'halaqas'
    },
    [ROLES.STUDENT]: {
      title: t('welcome.studentTitle', 'أهلاً بك أيها الطالب'),
      subtitle: t('welcome.studentDesc', 'تابع وردك اليومي، المصحف التفاعلي، واستمرارك في الحفظ.'),
      cta: t('welcome.studentCta', 'فتح المصحف والتسميع'),
      targetTab: 'interactive_quran'
    },
    [ROLES.PARENT]: {
      title: t('welcome.parentTitle', 'أهلاً بك ولي الأمر'),
      subtitle: t('welcome.parentDesc', 'تابع حضور الأبناء، التسميع، والتقارير أولاً بأول.'),
      cta: t('welcome.parentCta', 'متابعة الأبناء'),
      targetTab: 'parents'
    },
    [ROLES.MANAGER]: {
      title: t('welcome.managerTitle', 'أهلاً بك مدير الفرع'),
      subtitle: t('welcome.managerDesc', 'متابعة الحلقات والطلاب والتشغيل اليومي للفرع.'),
      cta: t('welcome.managerCta', 'فتح لوحة التحكم'),
      targetTab: 'dashboard'
    },
    [ROLES.ADMIN]: {
      title: t('welcome.adminTitle', 'أهلاً بك مدير الأكاديمية'),
      subtitle: t('welcome.adminDesc', 'إدارة الأكاديمية، الفرق، الاشتراكات، ومؤشرات الأداء.'),
      cta: t('welcome.adminCta', 'فتح لوحة التحكم'),
      targetTab: 'dashboard'
    },
    [ROLES.SUPER_ADMIN]: {
      title: t('welcome.superAdminTitle', 'أهلاً بك المشرف العام'),
      subtitle: t('welcome.superAdminDesc', 'إشراف شامل على المنظومة والأكاديميات.'),
      cta: t('welcome.superAdminCta', 'فتح لوحة التحكم'),
      targetTab: 'dashboard'
    }
  };

  const current = config[cleanRole] || config[ROLES.STUDENT];

  return (
    <div className={`${UI.card} p-5 sm:p-6 space-y-4 text-start`} dir={isRtl ? 'rtl' : 'ltr'}>
      <div className="space-y-1">
        <h2 className={UI.title}>{current.title}</h2>
        <p className={UI.subtitle}>{current.subtitle}</p>
      </div>
      <button
        type="button"
        onClick={() => onContinue(current.targetTab)}
        className={`${UI.btnPrimary} w-full sm:w-auto px-5 py-2.5 text-xs sm:text-sm font-bold`}
      >
        {current.cta}
      </button>
    </div>
  );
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
    <div className="min-h-screen flex items-center justify-center p-4 relative z-10 bg-dark-bg font-cairo" dir={isRtl ? 'rtl' : 'ltr'}>
      <div className="max-w-md w-full card-surface border border-semantic-danger/30 rounded-2xl p-6 text-center shadow-main space-y-5">
        <div className="w-16 h-16 rounded-full flex items-center justify-center mx-auto bg-semantic-dangerBg text-semantic-danger">
          <AlertOctagon size={36} />
        </div>
        <div>
          <h2 className={UI.title}>
            {t('blocked_view.title', 'تم تعليق حساب الأكاديمية')}
          </h2>
          <p className="text-sm font-semibold text-semantic-danger mt-1">{academyName}</p>
        </div>
        <div className="bg-semantic-surfaceInput border border-semantic-borderCard p-4 rounded-xl text-xs leading-relaxed text-start text-semantic-textSecondary">
          {blockReason}
        </div>
        <div className="space-y-2 pt-2">
          <button
            type="button"
            onClick={handleSupportContact}
            className="w-full border-0 py-3 rounded-xl font-bold text-xs cursor-pointer flex items-center justify-center gap-2 transition-colors bg-semantic-success hover:bg-brandEmerald-dark text-semantic-textPrimary"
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
      console.error("Lazy Load Error:", error);
      return {
        default: () => (
          <div className="p-4 text-semantic-danger text-center font-semibold font-cairo">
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
const Curriculum = safeLazy(() => import('@/components/Curriculum/CurriculumManagement.jsx'));
const CertificatesPage = safeLazy(() => import('@/components/Certificates/CertificatesPage.jsx'));
const StudentDocuments = safeLazy(() => import('@/components/Student/StudentDocuments.jsx'));

const LogsAndAuditHub = ({ session, userRole, isRtl, initialSubTab = 'audit' }) => {
  const { t } = useTranslation();
  const [activeSubTab, setActiveSubTab] = useState(initialSubTab);

  useEffect(() => {
    setActiveSubTab(initialSubTab);
  }, [initialSubTab]);

  return (
    <div className="space-y-4 font-cairo" dir={isRtl ? 'rtl' : 'ltr'}>
      <div className={`${UI.segmentedTabs} w-fit p-1 rounded-xl border border-semantic-borderCard backdrop-blur-md bg-semantic-surfaceCard/60`}>
        <button
          type="button"
          onClick={() => setActiveSubTab('audit')}
          className={`${UI.segmentedTab} ${
            activeSubTab === 'audit'
              ? 'bg-semantic-actionPrimary text-semantic-textPrimary shadow-main'
              : 'text-semantic-textSecondary hover:text-semantic-textPrimary'
          }`}
        >
          {t('logs.auditTabTitle', 'سجل العمليات والتعديلات')}
        </button>
        <button
          type="button"
          onClick={() => setActiveSubTab('activity')}
          className={`${UI.segmentedTab} ${
            activeSubTab === 'activity'
              ? 'bg-semantic-actionPrimary text-semantic-textPrimary shadow-main'
              : 'text-semantic-textSecondary hover:text-semantic-textPrimary'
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

export default function MainApp({ session, userRole, routeTab = null, trialDaysLeft, isTrial: isTrialProp, isActivated, onLogout }) {
  const { t, i18n } = useTranslation();
  const isRtl = i18n?.dir ? i18n.dir() === 'rtl' : true;
  const currentLang = i18n?.language || 'ar';

  const academyContext = useAcademy() || {};
  const {
    academy = null,
    academiesList = [],
    setAcademy = () => {},
    isImpersonatingAcademy = false,
  } = academyContext;
  const isMobile = useIsMobile(1024);

  const normalizedRole = sanitizeRole(userRole) || ROLES.ADMIN;
  const isPlatformAdmin = isSuperAdmin(normalizedRole);

  const cachedAcademyId = typeof window !== 'undefined'
    ? (localStorage.getItem('active_academy_id') || localStorage.getItem('academy_id'))
    : null;

  const academyId = isPlatformAdmin
    ? (academy?.id || null)
    : (academy?.id || session?.user?.user_metadata?.academy_id || cachedAcademyId || null);

  const isAcademyActive = isActivated ?? academy?.is_active ?? true;
  const userId = session?.user?.id || 'guest';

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
    const cleanRole = sanitizeRole(role) || ROLES.ADMIN;
    switch (cleanRole) {
      case ROLES.SUPER_ADMIN:
      case ROLES.ADMIN:
      case ROLES.MANAGER:
        return 'dashboard';
      case ROLES.TEACHER:
        return 'halaqas';
      case ROLES.STUDENT:
        return 'interactive_quran';
      case ROLES.PARENT:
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

  const [activeTab, setActiveTab] = useState(() => routeTab || readTabForContext(tabStorageKey, normalizedRole));

  const [selectedHalaqaId, setSelectedHalaqaId] = useState(null);
  const [selectedGamificationStudentId, setSelectedGamificationStudentId] = useState(null);
  const prevContextKeyRef = useRef(tabStorageKey);
  const prevRouteTabRef = useRef(routeTab);

  useEffect(() => {
    if (prevContextKeyRef.current !== tabStorageKey) {
      prevContextKeyRef.current = tabStorageKey;
      setSelectedHalaqaId(null);
      setSelectedGamificationStudentId(null);
      setActiveTab(routeTab || readTabForContext(tabStorageKey, normalizedRole));
    }
  }, [tabStorageKey, normalizedRole, routeTab, readTabForContext]);

  useEffect(() => {
    if (routeTab && routeTab !== prevRouteTabRef.current) {
      prevRouteTabRef.current = routeTab;
      setActiveTab(routeTab);
    } else if (!routeTab) {
      prevRouteTabRef.current = null;
    }
  }, [routeTab]);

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
  const [parentRecordId, setParentRecordId] = useState(null);

  const [resolvedIsTrial, setResolvedIsTrial] = useState(
    typeof isTrialProp === 'boolean' ? isTrialProp : false
  );

  useEffect(() => {
    if (typeof isTrialProp === 'boolean') {
      setResolvedIsTrial(isTrialProp);
      return;
    }

    if (!academyId) {
      setResolvedIsTrial(false);
      return;
    }

    let cancelled = false;

    (async () => {
      try {
        const { data, error } = await supabase
          .from('subscriptions')
          .select('status, plan_duration, trial_ends_at, expires_at')
          .eq('academy_id', academyId)
          .order('created_at', { ascending: false })
          .limit(1)
          .maybeSingle();

        if (cancelled) return;

        if (error || !data) {
          setResolvedIsTrial(false);
          return;
        }

        const now = Date.now();
        const expiresAtMs = data.expires_at ? new Date(data.expires_at).getTime() : null;
        const trialEndsAtMs = data.trial_ends_at ? new Date(data.trial_ends_at).getTime() : null;

        const isActivePaid =
          data.status === 'active' &&
          data.plan_duration !== 'trial' &&
          (!expiresAtMs || expiresAtMs > now);

        const isInTrial =
          !isActivePaid &&
          (data.status === 'trialing' ||
            data.plan_duration === 'trial' ||
            (trialEndsAtMs && trialEndsAtMs > now));

        setResolvedIsTrial(Boolean(isInTrial));
      } catch {
        if (!cancelled) {
          setResolvedIsTrial(false);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [academyId, isTrialProp]);

  const [currency, setCurrency] = useState(academy?.currency || (isPlatformAdmin ? "EGP" : "USD"));
  const [timezone, setTimezone] = useState(academy?.timezone || (isPlatformAdmin ? "Africa/Cairo" : "UTC"));
  const [countryCode, setCountryCode] = useState(academy?.country_code || (isPlatformAdmin ? "EG" : "US"));
  const [academyTime, setAcademyTime] = useState("");

  const fetchedAcademyIdRef = useRef(null);
  const isFetchingRef = useRef(false);

  const numberFormatter = useMemo(() => {
    const locale = resolveNeutralLocale(currentLang);
    try {
      return new Intl.NumberFormat(locale, { useGrouping: true, numberingSystem: 'latn' });
    } catch (e) {
      return new Intl.NumberFormat('ar', { useGrouping: true, numberingSystem: 'latn' });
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
    const locale = resolveNeutralLocale(currentLang);
    const now = new Date();
    try {
      const formatter = new Intl.DateTimeFormat(locale, {
        timeZone: timezone || 'UTC',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
        numberingSystem: 'latn'
      });
      setAcademyTime(formatter.format(now));
    } catch (e) {
      const fallbackFormatter = new Intl.DateTimeFormat(locale, {
        timeZone: 'UTC',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
        numberingSystem: 'latn'
      });
      setAcademyTime(fallbackFormatter.format(now));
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
      fetchedAcademyIdRef.current = null;
      setStudents([]);
      setTeachers([]);
      setHalaqas([]);
      setCompletedExamsCount(0);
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
    if (normalizedRole !== ROLES.PARENT || !academyId || !session?.user?.id) {
      setParentRecordId(null);
      return;
    }

    let cancelled = false;

    (async () => {
      try {
        const { data, error } = await supabase
          .from('parents')
          .select('id')
          .eq('profile_id', session.user.id)
          .eq('academy_id', academyId)
          .maybeSingle();

        if (cancelled) return;
        if (error) {
          console.error('Error fetching parent record:', error);
        }

        if (data?.id) {
          setParentRecordId(data.id);
          return;
        }

        const { data: linkedId, error: rpcError } = await supabase.rpc(
          'claim_parent_record'
        );

        if (cancelled) return;
        if (rpcError) {
          console.error('Error claiming parent record:', rpcError);
          setParentRecordId(null);
          return;
        }

        setParentRecordId(linkedId || null);
      } catch (err) {
        if (!cancelled) {
          console.error('Unexpected error resolving parent record:', err);
          setParentRecordId(null);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [normalizedRole, academyId, session?.user?.id]);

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
      fetchedAcademyIdRef.current = null;
      setStudents([]);
      setTeachers([]);
      setHalaqas([]);
      setCompletedExamsCount(0);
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

  const handleReturnToSuperAdmin = useCallback(() => {
    fetchedAcademyIdRef.current = null;
    setAcademy(null);
  }, [setAcademy]);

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
      console.error("Error deleting student:", error);
      return { success: false, error: error.message };
    }
  }, []);

  const isStudentRole = normalizedRole === ROLES.STUDENT;

  const currentStudentId = useMemo(() => {
    if (!isStudentRole || !session?.user?.id || !Array.isArray(students)) return null;
    const matched = students.find((s) => s?.user_id === session.user.id);
    return matched?.id || null;
  }, [isStudentRole, session?.user?.id, students]);

  const {
    academyBadges,
    topAchievers,
    studentStreak,
    studentBadges,
    loading: loadingGamification,
    error: gamificationError,
    fetchAcademyBadges,
    fetchTopAchievers,
    fetchStudentStreak,
    fetchStudentBadges,
  } = useBadgesAndStreaks(academyId);

  const isStaffGamificationViewer =
    checkIsAdmin(normalizedRole) ||
    isSuperAdmin(normalizedRole) ||
    normalizedRole === ROLES.MANAGER ||
    normalizedRole === ROLES.TEACHER;

  const gamificationStudentId = useMemo(() => {
    if (isStudentRole) return currentStudentId;
    if (normalizedRole === ROLES.PARENT && Array.isArray(students)) {
      const child = students.find((s) => s?.parent_id === parentRecordId);
      return child?.id || null;
    }
    if (isStaffGamificationViewer && Array.isArray(students) && students.length > 0) {
      if (selectedGamificationStudentId) {
        const exists = students.some((s) => s?.id === selectedGamificationStudentId);
        if (exists) return selectedGamificationStudentId;
      }
      return students[0]?.id || null;
    }
    return null;
  }, [
    isStudentRole,
    currentStudentId,
    normalizedRole,
    students,
    parentRecordId,
    isStaffGamificationViewer,
    selectedGamificationStudentId,
  ]);

  const refreshGamification = useCallback(() => {
    if (academyId) {
      fetchAcademyBadges();
      fetchTopAchievers(10);
    }
    if (gamificationStudentId) {
      fetchStudentStreak(gamificationStudentId);
      fetchStudentBadges(gamificationStudentId);
    }
  }, [
    academyId,
    gamificationStudentId,
    fetchAcademyBadges,
    fetchTopAchievers,
    fetchStudentStreak,
    fetchStudentBadges,
  ]);

  useEffect(() => {
    refreshGamification();
  }, [refreshGamification]);

  const formattedLeaderboard = useMemo(
    () =>
      (topAchievers || []).map((row) => ({
        ...row,
        full_name:
          row.full_name ||
          getLocalizedName(row.student_name, resolveNeutralLocale(currentLang)) ||
          t('gamification.student', 'طالب'),
      })),
    [topAchievers, currentLang, t]
  );

  const gamificationQuest = useMemo(
    () => ({
      description: t('gamification.defaultQuest', 'الالتزام بالتحفيظ طوال الأسبوع'),
      current: studentStreak?.current_streak || 0,
      target: 7,
      rewardPoints: 50,
    }),
    [studentStreak?.current_streak, t]
  );

  if (!loadingData && !isPlatformAdmin && academyId && isAcademyActive === false) {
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
      const studentCount = Array.isArray(students)
        ? students.filter(
            (s) =>
              s &&
              s.halaqa_id === h.id &&
              (!s.status || s.status === 'active' || s.status === 'Active')
          ).length
        : 0;
      return {
        ...h,
        teacher_name: teacher ? formatLocalizedText(teacher.name, currentLang) : (h.teacher_name || unassignedLabel),
        student_count: studentCount,
      };
    });
  }, [halaqas, teachers, students, currentLang, t]);

  const preloadedDashboardData = useMemo(() => {
    const rawAcademyName = academy?.name;
    const resolvedName = formatLocalizedText(rawAcademyName, currentLang) || t('common.academy', 'الأكاديمية');
    const globalAdminLabel = t('dashboard.global_admin', 'إدارة المنصة العامة');
    return {
      academyName: isPlatformAdmin && !isImpersonatingAcademy
        ? globalAdminLabel
        : resolvedName,
      role: normalizedRole || 'staff',
      is_activated: isAcademyActive,
      stats: {
        students: academyId && Array.isArray(students) ? students.length : 0,
        pending: academyId && Array.isArray(students) ? students.filter(s => s?.payment_status === 'unpaid' || s?.payment_status === 'pending').length : 0,
        activeHalagas: academyId && Array.isArray(halaqas) ? halaqas.filter(h => !h?.is_archived).length : 0,
        completedExams: academyId ? (completedExamsCount || 0) : 0
      }
    };
  }, [isPlatformAdmin, isImpersonatingAcademy, academy?.name, currentLang, normalizedRole, isAcademyActive, academyId, students, halaqas, completedExamsCount, t]);

  const renderGamificationSection = (initialTab) => (
    <GamificationStreaks
      academyId={academyId}
      isRtl={isRtl}
      initialTab={initialTab}
      badges={studentBadges}
      catalogBadges={academyBadges}
      quest={gamificationQuest}
      leaderboard={formattedLeaderboard}
      isLoading={loadingGamification}
      error={gamificationError}
      onRetry={refreshGamification}
    />
  );

  const renderActiveTabContent = () => {
    const isAdmin = checkIsAdmin(normalizedRole) || isSuperAdmin(normalizedRole);
    const isManagerRole = normalizedRole === ROLES.MANAGER;
    const isStaffOrAdmin = isAdmin || isManagerRole;
    const isTeacher = normalizedRole === ROLES.TEACHER || isStaffOrAdmin;
    const isParent = normalizedRole === ROLES.PARENT || isStaffOrAdmin;

    switch (activeTab) {
      case 'interactive_quran':
        return (
          <InteractiveQuran
            academyId={academyId}
            students={students}
            session={session}
            userRole={normalizedRole}
            isRtl={isRtl}
            countryCode={countryCode}
          />
        );
      case 'gamification':
      case 'gamification-streaks':
      case 'achievements':
      case 'rewards':
        return renderGamificationSection('leaderboard');
      case 'streaks':
        return renderGamificationSection('streaks');
      case 'badges':
        return renderGamificationSection('badges');
      case 'dashboard':
        return isStaffOrAdmin
          ? (
            <Dashboard
              session={session}
              userRole={normalizedRole}
              setActiveTab={handleTabChange}
              preloadedDashboardData={preloadedDashboardData}
              currency={currency}
              isActivated={isAcademyActive}
            />
          )
          : (
            <RoleWelcomeBanner
              role={normalizedRole}
              onContinue={handleTabChange}
              isRtl={isRtl}
            />
          );
      case 'subscriptions':
      case 'upgrade':
        return isAdmin
          ? <SubscriptionPage session={session} academyId={academyId} onBack={() => handleTabChange('dashboard')} />
          : (
            <InteractiveQuran
              academyId={academyId}
              students={students}
              session={session}
              userRole={normalizedRole}
              isRtl={isRtl}
              countryCode={countryCode}
            />
          );
      case 'payments':
      case 'finance':
        return isStaffOrAdmin
          ? (
            <Payments
              students={students}
              academyId={academyId}
              currency={currency}
              academyCurrency={currency}
              academyCountry={countryCode}
              academyName={preloadedDashboardData.academyName}
            />
          )
          : (
            <InteractiveQuran
              academyId={academyId}
              students={students}
              session={session}
              userRole={normalizedRole}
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
          <InteractiveQuran
            academyId={academyId}
            students={students}
            session={session}
            userRole={normalizedRole}
            isRtl={isRtl}
            countryCode={countryCode}
          />
        );
      case 'realtime-audit':
      case 'audit_logs':
        return isStaffOrAdmin ? (
          <LogsAndAuditHub
            session={session}
            userRole={normalizedRole}
            isRtl={isRtl}
            initialSubTab="audit"
          />
        ) : (
          <InteractiveQuran
            academyId={academyId}
            students={students}
            session={session}
            userRole={normalizedRole}
            isRtl={isRtl}
            countryCode={countryCode}
          />
        );
      case 'activity-logs':
      case 'activity_logs':
        return isStaffOrAdmin ? (
          <LogsAndAuditHub
            session={session}
            userRole={normalizedRole}
            isRtl={isRtl}
            initialSubTab="activity"
          />
        ) : (
          <InteractiveQuran
            academyId={academyId}
            students={students}
            session={session}
            userRole={normalizedRole}
            isRtl={isRtl}
            countryCode={countryCode}
          />
        );
      case 'teachers':
        return isStaffOrAdmin ? (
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
          <InteractiveQuran
            academyId={academyId}
            students={students}
            session={session}
            userRole={normalizedRole}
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
                console.error("Missing Academy ID in Create Halaqa:", { data, academyId, metadata: session?.user?.user_metadata });
                alert(t('halaqa.missing_academy_error', 'خطأ: لم يتم التعرف على معرف الأكاديمية النشطة. يرجى إعادة اختيار الأكاديمية أو تنشيط الصفحة.'));
                return { success: false, error: t('halaqa.invalid_academy_id', 'معرف الأكاديمية غير صالح أو مفقود') };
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
          <InteractiveQuran
            academyId={academyId}
            students={students}
            session={session}
            userRole={normalizedRole}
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
            session={session}
            userRole={normalizedRole}
          />
        ) : (
          <InteractiveQuran
            academyId={academyId}
            students={students}
            session={session}
            userRole={normalizedRole}
            isRtl={isRtl}
            countryCode={countryCode}
          />
        );
      case 'exams':
        return isTeacher ? (
          <Exams students={students} academyId={academyId} />
        ) : (
          <InteractiveQuran
            academyId={academyId}
            students={students}
            session={session}
            userRole={normalizedRole}
            isRtl={isRtl}
            countryCode={countryCode}
          />
        );
      case 'curriculum':
      case 'curricula':
      case 'curricula-islamic-studies':
      case 'curricula_islamic_studies': {
        const isParentRole = normalizedRole === ROLES.PARENT;
        const parentStudentIds =
          isParentRole && parentRecordId && Array.isArray(students)
            ? students
                .filter((s) => s && s.parent_id === parentRecordId)
                .map((s) => s.id)
                .filter(Boolean)
            : [];

        return isTeacher || isStudentRole || isParentRole ? (
          <Curriculum
            academyId={academyId}
            studentId={isStudentRole ? currentStudentId : null}
            parentStudentIds={parentStudentIds}
            isStudentView={isStudentRole}
            isReadOnly={isParentRole}
            students={students}
            halaqas={halaqas}
            isRtl={isRtl}
          />
        ) : (
          <InteractiveQuran
            academyId={academyId}
            students={students}
            session={session}
            userRole={normalizedRole}
            isRtl={isRtl}
            countryCode={countryCode}
          />
        );
      }
      case 'certificates':
        return isTeacher || isStudentRole ? (
          <CertificatesPage />
        ) : (
          <InteractiveQuran
            academyId={academyId}
            students={students}
            session={session}
            userRole={normalizedRole}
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
            userRole={normalizedRole}
            onDeleteStudent={handleDeleteStudent}
            onRefresh={() => fetchSubResources(academyId, true)}
          />
        ) : (
          <InteractiveQuran
            academyId={academyId}
            students={students}
            session={session}
            userRole={normalizedRole}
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
            userRole={normalizedRole}
            session={session}
          />
        ) : (
          <InteractiveQuran
            academyId={academyId}
            students={students}
            session={session}
            userRole={normalizedRole}
            isRtl={isRtl}
            countryCode={countryCode}
          />
        );
      case 'documents':
      case 'student-documents':
      case 'documents-files':
        return isStaffOrAdmin ? (
          <StudentDocuments
            academyId={academyId}
            students={students}
            teachers={teachers}
            isRtl={isRtl}
          />
        ) : (
          <InteractiveQuran
            academyId={academyId}
            students={students}
            session={session}
            userRole={normalizedRole}
            isRtl={isRtl}
            countryCode={countryCode}
          />
        );
      case 'communication':
      case 'communications-reports':
      case 'notifications_reports':
        return isStaffOrAdmin ? (
          <CommunicationHub academyId={academyId} isRtl={isRtl} />
        ) : (
          <InteractiveQuran
            academyId={academyId}
            students={students}
            session={session}
            userRole={normalizedRole}
            isRtl={isRtl}
            countryCode={countryCode}
          />
        );
      case 'reports':
        return isStaffOrAdmin ? (
          <Reports
            students={students}
            halaqas={enrichedHalaqas}
            academyId={academyId}
            countryCode={countryCode}
            calendarType={academy?.calendar_type || 'gregorian'}
          />
        ) : (
          <InteractiveQuran
            academyId={academyId}
            students={students}
            session={session}
            userRole={normalizedRole}
            isRtl={isRtl}
            countryCode={countryCode}
          />
        );
      case 'referrals':
      case 'affiliate-rewards':
        return isStaffOrAdmin ? (
          <AffiliateRewards
            academyId={academyId}
            currency={currency}
            isRtl={isRtl}
            currentLang={currentLang}
          />
        ) : (
          <InteractiveQuran
            academyId={academyId}
            students={students}
            session={session}
            userRole={normalizedRole}
            isRtl={isRtl}
            countryCode={countryCode}
          />
        );
      default:
        return isStaffOrAdmin
          ? (
            <Dashboard
              session={session}
              userRole={normalizedRole}
              setActiveTab={handleTabChange}
              preloadedDashboardData={preloadedDashboardData}
              currency={currency}
              isActivated={isAcademyActive}
            />
          )
          : (
            <RoleWelcomeBanner
              role={normalizedRole}
              onContinue={handleTabChange}
              isRtl={isRtl}
            />
          );
    }
  };

  return (
    <div
      className={`relative flex w-full select-none bg-transparent text-semantic-textPrimary font-cairo ${
        isMobile ? 'min-h-screen overflow-x-hidden' : 'h-dvh overflow-hidden'
      }`}
      dir={isRtl ? 'rtl' : 'ltr'}
    >
      <OriginalEmeraldBackground />
      {isMobile && sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          onTouchMove={(e) => e.preventDefault()}
          className="fixed inset-0 bg-semantic-bgPage/80 backdrop-blur-sm z-40 transition-opacity duration-300"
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
        userRole={normalizedRole}
        trialDaysLeft={trialDaysLeft}
        isTrial={resolvedIsTrial}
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
          {isPlatformAdmin && isImpersonatingAcademy && (
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl border border-semantic-actionPrimary/40 bg-semantic-surfaceSecondary text-semantic-textPrimary shadow-main">
              <div className="text-xs font-bold flex flex-wrap items-center gap-2">
                <ShieldCheck size={16} className="shrink-0 text-semantic-actionPrimary" />
                <span>
                  {t('superAdmin.viewingAcademy', 'استعراض أكاديمية')}:{' '}
                  <strong className="text-semantic-actionPrimary">
                    {formatLocalizedText(academy?.name, currentLang) || t('common.academy', 'الأكاديمية')}
                  </strong>
                </span>
                <span className="text-[11px] font-medium text-semantic-textSecondary">
                  — {t('superAdmin.editWarning', 'أي تعديل هنا سيُحفظ مباشرة في بيانات الأكاديمية.')}
                </span>
              </div>
              <button
                type="button"
                onClick={handleReturnToSuperAdmin}
                className="flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-bold bg-semantic-actionPrimary hover:bg-semantic-actionPrimaryHover text-semantic-textPrimary border border-semantic-borderCard transition-colors cursor-pointer shrink-0"
              >
                {isRtl ? <ArrowRight size={14} /> : <ArrowLeft size={14} />}
                <span>{t('superAdmin.returnToGlobalAdmin', 'العودة للوحة المدير العام')}</span>
              </button>
            </div>
          )}

          <Suspense fallback={<PageSkeleton />}>
            {loadingData ? <PageSkeleton /> : renderActiveTabContent()}
          </Suspense>
        </main>
      </div>
      <BottomNav
        userRole={normalizedRole}
        isTrial={resolvedIsTrial}
        activeTab={activeTab}
        setActiveTab={handleTabChange}
        setSidebarOpen={setSidebarOpen}
        isRtl={isRtl}
      />
    </div>
  );
}
