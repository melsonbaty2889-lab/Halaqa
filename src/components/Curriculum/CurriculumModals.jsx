import React from 'react';
import { useTranslation } from 'react-i18next';
import { Upload } from 'lucide-react';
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

  const isCreateMode = curriculumModal?.mode === 'create';
  const sourceType = curriculumModal?.sourceType || 'structured';
  const curriculumScope = curriculumModal?.curriculumScope || 'academy_private';

  const categoryOptions = mapOptionsWithTranslation(CURRICULUM_CATEGORY_OPTIONS, t);
  const itemTypeOptions = mapOptionsWithTranslation(CURRICULUM_ITEM_TYPE_OPTIONS, t);
  const contentTypeOptions = mapOptionsWithTranslation(CURRICULUM_CONTENT_TYPE_OPTIONS, t);

  const sourceTypeOptions = [
    {
      value: 'structured',
      label: t('curriculum.sourceTypes.structured', 'منهج منظم (مستويات وعناصر)'),
    },
    {
      value: 'file',
      label: t('curriculum.sourceTypes.file', 'ملف مرفوع (PDF / صوت / Word / صورة)'),
    },
  ];

  const scopeOptions = [
    {
      value: 'academy_private',
      label: t('curriculum.scopes.private', 'خاص بالأكاديمية'),
    },
    {
      value: 'academy_general',
      label: t('curriculum.scopes.general', 'عام داخل الأكاديمية (كتاب / مرجع)'),
    },
  ];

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
          isCreateMode
            ? t('curriculum.modal.createTitle', 'إنشاء منهج جديد')
            : t('curriculum.modal.renameTitle', 'تعديل بيانات المنهج')
        }
        style={{ maxWidth: 480 }}
      >
        <form onSubmit={onSaveCurriculum} className="space-y-4" dir={dir}>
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
                'مثال: منهج دراسي أو كتاب أو مذكرة'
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

          <Select
            label={t('curriculum.modal.scopeLabel', 'نطاق المنهج داخل الأكاديمية')}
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

          {isCreateMode && (
            <Select
              label={t('curriculum.modal.sourceTypeLabel', 'طريقة إضافة المنهج')}
              value={sourceType}
              onChange={(val) =>
                setCurriculumModal((prev) => ({
                  ...prev,
                  sourceType: val || 'structured',
                  file: val === 'file' ? prev.file || null : null,
                }))
              }
              options={sourceTypeOptions}
              searchable={false}
              disabled={saving}
              dir={dir}
              t={t}
            />
          )}

          {isCreateMode && sourceType === 'file' && (
            <div>
              <label className="block text-xs text-semantic-textSecondary mb-1.5 font-semibold">
                {t('curriculum.modal.fileLabel', 'اختر الملف (PDF، صوت، Word، صورة)')}
              </label>
              <label className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-semantic-borderInput bg-semantic-surfaceInput hover:border-semantic-actionPrimary text-xs flex items-center justify-between gap-2.5 transition-colors cursor-pointer">
                <span className="truncate font-medium text-semantic-textPrimary min-w-0">
                  {curriculumModal?.file
                    ? curriculumModal.file.name
                    : t('curriculum.modal.chooseFile', 'اختيار ملف من الجهاز')}
                </span>
                <span className="shrink-0 whitespace-nowrap px-2.5 py-1 rounded-lg bg-semantic-actionPrimary/15 text-semantic-actionPrimary font-bold flex items-center gap-1">
                  <Upload className="w-3.5 h-3.5" />
                  <span>{t('curriculum.modal.browse', 'استعراض')}</span>
                </span>
                <input
                  type="file"
                  accept=".pdf,.doc,.docx,.ppt,.pptx,.mp3,.wav,.ogg,.m4a,.jpg,.jpeg,.png,.webp"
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
            </div>
          )}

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
