/* src/utils/scheduleTimeUtils.js */
import React from 'react';
import { DEFAULT_TIMEZONE, formatClockDuration, formatTimeWithFormat } from '@/utils/timeUtils';

export const toWesternDigits = (str) =>
  String(str ?? '').replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)));

export const parseSlotMinutes = (timeStr, { isEndTime = false, startMinutes = null } = {}) => {
  if (!timeStr || typeof timeStr !== 'string') return null;
  const trimmed = toWesternDigits(timeStr).trim().toLowerCase();

  const match12 = trimmed.match(/^(\d{1,2}):(\d{2})(?::\d{2})?\s*(ص|م|am|pm)$/i);
  if (match12) {
    const hour = parseInt(match12[1], 10);
    const minute = parseInt(match12[2], 10);
    if (hour < 1 || hour > 12 || minute < 0 || minute > 59) return null;

    const isAm = match12[3].toLowerCase() === 'ص' || match12[3].toLowerCase() === 'am';
    if (isAm) {
      if (hour === 12) {
        return isEndTime && startMinutes !== null && startMinutes >= 12 * 60 ? 24 * 60 : minute;
      }
      return hour * 60 + minute;
    }

    return (hour === 12 ? 12 : hour + 12) * 60 + minute;
  }

  const match24 = trimmed.match(/^(\d{1,2}):(\d{2})(?::\d{2})?$/);
  if (match24) {
    const hour = parseInt(match24[1], 10);
    const minute = parseInt(match24[2], 10);
    if (hour < 0 || hour > 23 || minute < 0 || minute > 59) return null;

    const total = hour * 60 + minute;
    return isEndTime && hour === 0 && minute === 0 && startMinutes !== null && startMinutes > 0
      ? 24 * 60
      : total;
  }

  return null;
};

export const getSlotRange = (startTime, endTime) => {
  const startMins = parseSlotMinutes(startTime, { isEndTime: false });
  if (startMins === null) return null;
  const endMins = parseSlotMinutes(endTime, { isEndTime: true, startMinutes: startMins });
  if (endMins === null || endMins <= startMins) return null;
  return { startMins, endMins };
};

export const normalizeDbEndTime = (startTime, endTime) => {
  const range = getSlotRange(startTime, endTime);
  if (range && range.endMins === 24 * 60) {
    return '23:59:59';
  }
  return endTime;
};

export const hasTimeOverlap = (startA, endA, startB, endB) => {
  const a = getSlotRange(startA, endA);
  const b = getSlotRange(startB, endB);
  return Boolean(a && b && a.startMins < b.endMins && b.startMins < a.endMins);
};

export const formatClockDisplayText = (rawStr, timeFormat = '12h', locale = 'ar') => {
  const cleaned = toWesternDigits(String(rawStr ?? '').trim());
  const hmMatch = cleaned.match(/(\d{1,2}):(\d{2})/);
  if (!hmMatch) return cleaned;

  const hStr = hmMatch[1];
  const mStr = hmMatch[2];
  const hourNum = parseInt(hStr, 10);
  const minNum = parseInt(mStr, 10);

  if (Number.isNaN(hourNum) || Number.isNaN(minNum)) {
    return `${hStr}:${mStr}`;
  }

  const coreTime = minNum === 0 ? String(hourNum) : `${hStr}:${mStr}`;

  if (timeFormat === '24h') return coreTime;

  const isAr = String(locale || '').toLowerCase().startsWith('ar');
  if (/م|pm/i.test(cleaned)) {
    return `${coreTime} ${isAr ? 'م' : 'PM'}`;
  }
  if (/ص|am/i.test(cleaned)) {
    return `${coreTime} ${isAr ? 'ص' : 'AM'}`;
  }
  return coreTime;
};

