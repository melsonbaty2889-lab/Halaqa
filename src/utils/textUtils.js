// src/utils/textUtils.js
import { formatGregorianDate } from './dateUtils';

const RTL_LANGS = ['ar', 'ur'];

/**
 * تحديد ما إذا كانت اللغة الحالية تكتب من اليمين إلى اليسار
 */
export const isRtlLanguage = (lang = 'ar', i18nInstance = null) => {
  if (i18nInstance && typeof i18nInstance.dir === 'function') {
    return i18nInstance.dir() === 'rtl';
  }
  const baseLang = String(lang || 'ar').split('-')[0].toLowerCase();
  return RTL_LANGS.includes(baseLang);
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
 * تحويل القيم النصية أو كائنات اللغات (ar/en/fr/tr/ur/id) إلى نص آمن
 */
export const toSafeText = (val, lang = 'ar') => {
  if (val === null || val === undefined) return '';
  if (typeof val === 'string' || typeof val === 'number') return String(val);
  if (typeof val === 'object') {
    const base = String(lang || 'ar').split('-')[0].toLowerCase();
    const picked =
      val[base] ||
      val.ar ||
      val.en ||
      val.fr ||
      val.tr ||
      val.ur ||
      val.id ||
      Object.values(val)[0];
    if (typeof picked === 'string' || typeof picked === 'number') return String(picked);
    return '';
  }
  return '';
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
