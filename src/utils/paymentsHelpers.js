/* src/utils/paymentsHelpers.js */
import { formatName, formatCurrency, formatNumber, formatPhoneNumber } from './formatters';
import { getSubscriptionReminderTemplate } from './whatsappTemplates';
import { getCurrenciesMap } from '@/constants/currencies';
import { COUNTRIES_MAP } from '@/constants/countries';

export const checkIsPaid = (status, amount = 0, expectedFee = 0) => {
  if (status === 'completed' || status === 'paid' || status === 'مدفوع') {
    return true;
  }
  const paidNum = Number(amount);
  const expectedNum = Number(expectedFee);
  return (
    Number.isFinite(paidNum) &&
    Number.isFinite(expectedNum) &&
    expectedNum > 0 &&
    paidNum >= expectedNum
  );
};

export const checkIsPartial = (status, amount = 0, expectedFee = 0) => {
  if (status === 'completed' || status === 'paid' || status === 'مدفوع') {
    return false;
  }
  if (status === 'partially_paid' || status === 'مدفوع جزئياً') {
    return true;
  }
  const paidNum = Number(amount);
  const expectedNum = Number(expectedFee);
  if (!Number.isFinite(paidNum) || paidNum <= 0) {
    return false;
  }
  if (Number.isFinite(expectedNum) && expectedNum > 0) {
    return paidNum < expectedNum;
  }
  return true;
};

const extractMonthKey = (value) => {
  if (!value) return '';
  if (typeof value === 'string') {
    const trimmed = value.trim();
    const match = trimmed.match(/^(\d{4})-(\d{1,2})/);
    if (match) {
      const year = Number(match[1]);
      const month = Number(match[2]);
      if (year >= 1970 && month >= 1 && month <= 12) {
        return `${year}-${String(month).padStart(2, '0')}`;
      }
    }
  }
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return '';
  return `${parsed.getUTCFullYear()}-${String(parsed.getUTCMonth() + 1).padStart(2, '0')}`;
};

export const getStudentEnrollmentMonth = (student) => {
  if (!student || typeof student !== 'object') return '';
  const candidates = [
    student.enrollment_date,
    student.enrolled_at,
    student.joined_at,
    student.start_date,
    student.created_at
  ];
  for (const candidate of candidates) {
    const monthKey = extractMonthKey(candidate);
    if (monthKey) return monthKey;
  }
  return '';
};

export const isMonthBeforeEnrollment = (student, monthStr) => {
  if (!monthStr) return false;
  const enrollmentMonth = getStudentEnrollmentMonth(student);
  if (!enrollmentMonth) return false;
  const targetMonth = extractMonthKey(monthStr) || String(monthStr).slice(0, 7);
  return targetMonth < enrollmentMonth;
};

const resolvePlanRecord = (student, plansMap = {}) => {
  if (!student) return null;
  if (student.payment_plans && typeof student.payment_plans === 'object') {
    return student.payment_plans;
  }
  if (student.payment_plan && typeof student.payment_plan === 'object') {
    return student.payment_plan;
  }
  if (student.plan && typeof student.plan === 'object') {
    return student.plan;
  }
  const planId = student.plan_id;
  if (planId && plansMap && typeof plansMap === 'object' && plansMap[planId]) {
    return plansMap[planId];
  }
  return null;
};

export const getExpectedFee = (student, plansMap = {}) => {
  if (!student) return 0;
  const linkedPlan = resolvePlanRecord(student, plansMap);
  if (linkedPlan && linkedPlan.price !== undefined && linkedPlan.price !== null) {
    const planNum = Number(linkedPlan.price);
    return Number.isFinite(planNum) && planNum >= 0 ? planNum : 0;
  }

  const notesObj =
    typeof student.notes === 'string'
      ? (() => {
          try {
            return JSON.parse(student.notes);
          } catch {
            return null;
          }
        })()
      : student.notes;

  const rawNoteFee =
    notesObj && typeof notesObj === 'object' ? notesObj.subscription_fee : undefined;
  const num = Number(rawNoteFee);
  return Number.isFinite(num) && num >= 0 ? num : 0;
};

export const resolveStudentName = (student, lang = 'ar', fallback = '') => {
  if (!student) return fallback;
  const rawName = student.name ?? student.full_name ?? '';
  return formatName(rawName, lang, fallback);
};

export const resolveCountryCode = (student, academyCountry) => {
  const code = student?.country_code || student?.country || academyCountry || '';
  const normalized = String(code).trim().toUpperCase();
  return COUNTRIES_MAP[normalized] ? normalized : '';
};

export const resolveCurrencyCode = (student, academyCurrency, t, plansMap = {}) => {
  const map = getCurrenciesMap(t);
  const linkedPlan = resolvePlanRecord(student, plansMap);

  const candidate =
    linkedPlan?.currency ||
    academyCurrency ||
    (typeof window !== 'undefined' ? localStorage.getItem('app_currency') : '') ||
    '';

  const code = String(candidate).trim().toUpperCase();
  if (code && map[code]) return code;
  return code || 'USD';
};

export const formatPaymentAmount = (amount, currencyCode, locale = 'en-US') => {
  const num = Number(amount);
  const safeAmount = Number.isFinite(num) ? num : 0;
  try {
    return formatCurrency(safeAmount, currencyCode || 'USD', locale);
  } catch {
    return `${formatNumber(safeAmount, locale)} ${currencyCode || 'USD'}`.trim();
  }
};

