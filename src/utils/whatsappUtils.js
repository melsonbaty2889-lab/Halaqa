/**
 * أدوات تنفيذ وإرسال رسائل الواتساب
 * تعتمد على القوالب المحايدة وتمرير خيارات التدويل والأكاديمية.
 */

import { formatPhoneNumber, normalizePhone } from './formatters';
import {
  getAttendanceReportTemplate,
  getSubscriptionReminderTemplate,
  getAchievementTemplate,
} from './whatsappTemplates';

const resolveRecipientPhone = (participant, countryCode) => {
  const rawPhone =
    participant?.parent_whatsapp ||
    participant?.parent_phone ||
    participant?.phone ||
    '';

  if (!rawPhone) {
    return { ok: false, error: 'NO_PHONE', phone: '' };
  }

  const normalized =
    typeof normalizePhone === 'function'
      ? normalizePhone(rawPhone, countryCode)
      : String(formatPhoneNumber(rawPhone) || '').replace(/\D/g, '');

  if (!normalized || normalized.length < 8) {
    return { ok: false, error: 'INVALID_PHONE', phone: '' };
  }

  return { ok: true, error: null, phone: normalized };
};

const openWhatsAppLink = (cleanPhone, text) => {
  if (typeof window === 'undefined') return false;
  const encodedText = encodeURIComponent(text || '');
  const url = `https://wa.me/${cleanPhone}?text=${encodedText}`;

  const newWindow = window.open(url, '_blank', 'noopener,noreferrer');
  if (newWindow) newWindow.opener = null;
  return true;
};

export const sendWhatsAppAttendanceReport = (
  participant,
  record = {},
  selectedDate = '',
  options = {}
) => {
  const { countryCode, ...templateOptions } = options || {};
  const phoneCheck = resolveRecipientPhone(participant, countryCode);
  if (!phoneCheck.ok) {
    return { success: false, error: phoneCheck.error };
  }

  const messageText = getAttendanceReportTemplate(
    participant,
    record,
    selectedDate,
    templateOptions
  );
  openWhatsAppLink(phoneCheck.phone, messageText);
  return { success: true };
};

export const sendSubscriptionReminder = (
  participant,
  amount,
  dueDateOrPeriod = '',
  options = {}
) => {
  const { countryCode, ...templateOptions } = options || {};
  const phoneCheck = resolveRecipientPhone(participant, countryCode);
  if (!phoneCheck.ok) {
    return { success: false, error: phoneCheck.error };
  }

  const messageText = getSubscriptionReminderTemplate(
    participant,
    amount,
    dueDateOrPeriod,
    templateOptions
  );
  openWhatsAppLink(phoneCheck.phone, messageText);
  return { success: true };
};

export const sendAchievementCongratulation = (
  participant,
  milestoneTitle,
  options = {}
) => {
  const { countryCode, ...templateOptions } = options || {};
  const phoneCheck = resolveRecipientPhone(participant, countryCode);
  if (!phoneCheck.ok) {
    return { success: false, error: phoneCheck.error };
  }

  const messageText = getAchievementTemplate(
    participant,
    milestoneTitle,
    templateOptions
  );
  openWhatsAppLink(phoneCheck.phone, messageText);
  return { success: true };
};
