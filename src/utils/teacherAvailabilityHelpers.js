/* src/utils/teacherAvailabilityHelpers.js */
import { DAYS_ENUM } from '@/constants/days';

export const createEmptySlot = (
  defaultDay = DAYS_ENUM.SATURDAY,
  start_time = '',
  end_time = ''
) => ({
  tempId: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
  day_of_week: defaultDay,
  start_time,
  end_time
});

export const isolateLtrText = (text) => `\u2066${String(text ?? '')}\u2069`;

export const formatSlotsCountText = (count, t, isArabic) => {
  const n = Number(count) || 0;
  if (!isArabic) {
    return `${n} ${
      n === 1
        ? t('teachers.slotWordSingular', 'slot')
        : t('teachers.slotsWord', 'slots')
    }`;
  }
  if (n === 1) return t('teachers.slotOne', 'فترة واحدة');
  if (n === 2) return t('teachers.slotTwoOnly', 'فترتان');
  if (n === 0 || (n >= 3 && n <= 10)) {
    return `${n} ${t('teachers.slotsWord', 'فترات')}`;
  }
  return `${n} ${t('teachers.slotSingularUnit', 'فترة')}`;
};

export const formatFriendlySaveError = (
  rawMessage,
  fallbackPrefix,
  overlapText,
  timeOrderText
) => {
  const cleanMsg = String(rawMessage || '').trim();
  if (/overlap_error/i.test(cleanMsg)) {
    return cleanMsg.replace(/^.*?overlap_error\s*:\s*/i, '').trim() || overlapText;
  }
  if (/chk_teacher_availability_time_order/i.test(cleanMsg)) {
    return timeOrderText;
  }
  return `${fallbackPrefix}${cleanMsg}`;
};

export const resolveHalaqaTitle = (halaqa, currentLang, isRtl) => {
  if (!halaqa) return '';
  if (typeof halaqa.name === 'object' && halaqa.name !== null) {
    return (
      halaqa.name[currentLang] ||
      (isRtl ? halaqa.name.ar || halaqa.name.en : halaqa.name.en || halaqa.name.ar) ||
      halaqa.name.tr ||
      halaqa.name.fr ||
      halaqa.name.ur ||
      halaqa.name.id ||
      Object.values(halaqa.name).find((v) => typeof v === 'string' && v.trim() !== '') ||
      ''
    );
  }
  return halaqa.name || '';
};
