import i18n from '@/locales/i18n.js';
import { normalizeNotificationLocale } from '@/constants/notificationConstants';
import { resolveLocalizedText } from '@/utils/formatters';

export const cleanPhoneNumber = (phone = '', defaultCountryCode = '') => {
  if (!phone) return '';

  let cleaned = String(phone).replace(/[^0-9+]/g, '');
  if (!cleaned) return '';

  if (cleaned.startsWith('+')) {
    cleaned = cleaned.substring(1);
  } else if (cleaned.startsWith('00')) {
    cleaned = cleaned.substring(2);
  } else if (cleaned.startsWith('0') && defaultCountryCode) {
    cleaned = String(defaultCountryCode).replace(/\D/g, '') + cleaned.substring(1);
  }

  return cleaned.replace(/\D/g, '');
};

export const generateWhatsAppLink = (
  phone = '',
  message = '',
  defaultCountryCode = ''
) => {
  const cleanPhone = cleanPhoneNumber(phone, defaultCountryCode);
  if (!cleanPhone) return '#';

  return `https://api.whatsapp.com/send?phone=${cleanPhone}&text=${encodeURIComponent(message)}`;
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
    typeof safeString === 'function' ? safeString(val) : String(val || '').trim();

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

  if (parentPhone && !isAdult) {
    return { phone: parentPhone, recipientType: 'parent', targetTable: 'parents' };
  }

  if (studentPhone && (isAdult || !parentPhone)) {
    return { phone: studentPhone, recipientType: 'student', targetTable: 'profiles' };
  }

  if (parentPhone) {
    return { phone: parentPhone, recipientType: 'parent', targetTable: 'parents' };
  }

  return {
    phone: '',
    recipientType: isAdult ? 'student' : 'parent',
    targetTable: isAdult ? 'profiles' : 'parents',
  };
};

export const getParsedMessage = ({
  student,
  record,
  template,
  formattedDate,
  locale = i18n.language || 'ar',
  safeString,
  recipientType = 'parent',
}) => {
  const resolvedLocale = normalizeNotificationLocale(locale, 'ar');
  const toText = (val) =>
    typeof safeString === 'function'
      ? safeString(val)
      : resolveLocalizedText(val, resolvedLocale, '');

  const studentName = toText(
    student?.name || student?.student_name || record?.student_name
  );
  const statusVal = record?.attendance_status || record?.status;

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
    if (!statusVal) return i18n.t('reports.status.present', 'حاضر ✅');

    const statusMap = {
      present: i18n.t('reports.status.present', 'حاضر ✅'),
      absent: i18n.t('reports.status.absent', 'غائب ❌'),
      late: i18n.t('reports.status.late', 'متأخر ⏳'),
      excused: i18n.t('reports.status.excused', 'غائب بعذر 📝'),
      holiday: i18n.t('reports.status.holiday', 'إجازة / تعطيل 🌿'),
    };

    return statusMap[statusVal] || toText(statusVal) || i18n.t('reports.status.present', 'حاضر ✅');
  };

  const getGradeText = () => {
    const rawGrade = record?.session_grade ?? record?.rating ?? record?.score;
    if (rawGrade === null || rawGrade === undefined || rawGrade === '') {
      return i18n.t('reports.not_specified', 'غير محدد');
    }

    const grade = Number(rawGrade);
    if (Number.isNaN(grade)) return toText(rawGrade);

    if (grade >= 9) return i18n.t('reports.grades.excellent', 'ممتاز ⭐⭐⭐');
    if (grade >= 7.5) return i18n.t('reports.grades.very_good', 'جيد جداً ⭐⭐');
    if (grade >= 6) return i18n.t('reports.grades.needs_focus', 'يحتاج مزيد من التركيز 🎯');
    return i18n.t('reports.grades.needs_improvement', 'يحتاج تحسين ⚠️');
  };

  const recipientLabel =
    recipientType === 'student'
      ? i18n.t('reports.recipient.student', 'الطالب')
      : i18n.t('reports.recipient.parent', 'ولي الأمر');

  let parsed = template || '';

  const replaceMap = {
    '{{student_name}}':
      studentName || i18n.t('reports.placeholders.student_name', 'اسم الطالب'),
    '{{date}}': getDateDisplay(),
    '{{status}}': getStatusText(),
    '{{memorization}}':
      toText(record?.new_memorization || record?.memorization) ||
      (statusVal === 'absent'
        ? '---'
        : i18n.t('reports.no_recitation', 'لم يتم التسميع')),
    '{{review}}': toText(record?.review) || '---',
    '{{rating}}': getGradeText(),
    '{{test_name}}':
      toText(record?.testName || record?.test_name) ||
      i18n.t('reports.assessment_test', 'اختبار التقييم'),
    '{{score}}': toText(record?.score) || '---',
    '{{notes}}':
      toText(record?.session_notes || record?.notes) ||
      i18n.t('reports.no_notes', 'لا يوجد ملاحظات إضافية.'),
    '{{halaqa_name}}':
      toText(record?.halaqa_name || student?.halaqa_name) || '---',
    '{{teacher_name}}':
      toText(record?.teacher_name || student?.teacher_name) || '---',
    '{{surah_or_text}}':
      toText(record?.surah_name || record?.curriculum_item) || '---',
    '{{verses_or_pages}}':
      toText(record?.verses_range || record?.pages_range) || '---',
    '{{recipient_type}}': recipientLabel,
  };

  Object.entries(replaceMap).forEach(([tag, value]) => {
    const regex = new RegExp(tag.replace(/[{()}]/g, '\\$&'), 'g');
    parsed = parsed.replace(regex, value);
  });

  parsed = parsed.replace(
    /\{اسم_الطالب\}|\[اسم_الطالب\]|\[Student_Name\]/gi,
    replaceMap['{{student_name}}']
  );
  parsed = parsed.replace(
    /\{التاريخ\}|\[التاريخ\]|\[Date\]/gi,
    replaceMap['{{date}}']
  );
  parsed = parsed.replace(
    /\{حالة_الحضور\}|\{الحالة\}|\[الحالة\]|\[Status\]/gi,
    replaceMap['{{status}}']
  );
  parsed = parsed.replace(
    /\{الحفظ\}|\[الحفظ\]|\[Memorization\]/gi,
    replaceMap['{{memorization}}']
  );
  parsed = parsed.replace(
    /\{المراجعة\}|\[المراجعة\]|\[Revision\]/gi,
    replaceMap['{{review}}']
  );
  parsed = parsed.replace(
    /\{التقييم\}|\[التقييم\]|\[Grade\]|\[Rating\]/gi,
    replaceMap['{{rating}}']
  );
  parsed = parsed.replace(
    /\{اسم_الاختبار\}|\[اسم_الاختبار\]/gi,
    replaceMap['{{test_name}}']
  );
  parsed = parsed.replace(
    /\{الدرجة\}|\[الدرجة\]/gi,
    replaceMap['{{score}}']
  );
  parsed = parsed.replace(
    /\{الملاحظات\}|\[الملاحظات\]|\[Notes\]/gi,
    replaceMap['{{notes}}']
  );

  return parsed;
};
