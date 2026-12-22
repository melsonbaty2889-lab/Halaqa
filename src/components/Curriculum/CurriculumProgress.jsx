import React, { useState, useEffect, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { BookOpen, AlertCircle } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { UI } from '@/theme/styles';
import { toSafeText } from '@/hooks/useCurriculumManagement';

export default function CurriculumProgress({
  studentId,
  student,
  refreshKey = 0,
  dir = 'rtl',
}) {
  const { t, i18n } = useTranslation();
  const currentLang = i18n?.language || 'ar';
  const [progress, setProgress] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const studentName = toSafeText(student?.full_name || student?.name, currentLang);

  const fetchProgress = useCallback(async () => {
    if (!studentId) {
      setProgress([]);
      setError('');
      setLoading(false);
      return;
    }

    setLoading(true);
    setError('');

    try {
      const { data, error: fetchErr } = await supabase
        .from('student_progress')
        .select(`
          id,
          status,
          score,
          is_archived,
          item_id,
          curriculum_items!inner (
            id,
            title,
            level_id,
            curriculum_levels!inner (
              id,
              title,
              curriculum_id,
              curricula!inner (
                id,
                title,
                category
              )
            )
          )
        `)
        .eq('student_id', studentId)
        .eq('is_archived', false);

      if (fetchErr) throw fetchErr;

      const groupedByCurriculum = new Map();

      (data || []).forEach((row) => {
        const itemObj = row.curriculum_items || null;
        const levelObj = itemObj?.curriculum_levels || null;
        const curriculumObj = levelObj?.curricula || null;
        const curriculumId = curriculumObj?.id || levelObj?.curriculum_id || row.id;
        const curriculumName =
          toSafeText(curriculumObj?.title, currentLang) ||
          t('curriculum.progress.defaultCurriculum', 'المنهج');

        if (!groupedByCurriculum.has(curriculumId)) {
          groupedByCurriculum.set(curriculumId, {
            id: curriculumId,
            curriculumName,
            category: curriculumObj?.category || '',
            levelIds: new Set(),
            trackedItemsCount: 0,
            totalItems: 0,
            completedItems: 0,
            scoreSum: 0,
            scoredCount: 0,
          });
        }

        const entry = groupedByCurriculum.get(curriculumId);
        if (levelObj?.id) {
          entry.levelIds.add(levelObj.id);
        }
        entry.trackedItemsCount += 1;
        if (row.status === 'completed') {
          entry.completedItems += 1;
        }
        if (typeof row.score === 'number' && !Number.isNaN(row.score)) {
          entry.scoreSum += row.score;
          entry.scoredCount += 1;
        }
      });

      const realCurriculumIds = Array.from(groupedByCurriculum.keys()).filter((id) =>
        groupedByCurriculum.get(id)?.levelIds?.size > 0
      );

      if (realCurriculumIds.length > 0) {
        const { data: levelsData, error: levelsErr } = await supabase
          .from('curriculum_levels')
          .select('id, curriculum_id')
          .in('curriculum_id', realCurriculumIds);

        if (levelsErr) throw levelsErr;

        const levelToCurriculum = new Map();
        (levelsData || []).forEach((lvl) => {
          if (lvl.id && lvl.curriculum_id) {
            levelToCurriculum.set(lvl.id, lvl.curriculum_id);
          }
        });

        const allLevelIds = Array.from(levelToCurriculum.keys());
        if (allLevelIds.length > 0) {
          const { data: itemsData, error: itemsErr } = await supabase
            .from('curriculum_items')
            .select('id, level_id')
            .in('level_id', allLevelIds);

          if (itemsErr) throw itemsErr;

          const countsByCurriculum = new Map();
          (itemsData || []).forEach((itm) => {
            const currId = levelToCurriculum.get(itm.level_id);
            if (currId) {
              countsByCurriculum.set(currId, (countsByCurriculum.get(currId) || 0) + 1);
            }
          });

          groupedByCurriculum.forEach((entry, currId) => {
            if (countsByCurriculum.has(currId)) {
              entry.totalItems = countsByCurriculum.get(currId);
            }
          });
        }
      }

      const computedList = Array.from(groupedByCurriculum.values()).map((entry) => {
        const denominator =
          entry.totalItems > 0 ? entry.totalItems : entry.trackedItemsCount;
        const rawPercent =
          denominator > 0
            ? Math.round((entry.completedItems / denominator) * 100)
            : 0;
        const safePercent = Math.max(0, Math.min(100, rawPercent));
        const avgScore =
          entry.scoredCount > 0 ? Math.round(entry.scoreSum / entry.scoredCount) : null;

        return {
          ...entry,
          totalItems: denominator,
          completionPercentage: safePercent,
          avgScore,
        };
      });

      setProgress(computedList);
    } catch (err) {
      console.error('Error fetching curriculum progress:', err?.message || err);
      setError(
        err?.message ||
          t('curriculum.progress.error', 'تعذر تحميل بيانات التقدم في المنهج.')
      );
      setProgress([]);
    } finally {
      setLoading(false);
    }
  }, [studentId, currentLang, refreshKey, t]);

  useEffect(() => {
    fetchProgress();
  }, [fetchProgress]);

  return (
    <div
      dir={dir}
      className={`${UI.card} w-full p-4 sm:p-5 shadow-main flex flex-col gap-3.5 font-cairo text-semantic-textPrimary`}
    >
      <div className="flex items-center justify-between gap-2 border-b border-semantic-borderCard pb-3">
        <div className="flex items-center gap-2 min-w-0">
          <BookOpen className="w-5 h-5 text-semantic-actionPrimary shrink-0" />
          <div className="min-w-0">
            <h3 className="font-bold text-sm sm:text-base text-semantic-textPrimary m-0 break-words">
              {t('curriculum.progress.title', 'مستوى التقدم في المنهج')}
            </h3>
            {studentName ? (
              <p className="text-xs text-semantic-textSecondary m-0 break-words">
                {studentName}
              </p>
            ) : null}
          </div>
        </div>

        {!loading && progress.length > 0 && (
          <span className="text-xs px-2.5 py-1 rounded-lg bg-semantic-surfaceInput border border-semantic-borderInput text-semantic-textSecondary shrink-0 whitespace-nowrap">
            {progress.length} {t('curriculum.unit', 'منهج')}
          </span>
        )}
      </div>

      {loading ? (
        <div className="text-center py-6 text-xs text-semantic-textSecondary">
          {t('curriculum.progress.loading', 'جاري تحميل البيانات...')}
        </div>
      ) : error ? (
        <div className="p-3 rounded-xl bg-semantic-dangerBg border border-semantic-danger/30 text-xs font-semibold text-semantic-danger flex items-start gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span className="break-words">{error}</span>
        </div>
      ) : progress.length === 0 ? (
        <div className="text-center py-6 text-xs text-semantic-textSecondary">
          {t('curriculum.progress.empty', 'لا يوجد تقدم مسجل لهذا الطالب بعد')}
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {progress.map((item) => (
            <div
              key={item.id}
              className="p-3.5 bg-semantic-surfaceInput border border-semantic-borderInput rounded-xl space-y-2"
            >
              <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-1.5 text-xs">
                <span className="font-bold text-semantic-textPrimary break-words">
                  {item.curriculumName}
                </span>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {item.avgScore !== null && (
                    <span className="text-semantic-textSecondary font-semibold whitespace-nowrap">
                      {t('curriculum.progress.avgScore', 'متوسط الدرجات')}: {item.avgScore}%
                    </span>
                  )}
                  <span className="text-semantic-actionPrimary font-bold whitespace-nowrap">
                    {item.completionPercentage}% ({item.completedItems}/{item.totalItems})
                  </span>
                </div>
              </div>
              <div className="w-full h-2 bg-semantic-surfaceSecondary rounded-full overflow-hidden">
                <div
                  className="h-full bg-semantic-actionPrimary transition-all duration-500"
                  style={{ width: `${item.completionPercentage}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
