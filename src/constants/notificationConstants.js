// src/constants/notificationConstants.js
const tr = (t, key, fallback) =>
  typeof t === 'function' ? t(key, fallback) : fallback;

export const SUPPORTED_NOTIFICATION_LOCALES = Object.freeze([
  'ar',
  'en',
  'fr',
  'tr',
  'ur',
  'id',
]);

export const RTL_LOCALES = Object.freeze(['ar', 'ur']);

export const NOTIFICATION_CHANNELS = Object.freeze({
  WHATSAPP: 'whatsapp',
  EMAIL: 'email',
  APP: 'app',
});

export const NOTIFICATION_TYPES = Object.freeze({
  LIVE_SESSION: 'live_session',
  RECITATION: 'recitation',
  ATTENDANCE: 'attendance',
  EXAM: 'exam',
  BADGE: 'badge',
  STREAK: 'streak',
  PAYMENT: 'payment',
  CERTIFICATE: 'certificate',
  SYSTEM_ALERT: 'system_alert',
  ANNOUNCEMENT: 'announcement',
  MESSAGE: 'message',
  GENERAL: 'general',
});

export const NOTIFICATION_CONFIG = Object.freeze({
  [NOTIFICATION_TYPES.LIVE_SESSION]: {
    color: 'text-semantic-danger bg-semantic-danger/10 border-semantic-danger/20',
    icon: 'Video',
  },
  [NOTIFICATION_TYPES.RECITATION]: {
    color: 'text-semantic-success bg-semantic-success/10 border-semantic-success/20',
    icon: 'BookOpen',
  },
  [NOTIFICATION_TYPES.ATTENDANCE]: {
    color: 'text-semantic-info bg-semantic-info/10 border-semantic-info/20',
    icon: 'Calendar',
  },
  [NOTIFICATION_TYPES.EXAM]: {
    color: 'text-semantic-warning bg-semantic-warning/10 border-semantic-warning/20',
    icon: 'GraduationCap',
  },
  [NOTIFICATION_TYPES.BADGE]: {
    color: 'text-semantic-actionPrimary bg-semantic-actionPrimary/10 border-semantic-actionPrimary/20',
    icon: 'Award',
  },
  [NOTIFICATION_TYPES.STREAK]: {
    color: 'text-semantic-actionPrimary bg-semantic-actionPrimary/10 border-semantic-actionPrimary/20',
    icon: 'Flame',
  },
  [NOTIFICATION_TYPES.PAYMENT]: {
    color: 'text-semantic-success bg-semantic-success/10 border-semantic-success/20',
    icon: 'CreditCard',
  },
  [NOTIFICATION_TYPES.CERTIFICATE]: {
    color: 'text-semantic-info bg-semantic-info/10 border-semantic-info/20',
    icon: 'FileText',
  },
  [NOTIFICATION_TYPES.SYSTEM_ALERT]: {
    color: 'text-semantic-danger bg-semantic-danger/10 border-semantic-danger/20',
    icon: 'AlertTriangle',
  },
  [NOTIFICATION_TYPES.ANNOUNCEMENT]: {
    color: 'text-semantic-info bg-semantic-info/10 border-semantic-info/20',
    icon: 'Megaphone',
  },
  [NOTIFICATION_TYPES.MESSAGE]: {
    color: 'text-semantic-success bg-semantic-success/10 border-semantic-success/20',
    icon: 'MessageSquare',
  },
  [NOTIFICATION_TYPES.GENERAL]: {
    color: 'text-semantic-textSecondary bg-semantic-surfaceInput border-semantic-borderInput',
    icon: 'Bell',
  },
});

export const normalizeNotificationLocale = (locale, fallback = 'ar') => {
  const base = String(locale || fallback).trim().split(/[-_]/)[0].toLowerCase();
  if (SUPPORTED_NOTIFICATION_LOCALES.includes(base)) return base;
  const fallbackBase = String(fallback || 'ar').trim().split(/[-_]/)[0].toLowerCase();
  return SUPPORTED_NOTIFICATION_LOCALES.includes(fallbackBase) ? fallbackBase : 'ar';
};

