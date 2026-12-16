import React, { useState, useEffect, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { BookOpen } from 'lucide-react';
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

  const studentName = toSafeText(student?.full_name || student?.name, currentLang);

  const fetchProgress = useCallback(async () => {
    if (!studentId) {
      setProgress([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      const { data, error } = await supabase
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

      if (error) throw error;

      const groupedByCurriculum = new Map();

      (data || []).forEach((row) => {
        const levelObj = row.curriculum_items?.curriculum_levels || null;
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
            totalItems: 0,
            completedItems: 0,
            scoreSum: 0,
            scoredCount: 0,
          });
        }

        const entry = groupedByCurriculum.get(curriculumId);
        entry.totalItems += 1;
        if (row.status === 'completed') {
          entry.completedItems += 1;
        }
        if (typeof row.score === 'number' && !Number.isNaN(row.score)) {
          entry.scoreSum += row.score;
          entry.scoredCount += 1;
        }
      });

      const computedList = Array.from(groupedByCurriculum.values()).map((entry) => {
        const rawPercent =
          entry.totalItems > 0
            ? Math.round((entry.completedItems / entry.totalItems) * 100)
            : 0;
        const safePercent = Math.max(0, Math.min(100, rawPercent));
        const avgScore =
          entry.scoredCount > 0 ? Math.round(entry.scoreSum / entry.scoredCount) : null;

        return {
          ...entry,
          completionPercentage: safePercent,
          avgScore,
        };
      });

      setProgress(computedList);
    } catch (err) {
      console.error('Error fetching curriculum progress:', err?.message || err);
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
            <h3 className="font-bold text-sm sm:text-base text-semantic-textPrimary m-0 truncate">
              {t('curriculum.progress.title', 'مستوى التقدم في المنهج')}
            </h3>
            {studentName ? (
              <p className="text-xs text-semantic-textSecondary m-0 truncate">
                {studentName}
              </p>
            ) : null}
          </div>
        </div>

        {!loading && progress.length > 0 && (
          <span className="text-xs px-2.5 py-1 rounded-lg bg-semantic-surfaceInput border border-semantic-borderInput text-semantic-textSecondary shrink-0">
            {progress.length} {t('curriculum.unit', 'منهج')}
          </span>
        )}
      </div>

      {loading ? (
        <div className="text-center py-6 text-xs text-semantic-textSecondary">
          {t('curriculum.progress.loading', 'جاري تحميل البيانات...')}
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
              <div className="flex justify-between items-center gap-2 text-xs">
                <span className="font-bold text-semantic-textPrimary truncate">
                  {item.curriculumName}
                </span>
                <div className="flex items-center gap-2 shrink-0">
                  {item.avgScore !== null && (
                    <span className="text-semantic-textSecondary font-semibold">
                      {t('curriculum.progress.avgScore', 'متوسط الدرجات')}: {item.avgScore}%
                    </span>
                  )}
                  <span className="text-semantic-actionPrimary font-bold">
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
