import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { supabase } from '@/lib/supabase';
import { UI } from '@/theme/styles';
import PageLayout from '@/components/UI/PageLayout';
import Select from '@/components/UI/Select';
import ConfirmModal from '@/components/UI/ConfirmModal';
import DocumentPreviewModal from '@/components/UI/DocumentPreviewModal';
import useCurriculumManagement, { toSafeText } from '@/hooks/useCurriculumManagement';
import {
  CURRICULUM_CATEGORY_OPTIONS,
  mapOptionsWithTranslation,
} from '@/constants/curriculumOptions';
import CurriculumFileCard from './CurriculumFileCard';
import CurriculumStructure from './CurriculumStructure';
import CurriculumModals, { EMPTY_ITEM_FORM } from './CurriculumModals';
import CurriculumQuestionsModal from './CurriculumQuestionsModal';
import CurriculumQuizModal from './CurriculumQuizModal';
import {
  BookOpen,
  Pencil,
  Power,
  Trash2,
  CheckCircle2,
  AlertCircle,
  X,
  FilterX,
} from 'lucide-react';

export default function CurriculumManagement({
  academyId,
  studentId: studentIdProp = null,
  isStudentView = false,
  students = [],
  halaqas = [],
  isRtl: isRtlProp,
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

  const [selectedStudentId, setSelectedStudentId] = useState(studentIdProp || '');
  const [resolvedStudentId, setResolvedStudentId] = useState(studentIdProp || null);
  const [progressByItemId, setProgressByItemId] = useState({});

  useEffect(() => {
    if (studentIdProp) {
      setSelectedStudentId(studentIdProp);
      setResolvedStudentId(studentIdProp);
      return;
    }

    if (!isStudentView && selectedStudentId) {
      setResolvedStudentId(selectedStudentId);
      return;
    }

    let cancelled = false;

    async function resolveCurrentStudent() {
      if (!academyId) {
        if (!cancelled) setResolvedStudentId(null);
        return;
      }

      try {
        const { data: authData } = await supabase.auth.getUser();
        const userId = authData?.user?.id;
        if (!userId || cancelled) {
          if (!cancelled) setResolvedStudentId(null);
          return;
        }

        const { data: studentByUser, error: studentErr } = await supabase
          .from('students')
          .select('id')
          .eq('academy_id', academyId)
          .eq('user_id', userId)
          .maybeSingle();

        if (studentErr) throw studentErr;

        if (!cancelled) {
          setResolvedStudentId(studentByUser?.id || null);
        }
      } catch {
        if (!cancelled) setResolvedStudentId(null);
      }
    }

    resolveCurrentStudent();
    return () => {
      cancelled = true;
    };
  }, [academyId, studentIdProp, selectedStudentId, isStudentView]);

  const fetchStudentItemProgress = useCallback(async () => {
    if (!resolvedStudentId) {
      setProgressByItemId({});
      return;
    }

    try {
      const { data, error } = await supabase
        .from('student_progress')
        .select('item_id, status, score')
        .eq('student_id', resolvedStudentId)
        .eq('is_archived', false);

      if (error) throw error;

      const map = {};
      (data || []).forEach((row) => {
        if (row.item_id) {
          map[row.item_id] = row;
        }
      });
      setProgressByItemId(map);
    } catch {
      setProgressByItemId({});
    }
  }, [resolvedStudentId]);

  useEffect(() => {
    fetchStudentItemProgress();
  }, [fetchStudentItemProgress]);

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
    toggleActiveCurriculum,
    deleteCurriculum,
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
  const [previewDoc, setPreviewDoc] = useState(null);
  const [questionsTarget, setQuestionsTarget] = useState(null);
  const [quizTarget, setQuizTarget] = useState(null);
  const [confirmDeleteCurriculum, setConfirmDeleteCurriculum] = useState(false);

  const [curriculumModal, setCurriculumModal] = useState({
    open: false,
    mode: 'create',
    title: '',
    category: 'quran',
    sourceType: 'structured',
    curriculumScope: 'academy_private',
    existingFileName: '',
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
    const fileCurricula = curricula.filter(
      (c) => c && c.source_type === 'file'
    ).length;
    const totalLevels = levels.length;
    const totalItems = levels.reduce(
      (sum, lvl) =>
        sum + (lvl.items_count ?? (Array.isArray(lvl.items) ? lvl.items.length : 0)),
      0
    );
    return { totalCurricula, fileCurricula, totalLevels, totalItems };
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
        const matchesScope =
          scopeFilter === 'all' ||
          (c.curriculum_scope || 'academy_private') === scopeFilter;
        return matchesSearch && matchesCategory && matchesScope;
      }),
    [curricula, searchQuery, categoryFilter, scopeFilter]
  );

  const curriculumOptions = useMemo(
    () =>
      filteredCurricula.map((c) => ({
        value: c.id,
        label:
          c.is_active === false
            ? `${c.displayTitle} (${t('curriculum.inactiveBadge', 'متوقف')})`
            : c.displayTitle,
      })),
    [filteredCurricula, t]
  );

  const studentOptions = useMemo(
    () =>
      (Array.isArray(students) ? students : []).map((st) => ({
        value: st.id,
        label: toSafeText(st.name, currentLang) || st.student_code || st.id,
      })),
    [students, currentLang]
  );

  const categoryOptions = useMemo(
    () => [
      { label: t('curriculum.categories.all', 'جميع التصنيفات'), value: 'all' },
      ...mapOptionsWithTranslation(CURRICULUM_CATEGORY_OPTIONS, t),
    ],
    [t]
  );

  const scopeOptions = useMemo(
    () => [
      { value: 'all', label: t('curriculum.scopes.all', 'جميع النطاقات') },
      { value: 'academy_private', label: t('curriculum.scopes.private', 'خاص بالأكاديمية') },
      { value: 'academy_general', label: t('curriculum.scopes.general', 'مرجع عام للأكاديمية') },
    ],
    [t]
  );

  const hasActiveFilters =
    Boolean((searchQuery || '').trim()) ||
    categoryFilter !== 'all' ||
    scopeFilter !== 'all';

  const hasMatchingCurricula = filteredCurricula.length > 0;
  const isFilteredEmpty = curricula.length > 0 && !hasMatchingCurricula;

  const resetFilters = useCallback(() => {
    setSearchQuery('');
    setCategoryFilter('all');
    setScopeFilter('all');
  }, []);

  const handleOpenCurriculumFile = useCallback(
    async (curriculum) => {
      const payload = await openCurriculumFile(curriculum);
      if (payload?.file_url) {
        setPreviewDoc(payload);
      }
    },
    [openCurriculumFile]
  );

  const openCreateCurriculumModal = useCallback(() => {
    if (isStudentView) return;
    setCurriculumModal({
      open: true,
      mode: 'create',
      title: '',
      category: categoryFilter !== 'all' ? categoryFilter : 'quran',
      sourceType: 'structured',
      curriculumScope: 'academy_private',
      existingFileName: '',
      file: null,
    });
  }, [isStudentView, categoryFilter]);

  const openRenameCurriculumModal = useCallback(() => {
    if (isStudentView || !activeCurriculum) return;
    setCurriculumModal({
      open: true,
      mode: 'rename',
      title:
        toSafeText(activeCurriculum.title, currentLang) ||
        activeCurriculum.displayTitle,
      category: activeCurriculum.category || 'quran',
      sourceType: activeCurriculum.source_type || 'structured',
      curriculumScope: activeCurriculum.curriculum_scope || 'academy_private',
      existingFileName: activeCurriculum.file?.file_name || '',
      file: null,
    });
  }, [isStudentView, activeCurriculum, currentLang]);

  const handleSaveCurriculum = useCallback(
    async (e) => {
      e.preventDefault();
      if (isStudentView) return;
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
    [isStudentView, saveCurriculum, curriculumModal]
  );

  const handleToggleActiveCurriculum = useCallback(async () => {
    if (isStudentView || !activeCurriculum || saving) return;
    await toggleActiveCurriculum(activeCurriculum);
  }, [isStudentView, activeCurriculum, saving, toggleActiveCurriculum]);

  const handleConfirmDeleteCurriculum = useCallback(async () => {
    if (isStudentView || !activeCurriculum || saving) return;
    const ok = await deleteCurriculum(activeCurriculum);
    if (ok) {
      setConfirmDeleteCurriculum(false);
    }
  }, [isStudentView, activeCurriculum, saving, deleteCurriculum]);

  const openAddLevelModal = useCallback(() => {
    if (isStudentView) return;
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
  }, [isStudentView, selectedCurriculumId, showError, t]);

  const openRenameLevelModal = useCallback(
    (level) => {
      if (isStudentView) return;
      setLevelModal({
        open: true,
        mode: 'rename',
        levelId: level.id,
        title: toSafeText(level.title, currentLang) || level.level_name,
        passingScore: level.passing_score ?? 70,
      });
    },
    [isStudentView, currentLang]
  );

  const handleSaveLevel = useCallback(
    async (e) => {
      e.preventDefault();
      if (isStudentView) return;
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
    [isStudentView, saveLevel, levelModal]
  );

  const openAddItemModal = useCallback(
    (level) => {
      if (isStudentView) return;
      setItemModal({
        open: true,
        form: {
          ...EMPTY_ITEM_FORM,
          level_id: level.id,
          content_type: activeCurriculum?.category === 'quran' ? 'quran' : 'text',
        },
      });
    },
    [isStudentView, activeCurriculum?.category]
  );

  const openEditItemModal = useCallback(
    (item, level) => {
      if (isStudentView) return;
      setItemModal({
        open: true,
        form: {
          id: item.id,
          level_id: item.level_id || level.id,
          titleText:
            toSafeText(item.title, currentLang) || item.displayTitle || '',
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
    [isStudentView, currentLang]
  );

  const handleSaveItem = useCallback(
    async (e) => {
      e.preventDefault();
      if (isStudentView) return;
      const ok = await saveItem(itemModal.form);
      if (ok) {
        setItemModal({ open: false, form: { ...EMPTY_ITEM_FORM } });
      }
    },
    [isStudentView, saveItem, itemModal.form]
  );

  const showStudentPicker = false;
  const showManageCurriculumActions =
    !isStudentView && Boolean(activeCurriculum) && hasMatchingCurricula;

  const pickerPlaceholder =
    curricula.length === 0
      ? t('curriculum.picker.empty', 'لا توجد مناهج مضافة بعد')
      : !hasMatchingCurricula
      ? t('curriculum.picker.noMatches', 'لا توجد مناهج مطابقة للفلاتر')
      : t('curriculum.picker.selectPlaceholder', 'اختر منهجاً من القائمة');

  return (
    <>
      <PageLayout
        title={t('curriculum.pageTitle', 'المناهج والمستويات')}
        subtitle={
          isStudentView
            ? t(
                'curriculum.studentSubtitle',
                'استعراض المناهج والدروس وحل الاختبارات ومتابعة تقدمك'
              )
            : t(
                'curriculum.pageSubtitle',
                'إدارة المناهج والكتب والمستويات بوضوح وسهولة'
              )
        }
        icon={BookOpen}
        actionButtonText={
          isStudentView ? undefined : t('curriculum.picker.create', 'منهج جديد')
        }
        onActionButtonClick={isStudentView ? undefined : openCreateCurriculumModal}
        statsGrid={
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-3">
            <div className="bg-semantic-surfaceCard border border-semantic-borderCard rounded-xl p-2.5 sm:p-3 text-center relative overflow-hidden shadow-sm">
              <div className="absolute top-0 start-0 end-0 h-1 bg-semantic-actionPrimary" />
              <p className="text-[10px] sm:text-xs text-semantic-textSecondary whitespace-nowrap font-medium">
                {t('curriculum.stats.totalCurricula', 'إجمالي المناهج')}
              </p>
              <p className="text-base sm:text-xl font-bold text-semantic-textPrimary mt-1">
                {stats.totalCurricula}
              </p>
            </div>

            <div className="bg-semantic-surfaceCard border border-semantic-borderCard rounded-xl p-2.5 sm:p-3 text-center relative overflow-hidden shadow-sm">
              <div className="absolute top-0 start-0 end-0 h-1 bg-semantic-success" />
              <p className="text-[10px] sm:text-xs text-semantic-textSecondary whitespace-nowrap font-medium">
                {t('curriculum.stats.fileBooks', 'ملفات وكتب')}
              </p>
              <p className="text-base sm:text-xl font-bold text-semantic-success mt-1">
                {stats.fileCurricula}
              </p>
            </div>

            <div className="bg-semantic-surfaceCard border border-semantic-borderCard rounded-xl p-2.5 sm:p-3 text-center relative overflow-hidden shadow-sm">
              <div className="absolute top-0 start-0 end-0 h-1 bg-semantic-warning" />
              <p className="text-[10px] sm:text-xs text-semantic-textSecondary whitespace-nowrap font-medium">
                {t('curriculum.stats.levelsSelected', 'مستويات المنهج الحالي')}
              </p>
              <p className="text-base sm:text-xl font-bold text-semantic-warning mt-1">
                {hasMatchingCurricula ? stats.totalLevels : 0}
              </p>
            </div>

            <div className="bg-semantic-surfaceCard border border-semantic-borderCard rounded-xl p-2.5 sm:p-3 text-center relative overflow-hidden shadow-sm">
              <div className="absolute top-0 start-0 end-0 h-1 bg-semantic-actionPrimary" />
              <p className="text-[10px] sm:text-xs text-semantic-textSecondary whitespace-nowrap font-medium">
                {t('curriculum.stats.itemsSelected', 'دروس المنهج الحالي')}
              </p>
              <p className="text-base sm:text-xl font-bold text-semantic-textPrimary mt-1">
                {hasMatchingCurricula ? stats.totalItems : 0}
              </p>
            </div>
          </div>
        }
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        searchPlaceholder={t('curriculum.searchPlaceholder', 'ابحث باسم المنهج...')}
        filtersChildren={
          <div className="relative z-30 grid grid-cols-1 sm:grid-cols-2 gap-2">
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
              options={scopeOptions}
              placeholder={t('curriculum.scopes.all', 'جميع النطاقات')}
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
        countLabel={`في القائمة: ${filteredCurricula.length} من ${stats.totalCurricula} منهج`}
        isLoading={loading}
        isRtl={isRtl}
        t={t}
      >
        <div className="space-y-4">
          {feedback.text && (
            <div
              className={`p-3.5 rounded-xl border text-xs font-bold flex items-start justify-between gap-2 ${
                feedback.type === 'success'
                  ? 'bg-semantic-successBg text-semantic-success border-semantic-successBorder'
                  : 'bg-semantic-dangerBg text-semantic-danger border-semantic-danger/30'
              }`}
            >
              <div className="flex items-start gap-2 min-w-0">
                {feedback.type === 'error' ? (
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                ) : (
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                )}
                <span className="break-words leading-relaxed">{feedback.text}</span>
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

          <div className={`${UI.card} p-4`}>
            <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
              <div
                className={
                  showStudentPicker && showManageCurriculumActions
                    ? 'md:col-span-5 min-w-0'
                    : showStudentPicker || showManageCurriculumActions
                    ? 'md:col-span-8 min-w-0'
                    : 'md:col-span-12 min-w-0'
                }
              >
                <Select
                  label={t('curriculum.picker.label', 'اختر المنهج')}
                  value={hasMatchingCurricula ? selectedCurriculumId : ''}
                  onChange={(val) => selectCurriculum(val || '')}
                  options={curriculumOptions}
                  placeholder={pickerPlaceholder}
                  noOptionsMessage={t('curriculum.picker.empty', 'لا توجد مناهج مضافة بعد')}
                  disabled={loading || saving || curriculumOptions.length === 0}
                  dir={isRtl ? 'rtl' : 'ltr'}
                  t={t}
                />
              </div>

              {showStudentPicker && (
                <div className="md:col-span-3 min-w-0">
                  <Select
                    label={t('curriculum.quiz.selectStudent', 'الطالب للاختبار')}
                    value={selectedStudentId}
                    onChange={(val) => setSelectedStudentId(val || '')}
                    options={studentOptions}
                    placeholder={t('curriculum.quiz.selectStudentPlaceholder', 'اختر طالباً')}
                    searchable={true}
                    disabled={loading || saving}
                    dir={isRtl ? 'rtl' : 'ltr'}
                    t={t}
                  />
                </div>
              )}

              {showManageCurriculumActions && (
                <div className="md:col-span-4 grid grid-cols-3 sm:flex sm:flex-wrap md:justify-end gap-2">
                  <button
                    type="button"
                    onClick={openRenameCurriculumModal}
                    disabled={saving}
                    className={`${UI.btnSecondary} px-3 py-2 text-xs whitespace-nowrap shrink-0`}
                  >
                    <Pencil className="w-3.5 h-3.5 shrink-0" />
                    <span>{t('curriculum.picker.rename', 'تعديل المنهج')}</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleToggleActiveCurriculum}
                    disabled={saving}
                    className={`${UI.btnSecondary} px-3 py-2 text-xs whitespace-nowrap shrink-0`}
                  >
                    <Power className="w-3.5 h-3.5 shrink-0" />
                    <span>
                      {activeCurriculum?.is_active === false
                        ? t('curriculum.picker.activate', 'تفعيل')
                        : t('curriculum.picker.deactivate', 'إيقاف')}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setConfirmDeleteCurriculum(true)}
                    disabled={saving}
                    className="px-3 py-2 rounded-xl border border-semantic-danger/30 bg-semantic-dangerBg text-semantic-danger hover:opacity-90 text-xs font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5 shrink-0" />
                    <span>{t('common.delete', 'حذف')}</span>
                  </button>
                </div>
              )}
            </div>
          </div>

          {isFilteredEmpty ? (
            <div className={`${UI.card} p-6 text-center space-y-3`}>
              <p className="text-sm font-bold text-semantic-textPrimary">
                {t('curriculum.picker.noMatchesTitle', 'لا توجد مناهج مطابقة للفلاتر الحالية')}
              </p>
              <p className="text-xs text-semantic-textSecondary">
                {t(
                  'curriculum.picker.noMatchesHint',
                  'جرّب تغيير البحث أو التصنيف أو النطاق، أو اضغط لإلغاء الفلاتر.'
                )}
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className={`${UI.btnSecondary} px-4 py-2 text-xs inline-flex items-center gap-1.5`}
              >
                <FilterX className="w-3.5 h-3.5" />
                <span>{t('common.reset_filters', 'إلغاء الفلاتر')}</span>
              </button>
            </div>
          ) : (
            <>
              {activeCurriculum?.file && (
                <CurriculumFileCard
                  curriculum={activeCurriculum}
                  openingFile={openingFile}
                  onOpenFile={() => handleOpenCurriculumFile(activeCurriculum)}
                  dir={isRtl ? 'rtl' : 'ltr'}
                />
              )}

              <CurriculumStructure
                levels={levels}
                progressByItemId={progressByItemId}
                isStudentView={isStudentView}
                onAddLevel={isStudentView ? undefined : openAddLevelModal}
                onRenameLevel={isStudentView ? undefined : openRenameLevelModal}
                onDeleteLevel={isStudentView ? undefined : deleteLevel}
                onReorderLevel={isStudentView ? undefined : reorderLevel}
                onAddItem={isStudentView ? undefined : openAddItemModal}
                onEditItem={isStudentView ? undefined : openEditItemModal}
                onDeleteItem={isStudentView ? undefined : deleteItem}
                onReorderItem={isStudentView ? undefined : reorderItem}
                onSelectItem={(item, level) => setSelectedItemInfo({ item, level })}
                onManageQuestions={
                  isStudentView ? undefined : (item, level) => setQuestionsTarget({ item, level })
                }
                onTakeQuiz={(item, level) => setQuizTarget({ item, level })}
                dir={isRtl ? 'rtl' : 'ltr'}
              />
            </>
          )}
        </div>
      </PageLayout>

      <DocumentPreviewModal
        previewDoc={previewDoc}
        onClose={() => setPreviewDoc(null)}
        t={t}
        dir={isRtl ? 'rtl' : 'ltr'}
      />

      {!isStudentView && (
        <ConfirmModal
          isOpen={confirmDeleteCurriculum}
          onClose={() => !saving && setConfirmDeleteCurriculum(false)}
          onConfirm={handleConfirmDeleteCurriculum}
          variant="danger"
          title={t('curriculum.deleteTitle', 'حذف المنهج')}
          message={t(
            'curriculum.confirmDeleteCascadeWithCerts',
            'هل أنت متأكد من حذف هذا المنهج؟ سيؤدي ذلك إلى حذف جميع المستويات والعناصر والأسئلة وسجلات التقدم المرتبطة به، كما سيتم إيقاف الحذف تلقائياً إذا كانت هناك شهادات صادرة مرتبطة بهذا المنهج.'
          )}
          confirmText={t('common.delete', 'حذف')}
          cancelText={t('common.cancel', 'إلغاء')}
          t={t}
          lang={currentLang}
          isArabic={isRtl}
        />
      )}

      {!isStudentView && (
        <CurriculumQuestionsModal
          isOpen={Boolean(questionsTarget?.item?.id)}
          onClose={() => setQuestionsTarget(null)}
          item={questionsTarget?.item || null}
          academyId={academyId}
          isRtl={isRtl}
        />
      )}

      <CurriculumQuizModal
        isOpen={Boolean(quizTarget?.item?.id)}
        onClose={() => setQuizTarget(null)}
        item={quizTarget?.item || null}
        passingScore={quizTarget?.level?.passing_score ?? 70}
        studentId={resolvedStudentId}
        academyId={academyId}
        isRtl={isRtl}
        onCompleted={fetchStudentItemProgress}
      />

      {!isStudentView && (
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
      )}
    </>
  );
}
