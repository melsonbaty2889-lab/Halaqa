import { useState, useCallback, useRef } from 'react';
import { supabase } from '@/lib/supabase';
import { toSafeText } from '@/hooks/useCurriculumManagement';

const SUPPORTED_LANGS = ['ar', 'en', 'fr', 'tr', 'ur', 'id'];

const buildLocalizedText = (existingVal, text, lang = 'ar') => {
  const clean = (text || '').trim();
  const base = {};
  if (existingVal && typeof existingVal === 'object') {
    for (const key of SUPPORTED_LANGS) {
      if (typeof existingVal[key] === 'string' && existingVal[key].trim()) {
        base[key] = existingVal[key].trim();
      }
    }
  }
  const normalized = String(lang || 'ar').split('-')[0].toLowerCase();
  const activeKey = SUPPORTED_LANGS.includes(normalized) ? normalized : 'ar';
  base[activeKey] = clean;
  return base;
};

const normalizeOptions = (options, lang = 'ar') => {
  if (!Array.isArray(options)) return [];
  return options
    .map((opt, idx) => {
      if (typeof opt === 'string') {
        const value = opt.trim();
        return value ? { id: String(idx + 1), label: value } : null;
      }
      if (opt && typeof opt === 'object') {
        const label = toSafeText(opt.label ?? opt.text ?? opt.value, lang).trim();
        const id = String(opt.id ?? opt.value ?? idx + 1).trim();
        return label ? { id, label } : null;
      }
      return null;
    })
    .filter(Boolean);
};

