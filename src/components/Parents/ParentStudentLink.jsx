/* src/components/Parents/ParentStudentLink.jsx */
import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { supabase } from '@/lib/supabase';
import { Search, Check, UserCheck } from 'lucide-react';
import { formatName } from '@/utils/formatters';
import Select from '@/components/UI/Select';
import { UI } from '@/theme/styles';

const resolveStudentName = (rawName, isRtl = true) => {
  const base =
    typeof rawName === 'object' && rawName !== null
      ? isRtl
        ? rawName.ar || rawName.en || Object.values(rawName)[0] || ''
        : rawName.en || rawName.ar || Object.values(rawName)[0] || ''
      : rawName || '';
  return typeof formatName === 'function' ? formatName(base, isRtl ? 'ar' : 'en') : String(base);
};

export default function ParentStudentLink({ academyId, students: propStudents = null, isRtl = true }) {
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
      { label: '-- اضغط لاختيار ولي أمر --', value: '' },
      ...parents.map((p) => ({
        value: p.id,
        label: `${p.name} (${p.phone})`
      }))
    ],
    [parents]
  );

  const relationshipOptions = useMemo(
    () => [
      { label: 'أب (Father)', value: 'father' },
      { label: 'أم (Mother)', value: 'mother' },
      { label: 'ولي أمر (Guardian)', value: 'guardian' },
      { label: 'عم/خال (Uncle)', value: 'uncle' },
      { label: 'آخر (Other)', value: 'other' }
    ],
    []
  );

  const toggleStudentSelection = (studentId) => {
    setSelectedStudentIds((prev) =>
      prev.includes(studentId) ? prev.filter((id) => id !== studentId) : [...prev, studentId]
    );
  };

  const handleSaveLinks = async () => {
    if (!selectedParentId) {
      setStatusMsg({ type: 'error', text: 'يرجى اختيار ولي الأمر أولاً' });
      return;
    }

    try {
      setSaving(true);
      setStatusMsg(null);

      const { error: delErr } = await supabase
        .from('student_guardians')
        .delete()
        .eq('parent_id', selectedParentId);

      if (delErr) throw delErr;

      if (selectedStudentIds.length > 0) {
        const guardiansData = selectedStudentIds.map((studentId) => ({
          student_id: studentId,
          parent_id: selectedParentId,
          relationship_type: relationshipType
        }));

        const { error: linkErr } = await supabase
          .from('student_guardians')
          .insert(guardiansData);

        if (linkErr) throw linkErr;

        const { error: updErr } = await supabase
          .from('students')
          .update({ parent_id: selectedParentId })
          .in('id', selectedStudentIds);

        if (updErr) throw updErr;
      }

      const removedIds = initialLinkedIds.filter((id) => !selectedStudentIds.includes(id));
      if (removedIds.length > 0) {
        await supabase
          .from('students')
          .update({ parent_id: null })
          .in('id', removedIds)
          .eq('parent_id', selectedParentId);
      }

      setInitialLinkedIds(selectedStudentIds);
      setStatusMsg({ type: 'success', text: 'تم تحديث روابط الأبناء بنجاح!' });
      fetchData();
    } catch (err) {
      console.error('خطأ في حفظ العمليات:', err);
      setStatusMsg({ type: 'error', text: `حدث خطأ أثناء حفظ التغييرات: ${err.message}` });
    } finally {
      setSaving(false);
    }
  };

  const filteredStudents = students.filter((s) => {
    const label = resolveStudentName(s.name, isRtl);
    return label.toLowerCase().includes(searchQuery.trim().toLowerCase());
  });

  const dir = isRtl ? 'rtl' : 'ltr';

  return (
    <div
      dir={dir}
      className="w-full max-w-4xl mx-auto text-semantic-textPrimary font-['Cairo',system-ui,sans-serif] text-start"
    >
      {statusMsg && (
        <div
          className={`p-3 rounded-xl mb-4 text-xs font-bold border ${
            statusMsg.type === 'success'
              ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-400'
              : 'bg-semantic-dangerBg border-semantic-danger/40 text-semantic-danger'
          }`}
        >
          {statusMsg.text}
        </div>
      )}

      <div className="bg-semantic-surfaceCard p-4 rounded-2xl border border-semantic-borderCard mb-5 grid grid-cols-1 sm:grid-cols-2 gap-3.5 relative z-20">
        <div>
          <label className="block text-xs font-bold text-semantic-textPrimary mb-1.5">
            اختر ولي الأمر:
          </label>
          <Select
            title="اختر ولي الأمر"
            dir={dir}
            value={selectedParentId}
            onChange={(val) => setSelectedParentId(val ?? '')}
            options={parentOptions}
            placeholder="-- اضغط لاختيار ولي أمر --"
          />
        </div>

        <div>
          <label className="block text-xs font-bold text-semantic-textPrimary mb-1.5">
            صلة القرابة:
          </label>
          <Select
            title="صلة القرابة"
            dir={dir}
            value={relationshipType}
            onChange={(val) => setRelationshipType(val || 'father')}
            options={relationshipOptions}
            placeholder="اختر صلة القرابة..."
          />
        </div>
      </div>

      {selectedParentId && (
        <div className="bg-semantic-surfaceCard p-4 rounded-2xl border border-semantic-borderCard relative z-10">
          <div className="flex justify-between items-center mb-3">
            <h3 className="text-xs sm:text-sm font-bold text-semantic-textPrimary m-0">
              حدد الطلاب التابعين لولي الأمر:
            </h3>
            <span className="text-xs font-bold text-semantic-actionPrimary">
              محدد ({selectedStudentIds.length})
            </span>
          </div>

          <div className="relative mb-3">
            <input
              type="text"
              placeholder="بحث عن طالب..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full ps-3 pe-9 py-2 rounded-xl bg-semantic-surfaceInput border border-semantic-borderCard text-xs text-semantic-textPrimary focus:outline-none focus:border-semantic-actionPrimary"
            />
            <Search
              size={15}
              className="pointer-events-none absolute top-1/2 -translate-y-1/2 inset-inline-end-3 text-semantic-textSecondary"
            />
          </div>

          <div className="max-h-64 overflow-y-auto flex flex-col gap-2 mb-4 pe-1">
            {loadingLinks ? (
              <div className="text-center py-4 text-semantic-textSecondary text-xs">
                ⏳ جاري تحميل الروابط...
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
                        : 'bg-semantic-surfaceInput border-semantic-borderCard text-semantic-textPrimary hover:bg-semantic-surfaceInput/80'
                    }`}
                  >
                    <span className="text-xs sm:text-sm">{resolveStudentName(student.name, isRtl)}</span>
                    <div
                      className={`w-5 h-5 rounded-md flex items-center justify-center border ${
                        isSelected
                          ? 'bg-semantic-actionPrimary border-semantic-actionPrimary text-slate-950'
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
                لا يوجد طلاب مطابقين للبحث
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
            <span>{saving ? 'جاري التحديث...' : 'حفظ عمليات الربط'}</span>
          </button>
        </div>
      )}
    </div>
  );
}
