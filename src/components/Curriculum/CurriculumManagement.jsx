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
  GraduationCap,
} from 'lucide-react';

export default function CurriculumManagement({
  academyId,
  studentId: studentIdProp = null,
  parentStudentIds = [],
  students = [],
  isStudentView = false,
  isReadOnly = false,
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

  const isEffectiveReadOnly = Boolean(isStudentView || isReadOnly);
  const canManageCurriculum = !isEffectiveReadOnly;

  const normalizedParentStudentIds = useMemo(
    () => (Array.isArray(parentStudentIds) ? parentStudentIds.filter(Boolean) : []),
    [parentStudentIds]
  );

  const [selectedParentChildId, setSelectedParentChildId] = useState('');
  const [resolvedStudentId, setResolvedStudentId] = useState(studentIdProp || null);
  const [selectedPickerStudentId, setSelectedPickerStudentId] = useState('');
  const [selectableStudents, setSelectableStudents] = useState([]);
  const [progressByItemId, setProgressByItemId] = useState({});
  const [missingStudentWarning, setMissingStudentWarning] = useState('');
  const [levelMismatchQuiz, setLevelMismatchQuiz] = useState(null);
  const [isDetailView, setIsDetailView] = useState(false);

  useEffect(() => {
    if (!isReadOnly) {
      setSelectedParentChildId('');
      return;
    }
    setSelectedParentChildId((prev) =>
      prev && normalizedParentStudentIds.includes(prev)
        ? prev
        : normalizedParentStudentIds[0] || ''
    );
  }, [isReadOnly, normalizedParentStudentIds]);

  const parentChildOptions = useMemo(() => {
    if (!isReadOnly || normalizedParentStudentIds.length <= 1) return [];
    const studentsById = new Map(
      (Array.isArray(students) ? students : [])
        .filter((s) => s && s.id)
        .map((s) => [s.id, s])
    );

    return normalizedParentStudentIds.map((childId) => {
      const st = studentsById.get(childId);
      const label =
        (st?.name ? toSafeText(st.name, currentLang) : '') ||
        st?.student_code ||
        childId;
      return { value: childId, label };
    });
  }, [isReadOnly, normalizedParentStudentIds, students, currentLang]);

  useEffect(() => {
    if (studentIdProp) {
      setResolvedStudentId(studentIdProp);
      return;
    }

    if (isReadOnly) {
      setResolvedStudentId(selectedParentChildId || normalizedParentStudentIds[0] || null);
      return;
    }

    if (!isStudentView) {
      setResolvedStudentId(selectedPickerStudentId || null);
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
  }, [
    academyId,
    studentIdProp,
    selectedParentChildId,
    normalizedParentStudentIds,
    isReadOnly,
    isStudentView,
    selectedPickerStudentId,
  ]);

  useEffect(() => {
    if (isEffectiveReadOnly || !academyId) {
      setSelectableStudents([]);
      setSelectedPickerStudentId('');
      return;
    }

    let cancelled = false;

    async function loadSelectableStudents() {
      try {
        const { data: authData } = await supabase.auth.getUser();
        const user = authData?.user;
        if (!user || cancelled) {
          if (!cancelled) setSelectableStudents([]);
          return;
        }

        let userRole = '';
        const { data: profile } = await supabase
          .from('profiles')
          .select('role')
          .eq('id', user.id)
          .maybeSingle();

        if (profile?.role) {
          userRole = String(profile.role).toLowerCase().trim();
        }

        let teacherHalaqaIds = [];
        let isTeacherRecord = false;

        if (userRole === 'teacher') {
          const emailFilter = user.email ? `,email.eq.${user.email}` : '';
          const { data: teacherRec } = await supabase
            .from('teachers')
            .select('id')
            .or(`user_id.eq.${user.id}${emailFilter}`)
            .maybeSingle();

          if (teacherRec?.id) {
            isTeacherRecord = true;
            const { data: teacherHalaqas } = await supabase
              .from('halaqas')
              .select('id')
              .eq('teacher_id', teacherRec.id);

            teacherHalaqaIds = (teacherHalaqas || []).map((h) => h.id).filter(Boolean);
          }
        }

        if (userRole === 'teacher' && isTeacherRecord && teacherHalaqaIds.length === 0) {
          if (!cancelled) setSelectableStudents([]);
          return;
        }

        let query = supabase
          .from('students')
          .select(
            `
            id,
            name,
            halaqa_id,
            curriculum_level_id,
            curriculum_levels (
              id,
              title
            )
          `
          )
          .eq('academy_id', academyId)
          .eq('is_archived', false);

        if (userRole === 'teacher' && isTeacherRecord) {
          query = query.in('halaqa_id', teacherHalaqaIds);
        }

        const { data, error } = await query;
        if (error) throw error;

        const noLevelLabel = t('curriculum.quizPicker.noLevel', 'بدون مستوى');
        const mapped = (data || []).map((s) => {
          const levelObj = Array.isArray(s.curriculum_levels)
            ? s.curriculum_levels[0]
            : s.curriculum_levels;
          const levelTitle = levelObj?.title
            ? toSafeText(levelObj.title, currentLang)
            : '';
          const studentName = toSafeText(s.name, currentLang) || s.id;
          const levelId = s.curriculum_level_id || levelObj?.id || null;

          return {
            id: s.id,
            name: studentName,
            levelId,
            levelLabel: levelTitle || noLevelLabel,
          };
        });

        if (!cancelled) {
          setSelectableStudents(mapped);
          setSelectedPickerStudentId((prev) =>
            prev && mapped.some((m) => m.id === prev) ? prev : ''
          );
        }
      } catch {
        if (!cancelled) setSelectableStudents([]);
      }
    }

    loadSelectableStudents();
    return () => {
      cancelled = true;
    };
  }, [isEffectiveReadOnly, academyId, currentLang, t]);

  const sortStudentsForItemLevel = useCallback((list, itemLevelId) => {
    const safeList = Array.isArray(list) ? list : [];
    if (!itemLevelId) return safeList;
    return [...safeList].sort((a, b) => {
      const aMatch = a.levelId === itemLevelId ? 0 : 1;
      const bMatch = b.levelId === itemLevelId ? 0 : 1;
      if (aMatch !== bMatch) return aMatch - bMatch;
      return String(a.name || '').localeCompare(String(b.name || ''), 'ar');
    });
  }, []);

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

  const [activeTab, setActiveTab] = useState('curricula');
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [previewDoc, setPreviewDoc] = useState(null);
  const [questionsTarget, setQuestionsTarget] = useState(null);
  const [quizTarget, setQuizTarget] = useState(null);
  const [curriculumToDelete, setCurriculumToDelete] = useState(null);
  const [selectedItemInfo, setSelectedItemInfo] = useState(null);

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

  useEffect(() => {
    if (!feedback?.text) return;
    const timer = setTimeout(() => {
      clearFeedback();
    }, 5000);
    return () => clearTimeout(timer);
  }, [feedback?.text, feedback?.type, clearFeedback]);

  useEffect(() => {
    clearFeedback();
    setIsDetailView(false);
  }, [activeTab, categoryFilter, clearFeedback]);

  const activeQuizItemLevelId = quizTarget?.item?.level_id || quizTarget?.level?.id || null;

  const studentPickerOptions = useMemo(() => {
    const sorted = sortStudentsForItemLevel(selectableStudents, activeQuizItemLevelId);
    return sorted.map((s) => ({
      value: s.id,
      label: `${s.name} - ${s.levelLabel}`,
    }));
  }, [selectableStudents, activeQuizItemLevelId, sortStudentsForItemLevel]);

  const handleTakeQuizRequest = useCallback(
    (item, level) => {
      if (isReadOnly) return;

      if (isStudentView) {
        setQuizTarget({ item, level });
        return;
      }

      if (!selectedPickerStudentId) {
        setMissingStudentWarning(
          t(
            'curriculum.quizPicker.selectStudentFirst',
            'اختر الطالب الأول قبل ما تبدأ الاختبار.'
          )
        );
        return;
      }

      setMissingStudentWarning('');
      const pickedStudent = selectableStudents.find(
        (s) => s.id === selectedPickerStudentId
      );
      const itemLevelId = item?.level_id || level?.id || null;

      if (
        pickedStudent &&
        itemLevelId &&
        pickedStudent.levelId !== itemLevelId
      ) {
        setLevelMismatchQuiz({ item, level });
        return;
      }

      setQuizTarget({ item, level });
    },
    [isReadOnly, isStudentView, selectedPickerStudentId, selectableStudents, t]
  );

  const tabCounts = useMemo(() => {
    const safeList = Array.isArray(curricula) ? curricula.filter(Boolean) : [];
    return {
      curricula: safeList.filter((c) => c.curriculum_scope !== 'academy_general').length,
      general: safeList.filter((c) => c.curriculum_scope === 'academy_general').length,
    };
  }, [curricula]);

  const tabScopedCurricula = useMemo(() => {
    const safeList = Array.isArray(curricula) ? curricula.filter(Boolean) : [];
    return activeTab === 'general'
      ? safeList.filter((c) => c.curriculum_scope === 'academy_general')
      : safeList.filter((c) => c.curriculum_scope !== 'academy_general');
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
        const matchesCategory =
          categoryFilter === 'all' || (c.category || 'quran') === categoryFilter;

        return matchesSearch && matchesCategory;
      }),
    [tabScopedCurricula, searchQuery, categoryFilter]
  );

  const categoryOptions = useMemo(
    () => [
      { label: t('curriculum.categories.all', 'جميع التصنيفات'), value: 'all' },
      ...mapOptionsWithTranslation(CURRICULUM_CATEGORY_OPTIONS, t),
    ],
    [t]
  );

  const hasActiveFilters =
    Boolean((searchQuery || '').trim()) || categoryFilter !== 'all';

  const resetFilters = useCallback(() => {
    setSearchQuery('');
    setCategoryFilter('all');
    setIsDetailView(false);
  }, []);

  const handleOpenCurriculumFile = useCallback(
    async (curriculum) => {
      const payload = await openCurriculumFile(curriculum);
      if (payload?.file_url) {
        setPreviewDoc({
          ...payload,
          file_size: curriculum?.file?.file_size ?? payload.file_size,
        });
      }
    },
    [openCurriculumFile]
  );

  const handleSelectCurriculumCard = useCallback(
    async (curriculum) => {
      if (!curriculum?.id) return;
      const wasAlreadySelected = curriculum.id === selectedCurriculumId;
      await selectCurriculum(curriculum.id);
      if (wasAlreadySelected && curriculum.source_type === 'file' && curriculum.file) {
        await handleOpenCurriculumFile(curriculum);
        return;
      }
      setIsDetailView(true);
    },
    [selectedCurriculumId, selectCurriculum, handleOpenCurriculumFile]
  );

  const openCreateCurriculumModal = useCallback(() => {
    if (!canManageCurriculum) return;
    setCurriculumModal({
      open: true,
      mode: 'create',
      title: '',
      category: categoryFilter !== 'all' ? categoryFilter : 'quran',
      sourceType: 'structured',
      curriculumScope: activeTab === 'general' ? 'academy_general' : 'academy_private',
      existingFileName: '',
      file: null,
    });
  }, [canManageCurriculum, categoryFilter, activeTab]);

  const openRenameCurriculumModal = useCallback(
    (curriculum) => {
      if (!canManageCurriculum || !curriculum) return;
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
    [canManageCurriculum, currentLang, selectCurriculum]
  );

  const handleSaveCurriculum = useCallback(
    async (e) => {
      e.preventDefault();
      if (!canManageCurriculum) return;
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
    [canManageCurriculum, saveCurriculum, curriculumModal]
  );

  const handleToggleActiveCurriculum = useCallback(
    async (curriculum) => {
      if (!canManageCurriculum || !curriculum || saving) return;
      await toggleActiveCurriculum(curriculum);
    },
    [canManageCurriculum, saving, toggleActiveCurriculum]
  );

  const handleConfirmDeleteCurriculum = useCallback(async () => {
    const target = curriculumToDelete || activeCurriculum;
    if (!canManageCurriculum || !target || saving) return;
    const ok = await deleteCurriculum(target);
    if (ok) {
      setCurriculumToDelete(null);
      setIsDetailView(false);
    }
  }, [canManageCurriculum, curriculumToDelete, activeCurriculum, saving, deleteCurriculum]);

  const openAddLevelModal = useCallback(() => {
    if (!canManageCurriculum) return;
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
  }, [canManageCurriculum, selectedCurriculumId, showError, t]);

  const openRenameLevelModal = useCallback(
    (level) => {
      if (!canManageCurriculum) return;
      setLevelModal({
        open: true,
        mode: 'rename',
        levelId: level.id,
        title: toSafeText(level.title, currentLang) || level.level_name,
        passingScore: level.passing_score ?? 70,
      });
    },
    [canManageCurriculum, currentLang]
  );

  const handleSaveLevel = useCallback(
    async (e) => {
      e.preventDefault();
      if (!canManageCurriculum) return;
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
    [canManageCurriculum, saveLevel, levelModal]
  );

  const openAddItemModal = useCallback(
    (level) => {
      if (!canManageCurriculum) return;
      setItemModal({
        open: true,
        form: {
          ...EMPTY_ITEM_FORM,
          level_id: level.id,
          content_type: activeCurriculum?.category === 'quran' ? 'quran' : 'text',
        },
      });
    },
    [canManageCurriculum, activeCurriculum?.category]
  );

  const openEditItemModal = useCallback(
    (item, level) => {
      if (!canManageCurriculum) return;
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
    [canManageCurriculum, currentLang]
  );

  const handleSaveItem = useCallback(
    async (e) => {
      e.preventDefault();
      if (!canManageCurriculum) return;
      const ok = await saveItem(itemModal.form);
      if (ok) {
        setItemModal({ open: false, form: { ...EMPTY_ITEM_FORM } });
      }
    },
    [canManageCurriculum, saveItem, itemModal.form]
  );

  const getEmptyStateMessage = () => {
    if ((searchQuery || '').trim() !== '') {
      return t('curriculum.noSearchResults', 'لم يتم العثور على عناصر تطابق البحث.');
    }
    if (categoryFilter !== 'all') {
      return t('curriculum.noCategoryResults', 'لا توجد عناصر تطابق التصنيف المحدد.');
    }
    if (activeTab === 'general') {
      return t('curriculum.noGeneralCurricula', 'لا توجد مصادر عامة للمطالعة حالياً.');
    }
    return t('curriculum.picker.empty', 'لا توجد مناهج مضافة بعد.');
  };

  const ArrowIcon = isRtl ? ChevronLeft : ChevronRight;
  const selectedMatchesFilter =
    Boolean(activeCurriculum) &&
    filteredCurricula.some((c) => c.id === activeCurriculum.id);
  const isReadOnlyGeneralTab = activeTab === 'general';
  const showStudentPicker = !isEffectiveReadOnly && selectableStudents.length > 0;
  const structureReadOnly = isEffectiveReadOnly || isReadOnlyGeneralTab;
  const showDetailsScreen =
    isDetailView &&
    selectedMatchesFilter &&
    activeCurriculum &&
    (activeCurriculum.source_type !== 'file' || levels.length > 0);

  const statCards = [
    {
      key: 'all',
      label: t('curriculum.stats.totalCurricula', 'إجمالي المناهج'),
      value: stats.total,
      barClass: 'bg-semantic-actionPrimary',
      valueClass: 'text-semantic-textPrimary',
    },
    {
      key: 'files',
      label: t('curriculum.stats.fileBooks', 'ملفات وكتب'),
      value: stats.files,
      barClass: 'bg-semantic-success',
      valueClass: 'text-semantic-success',
    },
    {
      key: 'active',
      label: t('curriculum.stats.active', 'المناهج النشطة'),
      value: stats.active,
      barClass: 'bg-semantic-actionPrimary',
      valueClass: 'text-semantic-textPrimary',
    },
    {
      key: 'inactive',
      label: t('curriculum.stats.inactive', 'المتوقفة'),
      value: stats.inactive,
      barClass: 'bg-semantic-warning',
      valueClass: 'text-semantic-warning',
    },
  ];

  return (
    <>
      <PageLayout
        title={t('curriculum.pageTitle', 'المناهج والمستويات')}
        subtitle={
          isReadOnly
            ? t(
                'curriculum.parentSubtitle',
                'استعراض مناهج الأبناء والمصادر العامة وتقدمهم للقراءة فقط'
              )
            : isStudentView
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
          canManageCurriculum ? t('curriculum.picker.create', 'منهج جديد') : undefined
        }
        onActionButtonClick={canManageCurriculum ? openCreateCurriculumModal : undefined}
        statsGrid={
          activeTab === 'curricula' ? (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-3 w-full">
              {statCards.map((card) => (
                <div
                  key={card.key}
                  className="bg-semantic-surfaceCard border border-semantic-borderCard rounded-xl p-2.5 sm:p-3 text-center relative overflow-hidden shadow-sm min-w-0"
                >
                  <div
                    className={`absolute top-0 start-0 end-0 h-1 ${card.barClass}`}
                  />
                  <p className="text-[10px] sm:text-xs text-semantic-textSecondary font-medium truncate">
                    {card.label}
                  </p>
                  <p className={`text-base sm:text-xl font-bold mt-1 ${card.valueClass}`}>
                    {card.value}
                  </p>
                </div>
              ))}
            </div>
          ) : null
        }
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        searchPlaceholder={t('curriculum.searchPlaceholder', 'ابحث باسم المنهج أو الملف...')}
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
          {isReadOnly && parentChildOptions.length > 1 && (
            <div className="p-3 rounded-2xl bg-semantic-surfaceCard border border-semantic-borderCard flex flex-col sm:flex-row sm:items-center gap-2">
              <span className="text-xs font-bold text-semantic-textSecondary shrink-0">
                {t('curriculum.parent.child', 'الطفل')}
              </span>
              <div className="flex-1 min-w-0 sm:max-w-xs">
                <Select
                  value={selectedParentChildId}
                  onChange={(val) => setSelectedParentChildId(val || '')}
                  options={parentChildOptions}
                  searchable={false}
                  dir={isRtl ? 'rtl' : 'ltr'}
                  t={t}
                />
              </div>
            </div>
          )}

          {showStudentPicker && (
            <div className="p-3 rounded-2xl bg-semantic-surfaceCard border border-semantic-borderCard space-y-1.5">
              <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                <div className="flex items-center gap-1.5 text-xs font-bold text-semantic-textSecondary shrink-0">
                  <GraduationCap className="w-4 h-4 text-semantic-actionPrimary" />
                  <span>{t('curriculum.quizPicker.label', 'الطالب للاختبار')}</span>
                </div>
                <div className="flex-1 min-w-0">
                  <Select
                    value={selectedPickerStudentId}
                    onChange={(val) => {
                      setSelectedPickerStudentId(val || '');
                      setMissingStudentWarning('');
                    }}
                    options={studentPickerOptions}
                    placeholder={t('curriculum.quizPicker.placeholder', 'اختر طالباً...')}
                    searchable
                    dir={isRtl ? 'rtl' : 'ltr'}
                    t={t}
                  />
                </div>
              </div>
              {missingStudentWarning && (
                <p className="text-xs font-semibold text-semantic-danger m-0">
                  {missingStudentWarning}
                </p>
              )}
            </div>
          )}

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

          {!showDetailsScreen && (
            <div className="flex flex-wrap items-center justify-between gap-2 px-1">
              <span className="text-xs font-bold text-semantic-textSecondary">
                {t('curriculum.categoryFilterLabel', 'التصنيف')}
              </span>
              <div className="relative z-30 w-full sm:w-56 min-w-0">
                <Select
                  value={categoryFilter}
                  onChange={(val) => setCategoryFilter(val || 'all')}
                  options={categoryOptions}
                  placeholder={t('curriculum.categories.all', 'جميع التصنيفات')}
                  searchable={false}
                />
              </div>
            </div>
          )}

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
                {!hasActiveFilters && canManageCurriculum && !isReadOnlyGeneralTab && (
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
          ) : showDetailsScreen ? (
            <div className="space-y-4 min-w-0">
              <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-2xl bg-semantic-surfaceCard border border-semantic-borderCard">
                <div className="flex items-center gap-2 min-w-0">
                  <button
                    type="button"
                    onClick={() => setIsDetailView(false)}
                    className={`${UI.btnSecondary} px-3 py-1.5 text-xs inline-flex items-center gap-1.5 shrink-0`}
                  >
                    <ArrowIcon className="w-4 h-4 shrink-0" />
                    <span>{t('curriculum.backToList', 'العودة إلى المناهج')}</span>
                  </button>
                  <h3 className="font-extrabold text-sm sm:text-base text-semantic-textPrimary truncate m-0">
                    {activeCurriculum.displayTitle}
                  </h3>
                </div>

                {activeCurriculum.source_type === 'file' && activeCurriculum.file && (
                  <button
                    type="button"
                    onClick={() => handleOpenCurriculumFile(activeCurriculum)}
                    disabled={openingFile}
                    className={`${UI.btnPrimary} w-auto px-3.5 py-1.5 text-xs whitespace-nowrap`}
                  >
                    {openingFile
                      ? t('curriculum.file.opening', 'جاري التحضير...')
                      : t('curriculum.file.browse', 'تصفح المنهج')}
                  </button>
                )}
              </div>

              <CurriculumStructure
                levels={levels}
                progressByItemId={isReadOnlyGeneralTab ? {} : progressByItemId}
                isStudentView={structureReadOnly}
                onAddLevel={structureReadOnly ? undefined : openAddLevelModal}
                onRenameLevel={structureReadOnly ? undefined : openRenameLevelModal}
                onDeleteLevel={structureReadOnly ? undefined : deleteLevel}
                onReorderLevel={structureReadOnly ? undefined : reorderLevel}
                onAddItem={structureReadOnly ? undefined : openAddItemModal}
                onEditItem={structureReadOnly ? undefined : openEditItemModal}
                onDeleteItem={structureReadOnly ? undefined : deleteItem}
                onReorderItem={structureReadOnly ? undefined : reorderItem}
                onSelectItem={(item, level) => setSelectedItemInfo({ item, level })}
                onManageQuestions={
                  structureReadOnly
                    ? undefined
                    : (item, level) => setQuestionsTarget({ item, level })
                }
                onTakeQuiz={
                  isReadOnlyGeneralTab || isReadOnly
                    ? undefined
                    : handleTakeQuizRequest
                }
                dir={isRtl ? 'rtl' : 'ltr'}
              />
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 w-full min-w-0 items-stretch relative z-0">
              {filteredCurricula.map((curriculum) => {
                const isSelected = curriculum.id === selectedCurriculumId;
                const isInactive = curriculum.is_active === false;
                const isFile = curriculum.source_type === 'file';
                const categoryLabel = t(
                  `curriculum.categories.${curriculum.category || 'quran'}`,
                  curriculum.category || 'quran'
                );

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
                            <span className="px-2 py-0.5 rounded-lg bg-semantic-surfaceInput text-semantic-textSecondary font-semibold">
                              {categoryLabel}
                            </span>
                            <span className="px-2 py-0.5 rounded-lg bg-semantic-surfaceInput text-semantic-textSecondary font-semibold">
                              {curriculum.levelsCount ?? 0}{' '}
                              {t('curriculum.card.levels', 'مستويات')}
                            </span>
                            <span className="px-2 py-0.5 rounded-lg bg-semantic-surfaceInput text-semantic-textSecondary font-semibold">
                              {curriculum.itemsCount ?? 0}{' '}
                              {t('curriculum.card.items', 'عناصر')}
                            </span>
                            {!isReadOnlyGeneralTab && (
                              <span className="px-2 py-0.5 rounded-lg bg-semantic-surfaceInput text-semantic-textSecondary font-semibold">
                                {curriculum.halaqasCount ?? 0}{' '}
                                {t('curriculum.card.halaqas', 'حلقات')}
                              </span>
                            )}
                            {!isReadOnlyGeneralTab && (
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

                    {isSelected && isFile && curriculum.file && (
                      <div
                        className="flex items-center justify-end border-t border-semantic-borderInput/40 pt-2.5"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          onClick={() => handleOpenCurriculumFile(curriculum)}
                          disabled={openingFile}
                          className={`${UI.btnPrimary} w-auto px-3.5 py-1.5 text-xs whitespace-nowrap`}
                        >
                          {openingFile
                            ? t('curriculum.file.opening', 'جاري التحضير...')
                            : t('curriculum.file.browse', 'تصفح المنهج')}
                        </button>
                      </div>
                    )}

                    {canManageCurriculum && !isReadOnlyGeneralTab && (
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
          )}
        </div>
      </PageLayout>

      <ConfirmModal
        isOpen={Boolean(levelMismatchQuiz?.item?.id)}
        onClose={() => setLevelMismatchQuiz(null)}
        onConfirm={() => {
          const pending = levelMismatchQuiz;
          setLevelMismatchQuiz(null);
          if (pending) {
            setQuizTarget(pending);
          }
        }}
        variant="warning"
        title={t('curriculum.quizPicker.levelMismatchTitle', 'تنبيه مستوى الاختبار')}
        message={t(
          'curriculum.quizPicker.levelMismatchMessage',
          'الطالب في مستوى مختلف عن مستوى العنصر. تبدأ الاختبار برضه؟'
        )}
        confirmText={t('curriculum.quizPicker.startQuiz', 'بدء')}
        cancelText={t('curriculum.quizPicker.back', 'رجوع')}
        t={t}
        lang={currentLang}
        isArabic={isRtl}
      />

      <DocumentPreviewModal
        previewDoc={previewDoc}
        onClose={() => setPreviewDoc(null)}
        t={t}
        dir={isRtl ? 'rtl' : 'ltr'}
      />

      {canManageCurriculum && (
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

      {canManageCurriculum && (
        <CurriculumQuestionsModal
          isOpen={Boolean(questionsTarget?.item?.id)}
          onClose={() => setQuestionsTarget(null)}
          item={questionsTarget?.item || null}
          academyId={academyId}
          isRtl={isRtl}
          onChanged={() => loadAllCurricula(selectedCurriculumId, { silent: true })}
        />
      )}

      {!isReadOnly && (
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
      )}

      {canManageCurriculum && (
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
