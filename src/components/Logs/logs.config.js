// src/components/Logs/logs.config.js
export const SUPPORTED_LANGS = ['ar', 'en', 'fr', 'tr', 'ur', 'id'];
export const TECHNICAL_KEYS = [
  'id',
  'created_at',
  'updated_at',
  'student_id',
  'group_id',
  'halaqa_id',
  'academy_id',
  'user_id',
  'changed_by',
  'entity_id',
  'ip_address',
  'parent_id',
  'added_by',
  'avatar_url',
  'level_score',
  'current_surah_id',
  'last_payment_date',
  'next_payment_date',
  'last_activity_date',
  'current_quarter_index',
  'freeze_cards_remaining',
  'badges',
  'record_id',
];

const pickLocalizedFromObject = (obj, lang = 'ar') => {
  if (!obj || typeof obj !== 'object') return '';
  const cleanLang = String(lang || 'ar').toLowerCase().split('-')[0];
  const order = [cleanLang, ...SUPPORTED_LANGS.filter((l) => l !== cleanLang)];

  for (const code of order) {
    if (typeof obj[code] === 'string' && obj[code].trim() !== '') {
      return obj[code].trim();
    }
  }

  for (const namedKey of ['full_name', 'name', 'title', 'label']) {
    const candidate = obj[namedKey];
    if (typeof candidate === 'string' && candidate.trim() !== '') {
      return candidate.trim();
    }
    if (candidate && typeof candidate === 'object') {
      const nested = pickLocalizedFromObject(candidate, cleanLang);
      if (nested) return nested;
    }
  }

  return '';
};

export const toHumanValue = (val, t, lang = 'ar') => {
  if (val === null || val === undefined || val === '' || val === '{}') return '—';

  const activeLang = SUPPORTED_LANGS.includes(String(lang || '').toLowerCase().split('-')[0])
    ? String(lang).toLowerCase().split('-')[0]
    : 'ar';

  if (typeof val === 'boolean') {
    if (typeof t === 'function') {
      const translated = t(val ? 'values.true' : 'values.false', {
        defaultValue: val ? 'نعم' : 'لا',
      });
      if (typeof translated === 'string' && translated.trim() !== '') return translated;
      if (translated && typeof translated === 'object') {
        return pickLocalizedFromObject(translated, activeLang) || (val ? 'نعم' : 'لا');
      }
    }
    return val ? 'نعم' : 'لا';
  }

  if (typeof val === 'object') {
    if (Array.isArray(val)) {
      if (val.length === 0) return '—';
      return val
        .map((item) => toHumanValue(item, t, activeLang))
        .filter((item) => item && item !== '—')
        .join(', ');
    }

    const localizedStr = pickLocalizedFromObject(val, activeLang);
    if (localizedStr) return localizedStr;

    try {
      return JSON.stringify(val);
    } catch {
      return '—';
    }
  }

  if (typeof val === 'string' && /^\d{4}-\d{2}-\d{2}(T|\b)/.test(val)) {
    const dateObj = new Date(val);
    if (!Number.isNaN(dateObj.getTime())) {
      try {
        return dateObj.toLocaleString(activeLang, {
          year: 'numeric',
          month: 'short',
          day: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
        });
      } catch {
        return dateObj.toISOString();
      }
    }
  }

  const strVal = String(val).trim();
  const lowerKey = strVal.toLowerCase();

  if (typeof t === 'function') {
    const translationKey = `values.${lowerKey}`;
    const translated = t(translationKey, { defaultValue: '' });
    if (translated && typeof translated === 'string' && translated !== translationKey) {
      return translated;
    }
    if (translated && typeof translated === 'object') {
      const picked = pickLocalizedFromObject(translated, activeLang);
      if (picked) return picked;
    }
  }

  return strVal;
};
