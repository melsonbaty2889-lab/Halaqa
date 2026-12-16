import React, { useState, useCallback, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { UI } from '@/theme/styles';
import PageLayout from '@/components/UI/PageLayout';
import Select from '@/components/UI/Select';
import useCurriculumManagement, { toSafeText } from '@/hooks/useCurriculumManagement';
import {
  CURRICULUM_CATEGORY_OPTIONS,
  mapOptionsWithTranslation,
} from '@/constants/curriculumOptions';
import CurriculumStructure from './CurriculumStructure';
import CurriculumModals, { EMPTY_ITEM_FORM } from './CurriculumModals';
import {
  BookOpen,
  Pencil,
  CheckCircle2,
  AlertCircle,
  X,
  ExternalLink,
  FileText,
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
    openingFile,
    feedback,
    clearFeedback,
    showError,
    selectCurriculum,
    loadAllCurricula,
    openCurriculumFile,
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
  const [scopeFilter, setScopeFilter] = useState('all');

  const [curriculumModal, setCurriculumModal] = useState({
    open: false,
    mode: 'create',
    title: '',
    category: 'quran',
    sourceType: 'structured',
    curriculumScope: 'academy_private',
    file: null,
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
    const generalCurricula = curricula.filter(
      (c) => c && (c.curriculum_scope || 'academy_private') === 'academy_general'
    ).length;
    const totalLevels = levels.length;
    const totalItems = levels.reduce(
      (sum, lvl) =>
        sum + (lvl.items_count ?? (Array.isArray(lvl.items) ? lvl.items.length : 0)),
      0
    );
    return { totalCurricula, generalCurricula, totalLevels, totalItems };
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
        const itemScope = c.curriculum_scope || 'academy_private';
        const matchesScope = scopeFilter === 'all' || itemScope === scopeFilter;
        return matchesSearch && matchesCategory && matchesScope;
      }),
    [curricula, searchQuery, categoryFilter, scopeFilter]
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
      ...mapOptionsWithTranslation(CURRICULUM_CATEGORY_OPTIONS, t),
    ],
    [t]
  );

  const scopeFilterOptions = useMemo(
    () => [
      { label: t('curriculum.scopes.all', 'الكل (خاص وعام)'), value: 'all' },
      { label: t('curriculum.scopes.private', 'خاص بالأكاديمية'), value: 'academy_private' },
      {
        label: t('curriculum.scopes.general', 'كتاب أو مرجع عام للأكاديمية'),
        value: 'academy_general',
      },
    ],
    [t]
  );

  const hasActiveFilters =
    Boolean((searchQuery || '').trim()) ||
    categoryFilter !== 'all' ||
    scopeFilter !== 'all';

  const resetFilters = useCallback(() => {
    setSearchQuery('');
    setCategoryFilter('all');
    setScopeFilter('all');
  }, []);

  const openCreateCurriculumModal = useCallback(() => {
    setCurriculumModal({
      open: true,
      mode: 'create',
      title: '',
      category: categoryFilter !== 'all' ? categoryFilter : 'quran',
      sourceType: 'structured',
      curriculumScope: scopeFilter !== 'all' ? scopeFilter : 'academy_private',
      file: null,
    });
  }, [categoryFilter, scopeFilter]);

  const openRenameCurriculumModal = useCallback(() => {
    if (!activeCurriculum) return;
    setCurriculumModal({
      open: true,
      mode: 'rename',
      title: toSafeText(activeCurriculum.title, currentLang) || activeCurriculum.displayTitle,
      category: activeCurriculum.category || 'quran',
      sourceType: activeCurriculum.source_type || 'structured',
      curriculumScope: activeCurriculum.curriculum_scope || 'academy_private',
      file: null,
    });
  }, [activeCurriculum, currentLang]);

  const handleSaveCurriculum = useCallback(
    async (e) => {
      e.preventDefault();
      const ok = await saveCurriculum({
        mode: curriculumModal.mode,
        title: curriculumModal.title,
        category: curriculumModal.category,
        sourceType: curriculumModal.sourceType,
        curriculumScope: curriculumModal.curriculumScope,
        file: curriculumModal.file,
      });
      if (ok) {
        setCurriculumModal((prev) => ({ ...prev, open: false, file: null }));
      }
    },
    [saveCurriculum, curriculumModal]
  );

  const openAddLevelModal = useCallback(() => {
    if (!selectedCurriculumId) {
      showError(
        t(
          'curriculum.errors.noCurriculumSelected',
          'يرجى اختيار أو إضافة منهج أولاً قبل إضافة مستوى.'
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
          item_type: item.item_type || 'lesson',
          content_type: item.content_type || 'quran',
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

  const activeScopeLabel =
    (activeCurriculum?.curriculum_scope || 'academy_private') === 'academy_general'
      ? t('curriculum.scopes.general', 'كتاب أو مرجع عام للأكاديمية')
      : t('curriculum.scopes.private', 'خاص بالأكاديمية');

  const activeSourceLabel =
    activeCurriculum?.source_type === 'file'
      ? t('curriculum.sourceTypes.file', 'ملف جاهز (كتاب أو ملف صوتي أو مستند أو صورة)')
      : t('curriculum.sourceTypes.structured', 'مستويات ودروس');

  return (
    <>
      <PageLayout
        title={t('curriculum.pageTitle', 'إدارة المناهج والكتب')}
        subtitle={t('curriculum.pageSubtitle', 'تنظيم المناهج الخاصة والكتب والمراجع العامة داخل الأكاديمية')}
        icon={BookOpen}
        actionButtonText={t('curriculum.picker.create', 'منهج جديد')}
        onActionButtonClick={openCreateCurriculumModal}
        statsGrid={
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-3">
            <div
              onClick={() => setScopeFilter('all')}
              className={`bg-semantic-surfaceCard border rounded-xl p-2.5 sm:p-3 text-center relative overflow-hidden shadow-sm cursor-pointer transition-all ${
                scopeFilter === 'all'
                  ? 'border-semantic-actionPrimary ring-1 ring-semantic-actionPrimary'
                  : 'border-semantic-borderCard hover:border-semantic-borderCard/80'
              }`}
            >
              <div className="absolute top-0 start-0 end-0 h-1 bg-semantic-actionPrimary" />
              <p className="text-[10px] sm:text-xs text-semantic-textSecondary whitespace-nowrap font-medium">
                {t('curriculum.stats.totalCurricula', 'إجمالي المناهج والكتب')}
              </p>
              <p className="text-base sm:text-xl font-bold text-semantic-textPrimary mt-1">
                {stats.totalCurricula}
              </p>
            </div>

            <div
              onClick={() =>
                setScopeFilter((prev) =>
                  prev === 'academy_general' ? 'all' : 'academy_general'
                )
              }
              className={`bg-semantic-surfaceCard border rounded-xl p-2.5 sm:p-3 text-center relative overflow-hidden shadow-sm cursor-pointer transition-all ${
                scopeFilter === 'academy_general'
                  ? 'border-semantic-success ring-1 ring-semantic-success'
                  : 'border-semantic-borderCard hover:border-semantic-borderCard/80'
              }`}
            >
              <div className="absolute top-0 start-0 end-0 h-1 bg-semantic-success" />
              <p className="text-[10px] sm:text-xs text-semantic-textSecondary whitespace-nowrap font-medium">
                {t('curriculum.stats.generalBooks', 'كتب ومراجع عامة')}
              </p>
              <p className="text-base sm:text-xl font-bold text-semantic-success mt-1">
                {stats.generalCurricula}
              </p>
            </div>

            <div className="bg-semantic-surfaceCard border border-semantic-borderCard rounded-xl p-2.5 sm:p-3 text-center relative overflow-hidden shadow-sm">
              <div className="absolute top-0 start-0 end-0 h-1 bg-semantic-warning" />
              <p className="text-[10px] sm:text-xs text-semantic-textSecondary whitespace-nowrap font-medium">
                {t('curriculum.stats.levels', 'المستويات')}
              </p>
              <p className="text-base sm:text-xl font-bold text-semantic-warning mt-1">
                {stats.totalLevels}
              </p>
            </div>

            <div className="bg-semantic-surfaceCard border border-semantic-borderCard rounded-xl p-2.5 sm:p-3 text-center relative overflow-hidden shadow-sm">
              <div className="absolute top-0 start-0 end-0 h-1 bg-semantic-actionPrimary" />
              <p className="text-[10px] sm:text-xs text-semantic-textSecondary whitespace-nowrap font-medium">
                {t('curriculum.stats.items', 'الدروس والعناصر')}
              </p>
              <p className="text-base sm:text-xl font-bold text-semantic-textPrimary mt-1">
                {stats.totalItems}
              </p>
            </div>
          </div>
        }
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        searchPlaceholder={t('curriculum.searchPlaceholder', 'ابحث باسم المنهج أو الكتاب...')}
        filtersChildren={
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 col-span-2 relative z-30">
            <Select
              value={categoryFilter}
              onChange={(val) => setCategoryFilter(val || 'all')}
              options={categoryOptions}
              placeholder={t('curriculum.categories.all', 'جميع التصنيفات')}
              searchable={false}
            />
            <Select
              value={scopeFilter}
              onChange={(val) => setScopeFilter(val || 'all')}
              options={scopeFilterOptions}
              placeholder={t('curriculum.scopes.all', 'الكل (خاص وعام)')}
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

          <div className={`${UI.card} p-4 space-y-3`}>
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
              <div className="flex-1 min-w-0">
                <Select
                  label={t('curriculum.picker.label', 'المنهج أو الكتاب المحدد')}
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
                  {activeCurriculum.file?.file_url && (
                    <button
                      type="button"
                      onClick={() => openCurriculumFile(activeCurriculum)}
                      disabled={openingFile}
                      className={`${UI.btnPrimary} w-auto px-3 py-2 text-xs whitespace-nowrap inline-flex items-center gap-1.5`}
                    >
                      <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                      <span>
                        {openingFile
                          ? t('curriculum.file.opening', 'جاري الفتح...')
                          : t('curriculum.file.open', 'فتح الملف')}
                      </span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={openRenameCurriculumModal}
                    disabled={saving}
                    className={`${UI.btnSecondary} w-auto px-3 py-2 text-xs whitespace-nowrap`}
                  >
                    <Pencil className="w-3.5 h-3.5 shrink-0" />
                    <span>{t('curriculum.picker.rename', 'تعديل البيانات')}</span>
                  </button>
                </div>
              )}
            </div>

            {activeCurriculum && (
              <div className="pt-2 border-t border-semantic-borderCard flex flex-wrap items-center justify-between gap-2 text-xs text-semantic-textSecondary">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2.5 py-1 rounded-lg bg-semantic-surfaceInput border border-semantic-borderCard font-semibold text-semantic-textPrimary">
                    {activeScopeLabel}
                  </span>
                  <span className="px-2.5 py-1 rounded-lg bg-semantic-surfaceInput border border-semantic-borderCard">
                    {activeSourceLabel}
                  </span>
                </div>

                {activeCurriculum.file?.file_name && (
                  <div className="flex items-center gap-1.5 text-semantic-textPrimary min-w-0">
                    <FileText className="w-3.5 h-3.5 text-semantic-actionPrimary shrink-0" />
                    <span className="truncate">{activeCurriculum.file.file_name}</span>
                  </div>
                )}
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
