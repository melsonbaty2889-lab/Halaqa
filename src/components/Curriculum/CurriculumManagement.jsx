import React, { useState, useEffect, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { supabase } from '@/lib/supabase';
import { UI } from '@/theme/styles';
import CurriculumStructure from './CurriculumStructure';
import CurriculumProgress from './CurriculumProgress';
import { BookOpen, Layers, Loader2 } from 'lucide-react';

export default function CurriculumManagement({ academyId, students = [], isRtl: isRtlProp }) {
  const { t, i18n } = useTranslation();
  const isRtl =
    isRtlProp !== undefined
      ? isRtlProp
      : (i18n?.dir ? i18n.dir() === 'rtl' : true);

  const [levels, setLevels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [newLevelName, setNewLevelName] = useState('');
  const [activeTab, setActiveTab] = useState('structure');

  const fetchCurricula = useCallback(async () => {
    if (!academyId) {
      setLevels([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('curricula')
        .select('*')
        .eq('academy_id', academyId);

      if (error) throw error;

      const formattedLevels = (data || []).map((item) => ({
        id: item.id,
        level_name: item.name || item.title,
        items_count: Array.isArray(item.items) ? item.items.length : 0,
        items: Array.isArray(item.items) ? item.items : []
      }));

      setLevels(formattedLevels);
    } catch (err) {
      console.error('🚨 Error fetching curricula:', err.message);
    } finally {
      setLoading(false);
    }
  }, [academyId]);

  useEffect(() => {
    fetchCurricula();
  }, [fetchCurricula]);

  const handleAddLevel = async (e) => {
    e.preventDefault();
    const cleanName = newLevelName.trim();
    if (!cleanName || !academyId || saving) return;

    setSaving(true);
    try {
      const { data, error } = await supabase
        .from('curricula')
        .insert([{ academy_id: academyId, name: cleanName, items: [] }])
        .select();

      if (error) throw error;

      if (Array.isArray(data) && data.length > 0) {
        setLevels((prev) => [
          ...prev,
          {
            id: data[0].id,
            level_name: data[0].name || data[0].title || cleanName,
            items_count: 0,
            items: []
          }
        ]);
      }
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
