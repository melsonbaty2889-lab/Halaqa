const translateOrFallback = (t, key, fallback) =>
  typeof t === 'function' ? t(key, fallback) : fallback;

export const getCurriculumCategoryOptions = (t) => [
  { value: 'quran', label: translateOrFallback(t, 'curriculum.categories.quran', 'القرآن الكريم') },
  { value: 'tajweed', label: translateOrFallback(t, 'curriculum.categories.tajweed', 'التجويد') },
  { value: 'tafsir', label: translateOrFallback(t, 'curriculum.categories.tafsir', 'التفسير') },
  { value: 'aqeedah', label: translateOrFallback(t, 'curriculum.categories.aqeedah', 'العقيدة') },
  { value: 'fiqh', label: translateOrFallback(t, 'curriculum.categories.fiqh', 'الفقه') },
  { value: 'usul_fiqh', label: translateOrFallback(t, 'curriculum.categories.usul_fiqh', 'أصول الفقه') },
  { value: 'hadith', label: translateOrFallback(t, 'curriculum.categories.hadith', 'الحديث') },
  { value: 'seerah', label: translateOrFallback(t, 'curriculum.categories.seerah', 'السيرة النبوية') },
  { value: 'arabic', label: translateOrFallback(t, 'curriculum.categories.arabic', 'اللغة العربية') },
  { value: 'general', label: translateOrFallback(t, 'curriculum.categories.general', 'مواد تعليمية عامة') },
  { value: 'other', label: translateOrFallback(t, 'curriculum.categories.other', 'أخرى') },
];

export const getCurriculumContentTypeOptions = (t) => [
  { value: 'quran', label: translateOrFallback(t, 'curriculum.contentTypes.quran', 'تلاوة / قرآن') },
  { value: 'book', label: translateOrFallback(t, 'curriculum.contentTypes.book', 'كتاب / مرجع') },
  { value: 'audio', label: translateOrFallback(t, 'curriculum.contentTypes.audio', 'صوتي / تلاوة') },
  { value: 'video', label: translateOrFallback(t, 'curriculum.contentTypes.video', 'مرئي / فيديو') },
  { value: 'text', label: translateOrFallback(t, 'curriculum.contentTypes.text', 'نص / درس') },
];

export const getCurriculumItemTypeOptions = (t) => [
  { value: 'lesson', label: translateOrFallback(t, 'curriculum.itemTypes.lesson', 'درس') },
  { value: 'memorization', label: translateOrFallback(t, 'curriculum.itemTypes.memorization', 'حفظ') },
  { value: 'review', label: translateOrFallback(t, 'curriculum.itemTypes.review', 'مراجعة') },
  { value: 'exam', label: translateOrFallback(t, 'curriculum.itemTypes.exam', 'اختبار') },
  { value: 'assignment', label: translateOrFallback(t, 'curriculum.itemTypes.assignment', 'واجب') },
  { value: 'activity', label: translateOrFallback(t, 'curriculum.itemTypes.activity', 'نشاط') },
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
    label: opt.key ? translateOrFallback(t, opt.key, opt.label || opt.fallback) : opt.label,
  }));
};
