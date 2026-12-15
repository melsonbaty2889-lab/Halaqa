import React, { useState, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { UI } from '@/theme/styles';
import useCurriculumManagement, { toSafeText } from '@/hooks/useCurriculumManagement';
import CurriculumStructure from './CurriculumStructure';
import CurriculumProgress from './CurriculumProgress';
import CurriculumModals, { EMPTY_ITEM_FORM } from './CurriculumModals';
import {
  BookOpen,
  Layers,
  Loader2,
  Plus,
  Pencil,
  CheckCircle2,
  AlertCircle,
  X
} from 'lucide-react';

export default function CurriculumManagement({
  academyId,
  students = [],
  isRtl: isRtlProp
}) {
  const { t, i18n } = useTranslation();
  const currentLang = i18n?.language || 'ar';
  const rtlLanguages = ['ar', 'ur'];
  const isRtl =
    isRtlProp !== undefined
      ? isRtlProp
      : i18n?.dir
      ? i18n.dir() === 'rtl'
      : rtlLanguages.some((lng) => currentLang.startsWith(lng));

  const {
    curricula,
    selectedCurriculumId,
    activeCurriculum,
    levels,
    loading,
    saving,
    dataVersion,
    feedback,
    clearFeedback,
    showError,
    selectCurriculum,
    saveCurriculum,
    saveLevel,
    deleteLevel,
    reorderLevel,
    saveItem,
    deleteItem,
    reorderItem,
  } = useCurriculumManagement({
    academyId,
    currentLang,
    t,
  });

  const [activeTab, setActiveTab] = useState('structure');

  const [curriculumModal, setCurriculumModal] = useState({
    open: false,
    mode: 'create',
    title: '',
    category: 'quran',
  });

  const [levelModal, setLevelModal] = useState({
    open: false,
    mode: 'create',
    levelId: null,
    title: '',
    passingScore: 70,
  });

  const [itemModal, setItemModal] = useState({
    open: false,
    form: { ...EMPTY_ITEM_FORM },
  });

  const [selectedItemInfo, setSelectedItemInfo] = useState(null);

  const openCreateCurriculumModal = useCallback(() => {
    setCurriculumModal({
      open: true,
      mode: 'create',
      title: '',
      category: 'quran',
    });
  }, []);

  const openRenameCurriculumModal = useCallback(() => {
    if (!activeCurriculum) return;
    setCurriculumModal({
      open: true,
      mode: 'rename',
      title: toSafeText(activeCurriculum.title, currentLang) || activeCurriculum.displayTitle,
      category: activeCurriculum.category || 'quran',
    });
  }, [activeCurriculum, currentLang]);

  const handleSaveCurriculum = useCallback(
    async (e) => {
      e.preventDefault();
      const ok = await saveCurriculum({
        mode: curriculumModal.mode,
        title: curriculumModal.title,
        category: curriculumModal.category,
      });
      if (ok) {
        setCurriculumModal((prev) => ({ ...prev, open: false }));
      }
    },
    [saveCurriculum, curriculumModal]
  );

  const openAddLevelModal = useCallback(() => {
    if (!selectedCurriculumId) {
      showError(
        t(
          'curriculum.errors.noCurriculumSelected',
          'يرجى اختيار أو إنشاء منهج أولاً قبل إضافة مستوى.'
        )
      );
      return;
    }
    setLevelModal({
      open: true,
      mode: 'create',
      levelId: null,
      title: '',
      passingScore: 70,
    });
  }, [selectedCurriculumId, showError, t]);

  const openRenameLevelModal = useCallback(
    (level) => {
      setLevelModal({
        open: true,
        mode: 'rename',
        levelId: level.id,
        title: toSafeText(level.title, currentLang) || level.level_name,
        passingScore: level.passing_score ?? 70,
      });
    },
    [currentLang]
  );

  const handleSaveLevel = useCallback(
    async (e) => {
      e.preventDefault();
      const ok = await saveLevel({
        mode: levelModal.mode,
        levelId: levelModal.levelId,
        title: levelModal.title,
        passingScore: levelModal.passingScore,
      });
      if (ok) {
        setLevelModal((prev) => ({ ...prev, open: false }));
      }
    },
    [saveLevel, levelModal]
  );

  const openAddItemModal = useCallback(
    (level) => {
      setItemModal({
        open: true,
        form: {
          ...EMPTY_ITEM_FORM,
          level_id: level.id,
          content_type: activeCurriculum?.category === 'quran' ? 'quran' : 'text',
        },
      });
    },
    [activeCurriculum?.category]
  );

  const openEditItemModal = useCallback(
    (item, level) => {
      setItemModal({
        open: true,
        form: {
          id: item.id,
          level_id: item.level_id || level.id,
          titleText: toSafeText(item.title, currentLang) || item.displayTitle || '',
          item_type: item.item_type || 'general',
          content_type: item.content_type || 'text',
          surah_number: item.surah_number ?? '',
          from_ayah: item.from_ayah ?? '',
          to_ayah: item.to_ayah ?? '',
          book_name: item.book_name || '',
          chapter_number: item.chapter_number ?? '',
          from_page: item.from_page ?? '',
          to_page: item.to_page ?? '',
          estimated_duration: item.estimated_duration ?? '',
        },
      });
    },
    [currentLang]
  );

  const handleSaveItem = useCallback(
    async (e) => {
      e.preventDefault();
      const ok = await saveItem(itemModal.form);
      if (ok) {
        setItemModal({ open: false, form: { ...EMPTY_ITEM_FORM } });
      }
    },
    [saveItem, itemModal.form]
  );

  return (
    <div
      dir={isRtl ? 'rtl' : 'ltr'}
      className="space-y-5 font-cairo text-semantic-textPrimary"
    >
      {/* Tab Navigation */}
      <div className="flex flex-wrap border-b border-semantic-borderCard gap-3 sm:gap-5">
        <button
          type="button"
          onClick={() => setActiveTab('structure')}
          className={`pb-3 px-2 font-bold text-xs sm:text-sm flex items-center gap-2 border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
            activeTab === 'structure'
              ? 'border-semantic-actionPrimary text-semantic-actionPrimary'
              : 'border-transparent text-semantic-textSecondary hover:text-semantic-textPrimary'
          }`}
        >
          <Layers className="w-4 h-4 shrink-0" />
          <span>{t('curriculum.tabs.structure', 'هيكل المناهج والمستويات')}</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('progress')}
          className={`pb-3 px-2 font-bold text-xs sm:text-sm flex items-center gap-2 border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
            activeTab === 'progress'
              ? 'border-semantic-actionPrimary text-semantic-actionPrimary'
              : 'border-transparent text-semantic-textSecondary hover:text-semantic-textPrimary'
          }`}
        >
          <BookOpen className="w-4 h-4 shrink-0" />
          <span>{t('curriculum.tabs.progress', 'متابعة تقدم الطلاب')}</span>
        </button>
      </div>

      {/* Feedback Banner */}
      {feedback.text && (
        <div
          className={`p-3.5 rounded-xl border text-xs font-bold flex items-center justify-between gap-2 ${
            feedback.type === 'success'
              ? 'bg-semantic-successBg text-semantic-success border-semantic-successBorder'
              : 'bg-semantic-dangerBg text-semantic-danger border-semantic-danger/30'
          }`}
        >
          <div className="flex items-center gap-2 min-w-0">
            {feedback.type === 'error' ? (
              <AlertCircle className="w-4 h-4 shrink-0" />
            ) : (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            )}
            <span className="truncate">{feedback.text}</span>
          </div>
          <button
            type="button"
            onClick={clearFeedback}
            className="p-1 opacity-75 hover:opacity-100 cursor-pointer shrink-0"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Curriculum Picker & Actions */}
      {activeTab === 'structure' && (
        <div className={`${UI.card} p-4 flex flex-col sm:flex-row sm:items-end justify-between gap-3`}>
          <div className="flex-1 min-w-0">
            <label className="block text-xs font-bold text-semantic-textSecondary mb-1.5">
              {t('curriculum.picker.label', 'المنهج الدراسي النشط')}
            </label>
            <select
              value={selectedCurriculumId}
              onChange={(e) => selectCurriculum(e.target.value)}
              disabled={loading || saving || curricula.length === 0}
              className={UI.input}
            >
              {curricula.length === 0 ? (
                <option value="">
                  {t('curriculum.picker.empty', 'لا توجد مناهج مضافة بعد')}
                </option>
              ) : (
                curricula.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.displayTitle}
                  </option>
                ))
              )}
            </select>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {activeCurriculum && (
              <button
                type="button"
                onClick={openRenameCurriculumModal}
                disabled={saving}
                className={`${UI.btnSecondary} w-auto px-3 py-2 text-xs whitespace-nowrap`}
              >
                <Pencil className="w-3.5 h-3.5 shrink-0" />
                <span>{t('curriculum.picker.rename', 'تعديل اسم المنهج')}</span>
              </button>
            )}
            <button
              type="button"
              onClick={openCreateCurriculumModal}
              disabled={saving}
              className={`${UI.btnPrimary} w-auto px-3.5 py-2 text-xs whitespace-nowrap`}
            >
              <Plus className="w-4 h-4 shrink-0" />
              <span>{t('curriculum.picker.create', 'منهج جديد')}</span>
            </button>
          </div>
        </div>
      )}

      {/* Main Content */}
      {loading ? (
        <div className="flex items-center justify-center gap-2 py-12 text-semantic-textSecondary text-xs font-semibold">
          <Loader2 className="w-4 h-4 animate-spin text-semantic-actionPrimary" />
          <span>{t('curriculum.loading', 'جاري تحميل المناهج...')}</span>
        </div>
      ) : activeTab === 'structure' ? (
        <CurriculumStructure
          levels={levels}
          onAddLevel={openAddLevelModal}
          onRenameLevel={openRenameLevelModal}
          onDeleteLevel={deleteLevel}
          onReorderLevel={reorderLevel}
          onAddItem={openAddItemModal}
          onEditItem={openEditItemModal}
          onDeleteItem={deleteItem}
          onReorderItem={reorderItem}
          onSelectItem={(item, level) => setSelectedItemInfo({ item, level })}
          dir={isRtl ? 'rtl' : 'ltr'}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {students.length === 0 ? (
            <div
              className={`${UI.card} col-span-full text-center py-8 text-semantic-textSecondary text-xs`}
            >
              {t(
                'curriculum.emptyStudents',
                'لا يوجد طلاب مرتبطون بالأكاديمية حالياً'
              )}
            </div>
          ) : (
            students.map((student) => (
              <CurriculumProgress
                key={`${student.id}-${dataVersion}`}
                studentId={student.id}
                student={student}
                refreshKey={dataVersion}
                dir={isRtl ? 'rtl' : 'ltr'}
              />
            ))
          )}
        </div>
      )}

      <CurriculumModals
        isRtl={isRtl}
        saving={saving}
        curriculumModal={curriculumModal}
        setCurriculumModal={setCurriculumModal}
        onSaveCurriculum={handleSaveCurriculum}
        levelModal={levelModal}
        setLevelModal={setLevelModal}
        onSaveLevel={handleSaveLevel}
        itemModal={itemModal}
        setItemModal={setItemModal}
        onSaveItem={handleSaveItem}
        selectedItemInfo={selectedItemInfo}
        onCloseSelectedItem={() => setSelectedItemInfo(null)}
      />
    </div>
  );
}
