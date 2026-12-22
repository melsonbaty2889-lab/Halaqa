import React, { useState, useEffect, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Upload, SlidersHorizontal } from 'lucide-react';
import { UI } from '@/theme/styles';
import Modal from '@/components/UI/Modal';
import Select from '@/components/UI/Select';
import { toSafeText } from '@/hooks/useCurriculumManagement';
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

const CURRICULUM_FILE_ACCEPT =
  '.pdf,.doc,.docx,.ppt,.pptx,.mp3,.wav,.ogg,.m4a,.mp4,.webm,.mov,.jpg,.jpeg,.png,.webp';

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
  const { t, i18n } = useTranslation();
  const currentLang = i18n?.language || 'ar';
  const dir = isRtl ? 'rtl' : 'ltr';
  const contentType = itemModal?.form?.content_type || 'quran';

  const [showAdvancedScope, setShowAdvancedScope] = useState(false);

  const isCreateMode = curriculumModal?.mode === 'create';
  const sourceType = curriculumModal?.sourceType || 'structured';
  const curriculumScope = curriculumModal?.curriculumScope || 'academy_private';
  const existingFileName = curriculumModal?.existingFileName || '';

  useEffect(() => {
    if (curriculumModal?.open && isCreateMode && curriculumScope === 'academy_general') {
      setShowAdvancedScope(true);
    }
  }, [curriculumModal?.open, isCreateMode, curriculumScope]);

  const categoryOptions = useMemo(
    () => mapOptionsWithTranslation(CURRICULUM_CATEGORY_OPTIONS, t),
    [t]
  );

  const itemTypeOptions = useMemo(
    () => mapOptionsWithTranslation(CURRICULUM_ITEM_TYPE_OPTIONS, t),
    [t]
  );

  const contentTypeOptions = useMemo(
    () => mapOptionsWithTranslation(CURRICULUM_CONTENT_TYPE_OPTIONS, t),
    [t]
  );

  const contentTypeLabelMap = useMemo(() => {
    const map = {};
    contentTypeOptions.forEach((opt) => {
      map[opt.value] = opt.label;
    });
    return map;
  }, [contentTypeOptions]);

  const itemTypeLabelMap = useMemo(() => {
    const map = {};
    itemTypeOptions.forEach((opt) => {
      map[opt.value] = opt.label;
    });
    return map;
  }, [itemTypeOptions]);

  const sourceTypeOptions = useMemo(
    () => [
      {
        value: 'structured',
        label: t('curriculum.sourceTypes.structured', 'مستويات ودروس'),
      },
      {
        value: 'file',
        label: t('curriculum.sourceTypes.file', 'ملف جاهز'),
      },
    ],
    [t]
  );

  const scopeOptions = useMemo(
    () => [
      {
        value: 'academy_private',
        label: t('curriculum.scopes.private', 'خاص بالأكاديمية'),
      },
      {
        value: 'academy_general',
        label: t('curriculum.scopes.general', 'مرجع عام للأكاديمية'),
      },
    ],
    [t]
  );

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

  const closeCurriculumModal = () => {
    if (!saving) {
      setShowAdvancedScope(false);
      setCurriculumModal((prev) => ({ ...prev, open: false, file: null }));
    }
  };

  const closeLevelModal = () => {
    if (!saving) {
      setLevelModal((prev) => ({ ...prev, open: false }));
    }
  };

  const closeItemModal = () => {
    if (!saving) {
      setItemModal({ open: false, form: { ...EMPTY_ITEM_FORM } });
    }
  };

  const selectedLevelTitle = selectedItemInfo?.level
    ? selectedItemInfo.level.displayTitle ||
      selectedItemInfo.level.level_name ||
      toSafeText(selectedItemInfo.level.title, currentLang) ||
      ''
    : '';

  return (
    <>
      <Modal
        open={Boolean(curriculumModal?.open)}
        onClose={closeCurriculumModal}
        title={
          isCreateMode
            ? t('curriculum.modal.createTitle', 'إضافة منهج جديد')
            : t('curriculum.modal.renameTitle', 'تعديل بيانات المنهج')
        }
        style={{ maxWidth: 460 }}
      >
        <form onSubmit={onSaveCurriculum} className="space-y-3.5" dir={dir}>
          <div>
            <label className="block text-xs text-semantic-textSecondary mb-1.5 font-semibold">
              {t('curriculum.modal.nameLabel', 'اسم المنهج أو الكتاب')}
            </label>
            <input
              type="text"
              value={curriculumModal?.title || ''}
              onChange={(e) =>
                setCurriculumModal((prev) => ({ ...prev, title: e.target.value }))
              }
              placeholder={t(
                'curriculum.modal.namePlaceholder',
                'مثال: تحفيظ جزء عم أو شرح كتاب الفقه'
              )}
              className={UI.input}
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Select
              label={t('curriculum.modal.categoryLabel', 'التصنيف')}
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

            {isCreateMode && (
              <Select
                label={t('curriculum.modal.sourceTypeLabel', 'طريقة الإضافة')}
                value={sourceType}
                onChange={(val) =>
                  setCurriculumModal((prev) => ({
                    ...prev,
                    sourceType: val || 'structured',
                  }))
                }
                options={sourceTypeOptions}
                searchable={false}
                disabled={saving}
                dir={dir}
                t={t}
              />
            )}
          </div>

          {(isCreateMode && sourceType === 'file') || !isCreateMode ? (
            <div>
              <label className="block text-xs text-semantic-textSecondary mb-1.5 font-semibold">
                {isCreateMode
                  ? t('curriculum.modal.fileLabel', 'الملف المرفق')
                  : t('curriculum.modal.replaceFileLabel', 'إرفاق أو استبدال ملف (اختياري)')}
              </label>
              <label className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-semantic-borderInput bg-semantic-surfaceInput hover:border-semantic-actionPrimary text-xs flex items-center justify-between gap-2.5 transition-colors cursor-pointer">
                <span className="truncate font-medium text-semantic-textPrimary min-w-0">
                  {curriculumModal?.file
                    ? curriculumModal.file.name
                    : existingFileName || t('curriculum.modal.chooseFile', 'اختر ملفاً من جهازك')}
                </span>
                <span className="shrink-0 whitespace-nowrap px-2.5 py-1 rounded-lg bg-semantic-actionPrimary/15 text-semantic-actionPrimary font-bold flex items-center gap-1">
                  <Upload className="w-3.5 h-3.5" />
                  <span>{t('curriculum.modal.browse', 'اختيار')}</span>
                </span>
                <input
                  type="file"
                  accept={CURRICULUM_FILE_ACCEPT}
                  disabled={saving}
                  onChange={(e) =>
                    setCurriculumModal((prev) => ({
                      ...prev,
                      file: e.target.files?.[0] || null,
                    }))
                  }
                  className="hidden"
                />
              </label>
              {!isCreateMode && existingFileName && !curriculumModal?.file && (
                <p className="text-[11px] text-semantic-textMuted mt-1 mb-0 break-words">
                  {t(
                    'curriculum.modal.currentFileHint',
                    'الملف الحالي سيبقى كما هو ما لم تختر ملفاً جديداً.'
                  )}
                </p>
              )}
            </div>
          ) : null}

          <div className="pt-1">
            <button
              type="button"
              onClick={() => setShowAdvancedScope((prev) => !prev)}
              className="text-[11px] font-bold text-semantic-textSecondary hover:text-semantic-actionPrimary inline-flex items-center gap-1.5 cursor-pointer bg-transparent border-0 p-0"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>
                {showAdvancedScope
                  ? t('curriculum.modal.hideAdvanced', 'إخفاء خيارات المشاركة')
                  : t('curriculum.modal.showAdvanced', 'خيارات المشاركة (خاص / مرجع عام)')}
              </span>
            </button>

            {(showAdvancedScope || !isCreateMode) && (
              <div className="mt-2.5">
                <Select
                  label={t('curriculum.modal.scopeLabel', 'نطاق الاستخدام')}
                  value={curriculumScope}
                  onChange={(val) =>
                    setCurriculumModal((prev) => ({
                      ...prev,
                      curriculumScope: val || 'academy_private',
                    }))
                  }
                  options={scopeOptions}
                  searchable={false}
                  disabled={saving}
                  dir={dir}
                  t={t}
                />
              </div>
            )}
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={closeCurriculumModal}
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
        onClose={closeLevelModal}
        title={
          levelModal?.mode === 'create'
            ? t('curriculum.addModal.title', 'إضافة مستوى جديد')
            : t('curriculum.levels.editTitle', 'تعديل المستوى')
        }
        style={{ maxWidth: 420 }}
      >
        <form onSubmit={onSaveLevel} className="space-y-3.5" dir={dir}>
          <div>
            <label className="block text-xs text-semantic-textSecondary mb-1.5 font-semibold">
              {t('curriculum.addModal.label', 'اسم المستوى')}
            </label>
            <input
              type="text"
              value={levelModal?.title || ''}
              onChange={(e) =>
                setLevelModal((prev) => ({ ...prev, title: e.target.value }))
              }
              placeholder={t(
                'curriculum.addModal.placeholder',
                'مثال: المستوى الأول'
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

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={closeLevelModal}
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
                : t('curriculum.addModal.save', 'حفظ')}
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(itemModal?.open)}
        onClose={closeItemModal}
        title={
          itemModal?.form?.id
            ? t('curriculum.items.editTitle', 'تعديل الدرس أو العنصر')
            : t('curriculum.items.addTitle', 'إضافة درس أو عنصر')
        }
        style={{ maxWidth: 580 }}
      >
        <form onSubmit={onSaveItem} className="space-y-3.5" dir={dir}>
          <div>
            <label className="block text-xs text-semantic-textSecondary mb-1.5 font-semibold">
              {t('curriculum.items.titleLabel', 'عنوان الدرس أو العنصر')}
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
                'مثال: أحكام النون الساكنة'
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
              label={t('curriculum.items.contentType', 'نوع المادة')}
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
                {t('curriculum.items.durationOptional', 'المدة بالدقائق (اختياري)')}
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

          {contentType === 'quran' ? (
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
          ) : (
            <div className="p-3 rounded-xl bg-semantic-surfaceInput/60 border border-semantic-borderInput space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs text-semantic-textSecondary mb-1 font-semibold">
                    {t('curriculum.items.bookNameOptional', 'اسم الكتاب (اختياري)')}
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
                    {t('curriculum.items.chapterNumberOptional', 'رقم الباب (اختياري)')}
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
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-semantic-textSecondary mb-1 font-semibold">
                    {t('curriculum.items.fromPageOptional', 'من ص (اختياري)')}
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
                    {t('curriculum.items.toPageOptional', 'إلى ص (اختياري)')}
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

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={closeItemModal}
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
        open={Boolean(selectedItemInfo)}
        onClose={onCloseSelectedItem}
        title={selectedItemInfo?.item?.displayTitle || ''}
        style={{ maxWidth: 420 }}
      >
        {selectedItemInfo && (
          <div className="space-y-2.5 text-xs" dir={dir}>
            {selectedLevelTitle && (
              <p className="text-semantic-textSecondary m-0">
                {t('curriculum.items.levelLabel', 'المستوى')}:{' '}
                <strong className="text-semantic-textPrimary">
                  {selectedLevelTitle}
                </strong>
              </p>
            )}
            <p className="text-semantic-textSecondary m-0">
              {t('curriculum.items.contentType', 'نوع المادة')}:{' '}
              <span className="text-semantic-textPrimary">
                {contentTypeLabelMap[selectedItemInfo.item.content_type || 'quran'] ||
                  selectedItemInfo.item.content_type ||
                  'quran'}
              </span>
            </p>
            {selectedItemInfo.item.item_type && (
              <p className="text-semantic-textSecondary m-0">
                {t('curriculum.items.itemType', 'نوع العنصر')}:{' '}
                <span className="text-semantic-textPrimary">
                  {itemTypeLabelMap[selectedItemInfo.item.item_type] ||
                    selectedItemInfo.item.item_type}
                </span>
              </p>
            )}
            {selectedItemInfo.item.surah_number && (
              <p className="text-semantic-textSecondary m-0">
                {t('curriculum.items.surahNumber', 'السورة')}:{' '}
                <span className="text-semantic-textPrimary">
                  {selectedItemInfo.item.surah_number} (
                  {selectedItemInfo.item.from_ayah || '—'} -{' '}
                  {selectedItemInfo.item.to_ayah || '—'})
                </span>
              </p>
            )}
            {selectedItemInfo.item.book_name && (
              <p className="text-semantic-textSecondary m-0">
                {t('curriculum.items.bookName', 'الكتاب')}:{' '}
                <span className="text-semantic-textPrimary">
                  {selectedItemInfo.item.book_name}
                </span>
              </p>
            )}
            {(selectedItemInfo.item.from_page || selectedItemInfo.item.to_page) && (
              <p className="text-semantic-textSecondary m-0">
                {t('curriculum.items.pages', 'الصفحات')}:{' '}
                <span className="text-semantic-textPrimary">
                  {selectedItemInfo.item.from_page || '—'} -{' '}
                  {selectedItemInfo.item.to_page || '—'}
                </span>
              </p>
            )}
            {selectedItemInfo.item.estimated_duration && (
              <p className="text-semantic-textSecondary m-0">
                {t('curriculum.items.duration', 'المدة بالدقائق')}:{' '}
                <span className="text-semantic-textPrimary">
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
