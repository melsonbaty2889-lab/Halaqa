/**
 * دالة موحدة لاستخراج النصوص المترجمة بأمان مع نص افتراضي
 */
export const getText = (t, key, fallback, options) => {
  if (typeof t !== 'function') return fallback;
  const translated = options !== undefined ? t(key, fallback, options) : t(key, fallback);
  return translated || fallback;
};
