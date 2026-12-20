/* src/locales/i18n.js */
import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import LanguageDetector from 'i18next-browser-languagedetector';

import arTranslation from '@/locales/ar.json';
import enTranslation from '@/locales/en.json';
import frTranslation from '@/locales/fr.json';
import trTranslation from '@/locales/tr.json';
import urTranslation from '@/locales/ur.json';
import idTranslation from '@/locales/id.json';

const SUPPORTED_LANGUAGES = ['ar', 'en', 'fr', 'tr', 'ur', 'id'];
const RTL_LANGUAGES = ['ar', 'ur'];

export const getLanguageDirection = (lng) => {
  if (!lng) return 'rtl';
  const langCode = String(lng).split('-')[0].toLowerCase();
  return RTL_LANGUAGES.includes(langCode) ? 'rtl' : 'ltr';
};

const normalizeSupportedLang = (lng) => {
  if (!lng) return null;
  const code = String(lng).split('-')[0].toLowerCase();
  return SUPPORTED_LANGUAGES.includes(code) ? code : null;
};

const getDeviceLanguage = () => {
  try {
    if (typeof navigator === 'undefined') return null;
    const candidates = Array.isArray(navigator.languages) && navigator.languages.length
      ? navigator.languages
      : [navigator.language];

    for (const candidate of candidates) {
      const matched = normalizeSupportedLang(candidate);
      if (matched) return matched;
    }
    return null;
  } catch {
    return null;
  }
};

const resolveInitialLanguage = () => {
  try {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const queryLang = normalizeSupportedLang(params.get('lang'));
      if (queryLang) return queryLang;

      const savedLang = normalizeSupportedLang(window.localStorage.getItem('i18nextLng'));
      if (savedLang) return savedLang;
    }
  } catch {
    // تجاهل أخطاء التخزين أو الرابط
  }

  return getDeviceLanguage() || 'ar';
};

const applyDocumentLanguage = (lng) => {
  if (typeof document === 'undefined') return;
  const cleanLang = normalizeSupportedLang(lng) || 'ar';
  document.documentElement.setAttribute('lang', cleanLang);
  document.documentElement.setAttribute('dir', getLanguageDirection(cleanLang));
};

const resources = {
  ar: { translation: arTranslation },
  en: { translation: enTranslation },
  fr: { translation: frTranslation },
  tr: { translation: trTranslation },
  ur: { translation: urTranslation },
  id: { translation: idTranslation },
};

const initialLng = resolveInitialLanguage();

i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources,
    lng: initialLng,
    fallbackLng: 'ar',
    supportedLngs: SUPPORTED_LANGUAGES,
    nonExplicitSupportedLngs: true,
    lowerCaseLng: true,
    load: 'languageOnly',
    react: { useSuspense: false },
    interpolation: { escapeValue: false },
    detection: {
      order: ['querystring', 'localStorage', 'navigator'],
      lookupQuerystring: 'lang',
      lookupLocalStorage: 'i18nextLng',
      caches: ['localStorage'],
    },
  });

applyDocumentLanguage(i18n.language || initialLng);

if (i18n && typeof i18n.on === 'function') {
  i18n.on('languageChanged', (lng) => {
    const cleanLang = normalizeSupportedLang(lng) || 'ar';
    try {
      if (typeof window !== 'undefined') {
        window.localStorage.setItem('i18nextLng', cleanLang);
      }
    } catch {
      // تجاهل أخطاء التخزين المحلي
    }
    applyDocumentLanguage(cleanLang);
  });
}

export default i18n;
