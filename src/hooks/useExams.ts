import { useState, useCallback } from 'react';
import { supabase } from '@/lib/supabase';
import { toSafeText } from '@/utils/textUtils';

// ── Types & Interfaces ──────────────────────────────────────────

export interface ExamRelationInfo {
  students?: { name?: unknown; halaqa_id?: string | null } | null;
  curriculum_items?: {
    title?: unknown;
    level_id?: string | null;
    curriculum_levels?: { curriculum_id?: string | null } | null;
  } | null;
}

export interface ExamRecord extends ExamRelationInfo {
  id: string;
  academy_id: string;
  student_id: string;
  teacher_id?: string | null;
  halaqa_id?: string | null;
  curriculum_item_id?: string | null;
  exam_type: string;
  exam_scope?: string | null;
  from_surah_id?: number | null;
  to_surah_id?: number | null;
  from_ayah?: number | null;
  to_ayah?: number | null;
  date: string;
  mistakes?: number;
  prompts?: number;
  tajweed_grade?: string | null;
  final_score: number;
  max_score?: number;
  notes?: string | null;
  created_at: string;
  updated_at?: string;
}

export type AddExamInput = Omit<ExamRecord, 'id' | 'created_at' | 'updated_at'> & {
  academy_id?: string;
};

export interface CurriculumItemOption {
  id: string;
  level_id: string;
  curriculum_id: string | null;
  title: string;
  levelTitle: string;
  curriculumTitle: string;
}

export interface AcademyExamContext {
  mistakeWeight: number;
  promptWeight: number;
  learningType: string;
  academyDisplayName: string;
  defaultCurriculumId: string | null;
  curriculumTitlesMap: Record<string, string>;
  halaqaCurriculumMap: Record<string, string>;
  halaqaTeacherMap: Record<string, string>;
  curriculumItems: CurriculumItemOption[];
}

// ── Main Hook ───────────────────────────────────────────────────

