import i18n from '@/locales/i18n.js';

/**
 * تنظيف رقم الهاتف وإرجاع الصياغة الدولية فقط
 * @param {string} phone - رقم الهاتف المدخل
 * @param {string} defaultCountryCode - رمز الدولة الافتراضي (مثل '20' لمصر)
 */
export const cleanPhoneNumber = (phone = '', defaultCountryCode = '20') => {
  if (!phone) return '';

  let cleaned = phone.toString().replace(/[^0-9+]/g, '');
  if (!cleaned) return '';

  if (cleaned.startsWith('+')) {
    cleaned = cleaned.substring(1);
  } else if (cleaned.startsWith('00')) {
    cleaned = cleaned.substring(2);
  } else if (cleaned.startsWith('0')) {
    cleaned = defaultCountryCode + cleaned.substring(1);
  }

  return cleaned;
};

/**
 * توليد رابط واتساب عالمي يدعم كافة الدول
 */
export const generateWhatsAppLink = (phone = '', message = '', defaultCountryCode = '20') => {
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
  safeString = (val) => (val !== undefined && val !== null ? String(val) : '')
}) => {
  const studentName = safeString(student?.name || student?.student_name || record?.student_name);
  const statusVal = record?.attendance_status || record?.status;

  const formatDateValue = (value) => {
    try {
      return new Intl.DateTimeFormat(locale, {
        dateStyle: 'medium',
        numberingSystem: 'latn'
      }).format(value);
    } catch {
      return String(value);
    }
  };

  const getDateDisplay = () => {
    if (!formattedDate) {
      return formatDateValue(new Date());
    }
    if (formattedDate instanceof Date) {
      return formatDateValue(formattedDate);
    }
    return formattedDate;
  };

  const getStatusText = () => {
    if (!statusVal) return i18n.t('reports.status.present', 'حاضر ✅');

    const statusMap = {
      present: i18n.t('reports.status.present', 'حاضر ✅'),
      absent: i18n.t('reports.status.absent', 'غائب ❌'),
      late: i18n.t('reports.status.late', 'متأخر ⏳'),
      excused: i18n.t('reports.status.excused', 'غائب بعذر 📝')
    };

    return statusMap[statusVal] || i18n.t('reports.status.present', 'حاضر ✅');
  };

  const getGradeText = () => {
    const rawGrade = record?.session_grade ?? record?.rating ?? record?.score;
    if (rawGrade === null || rawGrade === undefined || rawGrade === '') {
      return i18n.t('reports.not_specified', 'غير محدد');
    }

    const grade = Number(rawGrade);
    if (Number.isNaN(grade)) return safeString(rawGrade);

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
      safeString(record?.new_memorization || record?.memorization) ||
      (statusVal === 'absent' ? '---' : i18n.t('reports.no_recitation', 'لم يتم التسميع')),
    '{{review}}': safeString(record?.review) || '---',
    '{{rating}}': getGradeText(),
    '{{test_name}}':
      safeString(record?.testName || record?.test_name) ||
      i18n.t('reports.assessment_test', 'اختبار التقييم'),
    '{{score}}': safeString(record?.score) || '---',
    '{{notes}}':
      safeString(record?.session_notes || record?.notes) ||
      i18n.t('reports.no_notes', 'لا يوجد ملاحظات إضافية.')
  };

  Object.keys(replaceMap).forEach((tag) => {
    const regex = new RegExp(tag.replace(/[{()}]/g, '\\$&'), 'g');
    parsed = parsed.replace(regex, replaceMap[tag]);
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
