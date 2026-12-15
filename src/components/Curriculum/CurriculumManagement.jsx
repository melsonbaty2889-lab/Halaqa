import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { supabase } from '@/lib/supabase';
import { UI } from '@/theme/styles';
import CurriculumStructure from './CurriculumStructure';
import CurriculumProgress from './CurriculumProgress';
import {
  BookOpen,
  Layers,
  Loader2,
  Plus,
  Pencil,
  CheckCircle2,
  AlertCircle,
  X
} from 'lucide-react';

const toSafeText = (val, lang = 'ar') => {
  if (val === null || val === undefined) return '';
  if (typeof val === 'string' || typeof val === 'number') return String(val);
  if (typeof val === 'object') {
    const picked =
      val[lang] ||
      val.ar ||
      val.en ||
      val.fr ||
      val.tr ||
      val.ur ||
      val.id ||
      Object.values(val)[0];
    if (typeof picked === 'string' || typeof picked === 'number') return String(picked);
    return '';
  }
  return '';
};

const EMPTY_ITEM_FORM = {
  id: null,
  level_id: '',
  titleText: '',
  item_type: 'general',
  content_type: 'text',
  surah_number: '',
  from_ayah: '',
  to_ayah: '',
  book_name: '',
  chapter_number: '',
  from_page: '',
  to_page: '',
  estimated_duration: ''
};