export function useExams(academyId?: string | null) {
  const [exams, setExams] = useState<ExamRecord[]>([]);
  const [loading, setLoading] = useState<boolean>(false);

  const isValidAcademyId = Boolean(
    academyId &&
      academyId !== 'undefined' &&
      typeof academyId === 'string' &&
      academyId.trim() !== ''
  );

  // 1. جلب اختبارات طالب محدد أو حلقة معينة
  const fetchExams = useCallback(
    async (studentId?: string, halaqaId?: string) => {
      if (!isValidAcademyId) {
        setLoading(false);
        return;
      }

      setLoading(true);

      try {
        let query = supabase
          .from('exams')
          .select('*')
          .eq('academy_id', academyId!)
          .order('date', { ascending: false });

        if (studentId) query = query.eq('student_id', studentId);
        if (halaqaId) query = query.eq('halaqa_id', halaqaId);

        const { data, error } = await query;
        if (error) throw error;

        setExams((data as ExamRecord[]) || []);
      } catch (err) {
        console.error('Error fetching exams:', err);
        setExams([]);
      } finally {
        setLoading(false);
      }
    },
    [academyId, isValidAcademyId]
  );

  // 2. جلب سجل الاختبارات مع بيانات الطالب وعنصر المنهج المرتبط
  const fetchExamLogsWithRelations = useCallback(async () => {
    if (!isValidAcademyId) {
      setLoading(false);
      setExams([]);
      return;
    }

    setLoading(true);

    try {
      const { data, error } = await supabase
        .from('exams')
        .select(`
          *,
          students (name, halaqa_id),
          curriculum_items (title, level_id, curriculum_levels (curriculum_id))
        `)
        .eq('academy_id', academyId!)
        .order('date', { ascending: false });

      if (error) throw error;

      setExams(Array.isArray(data) ? (data as ExamRecord[]) : []);
    } catch (err) {
      console.error('Error fetching exam logs with relations:', err);
      setExams([]);
    } finally {
      setLoading(false);
    }
  }, [academyId, isValidAcademyId]);

  // 3. جلب سياق الأكاديمية والحلقات والمناهج وعناصرها
  const fetchAcademyContext = useCallback(
    async (lang = 'ar'): Promise<AcademyExamContext | null> => {
      if (!isValidAcademyId) return null;

      try {
        let mistakeWeight = 5;
        let promptWeight = 2;
        let learningType = 'islamic_studies';
        let academyDisplayName = '';
        let defaultCurriculumId: string | null = null;
        const curriculumTitlesMap: Record<string, string> = {};
        const halaqaCurriculumMap: Record<string, string> = {};
        const halaqaTeacherMap: Record<string, string> = {};
        let curriculumItems: CurriculumItemOption[] = [];

        const { data: academyRow, error: academyErr } = await supabase
          .from('academies')
          .select('id, name, learning_type, mistake_weight')
          .eq('id', academyId!)
          .maybeSingle();

        if (!academyErr && academyRow) {
          if (academyRow.learning_type) learningType = academyRow.learning_type;
          const resolvedName = toSafeText(academyRow.name, lang);
          if (resolvedName) academyDisplayName = resolvedName;
          if (academyRow.mistake_weight !== null && academyRow.mistake_weight !== undefined) {
            mistakeWeight = Number(academyRow.mistake_weight);
          }
        }

        const { data: promptSetting } = await supabase
          .from('settings')
          .select('value')
          .eq('academy_id', academyId!)
          .eq('key', 'prompt_weight')
          .maybeSingle();

        if (promptSetting?.value !== undefined && promptSetting?.value !== null) {
          const parsedPrompt = Number(promptSetting.value);
          if (!Number.isNaN(parsedPrompt) && parsedPrompt >= 0) {
            promptWeight = parsedPrompt;
          }
        }

        const { data: halaqasRows } = await supabase
          .from('halaqas')
          .select('id, curriculum_id, teacher_id')
          .eq('academy_id', academyId!);

        const curriculumIds = new Set<string>();
        if (Array.isArray(halaqasRows)) {
          halaqasRows.forEach((h) => {
            if (h.id && h.curriculum_id) {
              halaqaCurriculumMap[h.id] = h.curriculum_id;
              curriculumIds.add(h.curriculum_id);
            }
            if (h.id && h.teacher_id) halaqaTeacherMap[h.id] = h.teacher_id;
          });
        }

        const { data: curriculaRows } = await supabase
          .from('curricula')
          .select('id, title, created_at')
          .eq('academy_id', academyId!)
          .order('created_at', { ascending: true });

        if (Array.isArray(curriculaRows) && curriculaRows.length > 0) {
          defaultCurriculumId = curriculaRows[0].id;
          curriculaRows.forEach((c) => {
            curriculumIds.add(c.id);
            curriculumTitlesMap[c.id] = toSafeText(c.title, lang) || '';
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
          const levelMap: Record<string, any> = {};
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

            curriculumItems = (itemsRows || []).map((item) => {
              const lvl = levelMap[item.level_id] || {};
              const currId = lvl.curriculum_id || null;
              return {
                id: item.id,
                level_id: item.level_id,
                curriculum_id: currId,
                title: toSafeText(item.title, lang) || item.id,
                levelTitle: toSafeText(lvl.title, lang) || '',
                curriculumTitle: currId ? curriculumTitlesMap[currId] || '' : '',
              };
            });
          }
        }

        return {
          mistakeWeight,
          promptWeight,
          learningType,
          academyDisplayName,
          defaultCurriculumId,
          curriculumTitlesMap,
          halaqaCurriculumMap,
          halaqaTeacherMap,
          curriculumItems,
        };
      } catch (err) {
        console.error('Error fetching academy context:', err);
        return null;
      }
    },
    [academyId, isValidAcademyId]
  );

  // 4. إضافة نتيجة اختبار جديدة
  const addExamResult = useCallback(
    async (examData: AddExamInput) => {
      if (!isValidAcademyId) {
        return { success: false, error: new Error('Invalid or missing academy ID') };
      }

      try {
        const payload = {
          ...examData,
          academy_id: academyId!,
          date: examData.date || new Date().toISOString().split('T')[0],
          mistakes: examData.mistakes ?? 0,
          prompts: examData.prompts ?? 0,
          final_score: examData.final_score ?? 0,
          max_score: examData.max_score ?? 100,
        };

        const { data, error } = await supabase
          .from('exams')
          .insert([payload])
          .select()
          .single();

        if (error) throw error;

        const newExam = data as ExamRecord;
        setExams((prev) => [newExam, ...prev]);

        return { success: true, data: newExam };
      } catch (err: any) {
        console.error('Error adding exam result:', err?.message || err);
        return { success: false, error: err };
      }
    },
    [academyId, isValidAcademyId]
  );

  return {
    exams,
    loading,
    fetchExams,
    fetchExamLogsWithRelations,
    fetchAcademyContext,
    addExamResult,
  };
}

export default useExams;