export const getNotificationDirection = (locale) =>
  RTL_LOCALES.includes(normalizeNotificationLocale(locale)) ? 'rtl' : 'ltr';

export const getNotificationTypeOptions = (t, options = {}) => {
  const { locale } = options;
  const dir = locale ? getNotificationDirection(locale) : undefined;

  return [
    {
      value: NOTIFICATION_TYPES.LIVE_SESSION,
      label: tr(t, 'notifications.types.liveSession', 'جلسة مباشرة'),
      ...(dir ? { dir } : {}),
      ...NOTIFICATION_CONFIG[NOTIFICATION_TYPES.LIVE_SESSION],
    },
    {
      value: NOTIFICATION_TYPES.RECITATION,
      label: tr(t, 'notifications.types.recitation', 'تسميع وتلاوة'),
      ...(dir ? { dir } : {}),
      ...NOTIFICATION_CONFIG[NOTIFICATION_TYPES.RECITATION],
    },
    {
      value: NOTIFICATION_TYPES.ATTENDANCE,
      label: tr(t, 'notifications.types.attendance', 'الحضور والغياب'),
      ...(dir ? { dir } : {}),
      ...NOTIFICATION_CONFIG[NOTIFICATION_TYPES.ATTENDANCE],
    },
    {
      value: NOTIFICATION_TYPES.EXAM,
      label: tr(t, 'notifications.types.exam', 'اختبار وتقييم'),
      ...(dir ? { dir } : {}),
      ...NOTIFICATION_CONFIG[NOTIFICATION_TYPES.EXAM],
    },
    {
      value: NOTIFICATION_TYPES.BADGE,
      label: tr(t, 'notifications.types.badge', 'شارة وإنجاز'),
      ...(dir ? { dir } : {}),
      ...NOTIFICATION_CONFIG[NOTIFICATION_TYPES.BADGE],
    },
    {
      value: NOTIFICATION_TYPES.STREAK,
      label: tr(t, 'notifications.types.streak', 'استمرارية المتابعة'),
      ...(dir ? { dir } : {}),
      ...NOTIFICATION_CONFIG[NOTIFICATION_TYPES.STREAK],
    },
    {
      value: NOTIFICATION_TYPES.PAYMENT,
      label: tr(t, 'notifications.types.payment', 'المدفوعات والاشتراكات'),
      ...(dir ? { dir } : {}),
      ...NOTIFICATION_CONFIG[NOTIFICATION_TYPES.PAYMENT],
    },
    {
      value: NOTIFICATION_TYPES.CERTIFICATE,
      label: tr(t, 'notifications.types.certificate', 'شهادة وإجازة'),
      ...(dir ? { dir } : {}),
      ...NOTIFICATION_CONFIG[NOTIFICATION_TYPES.CERTIFICATE],
    },
    {
      value: NOTIFICATION_TYPES.SYSTEM_ALERT,
      label: tr(t, 'notifications.types.systemAlert', 'تنبيه النظام'),
      ...(dir ? { dir } : {}),
      ...NOTIFICATION_CONFIG[NOTIFICATION_TYPES.SYSTEM_ALERT],
    },
    {
      value: NOTIFICATION_TYPES.ANNOUNCEMENT,
      label: tr(t, 'notifications.types.announcement', 'إعلان عام'),
      ...(dir ? { dir } : {}),
      ...NOTIFICATION_CONFIG[NOTIFICATION_TYPES.ANNOUNCEMENT],
    },
    {
      value: NOTIFICATION_TYPES.MESSAGE,
      label: tr(t, 'notifications.types.message', 'رسالة'),
      ...(dir ? { dir } : {}),
      ...NOTIFICATION_CONFIG[NOTIFICATION_TYPES.MESSAGE],
    },
    {
      value: NOTIFICATION_TYPES.GENERAL,
      label: tr(t, 'notifications.types.general', 'عام'),
      ...(dir ? { dir } : {}),
      ...NOTIFICATION_CONFIG[NOTIFICATION_TYPES.GENERAL],
    },
  ];
};

export const getNotificationTypeLabel = (type, t) => {
  const found = getNotificationTypeOptions(t).find((item) => item.value === type);
  return found ? found.label : type || '';
};
