import React, { useState, useEffect, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { supabase } from '@/lib/supabase';
import { BookOpen } from 'lucide-react';
import { UI } from '@/theme/styles';

export default function CurriculumProgress({ studentId, student, dir = 'rtl' }) {
  const { t } = useTranslation();
  const [progress, setProgress] = useState([]);
  const [loading, setLoading] = useState(true);

  const studentName = student?.full_name || student?.name || '';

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
        .select('*, curricula(name)')
        .eq('student_id', studentId);

      if (error) throw error;
      setProgress(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('🚨 Error fetching curriculum progress:', err.message);
    } finally {
      setLoading(false);
    }
  }, [studentId]);

  useEffect(() => {
    fetchProgress();
  }, [fetchProgress]);

  return (
    <div
      dir={dir}
      className={`${UI.card} w-full p-5 shadow-main flex flex-col gap-4 font-cairo text-semantic-textPrimary`}
    >
      <div className="flex items-center justify-between gap-2 border-b border-semantic-borderCard pb-3">
        <div className="flex items-center gap-2 min-w-0">
          <BookOpen className="w-5 h-5 text-semantic-actionPrimary shrink-0" />
          <div className="min-w-0">
            <h3 className="font-bold text-base text-semantic-textPrimary m-0 truncate">
              {t('curriculum.progress.title', 'مستوى التقدم في المنهج')}
            </h3>
            {studentName && (
              <p className="text-xs text-semantic-textSecondary m-0 truncate">
                {studentName}
              </p>
            )}
          </div>
        </div>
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
          {progress.map((item) => {
            const rawPercent = Number(item.completion_percentage) || 0;
            const safePercent = Math.max(0, Math.min(100, rawPercent));

            return (
              <div
                key={item.id}
                className="p-3.5 bg-semantic-surfaceInput border border-semantic-borderInput rounded-xl space-y-2"
              >
                <div className="flex justify-between items-center gap-2 text-xs">
                  <span className="font-bold text-semantic-textPrimary truncate">
                    {item.curricula?.name || t('curriculum.progress.defaultCurriculum', 'المنهج')}
                  </span>
                  <span className="text-semantic-actionPrimary font-bold font-mono shrink-0">
                    {safePercent}%
                  </span>
                </div>
                <div className="w-full h-2 bg-semantic-surfaceSecondary rounded-full overflow-hidden">
                  <div
                    className="h-full bg-semantic-actionPrimary transition-all duration-500"
                    style={{ width: `${safePercent}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
