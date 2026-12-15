import React from 'react';
import { useTranslation } from 'react-i18next';
import { UI } from '@/theme/styles';
import Modal from '@/components/UI/Modal';
import Select from '@/components/UI/Select';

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

  const categoryOptions = [
    { value: 'quran', label: t('curriculum.categories.quran', 'القرآن الكريم') },
    { value: 'tajweed', label: t('curriculum.categories.tajweed', 'التجويد') },
    { value: 'tafsir', label: t('curriculum.categories.tafsir', 'التفسير') },
    { value: 'aqeedah', label: t('curriculum.categories.aqeedah', 'العقيدة') },
    { value: 'fiqh', label: t('curriculum.categories.fiqh', 'الفقه') },
    { value: 'usul_fiqh', label: t('curriculum.categories.usul_fiqh', 'أصول الفقه') },
    { value: 'hadith', label: t('curriculum.categories.hadith', 'الحديث') },
    { value: 'seerah', label: t('curriculum.categories.seerah', 'السيرة النبوية') },
    { value: 'arabic', label: t('curriculum.categories.arabic', 'اللغة العربية') },
    { value: 'general', label: t('curriculum.categories.general', 'عام') },
    { value: 'other', label: t('curriculum.categories.other', 'أخرى') },
  ];

  const itemTypeOptions = [
    { value: 'lesson', label: t('curriculum.itemTypes.lesson', 'درس') },
    { value: 'memorization', label: t('curriculum.itemTypes.memorization', 'حفظ') },
    { value: 'review', label: t('curriculum.itemTypes.review', 'مراجعة') },
    { value: 'exam', label: t('curriculum.itemTypes.exam', 'اختبار') },
    { value: 'assignment', label: t('curriculum.itemTypes.assignment', 'واجب') },
    { value: 'activity', label: t('curriculum.itemTypes.activity', 'نشاط') },
  ];

  const contentTypeOptions = [
    { value: 'quran', label: t('curriculum.contentTypes.quran', 'القرآن الكريم') },
    { value: 'tajweed', label: t('curriculum.contentTypes.tajweed', 'التجويد') },
    { value: 'aqeedah', label: t('curriculum.contentTypes.aqeedah', 'العقيدة') },
    { value: 'fiqh', label: t('curriculum.contentTypes.fiqh', 'الفقه') },
    { value: 'hadith', label: t('curriculum.contentTypes.hadith', 'الحديث') },
    { value: 'seerah', label: t('curriculum.contentTypes.seerah', 'السيرة النبوية') },
    { value: 'arabic', label: t('curriculum.contentTypes.arabic', 'اللغة العربية') },
    { value: 'other', label: t('curriculum.contentTypes.other', 'أخرى') },
  ];

  return (
    <>
      {/* Modal: Create / Rename Curriculum */}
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
                'مثال: منهج حفظ القرآن الكريم'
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
            searchable={false}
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
              className={`${UI.btnSecondary} w-auto px-4 py-2 text-xs`}
            >
              {t('common.cancel', 'إلغاء')}
            </button>
            <button
              type="submit"
              disabled={saving}
              className={`${UI.btnPrimary} w-auto px-4 py-2 text-xs`}
            >
              {saving
                ? t('common.saving', 'جاري الحفظ...')
                : t('common.save', 'حفظ')}
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal: Create / Rename Level */}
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
              {t('curriculum.addModal.label', 'اسم المستوى أو المنهج')}
            </label>
            <input
              type="text"
              value={levelModal?.title || ''}
              onChange={(e) =>
                setLevelModal((prev) => ({ ...prev, title: e.target.value }))
              }
              placeholder={t(
                'curriculum.addModal.placeholder',
                'مثال: المستوى الأول - جزء عم'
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
              className={`${UI.btnSecondary} w-auto px-4 py-2 text-xs`}
            >
              {t('common.cancel', 'إلغاء')}
            </button>
            <button
              type="submit"
              disabled={saving}
              className={`${UI.btnPrimary} w-auto px-4 py-2 text-xs`}
            >
              {saving
                ? t('common.saving', 'جاري الحفظ...')
                : t('curriculum.addModal.save', 'حفظ المستوى')}
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal: Create / Edit Curriculum Item */}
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
              {t('curriculum.items.titleLabel', 'عنوان العنصر أو الدرس')}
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
                'مثال: سورة النبأ أو الفصل الأول'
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
              onChange={(val) =>
                setItemModal((prev) => ({
                  ...prev,
                  form: { ...prev.form, content_type: val || 'quran' },
                }))
              }
              options={contentTypeOptions}
              searchable={false}
              disabled={saving}
              dir={dir}
              t={t}
            />

            <div>
              <label className="block text-xs text-semantic-textSecondary mb-1.5 font-semibold">
                {t('curriculum.items.duration', 'المدة التقديرية (دقيقة)')}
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
                  {t('curriculum.items.surahNumber', 'رقم السورة')}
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
                  {t('curriculum.items.fromAyah', 'من آية')}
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
                  {t('curriculum.items.toAyah', 'إلى آية')}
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
                  {t('curriculum.items.bookName', 'اسم الكتاب / المرجع')}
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
                  {t('curriculum.items.chapterNumber', 'رقم الباب/الفصل')}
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
                    {t('curriculum.items.fromPage', 'من ص')}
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
                    {t('curriculum.items.toPage', 'إلى ص')}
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
              className={`${UI.btnSecondary} w-auto px-4 py-2 text-xs`}
            >
              {t('common.cancel', 'إلغاء')}
            </button>
            <button
              type="submit"
              disabled={saving}
              className={`${UI.btnPrimary} w-auto px-4 py-2 text-xs`}
            >
              {saving
                ? t('common.saving', 'جاري الحفظ...')
                : t('common.save', 'حفظ العنصر')}
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal: Item Details on Select */}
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
                {t('curriculum.items.bookName', 'اسم الكتاب / المرجع')}:{' '}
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
            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={onCloseSelectedItem}
                className={`${UI.btnPrimary} w-auto px-4 py-2 text-xs`}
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
