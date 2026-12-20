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

const getCleanLang = (lng) => {
  if (!lng) return 'ar';
  const code = String(lng).split('-')[0].toLowerCase();
  return SUPPORTED_LANGUAGES.includes(code) ? code : 'ar';
};

const getSavedLanguage = () => {
  try {
    if (typeof window === 'undefined') return 'ar';
    const saved = window.localStorage.getItem('i18nextLng');
    return saved ? getCleanLang(saved) : 'ar';
  } catch {
    return 'ar';
  }
};

const applyDocumentLanguage = (lng) => {
  if (typeof document === 'undefined') return;
  const cleanLang = getCleanLang(lng);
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

const initialLng = getSavedLanguage();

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
      order: ['querystring', 'localStorage', 'htmlTag'],
      lookupQuerystring: 'lang',
      lookupLocalStorage: 'i18nextLng',
      caches: ['localStorage'],
    },
  });

applyDocumentLanguage(i18n.language || initialLng);

if (i18n && typeof i18n.on === 'function') {
  i18n.on('languageChanged', (lng) => {
    const cleanLang = getCleanLang(lng);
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
