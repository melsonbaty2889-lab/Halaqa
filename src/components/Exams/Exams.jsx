// src/components/Exams/Exams.jsx
import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Award } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { sessionService } from '@/lib/sessionService';
import { useCertificates } from '@/hooks/useCertificates';
import { formatGregorianDate } from '@/utils/dateUtils';
import { getText } from '@/utils/textUtils';
import {
  getCurriculumCategoryOptions,
  getCurriculumItemTypeOptions
} from '@/constants/curriculumOptions';
import { PageLayout } from '@/components/UI';
import CertificateModal from '@/components/Certificates/CertificateModal';
import ExamFormCard from './ExamFormCard';
import ExamsHistoryTable from './ExamsHistoryTable';
import IssuedCertificatesTable from './IssuedCertificatesTable';

const toSafeText = (val, lang = 'ar') => {
  if (val === null || val === undefined) return '';
  if (typeof val === 'string' || typeof val === 'number') return String(val);
  if (typeof val === 'object') {
    const base = String(lang || 'ar').split('-')[0].toLowerCase();
    const picked =
      val[base] ||
      val.ar ||
      val.en ||
      val.fr ||
      val.tr ||
      val.ur ||
      val.id ||
      Object.values(val)[0];
    if (typeof picked === 'string' || typeof picked === 'number') return String(picked);
    return '';
  }
  return '';
};

const formatExamDate = (dateValue, lang = 'ar') => {
  if (!dateValue) return '—';
  const normalized = String(dateValue).includes('T')
    ? new Date(dateValue)
    : new Date(String(dateValue).replace(/-/g, '/'));
  if (Number.isNaN(normalized.getTime())) return '—';
  return formatGregorianDate(normalized, lang) || '—';
};

