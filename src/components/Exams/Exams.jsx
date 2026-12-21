// src/components/Exams/Exams.jsx
import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { supabase } from '@/lib/supabase';
import { sessionService } from '@/lib/sessionService';
import { UI } from '@/theme/styles';
import { PageLayout } from '@/components/UI';
import CertificateModal from '@/components/Certificates/CertificateModal';
import {
  Award,
  Minus,
  Plus,
  CheckCircle2,
  GraduationCap,
  Loader2,
  Printer,
  AlertCircle,
  ExternalLink,
  Copy,
  Check
} from 'lucide-react';

const SUPPORTED_LANGUAGES = ['ar', 'en', 'fr', 'tr', 'ur', 'id'];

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
  const date = new Date(String(dateValue).replace(/-/g, '/'));
  if (Number.isNaN(date.getTime())) return '—';
  const baseLang = String(lang || 'ar').toLowerCase().split('-')[0];
  const locale = SUPPORTED_LANGUAGES.includes(baseLang) ? baseLang : 'ar';
  return new Intl.DateTimeFormat(locale, {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    numberingSystem: 'latn'
  }).format(date);
};

export default function Exams({ students = [], academyId }) {
  const { t, i18n } = useTranslation();
  const currentLang = i18n?.language || 'ar';
  const isRtl = i18n?.dir
    ? i18n.dir() === 'rtl'
    : ['ar', 'ur'].some((lang) => String(currentLang).toLowerCase().startsWith(lang));

  const formatStudentName = useCallback(
    (nameData) => toSafeText(nameData, currentLang),
    [currentLang]
  );

  const [mistakeWeight, setMistakeWeight] = useState(5);
  const [promptWeight, setPromptWeight] = useState(2);
  const [learningType, setLearningType] = useState('islamic_studies');
  const [academyDisplayName, setAcademyDisplayName] = useState('');
  const [defaultCurriculumId, setDefaultCurriculumId] = useState(null);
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

  // الخطوة 1: حالات قسم الشهادات المدمج داخل شاشة الاختبارات
  const [activeSection, setActiveSection] = useState('exams'); // 'exams' | 'certificates'
  const [issuedCertificates, setIssuedCertificates] = useState([]);
  const [loadingCertificates, setLoadingCertificates] = useState(false);

  const isRecitationTrack = learningType === 'quran' || learningType === 'hifz';

  const calculatedScore = useMemo(
    () => Math.max(0, 100 - fullErrors * mistakeWeight - warnings * promptWeight),
    [fullErrors, mistakeWeight, warnings, promptWeight]
  );

  const selectedStudentObj = useMemo(
    () => students.find((s) => String(s.id) === String(selectedStudent)) || null,
    [students, selectedStudent]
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

  // الخطوة 1: جلب الشهادات الصادرة لأكاديمية المستخدم الحالية
  const fetchIssuedCertificates = useCallback(async () => {
    if (!academyId) {
      setIssuedCertificates([]);
      return;
    }
    setLoadingCertificates(true);
    try {
      const { data, error } = await supabase
        .from('certificates')
        .select(`
          id,
          student_id,
          curriculum_id,
          verification_code,
          certificate_type,
          issued_at,
          verified_url,
          metadata,
          students!inner (name, academy_id),
          curricula (title)
        `)
        .eq('students.academy_id', academyId)
        .order('issued_at', { ascending: false });

      if (error) throw error;
      setIssuedCertificates(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('Error fetching issued certificates:', err);
      setIssuedCertificates([]);
    } finally {
      setLoadingCertificates(false);
    }
  }, [academyId]);

  useEffect(() => {
    fetchExamLogs();
    fetchIssuedCertificates();
  }, [fetchExamLogs, fetchIssuedCertificates]);

  const handleSaveExam = async () => {
    if (!selectedStudent || !examContent.trim()) {
      setFeedbackMsg({
        type: 'error',
        text: t('exams.validationError', 'يرجى اختيار المتعلم وتحديد موضوع الاختبار.')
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
        text: t('exams.saveSuccess', 'تم اعتماد نتيجة الاختبار وحفظها بنجاح.')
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

  const getExamSummaryText = useCallback(
    (log) => {
      const itemTitle = toSafeText(log.curriculum_items?.title, currentLang);
      return log.notes || itemTitle || '—';
    },
    [currentLang]
  );

  // الخطوة 2: إصدار/تحديث الشهادة مع حفظ metadata والدرجة وتحديث قائمة الشهادات
  const handlePrintCertificate = async (log) => {
    if (Number(log.final_score) < 75) return;

    setIssuingCertId(log.id);
    setFeedbackMsg({ type: '', text: '' });

    try {
      const studentName =
        formatStudentName(log.students?.name) || t('cert.defaultStudent', 'اسم المتعلم');
      const studentId = log.student_id;

      if (!studentId) {
        setFeedbackMsg({
          type: 'error',
          text: t('exams.errors.missingStudent', 'بيانات المتعلم غير مكتملة لإصدار الشهادة.')
        });
        return;
      }

      const resolvedCurriculumId = await resolveCurriculumIdForExam(log);
      if (!resolvedCurriculumId) {
        setFeedbackMsg({
          type: 'error',
          text: t(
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
        const randomSuffix =
          typeof crypto !== 'undefined' && crypto.randomUUID
            ? crypto.randomUUID().replace(/-/g, '').substring(0, 8).toUpperCase()
            : Math.random().toString(36).substring(2, 10).toUpperCase();

        const newCode = `CERT-${randomSuffix}`;
        const verifiedUrl = origin ? `${origin}/verify/${newCode}` : null;

        const { data: insertedCert, error: insertError } = await supabase
          .from('certificates')
          .insert([
            {
              student_id: studentId,
              curriculum_id: resolvedCurriculumId,
              verification_code: newCode,
              certificate_type: isRecitationTrack ? 'ijazah' : 'achievement',
              verified_url: verifiedUrl,
              metadata: metadataPayload
            }
          ])
          .select('id, verification_code')
          .single();

        if (insertError || !insertedCert?.verification_code) {
          throw new Error(
            insertError?.message ||
              t('exams.errors.certificateSaveFailed', 'تعذر حفظ الشهادة في قاعدة البيانات.')
          );
        }

        certCode = insertedCert.verification_code;
      }

      const itemTitle = toSafeText(log.curriculum_items?.title, currentLang);

      setSelectedCertData({
        studentName,
        examTarget:
          log.notes ||
          itemTitle ||
          t('cert.defaultTarget', 'عنوان المنهج أو الاختبار'),
        score: log.final_score,
        date: log.date || null,
        verificationCode: certCode,
        academyName:
          academyDisplayName || t('cert.defaultInstitution', 'اسم الجهة التعليمية'),
        tajweedGrade: log.tajweed_grade || 'good'
      });

      setIsCertModalOpen(true);
      await fetchIssuedCertificates();
    } catch (err) {
      console.error('Error issuing certificate:', err);
      setFeedbackMsg({
        type: 'error',
        text:
          err.message ||
          t('exams.errors.certificateSaveFailed', 'تعذر حفظ الشهادة في قاعدة البيانات.')
      });
    } finally {
      setIssuingCertId(null);
    }
  };

  const handleOpenIssuedCertificate = (cert) => {
    const meta = cert?.metadata && typeof cert.metadata === 'object' ? cert.metadata : {};
    setSelectedCertData({
      studentName: formatStudentName(cert?.students?.name) || t('cert.defaultStudent', 'اسم المتعلم'),
      examTarget: toSafeText(cert?.curricula?.title, currentLang) || t('cert.defaultTarget', 'عنوان المنهج أو الاختبار'),
      score: meta.score ?? meta.exam_score ?? null,
      date: cert?.issued_at || null,
      verificationCode: cert?.verification_code || '',
      academyName: academyDisplayName || t('cert.defaultInstitution', 'اسم الجهة التعليمية'),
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
    if (!normalizedQuery) return issuedCertificates;
    return issuedCertificates.filter((cert) => {
      const studentName = formatStudentName(cert.students?.name).toLowerCase();
      const currTitle = toSafeText(cert.curricula?.title, currentLang).toLowerCase();
      const code = String(cert.verification_code || '').toLowerCase();
      return (
        studentName.includes(normalizedQuery) ||
        currTitle.includes(normalizedQuery) ||
        code.includes(normalizedQuery)
      );
    });
  }, [issuedCertificates, normalizedQuery, formatStudentName, currentLang]);

  const scopeLabelMap = {
    unit: t('exams.types.unit', 'وحدة أو باب'),
    module: t('exams.types.module', 'مقرر كامل'),
    lesson: t('exams.types.lesson', 'درس أو موضوع'),
    surah: t('exams.types.surah', 'سورة أو مقطع'),
    juz: t('exams.types.juz', 'جزء أو قسم'),
    verses: t('exams.types.verses', 'نصوص محددة')
  };

  const isCertSection = activeSection === 'certificates';

  return (
    <div className="p-1 font-cairo">
      <PageLayout
        title={t('exams.title', 'الاختبارات والتقييمات الشرعية')}
        subtitle={t('exams.subtitle', {
          mistakeWeight,
          promptWeight,
          defaultValue: `نظام التقييم والاعتماد (خصم الخطأ: ${mistakeWeight} | خصم التنبيه: ${promptWeight})`
        })}
        icon={Award}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        searchPlaceholder={
          isCertSection
            ? t('exams.certSearchPlaceholder', 'بحث بالاسم أو المنهج أو رمز التحقق')
            : t('exams.searchPlaceholder', 'بحث بالاسم أو الموضوع')
        }
        totalCount={isCertSection ? issuedCertificates.length : examLogs.length}
        filteredCount={isCertSection ? filteredCertificates.length : filteredLogs.length}
        hasActiveFilters={Boolean(normalizedQuery)}
        onResetFilters={() => setSearchQuery('')}
        onRefresh={isCertSection ? fetchIssuedCertificates : fetchExamLogs}
        countUnitText={isCertSection ? t('exams.certUnit', 'شهادة') : t('exams.unit', 'اختبار')}
        isRtl={isRtl}
        t={t}
      >
        <div className="space-y-6">
          {/* الخطوة 3: أزرار التبديل الداخلية بين الاختبارات والشهادات الصادرة */}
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
              {t('exams.tabs.exams', 'الاختبارات والتقييم')}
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
              <span>{t('exams.tabs.certificates', 'الشهادات الصادرة')}</span>
              <span className="px-1.5 py-0.5 rounded-md text-[10px] bg-semantic-surfaceInput text-semantic-textPrimary font-mono">
                {issuedCertificates.length}
              </span>
            </button>
          </div>

          {!isCertSection ? (
            <>
              {/* نموذج إجراء الاختبار */}
              <div className={`${UI.card} p-6`}>
                <h2 className="text-base font-bold text-semantic-textPrimary mb-5 flex items-center gap-2 m-0">
                  <GraduationCap className="text-semantic-actionPrimary w-5 h-5 shrink-0" />
                  <span>{t('exams.conductExam', 'رصد اختبار وتقييم')}</span>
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
                  <div>
                    <label className="block text-xs font-bold text-semantic-textSecondary mb-2">
                      {t('exams.selectStudent', 'المتعلم')}
                    </label>
                    <select
                      value={selectedStudent}
                      onChange={(e) => setSelectedStudent(e.target.value)}
                      className={UI.input}
                    >
                      <option value="">
                        {t('exams.selectStudentPlaceholder', 'اختر المتعلم')}
                      </option>
                      {students.map((std) => (
                        <option key={std.id} value={std.id}>
                          {formatStudentName(std.name)}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-semantic-textSecondary mb-2">
                      {t('exams.assessmentScope', 'نطاق التقييم')}
                    </label>
                    <select
                      value={examScope}
                      onChange={(e) => setExamScope(e.target.value)}
                      className={UI.input}
                    >
                      <option value="unit">{scopeLabelMap.unit}</option>
                      <option value="module">{scopeLabelMap.module}</option>
                      <option value="lesson">{scopeLabelMap.lesson}</option>
                      {isRecitationTrack && (
                        <>
                          <option value="surah">{scopeLabelMap.surah}</option>
                          <option value="juz">{scopeLabelMap.juz}</option>
                          <option value="verses">{scopeLabelMap.verses}</option>
                        </>
                      )}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-semantic-textSecondary mb-2">
                      {t('exams.curriculumItemLabel', 'عنصر المنهج')}
                    </label>
                    <select
                      value={selectedCurriculumItemId}
                      onChange={(e) => setSelectedCurriculumItemId(e.target.value)}
                      className={UI.input}
                    >
                      <option value="">
                        {t('exams.curriculumItemPlaceholder', 'بدون ربط مباشر')}
                      </option>
                      {availableCurriculumItems.map((item) => (
                        <option key={item.id} value={item.id}>
                          {[item.curriculumTitle, item.levelTitle, item.title]
                            .filter(Boolean)
                            .join(' • ')}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="mb-5">
                  <label className="block text-xs font-bold text-semantic-textSecondary mb-2">
                    {t('exams.examTarget', 'موضوع الاختبار')}
                  </label>
                  <input
                    type="text"
                    value={examContent}
                    onChange={(e) => setExamContent(e.target.value)}
                    placeholder={t('exams.examTargetPlaceholder', 'عنوان الباب أو المادة أو المقطع')}
                    className={UI.input}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 mb-6">
                  <div className="p-4 rounded-xl border border-semantic-danger/20 bg-semantic-surfaceInput text-center">
                    <span className="block text-xs font-bold text-semantic-danger mb-3">
                      {t('exams.fullErrors', 'الأخطاء الرئيسية')}
                    </span>
                    <div className="flex items-center justify-center gap-4">
                      <button
                        type="button"
                        onClick={() => setFullErrors((prev) => Math.max(0, prev - 1))}
                        aria-label={t('exams.decreaseErrors', 'إنقاص الأخطاء')}
                        className="w-9 h-9 rounded-full bg-semantic-surfaceSecondary hover:bg-semantic-surfaceCard border border-semantic-borderCard text-semantic-textPrimary flex items-center justify-center transition-colors cursor-pointer"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="text-xl font-extrabold text-semantic-textPrimary min-w-[24px] font-mono">
                        {fullErrors}
                      </span>
                      <button
                        type="button"
                        onClick={() => setFullErrors((prev) => prev + 1)}
                        aria-label={t('exams.increaseErrors', 'زيادة الأخطاء')}
                        className="w-9 h-9 rounded-full bg-semantic-danger text-semantic-textPrimary flex items-center justify-center transition-opacity hover:opacity-90 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <span className="block text-[10px] text-semantic-textMuted mt-2">
                      (-{mistakeWeight} {t('exams.ptsEach', 'لكل خطأ')})
                    </span>
                  </div>

                  <div className="p-4 rounded-xl border border-semantic-actionPrimary/25 bg-semantic-surfaceInput text-center">
                    <span className="block text-xs font-bold text-semantic-actionPrimary mb-3">
                      {t('exams.warnings', 'التنبيهات والاستدعاءات')}
                    </span>
                    <div className="flex items-center justify-center gap-4">
                      <button
                        type="button"
                        onClick={() => setWarnings((prev) => Math.max(0, prev - 1))}
                        aria-label={t('exams.decreaseWarnings', 'إنقاص التنبيهات')}
                        className="w-9 h-9 rounded-full bg-semantic-surfaceSecondary hover:bg-semantic-surfaceCard border border-semantic-borderCard text-semantic-textPrimary flex items-center justify-center transition-colors cursor-pointer"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="text-xl font-extrabold text-semantic-textPrimary min-w-[24px] font-mono">
                        {warnings}
                      </span>
                      <button
                        type="button"
                        onClick={() => setWarnings((prev) => prev + 1)}
                        aria-label={t('exams.increaseWarnings', 'زيادة التنبيهات')}
                        className={`${UI.btnPrimary} w-9 h-9 p-0 rounded-full flex items-center justify-center`}
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <span className="block text-[10px] text-semantic-textMuted mt-2">
                      (-{promptWeight} {t('exams.ptsEachWarning', 'لكل تنبيه')})
                    </span>
                  </div>
                </div>

                <div className="mb-5">
                  <label className="block text-xs font-bold text-semantic-textSecondary mb-3">
                    {t('exams.performanceQuality', 'مستوى الأداء والضبط')}
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {[
                      { id: 'excellent', label: t('exams.rating.excellent', 'ممتاز') },
                      { id: 'good', label: t('exams.rating.good', 'جيد') },
                      { id: 'needs_work', label: t('exams.rating.needsWork', 'يحتاج متابعة') }
                    ].map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setPerformanceRating(item.id)}
                        className={`p-3 text-xs font-bold rounded-xl border transition-all cursor-pointer ${
                          performanceRating === item.id
                            ? `${UI.btnPrimary} border-semantic-actionPrimary`
                            : 'bg-semantic-surfaceInput text-semantic-textSecondary border-semantic-borderInput hover:border-semantic-borderHover'
                        }`}
                      >
                        {item.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="mb-5">
                  <label className="block text-xs font-bold text-semantic-textSecondary mb-2">
                    {t('exams.notes', 'ملحوظة أو توصية للجنة')}
                  </label>
                  <textarea
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder={t('exams.notesPlaceholder', 'إفادة موجزة تُلحق بالسجل أو الشهادة')}
                    rows={2}
                    className={`${UI.input} resize-none`}
                  />
                </div>

                <div
                  className={`p-4 rounded-xl text-center mb-6 border border-dashed ${
                    calculatedScore >= 90
                      ? 'border-semantic-successBorder bg-semantic-successBg'
                      : calculatedScore >= 75
                      ? 'border-semantic-actionPrimary/40 bg-semantic-surfaceInput'
                      : 'border-semantic-danger/30 bg-semantic-dangerBg'
                  }`}
                >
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
                </div>

                <button
                  type="button"
                  onClick={handleSaveExam}
                  disabled={isSubmitting}
                  className={`${UI.btnPrimary} w-full p-4 text-sm flex items-center justify-center gap-2`}
                >
                  <CheckCircle2 className="w-5 h-5 shrink-0" />
                  <span>
                    {isSubmitting
                      ? t('exams.submitting', 'جاري الحفظ...')
                      : t('exams.submit', 'اعتماد النتيجة')}
                  </span>
                </button>
              </div>

              {/* سجل التقييمات */}
              <div className={`${UI.card} p-5`}>
                {loadingLogs ? (
                  <div className="text-center text-semantic-actionPrimary py-6 text-xs font-bold flex items-center justify-center gap-2">
                    <Loader2 className="animate-spin w-4 h-4" />
                    <span>{t('exams.loadingLogs', 'جاري تحميل السجل...')}</span>
                  </div>
                ) : filteredLogs.length === 0 ? (
                  <div className="text-center text-semantic-textMuted py-8 text-xs">
                    {t('exams.noLogs', 'لا توجد اختبارات مسجلة.')}
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs text-start">
                      <thead>
                        <tr className="border-b border-semantic-borderCard text-semantic-textSecondary font-bold">
                          <th className="pb-3 px-3 text-start">{t('exams.table.student', 'المتعلم')}</th>
                          <th className="pb-3 px-3 text-start">{t('exams.table.scope', 'الموضوع')}</th>
                          <th className="pb-3 px-3 text-center">{t('exams.table.score', 'الدرجة')}</th>
                          <th className="pb-3 px-3 text-center">{t('exams.table.rating', 'التقدير')}</th>
                          <th className="pb-3 px-3 text-center">{t('exams.table.date', 'التاريخ')}</th>
                          <th className="pb-3 px-3 text-center">{t('exams.table.certificate', 'الشهادة')}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-semantic-borderCard font-medium">
                        {filteredLogs.map((log) => {
                          const studentName =
                            formatStudentName(log.students?.name) ||
                            t('exams.studentUnavailable', 'غير متوفر');
                          const examSummary = getExamSummaryText(log);
                          const scopeKey = log.exam_scope || log.exam_type;
                          const canIssueCert = Number(log.final_score) >= 75;
                          const isThisIssuing = issuingCertId === log.id;

                          return (
                            <tr
                              key={log.id}
                              className="hover:bg-semantic-surfaceInput transition-colors text-semantic-textPrimary"
                            >
                              <td className="py-3.5 px-3 font-bold text-start">{studentName}</td>
                              <td className="py-3.5 px-3 text-start">
                                <span className="bg-semantic-surfaceInput border border-semantic-borderInput text-[10px] px-1.5 py-0.5 rounded text-semantic-textSecondary me-1.5">
                                  {scopeLabelMap[scopeKey] || scopeKey || t('exams.types.general', 'اختبار')}
                                </span>
                                <span className="text-semantic-textSecondary">{examSummary}</span>
                              </td>
                              <td
                                className={`py-3.5 px-3 text-center font-extrabold font-mono ${
                                  log.final_score >= 90
                                    ? 'text-semantic-success'
                                    : log.final_score >= 75
                                    ? 'text-semantic-actionPrimary'
                                    : 'text-semantic-danger'
                                }`}
                              >
                                {log.final_score}%
                              </td>
                              <td className="py-3.5 px-3 text-center text-[11px] text-semantic-textSecondary">
                                {log.tajweed_grade === 'excellent'
                                  ? t('exams.rating.excellent', 'ممتاز')
                                  : log.tajweed_grade === 'good'
                                  ? t('exams.rating.good', 'جيد')
                                  : t('exams.rating.needsWork', 'يحتاج متابعة')}
                              </td>
                              <td className="py-3.5 px-3 text-center text-semantic-textMuted font-mono text-[11px]">
                                {log.date ? formatExamDate(log.date, currentLang) : '—'}
                              </td>
                              <td className="py-3.5 px-3 text-center">
                                <button
                                  type="button"
                                  onClick={() => handlePrintCertificate(log)}
                                  disabled={!canIssueCert || isThisIssuing}
                                  className={`p-1.5 rounded-lg border text-[10px] font-bold inline-flex items-center gap-1.5 transition-all cursor-pointer ${
                                    canIssueCert
                                      ? 'bg-semantic-actionPrimary/10 text-semantic-actionPrimary border-semantic-actionPrimary/30 hover:bg-semantic-actionPrimary hover:text-semantic-textPrimary'
                                      : 'bg-semantic-surfaceInput text-semantic-textMuted border-semantic-borderInput opacity-40 cursor-not-allowed'
                                  }`}
                                  title={t('exams.viewCertTitle', 'عرض الشهادة')}
                                >
                                  {isThisIssuing ? (
                                    <Loader2 className="w-3 h-3 animate-spin" />
                                  ) : (
                                    <Printer className="w-3 h-3" />
                                  )}
                                  <span>{t('exams.viewCert', 'عرض الشهادة')}</span>
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </>
          ) : (
            /* الخطوة 3: قسم الشهادات الصادرة المدمج */
            <div className={`${UI.card} p-5`}>
              {loadingCertificates ? (
                <div className="text-center text-semantic-actionPrimary py-6 text-xs font-bold flex items-center justify-center gap-2">
                  <Loader2 className="animate-spin w-4 h-4" />
                  <span>{t('exams.loadingCertificates', 'جاري تحميل الشهادات الصادرة...')}</span>
                </div>
              ) : filteredCertificates.length === 0 ? (
                <div className="text-center text-semantic-textMuted py-8 text-xs">
                  {t('exams.noCertificates', 'لا توجد شهادات صادرة مطابقة للبحث.')}
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-start">
                    <thead>
                      <tr className="border-b border-semantic-borderCard text-semantic-textSecondary font-bold">
                        <th className="pb-3 px-3 text-start">{t('exams.table.student', 'المتعلم')}</th>
                        <th className="pb-3 px-3 text-start">{t('exams.table.curriculum', 'المنهج')}</th>
                        <th className="pb-3 px-3 text-center">{t('exams.table.score', 'الدرجة')}</th>
                        <th className="pb-3 px-3 text-center">{t('exams.table.code', 'رمز التحقق')}</th>
                        <th className="pb-3 px-3 text-center">{t('exams.table.date', 'التاريخ')}</th>
                        <th className="pb-3 px-3 text-center">{t('exams.table.actions', 'الإجراءات')}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-semantic-borderCard font-medium">
                      {filteredCertificates.map((cert) => {
                        const meta =
                          cert?.metadata && typeof cert.metadata === 'object'
                            ? cert.metadata
                            : {};
                        const scoreVal = meta.score ?? meta.exam_score ?? null;
                        const code = cert?.verification_code || '';
                        const verifyUrl =
                          cert?.verified_url ||
                          (typeof window !== 'undefined' && code
                            ? `${window.location.origin}/verify/${code}`
                            : '');

                        return (
                          <tr
                            key={cert.id}
                            className="hover:bg-semantic-surfaceInput transition-colors text-semantic-textPrimary"
                          >
                            <td className="py-3.5 px-3 font-bold text-start">
                              {formatStudentName(cert?.students?.name) ||
                                t('exams.studentUnavailable', 'غير متوفر')}
                            </td>
                            <td className="py-3.5 px-3 text-start text-semantic-textSecondary">
                              {toSafeText(cert?.curricula?.title, currentLang) || '—'}
                            </td>
                            <td className="py-3.5 px-3 text-center font-extrabold font-mono text-semantic-success">
                              {scoreVal !== null && scoreVal !== undefined ? `${scoreVal}%` : '—'}
                            </td>
                            <td className="py-3.5 px-3 text-center font-mono text-[11px]">
                              <div className="inline-flex items-center gap-1.5">
                                <span>{code || '—'}</span>
                                {code && (
                                  <button
                                    type="button"
                                    onClick={() => handleCopyCode(code)}
                                    className="p-1 rounded hover:bg-semantic-surfaceSecondary text-semantic-textSecondary cursor-pointer"
                                    title={t('exams.copyCode', 'نسخ الرمز')}
                                  >
                                    {copiedCode === code ? (
                                      <Check className="w-3 h-3 text-semantic-success" />
                                    ) : (
                                      <Copy className="w-3 h-3" />
                                    )}
                                  </button>
                                )}
                              </div>
                            </td>
                            <td className="py-3.5 px-3 text-center text-semantic-textMuted font-mono text-[11px]">
                              {cert?.issued_at ? formatExamDate(cert.issued_at, currentLang) : '—'}
                            </td>
                            <td className="py-3.5 px-3 text-center">
                              <div className="inline-flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => handleOpenIssuedCertificate(cert)}
                                  className="p-1.5 rounded-lg border text-[10px] font-bold bg-semantic-actionPrimary/10 text-semantic-actionPrimary border-semantic-actionPrimary/30 hover:bg-semantic-actionPrimary hover:text-semantic-textPrimary inline-flex items-center gap-1 cursor-pointer"
                                >
                                  <Printer className="w-3 h-3" />
                                  <span>{t('exams.viewCert', 'عرض الشهادة')}</span>
                                </button>
                                {verifyUrl && (
                                  <a
                                    href={verifyUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="p-1.5 rounded-lg border text-[10px] font-bold bg-semantic-surfaceInput text-semantic-textSecondary border-semantic-borderInput hover:text-semantic-textPrimary inline-flex items-center gap-1"
                                  >
                                    <ExternalLink className="w-3 h-3" />
                                    <span>{t('exams.verify', 'تحقق')}</span>
                                  </a>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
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
