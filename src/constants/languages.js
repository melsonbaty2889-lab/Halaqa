/* src/constants/languages.js */

const tr = (t, key, fallback) =>
  typeof t === 'function' ? t(key, fallback) : fallback;

const RAW_LANGUAGES = [
  { code: 'ar', key: 'languages.ar', name: 'العربية', nativeName: 'العربية', dir: 'rtl' },
  { code: 'en', key: 'languages.en', name: 'الإنجليزية', nativeName: 'English', dir: 'ltr' },
  { code: 'fr', key: 'languages.fr', name: 'الفرنسية', nativeName: 'Français', dir: 'ltr' },
  { code: 'ur', key: 'languages.ur', name: 'الأوردو', nativeName: 'أردو', dir: 'rtl' },
  { code: 'tr', key: 'languages.tr', name: 'التركية', nativeName: 'Türkçe', dir: 'ltr' },
  { code: 'id', key: 'languages.id', name: 'الأندونيسية', nativeName: 'Bahasa Indonesia', dir: 'ltr' },
];

export const getSupportedLanguages = (t) =>
  RAW_LANGUAGES.map(({ key, name, ...rest }) => ({
    ...rest,
    name: tr(t, key, name),
  }));

export const SUPPORTED_LANGUAGES = getSupportedLanguages();

export const LANGUAGES_MAP = SUPPORTED_LANGUAGES.reduce((acc, curr) => {
  acc[curr.code] = curr;
  return acc;
}, {});

export const getLanguageName = (code, t) => {
  const normalizedCode = String(code || '').split('-')[0].toLowerCase();
  const found = getSupportedLanguages(t).find((lang) => lang.code === normalizedCode);
  return found ? found.name : code || '';
};

export const DEFAULT_LANGUAGE = 'ar';

export default SUPPORTED_LANGUAGES;
