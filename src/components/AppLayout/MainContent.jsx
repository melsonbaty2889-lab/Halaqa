/* src/components/AppLayout/MainContent.jsx */
import React, { useState, useEffect, useCallback, lazy, Suspense } from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Loader2, Clock, LogOut, AlertTriangle, RefreshCw, ShieldAlert } from 'lucide-react';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { supabase } from '@/lib/supabase';
import { useAcademy } from '@/context/AcademyContext';
import { ROLES, isSuperAdmin } from '@/constants/roles';

import ProtectedRoute from './ProtectedRoute';

const LoginPage = lazy(() => import('@/components/Auth/LoginPage'));
const SignUpPage = lazy(() => import('@/components/Auth/SignUpPage'));
const ForgotPassword = lazy(() => import('@/components/Auth/ForgotPassword'));
const UpdatePassword = lazy(() => import('@/components/Auth/UpdatePassword'));
const RoleSelectionPage = lazy(() => import('@/components/Auth/RoleSelectionPage'));
const JoinAcademy = lazy(() => import('@/components/Auth/JoinAcademy'));
const MainApp = lazy(() => import('@/components/Main/MainApp'));
const CreateAcademy = lazy(() => import('@/components/Auth/CreateAcademy'));
const AdminDashboard = lazy(() => import('@/components/SuperAdmin/AdminDashboard'));
const SubscriptionPage = lazy(() => import('@/components/SaaS/SubscriptionPage'));

const KNOWN_TABS = new Set([
  'dashboard', 'students', 'student-profile', 'students-management',
  'teachers', 'halaqas', 'active-halaqas', 'classes', 'attendance',
  'exams', 'payments', 'finance', 'subscriptions', 'upgrade',
  'settings', 'realtime-audit', 'audit_logs', 'activity-logs', 'activity_logs',
  'parents', 'parents-guardians', 'parents-management',
  'gamification', 'gamification-streaks', 'achievements', 'rewards', 'streaks', 'badges',
  'interactive_quran', 'curriculum', 'curricula', 'certificates', 'curricula-islamic-studies', 'curricula_islamic_studies',
  'documents', 'student-documents', 'documents-files',
  'communication', 'communications-reports', 'notifications_reports', 'reports',
  'referrals', 'affiliate-rewards',
]);

const resolveRouteTab = (pathname = '') => {
  const segments = pathname.split('/').filter(Boolean);
  if (segments.length === 0) return null;
  if (segments[0] === 'dashboard' && segments[1] && KNOWN_TABS.has(segments[1])) {
    return segments[1];
  }
  if (segments[1] && KNOWN_TABS.has(segments[1])) {
    return segments[1];
  }
  if (KNOWN_TABS.has(segments[0])) {
    return segments[0];
  }
  return null;
};

const FullPageLoader = ({ label }) => {
  return (
    <div className="bg-transparent min-h-screen flex flex-col items-center justify-center text-semantic-actionPrimary gap-3 font-cairo">
      <Loader2 className="animate-spin" size={32} />
      <span className="text-xs text-semantic-textSecondary">
        {label}
      </span>
    </div>
  );
};

