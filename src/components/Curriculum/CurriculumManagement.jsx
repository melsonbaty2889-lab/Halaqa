import React, { useState, useCallback, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { UI } from '@/theme/styles';
import PageLayout from '@/components/UI/PageLayout';
import Select from '@/components/UI/Select';
import useCurriculumManagement, { toSafeText } from '@/hooks/useCurriculumManagement';
import CurriculumStructure from './CurriculumStructure';
import CurriculumModals, { EMPTY_ITEM_FORM } from './CurriculumModals';
import {
  BookOpen,
  Pencil,
  CheckCircle2,
  AlertCircle,
  X
} from 'lucide-react';

export default function CurriculumManagement({
  academyId,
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
    feedback,
    clearFeedback,
    showError,
    selectCurriculum,
    loadAllCurricula,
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

  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');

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

  const stats = useMemo(() => {
    const totalCurricula = curricula.length;
    const activeCurricula = curricula.filter((c) => c && c.is_active !== false).length;
    const totalLevels = levels.length;
    const totalItems = levels.reduce(
      (sum, lvl) =>
        sum + (lvl.items_count ?? (Array.isArray(lvl.items) ? lvl.items.length : 0)),
      0
    );
    return { totalCurricula, activeCurricula, totalLevels, totalItems };
  }, [curricula, levels]);

  const filteredCurricula = useMemo(
    () =>
      curricula.filter((c) => {
        if (!c) return false;
        const q = (searchQuery || '').toString().toLowerCase().trim();
        const titleStr = (c.displayTitle || '').toString().toLowerCase();
        const matchesSearch = !q || titleStr.includes(q);
        const matchesCategory =
          categoryFilter === 'all' || (c.category || 'quran') === categoryFilter;
        return matchesSearch && matchesCategory;
      }),
    [curricula, searchQuery, categoryFilter]
  );

  const curriculumOptions = useMemo(
    () =>
      filteredCurricula.map((c) => ({
        value: c.id,
        label: c.displayTitle,
      })),
    [filteredCurricula]
  );

  const categoryOptions = useMemo(
    () => [
      { label: t('curriculum.categories.all', 'جميع التصنيفات'), value: 'all' },
      { label: t('curriculum.categories.quran', 'القرآن الكريم والتجويد'), value: 'quran' },
      { label: t('curriculum.categories.islamic', 'العلوم الشرعية'), value: 'islamic' },
      { label: t('curriculum.categories.general', 'مواد تعليمية عامة'), value: 'general' },
    ],
    [t]
  );

  const hasActiveFilters =
    Boolean((searchQuery || '').trim()) || categoryFilter !== 'all';

  const resetFilters = useCallback(() => {
    setSearchQuery('');
    setCategoryFilter('all');
  }, []);

  const openCreateCurriculumModal = useCallback(() => {
    setCurriculumModal({
      open: true,
      mode: 'create',
      title: '',
      category: categoryFilter !== 'all' ? categoryFilter : 'quran',
    });
  }, [categoryFilter]);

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
    <>
      <PageLayout
        title={t('curriculum.pageTitle', 'إدارة المناهج والمستويات')}
        subtitle={t('curriculum.pageSubtitle', 'تنظيم المناهج الدراسية والمستويات والعناصر التعليمية')}
        icon={BookOpen}
        actionButtonText={t('curriculum.picker.create', 'منهج جديد')}
        onActionButtonClick={openCreateCurriculumModal}
        statsGrid={
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-3">
            <div
              onClick={() => setCategoryFilter('all')}
              className={`bg-semantic-surfaceCard border rounded-xl p-2.5 sm:p-3 text-center relative overflow-hidden shadow-sm cursor-pointer transition-all ${
                categoryFilter === 'all'
                  ? 'border-semantic-actionPrimary ring-1 ring-semantic-actionPrimary'
                  : 'border-semantic-borderCard hover:border-semantic-borderCard/80'
              }`}
            >
              <div className="absolute top-0 start-0 end-0 h-1 bg-semantic-actionPrimary" />
              <p className="text-[10px] sm:text-xs text-semantic-textSecondary whitespace-nowrap font-medium">
                {t('curriculum.stats.totalCurricula', 'إجمالي المناهج')}
              </p>
              <p className="text-base sm:text-xl font-bold text-semantic-textPrimary mt-1">
                {stats.totalCurricula}
              </p>
            </div>

            <div
              onClick={() => setCategoryFilter('quran')}
              className={`bg-semantic-surfaceCard border rounded-xl p-2.5 sm:p-3 text-center relative overflow-hidden shadow-sm cursor-pointer transition-all ${
                categoryFilter === 'quran'
                  ? 'border-semantic-success ring-1 ring-semantic-success'
                  : 'border-semantic-borderCard hover:border-semantic-borderCard/80'
              }`}
            >
              <div className="absolute top-0 start-0 end-0 h-1 bg-semantic-success" />
              <p className="text-[10px] sm:text-xs text-semantic-textSecondary whitespace-nowrap font-medium">
                {t('curriculum.categories.quranShort', 'القرآن والتجويد')}
              </p>
              <p className="text-base sm:text-xl font-bold text-semantic-success mt-1">
                {curricula.filter((c) => (c.category || 'quran') === 'quran').length}
              </p>
            </div>

            <div className="bg-semantic-surfaceCard border border-semantic-borderCard rounded-xl p-2.5 sm:p-3 text-center relative overflow-hidden shadow-sm">
              <div className="absolute top-0 start-0 end-0 h-1 bg-semantic-warning" />
              <p className="text-[10px] sm:text-xs text-semantic-textSecondary whitespace-nowrap font-medium">
                {t('curriculum.stats.levels', 'مستويات المنهج')}
              </p>
              <p className="text-base sm:text-xl font-bold text-semantic-warning mt-1">
                {stats.totalLevels}
              </p>
            </div>

            <div className="bg-semantic-surfaceCard border border-semantic-borderCard rounded-xl p-2.5 sm:p-3 text-center relative overflow-hidden shadow-sm">
              <div className="absolute top-0 start-0 end-0 h-1 bg-semantic-actionPrimary" />
              <p className="text-[10px] sm:text-xs text-semantic-textSecondary whitespace-nowrap font-medium">
                {t('curriculum.stats.items', 'عناصر المنهج')}
              </p>
              <p className="text-base sm:text-xl font-bold text-semantic-textPrimary mt-1">
                {stats.totalItems}
              </p>
            </div>
          </div>
        }
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        searchPlaceholder={t('curriculum.searchPlaceholder', 'ابحث باسم المنهج...')}
        filtersChildren={
          <div className="relative z-30 col-span-2 md:col-span-1">
            <Select
              value={categoryFilter}
              onChange={(val) => setCategoryFilter(val || 'all')}
              options={categoryOptions}
              placeholder={t('curriculum.categories.all', 'جميع التصنيفات')}
              searchable={false}
            />
          </div>
        }
        totalCount={stats.totalCurricula}
        filteredCount={filteredCurricula.length}
        hasActiveFilters={hasActiveFilters}
        onResetFilters={resetFilters}
        onRefresh={() => loadAllCurricula(selectedCurriculumId)}
        countUnitText={t('curriculum.unit', 'منهج')}
        isLoading={loading}
        isRtl={isRtl}
        t={t}
      >
        <div className="space-y-4">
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

          <div className={`${UI.card} p-4 flex flex-col sm:flex-row sm:items-end justify-between gap-3`}>
            <div className="flex-1 min-w-0">
              <Select
                label={t('curriculum.picker.label', 'المنهج الدراسي النشط')}
                value={selectedCurriculumId}
                onChange={(val) => selectCurriculum(val || '')}
                options={curriculumOptions}
                placeholder={t('curriculum.picker.empty', 'لا توجد مناهج مضافة بعد')}
                noOptionsMessage={t('curriculum.picker.empty', 'لا توجد مناهج مضافة بعد')}
                disabled={loading || saving || curriculumOptions.length === 0}
                dir={isRtl ? 'rtl' : 'ltr'}
                t={t}
              />
            </div>

            {activeCurriculum && (
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={openRenameCurriculumModal}
                  disabled={saving}
                  className={`${UI.btnSecondary} w-auto px-3 py-2 text-xs whitespace-nowrap`}
                >
                  <Pencil className="w-3.5 h-3.5 shrink-0" />
                  <span>{t('curriculum.picker.rename', 'تعديل اسم المنهج')}</span>
                </button>
              </div>
            )}
          </div>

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
        </div>
      </PageLayout>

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
    </>
  );
}
