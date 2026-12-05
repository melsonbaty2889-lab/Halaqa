/* src/constants/staffTitles.js */

export const getStaffTitles = (t) => [
  {
    value: 'quran_teacher',
    label: t ? t('staff.titles.quranTeacher', 'معلّم قرآن') : 'معلّم قرآن'
  },
  {
    value: 'review_teacher',
    label: t ? t('staff.titles.reviewTeacher', 'معلّم مراجعة') : 'معلّم مراجعة'
  },
  {
    value: 'sanad_teacher',
    label: t ? t('staff.titles.sanadTeacher', 'مقرئ مجيز') : 'مقرئ مجيز'
  },
  {
    value: 'nouraniyah_teacher',
    label: t ? t('staff.titles.nouraniyahTeacher', 'معلّم تأسيس') : 'معلّم تأسيس'
  },
  {
    value: 'islamic_studies_teacher',
    label: t ? t('staff.titles.islamicStudies', 'معلّم شرعي وعربي') : 'معلّم شرعي وعربي'
  },
  {
    value: 'halaqa_supervisor',
    label: t ? t('staff.titles.halaqaSupervisor', 'مشرف حلقات') : 'مشرف حلقات'
  },
  {
    value: 'examiner',
    label: t ? t('staff.titles.examiner', 'مُختبر') : 'مُختبر'
  },
  {
    value: 'manager',
    label: t ? t('staff.titles.manager', 'مشرف إداري') : 'مشرف إداري'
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
