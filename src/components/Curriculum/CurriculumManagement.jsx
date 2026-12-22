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
  FileText,
  Layers,
  Library,
  Pencil,
  Power,
  Trash2,
  CheckCircle2,
  AlertCircle,
  X,
  FilterX,
  ChevronLeft,
  ChevronRight,
  Eye,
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

  // التبويبان فقط: 'curricula' (مناهج الأكاديمية) | 'general' (مصادر عامة للمطالعة)
  const [activeTab, setActiveTab] = useState('curricula');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all'); // 'all' | 'files' | 'active' | 'inactive'
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [previewDoc, setPreviewDoc] = useState(null);
  const [questionsTarget, setQuestionsTarget] = useState(null);
  const [quizTarget, setQuizTarget] = useState(null);
  const [curriculumToDelete, setCurriculumToDelete] = useState(null);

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

  // إخفاء رسالة التنبيه تلقائياً بعد 5 ثوانٍ
  useEffect(() => {
    if (!feedback?.text) return;
    const timer = setTimeout(() => {
      clearFeedback();
    }, 5000);
    return () => clearTimeout(timer);
  }, [feedback?.text, feedback?.type, clearFeedback]);

  // مسح الرسالة القديمة عند تغيير التبويب أو الفلاتر
  useEffect(() => {
    clearFeedback();
  }, [activeTab, statusFilter, categoryFilter, clearFeedback]);

  const tabCounts = useMemo(() => {
    const safeList = Array.isArray(curricula) ? curricula.filter(Boolean) : [];
    const generalList = safeList.filter((c) => c.curriculum_scope === 'academy_general');
    const academyList = safeList.filter((c) => c.curriculum_scope !== 'academy_general');
    return {
      curricula: academyList.length,
      general: generalList.length,
    };
  }, [curricula]);

  const tabScopedCurricula = useMemo(() => {
    const safeList = Array.isArray(curricula) ? curricula.filter(Boolean) : [];
    if (activeTab === 'general') {
      return safeList.filter((c) => c.curriculum_scope === 'academy_general');
    }
    return safeList.filter((c) => c.curriculum_scope !== 'academy_general');
  }, [curricula, activeTab]);

  const stats = useMemo(() => {
    const total = tabScopedCurricula.length;
    const files = tabScopedCurricula.filter((c) => c.source_type === 'file').length;
    const active = tabScopedCurricula.filter((c) => c.is_active !== false).length;
    const inactive = tabScopedCurricula.filter((c) => c.is_active === false).length;
    return { total, files, active, inactive };
  }, [tabScopedCurricula]);

  const filteredCurricula = useMemo(
    () =>
      tabScopedCurricula.filter((c) => {
        const q = (searchQuery || '').toString().toLowerCase().trim();
        const titleStr = (c.displayTitle || '').toString().toLowerCase();
        const matchesSearch = !q || titleStr.includes(q);

        let matchesStatus = true;
        if (activeTab === 'curricula') {
          if (statusFilter === 'files') matchesStatus = c.source_type === 'file';
          if (statusFilter === 'active') matchesStatus = c.is_active !== false;
          if (statusFilter === 'inactive') matchesStatus = c.is_active === false;
        }

        const matchesCategory =
          categoryFilter === 'all' || (c.category || 'quran') === categoryFilter;

        return matchesSearch && matchesStatus && matchesCategory;
      }),
    [tabScopedCurricula, activeTab, searchQuery, statusFilter, categoryFilter]
  );

  const categoryOptions = useMemo(
    () => [
      { label: t('curriculum.categories.all', 'جميع التصنيفات'), value: 'all' },
      ...mapOptionsWithTranslation(CURRICULUM_CATEGORY_OPTIONS, t),
    ],
    [t]
  );

  const hasActiveFilters =
    Boolean((searchQuery || '').trim()) ||
    (activeTab === 'curricula' && statusFilter !== 'all') ||
    categoryFilter !== 'all';

  const resetFilters = useCallback(() => {
    setSearchQuery('');
    setStatusFilter('all');
    setCategoryFilter('all');
  }, []);

  const handleSelectCurriculumCard = useCallback(
    async (curriculum) => {
      if (!curriculum?.id) return;
      await selectCurriculum(curriculum.id);
    },
    [selectCurriculum]
  );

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
      sourceType: statusFilter === 'files' ? 'file' : 'structured',
      curriculumScope: activeTab === 'general' ? 'academy_general' : 'academy_private',
      existingFileName: '',
      file: null,
    });
  }, [isStudentView, categoryFilter, statusFilter, activeTab]);

  const openRenameCurriculumModal = useCallback(
    (curriculum) => {
      if (isStudentView || !curriculum) return;
      selectCurriculum(curriculum.id);
      setCurriculumModal({
        open: true,
        mode: 'rename',
        title: toSafeText(curriculum.title, currentLang) || curriculum.displayTitle,
        category: curriculum.category || 'quran',
        sourceType: curriculum.source_type || 'structured',
        curriculumScope: curriculum.curriculum_scope || 'academy_private',
        existingFileName: curriculum.file?.file_name || '',
        file: null,
      });
    },
    [isStudentView, currentLang, selectCurriculum]
  );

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

  const handleToggleActiveCurriculum = useCallback(
    async (curriculum) => {
      if (isStudentView || !curriculum || saving) return;
      await toggleActiveCurriculum(curriculum);
    },
    [isStudentView, saving, toggleActiveCurriculum]
  );

  const handleConfirmDeleteCurriculum = useCallback(async () => {
    const target = curriculumToDelete || activeCurriculum;
    if (isStudentView || !target || saving) return;
    const ok = await deleteCurriculum(target);
    if (ok) {
      setCurriculumToDelete(null);
    }
  }, [isStudentView, curriculumToDelete, activeCurriculum, saving, deleteCurriculum]);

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

  const getEmptyStateMessage = () => {
    if ((searchQuery || '').trim() !== '') {
      return t('curriculum.noSearchResults', 'لم يتم العثور على عناصر تطابق البحث.');
    }
    if (activeTab === 'general') {
      return t('curriculum.noGeneralCurricula', 'لا توجد مصادر عامة للمطالعة حالياً.');
    }
    if (statusFilter === 'files') {
      return t('curriculum.noFileCurricula', 'لا توجد مناهج مرفقة كملفات.');
    }
    if (statusFilter === 'active') {
      return t('curriculum.noActiveCurricula', 'لا توجد مناهج نشطة حالياً.');
    }
    if (statusFilter === 'inactive') {
      return t('curriculum.noInactiveCurricula', 'لا توجد مناهج متوقفة حالياً.');
    }
    return t('curriculum.picker.empty', 'لا توجد مناهج مضافة بعد.');
  };

  const ArrowIcon = isRtl ? ChevronLeft : ChevronRight;
  const selectedMatchesFilter =
    Boolean(activeCurriculum) &&
    filteredCurricula.some((c) => c.id === activeCurriculum.id);
  const isReadOnlyGeneralTab = activeTab === 'general';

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
                'إدارة مناهج الأكاديمية والاختبارات ومصادر المطالعة بوضوح'
              )
        }
        icon={BookOpen}
        actionButtonText={
          isStudentView ? undefined : t('curriculum.picker.create', 'منهج جديد')
        }
        onActionButtonClick={isStudentView ? undefined : openCreateCurriculumModal}
        statsGrid={
          activeTab === 'curricula' ? (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-3 w-full">
              <div
                onClick={() => setStatusFilter('all')}
                className={`bg-semantic-surfaceCard border rounded-xl p-2.5 sm:p-3 text-center relative overflow-hidden shadow-sm cursor-pointer transition-all min-w-0 ${
                  statusFilter === 'all'
                    ? 'border-semantic-actionPrimary ring-1 ring-semantic-actionPrimary'
                    : 'border-semantic-borderCard hover:border-semantic-borderCard/80'
                }`}
              >
                <div
                  className={`absolute top-0 start-0 end-0 h-1 transition-colors ${
                    statusFilter === 'all' ? 'bg-semantic-actionPrimary' : 'bg-transparent'
                  }`}
                />
                <p className="text-[10px] sm:text-xs text-semantic-textSecondary font-medium truncate">
                  {t('curriculum.stats.totalCurricula', 'إجمالي المناهج')}
                </p>
                <p className="text-base sm:text-xl font-bold text-semantic-textPrimary mt-1">
                  {stats.total}
                </p>
              </div>

              <div
                onClick={() => setStatusFilter('files')}
                className={`bg-semantic-surfaceCard border rounded-xl p-2.5 sm:p-3 text-center relative overflow-hidden shadow-sm cursor-pointer transition-all min-w-0 ${
                  statusFilter === 'files'
                    ? 'border-semantic-success ring-1 ring-semantic-success'
                    : 'border-semantic-borderCard hover:border-semantic-borderCard/80'
                }`}
              >
                <div
                  className={`absolute top-0 start-0 end-0 h-1 transition-colors ${
                    statusFilter === 'files' ? 'bg-semantic-success' : 'bg-transparent'
                  }`}
                />
                <p className="text-[10px] sm:text-xs text-semantic-textSecondary font-medium truncate">
                  {t('curriculum.stats.fileBooks', 'ملفات وكتب')}
                </p>
                <p className="text-base sm:text-xl font-bold text-semantic-success mt-1">
                  {stats.files}
                </p>
              </div>

              <div
                onClick={() => setStatusFilter('active')}
                className={`bg-semantic-surfaceCard border rounded-xl p-2.5 sm:p-3 text-center relative overflow-hidden shadow-sm cursor-pointer transition-all min-w-0 ${
                  statusFilter === 'active'
                    ? 'border-semantic-actionPrimary ring-1 ring-semantic-actionPrimary'
                    : 'border-semantic-borderCard hover:border-semantic-borderCard/80'
                }`}
              >
                <div
                  className={`absolute top-0 start-0 end-0 h-1 transition-colors ${
                    statusFilter === 'active' ? 'bg-semantic-actionPrimary' : 'bg-transparent'
                  }`}
                />
                <p className="text-[10px] sm:text-xs text-semantic-textSecondary font-medium truncate">
                  {t('curriculum.stats.active', 'المناهج النشطة')}
                </p>
                <p className="text-base sm:text-xl font-bold text-semantic-textPrimary mt-1">
                  {stats.active}
                </p>
              </div>

              <div
                onClick={() => setStatusFilter('inactive')}
                className={`bg-semantic-surfaceCard border rounded-xl p-2.5 sm:p-3 text-center relative overflow-hidden shadow-sm cursor-pointer transition-all min-w-0 ${
                  statusFilter === 'inactive'
                    ? 'border-semantic-warning ring-1 ring-semantic-warning'
                    : 'border-semantic-borderCard hover:border-semantic-borderCard/80'
                }`}
              >
                <div
                  className={`absolute top-0 start-0 end-0 h-1 transition-colors ${
                    statusFilter === 'inactive' ? 'bg-semantic-warning' : 'bg-transparent'
                  }`}
                />
                <p className="text-[10px] sm:text-xs text-semantic-textSecondary font-medium truncate">
                  {t('curriculum.stats.inactive', 'المتوقفة')}
                </p>
                <p className="text-base sm:text-xl font-bold text-semantic-warning mt-1">
                  {stats.inactive}
                </p>
              </div>
            </div>
          ) : null
        }
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        searchPlaceholder={t('curriculum.searchPlaceholder', 'ابحث باسم المنهج أو الملف...')}
        filtersChildren={
          <div className="relative z-30 min-w-0">
            <Select
              value={categoryFilter}
              onChange={(val) => setCategoryFilter(val || 'all')}
              options={categoryOptions}
              placeholder={t('curriculum.categories.all', 'جميع التصنيفات')}
              searchable={false}
            />
          </div>
        }
        totalCount={stats.total}
        filteredCount={filteredCurricula.length}
        hasActiveFilters={hasActiveFilters}
        onResetFilters={resetFilters}
        onRefresh={() => loadAllCurricula(selectedCurriculumId, { silent: true })}
        countUnitText={
          activeTab === 'general'
            ? t('curriculum.referenceUnit', 'مصدر')
            : t('curriculum.unit', 'منهج')
        }
        isLoading={loading}
        isRtl={isRtl}
        t={t}
      >
        <div className="space-y-4 w-full max-w-full overflow-x-clip">
          {/* تبويبان فقط: مناهج الأكاديمية | مصادر عامة */}
          <div className="grid grid-cols-2 gap-1.5 w-full bg-semantic-surfaceInput/60 p-1.5 rounded-2xl border border-semantic-borderCard">
            <button
              type="button"
              onClick={() => setActiveTab('curricula')}
              className={`px-2 py-2.5 rounded-xl text-[11px] sm:text-xs font-bold inline-flex items-center justify-center gap-1 transition-all cursor-pointer min-w-0 ${
                activeTab === 'curricula'
                  ? 'bg-semantic-surfaceCard text-semantic-actionPrimary shadow-sm border border-semantic-borderCard'
                  : 'text-semantic-textSecondary hover:text-semantic-textPrimary border border-transparent'
              }`}
            >
              <Layers className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{t('curriculum.tabs.curricula', 'مناهج الأكاديمية')}</span>
              <span className="text-[10px] px-1.5 py-0.5 rounded-md bg-semantic-surfaceInput text-semantic-textPrimary shrink-0">
                {tabCounts.curricula}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('general')}
              className={`px-2 py-2.5 rounded-xl text-[11px] sm:text-xs font-bold inline-flex items-center justify-center gap-1 transition-all cursor-pointer min-w-0 ${
                activeTab === 'general'
                  ? 'bg-semantic-surfaceCard text-semantic-actionPrimary shadow-sm border border-semantic-borderCard'
                  : 'text-semantic-textSecondary hover:text-semantic-textPrimary border border-transparent'
              }`}
            >
              <Library className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{t('curriculum.tabs.general', 'مصادر عامة')}</span>
              <span className="text-[10px] px-1.5 py-0.5 rounded-md bg-semantic-surfaceInput text-semantic-textPrimary shrink-0">
                {tabCounts.general}
              </span>
            </button>
          </div>

          {isReadOnlyGeneralTab && (
            <div className="px-3.5 py-2.5 rounded-xl bg-semantic-surfaceInput/60 border border-semantic-borderCard text-[11px] sm:text-xs text-semantic-textSecondary flex items-center gap-2">
              <Library className="w-4 h-4 text-semantic-actionPrimary shrink-0" />
              <span>
                {t(
                  'curriculum.generalBanner',
                  'مصادر عامة للمطالعة والاستزادة فقط — لا تُدرج في الاختبارات أو سجل التقدم.'
                )}
              </span>
            </div>
          )}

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

          {filteredCurricula.length === 0 ? (
            <div className="text-center py-12 bg-semantic-surfaceCard rounded-2xl border border-semantic-borderCard space-y-3 px-4">
              <BookOpen className="w-12 h-12 text-semantic-textSecondary opacity-60 mx-auto" />
              <p className="text-semantic-textSecondary font-bold text-sm">
                {getEmptyStateMessage()}
              </p>
              <p className="text-semantic-textMuted text-xs max-w-md mx-auto leading-relaxed">
                {hasActiveFilters
                  ? t(
                      'curriculum.emptyFilterHint',
                      'جرّب تغيير التصنيف أو مسح كلمة البحث للوصول لباقي العناصر.'
                    )
                  : isReadOnlyGeneralTab
                  ? t(
                      'curriculum.emptyGeneralHint',
                      'هذا القسم مخصص للمطالعة والاطلاع فقط دون اختبارات أو تعديل.'
                    )
                  : t(
                      'curriculum.emptyCurriculaHint',
                      'ابدأ بإضافة منهج بمستويات ودروس أو رفع ملف جاهز (PDF / Word) لتشغيل الحلقات.'
                    )}
              </p>
              <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={resetFilters}
                    className={`${UI.btnSecondary} px-4 py-2 text-xs inline-flex items-center gap-1.5`}
                  >
                    <FilterX className="w-3.5 h-3.5" />
                    <span>{t('common.reset_filters', 'إلغاء الفلاتر')}</span>
                  </button>
                )}
                {!hasActiveFilters && !isStudentView && !isReadOnlyGeneralTab && (
                  <button
                    type="button"
                    onClick={openCreateCurriculumModal}
                    className={`${UI.btnPrimary} px-4 py-2 text-xs inline-flex items-center gap-1.5`}
                  >
                    <span>{t('curriculum.picker.create', 'منهج جديد')}</span>
                  </button>
                )}
              </div>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 w-full min-w-0 items-stretch relative z-0">
                {filteredCurricula.map((curriculum) => {
                  const isSelected = curriculum.id === selectedCurriculumId;
                  const isInactive = curriculum.is_active === false;
                  const isFile = curriculum.source_type === 'file';

                  return (
                    <div
                      key={curriculum.id}
                      onClick={() => handleSelectCurriculumCard(curriculum)}
                      className={`h-full min-w-0 overflow-hidden border rounded-2xl p-3 sm:p-4 transition-all cursor-pointer flex flex-col justify-between gap-3 ${
                        isSelected
                          ? 'bg-semantic-surfaceCard border-semantic-actionPrimary ring-1 ring-semantic-actionPrimary shadow-md'
                          : isInactive
                          ? 'bg-semantic-surfaceInput/30 border-semantic-borderCard/50 opacity-75 hover:opacity-100'
                          : 'bg-semantic-surfaceCard border-semantic-borderCard hover:border-semantic-actionPrimary/50 shadow-sm'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2 min-w-0">
                        <div className="flex items-center gap-2.5 min-w-0 flex-1">
                          <div className="w-9 h-9 rounded-xl bg-semantic-surfaceInput border border-semantic-borderInput text-semantic-actionPrimary flex items-center justify-center shrink-0">
                            {isFile ? (
                              <FileText className="w-4 h-4" />
                            ) : (
                              <Layers className="w-4 h-4" />
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <h3 className="font-extrabold text-sm sm:text-base text-semantic-textPrimary truncate m-0">
                              {curriculum.displayTitle}
                            </h3>
                            <div className="flex flex-wrap items-center gap-1.5 mt-1 text-[11px]">
                              {isReadOnlyGeneralTab ? (
                                <span className="px-2 py-0.5 rounded-lg bg-semantic-surfaceInput text-semantic-textSecondary font-semibold">
                                  {t('curriculum.readOnlyBadge', 'للمطالعة فقط')}
                                </span>
                              ) : (
                                <span
                                  className={`px-2 py-0.5 rounded-lg font-semibold ${
                                    isInactive
                                      ? 'bg-semantic-warning/15 text-semantic-warning'
                                      : 'bg-semantic-success/15 text-semantic-success'
                                  }`}
                                >
                                  {isInactive
                                    ? t('curriculum.inactiveBadge', 'متوقف')
                                    : t('curriculum.activeBadge', 'نشط')}
                                </span>
                              )}
                              <span className="px-2 py-0.5 rounded-lg bg-semantic-surfaceInput text-semantic-textSecondary">
                                {isFile
                                  ? t('curriculum.sourceTypes.file', 'ملف جاهز')
                                  : t('curriculum.sourceTypes.structured', 'مستويات ودروس')}
                              </span>
                            </div>
                          </div>
                        </div>

                        <ArrowIcon
                          className={`w-4 h-4 shrink-0 mt-1 transition-colors ${
                            isSelected
                              ? 'text-semantic-actionPrimary'
                              : 'text-semantic-textSecondary'
                          }`}
                        />
                      </div>

                      {isReadOnlyGeneralTab && curriculum.file && (
                        <div
                          className="flex items-center justify-between gap-2 border-t border-semantic-borderInput/40 pt-2.5 min-w-0"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <span className="text-[11px] text-semantic-textMuted truncate min-w-0">
                            {curriculum.file.file_name}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleOpenCurriculumFile(curriculum)}
                            disabled={openingFile}
                            className={`${UI.btnSecondary} px-2.5 py-1.5 text-xs inline-flex items-center gap-1 shrink-0`}
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>{t('curriculum.file.open', 'فتح الملف')}</span>
                          </button>
                        </div>
                      )}

                      {!isStudentView && !isReadOnlyGeneralTab && (
                        <div
                          className="grid grid-cols-3 gap-1 w-full min-w-0 border-t border-semantic-borderInput/40 pt-2.5"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <button
                            type="button"
                            onClick={() => openRenameCurriculumModal(curriculum)}
                            disabled={saving}
                            className={`${UI.btnSecondary} px-1 py-1.5 text-[11px] inline-flex items-center justify-center gap-1 min-w-0`}
                          >
                            <Pencil className="w-3.5 h-3.5 shrink-0" />
                            <span className="truncate">
                              {t('curriculum.picker.renameShort', 'تعديل')}
                            </span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleToggleActiveCurriculum(curriculum)}
                            disabled={saving}
                            className={`${UI.btnSecondary} px-1 py-1.5 text-[11px] inline-flex items-center justify-center gap-1 min-w-0`}
                          >
                            <Power className="w-3.5 h-3.5 shrink-0" />
                            <span className="truncate">
                              {isInactive
                                ? t('curriculum.picker.activate', 'تفعيل')
                                : t('curriculum.picker.deactivate', 'إيقاف')}
                            </span>
                          </button>

                          <button
                            type="button"
                            onClick={() => setCurriculumToDelete(curriculum)}
                            disabled={saving}
                            className="px-1 py-1.5 rounded-xl border border-semantic-danger/30 bg-semantic-dangerBg text-semantic-danger hover:opacity-90 text-[11px] font-bold inline-flex items-center justify-center gap-1 min-w-0 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5 shrink-0" />
                            <span className="truncate">{t('common.delete', 'حذف')}</span>
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {selectedMatchesFilter && activeCurriculum && (
                <div className="space-y-4 pt-1 min-w-0">
                  {activeCurriculum.source_type === 'file' && levels.length === 0 ? (
                    activeCurriculum.file && (
                      <CurriculumFileCard
                        curriculum={activeCurriculum}
                        openingFile={openingFile}
                        onOpenFile={() => handleOpenCurriculumFile(activeCurriculum)}
                        dir={isRtl ? 'rtl' : 'ltr'}
                      />
                    )
                  ) : (
                    <>
                      <CurriculumStructure
                        levels={levels}
                        progressByItemId={isReadOnlyGeneralTab ? {} : progressByItemId}
                        isStudentView={isStudentView || isReadOnlyGeneralTab}
                        onAddLevel={
                          isStudentView || isReadOnlyGeneralTab ? undefined : openAddLevelModal
                        }
                        onRenameLevel={
                          isStudentView || isReadOnlyGeneralTab ? undefined : openRenameLevelModal
                        }
                        onDeleteLevel={
                          isStudentView || isReadOnlyGeneralTab ? undefined : deleteLevel
                        }
                        onReorderLevel={
                          isStudentView || isReadOnlyGeneralTab ? undefined : reorderLevel
                        }
                        onAddItem={
                          isStudentView || isReadOnlyGeneralTab ? undefined : openAddItemModal
                        }
                        onEditItem={
                          isStudentView || isReadOnlyGeneralTab ? undefined : openEditItemModal
                        }
                        onDeleteItem={
                          isStudentView || isReadOnlyGeneralTab ? undefined : deleteItem
                        }
                        onReorderItem={
                          isStudentView || isReadOnlyGeneralTab ? undefined : reorderItem
                        }
                        onSelectItem={(item, level) => setSelectedItemInfo({ item, level })}
                        onManageQuestions={
                          isStudentView || isReadOnlyGeneralTab
                            ? undefined
                            : (item, level) => setQuestionsTarget({ item, level })
                        }
                        onTakeQuiz={
                          isReadOnlyGeneralTab
                            ? undefined
                            : (item, level) => setQuizTarget({ item, level })
                        }
                        dir={isRtl ? 'rtl' : 'ltr'}
                      />

                      {activeCurriculum.file && (
                        <CurriculumFileCard
                          curriculum={activeCurriculum}
                          openingFile={openingFile}
                          onOpenFile={() => handleOpenCurriculumFile(activeCurriculum)}
                          dir={isRtl ? 'rtl' : 'ltr'}
                        />
                      )}
                    </>
                  )}
                </div>
              )}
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
          isOpen={Boolean(curriculumToDelete)}
          onClose={() => !saving && setCurriculumToDelete(null)}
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
