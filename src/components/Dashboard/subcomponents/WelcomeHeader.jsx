import React from 'react';
import {
  LayoutDashboard,
  ShieldCheck,
  Building2,
  GraduationCap,
  BookOpen,
  Users
} from 'lucide-react';
import { UI } from '@/theme/styles';
import { ROLES, sanitizeRole } from '@/constants/roles';

export const WelcomeHeader = ({ displayName, userRole, t }) => {
  const cleanRole = sanitizeRole(userRole) || ROLES.ADMIN;
  const translate = typeof t === 'function' ? t : (key, fallback) => fallback || key;

  const roleConfig = {
    [ROLES.SUPER_ADMIN]: {
      badgeKey: 'dashboard.roles.superAdmin',
      defaultBadge: 'المشرف العام',
      subtitleKey: 'dashboard.subtitleSuperAdmin',
      defaultSubtitle: 'متابعة إدارة المنظومة بالكامل والإشراف الشامل.',
      Icon: ShieldCheck
    },
    [ROLES.ADMIN]: {
      badgeKey: 'dashboard.roles.admin',
      defaultBadge: 'مدير الأكاديمية',
      subtitleKey: 'dashboard.subtitleAdmin',
      defaultSubtitle: 'متابعة أداء الأكاديمية والأنشطة المباشرة اليوم.',
      Icon: Building2
    },
    [ROLES.MANAGER]: {
      badgeKey: 'dashboard.roles.manager',
      defaultBadge: 'مدير فرع',
      subtitleKey: 'dashboard.subtitleManager',
      defaultSubtitle: 'متابعة أداء الفرع والإشراف على الأنشطة الميدانية.',
      Icon: LayoutDashboard
    },
    [ROLES.TEACHER]: {
      badgeKey: 'dashboard.roles.teacher',
      defaultBadge: 'معلم / محفظ',
      subtitleKey: 'dashboard.subtitleTeacher',
      defaultSubtitle: 'جاهز لبدء حلقات اليوم ورصد مستوى الطلاب؟',
      Icon: GraduationCap
    },
    [ROLES.STUDENT]: {
      badgeKey: 'dashboard.roles.student',
      defaultBadge: 'طالب / قارئ',
      subtitleKey: 'dashboard.subtitleStudent',
      defaultSubtitle: 'جاهز لمتابعة وردك اليومي ورحلة حفظك؟',
      Icon: BookOpen
    },
    [ROLES.PARENT]: {
      badgeKey: 'dashboard.roles.parent',
      defaultBadge: 'ولي أمر',
      subtitleKey: 'dashboard.subtitleParent',
      defaultSubtitle: 'متابعة مستوى أبنائك وحضورهم في الحلقات اليوم.',
      Icon: Users
    }
  };

  const currentRole = roleConfig[cleanRole] || roleConfig[ROLES.ADMIN];
  const RoleIcon = currentRole.Icon || LayoutDashboard;
  const welcomePrefix = translate('dashboard.welcome', 'أهلاً بك،');
  const titleText = displayName ? `${welcomePrefix} ${displayName}` : welcomePrefix;

  return (
    <div className={`${UI.card} p-4 sm:p-5 flex items-start sm:items-center gap-3 min-w-0`}>
      <div className="flex shrink-0 items-center justify-center w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-semantic-actionPrimary/10 text-semantic-actionPrimary border border-semantic-actionPrimary/20 mt-0.5 sm:mt-0">
        <RoleIcon className="w-5 h-5" />
      </div>
      <div className="min-w-0 flex-1 text-start">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-[15px] sm:text-lg font-bold text-semantic-textPrimary leading-[1.45] break-words">
            {titleText}
          </h1>
          <span className="inline-flex items-center px-2 py-0.5 rounded-lg text-[11px] font-bold bg-semantic-actionPrimary/15 text-semantic-actionPrimary border border-semantic-actionPrimary/30">
            {translate(currentRole.badgeKey, currentRole.defaultBadge)}
          </span>
        </div>
        <p className="text-xs text-semantic-textSecondary leading-[1.6] break-words mt-1">
          {translate(currentRole.subtitleKey, currentRole.defaultSubtitle)}
        </p>
      </div>
    </div>
  );
};
