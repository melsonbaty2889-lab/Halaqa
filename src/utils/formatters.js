/* src/utils/formatters.js */
import { RIWAYAT_MAP } from '@/constants/riwayat';
import { COUNTRIES_MAP, COUNTRIES_LIST } from '@/constants/countries';

const isArabic = (lang = 'ar') => String(lang || 'ar').toLowerCase().startsWith('ar');

// ==========================================
// 1. تنسيق الأسماء وتعدد اللغات
// ==========================================
export const resolveLocalizedText = (value, locale = 'ar', fallback = '') => {
  if (value === null || value === undefined) return fallback;

  let parsed = value;
  if (typeof parsed === 'string') {
    const trimmed = parsed.trim();
    if (trimmed.startsWith('{') && trimmed.endsWith('}')) {
      try {
        parsed = JSON.parse(trimmed);
      } catch {
        return trimmed.replace(/\s+/g, ' ');
      }
    } else {
      return trimmed.replace(/\s+/g, ' ');
    }
  }

  if (typeof parsed === 'number') return String(parsed);

  if (typeof parsed === 'object') {
    if (locale && typeof parsed[locale] === 'string' && parsed[locale].trim()) {
      return parsed[locale].trim().replace(/\s+/g, ' ');
    }

    if (locale) {
      const baseLocale = String(locale).split(/[-_]/)[0].toLowerCase();
      const matchedKey = Object.keys(parsed).find(
        (key) =>
          key.split(/[-_]/)[0].toLowerCase() === baseLocale &&
          typeof parsed[key] === 'string' &&
          parsed[key].trim()
      );
      if (matchedKey) return parsed[matchedKey].trim().replace(/\s+/g, ' ');
    }

    for (const fallbackKey of ['ar', 'en']) {
      if (typeof parsed[fallbackKey] === 'string' && parsed[fallbackKey].trim()) {
        return parsed[fallbackKey].trim().replace(/\s+/g, ' ');
      }
    }

    const firstEntry = Object.values(parsed).find(
      (entry) => typeof entry === 'string' && entry.trim()
    );
    if (firstEntry) return firstEntry.trim().replace(/\s+/g, ' ');
  }

  return fallback;
};

export const formatName = (name, lang = 'ar', fallback = 'غير محدد') => {
  if (!name) return fallback;
  return resolveLocalizedText(name, lang, fallback) || fallback;
};

export const formatShortName = (name, lang = 'ar') => {
  const fullName = formatName(name, lang);
  const parts = fullName.split(' ');
  if (parts.length <= 2) return fullName;
  return `${parts[0]} ${parts[parts.length - 1]}`;
};

// ==========================================
// 2. تنسيق وتحويل الأرقام والنسب والعملات موحدة (123)
// ==========================================

/**
 * تحويل دائم للأرقام الهندية/الفارسية إلى أرقام لاتينية قياسية (0-9)
 */
export const formatDigits = (input) => {
  if (input === null || input === undefined) return '';
  const str = String(input);

  const persianNumbers = [/۰/g, /۱/g, /۲/g, /۳/g, /۴/g, /۵/g, /۶/g, /۷/g, /۸/g, /۹/g];
  const arabicEasternNumbers = [/٠/g, /١/g, /٢/g, /٣/g, /٤/g, /٥/g, /٦/g, /٧/g, /٨/g, /٩/g];

  let converted = str;
  for (let i = 0; i < 10; i++) {
    converted = converted.replace(persianNumbers[i], i).replace(arabicEasternNumbers[i], i);
  }

  return converted;
};

/**
 * تنسيق الأرقام مع ضمان ظهورها بالشكل القياسي الموحد (123) في جميع اللغات الست
 */
export const formatNumber = (number, locale = 'en-US', options = {}) => {
  if (number === null || number === undefined || isNaN(number)) return '0';
  const formatted = new Intl.NumberFormat(locale, {
    numberingSystem: 'latn',
    ...options
  }).format(number);

  return formatDigits(formatted);
};

export const formatCurrency = (amount, currency = 'EGP', locale = 'en-US') => {
  if (amount === null || amount === undefined || isNaN(amount)) amount = 0;
  const formatted = new Intl.NumberFormat(locale, {
    style: 'currency',
    currency: currency,
    maximumFractionDigits: 2,
    numberingSystem: 'latn'
  }).format(amount);

  return formatDigits(formatted);
};

export const formatPercent = (value, locale = 'en-US', decimals = 0) => {
  if (value === null || value === undefined || isNaN(value)) value = 0;
  const normalizedValue = value > 1 ? value / 100 : value;
  const formatted = new Intl.NumberFormat(locale, {
    style: 'percent',
    maximumFractionDigits: decimals,
    numberingSystem: 'latn'
  }).format(normalizedValue);

  return formatDigits(formatted);
};

