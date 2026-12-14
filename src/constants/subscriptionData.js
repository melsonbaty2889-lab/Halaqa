// src/constants/subscriptionData.js

export const SUBSCRIPTION_PLANS = {
  EGP: {
    code: 'EGP',
    currencyKey: 'subscription.currencies.egp',
    defaultCurrency: 'ج.م',
    currencyCode: 'EGP',
    plans: {
      monthly: { price: 195, periodDays: 30 },
      yearly: {
        price: 1800,
        periodDays: 365,
        badgeAr: 'توفير شهرين مجاناً 🔥',
        badgeEn: 'Save 2 Months 🔥',
        badgeFr: '2 mois gratuits 🔥',
        badgeTr: '2 Ay Ücretsiz 🔥',
        badgeUr: '2 ماہ مفت حاصل کریں 🔥',
        badgeId: 'Hemat 2 Bulan 🔥'
      }
    }
  },
  SAR: {
    code: 'SAR',
    currencyKey: 'subscription.currencies.sar',
    defaultCurrency: 'ر.س',
    currencyCode: 'SAR',
    plans: {
      monthly: { price: 75, periodDays: 30 },
      yearly: {
        price: 750,
        periodDays: 365,
        badgeAr: 'توفير شهرين مجاناً 🔥',
        badgeEn: 'Save 2 Months 🔥',
        badgeFr: '2 mois gratuits 🔥',
        badgeTr: '2 Ay Ücretsiz 🔥',
        badgeUr: '2 ماہ مفت حاصل کریں 🔥',
        badgeId: 'Hemat 2 Bulan 🔥'
      }
    }
  },
  USD: {
    code: 'USD',
    currencyKey: 'subscription.currencies.usd',
    defaultCurrency: '$',
    currencyCode: 'USD',
    plans: {
      monthly: { price: 15, periodDays: 30 },
      yearly: {
        price: 140,
        periodDays: 365,
        badgeAr: 'توفير شهرين مجاناً 🔥',
        badgeEn: 'Save 2 Months 🔥',
        badgeFr: '2 mois gratuits 🔥',
        badgeTr: '2 Ay Ücretsiz 🔥',
        badgeUr: '2 ماہ مفت حاصل کریں 🔥',
        badgeId: 'Hemat 2 Bulan 🔥'
      }
    }
  }
};

SUBSCRIPTION_PLANS.egypt = SUBSCRIPTION_PLANS.EGP;
SUBSCRIPTION_PLANS.gcc = SUBSCRIPTION_PLANS.SAR;
SUBSCRIPTION_PLANS.global = SUBSCRIPTION_PLANS.USD;

export const COUPON_CODES = {
  HALAQA10: 10,
  SAVE10: 10,
  FOUNDERS20: 20,
  WELCOME20: 20
};

export const detectUserCurrencyRegion = (userLoc = '') => {
  try {
    const locUpper = String(userLoc || '').toUpperCase();
    const gccCountryCodes = ['SA', 'KW', 'AE', 'QA', 'BH', 'OM'];

    if (locUpper) {
      if (locUpper.includes('EG')) return 'EGP';
      if (gccCountryCodes.some((code) => locUpper.includes(code))) return 'SAR';
      if (locUpper !== 'GLOBAL') return 'USD';
    }

    if (typeof navigator !== 'undefined') {
      const userLocale = (navigator.language || navigator.userLanguage || '').toLowerCase();
      if (userLocale.includes('-eg')) return 'EGP';
      if (
        userLocale.includes('-sa') ||
        userLocale.includes('-ae') ||
        userLocale.includes('-kw') ||
        userLocale.includes('-qa') ||
        userLocale.includes('-bh') ||
        userLocale.includes('-om')
      ) {
        return 'SAR';
      }
    }

    if (typeof Intl !== 'undefined' && Intl.DateTimeFormat) {
      const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
      if (timeZone.includes('Cairo') || timeZone.includes('Africa/Cairo')) {
        return 'EGP';
      }
      if (
        timeZone.includes('Riyadh') ||
        timeZone.includes('Dubai') ||
        timeZone.includes('Kuwait') ||
        timeZone.includes('Qatar') ||
        timeZone.includes('Bahrain') ||
        timeZone.includes('Muscat')
      ) {
        return 'SAR';
      }
    }

    return 'USD';
  } catch (err) {
    console.error('🚨 Error detecting user currency region:', err);
    return 'USD';
  }
};

export const detectUserRegion = detectUserCurrencyRegion;

export const getPrices = (t = (key) => key) => {
  const result = {};
  const activeKeys = ['EGP', 'SAR', 'USD'];

  activeKeys.forEach((region) => {
    const regData = SUBSCRIPTION_PLANS[region];
    const translatedCurr = typeof t === 'function' ? t(regData.currencyKey) : '';
    result[region] = {
      monthly: regData.plans.monthly.price,
      yearly: regData.plans.yearly.price,
      curr: translatedCurr && translatedCurr !== regData.currencyKey ? translatedCurr : regData.defaultCurrency
    };
  });

  result.egypt = result.EGP;
  result.gcc = result.SAR;
  result.global = result.USD;

  return result;
};

export const validateCoupon = (code) => {
  const formattedCode = String(code || '').trim().toUpperCase();
  if (formattedCode && Object.prototype.hasOwnProperty.call(COUPON_CODES, formattedCode)) {
    return {
      valid: true,
      discountPercent: COUPON_CODES[formattedCode],
      code: formattedCode
    };
  }
  return { valid: false, discountPercent: 0, code: null };
};

export const calculateFinalPrice = (basePrice, discountPercent = 0) => {
  const numericPrice = Number(basePrice);
  const safeBase = Number.isFinite(numericPrice) && numericPrice > 0 ? numericPrice : 0;
  const numericDiscount = Number(discountPercent);
  if (!Number.isFinite(numericDiscount) || numericDiscount <= 0) return safeBase;
  const clampedDiscount = Math.min(100, Math.max(0, numericDiscount));
  const discounted = safeBase * (1 - clampedDiscount / 100);
  return Math.max(0, Math.round(discounted));
};
