import i18n from '@/locales/i18n.js';
import { normalizeNotificationLocale } from '@/constants/notificationConstants';
import { resolveLocalizedText } from '@/utils/formatters';
import { buildWhatsAppReportLink } from '@/utils/whatsappUtils';

const escapeRegExp = (str = '') => String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const getTranslatorForLocale = (locale) => {
  const resolvedLocale = normalizeNotificationLocale(locale, 'ar');
  if (typeof i18n?.getFixedT === 'function') {
    return i18n.getFixedT(resolvedLocale);
  }
  return (key, defaultValue) => (i18n?.t ? i18n.t(key, defaultValue) : defaultValue);
};

export const generateWhatsAppLink = (
  participantOrPhone = '',
  message = '',
  defaultCountryCode = ''
) => {
  const participant =
    typeof participantOrPhone === 'object' && participantOrPhone !== null
      ? {
          ...participantOrPhone,
          resolved_phone: participantOrPhone.phone ?? participantOrPhone.resolved_phone ?? '',
        }
      : { phone: participantOrPhone, resolved_phone: participantOrPhone };

  return buildWhatsAppReportLink(participant, message, defaultCountryCode);
};

export const resolveRecipientContact = ({
  student,
  record,
  parentPhoneMap = {},
  localPhoneMap = {},
  adultAgeThreshold = 18,
  safeString,
}) => {
  const toText = (val) =>
    typeof safeString === 'function'
      ? String(safeString(val) || '').trim()
      : String(val || '').trim();

  const studentId = student?.id || record?.student_id;
  const parentPhone =
    toText(localPhoneMap?.[studentId]) ||
    toText(parentPhoneMap?.[studentId]) ||
    toText(student?.parent_phone || record?.parent_phone);

  const studentPhone = toText(
    student?.phone || student?.profile_phone || record?.student_phone
  );

  let age = null;
  if (student?.birth_date) {
    const birth = new Date(student.birth_date);
    if (!Number.isNaN(birth.getTime())) {
      const diff = Date.now() - birth.getTime();
      age = Math.floor(diff / (1000 * 60 * 60 * 24 * 365.25));
    }
  }

  const isAdult =
    typeof student?.is_adult === 'boolean'
      ? student.is_adult
      : age !== null && age >= adultAgeThreshold;

  const preferredChannel = student?.preferred_recipient || record?.preferred_recipient;

  if (preferredChannel === 'student' && studentPhone) {
    return {
      phone: studentPhone,
      recipientType: 'student',
      targetTable: 'profiles',
      hasPhone: true,
    };
  }

  if (preferredChannel === 'parent' && parentPhone) {
    return {
      phone: parentPhone,
      recipientType: 'parent',
      targetTable: 'parents',
      hasPhone: true,
    };
  }

  if (parentPhone && !isAdult) {
    return {
      phone: parentPhone,
      recipientType: 'parent',
      targetTable: 'parents',
      hasPhone: true,
    };
  }

  if (studentPhone && (isAdult || !parentPhone)) {
    return {
      phone: studentPhone,
      recipientType: 'student',
      targetTable: 'profiles',
      hasPhone: true,
    };
  }

  if (parentPhone) {
    return {
      phone: parentPhone,
      recipientType: 'parent',
      targetTable: 'parents',
      hasPhone: true,
    };
  }

  return {
    phone: '',
    recipientType: isAdult ? 'student' : 'parent',
    targetTable: isAdult ? 'profiles' : 'parents',
    hasPhone: false,
  };
};

export const getDefaultReportTemplate = (locale = 'ar') => {
  const t = getTranslatorForLocale(locale);
  return t(
    'reports.default_template',
    'تقرير المتابعة اليومي — {{date}}\nالطالب: {{student_name}}\nالمستلم: {{recipient_type}}\nالحالة: {{status}}\nالحفظ: {{memorization}}\nالمراجعة: {{review}}\nالتقييم: {{rating}}\nملاحظات: {{notes}}'
  );
};

