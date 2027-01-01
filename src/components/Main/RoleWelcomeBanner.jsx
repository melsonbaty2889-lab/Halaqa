import React from 'react';
import { useTranslation } from 'react-i18next';
import { Card, Btn } from '@/components/UI';
import { ROLES, sanitizeRole } from '@/constants/roles';

const ROLE_WELCOME_CONFIG = {
  [ROLES.TEACHER]: {
    titleKey: 'welcome.teacherTitle',
    defaultTitle: 'أهلاً بك أيها المعلم',
    subtitleKey: 'welcome.teacherDesc',
    defaultSubtitle: 'جاهز لبدء حلقات اليوم ورصد الحضور والتسميع؟',
    ctaKey: 'welcome.teacherCta',
    defaultCta: 'الدخول إلى الحلقات',
    targetTab: 'halaqas',
  },
  [ROLES.STUDENT]: {
    titleKey: 'welcome.studentTitle',
    defaultTitle: 'أهلاً بك أيها الطالب',
    subtitleKey: 'welcome.studentDesc',
    defaultSubtitle: 'تابع وردك اليومي، المصحف التفاعلي، واستمرارك في الحفظ.',
    ctaKey: 'welcome.studentCta',
    defaultCta: 'فتح المصحف والتسميع',
    targetTab: 'interactive_quran',
  },
  [ROLES.PARENT]: {
    titleKey: 'welcome.parentTitle',
    defaultTitle: 'أهلاً بك ولي الأمر',
    subtitleKey: 'welcome.parentDesc',
    defaultSubtitle: 'تابع حضور الأبناء، التسميع، والتقارير أولاً بأول.',
    ctaKey: 'welcome.parentCta',
    defaultCta: 'متابعة الأبناء',
    targetTab: 'parents',
  },
  [ROLES.MANAGER]: {
    titleKey: 'welcome.managerTitle',
    defaultTitle: 'أهلاً بك مدير الفرع',
    subtitleKey: 'welcome.managerDesc',
    defaultSubtitle: 'متابعة الحلقات والطلاب والتشغيل اليومي للفرع.',
    ctaKey: 'welcome.managerCta',
    defaultCta: 'فتح لوحة التحكم',
    targetTab: 'dashboard',
  },
  [ROLES.ADMIN]: {
    titleKey: 'welcome.adminTitle',
    defaultTitle: 'أهلاً بك مدير الأكاديمية',
    subtitleKey: 'welcome.adminDesc',
    defaultSubtitle: 'إدارة الأكاديمية، الفرق، الاشتراكات، ومؤشرات الأداء.',
    ctaKey: 'welcome.adminCta',
    defaultCta: 'فتح لوحة التحكم',
    targetTab: 'dashboard',
  },
  [ROLES.SUPER_ADMIN]: {
    titleKey: 'welcome.superAdminTitle',
    defaultTitle: 'أهلاً بك المشرف العام',
    subtitleKey: 'welcome.superAdminDesc',
    defaultSubtitle: 'إشراف شامل على المنظومة والأكاديميات.',
    ctaKey: 'welcome.superAdminCta',
    defaultCta: 'فتح لوحة التحكم',
    targetTab: 'dashboard',
  },
};

export default function RoleWelcomeBanner({ role, onContinue, isRtl = true }) {
  const { t } = useTranslation();
  const cleanRole = sanitizeRole(role) || ROLES.STUDENT;
  const current = ROLE_WELCOME_CONFIG[cleanRole] || ROLE_WELCOME_CONFIG[ROLES.STUDENT];

  return (
    <Card className="p-5 sm:p-6 space-y-4 text-start" dir={isRtl ? 'rtl' : 'ltr'}>
      <div className="space-y-1">
        <h2 className="text-base sm:text-lg font-bold text-semantic-textPrimary">
          {t(current.titleKey, current.defaultTitle)}
        </h2>
        <p className="text-xs sm:text-sm text-semantic-textSecondary leading-relaxed">
          {t(current.subtitleKey, current.defaultSubtitle)}
        </p>
      </div>

      <Btn
        type="button"
        variant="primary"
        onClick={() => onContinue && onContinue(current.targetTab)}
        className="w-full sm:w-auto px-5 py-2.5 text-xs sm:text-sm font-bold"
      >
        {t(current.ctaKey, current.defaultCta)}
      </Btn>
    </Card>
  );
}
