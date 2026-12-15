export const CURRICULUM_CATEGORY_OPTIONS = [
  { value: 'quran', key: 'curriculum.categories.quran', fallback: 'القرآن الكريم والتجويد' },
  { value: 'fiqh', key: 'curriculum.categories.islamic', fallback: 'العلوم الشرعية' },
  { value: 'arabic', key: 'curriculum.categories.arabic', fallback: 'اللغة العربية' },
  { value: 'general', key: 'curriculum.categories.general', fallback: 'مواد تعليمية عامة' },
  { value: 'other', key: 'curriculum.categories.other', fallback: 'أخرى' },
];

export const CURRICULUM_CONTENT_TYPE_OPTIONS = [
  { value: 'quran', key: 'curriculum.contentTypes.quran', fallback: 'تلاوة / قرآن (quran)' },
  { value: 'book', key: 'curriculum.contentTypes.book', fallback: 'كتاب / مرجع (book)' },
  { value: 'audio', key: 'curriculum.contentTypes.audio', fallback: 'صوتي / تلاوة (audio)' },
  { value: 'video', key: 'curriculum.contentTypes.video', fallback: 'مرئي / فيديو (video)' },
  { value: 'text', key: 'curriculum.contentTypes.text', fallback: 'نص / درس (text)' },
];

export const CURRICULUM_ITEM_TYPE_OPTIONS = [
  { value: 'lesson', key: 'curriculum.itemTypes.lesson', fallback: 'درس' },
  { value: 'memorization', key: 'curriculum.itemTypes.memorization', fallback: 'حفظ' },
  { value: 'review', key: 'curriculum.itemTypes.review', fallback: 'مراجعة' },
  { value: 'exam', key: 'curriculum.itemTypes.exam', fallback: 'اختبار' },
  { value: 'assignment', key: 'curriculum.itemTypes.assignment', fallback: 'واجب' },
  { value: 'activity', key: 'curriculum.itemTypes.activity', fallback: 'نشاط' },
];

export const mapOptionsWithTranslation = (options, t) =>
  options.map((opt) => ({
    value: opt.value,
    label: t ? t(opt.key, opt.fallback) : opt.fallback,
  }));