export const getParsedMessage = ({
  student,
  record,
  template,
  formattedDate,
  locale = i18n?.language || 'ar',
  safeString,
  recipientType = 'parent',
}) => {
  const resolvedLocale = normalizeNotificationLocale(locale, 'ar');
  const t = getTranslatorForLocale(resolvedLocale);

  const toText = (val) => resolveLocalizedText(val, resolvedLocale, '');

  const studentName = toText(
    student?.name || student?.student_name || record?.student_name
  );
  const rawStatus = record?.attendance_status || record?.status;
  const statusVal =
    typeof rawStatus === 'string' ? rawStatus.trim().toLowerCase() : rawStatus;

  const formatDateValue = (value) => {
    try {
      return new Intl.DateTimeFormat(resolvedLocale, {
        dateStyle: 'medium',
        numberingSystem: 'latn',
      }).format(value);
    } catch {
      return String(value);
    }
  };

  const getDateDisplay = () => {
    if (!formattedDate) return formatDateValue(new Date());
    if (formattedDate instanceof Date) return formatDateValue(formattedDate);
    return formattedDate;
  };

  const getStatusText = () => {
    if (!statusVal) return t('reports.status.present', 'حاضر');

    const statusMap = {
      present: t('reports.status.present', 'حاضر'),
      absent: t('reports.status.absent', 'غائب'),
      late: t('reports.status.late', 'متأخر'),
      excused: t('reports.status.excused', 'غائب بعذر'),
      holiday: t('reports.status.holiday', 'إجازة'),
    };

    return statusMap[statusVal] || toText(statusVal) || t('reports.status.present', 'حاضر');
  };

  const getGradeText = () => {
    const rawGrade = record?.session_grade ?? record?.rating ?? record?.score;
    if (rawGrade === null || rawGrade === undefined || rawGrade === '') {
      return t('reports.not_specified', 'غير محدد');
    }

    const grade = Number(rawGrade);
    if (Number.isNaN(grade)) return toText(rawGrade);

    if (grade >= 9) return t('reports.grades.excellent', 'ممتاز');
    if (grade >= 7.5) return t('reports.grades.very_good', 'جيد جداً');
    if (grade >= 6) return t('reports.grades.needs_focus', 'يحتاج تركيز');
    return t('reports.grades.needs_improvement', 'يحتاج تحسين');
  };

  const recipientLabel =
    recipientType === 'student'
      ? t('reports.recipient.student', 'الطالب')
      : t('reports.recipient.parent', 'ولي الأمر');

  const memorizationText =
    toText(record?.new_memorization || record?.memorization) ||
    (statusVal === 'absent' ? '---' : t('reports.no_recitation', 'لا يوجد تسميع'));

  const reviewText =
    toText(record?.review || record?.revision || record?.review_text) || '---';

  const baseTemplate =
    typeof template === 'string' && template.trim()
      ? template
      : getDefaultReportTemplate(resolvedLocale);

  const tokenValues = {
    student_name: studentName || t('reports.placeholders.student_name', 'الطالب'),
    date: getDateDisplay(),
    status: getStatusText(),
    memorization: memorizationText,
    review: reviewText,
    rating: getGradeText(),
    test_name:
      toText(record?.testName || record?.test_name) ||
      t('reports.assessment_test', 'اختبار'),
    score: toText(record?.score) || '---',
    notes:
      toText(record?.session_notes || record?.notes) ||
      t('reports.no_notes', 'لا توجد ملاحظات إضافية.'),
    halaqa_name: toText(record?.halaqa_name || student?.halaqa_name) || '---',
    teacher_name: toText(record?.teacher_name || student?.teacher_name) || '---',
    surah_or_text: toText(record?.surah_name || record?.curriculum_item) || '---',
    verses_or_pages: toText(record?.verses_range || record?.pages_range) || '---',
    recipient_type: recipientLabel,
  };

  let parsed = baseTemplate;

  Object.entries(tokenValues).forEach(([key, value]) => {
    const doubleBrace = new RegExp(`\\{\\{\\s*${escapeRegExp(key)}\\s*\\}\\}`, 'gi');
    const safeVal = String(value ?? '');
    parsed = parsed.replace(doubleBrace, () => safeVal);
  });

  const legacyAliases = [
    { pattern: /\{اسم_الطالب\}|\[اسم_الطالب\]|\[Student_Name\]/gi, val: tokenValues.student_name },
    { pattern: /\{التاريخ\}|\[التاريخ\]|\[Date\]/gi, val: tokenValues.date },
    { pattern: /\{حالة_الحضور\}|\{الحالة\}|\[الحالة\]|\[Status\]/gi, val: tokenValues.status },
    { pattern: /\{الحفظ\}|\[الحفظ\]|\[Memorization\]/gi, val: tokenValues.memorization },
    { pattern: /\{المراجعة\}|\[المراجعة\]|\[Revision\]/gi, val: tokenValues.review },
    { pattern: /\{التقييم\}|\[التقييم\]|\[Grade\]|\[Rating\]/gi, val: tokenValues.rating },
    { pattern: /\{اسم_الاختبار\}|\[اسم_الاختبار\]/gi, val: tokenValues.test_name },
    { pattern: /\{الدرجة\}|\[الدرجة\]/gi, val: tokenValues.score },
    { pattern: /\{الملاحظات\}|\[الملاحظات\]|\[Notes\]/gi, val: tokenValues.notes },
    { pattern: /\{المستلم\}|\[المستلم\]|\[Recipient\]/gi, val: tokenValues.recipient_type },
  ];

  legacyAliases.forEach(({ pattern, val }) => {
    const safeVal = String(val ?? '');
    parsed = parsed.replace(pattern, () => safeVal);
  });

  return parsed;
};
