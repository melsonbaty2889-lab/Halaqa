/* src/utils/paymentsHelpers.js */
import { formatName, formatCurrency, formatNumber, formatPhoneNumber } from './formatters';
import { formatGregorianDate, formatHijriDate } from './dateUtils';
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

const parseStudentNotesObj = (student) => {
  if (!student || typeof student !== 'object') return null;
  if (student.notes && typeof student.notes === 'object') return student.notes;
  if (typeof student.notes === 'string') {
    try {
      const parsed = JSON.parse(student.notes);
      return parsed && typeof parsed === 'object' ? parsed : null;
    } catch {
      return null;
    }
  }
  return null;
};

export const isStudentInTrial = (student) => {
  if (!student || typeof student !== 'object') return false;
  if (student.is_trial === true) return true;
  const statusVal = String(student.status || student.enrollment_status || student.trial_status || '')
    .trim()
    .toLowerCase();
  if (['trial', 'in_trial', 'trial_period', 'تجربة', 'فترة تجربة'].includes(statusVal)) {
    return true;
  }
  const notesObj = parseStudentNotesObj(student);
  if (notesObj?.is_trial === true) return true;
  const noteStatus = String(notesObj?.status || notesObj?.trial_status || '')
    .trim()
    .toLowerCase();
  return ['trial', 'in_trial', 'trial_period'].includes(noteStatus);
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

const extractDayOfMonth = (value) => {
  if (!value) return null;
  if (typeof value === 'string') {
    const match = value.trim().match(/^\d{4}-\d{1,2}-(\d{1,2})/);
    if (match) {
      const day = Number(match[1]);
      if (day >= 1 && day <= 31) return day;
    }
  }
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed.getUTCDate();
};

const getEffectiveStartCandidates = (student) => {
  if (!student || typeof student !== 'object') return [];
  const notesObj = parseStudentNotesObj(student);
  return [
    student.official_enrollment_date,
    student.official_start_date,
    student.confirmed_at,
    student.activated_at,
    student.trial_ends_at,
    notesObj?.official_enrollment_date,
    notesObj?.official_start_date,
    notesObj?.trial_ends_at,
    student.enrollment_date,
    student.enrolled_at,
    student.joined_at,
    student.start_date,
    student.created_at
  ];
};

export const getStudentEnrollmentMonth = (student) => {
  if (!student || typeof student !== 'object') return '';
  for (const candidate of getEffectiveStartCandidates(student)) {
    const monthKey = extractMonthKey(candidate);
    if (monthKey) return monthKey;
  }
  return '';
};

export const getStudentEnrollmentDay = (student) => {
  if (!student || typeof student !== 'object') return 1;
  for (const candidate of getEffectiveStartCandidates(student)) {
    const day = extractDayOfMonth(candidate);
    if (day !== null) return Math.min(28, Math.max(1, day));
  }
  return 1;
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

export const resolveDueDateForMonth = (student, monthStr, academyConfig = {}, plansMap = {}) => {
  const match = String(monthStr || '').trim().match(/^(\d{4})-(\d{1,2})$/);
  if (!match) return null;

  const year = Number(match[1]);
  const monthIdx = Number(match[2]) - 1;
  if (!Number.isFinite(year) || !Number.isFinite(monthIdx) || monthIdx < 0 || monthIdx > 11) {
    return null;
  }

  const maxDaysInMonth = new Date(year, monthIdx + 1, 0).getDate();
  const linkedPlan = resolvePlanRecord(student, plansMap);
  const cycleType =
    academyConfig?.billing_cycle_type ||
    academyConfig?.billingCycleType ||
    'first_of_month';

  if (cycleType === 'fixed_day') {
    const fixedDay = Math.min(28, Math.max(1, Number(academyConfig?.billing_due_day ?? academyConfig?.billingDueDay) || 1));
    return new Date(year, monthIdx, Math.min(fixedDay, maxDaysInMonth));
  }

  if (cycleType === 'enrollment_day') {
    const enrollDay = getStudentEnrollmentDay(student);
    return new Date(year, monthIdx, Math.min(enrollDay, maxDaysInMonth));
  }

  if (cycleType === 'cycle_days') {
    const planDays = Number(linkedPlan?.duration_days);
    const configDays = Number(academyConfig?.billing_cycle_days ?? academyConfig?.billingCycleDays);
    const cycleDays = Math.max(1, (Number.isFinite(planDays) && planDays > 0 ? planDays : configDays) || 30);
    const enrollDay = getStudentEnrollmentDay(student);
    const baseDate = new Date(year, monthIdx, Math.min(enrollDay, maxDaysInMonth));
    if (cycleDays !== 30) {
      return new Date(baseDate.getTime() + (cycleDays - 30) * 24 * 60 * 60 * 1000);
    }
    return baseDate;
  }

  return new Date(year, monthIdx, 1);
};

export const formatBillingCalendarDate = (
  dateObj,
  { calendarType = 'gregorian', lang = 'ar', separator = ' • ' } = {}
) => {
  if (!dateObj) return '';
  const date = dateObj instanceof Date ? dateObj : new Date(dateObj);
  if (Number.isNaN(date.getTime())) return '';

  const mode = String(calendarType || 'gregorian').toLowerCase();
  const gregorianText = formatGregorianDate(date, lang);
  const hijriText = formatHijriDate(date, lang);

  if (mode === 'hijri') {
    return hijriText || gregorianText;
  }
  if (mode === 'both') {
    if (gregorianText && hijriText) {
      return `${gregorianText}${separator}${hijriText}`;
    }
    return gregorianText || hijriText;
  }
  return gregorianText || hijriText;
};

export const getExpectedFee = (student, plansMap = {}) => {
  if (!student) return 0;

  const notesObj = parseStudentNotesObj(student);
  const rawNoteFee =
    notesObj && typeof notesObj === 'object' ? notesObj.subscription_fee : undefined;

  if (rawNoteFee !== undefined && rawNoteFee !== null && String(rawNoteFee).trim() !== '') {
    const noteNum = Number(rawNoteFee);
    if (Number.isFinite(noteNum) && noteNum >= 0) {
      return noteNum;
    }
  }

  const linkedPlan = resolvePlanRecord(student, plansMap);
  if (linkedPlan && linkedPlan.price !== undefined && linkedPlan.price !== null) {
    const planNum = Number(linkedPlan.price);
    return Number.isFinite(planNum) && planNum >= 0 ? planNum : 0;
  }

  return 0;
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
