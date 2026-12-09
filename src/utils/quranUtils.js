/**
 * أدوات ومعالجات البيانات القرآنية (أجزاء، أحزاب، أرباع، ونسب إنجاز)
 * تطبيق سمارت حلقة (Smart Halaqa)
 */

import { formatNumber, formatPercent } from './formatters';

// أرقام الأجزاء لفظياً باللغتين
const JUZ_NAMES_AR = [
  'الأول',
  'الثاني',
  'الثالث',
  'الرابع',
  'الخامس',
  'السادس',
  'السابع',
  'الثامن',
  'التاسع',
  'العاشر',
  'الحادي عشر',
  'الثاني عشر',
  'الثالث عشر',
  'الرابع عشر',
  'الخامس عشر',
  'السادس عشر',
  'السابع عشر',
  'الثامن عشر',
  'التاسع عشر',
  'العشرون',
  'الحادي والعشرون',
  'الثاني والعشرون',
  'الثالث والعشرون',
  'الرابع والعشرون',
  'الخامس والعشرون',
  'السادس والعشرون',
  'السابع والعشرون',
  'الثامن والعشرون',
  'التاسع والعشرون',
  'الثلاثون'
];

const isArabicLang = (lang = 'ar') => String(lang || 'ar').toLowerCase().startsWith('ar');

/**
 * 1. حساب تقدم الطالب بالقرآن بناءً على مؤشر الربع (1-240)
 */
export const getQuranProgress = (index, lang = 'ar') => {
  const isAr = isArabicLang(lang);

  if (!index || index < 1 || index > 240) {
    return {
      juz: 0,
      hizb: 0,
      quarterInHizb: 0,
      percentage: 0,
      formattedPercent: formatPercent(0, isAr ? 'ar-EG' : 'en-US'),
      text: isAr ? 'لم يبدأ بعد' : 'Not started yet'
    };
  }

  const rawPercentage = (index / 240) * 100;
  const juz = Math.ceil(index / 8);
  const hizb = Math.ceil(index / 4);
  const quarterInHizb = index % 4 === 0 ? 4 : index % 4;

  const juzText = isAr ? `الجزء ${JUZ_NAMES_AR[juz - 1] || juz}` : `Juz ${juz}`;
  const hizbText = isAr ? `الحزب ${formatNumber(hizb, 'ar-EG')}` : `Hizb ${hizb}`;
  const quarterText = isAr
    ? `الربع ${formatNumber(quarterInHizb, 'ar-EG')}`
    : `Quarter ${quarterInHizb}`;

  return {
    juz,
    hizb,
    quarterInHizb,
    percentage: Math.round(rawPercentage),
    formattedPercent: formatPercent(rawPercentage, isAr ? 'ar-EG' : 'en-US'),
    text: `${juzText} • ${hizbText} • ${quarterText}`
  };
};

/**
 * 2. حساب المتبقي لختم القرآن الكريم
 */
export const getRemainingProgress = (currentIndex) => {
  const current = Math.max(0, Math.min(240, Number(currentIndex) || 0));
  const remainingQuarters = 240 - current;
  const remainingJuz = Math.ceil(remainingQuarters / 8);

  return {
    remainingQuarters,
    remainingJuz,
    isCompleted: current === 240
  };
};

/**
 * 3. تنسيق اسم الجزء لفظياً
 */
export const formatJuzName = (juzNumber, lang = 'ar') => {
  const num = Number(juzNumber);
  if (!num || num < 1 || num > 30) return '';
  if (isArabicLang(lang)) {
    return `الجزء ${JUZ_NAMES_AR[num - 1]}`;
  }
  return `Juz ${num}`;
};

/**
 * 4. تحويل الأرقام إلى أرقام عربية هندية
 */
export const toArabicIndic = (num) => {
  return String(num ?? '').replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d]);
};

/**
 * 5. مصادر صور صفحات المصحف المصور (1 - 604)
 */
export const getMushafPageSources = (pageNum) => {
  const p = Math.max(1, Math.min(604, Number(pageNum) || 1));
  const padded = String(p).padStart(3, '0');
  return [
    `https://quran-images-api.vercel.app/images/page/${padded}.png`,
    `https://everyayah.com/data/pageimages/page${padded}.png`,
    `https://everyayah.com/data/pageimages/page${p}.png`
  ];
};

/**
 * 6. إزالة البسملة المكررة من مطلع الآية الأولى (باستثناء الفاتحة والتوبة)
 */
export const cleanAyahText = (text, ayahNumber, surahNumber) => {
  if (!text) return '';
  if (ayahNumber === 1 && surahNumber !== 1 && surahNumber !== 9) {
    return text.replace(
      /^(بِسْمِ \u0627\u0644\u0644\u0651\u064E\u0647\u0650 \u0627\u0644\u0631\u0651\u064E\u062d\u0651\u064E\u0625\u0645\u0670\u0646\u0650 \u0627\u0644\u0631\u0651\u064E\u062d\u0650\u064A\u0645\u0650|بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ)\s*/,
      ''
    );
  }
  return text;
};

/**
 * 7. تطبيع النص القرآني لمقارنة التلاوة بدقة
 */
export const normalizeQuranText = (text) => {
  if (!text) return '';
  return String(text)
    .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED]/g, '')
    .replace(/ٱ/g, 'ا')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .replace(/[^\u0621-\u064A\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
};
