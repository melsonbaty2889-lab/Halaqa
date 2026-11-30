/* src/constants/days.js */

const DAY_ALIASES = {
  Saturday: [
    'sat', 'saturday', 'السبت', 'الاحد', 'سبت',
    'samedi', 'sam',
    'cumartesi', 'cmt',
    'ہفتہ', 'ہفتہ وار',
    'sabtu', 'sab'
  ],
  Sunday: [
    'sun', 'sunday', 'الأحد', 'الاحد', 'أحد', 'احد',
    'dimanche', 'dim',
    'pazar', 'paz',
    'اتوار',
    'minggu', 'min', 'ahad'
  ],
  Monday: [
    'mon', 'monday', 'الإثنين', 'الاثنين', 'إثنين', 'اثنين',
    'lundi', 'lun',
    'pazartesi', 'pts',
    'پیر', 'سوموار',
    'senin', 'sen'
  ],
  Tuesday: [
    'tue', 'tuesday', 'الثلاثاء', 'ثلاثاء',
    'mardi', 'mar',
    'salı', 'sali', 'sal',
    'منگل',
    'selasa', 'sel'
  ],
  Wednesday: [
    'wed', 'wednesday', 'الأربعاء', 'الاربعاء', 'أربعاء', 'اربعاء',
    'mercredi', 'mer',
    'çarşamba', 'carsamba', 'çar',
    'بدھ',
    'rabu', 'rab'
  ],
  Thursday: [
    'thu', 'thursday', 'الخميس', 'خميس',
    'jeudi', 'jeu',
    'perşembe', 'persembe', 'per',
    'جمعرات', 'جمعہ رات',
    'kamis', 'kam'
  ],
  Friday: [
    'fri', 'friday', 'الجمعة', 'جمعة',
    'vendredi', 'ven',
    'cuma', 'cum',
    'جمعہ',
    'jumat', 'jum\'at', 'jum'
  ]
};

export const DAYS_ENUM = {
  SATURDAY: 'Saturday',
  SUNDAY: 'Sunday',
  MONDAY: 'Monday',
  TUESDAY: 'Tuesday',
  WEDNESDAY: 'Wednesday',
  THURSDAY: 'Thursday',
  FRIDAY: 'Friday'
};

export const getDaysOptions = (t) => [
  {
    value: DAYS_ENUM.SATURDAY,
    label: typeof t === 'function' ? t('days.saturday', 'السبت') : 'السبت',
    short: typeof t === 'function' ? t('days.sat', 'سبت') : 'سبت'
  },
  {
    value: DAYS_ENUM.SUNDAY,
    label: typeof t === 'function' ? t('days.sunday', 'الأحد') : 'الأحد',
    short: typeof t === 'function' ? t('days.sun', 'أحد') : 'أحد'
  },
  {
    value: DAYS_ENUM.MONDAY,
    label: typeof t === 'function' ? t('days.monday', 'الإثنين') : 'الإثنين',
    short: typeof t === 'function' ? t('days.mon', 'إثنين') : 'إثنين'
  },
  {
    value: DAYS_ENUM.TUESDAY,
    label: typeof t === 'function' ? t('days.tuesday', 'الثلاثاء') : 'الثلاثاء',
    short: typeof t === 'function' ? t('days.tue', 'ثلاثاء') : 'ثلاثاء'
  },
  {
    value: DAYS_ENUM.WEDNESDAY,
    label: typeof t === 'function' ? t('days.wednesday', 'الأربعاء') : 'الأربعاء',
    short: typeof t === 'function' ? t('days.wed', 'أربعاء') : 'أربعاء'
  },
  {
    value: DAYS_ENUM.THURSDAY,
    label: typeof t === 'function' ? t('days.thursday', 'الخميس') : 'الخميس',
    short: typeof t === 'function' ? t('days.thu', 'خميس') : 'خميس'
  },
  {
    value: DAYS_ENUM.FRIDAY,
    label: typeof t === 'function' ? t('days.friday', 'الجمعة') : 'الجمعة',
    short: typeof t === 'function' ? t('days.fri', 'جمعة') : 'جمعة'
  }
];

export const normalizeDayValue = (dayStr) => {
  if (!dayStr) return '';
  const safe = String(dayStr).trim().toLowerCase();

  for (const [canonical, aliases] of Object.entries(DAY_ALIASES)) {
    if (canonical.toLowerCase() === safe || aliases.includes(safe)) {
      return canonical;
    }
  }

  return String(dayStr).trim();
};

export const getDayLabel = (dayValue, t) => {
  const normalizedValue = normalizeDayValue(dayValue);
  const options = getDaysOptions(t);
  const found = options.find(
    (d) => d.value.toLowerCase() === String(normalizedValue || '').toLowerCase()
  );
  return found ? found.label : dayValue;
};
