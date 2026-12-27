import i18n from '@/locales/i18n.js';
import { normalizeNotificationLocale } from '@/constants/notificationConstants';
import { resolveLocalizedText } from '@/utils/formatters';

/**
 * تنظيف رقم الهاتف وإرجاع الصياغة الدولية فقط دون انحياز لدولة افتراضية
 * @param {string} phone - رقم الهاتف المدخل
 * @param {string} defaultCountryCode - رمز الدولة عند غياب البادئة الدولية (اختياري)
 */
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

/**
 * توليد رابط واتساب عالمي يدعم كافة الدول
 */
export const generateWhatsAppLink = (phone = '', message = '', defaultCountryCode = '') => {
  const cleanPhone = cleanPhoneNumber(phone, defaultCountryCode);
  if (!cleanPhone) return '#';

  return `https://api.whatsapp.com/send?phone=${cleanPhone}&text=${encodeURIComponent(message)}`;
};

/**
 * تحويل متغيرات القالب إلى نص التقرير النهائي (مع دعم التدويل والشمولية)
 */
export const getParsedMessage = ({
  student,
  record,
  template,
  formattedDate,
  locale = i18n.language || 'ar',
  safeString,
}) => {
  const resolvedLocale = normalizeNotificationLocale(locale, 'ar');
  const toText = (val) =>
    typeof safeString === 'function' ? safeString(val) : resolveLocalizedText(val, resolvedLocale, '');

  const studentName = toText(student?.name || student?.student_name || record?.student_name);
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
    };

    return statusMap[statusVal] || i18n.t('reports.status.present', 'حاضر ✅');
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

  let parsed = template || '';

  const replaceMap = {
    '{{student_name}}': studentName || i18n.t('reports.placeholders.student_name', 'اسم الطالب'),
    '{{date}}': getDateDisplay(),
    '{{status}}': getStatusText(),
    '{{memorization}}':
      toText(record?.new_memorization || record?.memorization) ||
      (statusVal === 'absent' ? '---' : i18n.t('reports.no_recitation', 'لم يتم التسميع')),
    '{{review}}': toText(record?.review) || '---',
    '{{rating}}': getGradeText(),
    '{{test_name}}':
      toText(record?.testName || record?.test_name) ||
      i18n.t('reports.assessment_test', 'اختبار التقييم'),
    '{{score}}': toText(record?.score) || '---',
    '{{notes}}':
      toText(record?.session_notes || record?.notes) ||
      i18n.t('reports.no_notes', 'لا يوجد ملاحظات إضافية.'),
  };

  Object.entries(replaceMap).forEach(([tag, value]) => {
    const regex = new RegExp(tag.replace(/[{()}]/g, '\\$&'), 'g');
    parsed = parsed.replace(regex, value);
  });

  parsed = parsed.replace(/\{اسم_الطالب\}|\[اسم_الطالب\]|\[Student_Name\]/gi, replaceMap['{{student_name}}']);
  parsed = parsed.replace(/\{التاريخ\}|\[التاريخ\]|\[Date\]/gi, replaceMap['{{date}}']);
  parsed = parsed.replace(/\{حالة_الحضور\}|\{الحالة\}|\[الحالة\]|\[Status\]/gi, replaceMap['{{status}}']);
  parsed = parsed.replace(/\{الحفظ\}|\[الحفظ\]|\[Memorization\]/gi, replaceMap['{{memorization}}']);
  parsed = parsed.replace(/\{المراجعة\}|\[المراجعة\]|\[Revision\]/gi, replaceMap['{{review}}']);
  parsed = parsed.replace(/\{التقييم\}|\[التقييم\]|\[Grade\]|\[Rating\]/gi, replaceMap['{{rating}}']);
  parsed = parsed.replace(/\{اسم_الاختبار\}|\[اسم_الاختبار\]/gi, replaceMap['{{test_name}}']);
  parsed = parsed.replace(/\{الدرجة\}|\[الدرجة\]/gi, replaceMap['{{score}}']);
  parsed = parsed.replace(/\{الملاحظات\}|\[الملاحظات\]|\[Notes\]/gi, replaceMap['{{notes}}']);

  return parsed;
};
