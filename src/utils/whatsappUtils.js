/**
 * أدوات تنفيذ وإرسال رسائل الواتساب
 * تعتمد على القوالب المحايدة وتمرير خيارات التدويل والأكاديمية.
 */

import { formatPhoneNumber, normalizePhone } from './formatters';
import { normalizeNotificationLocale } from '@/constants/notificationConstants';
import {
  getAttendanceReportTemplate,
  getSubscriptionReminderTemplate,
  getAchievementTemplate,
} from './whatsappTemplates';

const resolveRecipientPhone = (participant, countryCode) => {
  const rawPhone =
    participant?.resolved_phone ||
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

  const digitsOnly = String(normalized || '').replace(/\D/g, '');
  if (!digitsOnly || digitsOnly.length < 8) {
    return { ok: false, error: 'INVALID_PHONE', phone: '' };
  }

  return { ok: true, error: null, phone: digitsOnly };
};

const openWhatsAppLink = (cleanPhone, text) => {
  if (typeof window === 'undefined') return false;
  const encodedText = encodeURIComponent(text || '');
  const url = `https://wa.me/${cleanPhone}?text=${encodedText}`;

  const newWindow = window.open(url, '_blank', 'noopener,noreferrer');
  if (!newWindow) return false;
  newWindow.opener = null;
  return true;
};

const normalizeTemplateOptions = (options = {}) => {
  const { countryCode, locale, ...rest } = options || {};
  return {
    countryCode,
    templateOptions: {
      ...rest,
      ...(locale ? { locale: normalizeNotificationLocale(locale, 'ar') } : {}),
    },
  };
};

const dispatchWhatsAppMessage = (participant, options, buildMessageText) => {
  const { countryCode, templateOptions } = normalizeTemplateOptions(options);
  const phoneCheck = resolveRecipientPhone(participant, countryCode);
  if (!phoneCheck.ok) {
    return { success: false, error: phoneCheck.error };
  }

  const messageText = buildMessageText(templateOptions);
  const opened = openWhatsAppLink(phoneCheck.phone, messageText);
  if (!opened) {
    return { success: false, error: 'POPUP_BLOCKED' };
  }
  return { success: true };
};

export const buildWhatsAppReportLink = (
  participant,
  messageText = '',
  countryCode = ''
) => {
  const phoneCheck = resolveRecipientPhone(participant, countryCode);
  if (!phoneCheck.ok) return '#';
  const encodedText = encodeURIComponent(messageText || '');
  return `https://wa.me/${phoneCheck.phone}?text=${encodedText}`;
};

export const sendWhatsAppAttendanceReport = (
  participant,
  record = {},
  selectedDate = '',
  options = {}
) =>
  dispatchWhatsAppMessage(participant, options, (templateOptions) =>
    getAttendanceReportTemplate(participant, record, selectedDate, templateOptions)
  );

export const sendSubscriptionReminder = (
  participant,
  amount,
  dueDateOrPeriod = '',
  options = {}
) =>
  dispatchWhatsAppMessage(participant, options, (templateOptions) =>
    getSubscriptionReminderTemplate(
      participant,
      amount,
      dueDateOrPeriod,
      templateOptions
    )
  );

export const sendAchievementCongratulation = (
  participant,
  milestoneTitle,
  options = {}
) =>
  dispatchWhatsAppMessage(participant, options, (templateOptions) =>
    getAchievementTemplate(participant, milestoneTitle, templateOptions)
  );
