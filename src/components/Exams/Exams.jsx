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
  AlertCircle
} from 'lucide-react';

const SUPPORTED_LANGUAGES = ['ar', 'en', 'fr', 'tr', 'ur', 'id'];

const toSafeText = (val, lang = 'ar') => {
  if (val === null || val === undefined) return '';
  if (typeof val === 'string' || typeof val === 'number') return String(val);
  if (typeof val === 'object') {
    const picked =
      val[lang] ||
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
  const date = dateValue
    ? new Date(String(dateValue).replace(/-/g, '/'))
    : new Date();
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
  const rtlLanguages = ['ar', 'ur'];
  const isRtl = rtlLanguages.some((lang) => currentLang.startsWith(lang));

  const formatStudentName = useCallback(
    (nameData) => toSafeText(nameData, currentLang),
    [currentLang]
  );

  const [mistakeWeight, setMistakeWeight] = useState(5);
  const [promptWeight, setPromptWeight] = useState(2);
  const [learningType, setLearningType] = useState('quran');
  const [academyDisplayName, setAcademyDisplayName] = useState('');
  const [defaultCurriculumId, setDefaultCurriculumId] = useState(null);
  const [halaqaCurriculumMap, setHalaqaCurriculumMap] = useState({});
  const [halaqaTeacherMap, setHalaqaTeacherMap] = useState({});
  const [curriculumItems, setCurriculumItems] = useState([]);

  const [selectedStudent, setSelectedStudent] = useState('');
  const [selectedCurriculumItemId, setSelectedCurriculumItemId] = useState('');
  const [examType, setExamType] = useState('surah');
  const [examContent, setExamContent] = useState('');
  const [fullErrors, setFullErrors] = useState(0);
  const [warnings, setWarnings] = useState(0);
  const [tajweedRating, setTajweedRating] = useState('excellent');
  const [notes, setNotes] = useState('');

  const [examLogs, setExamLogs] = useState([]);
  const [loadingLogs, setLoadingLogs] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [issuingCertId, setIssuingCertId] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [feedbackMsg, setFeedbackMsg] = useState({ type: '', text: '' });

  const [isCertModalOpen, setIsCertModalOpen] = useState(false);
  const [selectedCertData, setSelectedCertData] = useState(null);

  // الخطوة 1: حالات قسم الشهادات المدمج داخل شاشة الاختبارات
  const [activeSection, setActiveSection] = useState('exams'); // 'exams' | 'certificates'
  const [issuedCertificates, setIssuedCertificates] = useState([]);
  const [loadingCertificates, setLoadingCertificates] = useState(false);

  const isQuranTrack = learningType === 'quran';

  const calculatedScore = Math.max(
    0,
    100 - fullErrors * mistakeWeight - warnings * promptWeight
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
        console.error('🚨 خطأ في جلب بيانات الأكاديمية وإعدادات الاختبارات:', err);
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
      console.error('🚨 خطأ في جلب سجل الاختبارات السابقة:', err);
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
      console.error('🚨 خطأ في جلب الشهادات الصادرة:', err);
      setIssuedCertificates([]);
    } finally {
      setLoadingCertificates(false);
    }
  }, [academyId]);

  useEffect(() => {
    fetchExamLogs();
  }, [fetchExamLogs]);

  const handleSaveExam = async () => {
    if (!selectedStudent || !examContent.trim()) {
      setFeedbackMsg({
        type: 'error',
        text: t(
          'exams.validationError',
          'الرجاء اختيار الطالب وتحديد محتوى الاختبار أولاً.'
        )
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
        examScope: examType,
        mistakes: fullErrors,
        prompts: warnings,
        tajweedGrade: tajweedRating,
        finalScore: calculatedScore,
        notes: combinedNotes
      });

      if (!result?.success) {
        throw new Error(result?.error || t('exams.saveFailed', 'تعذر حفظ نتيجة الاختبار'));
      }

      setFeedbackMsg({
        type: 'success',
        text: t(
          'exams.saveSuccess',
          'تم اعتماد الاختبار بنجاح وإدراج النتيجة في لوحة الشرف!'
        )
      });

      setSelectedStudent('');
      setSelectedCurriculumItemId('');
      setExamContent('');
      setFullErrors(0);
      setWarnings(0);
      setNotes('');

      fetchExamLogs();
    } catch (err) {
      console.error(err);
      setFeedbackMsg({
        type: 'error',
        text: err.message || t('exams.saveFailed', 'تعذر حفظ نتيجة الاختبار')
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

      const currFromItem = itemRow?.curriculum_levels?.curriculum_id;
      if (currFromItem) return currFromItem;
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
        formatStudentName(log.students?.name) || t('exams.studentDefault', 'الطالب');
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
          text: t(
            'exams.errors.missingCurriculum',
            'لا يوجد منهج مرتبط بالحلقة أو الأكاديمية لإصدار وحفظ الشهادة.'
          )
        });
        return;
      }

      let certCode = '';

      const { data: existingCert, error: existingErr } = await supabase
        .from('certificates')
        .select('id, verification_code')
        .eq('student_id', studentId)
        .eq('curriculum_id', resolvedCurriculumId)
        .maybeSingle();

      if (existingErr) throw existingErr;

      if (existingCert?.verification_code) {
        certCode = existingCert.verification_code;
      } else {
        const randomSuffix =
          typeof crypto !== 'undefined' && crypto.randomUUID
            ? crypto.randomUUID().replace(/-/g, '').substring(0, 8).toUpperCase()
            : Math.random().toString(36).substring(2, 10).toUpperCase();

        const newCode = `CERT-${randomSuffix}`;

        const { data: insertedCert, error: insertError } = await supabase
          .from('certificates')
          .insert([
            {
              student_id: studentId,
              curriculum_id: resolvedCurriculumId,
              verification_code: newCode,
              certificate_type: isQuranTrack ? 'ijazah' : 'achievement'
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
          (isQuranTrack
            ? t('exams.defaultExamTargetQuran', 'اختبار المنهج القرآني')
            : t('exams.defaultExamTargetGeneral', 'اختبار المنهج الدراسي')),
        score: log.final_score,
        date: formatExamDate(log.date, currentLang),
        verificationCode: certCode,
        academyName:
          academyDisplayName ||
          t('exams.defaultAcademyName', 'الأكاديمية التعليمية'),
        tajweedGrade: log.tajweed_grade
      });

      setIsCertModalOpen(true);
    } catch (err) {
      console.error('🚨 خطأ أثناء إصدار أو فتح الشهادة:', err);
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

  const normalizedQuery = searchQuery.toLowerCase().trim();
  const filteredLogs = examLogs.filter((log) => {
    const studentName = formatStudentName(log.students?.name).toLowerCase();
    const itemTitle = toSafeText(log.curriculum_items?.title, currentLang).toLowerCase();
    const content = (log.notes || log.exam_scope || itemTitle || '').toLowerCase();
    return studentName.includes(normalizedQuery) || content.includes(normalizedQuery);
  });

  return (
    <div className="p-1 font-cairo">
      <PageLayout
        title={
          isQuranTrack
            ? t('exams.titleQuran', 'لوحة رصد الاختبارات والترقيات القرآنية الرسمية')
            : t('exams.titleGeneral', 'لوحة رصد الاختبارات والتقييمات الأكاديمية')
        }
        subtitle={t('exams.subtitle', {
          mistakeWeight,
          promptWeight,
          defaultValue: `نظام التقييم والاختبارات المعتمدة (خصم الخطأ: ${mistakeWeight} درجات | خصم التنبيه: ${promptWeight} درجات).`
        })}
        icon={Award}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        searchPlaceholder={t(
          'exams.searchPlaceholder',
          'ابحث باسم الطالب أو مادة الاختبار لاستعراض الشهادات المعتمدة...'
        )}
        totalCount={examLogs.length}
        filteredCount={filteredLogs.length}
        hasActiveFilters={Boolean(normalizedQuery)}
        onResetFilters={() => setSearchQuery('')}
        onRefresh={fetchExamLogs}
        countUnitText={t('exams.unit', 'اختبار')}
        isRtl={isRtl}
        t={t}
      >
        <div className="space-y-6">
          {/* نموذج إجراء الاختبار */}
          <div className={`${UI.card} p-6`}>
            <h2 className="text-base font-bold text-semantic-textPrimary mb-5 flex items-center gap-2 m-0">
              <GraduationCap className="text-semantic-actionPrimary w-5 h-5 shrink-0" />
              <span>{t('exams.conductExam', 'عقد لجنة اختبار وإصدار تقييم موثق')}</span>
            </h2>

            {feedbackMsg.text && (
              <div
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
                  {t('exams.selectStudent', 'اختر الطالب الخاضع للاختبار')}
                </label>
                <select
                  value={selectedStudent}
                  onChange={(e) => setSelectedStudent(e.target.value)}
                  className={UI.input}
                >
                  <option value="">
                    {t('exams.selectStudentPlaceholder', '-- ابحث واختر الطالب --')}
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
                  {t('exams.assessmentScope', 'مستوى ونوع الاختبار الرسمي')}
                </label>
                <select
                  value={examType}
                  onChange={(e) => setExamType(e.target.value)}
                  className={UI.input}
                >
                  {isQuranTrack ? (
                    <>
                      <option value="surah">
                        {t('exams.types.surah', 'سورة قصيرة / كاملة')}
                      </option>
                      <option value="juz">
                        {t('exams.types.juz', 'اختبار جزء قرآن كامل (مثال: جزء عم)')}
                      </option>
                      <option value="verses">
                        {t('exams.types.verses', 'مجموعة آيات محددة ومقاطع')}
                      </option>
                    </>
                  ) : (
                    <>
                      <option value="unit">
                        {t('exams.types.unit', 'وحدة أو باب دراسي')}
                      </option>
                      <option value="module">
                        {t('exams.types.module', 'اختبار منهج أو مقرر كامل')}
                      </option>
                      <option value="lesson">
                        {t('exams.types.lesson', 'دروس أو فقرات محددة')}
                      </option>
                    </>
                  )}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-semantic-textSecondary mb-2">
                  {t('exams.curriculumItemLabel', 'عنصر المنهج المرتبط (اختياري)')}
                </label>
                <select
                  value={selectedCurriculumItemId}
                  onChange={(e) => setSelectedCurriculumItemId(e.target.value)}
                  className={UI.input}
                >
                  <option value="">
                    {t('exams.curriculumItemPlaceholder', '-- بدون ربط مباشر بعنصر --')}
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
                {t('exams.examTarget', 'المحتوى الدقيق للجنة الاختبار')}
              </label>
              <input
                type="text"
                value={examContent}
                onChange={(e) => setExamContent(e.target.value)}
                placeholder={
                  isQuranTrack
                    ? t('exams.examTargetPlaceholderQuran', 'مثال: سورة البقرة كاملة، أو ربع يس')
                    : t('exams.examTargetPlaceholderGeneral', 'مثال: الوحدة الأولى - أحكام التجويد أو النحو')
                }
                className={UI.input}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 mb-6">
              <div className="p-4 rounded-xl border border-semantic-danger/20 bg-semantic-surfaceInput text-center">
                <span className="block text-xs font-bold text-semantic-danger mb-3">
                  {isQuranTrack
                    ? t('exams.fullErrorsQuran', 'الخطأ الكامل (نسيان/تبديل كلمة)')
                    : t('exams.fullErrorsGeneral', 'الأخطاء الجوهرية في الإجابة')}
                </span>
                <div className="flex items-center justify-center gap-4">
                  <button
                    type="button"
                    onClick={() => setFullErrors((prev) => Math.max(0, prev - 1))}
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
                    className="w-9 h-9 rounded-full bg-semantic-danger text-semantic-textPrimary flex items-center justify-center transition-opacity hover:opacity-90 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
                <span className="block text-[10px] text-semantic-textMuted mt-2">
                  (-{mistakeWeight} {t('exams.ptsEach', 'درجات للخطأ')})
                </span>
              </div>

              <div className="p-4 rounded-xl border border-semantic-actionPrimary/25 bg-semantic-surfaceInput text-center">
                <span className="block text-xs font-bold text-semantic-actionPrimary mb-3">
                  {isQuranTrack
                    ? t('exams.warningsQuran', 'الردة / التنبيه (مساعدة الفتح للشيخ)')
                    : t('exams.warningsGeneral', 'التنبيهات والتصويبات الإرشادية')}
                </span>
                <div className="flex items-center justify-center gap-4">
                  <button
                    type="button"
                    onClick={() => setWarnings((prev) => Math.max(0, prev - 1))}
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
                    className={`${UI.btnPrimary} w-9 h-9 p-0 rounded-full flex items-center justify-center`}
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
                <span className="block text-[10px] text-semantic-textMuted mt-2">
                  (-{promptWeight} {t('exams.ptsEachWarning', 'درجات للتنبيه')})
                </span>
              </div>
            </div>

            <div className="mb-5">
              <label className="block text-xs font-bold text-semantic-textSecondary mb-3">
                {isQuranTrack
                  ? t('exams.tajweedQualityQuran', 'جودة الأداء النغمي والتجويد الفطري')
                  : t('exams.tajweedQualityGeneral', 'جودة الإلقاء والإتقان العام')}
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {[
                  {
                    id: 'excellent',
                    label: isQuranTrack
                      ? t('exams.tajweed.excellentQuran', 'ممتاز ومجود')
                      : t('exams.tajweed.excellentGeneral', 'ممتاز وإتقان عالٍ')
                  },
                  {
                    id: 'good',
                    label: isQuranTrack
                      ? t('exams.tajweed.goodQuran', 'حسن التلاوة والأداء')
                      : t('exams.tajweed.goodGeneral', 'جيد ومستقر')
                  },
                  {
                    id: 'needs_work',
                    label: isQuranTrack
                      ? t('exams.tajweed.needsWorkQuran', 'بحاجة لضبط المخارج والمدود')
                      : t('exams.tajweed.needsWorkGeneral', 'بحاجة إلى متابعة إضافية')
                  }
                ].map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setTajweedRating(item.id)}
                    className={`p-3 text-xs font-bold rounded-xl border transition-all cursor-pointer ${
                      tajweedRating === item.id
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
                {t('exams.notes', 'عبارة ثناء ورسالة تقديرية تظهر بالشهادة')}
              </label>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder={
                  isQuranTrack
                    ? t(
                        'exams.notesPlaceholderQuran',
                        'مثال: أداء راسخ وتلاوة يملؤها الخشوع، بارك الله في حفظك.'
                      )
                    : t(
                        'exams.notesPlaceholderGeneral',
                        'مثال: اجتياز متميز وفهم واضح لموضوعات المنهج، مع أطيب التمنيات بالتوفيق.'
                      )
                }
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
                {t('exams.scoreLabel', 'الدرجة المستحقة الإجمالية للاختبار:')}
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
                  ? t('exams.submitting', 'جاري توثيق الدرجة...')
                  : t(
                      'exams.submit',
                      'اعتماد نتيجة الاختبار الحالية وإدراجها بلوحة الشرف'
                    )}
              </span>
            </button>
          </div>

          {/* سجل التقييمات والشهادات */}
          <div className={`${UI.card} p-5`}>
            {loadingLogs ? (
              <div className="text-center text-semantic-actionPrimary py-6 text-xs font-bold flex items-center justify-center gap-2">
                <Loader2 className="animate-spin w-4 h-4" />
                <span>{t('exams.loadingLogs', 'جاري تحميل سجل اللجان والشهادات...')}</span>
              </div>
            ) : filteredLogs.length === 0 ? (
              <div className="text-center text-semantic-textMuted py-8 text-xs">
                {t('exams.noLogs', 'لا توجد اختبارات مسجلة تطابق مدخلاتك حالياً.')}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table
                  className="w-full text-xs"
                  style={{ textAlign: isRtl ? 'right' : 'left' }}
                >
                  <thead>
                    <tr className="border-b border-semantic-borderCard text-semantic-textSecondary font-bold">
                      <th className="pb-3 px-3">{t('exams.table.student', 'الطالب')}</th>
                      <th className="pb-3 px-3">
                        {t('exams.table.scope', 'المستوى ونطاق التميز')}
                      </th>
                      <th className="pb-3 px-3 text-center">
                        {t('exams.table.score', 'الدرجة الموثقة')}
                      </th>
                      <th className="pb-3 px-3 text-center">
                        {t('exams.table.tajweed', 'التقييم والأداء')}
                      </th>
                      <th className="pb-3 px-3 text-center">
                        {t('exams.table.date', 'تاريخ اللجنة')}
                      </th>
                      <th className="pb-3 px-3 text-center">
                        {t('exams.table.certificate', 'الشهادة')}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-semantic-borderCard font-medium">
                    {filteredLogs.map((log) => {
                      const studentName =
                        formatStudentName(log.students?.name) ||
                        t('exams.studentUnavailable', 'طالب غير متوفر');
                      const examSummary = getExamSummaryText(log);
                      const scopeLabel = log.exam_scope || log.exam_type;
                      const canIssueCert = Number(log.final_score) >= 75;
                      const isThisIssuing = issuingCertId === log.id;

                      return (
                        <tr
                          key={log.id}
                          className="hover:bg-semantic-surfaceInput transition-colors text-semantic-textPrimary"
                        >
                          <td className="py-3.5 px-3 font-bold">{studentName}</td>
                          <td className="py-3.5 px-3">
                            <span className="bg-semantic-surfaceInput border border-semantic-borderInput text-[10px] px-1.5 py-0.5 rounded text-semantic-textSecondary mx-1">
                              {scopeLabel === 'surah'
                                ? t('exams.types.surahShort', 'سورة')
                                : scopeLabel === 'juz'
                                ? t('exams.types.juzShort', 'جزء')
                                : scopeLabel === 'verses'
                                ? t('exams.types.versesShort', 'آيات')
                                : scopeLabel || t('exams.types.generalShort', 'اختبار')}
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
                              ? t('exams.tajweed.excellentShort', 'امتياز')
                              : log.tajweed_grade === 'good'
                              ? t('exams.tajweed.goodShort', 'جيد')
                              : t('exams.tajweed.needsWorkShort', 'متابعة')}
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
                              title={t('exams.viewCertTitle', 'عرض وطباعة شهادة التقدير')}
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
        </div>
      </PageLayout>

      {/* نافذة الشهادة الموثقة */}
      <CertificateModal
        isOpen={isCertModalOpen}
        onClose={() => setIsCertModalOpen(false)}
        certData={selectedCertData}
        isRtl={isRtl}
      />
    </div>
  );
}
