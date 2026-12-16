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
```[span_2](start_span)[span_2](end_span)

---

### 2. ملف `CurriculumModals.jsx`

```jsx
import React from 'react';
import { useTranslation } from 'react-i18next';
import { UI } from '@/theme/styles';
import Modal from '@/components/UI/Modal';
import Select from '@/components/UI/Select';
import {
  CURRICULUM_CATEGORY_OPTIONS,
  CURRICULUM_CONTENT_TYPE_OPTIONS,
  CURRICULUM_ITEM_TYPE_OPTIONS,
  mapOptionsWithTranslation,
} from '@/constants/curriculumOptions';

export const EMPTY_ITEM_FORM = {
  id: null,
  level_id: '',
  titleText: '',
  item_type: 'lesson',
  content_type: 'quran',
  surah_number: '',
  from_ayah: '',
  to_ayah: '',
  book_name: '',
  chapter_number: '',
  from_page: '',
  to_page: '',
  estimated_duration: '',
};

export default function CurriculumModals({
  isRtl = true,
  saving = false,
  curriculumModal,
  setCurriculumModal,
  onSaveCurriculum,
  levelModal,
  setLevelModal,
  onSaveLevel,
  itemModal,
  setItemModal,
  onSaveItem,
  selectedItemInfo,
  onCloseSelectedItem,
}) {
  const { t } = useTranslation();
  const dir = isRtl ? 'rtl' : 'ltr';
  const contentType = itemModal?.form?.content_type || 'quran';

  const categoryOptions = mapOptionsWithTranslation(CURRICULUM_CATEGORY_OPTIONS, t);
  const itemTypeOptions = mapOptionsWithTranslation(CURRICULUM_ITEM_TYPE_OPTIONS, t);
  const contentTypeOptions = mapOptionsWithTranslation(CURRICULUM_CONTENT_TYPE_OPTIONS, t);

  const handleContentTypeChange = (val) => {
    const nextType = val || 'quran';
    setItemModal((prev) => ({
      ...prev,
      form: {
        ...prev.form,
        content_type: nextType,
        ...(nextType === 'quran'
          ? {
              book_name: '',
              chapter_number: '',
              from_page: '',
              to_page: '',
            }
          : {
              surah_number: '',
              from_ayah: '',
              to_ayah: '',
            }),
      },
    }));
  };

  return (
    <>
      <Modal
        open={Boolean(curriculumModal?.open)}
        onClose={() => {
          if (!saving) setCurriculumModal((prev) => ({ ...prev, open: false }));
        }}
        title={
          curriculumModal?.mode === 'create'
            ? t('curriculum.modal.createTitle', 'إنشاء منهج جديد')
            : t('curriculum.modal.renameTitle', 'تعديل بيانات المنهج')
        }
        style={{ maxWidth: 460 }}
      >
        <form onSubmit={onSaveCurriculum} className="space-y-4" dir={dir}>
          <div>
            <label className="block text-xs text-semantic-textSecondary mb-1.5 font-semibold">
              {t('curriculum.modal.nameLabel', 'اسم المنهج')}
            </label>
            <input
              type="text"
              value={curriculumModal?.title || ''}
              onChange={(e) =>
                setCurriculumModal((prev) => ({ ...prev, title: e.target.value }))
              }
              placeholder={t(
                'curriculum.modal.namePlaceholder',
                'مثال: منهج دراسي أو مسار تعليمي'
              )}
              className={UI.input}
              required
            />
          </div>

          <Select
            label={t('curriculum.modal.categoryLabel', 'تصنيف المنهج')}
            value={curriculumModal?.category || 'quran'}
            onChange={(val) =>
              setCurriculumModal((prev) => ({ ...prev, category: val || 'quran' }))
            }
            options={categoryOptions}
            searchable={true}
            disabled={saving}
            dir={dir}
            t={t}
          />

          <div className="flex flex-wrap items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() =>
                setCurriculumModal((prev) => ({ ...prev, open: false }))
              }
              disabled={saving}
              className={`${UI.btnSecondary} w-auto px-4 py-2 text-xs whitespace-nowrap`}
            >
              {t('common.cancel', 'إلغاء')}
            </button>
            <button
              type="submit"
              disabled={saving}
              className={`${UI.btnPrimary} w-auto px-4 py-2 text-xs whitespace-nowrap`}
            >
              {saving
                ? t('common.saving', 'جاري الحفظ...')
                : t('common.save', 'حفظ')}
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(levelModal?.open)}
        onClose={() => {
          if (!saving) setLevelModal((prev) => ({ ...prev, open: false }));
        }}
        title={
          levelModal?.mode === 'create'
            ? t('curriculum.addModal.title', 'إضافة مستوى منهج جديد')
            : t('curriculum.levels.editTitle', 'تعديل بيانات المستوى')
        }
        style={{ maxWidth: 460 }}
      >
        <form onSubmit={onSaveLevel} className="space-y-4" dir={dir}>
          <div>
            <label className="block text-xs text-semantic-textSecondary mb-1.5 font-semibold">
              {t('curriculum.addModal.label', 'اسم المستوى أو المرحلة')}
            </label>
            <input
              type="text"
              value={levelModal?.title || ''}
              onChange={(e) =>
                setLevelModal((prev) => ({ ...prev, title: e.target.value }))
              }
              placeholder={t(
                'curriculum.addModal.placeholder',
                'مثال: المستوى الأول أو الوحدة الأولى'
              )}
              className={UI.input}
              required
            />
          </div>

          <div>
            <label className="block text-xs text-semantic-textSecondary mb-1.5 font-semibold">
              {t('curriculum.levels.passingScore', 'درجة النجاح (%)')}
            </label>
            <input
              type="number"
              min={0}
              max={100}
              value={levelModal?.passingScore ?? 70}
              onChange={(e) =>
                setLevelModal((prev) => ({
                  ...prev,
                  passingScore: e.target.value,
                }))
              }
              className={UI.input}
            />
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setLevelModal((prev) => ({ ...prev, open: false }))}
              disabled={saving}
              className={`${UI.btnSecondary} w-auto px-4 py-2 text-xs whitespace-nowrap`}
            >
              {t('common.cancel', 'إلغاء')}
            </button>
            <button
              type="submit"
              disabled={saving}
              className={`${UI.btnPrimary} w-auto px-4 py-2 text-xs whitespace-nowrap`}
            >
              {saving
                ? t('common.saving', 'جاري الحفظ...')
                : t('curriculum.addModal.save', 'حفظ المستوى')}
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(itemModal?.open)}
        onClose={() => {
          if (!saving) setItemModal({ open: false, form: { ...EMPTY_ITEM_FORM } });
        }}
        title={
          itemModal?.form?.id
            ? t('curriculum.items.editTitle', 'تعديل عنصر المنهج')
            : t('curriculum.items.addTitle', 'إضافة عنصر جديد للمستوى')
        }
        style={{ maxWidth: 640 }}
      >
        <form onSubmit={onSaveItem} className="space-y-4" dir={dir}>
          <div>
            <label className="block text-xs text-semantic-textSecondary mb-1.5 font-semibold">
              {t('curriculum.items.titleLabel', 'عنوان العنصر')}
            </label>
            <input
              type="text"
              value={itemModal?.form?.titleText || ''}
              onChange={(e) =>
                setItemModal((prev) => ({
                  ...prev,
                  form: { ...prev.form, titleText: e.target.value },
                }))
              }
              placeholder={t(
                'curriculum.items.titlePlaceholder',
                'مثال: وحدة دراسية أو مادة تعليمية'
              )}
              className={UI.input}
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-start">
            <Select
              label={t('curriculum.items.itemType', 'نوع العنصر')}
              value={itemModal?.form?.item_type || 'lesson'}
              onChange={(val) =>
                setItemModal((prev) => ({
                  ...prev,
                  form: { ...prev.form, item_type: val || 'lesson' },
                }))
              }
              options={itemTypeOptions}
              searchable={false}
              disabled={saving}
              dir={dir}
              t={t}
            />

            <Select
              label={t('curriculum.items.contentType', 'نوع المحتوى')}
              value={contentType}
              onChange={handleContentTypeChange}
              options={contentTypeOptions}
              searchable={false}
              disabled={saving}
              dir={dir}
              t={t}
            />

            <div>
              <label className="block text-xs text-semantic-textSecondary mb-1.5 font-semibold">
                {t('curriculum.items.durationOptional', 'المدة التقديرية بالدقائق (اختياري)')}
              </label>
              <input
                type="number"
                min={0}
                value={itemModal?.form?.estimated_duration ?? ''}
                onChange={(e) =>
                  setItemModal((prev) => ({
                    ...prev,
                    form: { ...prev.form, estimated_duration: e.target.value },
                  }))
                }
                className={UI.input}
              />
            </div>
          </div>

          {contentType === 'quran' && (
            <div className="p-3 rounded-xl bg-semantic-surfaceInput/60 border border-semantic-borderInput grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs text-semantic-textSecondary mb-1 font-semibold">
                  {t('curriculum.items.surahNumberOptional', 'رقم السورة (اختياري)')}
                </label>
                <input
                  type="number"
                  min={1}
                  max={114}
                  value={itemModal?.form?.surah_number ?? ''}
                  onChange={(e) =>
                    setItemModal((prev) => ({
                      ...prev,
                      form: { ...prev.form, surah_number: e.target.value },
                    }))
                  }
                  className={UI.input}
                />
              </div>

              <div>
                <label className="block text-xs text-semantic-textSecondary mb-1 font-semibold">
                  {t('curriculum.items.fromAyahOptional', 'من آية (اختياري)')}
                </label>
                <input
                  type="number"
                  min={1}
                  value={itemModal?.form?.from_ayah ?? ''}
                  onChange={(e) =>
                    setItemModal((prev) => ({
                      ...prev,
                      form: { ...prev.form, from_ayah: e.target.value },
                    }))
                  }
                  className={UI.input}
                />
              </div>

              <div>
                <label className="block text-xs text-semantic-textSecondary mb-1 font-semibold">
                  {t('curriculum.items.toAyahOptional', 'إلى آية (اختياري)')}
                </label>
                <input
                  type="number"
                  min={1}
                  value={itemModal?.form?.to_ayah ?? ''}
                  onChange={(e) =>
                    setItemModal((prev) => ({
                      ...prev,
                      form: { ...prev.form, to_ayah: e.target.value },
                    }))
                  }
                  className={UI.input}
                />
              </div>
            </div>
          )}

          {contentType !== 'quran' && (
            <div className="p-3 rounded-xl bg-semantic-surfaceInput/60 border border-semantic-borderInput grid grid-cols-1 sm:grid-cols-4 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-xs text-semantic-textSecondary mb-1 font-semibold">
                  {t('curriculum.items.bookNameOptional', 'اسم الكتاب أو المرجع (اختياري)')}
                </label>
                <input
                  type="text"
                  value={itemModal?.form?.book_name || ''}
                  onChange={(e) =>
                    setItemModal((prev) => ({
                      ...prev,
                      form: { ...prev.form, book_name: e.target.value },
                    }))
                  }
                  className={UI.input}
                />
              </div>

              <div>
                <label className="block text-xs text-semantic-textSecondary mb-1 font-semibold">
                  {t('curriculum.items.chapterNumberOptional', 'رقم الباب أو الجزء (اختياري)')}
                </label>
                <input
                  type="number"
                  min={1}
                  value={itemModal?.form?.chapter_number ?? ''}
                  onChange={(e) =>
                    setItemModal((prev) => ({
                      ...prev,
                      form: { ...prev.form, chapter_number: e.target.value },
                    }))
                  }
                  className={UI.input}
                />
              </div>

              <div className="grid grid-cols-2 gap-1.5">
                <div>
                  <label className="block text-xs text-semantic-textSecondary mb-1 font-semibold">
                    {t('curriculum.items.fromPageOptional', 'من صفحة (اختياري)')}
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={itemModal?.form?.from_page ?? ''}
                    onChange={(e) =>
                      setItemModal((prev) => ({
                        ...prev,
                        form: { ...prev.form, from_page: e.target.value },
                      }))
                    }
                    className={UI.input}
                  />
                </div>
                <div>
                  <label className="block text-xs text-semantic-textSecondary mb-1 font-semibold">
                    {t('curriculum.items.toPageOptional', 'إلى صفحة (اختياري)')}
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={itemModal?.form?.to_page ?? ''}
                    onChange={(e) =>
                      setItemModal((prev) => ({
                        ...prev,
                        form: { ...prev.form, to_page: e.target.value },
                      }))
                    }
                    className={UI.input}
                  />
                </div>
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() =>
                setItemModal({ open: false, form: { ...EMPTY_ITEM_FORM } })
              }
              disabled={saving}
              className={`${UI.btnSecondary} w-auto px-4 py-2 text-xs whitespace-nowrap`}
            >
              {t('common.cancel', 'إلغاء')}
            </button>
            <button
              type="submit"
              disabled={saving}
              className={`${UI.btnPrimary} w-auto px-4 py-2 text-xs whitespace-nowrap`}
            >
              {saving
                ? t('common.saving', 'جاري الحفظ...')
                : t('common.save', 'حفظ العنصر')}
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(selectedItemInfo)}
        onClose={onCloseSelectedItem}
        title={selectedItemInfo?.item?.displayTitle || ''}
        style={{ maxWidth: 460 }}
      >
        {selectedItemInfo && (
          <div className="space-y-3 text-xs" dir={dir}>
            <p className="text-semantic-textSecondary m-0">
              {t('curriculum.items.levelLabel', 'المستوى')}:{' '}
              <strong className="text-semantic-textPrimary">
                {selectedItemInfo.level?.level_name}
              </strong>
            </p>
            <p className="text-semantic-textSecondary m-0">
              {t('curriculum.items.contentType', 'نوع المحتوى')}:{' '}
              <span className="font-mono text-semantic-textPrimary">
                {selectedItemInfo.item.content_type || 'quran'}
              </span>
            </p>
            {selectedItemInfo.item.item_type && (
              <p className="text-semantic-textSecondary m-0">
                {t('curriculum.items.itemType', 'نوع العنصر')}:{' '}
                <span className="font-mono text-semantic-textPrimary">
                  {selectedItemInfo.item.item_type}
                </span>
              </p>
            )}
            {selectedItemInfo.item.surah_number && (
              <p className="text-semantic-textSecondary m-0">
                {t('curriculum.items.surahNumber', 'رقم السورة')}:{' '}
                <span className="font-mono text-semantic-textPrimary">
                  {selectedItemInfo.item.surah_number} (
                  {selectedItemInfo.item.from_ayah || '—'} -{' '}
                  {selectedItemInfo.item.to_ayah || '—'})
                </span>
              </p>
            )}
            {selectedItemInfo.item.book_name && (
              <p className="text-semantic-textSecondary m-0">
                {t('curriculum.items.bookName', 'اسم الكتاب أو المرجع')}:{' '}
                <span className="text-semantic-textPrimary">
                  {selectedItemInfo.item.book_name}
                </span>
              </p>
            )}
            {(selectedItemInfo.item.from_page || selectedItemInfo.item.to_page) && (
              <p className="text-semantic-textSecondary m-0">
                {t('curriculum.items.pages', 'الصفحات')}:{' '}
                <span className="font-mono text-semantic-textPrimary">
                  {selectedItemInfo.item.from_page || '—'} -{' '}
                  {selectedItemInfo.item.to_page || '—'}
                </span>
              </p>
            )}
            {selectedItemInfo.item.estimated_duration && (
              <p className="text-semantic-textSecondary m-0">
                {t('curriculum.items.duration', 'المدة التقديرية بالدقائق')}:{' '}
                <span className="font-mono text-semantic-textPrimary">
                  {selectedItemInfo.item.estimated_duration}
                </span>
              </p>
            )}
            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={onCloseSelectedItem}
                className={`${UI.btnPrimary} w-auto px-4 py-2 text-xs whitespace-nowrap`}
              >
                {t('common.close', 'إغلاق')}
              </button>
            </div>
          </div>
        )}
      </Modal>
    </>
  );
}
