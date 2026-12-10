// src/components/Quran/AiRecitation.jsx
import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Mic,
  Square,
  Sparkles,
  CheckCircle2,
  Loader2,
  BookOpen,
  User,
  RotateCcw,
  Send,
  History,
  MessageSquare,
  Check
} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { Card, Btn, Input, Select } from '@/components/UI';
import { UI } from '@/theme/styles.js';
import { toArabicIndic, normalizeQuranText, cleanAyahText } from '@/utils/quranUtils';

const getEntityLabel = (val, lang = 'ar') => {
  if (!val) return '';
  if (typeof val === 'string' || typeof val === 'number') return String(val);
  if (typeof val === 'object') {
    return val[lang] || val.ar || val.en || Object.values(val)[0] || '';
  }
  return String(val);
};

export default function AiRecitation({
  academyId,
  students = [],
  session,
  userRole = 'student',
  isRtl: propIsRtl,
  initialSurah = 1,
  onSurahChange
}) {
  const { t, i18n } = useTranslation();
  const langCode = (i18n?.language || 'ar').split('-')[0].toLowerCase();
  const isRtl =
    typeof propIsRtl === 'boolean'
      ? propIsRtl
      : i18n?.dir
      ? i18n.dir() === 'rtl'
      : ['ar', 'ur'].includes(langCode);

  const normalizedRole = String(userRole || 'student').toLowerCase().trim();
  const canReviewLogs = ['admin', 'super_admin', 'teacher'].includes(normalizedRole);
  const isStudentMode = !canReviewLogs;

  const [surahsList, setSurahsList] = useState([]);
  const [selectedSurah, setSelectedSurah] = useState(Number(initialSurah) || 1);
  const [surahAyahs, setSurahAyahs] = useState([]);
  const [fromAyah, setFromAyah] = useState(1);
  const [toAyah, setToAyah] = useState(7);
  const [loadingSurah, setLoadingSurah] = useState(false);

  const [selectedStudentId, setSelectedStudentId] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const [audioBlob, setAudioBlob] = useState(null);
  const [audioBlobUrl, setAudioBlobUrl] = useState('');
  const [transcript, setTranscript] = useState('');
  const [analysisResult, setAnalysisResult] = useState(null);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  const [logs, setLogs] = useState([]);
  const [loadingLogs, setLoadingLogs] = useState(false);
  const [logsError, setLogsError] = useState('');
  const [reviewNotes, setReviewNotes] = useState({});
  const [updatingLogId, setUpdatingLogId] = useState(null);

  const mediaRecorderRef = useRef(null);
  const mediaStreamRef = useRef(null);
  const audioChunksRef = useRef([]);
  const speechRecognitionRef = useRef(null);
  const activeBlobUrlRef = useRef('');

  const revokeCurrentBlobUrl = useCallback(() => {
    if (activeBlobUrlRef.current && typeof URL !== 'undefined') {
      try {
        URL.revokeObjectURL(activeBlobUrlRef.current);
      } catch {
        // Ignored
      }
      activeBlobUrlRef.current = '';
    }
    setAudioBlobUrl('');
  }, []);

  useEffect(() => {
    const parsed = Number(initialSurah);
    if (parsed >= 1 && parsed <= 114) {
      setSelectedSurah(parsed);
    }
  }, [initialSurah]);

  const handleSelectSurah = (surahNum) => {
    const parsed = Number(surahNum) || 1;
    setSelectedSurah(parsed);
    onSurahChange?.(parsed);
  };

  const cleanupRecordingResources = useCallback(() => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      try {
        mediaRecorderRef.current.stop();
      } catch {
        // Ignored
      }
    }
    mediaRecorderRef.current = null;

    if (mediaStreamRef.current) {
      try {
        mediaStreamRef.current.getTracks().forEach((track) => track.stop());
      } catch {
        // Ignored
      }
      mediaStreamRef.current = null;
    }

    if (speechRecognitionRef.current) {
      try {
        speechRecognitionRef.current.stop();
      } catch {
        // Ignored
      }
      speechRecognitionRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      cleanupRecordingResources();
      revokeCurrentBlobUrl();
    };
  }, [cleanupRecordingResources, revokeCurrentBlobUrl]);

  useEffect(() => {
    if (!Array.isArray(students) || students.length === 0) return;
    if (selectedStudentId) return;

    const currentUserId = session?.user?.id;
    const matchedStudent = students.find(
      (s) => s.user_id === currentUserId || s.profile_id === currentUserId || s.id === currentUserId
    );
    if (matchedStudent) {
      setSelectedStudentId(matchedStudent.id);
    } else if (students.length === 1) {
      setSelectedStudentId(students[0].id);
    }
  }, [students, session?.user?.id, selectedStudentId]);

  useEffect(() => {
    if (!isStudentMode) return;
    let active = true;
    fetch('https://api.alquran.cloud/v1/surah')
      .then((res) => res.json())
      .then((data) => {
        if (active && data?.code === 200) {
          setSurahsList(data.data || []);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [isStudentMode]);

  useEffect(() => {
    if (!isStudentMode) return;
    let active = true;
    setLoadingSurah(true);
    setAnalysisResult(null);

    fetch(`https://api.alquran.cloud/v1/surah/${selectedSurah}/quran-uthmani`)
      .then((res) => res.json())
      .then((data) => {
        if (!active) return;
        if (data?.code === 200 && Array.isArray(data.data?.ayahs)) {
          const ayahs = data.data.ayahs;
          setSurahAyahs(ayahs);
          setFromAyah(1);
          setToAyah(Math.min(ayahs.length, 7));
        }
        setLoadingSurah(false);
      })
      .catch(() => {
        if (active) setLoadingSurah(false);
      });

    return () => {
      active = false;
    };
  }, [isStudentMode, selectedSurah]);

  const fetchRecitationLogs = useCallback(async () => {
    if (!academyId) return;
    setLoadingLogs(true);
    setLogsError('');
    try {
      let query = supabase
        .from('ai_recitation_logs')
        .select('*')
        .eq('academy_id', academyId)
        .order('created_at', { ascending: false })
        .limit(15);

      if (!canReviewLogs && selectedStudentId) {
        query = query.eq('student_id', selectedStudentId);
      }

      const { data, error } = await query;
      if (error) throw error;

      const rows = Array.isArray(data) ? data : [];
      const enrichedLogs = await Promise.all(
        rows.map(async (row) => {
          if (!row.audio_url) return { ...row, playable_audio_url: null };
          if (
            String(row.audio_url).startsWith('http') ||
            String(row.audio_url).startsWith('blob:')
          ) {
            return { ...row, playable_audio_url: row.audio_url };
          }

          try {
            const { data: signedData } = await supabase.storage
              .from('recordings')
              .createSignedUrl(row.audio_url, 3600);

            return {
              ...row,
              playable_audio_url: signedData?.signedUrl || null
            };
          } catch {
            return { ...row, playable_audio_url: null };
          }
        })
      );

      setLogs(enrichedLogs);
    } catch (err) {
      setLogsError(
        err?.message ||
          t('aiRecitation.loadLogsError', 'تعذر تحميل سجل التسميعات الذكية.')
      );
    } finally {
      setLoadingLogs(false);
    }
  }, [academyId, canReviewLogs, selectedStudentId, t]);

  useEffect(() => {
    fetchRecitationLogs();
  }, [fetchRecitationLogs]);

  const targetAyahsSlice = useMemo(() => {
    const start = Math.max(1, Number(fromAyah) || 1);
    const end = Math.max(start, Number(toAyah) || start);
    return surahAyahs.filter((a) => a.numberInSurah >= start && a.numberInSurah <= end);
  }, [surahAyahs, fromAyah, toAyah]);

  const targetQuranText = useMemo(() => {
    return targetAyahsSlice
      .map((a) => cleanAyahText(a.text, a.numberInSurah, selectedSurah))
      .join(' ');
  }, [targetAyahsSlice, selectedSurah]);

  const compareRecitation = useCallback(
    (spokenText) => {
      const normalizedTarget = normalizeQuranText(targetQuranText);
      const normalizedSpoken = normalizeQuranText(spokenText);

      const targetWords = normalizedTarget ? normalizedTarget.split(' ') : [];
      const spokenWords = normalizedSpoken ? normalizedSpoken.split(' ') : [];

      if (targetWords.length === 0 || spokenWords.length === 0) {
        return { accuracy_score: 0, mistakes_detected: [] };
      }

      let matchedCount = 0;
      const mistakes = [];
      for (let i = 0; i < targetWords.length; i += 1) {
        if (targetWords[i] === spokenWords[i]) {
          matchedCount += 1;
        } else {
          mistakes.push({
            position: i + 1,
            expected: targetWords[i],
            actual: spokenWords[i] || ''
          });
        }
      }

      const accuracy = Math.max(
        0,
        Math.min(100, Number(((matchedCount / targetWords.length) * 100).toFixed(2)))
      );

      return {
        accuracy_score: accuracy,
        mistakes_detected: mistakes
      };
    },
    [targetQuranText]
  );

  const startRecording = async () => {
    setFeedback({ type: '', text: '' });
    setAnalysisResult(null);
    cleanupRecordingResources();
    revokeCurrentBlobUrl();
    setAudioBlob(null);

    try {
      if (typeof navigator !== 'undefined' && navigator.mediaDevices?.getUserMedia) {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        mediaStreamRef.current = stream;
        const recorder = new MediaRecorder(stream);
        audioChunksRef.current = [];

        recorder.ondataavailable = (e) => {
          if (e.data && e.data.size > 0) {
            audioChunksRef.current.push(e.data);
          }
        };

        recorder.onstop = () => {
          const blob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
          const url = URL.createObjectURL(blob);
          activeBlobUrlRef.current = url;
          setAudioBlob(blob);
          setAudioBlobUrl(url);
          if (mediaStreamRef.current) {
            mediaStreamRef.current.getTracks().forEach((track) => track.stop());
            mediaStreamRef.current = null;
          }
        };

        mediaRecorderRef.current = recorder;
        recorder.start();
      }

      const SpeechRecognition =
        typeof window !== 'undefined' &&
        (window.SpeechRecognition || window.webkitSpeechRecognition);

      if (SpeechRecognition) {
        const recognition = new SpeechRecognition();
        recognition.lang = 'ar-SA';
        recognition.continuous = true;
        recognition.interimResults = true;

        recognition.onresult = (event) => {
          let fullTranscript = '';
          for (let i = 0; i < event.results.length; i += 1) {
            fullTranscript += `${event.results[i][0].transcript} `;
          }
          setTranscript(fullTranscript.trim());
        };

        recognition.onerror = () => {
          // Ignored
        };

        speechRecognitionRef.current = recognition;
        recognition.start();
      }

      setIsRecording(true);
    } catch {
      setIsRecording(false);
      setFeedback({
        type: 'error',
        text: t('aiRecitation.micError', 'تعذر الوصول إلى الميكروفون.')
      });
    }
  };

  const stopRecording = () => {
    cleanupRecordingResources();
    setIsRecording(false);

    if (transcript.trim()) {
      setAnalysisResult(compareRecitation(transcript));
    }
  };

  const handleAnalyzeManual = () => {
    setFeedback({ type: '', text: '' });
    setAnalysisResult(compareRecitation(transcript));
  };

  const handleReset = () => {
    cleanupRecordingResources();
    revokeCurrentBlobUrl();
    setIsRecording(false);
    setTranscript('');
    setAudioBlob(null);
    setAnalysisResult(null);
    setFeedback({ type: '', text: '' });
  };

  const handleSaveLog = async () => {
    const effectiveStudentId = selectedStudentId || session?.user?.id || '';
    if (
      !academyId ||
      !effectiveStudentId ||
      !selectedSurah ||
      (!transcript.trim() && !audioBlob && !audioBlobUrl)
    ) {
      setFeedback({
        type: 'error',
        text: t(
          'aiRecitation.missingRequired',
          'يرجى تحديد السورة وتوفير نص أو تسجيل للتلاوة.'
        )
      });
      return;
    }

    setSaving(true);
    setFeedback({ type: '', text: '' });

    try {
      let storedAudioPath = null;

      if (audioBlob) {
        const filePath = `${academyId}/${effectiveStudentId}/${Date.now()}.webm`;
        const { error: uploadError } = await supabase.storage
          .from('recordings')
          .upload(filePath, audioBlob, {
            contentType: 'audio/webm',
            upsert: false
          });

        if (uploadError) throw uploadError;
        storedAudioPath = filePath;
      }

      const evaluated = analysisResult || compareRecitation(transcript);

      const payload = {
        academy_id: academyId,
        student_id: effectiveStudentId,
        surah_id: Number(selectedSurah),
        audio_url: storedAudioPath,
        ai_transcript: transcript.trim(),
        mistakes_detected: evaluated.mistakes_detected,
        accuracy_score: evaluated.accuracy_score,
        status: 'pending_review'
      };

      const { error } = await supabase.from('ai_recitation_logs').insert([payload]);
      if (error) throw error;

      setFeedback({
        type: 'success',
        text: t('aiRecitation.savedSuccess', 'تم حفظ سجل التسميع الذكي بنجاح.')
      });
      await fetchRecitationLogs();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err?.message || t('common.error', 'حدث خطأ')
      });
    } finally {
      setSaving(false);
    }
  };

  const handleReviewDecision = async (logId, newStatus) => {
    if (!canReviewLogs || !logId) return;
    setUpdatingLogId(logId);
    setFeedback({ type: '', text: '' });

    try {
      const noteText = (reviewNotes[logId] || '').trim();
      const { error } = await supabase
        .from('ai_recitation_logs')
        .update({
          status: newStatus,
          teacher_notes: noteText || null,
          reviewed_by: session?.user?.id || null,
          reviewed_at: new Date().toISOString()
        })
        .eq('id', logId)
        .eq('academy_id', academyId);

      if (error) throw error;

      setFeedback({
        type: 'success',
        text: t('aiRecitation.reviewUpdated', 'تم تحديث حالة المراجعة بنجاح.')
      });
      await fetchRecitationLogs();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err?.message || t('common.error', 'حدث خطأ')
      });
    } finally {
      setUpdatingLogId(null);
    }
  };

  const getStudentNameById = useCallback(
    (studentId) => {
      const found = students.find((s) => s.id === studentId);
      return found ? getEntityLabel(found.name || found.full_name, langCode) : studentId;
    },
    [students, langCode]
  );

  const getSurahNameById = useCallback(
    (surahId) => {
      const found = surahsList.find((s) => s.number === Number(surahId));
      if (!found) return `#${surahId}`;
      return isRtl ? found.name : `${found.number}. ${found.englishName}`;
    },
    [surahsList, isRtl]
  );

  const getStatusLabel = useCallback(
    (status) => {
      switch (status) {
        case 'approved_by_teacher':
          return t('aiRecitation.status.approved_by_teacher', 'معتمد من المعلم');
        case 'needs_re_recording':
          return t('aiRecitation.status.needs_re_recording', 'يحتاج إعادة تسجيل');
        default:
          return t('aiRecitation.status.pending_review', 'بانتظار المراجعة');
      }
    },
    [t]
  );

  const surahOptions = useMemo(() => {
    return (surahsList || []).map((s) => ({
      value: s.number,
      label: isRtl ? `${s.number} - ${s.name}` : `${s.number} - ${s.englishName}`
    }));
  }, [surahsList, isRtl]);

  return (
    <div className="space-y-4 font-cairo max-w-5xl mx-auto" dir={isRtl ? 'rtl' : 'ltr'}>
      {isStudentMode && (
        <Card className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Select
              label={t('aiRecitation.selectSurah', 'اختر السورة')}
              value={selectedSurah}
              options={surahOptions}
              onChange={(val) => handleSelectSurah(val)}
              placeholder={t('aiRecitation.selectSurah', 'اختر السورة')}
              dir={isRtl ? 'rtl' : 'ltr'}
              t={t}
            />

            <div>
              <label className="block text-xs font-semibold text-semantic-textSecondary mb-1.5">
                {t('aiRecitation.fromAyah', 'من آية')}
              </label>
              <Input
                type="number"
                min={1}
                max={surahAyahs.length || 286}
                value={fromAyah}
                onChange={(e) => {
                  const val = Math.max(1, Number(e.target.value) || 1);
                  setFromAyah(val);
                  if (val > toAyah) setToAyah(val);
                }}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-semantic-textSecondary mb-1.5">
                {t('aiRecitation.toAyah', 'إلى آية')}
              </label>
              <Input
                type="number"
                min={fromAyah}
                max={surahAyahs.length || 286}
                value={toAyah}
                onChange={(e) =>
                  setToAyah(
                    Math.max(
                      fromAyah,
                      Math.min(surahAyahs.length || 286, Number(e.target.value) || fromAyah)
                    )
                  )
                }
              />
            </div>
          </div>

          <div className="bg-semantic-surfaceInput border border-semantic-borderCard rounded-xl p-4 space-y-2">
            <div className="flex items-center gap-2 text-xs font-bold text-semantic-textSecondary">
              <BookOpen className="w-4 h-4 text-semantic-actionPrimary shrink-0" />
              <span>{t('aiRecitation.targetText', 'النص القرآني المطلوب للتسميع')}</span>
            </div>
            {loadingSurah ? (
              <div className="py-4 flex justify-center text-semantic-actionPrimary">
                <Loader2 className="w-5 h-5 animate-spin" />
              </div>
            ) : (
              <p
                className="text-lg md:text-xl leading-loose text-semantic-textPrimary text-start"
                style={{ fontFamily: "'Amiri Quran', 'Cairo', sans-serif" }}
                dir="rtl"
              >
                {targetAyahsSlice.map((ayah) => (
                  <span key={ayah.number}>
                    {cleanAyahText(ayah.text, ayah.numberInSurah, selectedSurah)}{' '}
                    <span
                      className="text-semantic-success text-sm font-bold select-none"
                      style={{ fontFamily: "'Amiri Quran', 'Cairo', sans-serif" }}
                      dir="rtl"
                    >
                      ﴿{isRtl ? toArabicIndic(ayah.numberInSurah) : ayah.numberInSurah}﴾{' '}
                    </span>
                  </span>
                ))}
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {!isRecording ? (
              <Btn
                type="button"
                variant="primary"
                onClick={startRecording}
                className="w-full py-2.5 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-2"
              >
                <Mic className="w-4 h-4 shrink-0" />
                <span>{t('aiRecitation.startRecording', 'بدء التسجيل الصوتي')}</span>
              </Btn>
            ) : (
              <Btn
                type="button"
                variant="danger"
                onClick={stopRecording}
                className="w-full py-2.5 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-2"
              >
                <Square className="w-4 h-4 fill-current shrink-0" />
                <span>{t('aiRecitation.stopRecording', 'إيقاف وتحليل التلاوة')}</span>
              </Btn>
            )}

            <Btn
              type="button"
              variant="secondary"
              onClick={handleAnalyzeManual}
              className="w-full py-2.5 px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-2"
            >
              <Sparkles className="w-4 h-4 text-semantic-actionPrimary shrink-0" />
              <span>{t('aiRecitation.analyzeBtn', 'تحليل ومقارنة التلاوة')}</span>
            </Btn>

            <Btn
              type="button"
              variant="secondary"
              onClick={handleReset}
              className="w-full py-2.5 px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-2"
            >
              <RotateCcw className="w-4 h-4 shrink-0" />
              <span>{t('aiRecitation.resetBtn', 'إعادة المحاولة')}</span>
            </Btn>
          </div>

          {isRecording && (
            <div className="text-xs font-bold text-semantic-actionPrimary animate-fade-in">
              {t('aiRecitation.recordingNow', 'جاري التسجيل... اقرأ الآيات بوضوح')}
            </div>
          )}

          {audioBlobUrl && <audio controls src={audioBlobUrl} className="w-full h-10 rounded-lg" />}

          <div>
            <label className="block text-xs font-semibold text-semantic-textSecondary mb-1.5">
              {t('aiRecitation.transcriptLabel', 'ما تم التقاطه من تلاوتك')}
            </label>
            <textarea
              rows={3}
              value={transcript}
              onChange={(e) => setTranscript(e.target.value)}
              placeholder={t(
                'aiRecitation.transcriptPlaceholder',
                'سيظهر نص التلاوة هنا أثناء القراءة أو يمكنك كتابته للمطابقة...'
              )}
              dir="rtl"
              className="w-full bg-semantic-surfaceInput border border-semantic-borderInput text-semantic-textPrimary rounded-xl p-3 text-sm focus:outline-none focus:border-semantic-actionPrimary"
            />
          </div>

          {analysisResult && (
            <div className="bg-semantic-surfaceInput border border-semantic-borderCard rounded-xl p-3.5 flex items-center justify-between gap-3 animate-fade-in">
              <div className="flex items-center gap-2 text-xs font-bold text-semantic-textSecondary">
                <CheckCircle2 className="w-4 h-4 text-semantic-success shrink-0" />
                <span>{t('aiRecitation.accuracyLabel', 'نسبة الدقة')}</span>
              </div>
              <span className="px-3 py-1 rounded-lg text-xs font-extrabold bg-semantic-successBg text-semantic-success border border-semantic-successBorder">
                {analysisResult.accuracy_score}%
              </span>
            </div>
          )}

          {feedback.text && (
            <div
              className={
                feedback.type === 'error'
                  ? UI.errorText
                  : 'text-semantic-success text-xs font-semibold animate-fade-in'
              }
            >
              {feedback.text}
            </div>
          )}

          <Btn
            type="button"
            variant="emerald"
            onClick={handleSaveLog}
            disabled={saving}
            className="w-full py-2.5 px-4 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-2"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
            <span>{t('aiRecitation.saveLogBtn', 'حفظ وإرسال للمراجعة')}</span>
          </Btn>
        </Card>
      )}

      <Card className="space-y-3">
        <div className="flex items-center gap-2 border-b border-semantic-borderCard pb-3">
          <History className="w-4 h-4 text-semantic-actionPrimary shrink-0" />
          <h3 className="text-base font-bold text-semantic-textPrimary">
            {t('aiRecitation.recentLogsTitle', 'سجل التسميعات الذكية')}
          </h3>
        </div>

        {!isStudentMode && feedback.text && (
          <div
            className={
              feedback.type === 'error'
                ? UI.errorText
                : 'text-semantic-success text-xs font-semibold animate-fade-in'
            }
          >
            {feedback.text}
          </div>
        )}

        {loadingLogs ? (
          <div className="py-6 flex justify-center text-semantic-actionPrimary">
            <Loader2 className="w-6 h-6 animate-spin" />
          </div>
        ) : logsError ? (
          <div className={`${UI.errorText} text-center py-4`}>{logsError}</div>
        ) : logs.length === 0 ? (
          <p className="text-xs text-semantic-textSecondary text-center py-6">
            {t('aiRecitation.noLogs', 'لا توجد سجلات تسميع ذكي مسجلة حتى الآن.')}
          </p>
        ) : (
          <div className="space-y-3">
            {logs.map((item) => {
              const statusLabel = getStatusLabel(item.status);
              const isApproved = item.status === 'approved_by_teacher';
              const audioSource = item.playable_audio_url || item.audio_url;

              return (
                <div
                  key={item.id}
                  className="bg-semantic-surfaceInput border border-semantic-borderCard rounded-xl p-4 space-y-3"
                >
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div className="flex items-center gap-2 text-xs font-bold text-semantic-textPrimary">
                      <User className="w-4 h-4 text-semantic-success shrink-0" />
                      <span>{getStudentNameById(item.student_id)}</span>
                      <span className="text-semantic-textMuted">•</span>
                      <span className="text-semantic-actionPrimary">
                        {getSurahNameById(item.surah_id)}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <span
                        className="px-2.5 py-0.5 rounded-lg text-xs font-bold bg-semantic-surfaceCard border border-semantic-borderCard text-semantic-textPrimary"
                        dir="ltr"
                      >
                        {item.accuracy_score ?? 0}%
                      </span>
                      <span
                        className={`px-2.5 py-0.5 rounded-lg text-xs font-bold border ${
                          isApproved
                            ? 'bg-semantic-successBg text-semantic-success border-semantic-successBorder'
                            : 'bg-semantic-surfaceCard text-semantic-actionPrimary border-semantic-borderCard'
                        }`}
                      >
                        {statusLabel}
                      </span>
                    </div>
                  </div>

                  {audioSource && (
                    <audio controls src={audioSource} className="w-full h-9 rounded-lg" />
                  )}

                  {item.ai_transcript && (
                    <p className="text-xs text-semantic-textSecondary leading-relaxed" dir="rtl">
                      {item.ai_transcript}
                    </p>
                  )}

                  {item.teacher_notes && (
                    <div className="flex items-center gap-1.5 text-xs text-semantic-success">
                      <MessageSquare className="w-3.5 h-3.5 shrink-0" />
                      <span>{item.teacher_notes}</span>
                    </div>
                  )}

                  {canReviewLogs && (
                    <div className="pt-2 border-t border-semantic-borderCard flex flex-col sm:flex-row gap-2">
                      <Input
                        type="text"
                        value={reviewNotes[item.id] ?? item.teacher_notes ?? ''}
                        onChange={(e) =>
                          setReviewNotes((prev) => ({ ...prev, [item.id]: e.target.value }))
                        }
                        placeholder={t(
                          'aiRecitation.teacherNotesPlaceholder',
                          'أضف ملاحظة المعلم...'
                        )}
                      />
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          disabled={updatingLogId === item.id}
                          onClick={() => handleReviewDecision(item.id, 'approved_by_teacher')}
                          className="px-3 py-2 rounded-xl text-xs font-bold bg-semantic-successBg text-semantic-success border border-semantic-successBorder cursor-pointer flex items-center gap-1 whitespace-nowrap"
                        >
                          <Check className="w-3.5 h-3.5 shrink-0" />
                          <span>{t('aiRecitation.approve', 'اعتماد')}</span>
                        </button>
                        <button
                          type="button"
                          disabled={updatingLogId === item.id}
                          onClick={() => handleReviewDecision(item.id, 'needs_re_recording')}
                          className="px-3 py-2 rounded-xl text-xs font-bold bg-semantic-surfaceCard text-semantic-actionPrimary border border-semantic-borderCard cursor-pointer flex items-center gap-1 whitespace-nowrap"
                        >
                          <span>{t('aiRecitation.reRecord', 'إعادة تسجيل')}</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </Card>
    </div>
  );
}
