/* src/utils/timeUtils.js */
import { formatDigits } from './formatters';

export const DEFAULT_TIMEZONE = 'Africa/Cairo';

export function getBrowserTimezone(fallback = DEFAULT_TIMEZONE) {
  try {
    if (typeof Intl !== 'undefined' && typeof Intl.DateTimeFormat === 'function') {
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
      if (tz && typeof tz === 'string' && tz.trim() !== '') {
        return tz;
      }
    }
  } catch {
    // تجاهل أخطاء المتصفح والرجوع للـ fallback
  }
  return fallback;
}

export function normalizeTimeFormat(timeFormat, fallback = '12h') {
  if (timeFormat === '24h' || timeFormat === '12h') return timeFormat;
  return fallback === '24h' ? '24h' : '12h';
}

export function parseClockMinutes(timeStr) {
  if (!timeStr || typeof timeStr !== 'string') return null;
  const clean = formatDigits(timeStr).trim();
  const parts = clean.split(':');
  if (parts.length < 2) return null;

  const hours = Number(parts[0]);
  const minutes = Number(parts[1]);

  if (
    Number.isNaN(hours) ||
    Number.isNaN(minutes) ||
    hours < 0 ||
    hours > 23 ||
    minutes < 0 ||
    minutes > 59
  ) {
    return null;
  }

  return hours * 60 + minutes;
}

export function minutesToClockString(totalMinutes) {
  const normalized = ((totalMinutes % 1440) + 1440) % 1440;
  const hours = Math.floor(normalized / 60);
  const minutes = normalized % 60;
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
}

export function formatClockDuration(startTime, endTime, lang = 'ar') {
  const startMins = parseClockMinutes(startTime);
  const endMins = parseClockMinutes(endTime);
  if (startMins === null || endMins === null || endMins <= startMins) return '';

  const diff = endMins - startMins;
  const hours = Math.floor(diff / 60);
  const mins = diff % 60;
  const cleanLang = String(lang || 'ar').toLowerCase().split('-')[0];
  const isArOrUr = ['ar', 'ur'].includes(cleanLang);

  if (hours > 0 && mins > 0) {
    return formatDigits(isArOrUr ? `${hours} س و ${mins} د` : `${hours}h ${mins}m`);
  }
  if (hours > 0) {
    return formatDigits(isArOrUr ? `${hours} ساعة` : `${hours}h`);
  }
  return formatDigits(isArOrUr ? `${mins} دقيقة` : `${mins}m`);
}

export function formatTimeWithFormat(timeStr, timeFormat = '12h', lang = 'ar') {
  const totalMinutes = parseClockMinutes(timeStr);
  if (totalMinutes === null) return formatDigits(timeStr || '');

  const hours24 = Math.floor(totalMinutes / 60);
  const minutes = String(totalMinutes % 60).padStart(2, '0');
  const format = normalizeTimeFormat(timeFormat);
  const cleanLang = String(lang || 'ar').toLowerCase().split('-')[0];
  const isArOrUr = ['ar', 'ur'].includes(cleanLang);

  if (format === '24h') {
    return `\u200E${formatDigits(`${String(hours24).padStart(2, '0')}:${minutes}`)}\u200E`;
  }

  const period = hours24 >= 12 ? (isArOrUr ? 'م' : 'PM') : (isArOrUr ? 'ص' : 'AM');
  const hours12 = hours24 % 12 === 0 ? 12 : hours24 % 12;
  return `\u200E${formatDigits(`${String(hours12).padStart(2, '0')}:${minutes} ${period}`)}\u200E`;
}

function getTimezoneOffsetMinutes(timeZone, referenceDate = new Date()) {
  try {
    const formatter = new Intl.DateTimeFormat('en-US', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
      numberingSystem: 'latn'
    });

    const parts = formatter.formatToParts(referenceDate);
    const map = {};
    for (const p of parts) {
      if (p.type !== 'literal') map[p.type] = p.value;
    }

    const year = Number(map.year);
    const month = Number(map.month) - 1;
    const day = Number(map.day);
    const hour = Number(map.hour) === 24 ? 0 : Number(map.hour);
    const minute = Number(map.minute);

    const asUtcMillis = Date.UTC(year, month, day, hour, minute, 0);
    const actualUtcMillis = Date.UTC(
      referenceDate.getUTCFullYear(),
      referenceDate.getUTCMonth(),
      referenceDate.getUTCDate(),
      referenceDate.getUTCHours(),
      referenceDate.getUTCMinutes(),
      0
    );

    return Math.round((asUtcMillis - actualUtcMillis) / 60000);
  } catch {
    return 0;
  }
}

export function convertTimeBetweenZones(
  timeStr,
  fromTimezone = DEFAULT_TIMEZONE,
  toTimezone = DEFAULT_TIMEZONE,
  referenceDate = new Date()
) {
  const startMinutes = parseClockMinutes(timeStr);
  if (startMinutes === null) {
    return {
      time: formatDigits(timeStr || ''),
      dayShift: 0,
      fromTimezone,
      toTimezone
    };
  }

  const safeFrom = fromTimezone || DEFAULT_TIMEZONE;
  const safeTo = toTimezone || safeFrom;

  if (safeFrom === safeTo) {
    return {
      time: minutesToClockString(startMinutes),
      dayShift: 0,
      fromTimezone: safeFrom,
      toTimezone: safeTo
    };
  }

  const fromOffset = getTimezoneOffsetMinutes(safeFrom, referenceDate);
  const toOffset = getTimezoneOffsetMinutes(safeTo, referenceDate);
  const diffMinutes = toOffset - fromOffset;
  const rawConverted = startMinutes + diffMinutes;

  const dayShift = Math.floor(rawConverted / 1440);
  const convertedTime = minutesToClockString(rawConverted);

  return {
    time: convertedTime,
    dayShift,
    fromTimezone: safeFrom,
    toTimezone: safeTo
  };
}

export function formatConvertedSlotRange({
  startTime,
  endTime,
  fromTimezone = DEFAULT_TIMEZONE,
  toTimezone = DEFAULT_TIMEZONE,
  timeFormat = '12h',
  lang = 'ar',
  referenceDate = new Date()
}) {
  const startConverted = convertTimeBetweenZones(
    startTime,
    fromTimezone,
    toTimezone,
    referenceDate
  );
  const endConverted = convertTimeBetweenZones(
    endTime,
    fromTimezone,
    toTimezone,
    referenceDate
  );

  return {
    startTime: startConverted.time,
    endTime: endConverted.time,
    startFormatted: formatTimeWithFormat(startConverted.time, timeFormat, lang),
    endFormatted: formatTimeWithFormat(endConverted.time, timeFormat, lang),
    dayShift: startConverted.dayShift,
    endDayShift: endConverted.dayShift,
    fromTimezone: startConverted.fromTimezone,
    toTimezone: startConverted.toTimezone
  };
}
