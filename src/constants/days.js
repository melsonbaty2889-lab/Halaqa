/* src/constants/days.js */

const tr = (t, key, fallback) =>
  typeof t === 'function' ? t(key, fallback) : fallback;

const DAY_ALIASES = {
  Saturday: [
    'sat', 'saturday', 'السبت', 'سبت',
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
    label: tr(t, 'days.saturday', 'السبت'),
    short: tr(t, 'days.sat', 'سبت')
  },
  {
    value: DAYS_ENUM.SUNDAY,
    label: tr(t, 'days.sunday', 'الأحد'),
    short: tr(t, 'days.sun', 'أحد')
  },
  {
    value: DAYS_ENUM.MONDAY,
    label: tr(t, 'days.monday', 'الإثنين'),
    short: tr(t, 'days.mon', 'إثنين')
  },
  {
    value: DAYS_ENUM.TUESDAY,
    label: tr(t, 'days.tuesday', 'الثلاثاء'),
    short: tr(t, 'days.tue', 'ثلاثاء')
  },
  {
    value: DAYS_ENUM.WEDNESDAY,
    label: tr(t, 'days.wednesday', 'الأربعاء'),
    short: tr(t, 'days.wed', 'أربعاء')
  },
  {
    value: DAYS_ENUM.THURSDAY,
    label: tr(t, 'days.thursday', 'الخميس'),
    short: tr(t, 'days.thu', 'خميس')
  },
  {
    value: DAYS_ENUM.FRIDAY,
    label: tr(t, 'days.friday', 'الجمعة'),
    short: tr(t, 'days.fri', 'جمعة')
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

export default getDaysOptions;
