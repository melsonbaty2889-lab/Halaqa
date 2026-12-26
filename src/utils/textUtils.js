// src/utils/textUtils.js
import { formatGregorianDate } from './dateUtils';
import { resolveLocalizedText } from './formatters';
import { getNotificationDirection } from '@/constants/notificationConstants';

/**
 * تحديد ما إذا كانت اللغة الحالية تكتب من اليمين إلى اليسار
 */
export const isRtlLanguage = (lang = 'ar', i18nInstance = null) => {
  if (i18nInstance && typeof i18nInstance.dir === 'function') {
    return i18nInstance.dir() === 'rtl';
  }
  return getNotificationDirection(lang) === 'rtl';
};

/**
 * دالة موحدة لاستخراج النصوص المترجمة بأمان مع نص افتراضي
 */
export const getText = (t, key, fallback, options) => {
  if (typeof t !== 'function') return fallback;
  const translated = options !== undefined ? t(key, fallback, options) : t(key, fallback);
  return translated || fallback;
};

/**
 * تحويل القيم النصية أو كائنات اللغات إلى نص آمن عبر المرجع الموحد
 */
export const toSafeText = (val, lang = 'ar') => {
  return resolveLocalizedText(val, lang, '');
};

/**
 * تنسيق تاريخ الاختبار أو الشهادة عبر الأداة الموحدة للتاريخ الميلادي
 */
export const formatExamDate = (dateValue, lang = 'ar') => {
  if (!dateValue) return '—';
  const normalized = String(dateValue).includes('T')
    ? new Date(dateValue)
    : new Date(String(dateValue).replace(/-/g, '/'));
  if (Number.isNaN(normalized.getTime())) return '—';
  return formatGregorianDate(normalized, lang) || '—';
};