export const convertClockTimeBetweenZones = (
  timeStr,
  sourceTz,
  targetTz,
  timeFormat = '12h',
  locale = 'ar',
  referenceDate = new Date()
) => {
  const resolvedSourceTz = sourceTz || DEFAULT_TIMEZONE;
  const resolvedTargetTz = targetTz || DEFAULT_TIMEZONE;
  const formattedBase = formatClockDisplayText(
    formatTimeWithFormat(timeStr, timeFormat, locale),
    timeFormat,
    locale
  );

  if (!timeStr || resolvedSourceTz === resolvedTargetTz) {
    return formattedBase;
  }

  const parts = String(timeStr).trim().split(':');
  const hour = parseInt(parts[0], 10);
  const minute = parseInt(parts[1], 10);
  if (Number.isNaN(hour) || Number.isNaN(minute)) {
    return formattedBase;
  }

  try {
    const y = referenceDate.getUTCFullYear();
    const m = String(referenceDate.getUTCMonth() + 1).padStart(2, '0');
    const d = String(referenceDate.getUTCDate()).padStart(2, '0');
    const hh = String(hour).padStart(2, '0');
    const mm = String(minute).padStart(2, '0');

    const sourceFormatter = new Intl.DateTimeFormat('en-CA', {
      timeZone: resolvedSourceTz,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false
    });

    const guessUtc = new Date(`${y}-${m}-${d}T${hh}:${mm}:00Z`);
    const partsMap = Object.fromEntries(
      sourceFormatter.formatToParts(guessUtc).map((p) => [p.type, p.value])
    );

    const actualInSource = Date.UTC(
      Number(partsMap.year),
      Number(partsMap.month) - 1,
      Number(partsMap.day),
      Number(partsMap.hour === '24' ? '00' : partsMap.hour),
      Number(partsMap.minute),
      Number(partsMap.second || '0')
    );
    const desiredInSource = Date.UTC(y, referenceDate.getUTCMonth(), referenceDate.getUTCDate(), hour, minute, 0);
    const adjustedUtc = new Date(guessUtc.getTime() + (desiredInSource - actualInSource));

    const targetFormatter = new Intl.DateTimeFormat('en-GB', {
      timeZone: resolvedTargetTz,
      hour: '2-digit',
      minute: '2-digit',
      hour12: timeFormat !== '24h'
    });

    return formatClockDisplayText(targetFormatter.format(adjustedUtc), timeFormat, locale);
  } catch {
    return formattedBase;
  }
};

export const buildConvertedSlotDisplay = ({
  startTime,
  endTime,
  sourceTz,
  targetTz,
  timeFormat = '12h',
  locale = 'ar',
  formatTimezoneLabel = (tz) => tz || ''
}) => {
  const resolvedSourceTz = sourceTz || DEFAULT_TIMEZONE;
  const resolvedTargetTz = targetTz || DEFAULT_TIMEZONE;
  const hasDifferentSavedTimezone = Boolean(sourceTz) && resolvedSourceTz !== resolvedTargetTz;

  const displayStart = convertClockTimeBetweenZones(
    startTime,
    resolvedSourceTz,
    resolvedTargetTz,
    timeFormat,
    locale
  );
  const displayEnd = convertClockTimeBetweenZones(
    endTime,
    resolvedSourceTz,
    resolvedTargetTz,
    timeFormat,
    locale
  );

  const originalStart = formatClockDisplayText(
    formatTimeWithFormat(startTime, timeFormat, locale),
    timeFormat,
    locale
  );
  const originalEnd = formatClockDisplayText(
    formatTimeWithFormat(endTime, timeFormat, locale),
    timeFormat,
    locale
  );

  const durationText = formatClockDuration(startTime, endTime, locale);

  return {
    displayStart,
    displayEnd,
    originalStart,
    originalEnd,
    durationText,
    hasDifferentSavedTimezone,
    sourceTimezoneLabel: formatTimezoneLabel(resolvedSourceTz)
  };
};

export function TimeRangeText({
  startText,
  endText,
  className = 'text-xs font-bold text-semantic-textPrimary'
}) {
  return (
    <span dir="ltr" className={`inline-flex items-center gap-1.5 whitespace-nowrap ${className}`}>
      <span>{startText}</span>
      <span className="text-semantic-textMuted">-</span>
      <span>{endText}</span>
    </span>
  );
  }