// ==========================================
// 3. تنسيق وتوحيد الهواتف (للعرض وللتخزين وللاستمارات)
// ==========================================

/**
 * الكشف الذكي والحيادي عن كود دولة المستخدم
 */
export const detectUserCountryCode = () => {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (tz && Array.isArray(COUNTRIES_LIST)) {
      const exactTzMatch = COUNTRIES_LIST.find((c) => c.timezone === tz);
      if (exactTzMatch) return exactTzMatch.code;
    }

    const primaryLang = typeof navigator !== 'undefined' ? navigator.language : null;
    if (primaryLang && primaryLang.includes('-')) {
      const codeFromLang = primaryLang.split('-')[1].toUpperCase();
      const langMatch = (COUNTRIES_LIST || []).find((c) => c.code === codeFromLang);
      if (langMatch) return langMatch.code;
    }

    const langList =
      typeof navigator !== 'undefined' && Array.isArray(navigator.languages)
        ? navigator.languages
        : [];
    for (const langItem of langList) {
      if (langItem && langItem.includes('-')) {
        const codeFromItem = langItem.split('-')[1].toUpperCase();
        const listMatch = (COUNTRIES_LIST || []).find((c) => c.code === codeFromItem);
        if (listMatch) return listMatch.code;
      }
    }
  } catch {
    // تجاهل أخطاء الوصول لخاصيات المتصفح
  }

  return 'EG';
};

/**
 * دالة تفكيك رقم الهاتف الكامل مع الأخذ بالاعتبار أطول dialCode مطابقة
 */
export const parsePhoneNumber = (rawPhone = '') => {
  if (!rawPhone) return { dialCode: '', phone: '' };

  const clean = formatDigits(rawPhone).trim();
  const hasPlus = clean.startsWith('+');
  const digitsOnly = clean.replace(/\D/g, '');

  if (!digitsOnly) return { dialCode: '', phone: '' };

  const list = COUNTRIES_LIST || Object.values(COUNTRIES_MAP || {});
  const sortedCountries = [...list]
    .filter((c) => c?.dialCode)
    .sort((a, b) => {
      const aLen = String(a.dialCode).replace(/\D/g, '').length;
      const bLen = String(b.dialCode).replace(/\D/g, '').length;
      return bLen - aLen;
    });

  if (hasPlus || !digitsOnly.startsWith('0')) {
    const foundCountry = sortedCountries.find((c) => {
      const codeDigits = String(c.dialCode).replace(/\D/g, '');
      return codeDigits && digitsOnly.startsWith(codeDigits);
    });

    if (foundCountry) {
      const codeDigits = String(foundCountry.dialCode).replace(/\D/g, '');
      return {
        dialCode: foundCountry.dialCode,
        phone: digitsOnly.slice(codeDigits.length)
      };
    }
  }

  return { dialCode: '', phone: digitsOnly };
};

/**
 * دالة لتنسيق الرقم شكلياً للعرض في الواجهات (تضيف + قبل الرقم)
 */
export const formatPhoneNumber = (phone, countryCode = 'EG') => {
  if (!phone) return '';
  const cleaned = formatDigits(phone).replace(/[^\d+]/g, '');

  if (cleaned.startsWith('+')) return cleaned;

  const country = COUNTRIES_MAP[countryCode?.toUpperCase()];
  const dialCode = country ? country.dialCode : '+20';

  if (cleaned.startsWith('00')) return `+${cleaned.slice(2)}`;
  if (cleaned.startsWith('0')) return `${dialCode}${cleaned.slice(1)}`;

  return `${dialCode}${cleaned}`;
};

/**
 * دالة توحيد الرقم لتخزينه في قاعدة البيانات (بدون علامة +)
 * لا تفرض كود دولة افتراضياً إذا لم يتم تمريره، وتتحقق من الطول الدولي (8-15 رقماً)
 */
export const normalizePhone = (phone, countryCode = null) => {
  if (!phone) return null;

  let cleaned = formatDigits(String(phone)).replace(/[^0-9]/g, '');
  if (!cleaned) return null;

  if (cleaned.startsWith('00')) {
    cleaned = cleaned.slice(2);
  } else if (countryCode) {
    const country = COUNTRIES_MAP?.[String(countryCode).toUpperCase()];
    const dialCode = country?.dialCode?.replace(/\D/g, '');
    if (dialCode) {
      if (cleaned.startsWith('0')) {
        cleaned = dialCode + cleaned.slice(1);
      } else if (!cleaned.startsWith(dialCode) && cleaned.length <= 10) {
        cleaned = dialCode + cleaned;
      }
    }
  }

  if (cleaned.length < 8 || cleaned.length > 15) {
    return null;
  }

  return cleaned;
};

