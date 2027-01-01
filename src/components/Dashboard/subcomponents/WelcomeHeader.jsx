import React from 'react';
import { LayoutDashboard } from 'lucide-react';
import { UI } from '@/theme/styles';
import { ROLES, sanitizeRole } from '@/constants/roles';

export const WelcomeHeader = ({ displayName, userRole, t }) => {
  const cleanRole = sanitizeRole(userRole);
  const translate = typeof t === 'function' ? t : (key, fallback) => fallback || key;

  const roleConfig = {
    [ROLES.SUPER_ADMIN]: {
      subtitleKey: 'dashboard.subtitleSuperAdmin',
      defaultSubtitle: 'متابعة إدارة المنظومة بالكامل والإشراف الشامل.',
    },
    [ROLES.ADMIN]: {
      subtitleKey: 'dashboard.subtitleAdmin',
      defaultSubtitle: 'متابعة أداء الأكاديمية والأنشطة المباشرة اليوم.',
    },
    [ROLES.MANAGER]: {
      subtitleKey: 'dashboard.subtitleManager',
      defaultSubtitle: 'متابعة أداء الفرع والإشراف على الأنشطة الميدانية.',
    },
    [ROLES.TEACHER]: {
      subtitleKey: 'dashboard.subtitleTeacher',
      defaultSubtitle: 'جاهز لبدء حلقات اليوم ورصد مستوى الطلاب؟',
    },
    [ROLES.STUDENT]: {
      subtitleKey: 'dashboard.subtitleStudent',
      defaultSubtitle: 'جاهز لمتابعة وردك اليومي ورحلة حفظك؟',
    },
    [ROLES.PARENT]: {
      subtitleKey: 'dashboard.subtitleParent',
      defaultSubtitle: 'متابعة مستوى أبنائك وحضورهم في الحلقات اليوم.',
    },
  };

  const currentRole = roleConfig[cleanRole] || roleConfig[ROLES.ADMIN];
  const welcomePrefix = translate('dashboard.welcome', 'أهلاً بك،');
  const titleText = displayName ? `${welcomePrefix} ${displayName}` : welcomePrefix;

  return (
    <div className={`${UI.card} p-4 sm:p-5 flex items-center gap-3 min-w-0`}>
      <div className="flex shrink-0 items-center justify-center w-11 h-11 rounded-xl bg-semantic-actionPrimary/10 text-semantic-actionPrimary border border-semantic-actionPrimary/20">
        <LayoutDashboard className="w-5 h-5" />
      </div>
      <div className="min-w-0 flex-1">
        <h1 className="text-base sm:text-lg font-bold text-semantic-textPrimary leading-snug break-words">
          {titleText}
        </h1>
        <p className="text-xs text-semantic-textSecondary leading-relaxed break-words mt-0.5">
          {translate(currentRole.subtitleKey, currentRole.defaultSubtitle)}
        </p>
      </div>
    </div>
  );
};
