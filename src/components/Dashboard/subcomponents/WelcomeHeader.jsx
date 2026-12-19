import React from 'react';
import { LayoutDashboard } from 'lucide-react';
import { PageLayout } from '@/components/UI';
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
    <PageLayout
      title={titleText}
      subtitle={translate(currentRole.subtitleKey, currentRole.defaultSubtitle)}
      icon={LayoutDashboard}
      hideToolbar
      t={translate}
    />
  );
};
