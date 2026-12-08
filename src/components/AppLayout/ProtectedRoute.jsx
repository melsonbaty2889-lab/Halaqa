// src/components/AppLayout/ProtectedRoute.jsx
import React from 'react';
import { useParams, Navigate, useLocation } from 'react-router-dom';
import { Loader2, CreditCard } from 'lucide-react';
import { useAcademy } from '@/context/AcademyContext';
import { useSubscription } from '@/hooks/useSubscription';
import {
  ROLES,
  ONBOARDING_ROLE_ROUTES,
  sanitizeRole,
  isSuperAdmin,
  isAdmin,
} from '@/constants/roles';

const getText = (tFunc, key, fallback) => {
  if (typeof tFunc === 'function') {
    const res = tFunc(key, fallback);
    if (res && res !== key) return res;
  }
  return fallback;
};

export default function ProtectedRoute({ allowedRoles = [], children }) {
  const { profile, appState, academy, academyId: contextAcademyId, userRole, t } = useAcademy();
  const { slug } = useParams();
  const location = useLocation();

  const effectiveAcademyId =
    academy?.id && academy?.id !== 'default'
      ? academy.id
      : contextAcademyId && contextAcademyId !== 'default'
      ? contextAcademyId
      : null;

  const { isActive, isPending, loading: subLoading } = useSubscription(effectiveAcademyId);

  if (appState === 'LOADING' || (subLoading && effectiveAcademyId)) {
    return (
      <div className="bg-semantic-bgPage min-h-screen flex justify-center items-center text-semantic-actionPrimary">
        <Loader2 className="animate-spin" size={28} />
      </div>
    );
  }

  const rawRole = userRole || profile?.role;

  if (profile && !rawRole) {
    return location.pathname !== '/select-role' ? (
      <Navigate to="/select-role" replace />
    ) : (
      children
    );
  }

  const currentRole = sanitizeRole(rawRole);

  if (!currentRole) {
    return location.pathname !== '/login' ? (
      <Navigate to="/login" replace />
    ) : (
      children
    );
  }

  const onboardingPaths = Object.values(ONBOARDING_ROLE_ROUTES);
  const isOnboardingPage =
    onboardingPaths.some((path) => location.pathname.includes(path)) ||
    location.pathname.includes('/select-role') ||
    location.pathname.includes('/create-academy') ||
    location.pathname.includes('/join-academy');

  const hasAcademy = Boolean(effectiveAcademyId);

  if (!hasAcademy && !isOnboardingPage && !isSuperAdmin(currentRole)) {
    const targetOnboarding = isAdmin(currentRole)
      ? ONBOARDING_ROLE_ROUTES[ROLES.ADMIN]
      : ONBOARDING_ROLE_ROUTES[currentRole] || '/join-academy';

    if (location.pathname !== targetOnboarding) {
      return <Navigate to={targetOnboarding} replace />;
    }
  }

  const currentSlug =
    academy?.slug ||
    (typeof window !== 'undefined' ? localStorage.getItem('current_academy_slug') : null);

  const fallbackHomeRoute = currentSlug ? `/${currentSlug}` : '/';

  const normalizedAllowed = allowedRoles
    .map((r) => sanitizeRole(r))
    .filter(Boolean);

  const isAllowed =
    normalizedAllowed.length === 0 ||
    normalizedAllowed.includes(currentRole) ||
    isAdmin(currentRole) ||
    isSuperAdmin(currentRole);

  if (!isAllowed && location.pathname !== fallbackHomeRoute) {
    return <Navigate to={fallbackHomeRoute} replace />;
  }

  const isCorrectAcademy =
    !slug ||
    !currentSlug ||
    slug === currentSlug ||
    academy?.id === 'default' ||
    isSuperAdmin(currentRole) ||
    isAdmin(currentRole) ||
    currentRole === ROLES.TEACHER;

  if (!isCorrectAcademy && location.pathname !== fallbackHomeRoute) {
    return <Navigate to={fallbackHomeRoute} replace />;
  }

  const isSubscriptionPage =
    location.pathname.includes('/subscription') || location.pathname.includes('/billing');
  const isAcademyOwnerOrAdmin = isAdmin(currentRole) && !isSuperAdmin(currentRole);

  if (isAcademyOwnerOrAdmin && !isSubscriptionPage && hasAcademy) {
    if (!isActive && !isPending) {
      return (
        <div className="bg-semantic-bgPage min-h-screen flex flex-col items-center justify-center text-semantic-textPrimary p-5 text-center font-['Cairo',system-ui,sans-serif]">
          <div className="bg-amber-500/10 p-5 rounded-full mb-4 text-amber-500">
            <CreditCard size={40} />
          </div>
          <h2 className="text-xl font-bold mb-2 text-semantic-textPrimary">
            {getText(t, 'subscription.expired_title', 'اشتراك المنظومة غير مفعّل أو منتهي')}
          </h2>
          <p className="text-semantic-textSecondary text-sm max-w-md mb-6 leading-relaxed">
            {getText(
              t,
              'subscription.expired_desc',
              'لتتمكن من الاستمرار في استخدام لوحة التحكم وخدمات المنظومة، يرجى اختيار خطة الاشتراك وتفعيل الترخيص.'
            )}
          </p>
          <a
            href="/subscription"
            className="px-6 py-3 min-h-[44px] bg-semantic-actionPrimary text-white rounded-xl font-bold transition-all hover:opacity-90 shadow-lg"
          >
            {getText(t, 'subscription.renew_now', 'ترقية / تجديد الاشتراك الآن')}
          </a>
        </div>
      );
    }
  }

  return children;
}