export const getPaymentMethodsForContext = ({ countryCode, academyMethods, t }) => {
  const allDbMethods = [
    { id: 'cash', label: t('payments.methods.cash', 'نقدي') },
    { id: 'bank_transfer', label: t('payments.methods.bankTransfer', 'تحويل بنكي') },
    { id: 'credit_card', label: t('payments.methods.card', 'بطاقة ائتمان') },
    { id: 'paypal', label: t('payments.methods.paypal', 'باي بال') },
    { id: 'stripe', label: t('payments.methods.stripe', 'سترايب') },
    { id: 'other', label: t('payments.methods.other', 'أخرى') },
  ];

  const allowedIds = new Set(allDbMethods.map((m) => m.id));

  if (Array.isArray(academyMethods) && academyMethods.length > 0) {
    const customValid = academyMethods
      .map((m) => (typeof m === 'string' ? { id: m, label: m } : m))
      .filter((m) => m && allowedIds.has(m.id))
      .map((m) => {
        const defaultItem = allDbMethods.find((item) => item.id === m.id);
        return {
          id: m.id,
          label: m.label || defaultItem?.label || m.id,
        };
      });

    if (customValid.length > 0) {
      return customValid;
    }
  }

  return allDbMethods;
};

export const buildPaymentReminderMessage = ({
  student,
  amountText,
  periodText,
  tone = 'encouraging',
  academyName = '',
  isRtl = true,
  lang = null,
  t,
}) => {
  const baseTemplate = getSubscriptionReminderTemplate(
    student,
    amountText,
    periodText,
    isRtl,
    lang
  );

  const academyLine = academyName ? `\n— ${academyName}` : '';

  if (tone === 'official') {
    const officialHeader =
      typeof t === 'function'
        ? t('payments.reminder.officialHeader', 'إشعار رسمي باشتراك')
        : isRtl
          ? 'إشعار رسمي باشتراك'
          : 'Official Subscription Notice';
    return `${officialHeader}\n\n${baseTemplate}${academyLine}`.trim();
  }

  if (tone === 'direct') {
    const directHeader =
      typeof t === 'function'
        ? t('payments.reminder.directHeader', 'تذكير بالاشتراك')
        : isRtl
          ? 'تذكير بالاشتراك'
          : 'Subscription Reminder';
    return `${directHeader}\n\n${baseTemplate}${academyLine}`.trim();
  }

  return `${baseTemplate}${academyLine}`.trim();
};

export const getAvailableChannelsForStudent = (student, t) => {
  const rawPhone = student?.parent_phone || student?.phone || student?.whatsapp || '';
  const cleanPhone = String(rawPhone).replace(/[^\d]/g, '');
  const telegramHandle = String(student?.telegram || student?.telegram_username || '')
    .trim()
    .replace(/^@/, '');
  const email = String(student?.parent_email || student?.email || '').trim();

  const channels = [];

  if (cleanPhone.length >= 7) {
    channels.push({
      id: 'whatsapp',
      label: typeof t === 'function' ? t('payments.channels.whatsapp', 'واتساب') : 'واتساب',
    });
  }

  if (telegramHandle) {
    channels.push({
      id: 'telegram',
      label: typeof t === 'function' ? t('payments.channels.telegram', 'تليجرام') : 'تليجرام',
    });
  }

  if (email) {
    channels.push({
      id: 'email',
      label:
        typeof t === 'function'
          ? t('payments.channels.email', 'البريد الإلكتروني')
          : 'البريد الإلكتروني',
    });
  }

  channels.push({
    id: 'copy',
    label: typeof t === 'function' ? t('payments.channels.copy', 'نسخ النص') : 'نسخ النص',
  });

  return channels;
};

export const dispatchReminderChannel = async ({
  channel,
  student,
  countryCode,
  messageText,
  subjectText = '',
}) => {
  const encodedText = encodeURIComponent(messageText || '');

  if (channel === 'whatsapp') {
    const rawPhone = student?.parent_phone || student?.phone || student?.whatsapp || '';
    const formatted = formatPhoneNumber(rawPhone, countryCode || 'EG');
    const digitsOnly = String(formatted).replace(/[^\d]/g, '');
    if (!digitsOnly) {
      return { ok: false, reason: 'missing_phone' };
    }
    const win = window.open(
      `https://wa.me/${digitsOnly}?text=${encodedText}`,
      '_blank',
      'noopener,noreferrer'
    );
    if (win) win.opener = null;
    return { ok: true };
  }

  if (channel === 'telegram') {
    const handle = String(student?.telegram || student?.telegram_username || '')
      .trim()
      .replace(/^@/, '');
    const url = handle
      ? `https://t.me/${encodeURIComponent(handle)}?text=${encodedText}`
      : `https://t.me/share/url?text=${encodedText}`;
    const win = window.open(url, '_blank', 'noopener,noreferrer');
    if (win) win.opener = null;
    return { ok: true };
  }

  if (channel === 'email') {
    const email = String(student?.parent_email || student?.email || '').trim();
    if (!email) {
      return { ok: false, reason: 'missing_email' };
    }
    const mailtoUrl = `mailto:${encodeURIComponent(email)}?subject=${encodeURIComponent(
      subjectText
    )}&body=${encodedText}`;
    window.location.href = mailtoUrl;
    return { ok: true };
  }

  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(messageText || '');
    return { ok: true, copied: true };
  }

  return { ok: false, reason: 'clipboard_unavailable' };
};
