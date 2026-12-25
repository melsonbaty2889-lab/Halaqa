/* src/components/Parents/ParentStudentLink.jsx */
import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { supabase } from '@/lib/supabase';
import { Search, Check, UserCheck } from 'lucide-react';
import { formatName } from '@/utils/formatters';
import Select from '@/components/UI/Select';
import { UI } from '@/theme/styles';

const resolveLocalizedName = (rawName, isRtl = true, lang = 'ar') => {
  if (typeof rawName === 'object' && rawName !== null) {
    const base = isRtl
      ? rawName.ar || rawName[lang] || rawName.en || Object.values(rawName)[0] || ''
      : rawName[lang] || rawName.en || rawName.ar || Object.values(rawName)[0] || '';
    return typeof formatName === 'function' ? formatName(base, isRtl ? 'ar' : lang) : String(base);
  }
  const str = rawName || '';
  return typeof formatName === 'function' ? formatName(str, isRtl ? 'ar' : lang) : String(str);
};

export default function ParentStudentLink({
  academyId,
  students: propStudents = null,
  isRtl: propIsRtl,
  onLinksSaved
}) {
  const { t, i18n } = useTranslation();
  const currentLang = String(i18n?.language || 'ar').toLowerCase();
  const isRtl =
    typeof propIsRtl === 'boolean'
      ? propIsRtl
      : i18n?.dir
      ? i18n.dir() === 'rtl'
      : ['ar', 'ur'].some((lang) => currentLang.startsWith(lang));

  const [parents, setParents] = useState([]);
  const [students, setStudents] = useState(Array.isArray(propStudents) ? propStudents : []);
  const [selectedParentId, setSelectedParentId] = useState('');
  const [selectedStudentIds, setSelectedStudentIds] = useState([]);
  const [initialLinkedIds, setInitialLinkedIds] = useState([]);
  const [relationshipType, setRelationshipType] = useState('father');
  const [searchQuery, setSearchQuery] = useState('');

  const [loadingLinks, setLoadingLinks] = useState(false);
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState(null);

  useEffect(() => {
    if (Array.isArray(propStudents)) {
      setStudents(propStudents);
    }
  }, [propStudents]);

  const fetchData = useCallback(async () => {
    try {
      let parentQuery = supabase
        .from('parents')
        .select('id, name, phone')
        .order('name', { ascending: true });

      if (academyId) {
        parentQuery = parentQuery.eq('academy_id', academyId);
      }

      const promises = [parentQuery];
      const shouldFetchStudents = !Array.isArray(propStudents) || propStudents.length === 0;

      if (shouldFetchStudents) {
        let studentQuery = supabase.from('students').select('id, name, parent_id');
        if (academyId) {
          studentQuery = studentQuery.eq('academy_id', academyId);
        }
        promises.push(studentQuery);
      }

      const [pRes, sRes] = await Promise.all(promises);
      if (pRes?.data) setParents(pRes.data);
      if (sRes?.data) setStudents(sRes.data);
    } catch (err) {
      console.error('خطأ في جلب البيانات:', err);
    }
  }, [academyId, propStudents]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  useEffect(() => {
    if (!selectedParentId) {
      setSelectedStudentIds([]);
      setInitialLinkedIds([]);
      setLoadingLinks(false);
      return;
    }

    let active = true;
    async function loadGuardians() {
      setLoadingLinks(true);
      try {
        const { data } = await supabase
          .from('student_guardians')
          .select('student_id, relationship_type')
          .eq('parent_id', selectedParentId);

        if (!active) return;

        if (data) {
          const ids = data.map((d) => d.student_id);
          setSelectedStudentIds(ids);
          setInitialLinkedIds(ids);
          if (data.length > 0 && data[0].relationship_type) {
            setRelationshipType(data[0].relationship_type);
          }
        } else {
          setSelectedStudentIds([]);
          setInitialLinkedIds([]);
        }
      } finally {
        if (active) setLoadingLinks(false);
      }
    }

    loadGuardians();
    return () => {
      active = false;
    };
  }, [selectedParentId]);

  const parentOptions = useMemo(
    () => [
      { label: t('parents.select_parent_placeholder', '-- اضغط لاختيار ولي أمر --'), value: '' },
      ...parents.map((p) => {
        const displayName = resolveLocalizedName(p.name, isRtl, currentLang);
        return {
          value: p.id,
          label: p.phone ? `${displayName} (${p.phone})` : displayName
        };
      })
    ],
    [parents, t, isRtl, currentLang]
  );

  const relationshipOptions = useMemo(
    () => [
      { label: t('parents.rel_father', 'أب'), value: 'father' },
      { label: t('parents.rel_mother', 'أم'), value: 'mother' },
      { label: t('parents.rel_guardian', 'ولي أمر'), value: 'guardian' },
      { label: t('parents.rel_uncle', 'عم/خال'), value: 'uncle' },
      { label: t('parents.rel_other', 'آخر'), value: 'other' }
    ],
    [t]
  );

  const toggleStudentSelection = (studentId) => {
    setSelectedStudentIds((prev) =>
      prev.includes(studentId) ? prev.filter((id) => id !== studentId) : [...prev, studentId]
    );
  };

  const handleSaveLinks = async () => {
    if (!selectedParentId) {
      setStatusMsg({
        type: 'error',
        text: t('parents.select_parent_required', 'يرجى اختيار ولي الأمر أولاً')
      });
      return;
    }

    try {
      setSaving(true);
      setStatusMsg(null);

      const removedIds = initialLinkedIds.filter((id) => !selectedStudentIds.includes(id));
      const addedIds = selectedStudentIds.filter((id) => !initialLinkedIds.includes(id));
      const keptIds = selectedStudentIds.filter((id) => initialLinkedIds.includes(id));

      // 1) حذف الروابط الملغاة فقط (دون المساس بباقي أولياء الأمور)
      if (removedIds.length > 0) {
        const { error: delErr } = await supabase
          .from('student_guardians')
          .delete()
          .eq('parent_id', selectedParentId)
          .in('student_id', removedIds);

        if (delErr) throw delErr;

        await supabase
          .from('students')
          .update({ parent_id: null })
          .in('id', removedIds)
          .eq('parent_id', selectedParentId);
      }

      // 2) تحديث صلة القرابة للروابط المستمرة دون تغيير is_primary
      if (keptIds.length > 0) {
        const { error: updKeepErr } = await supabase
          .from('student_guardians')
          .update({ relationship_type: relationshipType })
          .eq('parent_id', selectedParentId)
          .in('student_id', keptIds);

        if (updKeepErr) throw updKeepErr;
      }

      // 3) إضافة الروابط الجديدة مع ضبط is_primary تلقائياً إن لم يوجد ولي أساسي
      if (addedIds.length > 0) {
        const { data: existingLinks } = await supabase
          .from('student_guardians')
          .select('student_id, parent_id, is_primary')
          .in('student_id', addedIds);

        const primaryExistsForStudent = new Set(
          (existingLinks || [])
            .filter((l) => l.is_primary && l.parent_id !== selectedParentId)
            .map((l) => l.student_id)
        );

        const guardiansData = addedIds.map((studentId) => ({
          student_id: studentId,
          parent_id: selectedParentId,
          relationship_type: relationshipType,
          is_primary: !primaryExistsForStudent.has(studentId)
        }));

        const { error: linkErr } = await supabase
          .from('student_guardians')
          .insert(guardiansData);

        if (linkErr) throw linkErr;

        const primaryAddedIds = guardiansData
          .filter((g) => g.is_primary)
          .map((g) => g.student_id);

        if (primaryAddedIds.length > 0) {
          const { error: updErr } = await supabase
            .from('students')
            .update({ parent_id: selectedParentId })
            .in('id', primaryAddedIds);

          if (updErr) throw updErr;
        }
      }

      setInitialLinkedIds(selectedStudentIds);
      setStatusMsg({
        type: 'success',
        text: t('parents.links_saved_success', 'تم تحديث روابط الأبناء بنجاح!')
      });
      await fetchData();
      if (typeof onLinksSaved === 'function') onLinksSaved();
    } catch (err) {
      console.error('خطأ في حفظ العمليات:', err);
      setStatusMsg({
        type: 'error',
        text: `${t('parents.links_save_error', 'حدث خطأ أثناء حفظ التغييرات')}: ${err.message}`
      });
    } finally {
      setSaving(false);
    }
  };

  const filteredStudents = students.filter((s) => {
    const label = resolveLocalizedName(s.name, isRtl, currentLang);
    return label.toLowerCase().includes(searchQuery.trim().toLowerCase());
  });

  const dir = isRtl ? 'rtl' : 'ltr';

  return (
    <div
      dir={dir}
      className="w-full max-w-4xl mx-auto text-semantic-textPrimary font-cairo text-start"
    >
      {statusMsg && (
        <div
          className={`p-3 rounded-xl mb-4 text-xs font-bold border ${
            statusMsg.type === 'success'
              ? 'bg-semantic-successBg border-semantic-successBorder text-semantic-success'
              : 'bg-semantic-dangerBg border-semantic-danger/40 text-semantic-danger'
          }`}
        >
          {statusMsg.text}
        </div>
      )}

      <div className="bg-semantic-surfaceCard p-4 rounded-2xl border border-semantic-borderCard mb-5 grid grid-cols-1 sm:grid-cols-2 gap-3.5 relative z-20">
        <div>
          <label className="block text-xs font-bold text-semantic-textPrimary mb-1.5">
            {t('parents.choose_parent', 'اختر ولي الأمر:')}
          </label>
          <Select
            title={t('parents.choose_parent_title', 'اختر ولي الأمر')}
            dir={dir}
            value={selectedParentId}
            onChange={(val) => setSelectedParentId(val ?? '')}
            options={parentOptions}
            placeholder={t('parents.select_parent_placeholder', '-- اضغط لاختيار ولي أمر --')}
          />
        </div>

        <div>
          <label className="block text-xs font-bold text-semantic-textPrimary mb-1.5">
            {t('parents.relationship_type', 'صلة القرابة:')}
          </label>
          <Select
            title={t('parents.relationship_type_title', 'صلة القرابة')}
            dir={dir}
            value={relationshipType}
            onChange={(val) => setRelationshipType(val || 'father')}
            options={relationshipOptions}
            placeholder={t('parents.select_relationship_placeholder', 'اختر صلة القرابة...')}
          />
        </div>
      </div>

      {selectedParentId && (
        <div className="bg-semantic-surfaceCard p-4 rounded-2xl border border-semantic-borderCard relative z-10">
          <div className="flex justify-between items-center mb-3">
            <h3 className="text-xs sm:text-sm font-bold text-semantic-textPrimary m-0">
              {t('parents.select_children_label', 'حدد الطلاب التابعين لولي الأمر:')}
            </h3>
            <span className="text-xs font-bold text-semantic-actionPrimary">
              {t('parents.selected_count', 'محدد')} ({selectedStudentIds.length})
            </span>
          </div>

          <div className="relative mb-3">
            <input
              type="text"
              placeholder={t('parents.search_student_placeholder', 'بحث عن طالب...')}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full ps-3 pe-9 py-2 rounded-xl bg-semantic-surfaceInput border border-semantic-borderInput text-xs text-semantic-textPrimary focus:outline-none focus:border-semantic-actionPrimary"
            />
            <Search
              size={15}
              className="pointer-events-none absolute top-1/2 -translate-y-1/2 inset-inline-end-3 text-semantic-textSecondary"
            />
          </div>

          <div className="max-h-64 overflow-y-auto flex flex-col gap-2 mb-4 pe-1">
            {loadingLinks ? (
              <div className="text-center py-4 text-semantic-textSecondary text-xs">
                ⏳ {t('parents.loading_links', 'جاري تحميل الروابط...')}
              </div>
            ) : filteredStudents.length > 0 ? (
              filteredStudents.map((student) => {
                const isSelected = selectedStudentIds.includes(student.id);
                return (
                  <div
                    key={student.id}
                    onClick={() => toggleStudentSelection(student.id)}
                    className={`px-3 py-2.5 rounded-xl cursor-pointer flex items-center justify-between transition border ${
                      isSelected
                        ? 'bg-semantic-actionPrimary/15 border-semantic-actionPrimary text-semantic-actionPrimary font-bold'
                        : 'bg-semantic-surfaceInput border-semantic-borderInput text-semantic-textPrimary hover:border-semantic-borderHover'
                    }`}
                  >
                    <span className="text-xs sm:text-sm">
                      {resolveLocalizedName(student.name, isRtl, currentLang)}
                    </span>
                    <div
                      className={`w-5 h-5 rounded-md flex items-center justify-center border ${
                        isSelected
                          ? 'bg-semantic-actionPrimary border-semantic-actionPrimary text-semantic-textPrimary'
                          : 'bg-transparent border-semantic-borderInput'
                      }`}
                    >
                      {isSelected && <Check size={13} />}
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="text-center py-4 text-semantic-textSecondary text-xs">
                {t('parents.no_matching_students', 'لا يوجد طلاب مطابقين للبحث')}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={handleSaveLinks}
            disabled={saving}
            className={`${UI.btnPrimary} w-full py-2.5 rounded-xl font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5 cursor-pointer`}
          >
            <UserCheck size={16} />
            <span>
              {saving
                ? t('parents.updating_links', 'جاري التحديث...')
                : t('parents.save_links', 'حفظ عمليات الربط')}
            </span>
          </button>
        </div>
      )}
    </div>
  );
}
