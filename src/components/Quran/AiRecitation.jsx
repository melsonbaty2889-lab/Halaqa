// src/components/Quran/AiRecitation.jsx
import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Mic,
  Square,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  Loader2,
  BookOpen,
  User,
  RotateCcw,
  Send,
  History,
  MessageSquare,
  Check,
  X
} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { Card, Btn, Input } from '@/components/UI';
import { UI } from '@/theme/styles.js';
import { toArabicIndic } from '@/utils/quranUtils';

const normalizeQuranText = (text) => {
  if (!text) return '';
  return String(text)
    .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED]/g, '')
    .replace(/ٱ/g, 'ا')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .replace(/[^\u0621-\u064A\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
};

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
  userRole = 'admin',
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
    };
  }, [cleanupRecordingResources]);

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
  }, []);

  useEffect(() => {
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
  }, [selectedSurah]);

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
        .limit(20);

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
      console.error('Error loading ai_recitation_logs:', err);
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
    return targetAyahsSlice.map((a) => a.text).join(' ');
  }, [targetAyahsSlice]);

  const compareRecitation = useCallback(
    (spokenText, hasAudio = false) => {
      const normalizedTarget = normalizeQuranText(targetQuranText);
      const normalizedSpoken = normalizeQuranText(spokenText);

      const targetWords = normalizedTarget ? normalizedTarget.split(' ') : [];
      const spokenWords = normalizedSpoken ? normalizedSpoken.split(' ') : [];

      if (targetWords.length === 0) {
        return { accuracy_score: 0, confidence_score: 0, mistakes_detected: [] };
      }

      if (spokenWords.length === 0) {
        return {
          accuracy_score: 0,
          confidence_score: hasAudio ? 0.35 : 0.1,
          mistakes_detected: targetWords.slice(0, 5).map((word, idx) => ({
            position: idx + 1,
            expected: word,
            actual: '',
            type: 'missing'
          }))
        };
      }

      const mistakes = [];
      let matchedCount = 0;
      const maxLen = Math.max(targetWords.length, spokenWords.length);

      for (let i = 0; i < maxLen; i += 1) {
        const expected = targetWords[i] || '';
        const actual = spokenWords[i] || '';

        if (expected && expected === actual) {
          matchedCount += 1;
        } else if (expected) {
          mistakes.push({
            position: i + 1,
            expected,
            actual,
            type: actual ? 'mismatch' : 'missing'
          });
        } else if (actual) {
          mistakes.push({
            position: i + 1,
            expected: '',
            actual,
            type: 'extra'
          });
        }
      }

      const accuracy = Math.max(
        0,
        Math.min(100, Number(((matchedCount / targetWords.length) * 100).toFixed(2)))
      );

      const coverageRatio = Math.min(1, spokenWords.length / targetWords.length);
      const rawConfidence = (accuracy / 100) * 0.7 + coverageRatio * 0.3;
      const confidenceScore = Number(
        Math.max(0.1, Math.min(0.99, rawConfidence)).toFixed(2)
      );

      return {
        accuracy_score: accuracy,
        confidence_score: confidenceScore,
        mistakes_detected: mistakes
      };
    },
    [targetQuranText]
  );

  const startRecording = async () => {
    setFeedback({ type: '', text: '' });
    setAnalysisResult(null);
    cleanupRecordingResources();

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

        speechRecognitionRef.current = recognition;
        recognition.start();
      }

      setIsRecording(true);
    } catch (err) {
      console.error('Microphone error:', err);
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
      setAnalysisResult(compareRecitation(transcript, true));
    }
  };

  const handleAnalyzeManual = () => {
    setFeedback({ type: '', text: '' });
    setAnalysisResult(compareRecitation(transcript, Boolean(audioBlob || audioBlobUrl)));
  };

  const handleReset = () => {
    cleanupRecordingResources();
    setIsRecording(false);
    setTranscript('');
    setAudioBlob(null);
    setAudioBlobUrl('');
    setAnalysisResult(null);
    setFeedback({ type: '', text: '' });
  };

  const handleSaveLog = async () => {
    if (
      !academyId ||
      !selectedStudentId ||
      !selectedSurah ||
      (!transcript.trim() && !audioBlob && !audioBlobUrl)
    ) {
      setFeedback({
        type: 'error',
        text: t(
          'aiRecitation.missingRequired',
          'يرجى تحديد الطالب والسورة وتوفير نص أو تسجيل للتلاوة.'
        )
      });
      return;
    }

    setSaving(true);
    setFeedback({ type: '', text: '' });

    try {
      let storedAudioPath = null;

      if (audioBlob) {
        const filePath = `${academyId}/${selectedStudentId}/${Date.now()}.webm`;
        const { error: uploadError } = await supabase.storage
          .from('recordings')
          .upload(filePath, audioBlob, {
            contentType: 'audio/webm',
            upsert: false
          });

        if (uploadError) throw uploadError;
        storedAudioPath = filePath;
      }

      const evaluated =
        analysisResult ||
        compareRecitation(transcript, Boolean(storedAudioPath || audioBlobUrl));
      const surahObj = surahsList.find((s) => s.number === Number(selectedSurah));

      const payload = {
        academy_id: academyId,
        student_id: selectedStudentId,
        surah_id: Number(selectedSurah),
        audio_url: storedAudioPath,
        ai_transcript: transcript.trim(),
        mistakes_detected: evaluated.mistakes_detected,
        accuracy_score: evaluated.accuracy_score,
        confidence_score: evaluated.confidence_score,
        status: 'pending_review'
      };

      const { data: insertedLog, error } = await supabase
        .from('ai_recitation_logs')
        .insert([payload])
        .select()
        .single();

      if (error) throw error;

      await supabase.from('activity_logs').insert([
        {
          academy_id: academyId,
          user_id: session?.user?.id || null,
          action: 'ai_recitation_submitted',
          entity_type: 'ai_recitation_logs',
          entity_id: insertedLog?.id || null,
          details: {
            student_id: selectedStudentId,
            surah_id: Number(selectedSurah),
            surah_name: surahObj?.name || String(selectedSurah),
            from_ayah: Number(fromAyah),
            to_ayah: Number(toAyah),
            accuracy_score: evaluated.accuracy_score,
            confidence_score: evaluated.confidence_score
          }
        }
      ]);

      setFeedback({
        type: 'success',
        text: t('aiRecitation.savedSuccess', 'تم حفظ سجل التسميع الذكي بنجاح.')
      });
      await fetchRecitationLogs();
    } catch (err) {
      console.error('Error saving ai_recitation_log:', err);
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
      const reviewedAt = new Date().toISOString();
      const { error } = await supabase
        .from('ai_recitation_logs')
        .update({
          status: newStatus,
          teacher_notes: noteText || null,
          reviewed_by: session?.user?.id || null,
          reviewed_at: reviewedAt
        })
        .eq('id', logId)
        .eq('academy_id', academyId);

      if (error) throw error;

      await supabase.from('activity_logs').insert([
        {
          academy_id: academyId,
          user_id: session?.user?.id || null,
          action: `ai_recitation_${newStatus}`,
          entity_type: 'ai_recitation_logs',
          entity_id: logId,
          details: {
            status: newStatus,
            teacher_notes: noteText || null,
            reviewed_at: reviewedAt
          }
        }
      ]);

      setFeedback({
        type: 'success',
        text: t('aiRecitation.reviewUpdated', 'تم تحديث حالة المراجعة بنجاح.')
      });
      await fetchRecitationLogs();
    } catch (err) {
      console.error('Error updating recitation review:', err);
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
        case 'rejected':
          return t('aiRecitation.status.rejected', 'مرفوض');
        default:
          return t('aiRecitation.status.pending_review', 'بانتظار المراجعة');
      }
    },
    [t]
  );

  return (
    <div className="space-y-4 font-cairo max-w-5xl mx-auto" dir={isRtl ? 'rtl' : 'ltr'}>
      <Card className="space-y-4">
        {/* شبكة اختيار الطالب والسورة والآيات متجاوبة مع الموبايل */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="col-span-2 lg:col-span-1">
            <label className="block text-xs font-semibold text-semantic-textSecondary mb-1.5">
              {t('aiRecitation.selectStudent', 'اختر الطالب')}
            </label>
            <select
              value={selectedStudentId}
              onChange={(e) => setSelectedStudentId(e.target.value)}
              className={UI.input}
            >
              <option value="">
                {students.length === 0
                  ? t('aiRecitation.noStudentsAvailable', 'لا يوجد طلاب متاحون')
                  : t('aiRecitation.selectStudent', 'اختر الطالب')}
              </option>
              {students.map((st) => (
                <option key={st.id} value={st.id}>
                  {getEntityLabel(st.name || st.full_name, langCode)}
                </option>
              ))}
            </select>
          </div>

          <div className="col-span-2 lg:col-span-1">
            <label className="block text-xs font-semibold text-semantic-textSecondary mb-1.5">
              {t('aiRecitation.selectSurah', 'اختر السورة')}
            </label>
            <select
              value={selectedSurah}
              onChange={(e) => handleSelectSurah(e.target.value)}
              className={UI.input}
            >
              {surahsList.map((s) => (
                <option key={s.number} value={s.number}>
                  {isRtl ? `${s.number} - ${s.name}` : `${s.number} - ${s.englishName}`}
                </option>
              ))}
            </select>
          </div>

          <div className="col-span-1">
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

          <div className="col-span-1">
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

        {/* النص القرآني المطلوب للتسميع */}
        <div className="bg-semantic-surfaceInput border border-semantic-borderCard rounded-xl p-4 space-y-2">
          <div className="flex items-center gap-2 text-xs font-bold text-semantic-textSecondary">
            <BookOpen className="w-4 h-4 text-semantic-actionPrimary shrink-0" />
            <span>
              {t('aiRecitation.targetText', 'النص القرآني المطلوب للتسميع')}
            </span>
          </div>
          {loadingSurah ? (
            <div className="py-4 flex justify-center text-semantic-actionPrimary">
              <Loader2 className="w-5 h-5 animate-spin" />
            </div>
          ) : (
            <p
              className="text-lg md:text-xl leading-loose text-semantic-textPrimary text-start"
              dir="rtl"
            >
              {targetAyahsSlice.map((ayah) => (
                <span key={ayah.number}>
                  {ayah.text}{' '}
                  <span className="text-semantic-success text-sm font-bold" dir="ltr">
                    ﴿{isRtl ? toArabicIndic(ayah.numberInSurah) : ayah.numberInSurah}﴾{' '}
                  </span>
                </span>
              ))}
            </p>
          )}
        </div>

        {/* أزرار التحكم بالتسجيل والتحليل */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <div>
            {!isRecording ? (
              <Btn
                type="button"
                variant="primary"
                onClick={startRecording}
                className="w-full py-2.5 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-2"
              >
                <Mic className="w-4 h-4 shrink-0" />
                <span>
                  {t('aiRecitation.startRecording', 'بدء التسجيل الصوتي')}
                </span>
              </Btn>
            ) : (
              <Btn
                type="button"
                variant="danger"
                onClick={stopRecording}
                className="w-full py-2.5 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-2"
              >
                <Square className="w-4 h-4 fill-current shrink-0" />
                <span>
                  {t('aiRecitation.stopRecording', 'إيقاف وتحليل التلاوة')}
                </span>
              </Btn>
            )}
          </div>

          <Btn
            type="button"
            variant="secondary"
            onClick={handleAnalyzeManual}
            className="w-full py-2.5 px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-2"
          >
            <Sparkles className="w-4 h-4 text-semantic-actionPrimary shrink-0" />
            <span>
              {t('aiRecitation.analyzeBtn', 'تحليل ومقارنة التلاوة')}
            </span>
          </Btn>

          <Btn
            type="button"
            variant="secondary"
            onClick={handleReset}
            className="w-full py-2.5 px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-2"
          >
            <RotateCcw className="w-4 h-4 shrink-0" />
            <span>
              {t('aiRecitation.resetBtn', 'إعادة المحاولة')}
            </span>
          </Btn>
        </div>

        {isRecording && (
          <div className="text-xs font-bold text-semantic-actionPrimary animate-fade-in">
            {t('aiRecitation.recordingNow', 'جاري التسجيل... اقرأ الآيات بوضوح')}
          </div>
        )}

        {audioBlobUrl && (
          <audio controls src={audioBlobUrl} className="w-full h-10 rounded-lg" />
        )}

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
          <div className="bg-semantic-surfaceInput border border-semantic-borderCard rounded-xl p-4 space-y-3 animate-fade-in">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <span className="text-xs font-bold text-semantic-textSecondary">
                {t('aiRecitation.accuracyLabel', 'نسبة الدقة')}
              </span>
              <span
                className={`px-3 py-1 rounded-lg text-xs font-extrabold border ${
                  analysisResult.accuracy_score >= 85
                    ? 'bg-semantic-successBg text-semantic-success border-semantic-successBorder'
                    : 'bg-semantic-dangerBg text-semantic-danger border-semantic-danger/30'
                }`}
              >
                {analysisResult.accuracy_score}%
              </span>
            </div>

            <div className="space-y-1.5">
              <div className="text-xs font-bold text-semantic-textSecondary">
                {t('aiRecitation.mistakesLabel', 'الملاحظات والأخطاء المكتشفة')}
              </div>
              {analysisResult.mistakes_detected.length === 0 ? (
                <div className="flex items-center gap-2 text-xs text-semantic-success font-semibold">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>
                    {t('aiRecitation.noMistakes', 'تلاوة ممتازة! لم يتم رصد أخطاء نصية.')}
                  </span>
                </div>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {analysisResult.mistakes_detected.map((m, idx) => (
                    <span
                      key={idx}
                      className="px-2.5 py-1 rounded-lg text-xs bg-semantic-dangerBg text-semantic-danger border border-semantic-danger/30"
                    >
                      {m.type === 'extra'
                        ? `${t('aiRecitation.extraWord', 'كلمة زائدة')}: ${m.actual}`
                        : `${t('aiRecitation.missingWord', 'كلمة ناقصة أو غير مطابقة')}: ${
                            m.expected
                          }${m.actual ? ` (${m.actual})` : ''}`}
                    </span>
                  ))}
                </div>
              )}
            </div>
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
          <span>
            {t('aiRecitation.saveLogBtn', 'حفظ وإرسال للمراجعة')}
          </span>
        </Btn>
      </Card>

      <Card className="space-y-4">
        <div className="flex items-center gap-2 border-b border-semantic-borderCard pb-3">
          <History className="w-4 h-4 text-semantic-actionPrimary shrink-0" />
          <h3 className="text-base font-bold text-semantic-textPrimary">
            {t('aiRecitation.recentLogsTitle', 'سجل التسميعات الذكية')}
          </h3>
        </div>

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
              const isRejected =
                item.status === 'rejected' || item.status === 'needs_re_recording';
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
                            : isRejected
                            ? 'bg-semantic-dangerBg text-semantic-danger border-semantic-danger/30'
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
                      <div className="flex items-center gap-2 flex-wrap shrink-0">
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
                          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                          <span>
                            {t('aiRecitation.reRecord', 'إعادة تسجيل')}
                          </span>
                        </button>
                        <button
                          type="button"
                          disabled={updatingLogId === item.id}
                          onClick={() => handleReviewDecision(item.id, 'rejected')}
                          className="px-3 py-2 rounded-xl text-xs font-bold bg-semantic-dangerBg text-semantic-danger border border-semantic-danger/30 cursor-pointer flex items-center gap-1 whitespace-nowrap"
                        >
                          <X className="w-3.5 h-3.5 shrink-0" />
                          <span>{t('aiRecitation.reject', 'رفض')}</span>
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
