/* src/constants/currencies.js */

const tr = (t, key, fallback) =>
  typeof t === 'function' ? t(key, fallback) : fallback;

export const getCurrencies = (t) => [
  // العملات العربية والشرق الأوسط
  { code: 'EGP', symbol: 'ج.م', name: tr(t, 'currencies.egp', 'جنيه مصري'), decimals: 2, countryCode: 'EG' },
  { code: 'SAR', symbol: 'ر.س', name: tr(t, 'currencies.sar', 'ريال سعودي'), decimals: 2, countryCode: 'SA' },
  { code: 'AED', symbol: 'د.إ', name: tr(t, 'currencies.aed', 'درهم إماراتي'), decimals: 2, countryCode: 'AE' },
  { code: 'KWD', symbol: 'د.ك', name: tr(t, 'currencies.kwd', 'دينار كويتي'), decimals: 3, countryCode: 'KW' },
  { code: 'QAR', symbol: 'ر.ق', name: tr(t, 'currencies.qar', 'ريال قطري'), decimals: 2, countryCode: 'QA' },
  { code: 'OMR', symbol: 'ر.ع.', name: tr(t, 'currencies.omr', 'ريال عماني'), decimals: 3, countryCode: 'OM' },
  { code: 'BHD', symbol: 'د.ب.', name: tr(t, 'currencies.bhd', 'دينار بحريني'), decimals: 3, countryCode: 'BH' },
  { code: 'JOD', symbol: 'د.أ', name: tr(t, 'currencies.jod', 'دينار أردني'), decimals: 3, countryCode: 'JO' },
  { code: 'MAD', symbol: 'د.م.', name: tr(t, 'currencies.mad', 'درهم مغربي'), decimals: 2, countryCode: 'MA' },
  { code: 'DZD', symbol: 'د.ج', name: tr(t, 'currencies.dzd', 'دينار جزائري'), decimals: 2, countryCode: 'DZ' },
  { code: 'TND', symbol: 'د.ت', name: tr(t, 'currencies.tnd', 'دينار تونسي'), decimals: 3, countryCode: 'TN' },
  { code: 'IQD', symbol: 'ع.د', name: tr(t, 'currencies.iqd', 'دينار عراقي'), decimals: 3, countryCode: 'IQ' },
  { code: 'LYD', symbol: 'د.ل', name: tr(t, 'currencies.lyd', 'دينار ليبي'), decimals: 3, countryCode: 'LY' },
  { code: 'SDG', symbol: 'ج.س', name: tr(t, 'currencies.sdg', 'جنيه سوداني'), decimals: 2, countryCode: 'SD' },
  { code: 'YER', symbol: 'ر.ي', name: tr(t, 'currencies.yer', 'ريال يمني'), decimals: 2, countryCode: 'YE' },

  // العملات العالمية الرئيسية
  { code: 'USD', symbol: '$', name: tr(t, 'currencies.usd', 'دولار أمريكي'), decimals: 2, countryCode: 'US' },
  { code: 'EUR', symbol: '€', name: tr(t, 'currencies.eur', 'يورو'), decimals: 2, countryCode: 'EU' },
  { code: 'GBP', symbol: '£', name: tr(t, 'currencies.gbp', 'جنيه إسترليني'), decimals: 2, countryCode: 'GB' },
  { code: 'CAD', symbol: 'CA$', name: tr(t, 'currencies.cad', 'دولار كندي'), decimals: 2, countryCode: 'CA' },
  { code: 'TRY', symbol: '₺', name: tr(t, 'currencies.try', 'ليرة تركية'), decimals: 2, countryCode: 'TR' },
  { code: 'AUD', symbol: 'A$', name: tr(t, 'currencies.aud', 'دولار أسترالي'), decimals: 2, countryCode: 'AU' },
  { code: 'CHF', symbol: 'CHF', name: tr(t, 'currencies.chf', 'فرنك سويسري'), decimals: 2, countryCode: 'CH' },
  { code: 'MYR', symbol: 'RM', name: tr(t, 'currencies.myr', 'رينغيت ماليزي'), decimals: 2, countryCode: 'MY' },
  { code: 'INR', symbol: '₹', name: tr(t, 'currencies.inr', 'روبية هندية'), decimals: 2, countryCode: 'IN' }
];

export const getCurrenciesMap = (t) => {
  return getCurrencies(t).reduce((acc, curr) => {
    acc[curr.code] = curr;
    return acc;
  }, {});
};

export const getCurrencyByCode = (code, t) => {
  const normalizedCode = String(code || '').toUpperCase();
  return getCurrencies(t).find((curr) => curr.code === normalizedCode) || null;
};

export const notifyCurrencyChange = (newCurrency) => {
  localStorage.setItem('app_currency', newCurrency);
  window.dispatchEvent(new CustomEvent('currencyChanged', { detail: newCurrency }));
};

export default getCurrencies;
