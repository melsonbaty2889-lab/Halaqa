import React, { useState, useEffect, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { supabase } from '@/lib/supabase';
import { UI } from '@/theme/styles';
import CurriculumStructure from './CurriculumStructure';
import CurriculumProgress from './CurriculumProgress';
import { BookOpen, Layers, Loader2 } from 'lucide-react';

const resolveLocalizedValue = (val, lang = 'ar') => {
  if (!val) return '';
  if (typeof val === 'string') return val;
  if (typeof val === 'object') {
    return val[lang] || val.ar || val.en || Object.values(val)[0] || '';
  }
  return String(val);
};

export default function CurriculumManagement({ academyId, students = [], isRtl: isRtlProp }) {
  const { t, i18n } = useTranslation();
  const currentLang = i18n?.language || 'ar';
  const isRtl =
    isRtlProp !== undefined
      ? isRtlProp
      : (i18n?.dir ? i18n.dir() === 'rtl' : true);

  const [levels, setLevels] = useState([]);
  const [defaultCurriculumId, setDefaultCurriculumId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [newLevelName, setNewLevelName] = useState('');
  const [activeTab, setActiveTab] = useState('structure');

  const fetchCurricula = useCallback(async () => {
    if (!academyId) {
      setLevels([]);
      setDefaultCurriculumId(null);
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      const { data: curriculaRows, error: curriculaError } = await supabase
        .from('curricula')
        .select('id, title, is_active, created_at')
        .eq('academy_id', academyId)
        .order('created_at', { ascending: true });

      if (curriculaError) throw curriculaError;

      const curriculaList = Array.isArray(curriculaRows) ? curriculaRows : [];
      const primaryCurriculum = curriculaList[0] || null;
      setDefaultCurriculumId(primaryCurriculum?.id || null);

      if (curriculaList.length === 0) {
        setLevels([]);
        setLoading(false);
        return;
      }

      const curriculumIds = curriculaList.map((c) => c.id);

      const { data: levelsRows, error: levelsError } = await supabase
        .from('curriculum_levels')
        .select('id, curriculum_id, title, order_index, passing_score')
        .in('curriculum_id', curriculumIds)
        .order('order_index', { ascending: true });

      if (levelsError) throw levelsError;

      const levelsList = Array.isArray(levelsRows) ? levelsRows : [];
      const levelIds = levelsList.map((l) => l.id);

      let itemsByLevelId = {};
      if (levelIds.length > 0) {
        const { data: itemsRows, error: itemsError } = await supabase
          .from('curriculum_items')
          .select('id, level_id, title, order_index')
          .in('level_id', levelIds)
          .order('order_index', { ascending: true });

        if (itemsError) throw itemsError;

        itemsByLevelId = (itemsRows || []).reduce((acc, item) => {
          const key = item.level_id;
          if (!acc[key]) acc[key] = [];
          acc[key].push({
            id: item.id,
            title: resolveLocalizedValue(item.title, currentLang)
          });
          return acc;
        }, {});
      }

      const formattedLevels = levelsList.map((lvl) => {
        const lvlItems = itemsByLevelId[lvl.id] || [];
        return {
          id: lvl.id,
          curriculum_id: lvl.curriculum_id,
          level_name: resolveLocalizedValue(lvl.title, currentLang),
          items_count: lvlItems.length,
          items: lvlItems
        };
      });

      setLevels(formattedLevels);
    } catch (err) {
      console.error('🚨 Error fetching curricula:', err.message);
    } finally {
      setLoading(false);
    }
  }, [academyId, currentLang]);

  useEffect(() => {
    fetchCurricula();
  }, [fetchCurricula]);

  const handleAddLevel = async (e) => {
    e.preventDefault();
    const cleanName = newLevelName.trim();
    if (!cleanName || !academyId || saving) return;

    setSaving(true);
    try {
      let targetCurriculumId = defaultCurriculumId;

      if (!targetCurriculumId) {
        const { data: createdCurriculum, error: curriculumCreateError } = await supabase
          .from('curricula')
          .insert([
            {
              academy_id: academyId,
              title: { ar: cleanName, en: cleanName }
            }
          ])
          .select('id')
          .single();

        if (curriculumCreateError) throw curriculumCreateError;
        targetCurriculumId = createdCurriculum.id;
        setDefaultCurriculumId(targetCurriculumId);
      }

      const nextOrderIndex = levels.length + 1;
      const { data: createdLevel, error: levelError } = await supabase
        .from('curriculum_levels')
        .insert([
          {
            curriculum_id: targetCurriculumId,
            title: { ar: cleanName, en: cleanName },
            order_index: nextOrderIndex
          }
        ])
        .select('id, curriculum_id, title, order_index')
        .single();

      if (levelError) throw levelError;

      setLevels((prev) => [
        ...prev,
        {
          id: createdLevel.id,
          curriculum_id: createdLevel.curriculum_id,
          level_name: resolveLocalizedValue(createdLevel.title, currentLang) || cleanName,
          items_count: 0,
          items: []
        }
      ]);

      setNewLevelName('');
      setShowAddModal(false);
    } catch (err) {
      console.error('🚨 Error adding curriculum level:', err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      dir={isRtl ? 'rtl' : 'ltr'}
      className="space-y-6 font-cairo text-semantic-textPrimary"
    >
      {/* Tab Navigation */}
      <div className="flex flex-wrap border-b border-semantic-borderCard gap-4">
        <button
          type="button"
          onClick={() => setActiveTab('structure')}
          className={`pb-3 px-2 font-bold text-sm flex items-center gap-2 border-b-2 transition-colors cursor-pointer ${
            activeTab === 'structure'
              ? 'border-semantic-actionPrimary text-semantic-actionPrimary'
              : 'border-transparent text-semantic-textSecondary hover:text-semantic-textPrimary'
          }`}
        >
          <Layers className="w-4 h-4 shrink-0" />
          <span>{t('curriculum.tabs.structure', 'هيكل المناهج والمستويات')}</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('progress')}
          className={`pb-3 px-2 font-bold text-sm flex items-center gap-2 border-b-2 transition-colors cursor-pointer ${
            activeTab === 'progress'
              ? 'border-semantic-actionPrimary text-semantic-actionPrimary'
              : 'border-transparent text-semantic-textSecondary hover:text-semantic-textPrimary'
          }`}
        >
          <BookOpen className="w-4 h-4 shrink-0" />
          <span>{t('curriculum.tabs.progress', 'متابعة تقدم الطلاب')}</span>
        </button>
      </div>

      {/* Main Content */}
      {loading ? (
        <div className="flex items-center justify-center gap-2 py-12 text-semantic-textSecondary text-xs font-semibold">
          <Loader2 className="w-4 h-4 animate-spin text-semantic-actionPrimary" />
          <span>{t('curriculum.loading', 'جاري تحميل المناهج...')}</span>
        </div>
      ) : activeTab === 'structure' ? (
        <CurriculumStructure
          levels={levels}
          onAddLevel={() => setShowAddModal(true)}
          dir={isRtl ? 'rtl' : 'ltr'}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {students.length === 0 ? (
            <div className={`${UI.card} col-span-full text-center py-8 text-semantic-textSecondary text-xs`}>
              {t('curriculum.emptyStudents', 'لا يوجد طلاب مرتبطون بالأكاديمية حالياً')}
            </div>
          ) : (
            students.map((student) => (
              <CurriculumProgress
                key={student.id}
                studentId={student.id}
                student={student}
                dir={isRtl ? 'rtl' : 'ltr'}
              />
            ))
          )}
        </div>
      )}

      {/* Modal إضافة مستوى جديد */}
      {showAddModal && (
        <div
          dir={isRtl ? 'rtl' : 'ltr'}
          className="fixed inset-0 z-50 bg-semantic-bgPage/80 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="dropdown-surface rounded-2xl p-6 w-full max-w-md space-y-4">
            <h3 className={UI.title}>
              {t('curriculum.addModal.title', 'إضافة مستوى منهج جديد')}
            </h3>
            <form onSubmit={handleAddLevel} className="space-y-4">
              <div>
                <label className="block text-xs text-semantic-textSecondary mb-1.5 font-semibold">
                  {t('curriculum.addModal.label', 'اسم المستوى أو المنهج')}
                </label>
                <input
                  type="text"
                  value={newLevelName}
                  onChange={(e) => setNewLevelName(e.target.value)}
                  placeholder={t('curriculum.addModal.placeholder', 'مثال: المستوى الأول - جزء عم')}
                  className={UI.input}
                  required
                />
              </div>
              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  disabled={saving}
                  className={`${UI.btnSecondary} w-auto px-4 py-2 text-xs`}
                >
                  {t('common.cancel', 'إلغاء')}
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className={`${UI.btnPrimary} w-auto px-4 py-2 text-xs`}
                >
                  {saving
                    ? t('common.saving', 'جاري الحفظ...')
                    : t('curriculum.addModal.save', 'حفظ المستوى')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