export default function Exams({ students = [], academyId }) {
  const { t, i18n } = useTranslation();
  const currentLang = i18n?.language || 'ar';
  const isRtl = i18n?.dir
    ? i18n.dir() === 'rtl'
    : ['ar', 'ur'].some((lang) => String(currentLang).toLowerCase().startsWith(lang));

  const tx = useCallback((key, fallback, options) => getText(t, key, fallback, options), [t]);

  const formatStudentName = useCallback(
    (nameData) => toSafeText(nameData, currentLang),
    [currentLang]
  );

  const {
    certificates: hookCertificates,
    loading: loadingCertificates,
    fetchCertificates,
    issueCertificate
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

  const [examLogs, setExamLogs] = useState([]);
  const [loadingLogs, setLoadingLogs] = useState(false);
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
          const resolvedName = toSafeText(academyRow.name, currentLang);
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
            curriculumTitleMap[c.id] = toSafeText(c.title, currentLang) || '';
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
                title: toSafeText(item.title, currentLang) || item.id,
                levelTitle: toSafeText(lvl.title, currentLang) || '',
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

  const fetchExamLogs = useCallback(async () => {
    if (!academyId) return;
    setLoadingLogs(true);
    try {
      const { data, error } = await supabase
        .from('exams')
        .select(`
          *,
          students (name, halaqa_id),
          curriculum_items (title, level_id, curriculum_levels (curriculum_id))
        `)
        .eq('academy_id', academyId)
        .order('date', { ascending: false });

      if (error) throw error;
      setExamLogs(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('Error fetching exam logs:', err);
    } finally {
      setLoadingLogs(false);
    }
  }, [academyId]);

  const fetchIssuedCertificates = useCallback(async () => {
    await fetchCertificates();
  }, [fetchCertificates]);

  useEffect(() => {
    fetchExamLogs();
    fetchCertificates();
  }, [fetchExamLogs, fetchCertificates]);

  const handleSaveExam = async () => {
    if (!selectedStudent || !examContent.trim()) {
      setFeedbackMsg({
        type: 'error',
        text: tx('exams.validationError', 'يرجى اختيار المتعلم وتحديد موضوع الاختبار.')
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
        throw new Error(result?.error || tx('exams.saveFailed', 'تعذر حفظ نتيجة الاختبار.'));
      }

      setFeedbackMsg({
        type: 'success',
        text: tx('exams.saveSuccess', 'تم اعتماد نتيجة الاختبار وحفظها بنجاح.')
      });

      setSelectedStudent('');
      setSelectedCurriculumItemId('');
      setExamContent('');
      setFullErrors(0);
      setWarnings(0);
      setNotes('');

      fetchExamLogs();
    } catch (err) {
      setFeedbackMsg({
        type: 'error',
        text: err.message || tx('exams.saveFailed', 'تعذر حفظ نتيجة الاختبار.')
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

  const getExamSummaryText = useCallback(
    (log) => {
      const itemTitle = toSafeText(log.curriculum_items?.title, currentLang);
      return log.notes || itemTitle || '—';
    },
    [currentLang]
  );

  const handlePrintCertificate = async (log) => {
    if (Number(log.final_score) < 75) return;

    setIssuingCertId(log.id);
    setFeedbackMsg({ type: '', text: '' });

    try {
      const studentName =
        formatStudentName(log.students?.name) ||
        studentNameMap.get(String(log.student_id)) ||
        tx('cert.defaultStudent', 'اسم المتعلم');
      const studentId = log.student_id;

      if (!studentId) {
        setFeedbackMsg({
          type: 'error',
          text: tx('exams.errors.missingStudent', 'بيانات المتعلم غير مكتملة لإصدار الشهادة.')
        });
        return;
      }

      const resolvedCurriculumId = await resolveCurriculumIdForExam(log);
      if (!resolvedCurriculumId) {
        setFeedbackMsg({
          type: 'error',
          text: tx(
            'exams.errors.missingCurriculum',
            'لا يوجد منهج مرتبط بالحلقة أو الجهة التعليمية لإصدار الشهادة.'
          )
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
        .select('id, verification_code, metadata')
        .eq('student_id', studentId)
        .eq('curriculum_id', resolvedCurriculumId)
        .maybeSingle();

      if (existingErr) throw existingErr;

      let certCode = existingCert?.verification_code || '';
      const origin = typeof window !== 'undefined' ? window.location.origin : '';

      if (existingCert?.id) {
        const mergedMeta = {
          ...(existingCert.metadata && typeof existingCert.metadata === 'object'
            ? existingCert.metadata
            : {}),
          ...metadataPayload
        };

        const { error: updateErr } = await supabase
          .from('certificates')
          .update({
            metadata: mergedMeta,
            verified_url: origin && certCode ? `${origin}/verify/${certCode}` : null
          })
          .eq('id', existingCert.id);

        if (updateErr) throw updateErr;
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
              tx('exams.errors.certificateSaveFailed', 'تعذر حفظ الشهادة في قاعدة البيانات.')
          );
        }

        certCode = issuedRes.data.verification_code;
      }

      const itemTitle = toSafeText(log.curriculum_items?.title, currentLang);

      setSelectedCertData({
        studentName,
        examTarget:
          log.notes ||
          itemTitle ||
          curriculumTitlesMap[resolvedCurriculumId] ||
          tx('cert.defaultTarget', 'عنوان المنهج أو الاختبار'),
        score: log.final_score,
        date: log.date || null,
        verificationCode: certCode,
        academyName:
          academyDisplayName || tx('cert.defaultInstitution', 'اسم الجهة التعليمية'),
        tajweedGrade: log.tajweed_grade || 'good'
      });

      setIsCertModalOpen(true);
      await fetchCertificates();
    } catch (err) {
      setFeedbackMsg({
        type: 'error',
        text:
          err.message ||
          tx('exams.errors.certificateSaveFailed', 'تعذر حفظ الشهادة في قاعدة البيانات.')
      });
    } finally {
      setIssuingCertId(null);
    }
  };

  const handleOpenIssuedCertificate = (cert) => {
    const meta = cert?.metadata && typeof cert.metadata === 'object' ? cert.metadata : {};
    const resolvedStudentName =
      studentNameMap.get(String(cert?.student_id)) ||
      tx('cert.defaultStudent', 'اسم المتعلم');
    const resolvedCurriculumTitle =
      curriculumTitlesMap[cert?.curriculum_id] ||
      tx('cert.defaultTarget', 'عنوان المنهج أو الاختبار');

    setSelectedCertData({
      studentName: resolvedStudentName,
      examTarget: resolvedCurriculumTitle,
      score: meta.score ?? meta.exam_score ?? null,
      date: cert?.issued_at || null,
      verificationCode: cert?.verification_code || '',
      academyName: academyDisplayName || tx('cert.defaultInstitution', 'اسم الجهة التعليمية'),
      tajweedGrade: meta.tajweedGrade || 'good'
    });
    setIsCertModalOpen(true);
  };

  const handleCopyCode = async (code) => {
    if (!code) return;
    try {
      await navigator.clipboard?.writeText(code);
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
      const itemTitle = toSafeText(log.curriculum_items?.title, currentLang).toLowerCase();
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
        title={tx('exams.title', 'الاختبارات والتقييمات الشرعية')}
        subtitle={tx('exams.subtitle', 'تقييم معتمد', {
          mistakeWeight,
          promptWeight,
          defaultValue: `نظام التقييم والاعتماد (خصم الخطأ: ${mistakeWeight} | خصم التنبيه: ${promptWeight})`
        })}
        icon={Award}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        searchPlaceholder={
          isCertSection
            ? tx('exams.certSearchPlaceholder', 'بحث بالاسم أو المنهج أو رمز التحقق')
            : tx('exams.searchPlaceholder', 'بحث بالاسم أو الموضوع')
        }
        totalCount={isCertSection ? hookCertificates.length : examLogs.length}
        filteredCount={isCertSection ? filteredCertificates.length : filteredLogs.length}
        hasActiveFilters={Boolean(normalizedQuery)}
        onResetFilters={() => setSearchQuery('')}
        onRefresh={isCertSection ? fetchIssuedCertificates : fetchExamLogs}
        countUnitText={
          isCertSection ? tx('exams.certUnit', 'شهادة') : tx('exams.unit', 'اختبار')
        }
        isRtl={isRtl}
        t={t}
      >
        <div className="space-y-6">
          <div className="flex flex-wrap gap-2 p-1 rounded-xl border border-semantic-borderCard w-fit bg-semantic-surfaceCard/60">
            <button
              type="button"
              onClick={() => setActiveSection('exams')}
              className={`px-4 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                activeSection === 'exams'
                  ? 'bg-semantic-actionPrimary text-semantic-textPrimary shadow-main'
                  : 'text-semantic-textSecondary hover:text-semantic-textPrimary'
              }`}
            >
              {tx('exams.tabs.exams', 'الاختبارات والتقييم')}
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveSection('certificates');
                fetchIssuedCertificates();
              }}
              className={`px-4 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer inline-flex items-center gap-2 ${
                activeSection === 'certificates'
                  ? 'bg-semantic-actionPrimary text-semantic-textPrimary shadow-main'
                  : 'text-semantic-textSecondary hover:text-semantic-textPrimary'
              }`}
            >
              <span>{tx('exams.tabs.certificates', 'الشهادات الصادرة')}</span>
              <span className="px-1.5 py-0.5 rounded-md text-[10px] bg-semantic-surfaceInput text-semantic-textPrimary font-mono">
                {hookCertificates.length}
              </span>
            </button>
          </div>

          {!isCertSection ? (
            <div className="space-y-6">
              <ExamFormCard
                tx={tx}
                feedbackMsg={feedbackMsg}
                students={students}
                formatStudentName={formatStudentName}
                selectedStudent={selectedStudent}
                onSelectStudent={setSelectedStudent}
                examScope={examScope}
                onChangeExamScope={setExamScope}
                scopeOptions={scopeOptions}
                selectedCurriculumItemId={selectedCurriculumItemId}
                onChangeCurriculumItemId={setSelectedCurriculumItemId}
                availableCurriculumItems={availableCurriculumItems}
                examContent={examContent}
                onChangeExamContent={setExamContent}
                fullErrors={fullErrors}
                onChangeFullErrors={setFullErrors}
                warnings={warnings}
                onChangeWarnings={setWarnings}
                mistakeWeight={mistakeWeight}
                promptWeight={promptWeight}
                performanceRating={performanceRating}
                onChangePerformanceRating={setPerformanceRating}
                notes={notes}
                onChangeNotes={setNotes}
                calculatedScore={calculatedScore}
                isSubmitting={isSubmitting}
                onSubmit={handleSaveExam}
              />

              <ExamsHistoryTable
                tx={tx}
                loadingLogs={loadingLogs}
                filteredLogs={filteredLogs}
                formatStudentName={formatStudentName}
                getExamSummaryText={getExamSummaryText}
                scopeLabelMap={scopeLabelMap}
                formatExamDate={formatExamDate}
                currentLang={currentLang}
                issuingCertId={issuingCertId}
                onPrintCertificate={handlePrintCertificate}
              />
            </div>
          ) : (
            <IssuedCertificatesTable
              tx={tx}
              loadingCertificates={loadingCertificates}
              filteredCertificates={filteredCertificates}
              studentNameMap={studentNameMap}
              curriculumTitlesMap={curriculumTitlesMap}
              formatExamDate={formatExamDate}
              currentLang={currentLang}
              copiedCode={copiedCode}
              onCopyCode={handleCopyCode}
              onOpenCertificate={handleOpenIssuedCertificate}
            />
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
