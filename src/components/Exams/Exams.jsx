// src/components/Exams/Exams.jsx
import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Award,
  GraduationCap,
  Minus,
  Plus,
  CheckCircle2,
  Loader2,
  Printer,
  AlertCircle,
  ExternalLink,
  Copy,
  Check
} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { sessionService } from '@/lib/sessionService';
import { useExams } from '@/hooks/useExams';
import { useCertificates } from '@/hooks/useCertificates';
import { toSafeText, formatExamDate } from '@/utils/textUtils';
import {
  getCurriculumCategoryOptions,
  getCurriculumItemTypeOptions
} from '@/constants/curriculumOptions';
import {
  PageLayout,
  Card,
  Btn,
  Input,
  Select,
  Table,
  THead,
  TBody,
  TR,
  TH,
  TD,
  Badge,
  EmptyState,
  Skeleton
} from '@/components/UI';
import CertificateModal from '@/components/Certificates/CertificateModal';

const RTL_LANGS = ['ar', 'ur'];

export default function Exams({ students = [], academyId }) {
  const { t, i18n } = useTranslation();
  const currentLang = i18n?.language || 'ar';
  const baseLang = String(currentLang).split('-')[0].toLowerCase();
  const isRtl = i18n?.dir ? i18n.dir() === 'rtl' : RTL_LANGS.includes(baseLang);

  const formatStudentName = useCallback(
    (nameData) => toSafeText(nameData, currentLang || 'ar'),
    [currentLang]
  );

  const {
    exams: examLogs,
    loading: loadingLogs,
    fetchExamLogsWithRelations
  } = useExams(academyId);

  const {
    certificates: hookCertificates,
    loading: loadingCertificates,
    fetchCertificates,
    issueCertificate,
    updateCertificateMetadata
  } = useCertificates(academyId);

  const [mistakeWeight, setMistakeWeight] = useState(5);
  const [promptWeight, setPromptWeight] = useState(2);
  const [learningType, setLearningType] = useState('islamic_studies');
  const [academyDisplayName, setAcademyDisplayName] = useState('');
  const [defaultCurriculumId, setDefaultCurriculumId] = useState(null);
  const [curriculumTitlesMap, setCurriculumTitlesMap] = useState({});
  const [halaqaCurriculumMap, setHalaqaCurriculumMap] = useState({});
  const [halaqaTeacherMap, setHalaqaTeacherMap] = useState({});
  const [curriculumItems, setCurriculumItems] = useState([]);

  const [selectedStudent, setSelectedStudent] = useState('');
  const [selectedCurriculumItemId, setSelectedCurriculumItemId] = useState('');
  const [examScope, setExamScope] = useState('unit');
  const [examContent, setExamContent] = useState('');
  const [fullErrors, setFullErrors] = useState(0);
  const [warnings, setWarnings] = useState(0);
  const [performanceRating, setPerformanceRating] = useState('excellent');
  const [notes, setNotes] = useState('');

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [issuingCertId, setIssuingCertId] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [feedbackMsg, setFeedbackMsg] = useState({ type: '', text: '' });

  const [isCertModalOpen, setIsCertModalOpen] = useState(false);
  const [selectedCertData, setSelectedCertData] = useState(null);
  const [copiedCode, setCopiedCode] = useState('');
  const [activeSection, setActiveSection] = useState('exams');

  const isRecitationTrack = learningType === 'quran' || learningType === 'hifz';

  const calculatedScore = useMemo(
    () => Math.max(0, 100 - fullErrors * mistakeWeight - warnings * promptWeight),
    [fullErrors, mistakeWeight, warnings, promptWeight]
  );

  const selectedStudentObj = useMemo(
    () => students.find((s) => String(s.id) === String(selectedStudent)) || null,
    [students, selectedStudent]
  );

  const studentNameMap = useMemo(() => {
    const map = new Map();
    students.forEach((s) => {
      map.set(String(s.id), formatStudentName(s.name));
    });
    return map;
  }, [students, formatStudentName]);

  const studentOptions = useMemo(
    () =>
      students.map((std) => ({
        value: String(std.id),
        label: formatStudentName(std.name)
      })),
    [students, formatStudentName]
  );

  const availableCurriculumItems = useMemo(() => {
    if (!curriculumItems.length) return [];
    const studentHalaqaId = selectedStudentObj?.halaqa_id || null;
    const preferredCurriculumId =
      (studentHalaqaId && halaqaCurriculumMap[studentHalaqaId]) || defaultCurriculumId;

    if (!preferredCurriculumId) return curriculumItems;

    const matching = curriculumItems.filter(
      (item) => item.curriculum_id === preferredCurriculumId
    );
    return matching.length > 0 ? matching : curriculumItems;
  }, [curriculumItems, selectedStudentObj, halaqaCurriculumMap, defaultCurriculumId]);

  const curriculumItemOptions = useMemo(
    () =>
      availableCurriculumItems.map((item) => ({
        value: String(item.id),
        label: [item.curriculumTitle, item.levelTitle, item.title].filter(Boolean).join(' • ')
      })),
    [availableCurriculumItems]
  );

  useEffect(() => {
    if (!selectedCurriculumItemId) return;
    const stillExists = availableCurriculumItems.some(
      (item) => String(item.id) === String(selectedCurriculumItemId)
    );
    if (!stillExists) {
      setSelectedCurriculumItemId('');
    }
  }, [availableCurriculumItems, selectedCurriculumItemId]);

  useEffect(() => {
    async function fetchAcademyContext() {
      if (!academyId) return;
      try {
        const { data: academyRow, error: academyErr } = await supabase
          .from('academies')
          .select('id, name, learning_type, mistake_weight')
          .eq('id', academyId)
          .maybeSingle();

        if (!academyErr && academyRow) {
          if (academyRow.learning_type) setLearningType(academyRow.learning_type);
          const resolvedName = toSafeText(academyRow.name, currentLang || 'ar');
          if (resolvedName) setAcademyDisplayName(resolvedName);
          if (academyRow.mistake_weight !== null && academyRow.mistake_weight !== undefined) {
            setMistakeWeight(Number(academyRow.mistake_weight));
          }
        }

        const { data: promptSetting } = await supabase
          .from('settings')
          .select('value')
          .eq('academy_id', academyId)
          .eq('key', 'prompt_weight')
          .maybeSingle();

        if (promptSetting?.value !== undefined && promptSetting?.value !== null) {
          const parsedPrompt = Number(promptSetting.value);
          if (!Number.isNaN(parsedPrompt) && parsedPrompt >= 0) {
            setPromptWeight(parsedPrompt);
          }
        }

        const { data: halaqasRows } = await supabase
          .from('halaqas')
          .select('id, curriculum_id, teacher_id')
          .eq('academy_id', academyId);

        const currMap = {};
        const curriculumIds = new Set();
        if (Array.isArray(halaqasRows)) {
          const teacherMap = {};
          halaqasRows.forEach((h) => {
            if (h.id && h.curriculum_id) {
              currMap[h.id] = h.curriculum_id;
              curriculumIds.add(h.curriculum_id);
            }
            if (h.id && h.teacher_id) teacherMap[h.id] = h.teacher_id;
          });
          setHalaqaCurriculumMap(currMap);
          setHalaqaTeacherMap(teacherMap);
        }

        const { data: curriculaRows } = await supabase
          .from('curricula')
          .select('id, title, created_at')
          .eq('academy_id', academyId)
          .order('created_at', { ascending: true });

        const curriculumTitleMap = {};
        if (Array.isArray(curriculaRows) && curriculaRows.length > 0) {
          setDefaultCurriculumId(curriculaRows[0].id);
          curriculaRows.forEach((c) => {
            curriculumIds.add(c.id);
            curriculumTitleMap[c.id] = toSafeText(c.title, currentLang || 'ar') || '';
          });
        }
        setCurriculumTitlesMap(curriculumTitleMap);

        const targetCurriculumIds = Array.from(curriculumIds);
        if (targetCurriculumIds.length > 0) {
          const { data: levelsRows } = await supabase
            .from('curriculum_levels')
            .select('id, curriculum_id, title, order_index')
            .in('curriculum_id', targetCurriculumIds)
            .order('order_index', { ascending: true });

          const levelsList = Array.isArray(levelsRows) ? levelsRows : [];
          const levelMap = {};
          levelsList.forEach((lvl) => {
            levelMap[lvl.id] = lvl;
          });

          const levelIds = levelsList.map((lvl) => lvl.id);
          if (levelIds.length > 0) {
            const { data: itemsRows } = await supabase
              .from('curriculum_items')
              .select('id, level_id, title, order_index')
              .in('level_id', levelIds)
              .order('order_index', { ascending: true });

            const formattedItems = (itemsRows || []).map((item) => {
              const lvl = levelMap[item.level_id] || {};
              const currId = lvl.curriculum_id || null;
              return {
                id: item.id,
                level_id: item.level_id,
                curriculum_id: currId,
                title: toSafeText(item.title, currentLang || 'ar') || item.id,
                levelTitle: toSafeText(lvl.title, currentLang || 'ar') || '',
                curriculumTitle: currId ? curriculumTitleMap[currId] || '' : ''
              };
            });
            setCurriculumItems(formattedItems);
          } else {
            setCurriculumItems([]);
          }
        } else {
          setCurriculumItems([]);
        }
      } catch (err) {
        console.error('Error fetching academy context:', err);
      }
    }

    fetchAcademyContext();
  }, [academyId, currentLang]);

  const fetchIssuedCertificates = useCallback(async () => {
    await fetchCertificates();
  }, [fetchCertificates]);

  useEffect(() => {
    fetchExamLogsWithRelations();
    fetchCertificates();
  }, [fetchExamLogsWithRelations, fetchCertificates]);

  const handleSaveExam = async () => {
    if (!selectedStudent || !examContent.trim()) {
      setFeedbackMsg({
        type: 'error',
        text: t('exams.validationError', 'يرجى اختيار الطالب وتحديد موضوع الاختبار.')
      });
      return;
    }

    setIsSubmitting(true);
    setFeedbackMsg({ type: '', text: '' });

    try {
      const resolvedHalaqaId = selectedStudentObj?.halaqa_id || null;
      const resolvedTeacherId = resolvedHalaqaId
        ? halaqaTeacherMap[resolvedHalaqaId] || null
        : null;

      const combinedNotes = notes.trim()
        ? `${examContent.trim()} - ${notes.trim()}`
        : examContent.trim();

      const result = await sessionService.saveStudentExam({
        studentId: selectedStudent,
        academyId,
        teacherId: resolvedTeacherId,
        halaqaId: resolvedHalaqaId,
        curriculumItemId: selectedCurriculumItemId || null,
        examType: 'monthly',
        examScope,
        mistakes: fullErrors,
        prompts: warnings,
        tajweedGrade: performanceRating,
        finalScore: calculatedScore,
        notes: combinedNotes
      });

      if (!result?.success) {
        throw new Error(result?.error || t('exams.saveFailed', 'تعذر حفظ نتيجة الاختبار.'));
      }

      setFeedbackMsg({
        type: 'success',
        text: t('exams.saveSuccess', 'تم حفظ نتيجة الاختبار بنجاح.')
      });

      setSelectedStudent('');
      setSelectedCurriculumItemId('');
      setExamContent('');
      setFullErrors(0);
      setWarnings(0);
      setNotes('');

      await fetchExamLogsWithRelations();
    } catch (err) {
      setFeedbackMsg({
        type: 'error',
        text: err.message || t('exams.saveFailed', 'تعذر حفظ نتيجة الاختبار.')
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const resolveCurriculumIdForExam = async (log) => {
    const embeddedCurriculumId = log.curriculum_items?.curriculum_levels?.curriculum_id;
    if (embeddedCurriculumId) return embeddedCurriculumId;

    if (log.curriculum_item_id) {
      const { data: itemRow } = await supabase
        .from('curriculum_items')
        .select('level_id, curriculum_levels(curriculum_id)')
        .eq('id', log.curriculum_item_id)
        .maybeSingle();

      if (itemRow?.curriculum_levels?.curriculum_id) {
        return itemRow.curriculum_levels.curriculum_id;
      }
    }

    const halaqaId = log.halaqa_id || log.students?.halaqa_id;
    if (halaqaId && halaqaCurriculumMap[halaqaId]) {
      return halaqaCurriculumMap[halaqaId];
    }

    if (halaqaId) {
      const { data: halaqaRow } = await supabase
        .from('halaqas')
        .select('curriculum_id')
        .eq('id', halaqaId)
        .maybeSingle();

      if (halaqaRow?.curriculum_id) return halaqaRow.curriculum_id;
    }

    return defaultCurriculumId;
  };

  const handlePrintCertificate = async (log) => {
    if (Number(log.final_score) < 75) return;

    setIssuingCertId(log.id);
    setFeedbackMsg({ type: '', text: '' });

    try {
      const studentName =
        formatStudentName(log.students?.name) ||
        studentNameMap.get(String(log.student_id)) ||
        t('cert.defaultStudent', 'اسم الطالب');
      const studentId = log.student_id;

      if (!studentId) {
        setFeedbackMsg({
          type: 'error',
          text: t('exams.errors.missingStudent', 'بيانات الطالب غير مكتملة لإصدار الشهادة.')
        });
        return;
      }

      const resolvedCurriculumId = await resolveCurriculumIdForExam(log);
      if (!resolvedCurriculumId) {
        setFeedbackMsg({
          type: 'error',
          text: t('exams.errors.missingCurriculum', 'لا يوجد منهج مرتبط لإصدار الشهادة.')
        });
        return;
      }

      const metadataPayload = {
        score: Number(log.final_score),
        tajweedGrade: log.tajweed_grade || 'good',
        exam_id: log.id,
        exam_scope: log.exam_scope || log.exam_type || null
      };

      const { data: existingCert, error: existingErr } = await supabase
        .from('certificates')
        .select('id, verification_code')
        .eq('student_id', studentId)
        .eq('curriculum_id', resolvedCurriculumId)
        .maybeSingle();

      if (existingErr) throw existingErr;

      let certCode = existingCert?.verification_code || '';

      if (existingCert?.id) {
        const updatedRes = await updateCertificateMetadata(
          existingCert.id,
          certCode,
          metadataPayload
        );
        if (!updatedRes?.success) {
          throw new Error(
            updatedRes?.error?.message ||
              t('exams.errors.certificateSaveFailed', 'تعذر حفظ الشهادة.')
          );
        }
      } else {
        const issuedRes = await issueCertificate({
          student_id: studentId,
          curriculum_id: resolvedCurriculumId,
          certificate_type: isRecitationTrack ? 'ijazah' : 'achievement',
          metadata: metadataPayload
        });

        if (!issuedRes?.success || !issuedRes?.data?.verification_code) {
          throw new Error(
            issuedRes?.error?.message ||
              t('exams.errors.certificateSaveFailed', 'تعذر حفظ الشهادة.')
          );
        }

        certCode = issuedRes.data.verification_code;
      }

      const itemTitle = toSafeText(log.curriculum_items?.title, currentLang || 'ar');

      setSelectedCertData({
        studentName,
        examTarget:
          log.notes ||
          itemTitle ||
          curriculumTitlesMap[resolvedCurriculumId] ||
          t('cert.defaultTarget', 'المنهج أو البرنامج'),
        score: log.final_score,
        date: log.date || null,
        verificationCode: certCode,
        academyName:
          academyDisplayName || t('cert.defaultInstitution', 'اسم المركز أو الأكاديمية'),
        tajweedGrade: log.tajweed_grade || 'good'
      });

      setIsCertModalOpen(true);
      await fetchCertificates();
    } catch (err) {
      setFeedbackMsg({
        type: 'error',
        text: err.message || t('exams.errors.certificateSaveFailed', 'تعذر حفظ الشهادة.')
      });
    } finally {
      setIssuingCertId(null);
    }
  };

  const handleOpenIssuedCertificate = (cert) => {
    const meta = cert?.metadata && typeof cert.metadata === 'object' ? cert.metadata : {};
    const resolvedStudentName =
      studentNameMap.get(String(cert?.student_id)) ||
      t('cert.defaultStudent', 'اسم الطالب');
    const resolvedCurriculumTitle =
      curriculumTitlesMap[cert?.curriculum_id] ||
      t('cert.defaultTarget', 'المنهج أو البرنامج');

    setSelectedCertData({
      studentName: resolvedStudentName,
      examTarget: resolvedCurriculumTitle,
      score: meta.score ?? meta.exam_score ?? null,
      date: cert?.issued_at || null,
      verificationCode: cert?.verification_code || '',
      academyName:
        academyDisplayName || t('cert.defaultInstitution', 'اسم المركز أو الأكاديمية'),
      tajweedGrade: meta.tajweedGrade || 'good'
    });
    setIsCertModalOpen(true);
  };

  const handleCopyCode = async (code) => {
    if (!code || typeof navigator === 'undefined' || !navigator.clipboard) return;
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(code);
      setTimeout(() => setCopiedCode(''), 1800);
    } catch {
      // Ignored
    }
  };

  const scopeOptions = useMemo(() => {
    const itemTypes = getCurriculumItemTypeOptions(t);
    const categories = getCurriculumCategoryOptions(t);
    const allowedItemValues = new Set(['lesson', 'memorization', 'review', 'exam']);
    const base = itemTypes.filter((opt) => allowedItemValues.has(opt.value));
    if (!isRecitationTrack) return base;
    const recitationExtra = categories.filter((opt) =>
      ['quran', 'tajweed'].includes(opt.value)
    );
    return [...base, ...recitationExtra];
  }, [t, isRecitationTrack]);

  const scopeLabelMap = useMemo(() => {
    const map = {};
    scopeOptions.forEach((opt) => {
      map[opt.value] = opt.label;
    });
    return map;
  }, [scopeOptions]);

  const normalizedQuery = searchQuery.toLowerCase().trim();

  const filteredLogs = useMemo(() => {
    if (!normalizedQuery) return examLogs;
    return examLogs.filter((log) => {
      const studentName = formatStudentName(log.students?.name).toLowerCase();
      const itemTitle = toSafeText(log.curriculum_items?.title, currentLang || 'ar').toLowerCase();
      const content = (log.notes || log.exam_scope || itemTitle || '').toLowerCase();
      return studentName.includes(normalizedQuery) || content.includes(normalizedQuery);
    });
  }, [examLogs, normalizedQuery, formatStudentName, currentLang]);

  const filteredCertificates = useMemo(() => {
    if (!normalizedQuery) return hookCertificates;
    return hookCertificates.filter((cert) => {
      const studentName = (studentNameMap.get(String(cert.student_id)) || '').toLowerCase();
      const currTitle = (curriculumTitlesMap[cert.curriculum_id] || '').toLowerCase();
      const code = String(cert.verification_code || '').toLowerCase();
      return (
        studentName.includes(normalizedQuery) ||
        currTitle.includes(normalizedQuery) ||
        code.includes(normalizedQuery)
      );
    });
  }, [hookCertificates, normalizedQuery, studentNameMap, curriculumTitlesMap]);

  const isCertSection = activeSection === 'certificates';

  return (
    <div className="p-1 font-cairo">
      <PageLayout
        title={t('exams.title', 'الاختبارات والتقييم')}
        subtitle={t('exams.subtitle', 'رصد الدرجات وإصدار الشهادات المعتمدة')}
        icon={Award}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        searchPlaceholder={
          isCertSection
            ? t('exams.certSearchPlaceholder', 'بحث بالاسم أو المنهج أو الرمز')
            : t('exams.searchPlaceholder', 'بحث بالاسم أو الموضوع')
        }
        totalCount={isCertSection ? hookCertificates.length : examLogs.length}
        filteredCount={isCertSection ? filteredCertificates.length : filteredLogs.length}
        hasActiveFilters={Boolean(normalizedQuery)}
        onResetFilters={() => setSearchQuery('')}
        onRefresh={isCertSection ? fetchIssuedCertificates : fetchExamLogsWithRelations}
        countUnitText={
          isCertSection ? t('exams.certUnit', 'شهادة') : t('exams.unit', 'اختبار')
        }
        isRtl={isRtl}
        t={t}
      >
        <div className="space-y-6">
          <div className="flex flex-wrap gap-2">
            <Btn
              variant={activeSection === 'exams' ? 'primary' : 'secondary'}
              size="sm"
              onClick={() => setActiveSection('exams')}
            >
              {t('exams.tabs.exams', 'الاختبارات')}
            </Btn>
            <Btn
              variant={activeSection === 'certificates' ? 'primary' : 'secondary'}
              size="sm"
              onClick={() => {
                setActiveSection('certificates');
                fetchIssuedCertificates();
              }}
            >
              <span>{t('exams.tabs.certificates', 'الشهادات الصادرة')}</span>
              <Badge variant="neutral" className="font-mono">
                {hookCertificates.length}
              </Badge>
            </Btn>
          </div>

          {!isCertSection ? (
            <div className="space-y-6">
              <Card className="p-6">
                <h2 className="text-base font-bold text-semantic-textPrimary mb-5 flex items-center gap-2 m-0">
                  <GraduationCap className="text-semantic-actionPrimary w-5 h-5 shrink-0" />
                  <span>{t('exams.conductExam', 'رصد اختبار')}</span>
                </h2>

                {feedbackMsg.text && (
                  <div
                    role="status"
                    className={`p-4 rounded-xl mb-5 text-xs font-bold border flex items-center gap-2 ${
                      feedbackMsg.type === 'success'
                        ? 'bg-semantic-successBg text-semantic-success border-semantic-successBorder'
                        : 'bg-semantic-dangerBg text-semantic-danger border-semantic-danger/30'
                    }`}
                  >
                    {feedbackMsg.type === 'error' && <AlertCircle className="w-4 h-4 shrink-0" />}
                    <span>{feedbackMsg.text}</span>
                  </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-5">
                  <Select
                    label={t('exams.selectStudent', 'الطالب')}
                    value={selectedStudent}
                    onChange={(val) => setSelectedStudent(val)}
                    options={studentOptions}
                    placeholder={t('exams.selectStudentPlaceholder', 'اختر الطالب')}
                  />

                  <Select
                    label={t('exams.assessmentScope', 'نوع التقييم')}
                    value={examScope}
                    onChange={(val) => setExamScope(val)}
                    options={scopeOptions}
                  />

                  <Select
                    label={t('exams.curriculumItemLabel', 'عنصر المنهج')}
                    value={selectedCurriculumItemId}
                    onChange={(val) => setSelectedCurriculumItemId(val)}
                    options={curriculumItemOptions}
                    placeholder={t('exams.curriculumItemPlaceholder', 'بدون ربط مباشر')}
                  />
                </div>

                <div className="mb-5">
                  <Input
                    label={t('exams.examTarget', 'موضوع الاختبار')}
                    type="text"
                    value={examContent}
                    onChange={(e) => setExamContent(e.target.value)}
                    placeholder={t('exams.examTargetPlaceholder', 'عنوان الباب أو المادة أو المقطع')}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 mb-6">
                  <Card className="p-4 text-center">
                    <span className="block text-xs font-bold text-semantic-danger mb-3">
                      {t('exams.fullErrors', 'الأخطاء')}
                    </span>
                    <div className="flex items-center justify-center gap-4">
                      <Btn
                        variant="secondary"
                        size="sm"
                        onClick={() => setFullErrors((prev) => Math.max(0, prev - 1))}
                        aria-label={t('exams.decreaseErrors', 'إنقاص الأخطاء')}
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </Btn>
                      <span className="text-xl font-extrabold text-semantic-textPrimary min-w-[24px] font-mono">
                        {fullErrors}
                      </span>
                      <Btn
                        variant="danger"
                        size="sm"
                        onClick={() => setFullErrors((prev) => prev + 1)}
                        aria-label={t('exams.increaseErrors', 'زيادة الأخطاء')}
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </Btn>
                    </div>
                    <span className="block text-[10px] text-semantic-textMuted mt-2">
                      (-{mistakeWeight} {t('exams.ptsEach', 'لكل خطأ')})
                    </span>
                  </Card>

                  <Card className="p-4 text-center">
                    <span className="block text-xs font-bold text-semantic-actionPrimary mb-3">
                      {t('exams.warnings', 'التنبيهات')}
                    </span>
                    <div className="flex items-center justify-center gap-4">
                      <Btn
                        variant="secondary"
                        size="sm"
                        onClick={() => setWarnings((prev) => Math.max(0, prev - 1))}
                        aria-label={t('exams.decreaseWarnings', 'إنقاص التنبيهات')}
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </Btn>
                      <span className="text-xl font-extrabold text-semantic-textPrimary min-w-[24px] font-mono">
                        {warnings}
                      </span>
                      <Btn
                        variant="primary"
                        size="sm"
                        onClick={() => setWarnings((prev) => prev + 1)}
                        aria-label={t('exams.increaseWarnings', 'زيادة التنبيهات')}
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </Btn>
                    </div>
                    <span className="block text-[10px] text-semantic-textMuted mt-2">
                      (-{promptWeight} {t('exams.ptsEachWarning', 'لكل تنبيه')})
                    </span>
                  </Card>
                </div>

                <div className="mb-5">
                  <label className="block text-xs font-bold text-semantic-textSecondary mb-3">
                    {t('exams.performanceQuality', 'التقدير')}
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {[
                      { id: 'excellent', label: t('exams.rating.excellent', 'ممتاز') },
                      { id: 'good', label: t('exams.rating.good', 'جيد') },
                      { id: 'needs_work', label: t('exams.rating.needsWork', 'متابعة') }
                    ].map((item) => (
                      <Btn
                        key={item.id}
                        variant={performanceRating === item.id ? 'primary' : 'secondary'}
                        onClick={() => setPerformanceRating(item.id)}
                      >
                        {item.label}
                      </Btn>
                    ))}
                  </div>
                </div>

                <div className="mb-5">
                  <Input
                    as="textarea"
                    label={t('exams.notes', 'ملاحظات')}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder={t('exams.notesPlaceholder', 'ملاحظة مختصرة تُلحق بالسجل أو الشهادة')}
                    rows={2}
                  />
                </div>

                <Card className="p-4 text-center mb-6 border-dashed">
                  <span className="text-xs text-semantic-textSecondary font-bold">
                    {t('exams.scoreLabel', 'الدرجة النهائية')}
                  </span>
                  <div
                    className={`text-3xl font-extrabold mt-1.5 font-mono ${
                      calculatedScore >= 90
                        ? 'text-semantic-success'
                        : calculatedScore >= 75
                          ? 'text-semantic-actionPrimary'
                          : 'text-semantic-danger'
                    }`}
                  >
                    {calculatedScore} / 100
                  </div>
                </Card>

                <Btn
                  variant="primary"
                  onClick={handleSaveExam}
                  disabled={isSubmitting}
                  className="w-full p-4 text-sm"
                >
                  <CheckCircle2 className="w-5 h-5 shrink-0" />
                  <span>
                    {isSubmitting
                      ? t('exams.submitting', 'جاري الحفظ...')
                      : t('exams.submit', 'حفظ النتيجة')}
                  </span>
                </Btn>
              </Card>

              <Card className="p-4">
                {loadingLogs ? (
                  <Skeleton className="h-32 w-full" />
                ) : filteredLogs.length === 0 ? (
                  <EmptyState
                    icon={Award}
                    title={t('exams.noLogs', 'لا توجد اختبارات مسجلة.')}
                  />
                ) : (
                  <Table>
                    <THead>
                      <TR>
                        <TH>{t('exams.table.student', 'الطالب')}</TH>
                        <TH>{t('exams.table.scope', 'الموضوع')}</TH>
                        <TH className="text-center">{t('exams.table.score', 'الدرجة')}</TH>
                        <TH className="text-center">{t('exams.table.rating', 'التقدير')}</TH>
                        <TH className="text-center">{t('exams.table.date', 'التاريخ')}</TH>
                        <TH className="text-center">{t('exams.table.certificate', 'الشهادة')}</TH>
                      </TR>
                    </THead>
                    <TBody>
                      {filteredLogs.map((log) => {
                        const scopeKey = log.exam_scope || log.exam_type;
                        const summary =
                          log.notes ||
                          toSafeText(log.curriculum_items?.title, currentLang || 'ar') ||
                          '—';
                        const variant =
                          log.final_score >= 90
                            ? 'success'
                            : log.final_score >= 75
                              ? 'primary'
                              : 'danger';
                        const canIssueCert = Number(log.final_score) >= 75;
                        const isThisIssuing = issuingCertId === log.id;

                        return (
                          <TR key={log.id}>
                            <TD className="font-bold">
                              {formatStudentName(log.students?.name) ||
                                t('common.notAvailable', 'غير متوفر')}
                            </TD>
                            <TD>
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <Badge variant="neutral">
                                  {scopeLabelMap[scopeKey] ||
                                    scopeKey ||
                                    t('exams.types.general', 'اختبار')}
                                </Badge>
                                <span className="text-semantic-textSecondary">{summary}</span>
                              </div>
                            </TD>
                            <TD className="text-center">
                              <Badge variant={variant} className="font-mono">
                                {log.final_score}%
                              </Badge>
                            </TD>
                            <TD className="text-center">
                              {log.tajweed_grade === 'excellent'
                                ? t('exams.rating.excellent', 'ممتاز')
                                : log.tajweed_grade === 'good'
                                  ? t('exams.rating.good', 'جيد')
                                  : t('exams.rating.needsWork', 'متابعة')}
                            </TD>
                            <TD className="text-center font-mono text-[11px] text-semantic-textMuted">
                              {formatExamDate(log.date, currentLang || 'ar')}
                            </TD>
                            <TD className="text-center">
                              <Btn
                                variant="secondary"
                                size="sm"
                                disabled={!canIssueCert || isThisIssuing}
                                onClick={() => handlePrintCertificate(log)}
                              >
                                {isThisIssuing ? (
                                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                ) : (
                                  <Printer className="w-3.5 h-3.5" />
                                )}
                                <span>{t('exams.viewCert', 'عرض الشهادة')}</span>
                              </Btn>
                            </TD>
                          </TR>
                        );
                      })}
                    </TBody>
                  </Table>
                )}
              </Card>
            </div>
          ) : (
            <Card className="p-4">
              {loadingCertificates ? (
                <Skeleton className="h-32 w-full" />
              ) : filteredCertificates.length === 0 ? (
                <EmptyState
                  icon={Award}
                  title={t('exams.noCertificates', 'لا توجد شهادات مطابقة.')}
                />
              ) : (
                <Table>
                  <THead>
                    <TR>
                      <TH>{t('exams.table.student', 'الطالب')}</TH>
                      <TH>{t('exams.table.curriculum', 'المنهج أو البرنامج')}</TH>
                      <TH className="text-center">{t('exams.table.score', 'الدرجة')}</TH>
                      <TH className="text-center">{t('exams.table.code', 'الرمز')}</TH>
                      <TH className="text-center">{t('exams.table.date', 'التاريخ')}</TH>
                      <TH className="text-center">{t('common.actions', 'الإجراءات')}</TH>
                    </TR>
                  </THead>
                  <TBody>
                    {filteredCertificates.map((cert) => {
                      const meta =
                        cert?.metadata && typeof cert.metadata === 'object' ? cert.metadata : {};
                      const scoreVal = meta.score ?? meta.exam_score ?? null;
                      const code = cert?.verification_code || '';
                      const verifyUrl =
                        cert?.verified_url ||
                        (typeof window !== 'undefined' && code
                          ? `${window.location.origin}/verify/${code}`
                          : '');

                      return (
                        <TR key={cert.id}>
                          <TD className="font-bold">
                            {studentNameMap.get(String(cert.student_id)) ||
                              t('common.notAvailable', 'غير متوفر')}
                          </TD>
                          <TD className="text-semantic-textSecondary">
                            {curriculumTitlesMap[cert.curriculum_id] || '—'}
                          </TD>
                          <TD className="text-center">
                            {scoreVal !== null && scoreVal !== undefined ? (
                              <Badge variant="success" className="font-mono">
                                {scoreVal}%
                              </Badge>
                            ) : (
                              '—'
                            )}
                          </TD>
                          <TD className="text-center font-mono text-[11px]">
                            <div className="inline-flex items-center gap-1.5">
                              <span>{code || '—'}</span>
                              {code && (
                                <button
                                  type="button"
                                  onClick={() => handleCopyCode(code)}
                                  className="p-1 rounded hover:bg-semantic-surfaceInput text-semantic-textSecondary cursor-pointer"
                                  aria-label={t('common.copy', 'نسخ')}
                                >
                                  {copiedCode === code ? (
                                    <Check className="w-3.5 h-3.5 text-semantic-success" />
                                  ) : (
                                    <Copy className="w-3.5 h-3.5" />
                                  )}
                                </button>
                              )}
                            </div>
                          </TD>
                          <TD className="text-center font-mono text-[11px] text-semantic-textMuted">
                            {formatExamDate(cert?.issued_at, currentLang || 'ar')}
                          </TD>
                          <TD className="text-center">
                            <div className="inline-flex items-center gap-2">
                              <Btn
                                variant="secondary"
                                size="sm"
                                onClick={() => handleOpenIssuedCertificate(cert)}
                              >
                                <Printer className="w-3.5 h-3.5" />
                                <span>{t('exams.viewCert', 'عرض الشهادة')}</span>
                              </Btn>
                              {verifyUrl && (
                                <a
                                  href={verifyUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 text-[11px] font-bold text-semantic-actionPrimary hover:underline"
                                >
                                  <ExternalLink className="w-3.5 h-3.5" />
                                  <span>{t('exams.verify', 'تحقق')}</span>
                                </a>
                              )}
                            </div>
                          </TD>
                        </TR>
                      );
                    })}
                  </TBody>
                </Table>
              )}
            </Card>
          )}
        </div>
      </PageLayout>

      <CertificateModal
        isOpen={isCertModalOpen}
        onClose={() => setIsCertModalOpen(false)}
        certData={selectedCertData}
        isRtl={isRtl}
        currentLang={currentLang}
      />
    </div>
  );
}