export default function MainContent() {
  useDocumentTitle();
  const location = useLocation();
  const { t } = useTranslation();

  const {
    appState,
    user,
    profile,
    academy,
    isImpersonatingAcademy,
    setAcademy,
    logout,
    refreshStatus,
    userRole,
  } = useAcademy();
  const [authView, setAuthView] = useState('login');
  const [prefilledEmail, setPrefilledEmail] = useState('');
  const [isRefreshing, setIsRefreshing] = useState(false);

  const isOfflineNow = typeof navigator !== 'undefined' && navigator.onLine === false;
  const cachedSlug =
    typeof window !== 'undefined' ? localStorage.getItem('current_academy_slug') : null;

  const isUpdatePasswordRoute =
    location.pathname === '/update-password' || authView === 'update_password';

  useEffect(() => {
    let subscription = null;
    try {
      if (supabase?.auth) {
        const res = supabase.auth.onAuthStateChange((event) => {
          if (event === 'PASSWORD_RECOVERY') setAuthView('update_password');
        });
        subscription = res?.data?.subscription;
      }
    } catch (err) {
      console.error('Supabase Auth listener error:', err);
    }
    return () => {
      if (subscription?.unsubscribe) subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (
      !isOfflineNow &&
      (appState === 'NO_ACADEMY' || appState === 'JOIN_ACADEMY' || appState === 'FULLY_ACTIVE') &&
      cachedSlug &&
      !academy?.id
    ) {
      refreshStatus?.();
    }
  }, [isOfflineNow, appState, cachedSlug, academy?.id, refreshStatus]);

  const handleManualRefresh = useCallback(async () => {
    setIsRefreshing(true);
    try {
      if (refreshStatus) await refreshStatus();
    } finally {
      setTimeout(() => setIsRefreshing(false), 500);
    }
  }, [refreshStatus]);

  const handleSwitchToLogin = useCallback((emailToPass) => {
    if (typeof emailToPass === 'string' && emailToPass.trim() !== '') {
      setPrefilledEmail(emailToPass.trim());
    }
    setAuthView('login');
  }, []);

  const getSuspensionReason = useCallback(() => {
    const reason = academy?.suspension_reason || academy?.status_reason;
    if (!reason) {
      return t('suspension.default_reason', 'تم إيقاف هذه الأكاديمية مؤقتاً من قبل إدارة المنصة.');
    }

    if (typeof reason === 'object' && reason !== null) {
      return reason.ar || reason.en || Object.values(reason)[0] || JSON.stringify(reason);
    }
    return String(reason);
  }, [academy, t]);

  const activeRole = userRole || profile?.role || user?.user_metadata?.role;
  const isUserSuperAdmin = isSuperAdmin(activeRole);

  useEffect(() => {
    if (isUserSuperAdmin && typeof window !== 'undefined') {
      localStorage.removeItem('pending_role_selection');
    }
  }, [isUserSuperAdmin]);

  const isExplicitRoleRoute = location.pathname === '/select-role';
  const pendingFlag =
    typeof window !== 'undefined' && localStorage.getItem('pending_role_selection') === 'true';
  const isNeedsRoleSelection =
    !isUserSuperAdmin &&
    !!user &&
    appState !== 'LOADING' &&
    !isOfflineNow &&
    (pendingFlag || !activeRole || appState === 'ROLE_SELECTION' || isExplicitRoleRoute);

  const isSuperAdminViewingAcademy =
    appState === 'SUPER_ADMIN' && Boolean(isImpersonatingAcademy && academy?.id);

  const routeTab = resolveRouteTab(location.pathname);

  return (
    <Suspense
      fallback={
        <FullPageLoader label={t('system.loading', 'جاري تحميل المنظومة...')} />
      }
    >
      {isUpdatePasswordRoute ? (
        <UpdatePassword
          onSuccess={() => {
            setAuthView('login');
            window.location.href = '/';
          }}
        />
      ) : (
        <>
          {(appState === 'LOADING' || !appState) && (
            <FullPageLoader label={t('system.loading', 'جاري تحميل المنظومة...')} />
          )}

          {appState === 'UNAUTHENTICATED' && !isNeedsRoleSelection && (
            <div className="bg-transparent min-h-screen">
              {authView === 'login' && (
                <LoginPage
                  initialEmail={prefilledEmail}
                  onSwitchToSignUp={() => setAuthView('signup')}
                  onForgotPassword={() => setAuthView('forgot')}
                  onLoginSuccess={() => refreshStatus?.()}
                />
              )}
              {authView === 'signup' && <SignUpPage onSwitchToLogin={handleSwitchToLogin} />}
              {authView === 'forgot' && <ForgotPassword onBackToLogin={() => setAuthView('login')} />}
            </div>
          )}

          {isNeedsRoleSelection && (
            <RoleSelectionPage
              onRoleSelected={() => {
                if (typeof window !== 'undefined') {
                  localStorage.removeItem('pending_role_selection');
                }
                refreshStatus?.();
              }}
            />
          )}

          {appState === 'PENDING_APPROVAL' && !isNeedsRoleSelection && (
            <div className="min-h-screen flex items-center justify-center bg-transparent p-5 font-cairo">
              <div className="w-full max-w-lg card-surface p-10 rounded-[20px] text-center border border-semantic-borderCard shadow-main">
                <Clock size={40} className="text-semantic-actionPrimary mx-auto mb-5" />
                <h2 className="text-semantic-textPrimary text-xl font-bold mb-4">
                  {t('approval.pending_title', 'طلبك قيد المراجعة')}
                </h2>
                <p className="text-semantic-textSecondary mb-6 leading-relaxed">
                  {t('approval.pending_desc', 'حسابك وأكاديميتك قيد التدقيق والموافقة من قبل الإدارة العامة للمنصة.')}
                </p>
                <div className="flex gap-3 justify-center flex-wrap">
                  <button
                    type="button"
                    onClick={handleManualRefresh}
                    disabled={isRefreshing}
                    aria-label={t('approval.refresh_status', 'تحديث حالة الطلب')}
                    title={t('approval.refresh_status', 'تحديث حالة الطلب')}
                    className="btn-primary !w-auto px-5 min-h-[44px] disabled:opacity-50"
                  >
                    <RefreshCw size={16} className={isRefreshing ? 'animate-spin' : ''} />
                    {isRefreshing
                      ? t('common.checking', 'جاري الفحص...')
                      : t('approval.refresh_status', 'تحديث حالة الطلب')}
                  </button>

                  <button
                    type="button"
                    onClick={logout}
                    aria-label={t('common.logout', 'تسجيل الخروج')}
                    title={t('common.logout', 'تسجيل الخروج')}
                    className="px-5 min-h-[44px] bg-transparent text-semantic-danger border border-semantic-danger rounded-xl font-bold flex items-center gap-2 cursor-pointer transition-all active:scale-[0.99]"
                  >
                    <LogOut size={16} />
                    {t('common.logout', 'تسجيل الخروج')}
                  </button>
                </div>
              </div>
            </div>
          )}

          {appState === 'SUSPENDED' && !isNeedsRoleSelection && (
            <div className="min-h-screen flex items-center justify-center bg-transparent p-5 font-cairo">
              <div className="w-full max-w-lg card-surface p-10 rounded-[20px] text-center border border-semantic-borderCard shadow-main">
                <div className="bg-semantic-dangerBg w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-5 text-semantic-danger">
                  <ShieldAlert size={36} />
                </div>
                <h2 className="text-semantic-textPrimary mb-3 text-2xl font-bold">
                  {t('suspension.title', 'تم إيقاف حساب الأكاديمية')}
                </h2>
                <div className="bg-semantic-surfaceInput p-4 rounded-xl border border-semantic-borderCard mb-6 text-start">
                  <span className="text-xs text-semantic-textSecondary block mb-1">
                    {t('suspension.reason_label', 'سبب الإيقاف:')}
                  </span>
                  <p className="text-semantic-danger m-0 text-sm leading-relaxed">
                    {getSuspensionReason()}
                  </p>
                </div>
                <div className="flex gap-3 justify-center flex-wrap">
                  <button
                    type="button"
                    onClick={handleManualRefresh}
                    disabled={isRefreshing}
                    aria-label={t('common.refresh', 'إعادة التحديث')}
                    title={t('common.refresh', 'إعادة التحديث')}
                    className="btn-primary !w-auto px-5 min-h-[44px] disabled:opacity-50"
                  >
                    <RefreshCw size={16} className={isRefreshing ? 'animate-spin' : ''} />
                    {isRefreshing
                      ? t('common.checking', 'جاري التحقق...')
                      : t('common.refresh', 'إعادة التحديث')}
                  </button>

                  <button
                    type="button"
                    onClick={logout}
                    aria-label={t('common.logout', 'تسجيل الخروج')}
                    title={t('common.logout', 'تسجيل الخروج')}
                    className="px-5 min-h-[44px] bg-transparent text-semantic-danger border border-semantic-danger rounded-xl font-bold flex items-center gap-2 cursor-pointer transition-all active:scale-[0.99]"
                  >
                    <LogOut size={16} />
                    {t('common.logout', 'تسجيل الخروج')}
                  </button>
                </div>
              </div>
            </div>
          )}

          {appState === 'SUPER_ADMIN' && !isNeedsRoleSelection && !isSuperAdminViewingAcademy && (
            <ProtectedRoute allowedRoles={[ROLES.SUPER_ADMIN]}>
              <AdminDashboard
                session={{ user }}
                onLogout={logout}
                onSelectAcademy={(selectedAcademy) => {
                  if (selectedAcademy?.id && typeof setAcademy === 'function') {
                    setAcademy(selectedAcademy);
                  }
                }}
              />
            </ProtectedRoute>
          )}

          {isSuperAdminViewingAcademy && !isNeedsRoleSelection && (
            <ProtectedRoute allowedRoles={[ROLES.SUPER_ADMIN]}>
              <MainApp
                session={user ? { user } : null}
                userRole={ROLES.SUPER_ADMIN}
                routeTab={routeTab}
                onLogout={logout}
              />
            </ProtectedRoute>
          )}

          {appState === 'NO_ACADEMY' &&
            !academy &&
            !profile?.academy_id &&
            appState !== 'SUPER_ADMIN' &&
            !isNeedsRoleSelection && (
              <CreateAcademy
                onLogout={logout}
                onSubmitAcademy={async (createdAcademyData) => {
                  if (createdAcademyData?.slug) {
                    localStorage.setItem('current_academy_slug', createdAcademyData.slug);
                  }
                  if (refreshStatus) await refreshStatus();
                }}
              />
            )}

          {appState === 'JOIN_ACADEMY' && !isNeedsRoleSelection && (
            <JoinAcademy
              onLogout={logout}
              onJoinedAcademy={async () => {
                if (refreshStatus) await refreshStatus();
              }}
            />
          )}

          {(appState === 'FULLY_ACTIVE' || isExplicitRoleRoute) && !isNeedsRoleSelection && (
            <Routes>
              <Route
                path="/select-role"
                element={
                  activeRole && !pendingFlag ? (
                    <Navigate to={`/${academy?.slug || cachedSlug || 'dashboard'}`} replace />
                  ) : (
                    <RoleSelectionPage onRoleSelected={() => refreshStatus?.()} />
                  )
                }
              />
              <Route
                path="/subscription"
                element={
                  <ProtectedRoute allowedRoles={Object.values(ROLES || {})}>
                    <SubscriptionPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/:slug/*"
                element={
                  appState === 'FULLY_ACTIVE' ? (
                    <ProtectedRoute allowedRoles={Object.values(ROLES || {})}>
                      <MainApp
                        session={user ? { user } : null}
                        userRole={(activeRole || ROLES.STUDENT).toString().toLowerCase().trim()}
                        routeTab={routeTab}
                        onLogout={logout}
                      />
                    </ProtectedRoute>
                  ) : null
                }
              />
              <Route
                path="/*"
                element={
                  appState === 'FULLY_ACTIVE' ? (
                    <ProtectedRoute allowedRoles={Object.values(ROLES || {})}>
                      <MainApp
                        session={user ? { user } : null}
                        userRole={(activeRole || ROLES.STUDENT).toString().toLowerCase().trim()}
                        routeTab={routeTab}
                        onLogout={logout}
                      />
                    </ProtectedRoute>
                  ) : null
                }
              />
            </Routes>
          )}

          {![
            'LOADING',
            'UNAUTHENTICATED',
            'ROLE_SELECTION',
            'PENDING_APPROVAL',
            'SUSPENDED',
            'SUPER_ADMIN',
            'NO_ACADEMY',
            'JOIN_ACADEMY',
            'FULLY_ACTIVE',
          ].includes(appState) &&
            !isNeedsRoleSelection && (
              <div className="bg-transparent min-h-screen flex flex-col justify-center items-center text-semantic-textPrimary font-cairo p-5 text-center">
                <AlertTriangle size={40} className="text-semantic-danger mb-4" />
                <h2 className="mb-2 text-xl font-bold">
                  {t('system.unknown_state_title', 'عذراً، حالة النظام غير معرفة')}
                </h2>
                <p className="text-semantic-textSecondary mb-2">
                  App State:{' '}
                  <strong className="text-semantic-actionPrimary">{appState || 'NULL'}</strong>
                </p>
                <button
                  type="button"
                  onClick={logout}
                  aria-label={t('common.logout', 'تسجيل الخروج')}
                  title={t('common.logout', 'تسجيل الخروج')}
                  className="btn-primary !w-auto px-6 min-h-[44px]"
                >
                  {t('common.logout', 'تسجيل الخروج')}
                </button>
              </div>
            )}
        </>
      )}
    </Suspense>
  );
}
