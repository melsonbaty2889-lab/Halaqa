const tr = (t, key, fallback) =>
  typeof t === 'function' ? t(key, fallback) : fallback;

export const getCurriculumCategoryOptions = (t) => [
  { value: 'quran', label: tr(t, 'curriculum.categories.quran', 'القرآن الكريم') },
  { value: 'tajweed', label: tr(t, 'curriculum.categories.tajweed', 'التجويد') },
  { value: 'tafsir', label: tr(t, 'curriculum.categories.tafsir', 'التفسير') },
  { value: 'aqeedah', label: tr(t, 'curriculum.categories.aqeedah', 'العقيدة') },
  { value: 'fiqh', label: tr(t, 'curriculum.categories.fiqh', 'الفقه') },
  { value: 'usul_fiqh', label: tr(t, 'curriculum.categories.usul_fiqh', 'أصول الفقه') },
  { value: 'hadith', label: tr(t, 'curriculum.categories.hadith', 'الحديث') },
  { value: 'seerah', label: tr(t, 'curriculum.categories.seerah', 'السيرة النبوية') },
  { value: 'arabic', label: tr(t, 'curriculum.categories.arabic', 'اللغة العربية') },
  { value: 'general', label: tr(t, 'curriculum.categories.general', 'مواد تعليمية عامة') },
  { value: 'other', label: tr(t, 'curriculum.categories.other', 'أخرى') },
];

export const getCurriculumContentTypeOptions = (t) => [
  { value: 'quran', label: tr(t, 'curriculum.contentTypes.quran', 'تلاوة / قرآن') },
  { value: 'book', label: tr(t, 'curriculum.contentTypes.book', 'كتاب / مرجع') },
  { value: 'audio', label: tr(t, 'curriculum.contentTypes.audio', 'صوتي / تلاوة') },
  { value: 'video', label: tr(t, 'curriculum.contentTypes.video', 'مرئي / فيديو') },
  { value: 'text', label: tr(t, 'curriculum.contentTypes.text', 'نص / درس') },
];

export const getCurriculumItemTypeOptions = (t) => [
  { value: 'lesson', label: tr(t, 'curriculum.itemTypes.lesson', 'درس') },
  { value: 'memorization', label: tr(t, 'curriculum.itemTypes.memorization', 'حفظ') },
  { value: 'review', label: tr(t, 'curriculum.itemTypes.review', 'مراجعة') },
  { value: 'exam', label: tr(t, 'curriculum.itemTypes.exam', 'اختبار') },
  { value: 'assignment', label: tr(t, 'curriculum.itemTypes.assignment', 'واجب') },
  { value: 'activity', label: tr(t, 'curriculum.itemTypes.activity', 'نشاط') },
];

export const CURRICULUM_CATEGORY_OPTIONS = getCurriculumCategoryOptions();
export const CURRICULUM_CONTENT_TYPE_OPTIONS = getCurriculumContentTypeOptions();
export const CURRICULUM_ITEM_TYPE_OPTIONS = getCurriculumItemTypeOptions();

export const mapOptionsWithTranslation = (options, t) => {
  if (options === CURRICULUM_CATEGORY_OPTIONS) return getCurriculumCategoryOptions(t);
  if (options === CURRICULUM_CONTENT_TYPE_OPTIONS) return getCurriculumContentTypeOptions(t);
  if (options === CURRICULUM_ITEM_TYPE_OPTIONS) return getCurriculumItemTypeOptions(t);
  return (options || []).map((opt) => ({
    value: opt.value,
    label: opt.key ? tr(t, opt.key, opt.label || opt.fallback) : opt.label,
  }));
};
