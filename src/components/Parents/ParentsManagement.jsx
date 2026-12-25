/* src/components/Parents/ParentsManagement.jsx */
import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Users,
  Link2,
  UserPlus,
  Trash2,
  ShieldCheck,
  Phone,
  Mail,
  Search,
  Check,
  X
} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAcademy } from '@/context/AcademyContext';
import { useParents } from '@/hooks/useParents';
import { ROLES, sanitizeRole, isSuperAdmin, isAdmin } from '@/constants/roles';
import PageLayout from '@/components/UI/PageLayout';
import Select from '@/components/UI/Select';
import { UI } from '@/theme/styles';

import ParentCardItem from './ParentCardItem';
import ParentModal from './ParentModal';
import ParentStudentLink from './ParentStudentLink';

const RELATIONSHIP_OPTIONS_DEFAULT = [
  { value: 'father', labelAr: 'أب' },
  { value: 'mother', labelAr: 'أم' },
  { value: 'guardian', labelAr: 'ولي أمر' },
  { value: 'grandfather', labelAr: 'جد' },
  { value: 'grandmother', labelAr: 'جدة' },
  { value: 'uncle', labelAr: 'عم / خال' },
  { value: 'aunt', labelAr: 'عمة / خالة' },
  { value: 'brother', labelAr: 'أخ' },
  { value: 'sister', labelAr: 'أخت' },
  { value: 'other', labelAr: 'آخر' },
];

