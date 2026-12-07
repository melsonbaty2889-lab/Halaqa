// src/components/Auth/RoleSelectionGuard.jsx
import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { useAcademy } from '@/context/AcademyContext';
import { ROLES, sanitizeRole, getRouteForRole } from '@/constants/roles';

const VALID_ROLES = Object.values(ROLES);

const getText = (tFunc, key, fallback) => {
  if (typeof tFunc === 'function') {
    const res = tFunc(key, fallback);
    if (res && res !== key) return res;
  }
  return fallback;
};

export default function RoleSelectionGuard() {
  const { user, profile, academy, appState, userRole, t } = useAcademy();

  if (appState === 'LOADING' || !appState) {
    return (
      <div
        role="status"
        aria-label={getText(t, 'system.loading', 'جاري التحميل...')}
        className="bg-semantic-bgPage min-h-screen flex justify-center items-center text-semantic-actionPrimary"
      >
        <Loader2 className="animate-spin" size={28} />
      </div>
    );
  }

  if (!user && !profile) {
    return <Navigate to="/login" replace />;
  }

  const currentRole = sanitizeRole(userRole || profile?.role || user?.user_metadata?.role);
  const hasValidRole = Boolean(currentRole) && VALID_ROLES.includes(currentRole);
  const isRoleExplicitlySelected =
    user?.user_metadata?.role_selected === true ||
    profile?.metadata?.role_selected === true;

  if (hasValidRole && isRoleExplicitlySelected) {
    const targetRoute = getRouteForRole(currentRole, Boolean(academy?.id));
    return <Navigate to={targetRoute || '/'} replace />;
  }

  return <Outlet />;
}
