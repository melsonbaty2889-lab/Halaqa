import React from 'react';
import { useTranslation } from 'react-i18next';
import { X } from 'lucide-react';
import { UI } from '@/theme/styles';

export const EMPTY_ITEM_FORM = {
  id: null,
  level_id: '',
  titleText: '',
  item_type: 'general',
  content_type: 'text',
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
  const contentType = itemModal?.form?.content_type || 'text';

  return (
    <>
      {/* Modal: Create / Rename Curriculum */}
      {curriculumModal?.open && (
        <div
          dir={dir}
          className="fixed inset-0 z-50 bg-semantic-bgPage/80 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="dropdown-surface rounded-2xl p-5 sm:p-6 w-full max-w-md space-y-4 border border-semantic-borderCard">
            <h3 className={UI.title}>
              {curriculumModal.mode === 'create'
                ? t('curriculum.modal.createTitle', 'إنشاء منهج جديد')
                : t('curriculum.modal.renameTitle', 'تعديل بيانات المنهج')}
            </h3>
            <form onSubmit={onSaveCurriculum} className="space-y-4">
              <div>
                <label className="block text-xs text-semantic-textSecondary mb-1.5 font-semibold">
                  {t('curriculum.modal.nameLabel', 'اسم المنهج')}
                </label>
                <input
                  type="text"
                  value={curriculumModal.title}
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

              <div>
                <label className="block text-xs text-semantic-textSecondary mb-1.5 font-semibold">
                  {t('curriculum.modal.categoryLabel', 'تصنيف المنهج')}
                </label>
                <select
                  value={curriculumModal.category}
                  onChange={(e) =>
                    setCurriculumModal((prev) => ({ ...prev, category: e.target.value }))
                  }
                  className={UI.input}
                >
                  <option value="quran">
                    {t('curriculum.categories.quran', 'القرآن الكريم والتجويد')}
                  </option>
                  <option value="islamic">
                    {t('curriculum.categories.islamic', 'العلوم الشرعية')}
                  </option>
                  <option value="general">
                    {t('curriculum.categories.general', 'مواد تعليمية عامة')}
                  </option>
                </select>
              </div>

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
          </div>
        </div>
      )}

      {/* Modal: Create / Rename Level */}
      {levelModal?.open && (
        <div
          dir={dir}
          className="fixed inset-0 z-50 bg-semantic-bgPage/80 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="dropdown-surface rounded-2xl p-5 sm:p-6 w-full max-w-md space-y-4 border border-semantic-borderCard">
            <h3 className={UI.title}>
              {levelModal.mode === 'create'
                ? t('curriculum.addModal.title', 'إضافة مستوى منهج جديد')
                : t('curriculum.levels.editTitle', 'تعديل بيانات المستوى')}
            </h3>
            <form onSubmit={onSaveLevel} className="space-y-4">
              <div>
                <label className="block text-xs text-semantic-textSecondary mb-1.5 font-semibold">
                  {t('curriculum.addModal.label', 'اسم المستوى أو المنهج')}
                </label>
                <input
                  type="text"
                  value={levelModal.title}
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
                  value={levelModal.passingScore}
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
          </div>
        </div>
      )}

      {/* Modal: Create / Edit Curriculum Item */}
      {itemModal?.open && (
        <div
          dir={dir}
          className="fixed inset-0 z-50 bg-semantic-bgPage/80 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto"
        >
          <div className="dropdown-surface rounded-2xl p-5 sm:p-6 w-full max-w-xl max-h-[90dvh] overflow-y-auto space-y-4 my-auto border border-semantic-borderCard">
            <h3 className={UI.title}>
              {itemModal.form.id
                ? t('curriculum.items.editTitle', 'تعديل عنصر المنهج')
                : t('curriculum.items.addTitle', 'إضافة عنصر جديد للمستوى')}
            </h3>

            <form onSubmit={onSaveItem} className="space-y-4">
              <div>
                <label className="block text-xs text-semantic-textSecondary mb-1.5 font-semibold">
                  {t('curriculum.items.titleLabel', 'عنوان العنصر أو الدرس')}
                </label>
                <input
                  type="text"
                  value={itemModal.form.titleText}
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

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs text-semantic-textSecondary mb-1 font-semibold">
                    {t('curriculum.items.itemType', 'نوع العنصر')}
                  </label>
                  <input
                    type="text"
                    value={itemModal.form.item_type}
                    onChange={(e) =>
                      setItemModal((prev) => ({
                        ...prev,
                        form: { ...prev.form, item_type: e.target.value },
                      }))
                    }
                    className={UI.input}
                  />
                </div>

                <div>
                  <label className="block text-xs text-semantic-textSecondary mb-1 font-semibold">
                    {t('curriculum.items.contentType', 'نوع المحتوى')}
                  </label>
                  <select
                    value={itemModal.form.content_type}
                    onChange={(e) =>
                      setItemModal((prev) => ({
                        ...prev,
                        form: { ...prev.form, content_type: e.target.value },
                      }))
                    }
                    className={UI.input}
                  >
                    <option value="quran">
                      {t('curriculum.contentTypes.quran', 'قرآن كريم (quran)')}
                    </option>
                    <option value="book">
                      {t('curriculum.contentTypes.book', 'كتاب / مرجع (book)')}
                    </option>
                    <option value="video">
                      {t('curriculum.contentTypes.video', 'مرئي / فيديو (video)')}
                    </option>
                    <option value="audio">
                      {t('curriculum.contentTypes.audio', 'صوتي / تلاوة (audio)')}
                    </option>
                    <option value="text">
                      {t('curriculum.contentTypes.text', 'نص / درس (text)')}
                    </option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs text-semantic-textSecondary mb-1 font-semibold">
                    {t('curriculum.items.duration', 'المدة التقديرية (دقيقة)')}
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={itemModal.form.estimated_duration}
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
                      value={itemModal.form.surah_number}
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
                      value={itemModal.form.from_ayah}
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
                      value={itemModal.form.to_ayah}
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
                      value={itemModal.form.book_name}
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
                      value={itemModal.form.chapter_number}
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
                        value={itemModal.form.from_page}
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
                        value={itemModal.form.to_page}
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
          </div>
        </div>
      )}

      {/* Modal: Item Details on Select */}
      {selectedItemInfo && (
        <div
          dir={dir}
          className="fixed inset-0 z-50 bg-semantic-bgPage/80 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="dropdown-surface rounded-2xl p-5 sm:p-6 w-full max-w-md space-y-3 text-xs border border-semantic-borderCard">
            <div className="flex items-center justify-between border-b border-semantic-borderCard pb-2.5">
              <h3 className={UI.title}>{selectedItemInfo.item.displayTitle}</h3>
              <button
                type="button"
                onClick={onCloseSelectedItem}
                className="p-1 text-semantic-textSecondary hover:text-semantic-textPrimary cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-semantic-textSecondary m-0">
              {t('curriculum.items.levelLabel', 'المستوى')}:{' '}
              <strong className="text-semantic-textPrimary">
                {selectedItemInfo.level?.level_name}
              </strong>
            </p>
            <p className="text-semantic-textSecondary m-0">
              {t('curriculum.items.contentType', 'نوع المحتوى')}:{' '}
              <span className="font-mono text-semantic-textPrimary">
                {selectedItemInfo.item.content_type || 'text'}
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
        </div>
      )}
    </>
  );
}