export default function ParentsManagement({
  academyId,
  students = [],
  isRtl: propIsRtl,
  userRole: propUserRole,
  session: propSession,
}) {
  const { t, i18n } = useTranslation();
  const { userRole: ctxUserRole, user: ctxUser } = useAcademy();

  const currentLang = String(i18n?.language || 'ar').toLowerCase();
  const isRtl =
    typeof propIsRtl === 'boolean'
      ? propIsRtl
      : i18n?.dir
      ? i18n.dir() === 'rtl'
      : ['ar', 'ur'].some((lang) => currentLang.startsWith(lang));

  const dir = isRtl ? 'rtl' : 'ltr';

  const cleanRole = useMemo(() => {
    const raw = propUserRole || ctxUserRole || ROLES.ADMIN;
    return sanitizeRole(raw) || ROLES.ADMIN;
  }, [propUserRole, ctxUserRole]);

  const isStaffOrAdmin = useMemo(() => {
    return (
      isSuperAdmin(cleanRole) ||
      isAdmin(cleanRole) ||
      cleanRole === ROLES.MANAGER
    );
  }, [cleanRole]);

  const isParentRole = cleanRole === ROLES.PARENT;
  const currentUserId = propSession?.user?.id || ctxUser?.id || null;
  const currentUserEmail = (propSession?.user?.email || ctxUser?.email || '').trim().toLowerCase();

  const [viewMode, setViewMode] = useState('list');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [sortBy, setSortBy] = useState('newest');

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [parentToEdit, setParentToEdit] = useState(null);

  // حالة ولي الأمر الثانوي لوضع PARENT (بحث بالهاتف -> اختيار -> ربط)
  const [studentGuardiansMap, setStudentGuardiansMap] = useState(new Map());
  const [loadingGuardians, setLoadingGuardians] = useState(false);
  const [secondaryModalStudent, setSecondaryModalStudent] = useState(null);
  const [phoneSearch, setPhoneSearch] = useState('');
  const [searchingCandidates, setSearchingCandidates] = useState(false);
  const [searchPerformed, setSearchPerformed] = useState(false);
  const [candidates, setCandidates] = useState([]);
  const [selectedCandidateId, setSelectedCandidateId] = useState('');
  const [secondaryForm, setSecondaryForm] = useState({
    relationship_type: 'mother',
    can_view_reports: true,
    can_receive_notifications: true,
    can_pickup_student: false,
    can_pay: false,
  });
  const [feedback, setFeedback] = useState(null);

  const {
    parents,
    loading,
    refetch,
    toggleParentActive,
    searchSecondaryGuardianCandidates,
    addSecondaryGuardian,
    removeSecondaryGuardian,
    isAddingSecondary,
    isRemovingSecondary,
    academyId: resolvedAcademyId,
  } = useParents({ academyId });

  const effectiveAcademyId = resolvedAcademyId || academyId;

  const fetchStudentGuardians = useCallback(async () => {
    const studentIds = (Array.isArray(students) ? students : [])
      .map((s) => s?.id)
      .filter(Boolean);

    if (!isParentRole || studentIds.length === 0) {
      setStudentGuardiansMap(new Map());
      return;
    }

    setLoadingGuardians(true);
    try {
      const { data: links, error } = await supabase
        .from('student_guardians')
        .select(
          'id, student_id, parent_id, relationship_type, is_primary, can_pay, can_view_reports, can_receive_notifications, can_pickup_student'
        )
        .in('student_id', studentIds);

      if (error) throw error;

      const parentIds = Array.from(
        new Set((links || []).map((l) => l.parent_id).filter(Boolean))
      );

      let parentsById = new Map();
      if (parentIds.length > 0) {
        const { data: parentRows } = await supabase
          .from('parents')
          .select('id, name, phone, email, profile_id, is_active')
          .in('id', parentIds);

        parentsById = new Map((parentRows || []).map((p) => [p.id, p]));
      }

      const map = new Map();
      (links || []).forEach((link) => {
        if (!map.has(link.student_id)) map.set(link.student_id, []);
        map.get(link.student_id).push({
          ...link,
          parent: parentsById.get(link.parent_id) || null,
        });
      });

      setStudentGuardiansMap(map);
    } catch (err) {
      console.error('خطأ في جلب أولياء الأمور للطلاب:', err);
    } finally {
      setLoadingGuardians(false);
    }
  }, [isParentRole, students]);

  useEffect(() => {
    fetchStudentGuardians();
  }, [fetchStudentGuardians]);

  const handleRefresh = useCallback(async () => {
    await refetch();
    if (isParentRole) {
      await fetchStudentGuardians();
    }
  }, [refetch, isParentRole, fetchStudentGuardians]);

  const handleOpenAdd = () => {
    setParentToEdit(null);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (parent) => {
    setParentToEdit(parent);
    setIsModalOpen(true);
  };

  const handleToggleActive = async (parent) => {
    if (!parent?.id) return;
    const nextActive = !(parent.is_active !== false);
    const result = await toggleParentActive(parent.id, nextActive);
    if (!result?.success) {
      console.error('خطأ في تحديث حالة ولي الأمر:', result?.error);
    }
  };

  const currentParentRecord = useMemo(() => {
    if (!isParentRole) return null;
    const list = Array.isArray(parents) ? parents : [];
    return (
      list.find(
        (p) =>
          (currentUserId && p.profile_id === currentUserId) ||
          (currentUserEmail && (p.email || '').trim().toLowerCase() === currentUserEmail)
      ) || null
    );
  }, [isParentRole, parents, currentUserId, currentUserEmail]);

  const parentChildrenData = useMemo(() => {
    if (!isParentRole) return [];
    const list = Array.isArray(students) ? students : [];

    return list
      .map((student) => {
        const links = studentGuardiansMap.get(student.id) || [];
        const myLink = links.find(
          (l) =>
            (currentParentRecord && l.parent_id === currentParentRecord.id) ||
            (currentUserId && l.parent?.profile_id === currentUserId)
        );
        const isLinkedByStudentCol =
          currentParentRecord && student.parent_id === currentParentRecord.id;

        if (!myLink && !isLinkedByStudentCol) return null;

        const isPrimaryGuardian =
          Boolean(myLink?.is_primary) || (!myLink && isLinkedByStudentCol);
        const secondaryGuardians = links.filter(
          (l) => !l.is_primary && l.parent_id !== currentParentRecord?.id
        );
        const canAddSecondary = isPrimaryGuardian && links.length < 2;

        return {
          student,
          myLink,
          isPrimaryGuardian,
          linksCount: links.length,
          secondaryGuardians,
          canAddSecondary,
        };
      })
      .filter(Boolean);
  }, [isParentRole, students, studentGuardiansMap, currentParentRecord, currentUserId]);

  const openSecondaryModal = (student) => {
    setFeedback(null);
    setSecondaryModalStudent(student);
    setPhoneSearch('');
    setCandidates([]);
    setSelectedCandidateId('');
    setSearchPerformed(false);
    setSecondaryForm({
      relationship_type: 'mother',
      can_view_reports: true,
      can_receive_notifications: true,
      can_pickup_student: false,
      can_pay: false,
    });
  };

  const handleSearchCandidate = async (e) => {
    e?.preventDefault?.();
    if (!secondaryModalStudent?.id) return;

    const cleanPhone = phoneSearch.trim();
    if (!cleanPhone) {
      setFeedback({
        type: 'error',
        text: t('parents.secondary_phone_required', 'يرجى إدخال رقم هاتف ولي الأمر الثانوي للبحث.'),
      });
      return;
    }

    setFeedback(null);
    setSearchingCandidates(true);
    setSearchPerformed(true);
    setSelectedCandidateId('');

    const res = await searchSecondaryGuardianCandidates(secondaryModalStudent.id, cleanPhone);
    setSearchingCandidates(false);

    if (!res?.success) {
      setCandidates([]);
      setFeedback({
        type: 'error',
        text: res?.error || t('parents.secondary_search_error', 'تعذر البحث عن الحساب.'),
      });
      return;
    }

    const list = Array.isArray(res.data) ? res.data : [];
    setCandidates(list);
    if (list.length === 1) {
      setSelectedCandidateId(list[0].id);
    }
  };

  const handleSaveSecondaryGuardian = async (e) => {
    e.preventDefault();
    if (!secondaryModalStudent?.id) return;

    if (!selectedCandidateId) {
      setFeedback({
        type: 'error',
        text: t('parents.secondary_select_required', 'يرجى البحث واختيار حساب ولي الأمر الثانوي أولاً.'),
      });
      return;
    }

    const res = await addSecondaryGuardian({
      studentId: secondaryModalStudent.id,
      secondaryParentId: selectedCandidateId,
      relationship_type: secondaryForm.relationship_type,
      can_view_reports: secondaryForm.can_view_reports,
      can_receive_notifications: secondaryForm.can_receive_notifications,
      can_pickup_student: secondaryForm.can_pickup_student,
      can_pay: secondaryForm.can_pay,
    });

    if (!res?.success) {
      const rawErr = res?.error || '';
      const msg = rawErr.includes('Maximum of 2')
        ? t('parents.max_guardians_reached', 'الحد الأقصى هو وليّي أمر فقط لكل طالب.')
        : rawErr.includes('Only primary')
        ? t('parents.primary_only_error', 'يمكن لولي الأمر الأساسي فقط ربط ولي أمر ثانوي.')
        : rawErr || t('parents.secondary_add_error', 'تعذر ربط ولي الأمر الثانوي.');

      setFeedback({ type: 'error', text: msg });
      return;
    }

    setFeedback({
      type: 'success',
      text: t('parents.secondary_add_success', 'تم ربط ولي الأمر الثانوي بنجاح.'),
    });
    setSecondaryModalStudent(null);
    await handleRefresh();
  };

  const handleRemoveSecondary = async (studentId, guardianParentId) => {
    setFeedback(null);
    const res = await removeSecondaryGuardian(studentId, guardianParentId);
    if (!res?.success) {
      setFeedback({
        type: 'error',
        text: res?.error || t('parents.secondary_remove_error', 'تعذر إزالة ولي الأمر الثانوي.'),
      });
      return;
    }
    setFeedback({
      type: 'success',
      text: t('parents.secondary_remove_success', 'تمت إزالة ولي الأمر الثانوي.'),
    });
    await handleRefresh();
  };

  const childrenCountByParentId = useMemo(() => {
    const map = new Map();
    const setsByParent = new Map();

    const addLink = (pId, sId) => {
      if (!pId) return;
      if (!setsByParent.has(pId)) setsByParent.set(pId, new Set());
      if (sId) {
        setsByParent.get(pId).add(String(sId));
      } else if (!setsByParent.get(pId).size) {
        map.set(pId, (map.get(pId) || 0) + 1);
      }
    };

    (Array.isArray(parents) ? parents : []).forEach((parent) => {
      const links = Array.isArray(parent?.guardian_links) ? parent.guardian_links : [];
      links.forEach((link) => {
        addLink(link?.parent_id || parent?.id, link?.student_id);
      });
    });

    (Array.isArray(students) ? students : []).forEach((st) => {
      if (st?.parent_id) {
        addLink(st.parent_id, st.id);
      }
    });

    setsByParent.forEach((studentSet, pId) => {
      map.set(pId, Math.max(map.get(pId) || 0, studentSet.size));
    });

    return map;
  }, [parents, students]);

  const stats = useMemo(() => {
    const list = Array.isArray(parents) ? parents : [];
    const activeCount = list.filter((p) => p && p.is_active !== false).length;
    const inactiveCount = list.filter((p) => p && p.is_active === false).length;
    const withEmailCount = list.filter((p) => p && Boolean((p.email || '').trim())).length;

    return {
      total: list.length,
      active: activeCount,
      inactive: inactiveCount,
      withEmail: withEmailCount,
    };
  }, [parents]);

  const filteredParents = useMemo(() => {
    const q = (searchQuery || '').trim().toLowerCase();
    const list = (Array.isArray(parents) ? parents : []).filter((p) => {
      if (!p) return false;
      const matchesSearch =
        !q ||
        (p.name || '').toLowerCase().includes(q) ||
        (p.phone || '').toLowerCase().includes(q) ||
        (p.email || '').toLowerCase().includes(q);

      let matchesStatus = true;
      if (statusFilter === 'active') matchesStatus = p.is_active !== false;
      if (statusFilter === 'inactive') matchesStatus = p.is_active === false;
      if (statusFilter === 'with_email') matchesStatus = Boolean((p.email || '').trim());

      return matchesSearch && matchesStatus;
    });

    if (sortBy === 'name') {
      return [...list].sort((a, b) =>
        (a.name || '').localeCompare(b.name || '', isRtl ? 'ar' : currentLang)
      );
    }
    return list;
  }, [parents, searchQuery, statusFilter, sortBy, isRtl, currentLang]);

  const resetFilters = () => {
    setSearchQuery('');
    setStatusFilter('all');
    setSortBy('newest');
  };

  const hasActiveFilters =
    searchQuery.trim() !== '' || statusFilter !== 'all' || sortBy !== 'newest';

  const statusOptions = [
    { label: t('parents.filter_all', 'جميع الأولياء'), value: 'all' },
    { label: t('status_active', 'نشط'), value: 'active' },
    { label: t('status_inactive', 'غير نشط'), value: 'inactive' },
    { label: t('parents.with_email', 'لديهم بريد إلكتروني'), value: 'with_email' },
  ];

  const sortOptions = [
    { label: t('students.sort_newest', 'الأحدث إضافةً'), value: 'newest' },
    { label: t('students.sort_name', 'ترتيب أبجدي'), value: 'name' },
  ];

  const relationshipOptions = RELATIONSHIP_OPTIONS_DEFAULT.map((opt) => ({
    value: opt.value,
    label: t(`parents.rel_${opt.value}`, opt.labelAr),
  }));

  // 1) عرض ولي الأمر (PARENT)
  if (!isStaffOrAdmin) {
    return (
      <div dir={dir} className="font-cairo space-y-4 text-semantic-textPrimary">
        <div className="bg-semantic-surfaceCard border border-semantic-borderCard rounded-2xl p-4 sm:p-5 flex items-center justify-between gap-3 shadow-main">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-11 h-11 rounded-xl bg-semantic-successBg text-semantic-success border border-semantic-successBorder flex items-center justify-center shrink-0">
              <Users className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h1 className="text-lg font-bold text-semantic-textPrimary m-0 truncate">
                {t('parents.my_children_title', 'أبنائي وأولياء الأمور')}
              </h1>
              <p className="text-xs text-semantic-textSecondary m-0">
                {t(
                  'parents.my_children_subtitle',
                  'متابعة بيانات أبنائك وربط ولي أمر ثانوي مسجل برقم الهاتف'
                )}
              </p>
            </div>
          </div>
        </div>

        {feedback && (
          <div
            className={`p-3 rounded-xl text-xs font-bold border ${
              feedback.type === 'success'
                ? 'bg-semantic-successBg border-semantic-successBorder text-semantic-success'
                : 'bg-semantic-dangerBg border-semantic-danger/40 text-semantic-danger'
            }`}
          >
            {feedback.text}
          </div>
        )}

        {currentParentRecord && (
          <ParentCardItem
            parent={currentParentRecord}
            childrenCount={parentChildrenData.length}
            readOnly
            isRtl={isRtl}
          />
        )}

        {loading || loadingGuardians ? (
          <div className="text-center py-10 bg-semantic-surfaceCard rounded-2xl border border-semantic-borderCard text-xs text-semantic-textSecondary">
            {t('common.loading', 'جاري التحميل...')}
          </div>
        ) : parentChildrenData.length === 0 ? (
          <div className="text-center py-12 bg-semantic-surfaceCard rounded-2xl border border-semantic-borderCard space-y-2">
            <Users className="w-10 h-10 text-semantic-textMuted mx-auto" />
            <p className="text-semantic-textPrimary font-medium text-sm">
              {t('parents.no_linked_children', 'لا يوجد أبناء مرتبطون بحسابك حالياً.')}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3">
            {parentChildrenData.map(
              ({
                student,
                isPrimaryGuardian,
                secondaryGuardians,
                canAddSecondary,
              }) => {
                const studentName =
                  typeof student?.name === 'object'
                    ? student.name[currentLang] || student.name.ar || student.name.en || ''
                    : student?.name || '';

                return (
                  <div
                    key={student.id}
                    className="bg-semantic-surfaceCard border border-semantic-borderCard rounded-2xl p-4 space-y-3"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                      <div className="flex items-center gap-2.5 flex-wrap">
                        <h3 className="text-sm sm:text-base font-bold text-semantic-textPrimary m-0">
                          {studentName}
                        </h3>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                            isPrimaryGuardian
                              ? 'bg-semantic-successBg text-semantic-success border-semantic-successBorder'
                              : 'bg-semantic-surfaceInput text-semantic-textSecondary border-semantic-borderInput'
                          }`}
                        >
                          {isPrimaryGuardian
                            ? t('parents.primary_guardian', 'ولي أمر أساسي')
                            : t('parents.secondary_guardian_read_only', 'ولي أمر ثانوي (للقراءة)')}
                        </span>
                      </div>

                      {canAddSecondary && (
                        <button
                          type="button"
                          onClick={() => openSecondaryModal(student)}
                          disabled={isAddingSecondary}
                          className={`${UI.btnPrimary} w-auto px-3.5 py-2 text-xs font-bold`}
                        >
                          <UserPlus className="w-4 h-4" />
                          <span>{t('parents.add_secondary_guardian', 'إضافة ولي أمر ثانوي')}</span>
                        </button>
                      )}
                    </div>

                    <div className="border-t border-semantic-borderCard pt-3 space-y-2">
                      <div className="flex items-center gap-1.5 text-xs font-bold text-semantic-textSecondary">
                        <ShieldCheck className="w-4 h-4 text-semantic-success" />
                        <span>{t('parents.secondary_guardians_list', 'أولياء الأمور الثانويون')}</span>
                      </div>

                      {secondaryGuardians.length === 0 ? (
                        <p className="text-xs text-semantic-textMuted m-0">
                          {t('parents.no_secondary_guardian', 'لا يوجد ولي أمر ثانوي مرتبط بهذا الطالب.')}
                        </p>
                      ) : (
                        <div className="space-y-2">
                          {secondaryGuardians.map((sec) => (
                            <div
                              key={sec.id}
                              className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-semantic-surfaceInput border border-semantic-borderInput"
                            >
                              <div className="min-w-0">
                                <p className="text-xs font-bold text-semantic-textPrimary m-0 truncate">
                                  {sec.parent?.name || t('parents.unnamed', 'ولي أمر بدون اسم')}
                                </p>
                                <div className="flex items-center gap-3 text-[11px] text-semantic-textSecondary mt-1 flex-wrap">
                                  {sec.parent?.phone && (
                                    <span className="inline-flex items-center gap-1" dir="ltr">
                                      <Phone className="w-3 h-3 text-semantic-actionPrimary" />
                                      {sec.parent.phone}
                                    </span>
                                  )}
                                  {sec.parent?.email && (
                                    <span className="inline-flex items-center gap-1">
                                      <Mail className="w-3 h-3 text-semantic-textMuted" />
                                      {sec.parent.email}
                                    </span>
                                  )}
                                </div>
                              </div>

                              {isPrimaryGuardian && (
                                <button
                                  type="button"
                                  onClick={() => handleRemoveSecondary(student.id, sec.parent_id)}
                                  disabled={isRemovingSecondary}
                                  className="px-2.5 py-1.5 rounded-lg text-xs font-bold bg-semantic-dangerBg text-semantic-danger border border-semantic-danger/40 hover:opacity-90 flex items-center gap-1 shrink-0 cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                  <span>{t('common.remove', 'إزالة')}</span>
                                </button>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                );
              }
            )}
          </div>
        )}

        {/* نافذة البحث برقم الهاتف وربط ولي أمر ثانوي */}
        {secondaryModalStudent && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-semantic-bgPage/80 backdrop-blur-sm">
            <div className="w-full max-w-md bg-semantic-surfaceCard border border-semantic-borderCard rounded-2xl p-4 sm:p-5 shadow-main space-y-4">
              <div className="flex items-center justify-between border-b border-semantic-borderCard pb-3">
                <h2 className="text-sm sm:text-base font-bold text-semantic-textPrimary m-0">
                  {t('parents.add_secondary_guardian', 'إضافة ولي أمر ثانوي')}
                </h2>
                <button
                  type="button"
                  onClick={() => setSecondaryModalStudent(null)}
                  className="p-1.5 rounded-lg text-semantic-textSecondary hover:text-semantic-textPrimary cursor-pointer"
                  aria-label={t('common.close', 'إغلاق')}
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-2">
                <label className="block text-xs font-bold text-semantic-textSecondary">
                  {t('parents.secondary_search_phone_label', 'ابحث برقم هاتف حساب ولي الأمر المسجل')}
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="tel"
                    dir="ltr"
                    value={phoneSearch}
                    onChange={(e) => setPhoneSearch(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleSearchCandidate(e);
                    }}
                    className={UI.input}
                    placeholder="+20..."
                  />
                  <button
                    type="button"
                    onClick={handleSearchCandidate}
                    disabled={searchingCandidates}
                    className={`${UI.btnSecondary} w-auto px-3.5 py-2.5 text-xs font-bold shrink-0`}
                  >
                    <Search className="w-4 h-4" />
                    <span>{searchingCandidates ? t('common.searching', 'بحث...') : t('common.search', 'بحث')}</span>
                  </button>
                </div>

                {searchPerformed && (
                  <div className="space-y-1.5 pt-1">
                    {candidates.length === 0 ? (
                      <p className="text-[11px] text-semantic-textMuted m-0">
                        {t(
                          'parents.secondary_not_found',
                          'لا يوجد حساب ولي أمر مسجل بهذا الرقم في الأكاديمية. يجب أن يسجل ولي الأمر الثانوي أولاً.'
                        )}
                      </p>
                    ) : (
                      candidates.map((cand) => {
                        const isSelected = selectedCandidateId === cand.id;
                        return (
                          <button
                            key={cand.id}
                            type="button"
                            onClick={() => setSelectedCandidateId(cand.id)}
                            className={`w-full p-2.5 rounded-xl border text-start flex items-center justify-between gap-2 transition cursor-pointer ${
                              isSelected
                                ? 'bg-semantic-actionPrimary/15 border-semantic-actionPrimary text-semantic-textPrimary'
                                : 'bg-semantic-surfaceInput border-semantic-borderInput text-semantic-textSecondary hover:text-semantic-textPrimary'
                            }`}
                          >
                            <div className="min-w-0">
                              <p className="text-xs font-bold m-0 truncate">{cand.name}</p>
                              <p className="text-[11px] font-mono m-0" dir="ltr">{cand.phone}</p>
                            </div>
                            {isSelected && <Check className="w-4 h-4 text-semantic-actionPrimary shrink-0" />}
                          </button>
                        );
                      })
                    )}
                  </div>
                )}
              </div>

              <form onSubmit={handleSaveSecondaryGuardian} className="space-y-3">
                <div>
                  <label className="block text-xs font-bold text-semantic-textSecondary mb-1">
                    {t('parents.relationship_type', 'صلة القرابة')}
                  </label>
                  <Select
                    title={t('parents.relationship_type', 'صلة القرابة')}
                    dir={dir}
                    value={secondaryForm.relationship_type}
                    onChange={(val) =>
                      setSecondaryForm((p) => ({ ...p, relationship_type: val || 'mother' }))
                    }
                    options={relationshipOptions}
                  />
                </div>

                <div className="grid grid-cols-2 gap-2 pt-1 text-xs text-semantic-textSecondary">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={secondaryForm.can_view_reports}
                      onChange={(e) =>
                        setSecondaryForm((p) => ({ ...p, can_view_reports: e.target.checked }))
                      }
                    />
                    <span>{t('parents.can_view_reports', 'عرض التقارير')}</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={secondaryForm.can_receive_notifications}
                      onChange={(e) =>
                        setSecondaryForm((p) => ({
                          ...p,
                          can_receive_notifications: e.target.checked,
                        }))
                      }
                    />
                    <span>{t('parents.can_receive_notifications', 'استلام الإشعارات')}</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={secondaryForm.can_pickup_student}
                      onChange={(e) =>
                        setSecondaryForm((p) => ({ ...p, can_pickup_student: e.target.checked }))
                      }
                    />
                    <span>{t('parents.can_pickup_student', 'استلام الطالب')}</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={secondaryForm.can_pay}
                      onChange={(e) =>
                        setSecondaryForm((p) => ({ ...p, can_pay: e.target.checked }))
                      }
                    />
                    <span>{t('parents.can_pay', 'سداد الرسوم')}</span>
                  </label>
                </div>

                <div className="flex items-center gap-2 pt-2">
                  <button
                    type="submit"
                    disabled={isAddingSecondary || !selectedCandidateId}
                    className={UI.btnPrimary}
                  >
                    {isAddingSecondary
                      ? t('common.saving', 'جاري الحفظ...')
                      : t('parents.link_secondary_btn', 'ربط كولي أمر ثانوي')}
                  </button>
                  <button
                    type="button"
                    onClick={() => setSecondaryModalStudent(null)}
                    className={UI.btnSecondary}
                  >
                    {t('common.cancel', 'إلغاء')}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    );
  }

  // 2) عرض الإدارة (ADMIN / MANAGER / SUPER_ADMIN)
  if (viewMode === 'link') {
    return (
      <div dir={dir} className="font-cairo space-y-4 text-semantic-textPrimary">
        <div className="bg-semantic-surfaceCard border border-semantic-borderCard rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row items-center justify-between gap-4 shadow-xl">
          <div className="flex items-center gap-3 text-start w-full sm:w-auto">
            <div className="flex shrink-0 items-center justify-center w-11 h-11 rounded-xl bg-semantic-actionPrimary/10 text-semantic-actionPrimary border border-semantic-actionPrimary/20">
              <Link2 className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-semantic-textPrimary leading-snug m-0">
                {t('parents.tab_link', 'ربط الأبناء')}
              </h1>
              <p className="text-xs text-semantic-textSecondary m-0">
                {t('parents.link_subtitle', 'تحديد الطلاب التابعين لكل ولي أمر وصلة القرابة')}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setViewMode('list')}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2 bg-semantic-actionPrimary text-semantic-textPrimary font-semibold rounded-xl text-xs sm:text-sm transition-all shadow-md active:scale-95 shrink-0 cursor-pointer"
          >
            <span>{t('parents.back_to_list', 'العودة لقائمة الأولياء')}</span>
          </button>
        </div>

        <ParentStudentLink
          academyId={effectiveAcademyId}
          students={students}
          isRtl={isRtl}
          onLinksSaved={handleRefresh}
        />
      </div>
    );
  }

  return (
    <div dir={dir} className="font-cairo space-y-4">
      <PageLayout
        title={t('parents.title', 'شؤون أولياء الأمور')}
        subtitle={t('parents.subtitle', 'إدارة بيانات الأولياء وربطهم بالطلاب المحفظين')}
        icon={Users}
        actionButtonText={t('parents.add_new', 'إضافة ولي أمر')}
        onActionButtonClick={handleOpenAdd}
        statsGrid={
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-3">
            <div
              onClick={() => setStatusFilter('all')}
              className={`bg-semantic-surfaceCard border rounded-xl p-2.5 sm:p-3 text-center relative overflow-hidden shadow-sm cursor-pointer transition-all ${
                statusFilter === 'all'
                  ? 'border-semantic-actionPrimary ring-1 ring-semantic-actionPrimary'
                  : 'border-semantic-borderCard hover:border-semantic-borderHover'
              }`}
            >
              <div className="absolute top-0 start-0 end-0 h-1 bg-semantic-actionPrimary" />
              <p className="text-[10px] sm:text-xs text-semantic-textSecondary whitespace-nowrap font-medium">
                {t('parents.total', 'إجمالي الأولياء')}
              </p>
              <p className="text-base sm:text-xl font-bold text-semantic-textPrimary mt-1">
                {stats.total}
              </p>
            </div>

            <div
              onClick={() => setStatusFilter('active')}
              className={`bg-semantic-surfaceCard border rounded-xl p-2.5 sm:p-3 text-center relative overflow-hidden shadow-sm cursor-pointer transition-all ${
                statusFilter === 'active'
                  ? 'border-semantic-success ring-1 ring-semantic-success'
                  : 'border-semantic-borderCard hover:border-semantic-borderHover'
              }`}
            >
              <div className="absolute top-0 start-0 end-0 h-1 bg-semantic-success" />
              <p className="text-[10px] sm:text-xs text-semantic-textSecondary whitespace-nowrap font-medium">
                {t('status_active', 'نشط')}
              </p>
              <p className="text-base sm:text-xl font-bold text-semantic-success mt-1">
                {stats.active}
              </p>
            </div>

            <div
              onClick={() => setStatusFilter('inactive')}
              className={`bg-semantic-surfaceCard border rounded-xl p-2.5 sm:p-3 text-center relative overflow-hidden shadow-sm cursor-pointer transition-all ${
                statusFilter === 'inactive'
                  ? 'border-semantic-danger ring-1 ring-semantic-danger'
                  : 'border-semantic-borderCard hover:border-semantic-borderHover'
              }`}
            >
              <div className="absolute top-0 start-0 end-0 h-1 bg-semantic-danger" />
              <p className="text-[10px] sm:text-xs text-semantic-textSecondary whitespace-nowrap font-medium">
                {t('status_inactive', 'غير نشط')}
              </p>
              <p className="text-base sm:text-xl font-bold text-semantic-danger mt-1">
                {stats.inactive}
              </p>
            </div>

            <div
              onClick={() => setStatusFilter('with_email')}
              className={`bg-semantic-surfaceCard border rounded-xl p-2.5 sm:p-3 text-center relative overflow-hidden shadow-sm cursor-pointer transition-all ${
                statusFilter === 'with_email'
                  ? 'border-semantic-actionPrimary ring-1 ring-semantic-actionPrimary'
                  : 'border-semantic-borderCard hover:border-semantic-borderHover'
              }`}
            >
              <div className="absolute top-0 start-0 end-0 h-1 bg-semantic-actionPrimary" />
              <p className="text-[10px] sm:text-xs text-semantic-textSecondary whitespace-nowrap font-medium">
                {t('parents.with_email_short', 'بريد إلكتروني')}
              </p>
              <p className="text-base sm:text-xl font-bold text-semantic-actionPrimary mt-1">
                {stats.withEmail}
              </p>
            </div>
          </div>
        }
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        searchPlaceholder={t('parents.search_placeholder', 'ابحث بالاسم، الهاتف، أو البريد...')}
        filtersChildren={
          <>
            <div className="relative z-30 col-span-1">
              <Select
                title={t('parents.filter_status_title', 'حالة ولي الأمر')}
                dir={dir}
                value={statusFilter}
                onChange={setStatusFilter}
                options={statusOptions}
                placeholder={t('parents.filter_all', 'جميع الأولياء')}
              />
            </div>
            <div className="relative z-20 col-span-1">
              <Select
                title={t('students.sort_by', 'ترتيب حسب')}
                dir={dir}
                value={sortBy}
                onChange={setSortBy}
                options={sortOptions}
                placeholder={t('students.sort_by', 'ترتيب حسب')}
              />
            </div>
          </>
        }
        totalCount={stats.total}
        filteredCount={filteredParents.length}
        hasActiveFilters={hasActiveFilters}
        onResetFilters={resetFilters}
        onRefresh={handleRefresh}
        countUnitText={t('parents.unit', 'ولي أمر')}
        isLoading={loading}
        isRtl={isRtl}
        t={t}
      >
        <div className="flex items-center justify-between gap-2 mb-3">
          <span className="text-xs font-bold text-semantic-textSecondary">
            {t('parents.tab_list', 'قائمة الأولياء')}
          </span>
          <button
            type="button"
            onClick={() => setViewMode('link')}
            className={`${UI.btnSecondary} w-auto px-3.5 py-2 text-xs font-bold flex items-center gap-1.5`}
          >
            <Link2 size={15} />
            <span>{t('parents.tab_link', 'ربط الأبناء')}</span>
          </button>
        </div>

        {filteredParents.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {filteredParents.map((p) => (
              <ParentCardItem
                key={p.id}
                parent={p}
                childrenCount={childrenCountByParentId.get(p.id) ?? 0}
                onEdit={handleOpenEdit}
                onToggleActive={handleToggleActive}
                isRtl={isRtl}
              />
            ))}
          </div>
        ) : (
          <div className="text-center py-12 bg-semantic-surfaceCard rounded-2xl border border-semantic-borderCard space-y-2">
            <Users className="w-10 h-10 text-semantic-textMuted mx-auto" />
            <p className="text-semantic-textPrimary font-medium text-sm">
              {hasActiveFilters
                ? t('no_search_results', 'لم يتم العثور على نتائج تطابق بحثك.')
                : t('parents.empty_list', 'لا يوجد أولياء أمور مسجلين')}
            </p>
          </div>
        )}
      </PageLayout>

      <ParentModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        parentToEdit={parentToEdit}
        academyId={effectiveAcademyId}
        onSaved={handleRefresh}
        isRtl={isRtl}
      />
    </div>
  );
}