export default function CurriculumManagement({
  academyId,
  students = [],
  isRtl: isRtlProp
}) {
  const { t, i18n } = useTranslation();
  const currentLang = i18n?.language || 'ar';
  const rtlLanguages = ['ar', 'ur'];
  const isRtl =
    isRtlProp !== undefined
      ? isRtlProp
      : i18n?.dir
      ? i18n.dir() === 'rtl'
      : rtlLanguages.some((lng) => currentLang.startsWith(lng));

  const [curricula, setCurricula] = useState([]);
  const [selectedCurriculumId, setSelectedCurriculumId] = useState('');
  const [levels, setLevels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState('structure');

  const [feedback, setFeedback] = useState({ type: '', text: '' });

  // Curriculum Modal (create / rename)
  const [curriculumModal, setCurriculumModal] = useState({
    open: false,
    mode: 'create', // 'create' | 'rename'
    title: '',
    category: 'quran'
  });

  // Level Modal (create / rename)
  const [levelModal, setLevelModal] = useState({
    open: false,
    mode: 'create', // 'create' | 'rename'
    levelId: null,
    title: '',
    passingScore: 70
  });

  // Item Modal (create / edit)
  const [itemModal, setItemModal] = useState({
    open: false,
    form: { ...EMPTY_ITEM_FORM }
  });

  // Selected Item Preview Modal
  const [selectedItemInfo, setSelectedItemInfo] = useState(null);

  const activeCurriculum = useMemo(
    () => curricula.find((c) => c.id === selectedCurriculumId) || null,
    [curricula, selectedCurriculumId]
  );

  const showSuccess = useCallback((msg) => {
    setFeedback({ type: 'success', text: msg });
  }, []);

  const showError = useCallback((msg) => {
    setFeedback({ type: 'error', text: msg });
  }, []);

  const fetchCurriculumDetails = useCallback(
    async (curriculumId) => {
      if (!curriculumId) {
        setLevels([]);
        return;
      }

      const { data: levelsRows, error: levelsError } = await supabase
        .from('curriculum_levels')
        .select('id, curriculum_id, title, order_index, passing_score')
        .eq('curriculum_id', curriculumId)
        .order('order_index', { ascending: true });

      if (levelsError) throw levelsError;

      const levelsList = Array.isArray(levelsRows) ? levelsRows : [];
      const levelIds = levelsList.map((l) => l.id);

      let itemsByLevelId = {};
      if (levelIds.length > 0) {
        const { data: itemsRows, error: itemsError } = await supabase
          .from('curriculum_items')
          .select(`
            id,
            level_id,
            title,
            item_type,
            content_type,
            surah_number,
            from_ayah,
            to_ayah,
            book_name,
            chapter_number,
            from_page,
            to_page,
            estimated_duration,
            order_index
          `)
          .in('level_id', levelIds)
          .order('order_index', { ascending: true });

        if (itemsError) throw itemsError;

        itemsByLevelId = (itemsRows || []).reduce((acc, row) => {
          if (!acc[row.level_id]) acc[row.level_id] = [];
          acc[row.level_id].push({
            ...row,
            displayTitle:
              toSafeText(row.title, currentLang) ||
              t('curriculum.items.untitled', 'عنصر بدون عنوان')
          });
          return acc;
        }, {});
      }

      const formatted = levelsList.map((lvl) => {
        const lvlItems = itemsByLevelId[lvl.id] || [];
        return {
          ...lvl,
          level_name:
            toSafeText(lvl.title, currentLang) ||
            t('curriculum.levels.untitled', 'مستوى بدون عنوان'),
          items_count: lvlItems.length,
          items: lvlItems
        };
      });

      setLevels(formatted);
    },
    [currentLang, t]
  );

  const loadAllCurricula = useCallback(
    async (preferredCurriculumId = '') => {
      if (!academyId) {
        setCurricula([]);
        setSelectedCurriculumId('');
        setLevels([]);
        setLoading(false);
        return;
      }

      setLoading(true);
      try {
        const { data: curriculaRows, error } = await supabase
          .from('curricula')
          .select('id, academy_id, title, category, is_active, created_at')
          .eq('academy_id', academyId)
          .order('created_at', { ascending: true });

        if (error) throw error;

        const list = (Array.isArray(curriculaRows) ? curriculaRows : []).map((c) => ({
          ...c,
          displayTitle:
            toSafeText(c.title, currentLang) ||
            t('curriculum.untitled', 'منهج بدون عنوان')
        }));

        setCurricula(list);

        const targetId =
          preferredCurriculumId && list.some((c) => c.id === preferredCurriculumId)
            ? preferredCurriculumId
            : list.some((c) => c.id === selectedCurriculumId)
            ? selectedCurriculumId
            : list[0]?.id || '';

        setSelectedCurriculumId(targetId);
        await fetchCurriculumDetails(targetId);
      } catch (err) {
        console.error('🚨 Error loading curricula:', err);
        showError(
          err?.message ||
            t('curriculum.errors.loadFailed', 'تعذر تحميل بيانات المناهج والمستويات.')
        );
      } finally {
        setLoading(false);
      }
    },
    [academyId, currentLang, selectedCurriculumId, fetchCurriculumDetails, showError, t]
  );

  useEffect(() => {
    loadAllCurricula();
  }, [academyId]);

  const handleSelectCurriculumChange = async (nextId) => {
    setSelectedCurriculumId(nextId);
    setFeedback({ type: '', text: '' });
    setLoading(true);
    try {
      await fetchCurriculumDetails(nextId);
    } catch (err) {
      showError(
        err?.message ||
          t('curriculum.errors.loadFailed', 'تعذر تحميل مستويات المنهج المختار.')
      );
    } finally {
      setLoading(false);
    }
  };

  // --- Curriculum CRUD ---
  const openCreateCurriculumModal = () => {
    setCurriculumModal({
      open: true,
      mode: 'create',
      title: '',
      category: 'quran'
    });
  };

  const openRenameCurriculumModal = () => {
    if (!activeCurriculum) return;
    setCurriculumModal({
      open: true,
      mode: 'rename',
      title: toSafeText(activeCurriculum.title, currentLang) || activeCurriculum.displayTitle,
      category: activeCurriculum.category || 'quran'
    });
  };

  const handleSaveCurriculum = async (e) => {
    e.preventDefault();
    const cleanTitle = curriculumModal.title.trim();
    if (!cleanTitle || !academyId || saving) return;

    setSaving(true);
    setFeedback({ type: '', text: '' });
    try {
      if (curriculumModal.mode === 'create') {
        const { data: created, error } = await supabase
          .from('curricula')
          .insert([
            {
              academy_id: academyId,
              title: { ar: cleanTitle, en: cleanTitle },
              category: curriculumModal.category || 'quran',
              is_active: true
            }
          ])
          .select('id')
          .single();

        if (error) throw error;
        setCurriculumModal((prev) => ({ ...prev, open: false }));
        await loadAllCurricula(created.id);
        showSuccess(t('curriculum.messages.curriculumCreated', 'تم إنشاء المنهج بنجاح.'));
      } else if (curriculumModal.mode === 'rename' && activeCurriculum) {
        const existingTitleObj =
          typeof activeCurriculum.title === 'object' && activeCurriculum.title !== null
            ? activeCurriculum.title
            : {};

        const updatedTitleJson = {
          ...existingTitleObj,
          [currentLang]: cleanTitle,
          ar: currentLang === 'ar' ? cleanTitle : existingTitleObj.ar || cleanTitle,
          en: currentLang === 'en' ? cleanTitle : existingTitleObj.en || cleanTitle
        };

        const { error } = await supabase
          .from('curricula')
          .update({
            title: updatedTitleJson,
            category: curriculumModal.category || activeCurriculum.category || 'quran'
          })
          .eq('id', activeCurriculum.id)
          .eq('academy_id', academyId);

        if (error) throw error;
        setCurriculumModal((prev) => ({ ...prev, open: false }));
        await loadAllCurricula(activeCurriculum.id);
        showSuccess(t('curriculum.messages.curriculumRenamed', 'تم تحديث اسم المنهج بنجاح.'));
      }
    } catch (err) {
      showError(
        err?.message ||
          t('curriculum.errors.saveCurriculumFailed', 'تعذر حفظ بيانات المنهج.')
      );
    } finally {
      setSaving(false);
    }
  };

  // --- Level CRUD & Two-Pass Reorder ---
  const openAddLevelModal = () => {
    if (!selectedCurriculumId) {
      showError(
        t(
          'curriculum.errors.noCurriculumSelected',
          'يرجى اختيار أو إنشاء منهج أولاً قبل إضافة مستوى.'
        )
      );
      return;
    }
    setLevelModal({
      open: true,
      mode: 'create',
      levelId: null,
      title: '',
      passingScore: 70
    });
  };

  const openRenameLevelModal = (level) => {
    setLevelModal({
      open: true,
      mode: 'rename',
      levelId: level.id,
      title: toSafeText(level.title, currentLang) || level.level_name,
      passingScore: level.passing_score ?? 70
    });
  };

  const handleSaveLevel = async (e) => {
    e.preventDefault();
    const cleanTitle = levelModal.title.trim();
    if (!cleanTitle || !selectedCurriculumId || saving) return;

    setSaving(true);
    setFeedback({ type: '', text: '' });
    try {
      const parsedPassing = Math.max(0, Math.min(100, Number(levelModal.passingScore) || 70));

      if (levelModal.mode === 'create') {
        const nextOrder =
          levels.reduce((maxVal, lvl) => Math.max(maxVal, Number(lvl.order_index) || 0), 0) + 1;

        const { error } = await supabase
          .from('curriculum_levels')
          .insert([
            {
              curriculum_id: selectedCurriculumId,
              title: { ar: cleanTitle, en: cleanTitle },
              order_index: nextOrder,
              passing_score: parsedPassing
            }
          ]);

        if (error) throw error;
        setLevelModal((prev) => ({ ...prev, open: false }));
        await fetchCurriculumDetails(selectedCurriculumId);
        showSuccess(t('curriculum.messages.levelCreated', 'تم إضافة المستوى بنجاح.'));
      } else if (levelModal.mode === 'rename' && levelModal.levelId) {
        const targetLvl = levels.find((l) => l.id === levelModal.levelId);
        const existingTitleObj =
          typeof targetLvl?.title === 'object' && targetLvl?.title !== null
            ? targetLvl.title
            : {};

        const updatedTitleJson = {
          ...existingTitleObj,
          [currentLang]: cleanTitle,
          ar: currentLang === 'ar' ? cleanTitle : existingTitleObj.ar || cleanTitle,
          en: currentLang === 'en' ? cleanTitle : existingTitleObj.en || cleanTitle
        };

        const { error } = await supabase
          .from('curriculum_levels')
          .update({
            title: updatedTitleJson,
            passing_score: parsedPassing
          })
          .eq('id', levelModal.levelId);

        if (error) throw error;
        setLevelModal((prev) => ({ ...prev, open: false }));
        await fetchCurriculumDetails(selectedCurriculumId);
        showSuccess(t('curriculum.messages.levelRenamed', 'تم تعديل المستوى بنجاح.'));
      }
    } catch (err) {
      showError(
        err?.message ||
          t('curriculum.errors.saveLevelFailed', 'تعذر حفظ بيانات المستوى.')
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteLevel = async (level) => {
    if (!level?.id || saving) return;
    setSaving(true);
    setFeedback({ type: '', text: '' });
    try {
      const { error } = await supabase
        .from('curriculum_levels')
        .delete()
        .eq('id', level.id);

      if (error) throw error;
      await fetchCurriculumDetails(selectedCurriculumId);
      showSuccess(t('curriculum.messages.levelDeleted', 'تم حذف المستوى بنجاح.'));
    } catch (err) {
      showError(
        err?.message ||
          t('curriculum.errors.deleteLevelFailed', 'تعذر حذف المستوى.')
      );
    } finally {
      setSaving(false);
    }
  };

  const handleReorderLevel = async (levelIdx, direction) => {
    const swapIdx = direction === 'up' ? levelIdx - 1 : levelIdx + 1;
    if (swapIdx < 0 || swapIdx >= levels.length || saving) return;

    setSaving(true);
    setFeedback({ type: '', text: '' });
    try {
      const reordered = [...levels];
      const [moved] = reordered.splice(levelIdx, 1);
      reordered.splice(swapIdx, 0, moved);

      // Two-pass update to avoid unique constraint conflicts on order_index
      const offsetBase = 10000;
      for (let i = 0; i < reordered.length; i += 1) {
        const { error: tempErr } = await supabase
          .from('curriculum_levels')
          .update({ order_index: offsetBase + i + 1 })
          .eq('id', reordered[i].id);
        if (tempErr) throw tempErr;
      }

      for (let i = 0; i < reordered.length; i += 1) {
        const { error: finalErr } = await supabase
          .from('curriculum_levels')
          .update({ order_index: i + 1 })
          .eq('id', reordered[i].id);
        if (finalErr) throw finalErr;
      }

      await fetchCurriculumDetails(selectedCurriculumId);
      showSuccess(t('curriculum.messages.levelsReordered', 'تم تحديث ترتيب المستويات.'));
    } catch (err) {
      showError(
        err?.message ||
          t('curriculum.errors.reorderFailed', 'تعذر إعادة ترتيب المستويات.')
      );
    } finally {
      setSaving(false);
    }
  };

  // --- Item CRUD & Two-Pass Reorder ---
  const openAddItemModal = (level) => {
    setItemModal({
      open: true,
      form: {
        ...EMPTY_ITEM_FORM,
        level_id: level.id,
        content_type: activeCurriculum?.category === 'quran' ? 'quran' : 'text'
      }
    });
  };

  const openEditItemModal = (item, level) => {
    setItemModal({
      open: true,
      form: {
        id: item.id,
        level_id: item.level_id || level.id,
        titleText: toSafeText(item.title, currentLang) || item.displayTitle || '',
        item_type: item.item_type || 'general',
        content_type: item.content_type || 'text',
        surah_number: item.surah_number ?? '',
        from_ayah: item.from_ayah ?? '',
        to_ayah: item.to_ayah ?? '',
        book_name: item.book_name || '',
        chapter_number: item.chapter_number ?? '',
        from_page: item.from_page ?? '',
        to_page: item.to_page ?? '',
        estimated_duration: item.estimated_duration ?? ''
      }
    });
  };

  const parseNullableInt = (val) => {
    if (val === '' || val === null || val === undefined) return null;
    const num = Number(val);
    return Number.isNaN(num) ? null : Math.trunc(num);
  };

  const handleSaveItem = async (e) => {
    e.preventDefault();
    const form = itemModal.form;
    const cleanTitle = form.titleText.trim();
    if (!cleanTitle || !form.level_id || saving) return;

    setSaving(true);
    setFeedback({ type: '', text: '' });
    try {
      const targetLevel = levels.find((l) => l.id === form.level_id);
      const existingItem = targetLevel?.items?.find((it) => it.id === form.id);
      const existingTitleObj =
        typeof existingItem?.title === 'object' && existingItem?.title !== null
          ? existingItem.title
          : {};

      const titleJson = {
        ...existingTitleObj,
        [currentLang]: cleanTitle,
        ar: currentLang === 'ar' ? cleanTitle : existingTitleObj.ar || cleanTitle,
        en: currentLang === 'en' ? cleanTitle : existingTitleObj.en || cleanTitle
      };

      const payload = {
        level_id: form.level_id,
        title: titleJson,
        item_type: form.item_type.trim() || 'general',
        content_type: form.content_type.trim() || 'text',
        surah_number: parseNullableInt(form.surah_number),
        from_ayah: parseNullableInt(form.from_ayah),
        to_ayah: parseNullableInt(form.to_ayah),
        book_name: form.book_name.trim() || null,
        chapter_number: parseNullableInt(form.chapter_number),
        from_page: parseNullableInt(form.from_page),
        to_page: parseNullableInt(form.to_page),
        estimated_duration: parseNullableInt(form.estimated_duration)
      };

      if (form.id) {
        const { error } = await supabase
          .from('curriculum_items')
          .update(payload)
          .eq('id', form.id);

        if (error) throw error;
        showSuccess(t('curriculum.messages.itemUpdated', 'تم تحديث عنصر المنهج بنجاح.'));
      } else {
        const currentItems = targetLevel?.items || [];
        const nextOrder =
          currentItems.reduce(
            (maxVal, it) => Math.max(maxVal, Number(it.order_index) || 0),
            0
          ) + 1;

        const { error } = await supabase
          .from('curriculum_items')
          .insert([{ ...payload, order_index: nextOrder }]);

        if (error) throw error;
        showSuccess(t('curriculum.messages.itemCreated', 'تم إضافة عنصر المنهج بنجاح.'));
      }

      setItemModal({ open: false, form: { ...EMPTY_ITEM_FORM } });
      await fetchCurriculumDetails(selectedCurriculumId);
    } catch (err) {
      showError(
        err?.message ||
          t('curriculum.errors.saveItemFailed', 'تعذر حفظ عنصر المنهج.')
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteItem = async (item) => {
    if (!item?.id || saving) return;
    setSaving(true);
    setFeedback({ type: '', text: '' });
    try {
      const { error } = await supabase
        .from('curriculum_items')
        .delete()
        .eq('id', item.id);

      if (error) throw error;
      await fetchCurriculumDetails(selectedCurriculumId);
      showSuccess(t('curriculum.messages.itemDeleted', 'تم حذف عنصر المنهج بنجاح.'));
    } catch (err) {
      showError(
        err?.message ||
          t('curriculum.errors.deleteItemFailed', 'تعذر حذف عنصر المنهج.')
      );
    } finally {
      setSaving(false);
    }
  };

  const handleReorderItem = async (level, itemIdx, direction) => {
    const items = Array.isArray(level?.items) ? [...level.items] : [];
    const swapIdx = direction === 'up' ? itemIdx - 1 : itemIdx + 1;
    if (swapIdx < 0 || swapIdx >= items.length || saving) return;

    setSaving(true);
    setFeedback({ type: '', text: '' });
    try {
      const [moved] = items.splice(itemIdx, 1);
      items.splice(swapIdx, 0, moved);

      // Two-pass reorder to satisfy unique(level_id, order_index)
      const offsetBase = 10000;
      for (let i = 0; i < items.length; i += 1) {
        const { error: tempErr } = await supabase
          .from('curriculum_items')
          .update({ order_index: offsetBase + i + 1 })
          .eq('id', items[i].id);
        if (tempErr) throw tempErr;
      }

      for (let i = 0; i < items.length; i += 1) {
        const { error: finalErr } = await supabase
          .from('curriculum_items')
          .update({ order_index: i + 1 })
          .eq('id', items[i].id);
        if (finalErr) throw finalErr;
      }

      await fetchCurriculumDetails(selectedCurriculumId);
      showSuccess(t('curriculum.messages.itemsReordered', 'تم تحديث ترتيب العناصر.'));
    } catch (err) {
      showError(
        err?.message ||
          t('curriculum.errors.reorderFailed', 'تعذر إعادة ترتيب العناصر.')
      );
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

      {/* Feedback Banner */}
      {feedback.text && (
        <div
          className={`p-3.5 rounded-xl border text-xs font-bold flex items-center justify-between gap-2 ${
            feedback.type === 'success'
              ? 'bg-semantic-successBg text-semantic-success border-semantic-successBorder'
              : 'bg-semantic-dangerBg text-semantic-danger border-semantic-danger/30'
          }`}
        >
          <div className="flex items-center gap-2">
            {feedback.type === 'error' ? (
              <AlertCircle className="w-4 h-4 shrink-0" />
            ) : (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            )}
            <span>{feedback.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedback({ type: '', text: '' })}
            className="p-1 opacity-75 hover:opacity-100 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Curriculum Picker & Actions */}
      {activeTab === 'structure' && (
        <div className={`${UI.card} p-4 flex flex-wrap items-center justify-between gap-3`}>
          <div className="flex-1 min-w-[220px]">
            <label className="block text-xs font-bold text-semantic-textSecondary mb-1.5">
              {t('curriculum.picker.label', 'المنهج الدراسي النشط')}
            </label>
            <select
              value={selectedCurriculumId}
              onChange={(e) => handleSelectCurriculumChange(e.target.value)}
              disabled={loading || saving || curricula.length === 0}
              className={UI.input}
            >
              {curricula.length === 0 ? (
                <option value="">
                  {t('curriculum.picker.empty', 'لا توجد مناهج مضافة بعد')}
                </option>
              ) : (
                curricula.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.displayTitle}
                  </option>
                ))
              )}
            </select>
          </div>

          <div className="flex items-center gap-2 pt-4 sm:pt-5">
            {activeCurriculum && (
              <button
                type="button"
                onClick={openRenameCurriculumModal}
                disabled={saving}
                className={`${UI.btnSecondary} w-auto px-3.5 py-2 text-xs`}
              >
                <Pencil className="w-3.5 h-3.5 shrink-0" />
                <span>{t('curriculum.picker.rename', 'تعديل اسم المنهج')}</span>
              </button>
            )}
            <button
              type="button"
              onClick={openCreateCurriculumModal}
              disabled={saving}
              className={`${UI.btnPrimary} w-auto px-3.5 py-2 text-xs`}
            >
              <Plus className="w-4 h-4 shrink-0" />
              <span>{t('curriculum.picker.create', 'منهج جديد')}</span>
            </button>
          </div>
        </div>
      )}

      {/* Main Content */}
      {loading ? (
        <div className="flex items-center justify-center gap-2 py-12 text-semantic-textSecondary text-xs font-semibold">
          <Loader2 className="w-4 h-4 animate-spin text-semantic-actionPrimary" />
          <span>{t('curriculum.loading', 'جاري تحميل المناهج...')}</span>
        </div>
      ) : activeTab === 'structure' ? (
        <CurriculumStructure
          levels={levels}
          onAddLevel={openAddLevelModal}
          onRenameLevel={openRenameLevelModal}
          onDeleteLevel={handleDeleteLevel}
          onReorderLevel={handleReorderLevel}
          onAddItem={openAddItemModal}
          onEditItem={openEditItemModal}
          onDeleteItem={handleDeleteItem}
          onReorderItem={handleReorderItem}
          onSelectItem={(item, level) => setSelectedItemInfo({ item, level })}
          dir={isRtl ? 'rtl' : 'ltr'}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {students.length === 0 ? (
            <div
              className={`${UI.card} col-span-full text-center py-8 text-semantic-textSecondary text-xs`}
            >
              {t(
                'curriculum.emptyStudents',
                'لا يوجد طلاب مرتبطون بالأكاديمية حالياً'
              )}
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

      {/* Modal: Create / Rename Curriculum */}
      {curriculumModal.open && (
        <div
          dir={isRtl ? 'rtl' : 'ltr'}
          className="fixed inset-0 z-50 bg-semantic-bgPage/80 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="dropdown-surface rounded-2xl p-6 w-full max-w-md space-y-4">
            <h3 className={UI.title}>
              {curriculumModal.mode === 'create'
                ? t('curriculum.modal.createTitle', 'إنشاء منهج جديد')
                : t('curriculum.modal.renameTitle', 'تعديل بيانات المنهج')}
            </h3>
            <form onSubmit={handleSaveCurriculum} className="space-y-4">
              <div>
                <label className="block text-xs text-semantic-textSecondary mb-1.5 font-semibold">
                  {t('curriculum.modal.nameLabel', 'اسم المنهج')}
                </label>
                <input
                  type="text"
                  value={curriculumModal.title}
                  onChange={(e) =>
                    setCurriculumModal((prev) => ({ ...prev, title: e.target.value }))
                  }
                  placeholder={t(
                    'curriculum.modal.namePlaceholder',
                    'مثال: منهج حفظ القرآن الكريم'
                  )}
                  className={UI.input}
                  required
                />
              </div>

              <div>
                <label className="block text-xs text-semantic-textSecondary mb-1.5 font-semibold">
                  {t('curriculum.modal.categoryLabel', 'تصنيف المنهج')}
                </label>
                <select
                  value={curriculumModal.category}
                  onChange={(e) =>
                    setCurriculumModal((prev) => ({ ...prev, category: e.target.value }))
                  }
                  className={UI.input}
                >
                  <option value="quran">
                    {t('curriculum.categories.quran', 'القرآن الكريم والتجويد')}
                  </option>
                  <option value="islamic">
                    {t('curriculum.categories.islamic', 'العلوم الشرعية')}
                  </option>
                  <option value="general">
                    {t('curriculum.categories.general', 'مواد تعليمية عامة')}
                  </option>
                </select>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() =>
                    setCurriculumModal((prev) => ({ ...prev, open: false }))
                  }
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
                    : t('common.save', 'حفظ')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Create / Rename Level */}
      {levelModal.open && (
        <div
          dir={isRtl ? 'rtl' : 'ltr'}
          className="fixed inset-0 z-50 bg-semantic-bgPage/80 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="dropdown-surface rounded-2xl p-6 w-full max-w-md space-y-4">
            <h3 className={UI.title}>
              {levelModal.mode === 'create'
                ? t('curriculum.addModal.title', 'إضافة مستوى منهج جديد')
                : t('curriculum.levels.editTitle', 'تعديل بيانات المستوى')}
            </h3>
            <form onSubmit={handleSaveLevel} className="space-y-4">
              <div>
                <label className="block text-xs text-semantic-textSecondary mb-1.5 font-semibold">
                  {t('curriculum.addModal.label', 'اسم المستوى أو المنهج')}
                </label>
                <input
                  type="text"
                  value={levelModal.title}
                  onChange={(e) =>
                    setLevelModal((prev) => ({ ...prev, title: e.target.value }))
                  }
                  placeholder={t(
                    'curriculum.addModal.placeholder',
                    'مثال: المستوى الأول - جزء عم'
                  )}
                  className={UI.input}
                  required
                />
              </div>

              <div>
                <label className="block text-xs text-semantic-textSecondary mb-1.5 font-semibold">
                  {t('curriculum.levels.passingScore', 'درجة النجاح (%)')}
                </label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={levelModal.passingScore}
                  onChange={(e) =>
                    setLevelModal((prev) => ({
                      ...prev,
                      passingScore: e.target.value
                    }))
                  }
                  className={UI.input}
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setLevelModal((prev) => ({ ...prev, open: false }))}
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

      {/* Modal: Create / Edit Curriculum Item */}
      {itemModal.open && (
        <div
          dir={isRtl ? 'rtl' : 'ltr'}
          className="fixed inset-0 z-50 bg-semantic-bgPage/80 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
        >
          <div className="dropdown-surface rounded-2xl p-6 w-full max-w-xl space-y-4 my-auto">
            <h3 className={UI.title}>
              {itemModal.form.id
                ? t('curriculum.items.editTitle', 'تعديل عنصر المنهج')
                : t('curriculum.items.addTitle', 'إضافة عنصر جديد للمستوى')}
            </h3>

            <form onSubmit={handleSaveItem} className="space-y-4">
              <div>
                <label className="block text-xs text-semantic-textSecondary mb-1.5 font-semibold">
                  {t('curriculum.items.titleLabel', 'عنوان العنصر أو الدرس')}
                </label>
                <input
                  type="text"
                  value={itemModal.form.titleText}
                  onChange={(e) =>
                    setItemModal((prev) => ({
                      ...prev,
                      form: { ...prev.form, titleText: e.target.value }
                    }))
                  }
                  placeholder={t(
                    'curriculum.items.titlePlaceholder',
                    'مثال: سورة النبأ أو الفصل الأول'
                  )}
                  className={UI.input}
                  required
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs text-semantic-textSecondary mb-1 font-semibold">
                    {t('curriculum.items.itemType', 'نوع العنصر')}
                  </label>
                  <input
                    type="text"
                    value={itemModal.form.item_type}
                    onChange={(e) =>
                      setItemModal((prev) => ({
                        ...prev,
                        form: { ...prev.form, item_type: e.target.value }
                      }))
                    }
                    className={UI.input}
                  />
                </div>

                <div>
                  <label className="block text-xs text-semantic-textSecondary mb-1 font-semibold">
                    {t('curriculum.items.contentType', 'نوع المحتوى')}
                  </label>
                  <select
                    value={itemModal.form.content_type}
                    onChange={(e) =>
                      setItemModal((prev) => ({
                        ...prev,
                        form: { ...prev.form, content_type: e.target.value }
                      }))
                    }
                    className={UI.input}
                  >
                    <option value="text">text</option>
                    <option value="quran">quran</option>
                    <option value="book">book</option>
                    <option value="video">video</option>
                    <option value="audio">audio</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs text-semantic-textSecondary mb-1 font-semibold">
                    {t('curriculum.items.duration', 'المدة التقديرية (دقيقة)')}
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={itemModal.form.estimated_duration}
                    onChange={(e) =>
                      setItemModal((prev) => ({
                        ...prev,
                        form: { ...prev.form, estimated_duration: e.target.value }
                      }))
                    }
                    className={UI.input}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs text-semantic-textSecondary mb-1 font-semibold">
                    {t('curriculum.items.surahNumber', 'رقم السورة')}
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={114}
                    value={itemModal.form.surah_number}
                    onChange={(e) =>
                      setItemModal((prev) => ({
                        ...prev,
                        form: { ...prev.form, surah_number: e.target.value }
                      }))
                    }
                    className={UI.input}
                  />
                </div>

                <div>
                  <label className="block text-xs text-semantic-textSecondary mb-1 font-semibold">
                    {t('curriculum.items.fromAyah', 'من آية')}
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={itemModal.form.from_ayah}
                    onChange={(e) =>
                      setItemModal((prev) => ({
                        ...prev,
                        form: { ...prev.form, from_ayah: e.target.value }
                      }))
                    }
                    className={UI.input}
                  />
                </div>

                <div>
                  <label className="block text-xs text-semantic-textSecondary mb-1 font-semibold">
                    {t('curriculum.items.toAyah', 'إلى آية')}
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={itemModal.form.to_ayah}
                    onChange={(e) =>
                      setItemModal((prev) => ({
                        ...prev,
                        form: { ...prev.form, to_ayah: e.target.value }
                      }))
                    }
                    className={UI.input}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs text-semantic-textSecondary mb-1 font-semibold">
                    {t('curriculum.items.bookName', 'اسم الكتاب / المرجع')}
                  </label>
                  <input
                    type="text"
                    value={itemModal.form.book_name}
                    onChange={(e) =>
                      setItemModal((prev) => ({
                        ...prev,
                        form: { ...prev.form, book_name: e.target.value }
                      }))
                    }
                    className={UI.input}
                  />
                </div>

                <div>
                  <label className="block text-xs text-semantic-textSecondary mb-1 font-semibold">
                    {t('curriculum.items.chapterNumber', 'رقم الباب/الفصل')}
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={itemModal.form.chapter_number}
                    onChange={(e) =>
                      setItemModal((prev) => ({
                        ...prev,
                        form: { ...prev.form, chapter_number: e.target.value }
                      }))
                    }
                    className={UI.input}
                  />
                </div>

                <div className="grid grid-cols-2 gap-1.5">
                  <div>
                    <label className="block text-xs text-semantic-textSecondary mb-1 font-semibold">
                      {t('curriculum.items.fromPage', 'من ص')}
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={itemModal.form.from_page}
                      onChange={(e) =>
                        setItemModal((prev) => ({
                          ...prev,
                          form: { ...prev.form, from_page: e.target.value }
                        }))
                      }
                      className={UI.input}
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-semantic-textSecondary mb-1 font-semibold">
                      {t('curriculum.items.toPage', 'إلى ص')}
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={itemModal.form.to_page}
                      onChange={(e) =>
                        setItemModal((prev) => ({
                          ...prev,
                          form: { ...prev.form, to_page: e.target.value }
                        }))
                      }
                      className={UI.input}
                    />
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() =>
                    setItemModal({ open: false, form: { ...EMPTY_ITEM_FORM } })
                  }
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
                    : t('common.save', 'حفظ العنصر')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Item Details on Select */}
      {selectedItemInfo && (
        <div
          dir={isRtl ? 'rtl' : 'ltr'}
          className="fixed inset-0 z-50 bg-semantic-bgPage/80 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="dropdown-surface rounded-2xl p-6 w-full max-w-md space-y-3 text-xs">
            <div className="flex items-center justify-between border-b border-semantic-borderCard pb-2.5">
              <h3 className={UI.title}>{selectedItemInfo.item.displayTitle}</h3>
              <button
                type="button"
                onClick={() => setSelectedItemInfo(null)}
                className="p-1 text-semantic-textSecondary hover:text-semantic-textPrimary cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-semantic-textSecondary m-0">
              {t('curriculum.items.levelLabel', 'المستوى')}:{' '}
              <strong className="text-semantic-textPrimary">
                {selectedItemInfo.level?.level_name}
              </strong>
            </p>
            <p className="text-semantic-textSecondary m-0">
              {t('curriculum.items.contentType', 'نوع المحتوى')}:{' '}
              <span className="font-mono text-semantic-textPrimary">
                {selectedItemInfo.item.content_type || 'text'}
              </span>
            </p>
            {selectedItemInfo.item.surah_number && (
              <p className="text-semantic-textSecondary m-0">
                {t('curriculum.items.surahNumber', 'رقم السورة')}:{' '}
                <span className="font-mono text-semantic-textPrimary">
                  {selectedItemInfo.item.surah_number} (
                  {selectedItemInfo.item.from_ayah || '—'} -{' '}
                  {selectedItemInfo.item.to_ayah || '—'})
                </span>
              </p>
            )}
            {selectedItemInfo.item.book_name && (
              <p className="text-semantic-textSecondary m-0">
                {t('curriculum.items.bookName', 'اسم الكتاب / المرجع')}:{' '}
                <span className="text-semantic-textPrimary">
                  {selectedItemInfo.item.book_name}
                </span>
              </p>
            )}
            {(selectedItemInfo.item.from_page || selectedItemInfo.item.to_page) && (
              <p className="text-semantic-textSecondary m-0">
                {t('curriculum.items.pages', 'الصفحات')}:{' '}
                <span className="font-mono text-semantic-textPrimary">
                  {selectedItemInfo.item.from_page || '—'} -{' '}
                  {selectedItemInfo.item.to_page || '—'}
                </span>
              </p>
            )}
            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => setSelectedItemInfo(null)}
                className={`${UI.btnPrimary} w-auto px-4 py-2 text-xs`}
              >
                {t('common.close', 'إغلاق')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