// ==========================================
// 4. باقي أدوات التنسيق
// ==========================================
export const formatAyahRange = (surahName, startAyah, endAyah, lang = 'ar') => {
  if (!surahName) return '';
  const surah = typeof surahName === 'object' ? formatName(surahName, lang) : surahName;

  const startDigits = formatDigits(startAyah);
  const endDigits = formatDigits(endAyah);

  if (!startDigits) return surah;
  if (!endDigits || startDigits === endDigits) {
    return isArabic(lang) ? `${surah}: آية ${startDigits}` : `${surah}: Ayah ${startDigits}`;
  }
  return isArabic(lang)
    ? `${surah}: من آية ${startDigits} إلى ${endDigits}`
    : `${surah}: Ayah ${startDigits}-${endDigits}`;
};

export const truncateText = (text, maxLength = 50, fallback = '') => {
  if (!text) return fallback;
  if (text.length <= maxLength) return text;
  return `${text.substring(0, maxLength).trim()}...`;
};

export const formatFileSize = (bytes, lang = 'ar') => {
  if (!bytes || bytes === 0) return isArabic(lang) ? '0 بايت' : '0 Bytes';
  const k = 1024;
  const sizes = isArabic(lang)
    ? ['بايت', 'كيلوبايت', 'ميجابايت', 'جيجابايت']
    : ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  const size = parseFloat((bytes / Math.pow(k, i)).toFixed(1));
  return `${formatNumber(size)} ${sizes[i]}`;
};

export const formatRiwayah = (riwayahKey, lang = 'ar', fallback = 'غير محددة') => {
  if (!riwayahKey) return fallback;
  if (isArabic(lang)) {
    return RIWAYAT_MAP[riwayahKey] || riwayahKey;
  }
  return riwayahKey;
};

export const formatCountry = (countryCode, lang = 'ar', fallback = 'غير محددة') => {
  if (!countryCode) return fallback;
  const country = COUNTRIES_MAP[countryCode.toUpperCase()];
  if (country) {
    return isArabic(lang) ? country.nameAr : country.nameEn;
  }
  return countryCode;
};

// ==========================================
// 5. تنسيق نطاقات الوقت (Time Range) بصيغة 12 ساعة مقروءة بدقة مع عزل BIDI
// ==========================================
export const formatTimeRange = (startTime, endTime, lang = 'ar') => {
  if (!startTime) return '';

  const parseToMinutes = (timeStr) => {
    if (!timeStr) return 0;
    const clean = String(timeStr).trim();
    const parts = clean.replace(/[^\d:]/g, '').split(':');
    let hours = parseInt(parts[0] || 0, 10);
    const minutes = parseInt(parts[1] || 0, 10);
    return hours * 60 + minutes;
  };

  const formatSingleTime = (timeStr) => {
    if (!timeStr) return '';
    const clean = String(timeStr).trim();
    const parts = clean.replace(/[^\d:]/g, '').split(':');
    let hours = parseInt(parts[0] || 0, 10);
    const minutes = parts[1] !== undefined ? parts[1].padStart(2, '0') : '00';

    if (isNaN(hours)) return clean;

    let isPM = false;

    if (hours >= 12) {
      isPM = true;
      if (hours > 12) hours -= 12;
    } else if (hours === 0) {
      hours = 12;
    }

    const formattedHours = String(hours).padStart(2, '0');
    const period = ['ar', 'ur'].includes(String(lang || 'ar').toLowerCase().split('-')[0])
      ? isPM
        ? 'م'
        : 'ص'
      : isPM
      ? 'PM'
      : 'AM';

    // استخدام محارف التوجيه لعزل الوقت وضمان ظهور الرقم ثم الفترة بالشكل السليم
    return `\u202A${formattedHours}:${minutes}\u202C ${period}`;
  };

  let start = startTime;
  let end = endTime;

  if (start && end) {
    const startMins = parseToMinutes(start);
    const endMins = parseToMinutes(end);
    if (startMins > endMins) {
      const temp = start;
      start = end;
      end = temp;
    }
  }

  const startFormatted = formatSingleTime(start);
  const endFormatted = formatSingleTime(end);

  if (!endFormatted) return startFormatted;

  return `${startFormatted} \u200F-\u200F ${endFormatted}`;
};