export default function useCurriculumQuestions({
  academyId,
  currentLang = 'ar',
} = {}) {
  const [questions, setQuestions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const inFlightFetchRef = useRef({ itemId: null, promise: null });
  const normalizedLang = String(currentLang || 'ar').split('-')[0].toLowerCase();

  const fetchQuestions = useCallback(
    async (curriculumItemId) => {
      if (!curriculumItemId) {
        setQuestions([]);
        return [];
      }

      if (
        inFlightFetchRef.current.itemId === curriculumItemId &&
        inFlightFetchRef.current.promise
      ) {
        return inFlightFetchRef.current.promise;
      }

      setLoading(true);
      setError('');

      const requestPromise = (async () => {
        try {
          const { data, error: fetchErr } = await supabase
            .from('curriculum_questions')
            .select(
              'id, curriculum_item_id, question_type, question_text, options, points, order_index, is_active'
            )
            .eq('curriculum_item_id', curriculumItemId)
            .eq('is_active', true)
            .order('order_index', { ascending: true });

          if (fetchErr) throw fetchErr;

          const formatted = (data || []).map((q) => {
            const formattedOptions =
              q.question_type === 'true_false'
                ? [
                    {
                      id: 'true',
                      label: toSafeText(q.options?.[0]?.label, normalizedLang) || 'true',
                    },
                    {
                      id: 'false',
                      label: toSafeText(q.options?.[1]?.label, normalizedLang) || 'false',
                    },
                  ]
                : normalizeOptions(q.options, normalizedLang);

            return {
              ...q,
              displayText: toSafeText(q.question_text, normalizedLang),
              formattedOptions,
            };
          });

          setQuestions(formatted);
          return formatted;
        } catch (err) {
          setError(err?.message || 'fetch_questions_failed');
          setQuestions([]);
          return [];
        } finally {
          setLoading(false);
          if (inFlightFetchRef.current.itemId === curriculumItemId) {
            inFlightFetchRef.current = { itemId: null, promise: null };
          }
        }
      })();

      inFlightFetchRef.current = { itemId: curriculumItemId, promise: requestPromise };
      return requestPromise;
    },
    [normalizedLang]
  );

  const fetchQuestionCorrectAnswer = useCallback(async (questionId) => {
    if (!questionId) return { ok: false, answer: '', reason: 'missing_id' };
    try {
      const { data, error: ansErr } = await supabase.rpc('get_question_correct_answer', {
        p_question_id: questionId,
      });
      if (ansErr) return { ok: false, answer: '', reason: ansErr.message || 'rpc_failed' };
      const answer = data === null || data === undefined ? '' : String(data).trim();
      if (!answer) return { ok: false, answer: '', reason: 'empty' };
      return { ok: true, answer, reason: null };
    } catch (err) {
      return { ok: false, answer: '', reason: err?.message || 'exception' };
    }
  }, []);

  const saveQuestion = useCallback(
    async ({
      id = null,
      curriculumItemId,
      questionType = 'multiple_choice',
      questionText,
      options = [],
      correctAnswer,
      points = 1,
    }) => {
      const cleanText = (questionText || '').trim();
      if (!curriculumItemId || !cleanText || saving) return false;

      const resolvedType = questionType === 'true_false' ? 'true_false' : 'multiple_choice';
      const cleanOptions =
        resolvedType === 'true_false'
          ? [
              { id: 'true', label: options[0]?.label || 'true' },
              { id: 'false', label: options[1]?.label || 'false' },
            ]
          : normalizeOptions(options, normalizedLang);

      if (resolvedType === 'multiple_choice' && cleanOptions.length < 2) {
        setError('min_two_options');
        return false;
      }

      const cleanCorrect = String(correctAnswer ?? '').trim();
      if (!cleanCorrect) {
        setError('correct_answer_required');
        return false;
      }

      setSaving(true);
      setError('');
      try {
        const existing = id ? questions.find((q) => q.id === id) : null;
        const parsedPoints = Math.max(1, Math.trunc(Number(points) || 1));

        const payload = {
          curriculum_item_id: curriculumItemId,
          question_type: resolvedType,
          question_text: buildLocalizedText(
            existing?.question_text,
            cleanText,
            normalizedLang
          ),
          options: cleanOptions,
          correct_answer: cleanCorrect,
          points: parsedPoints,
          updated_at: new Date().toISOString(),
        };

        if (id) {
          const { error: updErr } = await supabase
            .from('curriculum_questions')
            .update(payload)
            .eq('id', id);
          if (updErr) throw updErr;
        } else {
          const nextOrder =
            questions.reduce((maxVal, q) => Math.max(maxVal, Number(q.order_index) || 0), 0) +
            1;
          const insertRow = {
            ...payload,
            order_index: nextOrder,
            is_active: true,
          };
          const { error: insErr } = await supabase
            .from('curriculum_questions')
            .insert([insertRow]);
          if (insErr) throw insErr;
        }

        await fetchQuestions(curriculumItemId);
        return true;
      } catch (err) {
        setError(err?.message || 'save_question_failed');
        return false;
      } finally {
        setSaving(false);
      }
    },
    [saving, questions, normalizedLang, fetchQuestions]
  );

  const deleteQuestion = useCallback(
    async (questionId, curriculumItemId) => {
      if (!questionId || saving) return false;
      setSaving(true);
      setError('');
      try {
        const { error: delErr } = await supabase
          .from('curriculum_questions')
          .delete()
          .eq('id', questionId);
        if (delErr) throw delErr;

        if (curriculumItemId) {
          await fetchQuestions(curriculumItemId);
        } else {
          setQuestions((prev) => prev.filter((q) => q.id !== questionId));
        }
        return true;
      } catch (err) {
        setError(err?.message || 'delete_question_failed');
        return false;
      } finally {
        setSaving(false);
      }
    },
    [saving, fetchQuestions]
  );

  const submitStudentAnswers = useCallback(
    async ({
      studentId,
      curriculumItemId,
      answersByQuestionId = {},
      passingScore = 70,
      targetAcademyId = academyId,
    }) => {
      if (!studentId || !curriculumItemId || saving) {
        return { success: false };
      }

      if (!targetAcademyId) {
        const msg = 'missing_academy_id';
        setError(msg);
        return { success: false, error: msg };
      }

      setSaving(true);
      setError('');
      try {
        const { data, error: rpcErr } = await supabase.rpc('submit_curriculum_quiz', {
          p_curriculum_item_id: curriculumItemId,
          p_student_id: studentId,
          p_answers: answersByQuestionId || {},
          p_passing_score: Number.isFinite(Number(passingScore)) ? Number(passingScore) : 70,
        });

        if (rpcErr) throw rpcErr;
        if (!data?.success) {
          return { success: false };
        }

        return {
          success: true,
          progressId: data.progress_id,
          scorePercent: Number(data.scorePercent ?? 0),
          bestScorePercent: Number(data.bestScorePercent ?? data.scorePercent ?? 0),
          correctCount: Number(data.correctCount ?? 0),
          totalQuestions: Number(data.totalQuestions ?? 0),
          passingScore: Number(data.passingScore ?? passingScore ?? 70),
          passed: Boolean(data.passed),
          status: data.status,
          details: Array.isArray(data.details) ? data.details : [],
        };
      } catch (err) {
        const msg = err?.message || 'submit_quiz_failed';
        setError(msg);
        return { success: false, error: err };
      } finally {
        setSaving(false);
      }
    },
    [academyId, saving]
  );

  return {
    questions,
    loading,
    saving,
    error,
    fetchQuestions,
    fetchQuestionCorrectAnswer,
    saveQuestion,
    deleteQuestion,
    submitStudentAnswers,
  };
}
