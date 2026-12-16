import { useState, useCallback } from 'react';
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

  const normalizedLang = String(currentLang || 'ar').split('-')[0].toLowerCase();

  const fetchQuestions = useCallback(
    async (curriculumItemId) => {
      if (!curriculumItemId) {
        setQuestions([]);
        return [];
      }

      setLoading(true);
      setError('');
      try {
        const { data, error: fetchErr } = await supabase
          .from('curriculum_questions')
          .select('*')
          .eq('curriculum_item_id', curriculumItemId)
          .eq('is_active', true)
          .order('order_index', { ascending: true });

        if (fetchErr) throw fetchErr;

        const formatted = (data || []).map((q) => {
          const formattedOptions =
            q.question_type === 'true_false'
              ? [
                  { id: 'true', label: toSafeText(q.options?.[0]?.label, normalizedLang) || 'true' },
                  { id: 'false', label: toSafeText(q.options?.[1]?.label, normalizedLang) || 'false' },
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
        const msg = err?.message || '';
        setError(msg);
        setQuestions([]);
        return [];
      } finally {
        setLoading(false);
      }
    },
    [normalizedLang]
  );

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
          const { error: insErr } = await supabase
            .from('curriculum_questions')
            .insert([{ ...payload, order_index: nextOrder, is_active: true }]);
          if (insErr) throw insErr;
        }

        await fetchQuestions(curriculumItemId);
        return true;
      } catch (err) {
        setError(err?.message || '');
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
        setError(err?.message || '');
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
        const list =
          questions.length > 0 ? questions : await fetchQuestions(curriculumItemId);

        let earnedPoints = 0;
        let totalPoints = 0;
        let correctCount = 0;

        const details = list.map((q) => {
          const qPoints = Math.max(1, Number(q.points) || 1);
          totalPoints += qPoints;
          const selected = String(answersByQuestionId[q.id] ?? '');
          const isCorrect = selected !== '' && selected === String(q.correct_answer);
          if (isCorrect) {
            earnedPoints += qPoints;
            correctCount += 1;
          }
          return {
            question_id: q.id,
            selected_answer: selected,
            correct_answer: String(q.correct_answer),
            is_correct: isCorrect,
            points: isCorrect ? qPoints : 0,
          };
        });

        const percentageScore =
          totalPoints > 0 ? Math.round((earnedPoints / totalPoints) * 100) : 0;
        const passed = percentageScore >= Number(passingScore || 70);
        const nowIso = new Date().toISOString();

        const { data: existingRow, error: selErr } = await supabase
          .from('student_progress')
          .select('id, metadata')
          .eq('student_id', studentId)
          .eq('item_id', curriculumItemId)
          .maybeSingle();

        if (selErr) throw selErr;

        const nextMetadata = {
          ...(existingRow?.metadata && typeof existingRow.metadata === 'object'
            ? existingRow.metadata
            : {}),
          last_quiz: {
            score_percent: percentageScore,
            earned_points: earnedPoints,
            total_points: totalPoints,
            correct_count: correctCount,
            total_questions: list.length,
            passed,
            submitted_at: nowIso,
            answers: details,
          },
        };

        if (existingRow?.id) {
          const { error: updErr } = await supabase
            .from('student_progress')
            .update({
              score: percentageScore,
              status: passed ? 'completed' : 'in_progress',
              completed_at: passed ? nowIso : null,
              updated_at: nowIso,
              metadata: nextMetadata,
            })
            .eq('id', existingRow.id);
          if (updErr) throw updErr;
        } else {
          const { error: insErr } = await supabase
            .from('student_progress')
            .insert([
              {
                academy_id: targetAcademyId,
                student_id: studentId,
                item_id: curriculumItemId,
                score: percentageScore,
                status: passed ? 'completed' : 'in_progress',
                started_at: nowIso,
                completed_at: passed ? nowIso : null,
                updated_at: nowIso,
                metadata: nextMetadata,
              },
            ]);
          if (insErr) throw insErr;
        }

        return {
          success: true,
          scorePercent: percentageScore,
          earnedPoints,
          totalPoints,
          correctCount,
          totalQuestions: list.length,
          passed,
          details,
        };
      } catch (err) {
        const msg = err?.message || '';
        setError(msg);
        return { success: false, error: err };
      } finally {
        setSaving(false);
      }
    },
    [academyId, saving, questions, fetchQuestions]
  );

  return {
    questions,
    loading,
    saving,
    error,
    fetchQuestions,
    saveQuestion,
    deleteQuestion,
    submitStudentAnswers,
  };
}
