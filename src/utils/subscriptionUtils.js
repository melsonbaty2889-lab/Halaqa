// src/utils/subscriptionUtils.js

export function formatCurrencyAmount(amount, currencyCode = 'EGP', t = (k) => k) {
  const num = Number(amount || 0);
  const formattedNumber = num.toLocaleString('ar-EG');
  const cleanCode = String(currencyCode || 'EGP').trim().toUpperCase();

  const symbols = {
    EGP: t('currency.egp') !== 'currency.egp' ? t('currency.egp') : 'ج.م',
    SAR: t('currency.sar') !== 'currency.sar' ? t('currency.sar') : 'ر.س',
    USD: t('currency.usd') !== 'currency.usd' ? t('currency.usd') : '$',
  };

  const symbol = symbols[cleanCode] || cleanCode;
  return `${formattedNumber} ${symbol}`;
}

export function getAcademySubscriptionInfo(academy, t = (k) => k) {
  if (!academy) {
    return {
      isTrial: true,
      planDuration: 'monthly',
      statusText: t('subscription.status.trial') || 'تجريبي',
      expiryDate: null,
      daysLeft: 0,
      currency: 'EGP',
      price: 0,
      priceFormatted: formatCurrencyAmount(0, 'EGP', t),
    };
  }

  const rawSub = academy?.saas_subscriptions;
  const sub = Array.isArray(rawSub) ? rawSub[0] : rawSub;

  const isSubActive = Boolean(sub && sub.status === 'active');
  const now = new Date();

  const targetExpiry = isSubActive
    ? sub?.expires_at
    : sub?.trial_ends_at || sub?.expires_at || null;

  let daysLeft = 0;
  if (targetExpiry) {
    const diff = new Date(targetExpiry).getTime() - now.getTime();
    daysLeft = Math.max(0, Math.ceil(diff / (1000 * 60 * 60 * 24)));
  }

  const planDuration = sub?.plan_duration === 'yearly' ? 'yearly' : 'monthly';

  let statusText = t('subscription.status.trial') || 'تجريبي';
  if (sub?.status === 'pending_verification') {
    statusText = t('subscription.status.pendingTitle') || 'طلب الاشتراك قيد المراجعة والتحقق';
  } else if (isSubActive) {
    statusText =
      planDuration === 'yearly'
        ? t('subscription.plans.yearly.title') || 'الاستقرار الأكاديمي (سنوي)'
        : t('subscription.plans.monthly.title') || 'الوصول المرن (شهري)';
  }

  const currency = sub?.currency || academy?.currency || 'EGP';
  const price = Number(sub?.price || 0);

  return {
    isTrial: !isSubActive && sub?.status !== 'pending_verification',
    planDuration,
    statusText,
    expiryDate: targetExpiry,
    daysLeft,
    currency,
    price,
    priceFormatted: formatCurrencyAmount(price, currency, t),
  };
}

export async function checkAcademyHasActiveYearlySubscription(supabaseClient, academyId) {
  if (!supabaseClient || !academyId) return false;

  try {
    const { data, error } = await supabaseClient
      .from('saas_subscriptions')
      .select('plan_duration, status, expires_at')
      .eq('academy_id', academyId)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error || !data) return false;

    const isYearly = data.plan_duration === 'yearly';
    const isActive = data.status === 'active';
    const isNotExpired =
      !data.expires_at || new Date(data.expires_at).getTime() > Date.now();

    return Boolean(isYearly && isActive && isNotExpired);
  } catch {
    return false;
  }
}
