/* src/constants/timezones.js */

const tr = (t, key, fallback) =>
  typeof t === 'function' ? t(key, fallback) : fallback;

export const getTimezoneOptions = (t) => [
  {
    value: 'UTC',
    label: tr(t, 'timezones.utc', 'التوقيت العالمي المنسق (UTC+0)')
  },
  {
    value: 'Africa/Cairo',
    label: tr(t, 'timezones.cairo', 'القاهرة، مصر (UTC+2 / UTC+3)')
  },
  {
    value: 'Asia/Riyadh',
    label: tr(t, 'timezones.riyadh', 'الرياض / مكة المكرمة، السعودية (UTC+3)')
  },
  {
    value: 'Asia/Dubai',
    label: tr(t, 'timezones.dubai', 'دبي، الإمارات (UTC+4)')
  },
  {
    value: 'Europe/Istanbul',
    label: tr(t, 'timezones.istanbul', 'إسطنبول، تركيا (UTC+3)')
  },
  {
    value: 'Asia/Jakarta',
    label: tr(t, 'timezones.jakarta', 'جاكرتا، إندونيسيا (UTC+7)')
  },
  {
    value: 'Asia/Karachi',
    label: tr(t, 'timezones.karachi', 'كراتشي، باكستان (UTC+5)')
  },
  {
    value: 'Europe/Paris',
    label: tr(t, 'timezones.paris', 'باريس، فرنسا (UTC+1 / UTC+2)')
  },
  {
    value: 'America/New_York',
    label: tr(t, 'timezones.newYork', 'نيويورك، الولايات المتحدة (UTC-5 / UTC-4)')
  }
];

export const getTimezoneLabel = (value, t) => {
  const found = getTimezoneOptions(t).find((item) => item.value === value);
  return found ? found.label : value || '';
};

export default getTimezoneOptions;
