/* src/constants/staffTitles.js */

const tr = (t, key, fallback) =>
  typeof t === 'function' ? t(key, fallback) : fallback;

export const getStaffTitles = (t) => [
  {
    value: 'quran_teacher',
    label: tr(t, 'staff.titles.quranTeacher', 'معلّم قرآن')
  },
  {
    value: 'review_teacher',
    label: tr(t, 'staff.titles.reviewTeacher', 'معلّم مراجعة')
  },
  {
    value: 'sanad_teacher',
    label: tr(t, 'staff.titles.sanadTeacher', 'مقرئ مجيز')
  },
  {
    value: 'nouraniyah_teacher',
    label: tr(t, 'staff.titles.nouraniyahTeacher', 'معلّم تأسيس')
  },
  {
    value: 'islamic_studies_teacher',
    label: tr(t, 'staff.titles.islamicStudies', 'معلّم شرعي وعربي')
  },
  {
    value: 'halaqa_supervisor',
    label: tr(t, 'staff.titles.halaqaSupervisor', 'مشرف حلقات')
  },
  {
    value: 'examiner',
    label: tr(t, 'staff.titles.examiner', 'مُختبر')
  },
  {
    value: 'manager',
    label: tr(t, 'staff.titles.manager', 'مشرف إداري')
  }
];

/**
 * دالة مساعدة لجلب تسمية المسمى الوظيفي المترجم بناءً على قيمته
 */
export const getStaffTitleLabel = (titleValue, t) => {
  const titles = getStaffTitles(t);
  const found = titles.find((item) => item.value === titleValue);
  return found ? found.label : titleValue || 'معلّم';
};

export default getStaffTitles;
