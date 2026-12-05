/* src/components/Teachers/Teachers.jsx */
import React, { useState, useCallback, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { useQueryClient } from '@tanstack/react-query';
import { Users } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useTeachers } from '@/hooks/useTeachers';
import PageLayout from '@/components/UI/PageLayout';
import Select from '@/components/UI/Select';
import ConfirmModal from '@/components/UI/ConfirmModal';
import { getStaffTitles } from '@/constants/staffTitles';
import { getIjazatOptions } from '@/constants/ijazat';

import TeacherStats from './TeacherStats';
import TeacherGrid from './TeacherGrid';
import AddStaffModal from './AddStaffModal';
import TeacherProfile from './TeacherProfile';

export default function Teachers({
  academyId,
  teachers: propTeachers,
  setTeachers: propSetTeachers,
  onRefresh,
  isRtl: propIsRtl,
}) {
  const { t, i18n } = useTranslation();
  const queryClient = useQueryClient();

  const currentLang = String(i18n?.language || 'ar').toLowerCase();
  const isRtl =
    typeof propIsRtl === 'boolean'
      ? propIsRtl
      : i18n?.dir
      ? i18n.dir() === 'rtl'
      : ['ar', 'ur'].some((lang) => currentLang.startsWith(lang));

  const hasExternalList = Array.isArray(propTeachers);

  const {
    teachers: hookTeachers,
    loading: hookLoading,
    refetch: hookRefetch,
    updateTeacher,
    academyId: resolvedAcademyId,
  } = useTeachers({
    academyId,
    enabled: !hasExternalList,
  });

  const activeAcademyId = resolvedAcademyId || academyId || null;
  const teachers = useMemo(
    () => (hasExternalList ? propTeachers : Array.isArray(hookTeachers) ? hookTeachers : []),
    [hasExternalList, propTeachers, hookTeachers]
  );

  const [localLoading, setLocalLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [titleFilter, setTitleFilter] = useState('all');
  const [ijazaFilter, setIjazaFilter] = useState('all');

  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingTeacher, setEditingTeacher] = useState(null);
  const [selectedTeacherId, setSelectedTeacherId] = useState(null);
  const [teacherToDelete, setTeacherToDelete] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const invalidateTeacherQueries = useCallback(async () => {
    await queryClient.invalidateQueries({ queryKey: ['teachers'] });
    if (activeAcademyId) {
      await queryClient.invalidateQueries({ queryKey: ['halaqas', activeAcademyId] });
    }
  }, [queryClient, activeAcademyId]);

  const fetchStaff = useCallback(async () => {
    if (onRefresh) return onRefresh();
    if (!hasExternalList) {
      setLocalLoading(true);
      try {
        await hookRefetch();
      } finally {
        setLocalLoading(false);
      }
      return;
    }

    if (!activeAcademyId) return;
    setLocalLoading(true);
    try {
      const { data: relations, error: relError } = await supabase
        .from('academy_teachers')
        .select('teacher_id, is_active')
        .eq('academy_id', activeAcademyId);

      if (relError) throw relError;

      const teacherIds = Array.from(
        new Set((relations || []).map((r) => r.teacher_id).filter(Boolean))
      );

      if (teacherIds.length === 0) {
        if (propSetTeachers) propSetTeachers([]);
        return;
      }

      const { data, error } = await supabase
        .from('teachers')
        .select('*')
        .in('id', teacherIds);

      if (error) throw error;
      if (propSetTeachers) propSetTeachers(data || []);
    } catch (err) {
      console.error('🚨 Error fetching teachers:', err);
    } finally {
      setLocalLoading(false);
    }
  }, [onRefresh, hasExternalList, hookRefetch, activeAcademyId, propSetTeachers]);

  const toggleStatus = async (teacherId, currentStatus) => {
    const nextStatus = !currentStatus;
    try {
      if (!hasExternalList) {
        const res = await updateTeacher(teacherId, { is_active: nextStatus });
        if (!res.success) throw new Error(res.error);
      } else {
        const { error } = await supabase
          .from('teachers')
          .update({ is_active: nextStatus, updated_at: new Date().toISOString() })
          .eq('id', teacherId);
        if (error) throw error;
      }

      if (activeAcademyId) {
        const { error: relError } = await supabase
          .from('academy_teachers')
          .update({ is_active: nextStatus })
          .eq('academy_id', activeAcademyId)
          .eq('teacher_id', teacherId);
        if (relError) throw relError;
      }

      if (propSetTeachers) {
        propSetTeachers((prev) =>
          prev.map((item) =>
            item.id === teacherId ? { ...item, is_active: nextStatus } : item
          )
        );
      }
      await invalidateTeacherQueries();
    } catch (err) {
      console.error('🚨 Error updating status:', err);
    }
  };

  const handleArchiveTeacher = async (teacher) => {
    if (!teacher?.id) return;
    const nextArchivedState = !Boolean(teacher.is_archived);
    const nextActiveState = !nextArchivedState;

    try {
      if (!hasExternalList) {
        const res = await updateTeacher(teacher.id, {
          is_archived: nextArchivedState,
          is_active: nextActiveState,
        });
        if (!res.success) throw new Error(res.error);
      } else {
        const { error } = await supabase
          .from('teachers')
          .update({
            is_archived: nextArchivedState,
            is_active: nextActiveState,
            updated_at: new Date().toISOString(),
          })
          .eq('id', teacher.id);

        if (error) throw error;
      }

      if (activeAcademyId) {
        const { error: relError } = await supabase
          .from('academy_teachers')
          .update({ is_active: nextActiveState })
          .eq('academy_id', activeAcademyId)
          .eq('teacher_id', teacher.id);
        if (relError) throw relError;
      }

      if (propSetTeachers) {
        propSetTeachers((prev) =>
          prev.map((item) =>
            item.id === teacher.id
              ? { ...item, is_archived: nextArchivedState, is_active: nextActiveState }
              : item
          )
        );
      }
      await invalidateTeacherQueries();
    } catch (err) {
      console.error('🚨 Error archiving teacher:', err);
    }
  };

  const requestDeleteTeacher = (teacherId) => {
    if (!teacherId) return;
    const targetTeacher =
      (teachers || []).find((item) => item.id === teacherId) || { id: teacherId };
    setTeacherToDelete(targetTeacher);
  };

  const handleConfirmDeleteTeacher = async () => {
    const teacherId = teacherToDelete?.id;
    if (!teacherId) return;

    setIsDeleting(true);
    try {
      if (activeAcademyId) {
        const { error: relError } = await supabase
          .from('academy_teachers')
          .delete()
          .eq('academy_id', activeAcademyId)
          .eq('teacher_id', teacherId);
        if (relError) throw relError;
      }

      const { error: teacherError } = await supabase
        .from('teachers')
        .delete()
        .eq('id', teacherId);
      if (teacherError) throw teacherError;

      if (propSetTeachers) {
        propSetTeachers((prev) => prev.filter((item) => item.id !== teacherId));
      }

      if (selectedTeacherId === teacherId) {
        setSelectedTeacherId(null);
      }
      setTeacherToDelete(null);
      await invalidateTeacherQueries();
    } catch (err) {
      console.error('🚨 Error deleting teacher:', err);
    } finally {
      setIsDeleting(false);
    }
  };

  const loading = localLoading || (!hasExternalList && hookLoading);

  const filteredTeachers = useMemo(
    () =>
      (teachers || []).filter((person) => {
        const q = searchQuery.toLowerCase().trim();
        const matchesSearch =
          !q ||
          (person.name || '').toLowerCase().includes(q) ||
          (person.phone || '').includes(searchQuery);

        let matchesStatus = true;
        const isArchived = Boolean(person.is_archived);
        if (statusFilter === 'all') matchesStatus = !isArchived;
        if (statusFilter === 'active') matchesStatus = !isArchived && person.is_active === true;
        if (statusFilter === 'teaching') matchesStatus = !isArchived && person.is_teaching === true;
        if (statusFilter === 'inactive') matchesStatus = !isArchived && person.is_active === false;
        if (statusFilter === 'archived') matchesStatus = isArchived;

        const matchesTitle =
          titleFilter === 'all' ||
          person.specialization === titleFilter ||
          person.title === titleFilter;
        const matchesIjaza =
          ijazaFilter === 'all' ||
          (Array.isArray(person.ijazas) && person.ijazas.includes(ijazaFilter));

        return matchesSearch && matchesStatus && matchesTitle && matchesIjaza;
      }),
    [teachers, searchQuery, statusFilter, titleFilter, ijazaFilter]
  );

  const resetFilters = () => {
    setSearchQuery('');
    setStatusFilter('all');
    setTitleFilter('all');
    setIjazaFilter('all');
  };

  const hasActiveFilters =
    searchQuery.trim() !== '' ||
    statusFilter !== 'all' ||
    titleFilter !== 'all' ||
    ijazaFilter !== 'all';

  const statusOptions = useMemo(
    () => [
      { label: t('teachers.filter_all', 'جميع الحالات'), value: 'all' },
      { label: t('status_active', 'نشط'), value: 'active' },
      { label: t('status_inactive', 'غير نشط'), value: 'inactive' },
      { label: t('common.archived', 'مؤرشف'), value: 'archived' },
      ...(statusFilter === 'teaching'
        ? [
            {
              label: t('teachers.activeTeaching', 'المعلمون المباشرون'),
              value: 'teaching',
            },
          ]
        : []),
    ],
    [t, statusFilter]
  );

  const titleOptions = useMemo(() => {
    const titlesList = getStaffTitles(t);
    return [
      { label: t('teachers.allTitles', 'جميع المسميات'), value: 'all' },
      ...titlesList.map((item) => ({ label: item.label, value: item.value })),
    ];
  }, [t]);

  const ijazaOptions = useMemo(() => {
    const ijazatList = getIjazatOptions(t);
    return [
      { label: t('teachers.allIjazat', 'جميع الإجازات'), value: 'all' },
      ...ijazatList.map((item) => ({ label: item.label, value: item.id })),
    ];
  }, [t]);

  const selectedTeacher =
    (teachers || []).find((person) => person.id === selectedTeacherId) || null;
  const isModalVisible = isAddModalOpen || Boolean(editingTeacher);

  const handleCloseStaffModal = () => {
    setIsAddModalOpen(false);
    setEditingTeacher(null);
  };

  const deleteConfirmMessage = teacherToDelete?.name
    ? t('teachers.confirm_delete_named', {
        name: teacherToDelete.name,
        defaultValue: `هل أنت متأكد من حذف المعلم "${teacherToDelete.name}"؟ لا يمكن التراجع عن هذا الإجراء.`,
      })
    : t(
        'teachers.confirm_delete',
        'هل أنت متأكد من حذف هذا المعلم؟ لا يمكن التراجع عن هذا الإجراء.'
      );

  const confirmModalElement = (
    <ConfirmModal
      isOpen={Boolean(teacherToDelete)}
      onClose={() => !isDeleting && setTeacherToDelete(null)}
      onConfirm={handleConfirmDeleteTeacher}
      variant="danger"
      title={t('confirmModal.dangerTitle', 'تأكيد الحذف')}
      message={deleteConfirmMessage}
      isLoading={isDeleting}
      t={t}
      lang={currentLang}
      isArabic={isRtl}
    />
  );

  if (selectedTeacher) {
    return (
      <>
        <TeacherProfile
          teacher={selectedTeacher}
          academyId={activeAcademyId}
          onBack={() => setSelectedTeacherId(null)}
          onEdit={(person) => setEditingTeacher(person)}
          onToggleStatus={toggleStatus}
          onDelete={requestDeleteTeacher}
          onArchive={handleArchiveTeacher}
        />

        {isModalVisible && (
          <AddStaffModal
            isOpen={isModalVisible}
            onClose={handleCloseStaffModal}
            academyId={activeAcademyId}
            initialTeacher={editingTeacher}
            onSuccess={fetchStaff}
          />
        )}

        {confirmModalElement}
      </>
    );
  }

  return (
    <>
      <PageLayout
        title={t('teachers.title', 'الكادر التعليمي والإداري')}
        subtitle={t('teachers.subtitle', 'إدارة وتنظيم بيانات المعلمين والمشرفين')}
        icon={Users}
        actionButtonText={t('teachers.addStaff', 'إضافة كادر جديد')}
        onActionButtonClick={() => {
          setEditingTeacher(null);
          setIsAddModalOpen(true);
        }}
        statsGrid={
          <TeacherStats
            teachers={teachers.filter((p) => !p.is_archived)}
            statusFilter={statusFilter}
            setStatusFilter={setStatusFilter}
            t={t}
          />
        }
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        searchPlaceholder={t('teachers.searchPlaceholder', 'ابحث عن معلم بالاسم، الهاتف...')}
        filtersChildren={
          <>
            <div className="relative z-40 col-span-1">
              <Select
                value={statusFilter}
                onChange={(val) => setStatusFilter(val)}
                options={statusOptions}
                placeholder={t('teachers.filter_all', 'جميع الحالات')}
              />
            </div>

            <div className="relative z-30 col-span-1">
              <Select
                value={titleFilter}
                onChange={(val) => setTitleFilter(val)}
                options={titleOptions}
                placeholder={t('teachers.allTitles', 'جميع المسميات')}
              />
            </div>

            <div className="relative z-20 col-span-2 md:col-span-1">
              <Select
                value={ijazaFilter}
                onChange={(val) => setIjazaFilter(val)}
                options={ijazaOptions}
                placeholder={t('teachers.allIjazat', 'جميع الإجازات')}
              />
            </div>
          </>
        }
        totalCount={
          statusFilter === 'archived'
            ? teachers.filter((p) => Boolean(p.is_archived)).length
            : teachers.filter((p) => !p.is_archived).length
        }
        filteredCount={filteredTeachers.length}
        hasActiveFilters={hasActiveFilters}
        onResetFilters={resetFilters}
        onRefresh={fetchStaff}
        countUnitText={t('teachers.unit', 'فرد')}
        isLoading={loading}
        isRtl={isRtl}
        t={t}
      >
        <TeacherGrid
          teachers={filteredTeachers}
          loading={loading}
          onToggleStatus={toggleStatus}
          onManageAvailability={(id) => setSelectedTeacherId(id)}
          onResetFilters={resetFilters}
          t={t}
        />
      </PageLayout>

      {isModalVisible && (
        <AddStaffModal
          isOpen={isModalVisible}
          onClose={handleCloseStaffModal}
          academyId={activeAcademyId}
          initialTeacher={editingTeacher}
          onSuccess={fetchStaff}
        />
      )}

      {confirmModalElement}
    </>
  );
}
