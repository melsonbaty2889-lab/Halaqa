// src/components/Teachers/Teachers.jsx
import React, { useState, useEffect, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { Users } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import PageLayout from '@/components/UI/PageLayout';
import Select from '@/components/UI/Select';
import ConfirmModal from '@/components/UI/ConfirmModal';

import TeacherStats from './TeacherStats';
import TeacherFilter from './TeacherFilter';
import TeacherGrid from './TeacherGrid';
import AddStaffModal from './AddStaffModal';
import TeacherProfile from './TeacherProfile';
import { getStaffTitles } from '@/constants/staffTitles';
import { getIjazatOptions } from '@/constants/ijazat';

export default function Teachers({ academyId, teachers = [], setTeachers, onRefresh }) {
  const { t, i18n } = useTranslation();
  const currentLang = String(i18n?.language || 'ar').toLowerCase();
  const isRtl = i18n?.dir ? i18n.dir() === 'rtl' : ['ar', 'ur'].some((lang) => currentLang.startsWith(lang));

  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [titleFilter, setTitleFilter] = useState('all');
  const [ijazaFilter, setIjazaFilter] = useState('all');

  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingTeacher, setEditingTeacher] = useState(null);
  const [selectedTeacherId, setSelectedTeacherId] = useState(null);
  const [teacherToDelete, setTeacherToDelete] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const fetchStaff = useCallback(async () => {
    if (onRefresh) return onRefresh();
    if (!academyId) return;

    setLoading(true);
    try {
      const { data: relations, error: relError } = await supabase
        .from('academy_teachers')
        .select('teacher_id, is_active')
        .eq('academy_id', academyId);

      if (relError) throw relError;

      const teacherIds = Array.from(
        new Set((relations || []).map((r) => r.teacher_id).filter(Boolean))
      );

      if (teacherIds.length === 0) {
        if (setTeachers) setTeachers([]);
        return;
      }

      const { data, error } = await supabase
        .from('teachers')
        .select('*')
        .in('id', teacherIds);

      if (error) throw error;
      if (setTeachers) setTeachers(data || []);
    } catch (err) {
      console.error('🚨 Error fetching teachers:', err);
    } finally {
      setLoading(false);
    }
  }, [academyId, onRefresh, setTeachers]);

  useEffect(() => {
    if (academyId && teachers.length === 0 && !setTeachers) fetchStaff();
  }, [academyId, teachers.length, setTeachers, fetchStaff]);

  const toggleStatus = async (teacherId, currentStatus) => {
    const nextStatus = !currentStatus;
    try {
      const { error } = await supabase
        .from('teachers')
        .update({ is_active: nextStatus })
        .eq('id', teacherId);
      if (error) throw error;

      if (academyId) {
        const { error: relError } = await supabase
          .from('academy_teachers')
          .update({ is_active: nextStatus })
          .eq('academy_id', academyId)
          .eq('teacher_id', teacherId);
        if (relError) throw relError;
      }

      if (setTeachers) {
        setTeachers((prev) =>
          prev.map((item) => (item.id === teacherId ? { ...item, is_active: nextStatus } : item))
        );
      }
    } catch (err) {
      console.error('🚨 Error updating status:', err);
    }
  };

  const handleArchiveTeacher = async (teacher) => {
    if (!teacher?.id) return;
    const nextArchivedState = !Boolean(teacher.is_archived);
    const nextActiveState = !nextArchivedState;

    try {
      const { error } = await supabase
        .from('teachers')
        .update({ 
          is_archived: nextArchivedState,
          is_active: nextActiveState
        })
        .eq('id', teacher.id);

      if (error) throw error;

      if (academyId) {
        const { error: relError } = await supabase
          .from('academy_teachers')
          .update({ is_active: nextActiveState })
          .eq('academy_id', academyId)
          .eq('teacher_id', teacher.id);
        if (relError) throw relError;
      }

      if (setTeachers) {
        setTeachers((prev) =>
          prev.map((item) =>
            item.id === teacher.id
              ? { ...item, is_archived: nextArchivedState, is_active: nextActiveState }
              : item
          )
        );
      }
    } catch (err) {
      console.error('🚨 Error archiving teacher:', err);
    }
  };

  const requestDeleteTeacher = (teacherId) => {
    if (!teacherId) return;
    const targetTeacher = (teachers || []).find((item) => item.id === teacherId) || { id: teacherId };
    setTeacherToDelete(targetTeacher);
  };

  const handleConfirmDeleteTeacher = async () => {
    const teacherId = teacherToDelete?.id;
    if (!teacherId) return;

    setIsDeleting(true);
    try {
      if (academyId) {
        const { error: relError } = await supabase
          .from('academy_teachers')
          .delete()
          .eq('academy_id', academyId)
          .eq('teacher_id', teacherId);
        if (relError) throw relError;
      }

      const { error: teacherError } = await supabase
        .from('teachers')
        .delete()
        .eq('id', teacherId);
      if (teacherError) throw teacherError;

      if (setTeachers) {
        setTeachers((prev) => prev.filter((item) => item.id !== teacherId));
      }

      if (selectedTeacherId === teacherId) {
        setSelectedTeacherId(null);
      }
      setTeacherToDelete(null);
    } catch (err) {
      console.error('🚨 Error deleting teacher:', err);
    } finally {
      setIsDeleting(false);
    }
  };

  const filteredTeachers = (teachers || []).filter((person) => {
    const matchesSearch =
      (person.name || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      (person.phone || '').includes(searchQuery);
    
    let matchesStatus = true;
    const isArchived = Boolean(person.is_archived);
    if (statusFilter === 'all') matchesStatus = !isArchived;
    if (statusFilter === 'active') matchesStatus = !isArchived && person.is_active === true;
    if (statusFilter === 'teaching') matchesStatus = !isArchived && person.is_teaching === true;
    if (statusFilter === 'inactive') matchesStatus = !isArchived && person.is_active === false;
    if (statusFilter === 'archived') matchesStatus = isArchived;

    const matchesTitle = titleFilter === 'all' || person.specialization === titleFilter || person.title === titleFilter;
    const matchesIjaza =
      ijazaFilter === 'all' || (person.ijazas && person.ijazas.includes(ijazaFilter));

    return matchesSearch && matchesStatus && matchesTitle && matchesIjaza;
  });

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

  const titlesList = getStaffTitles(t);
  const titleOptions = [
    { label: t('teachers.allTitles', 'جميع المسميات'), value: 'all' },
    ...titlesList.map((item) => ({ value: item.value, label: item.label })),
  ];

  const ijazatOptions = getIjazatOptions(t);
  const ijazaOptions = [
    { label: t('teachers.allIjazat', 'جميع الإجازات'), value: 'all' },
    ...ijazatOptions.map((item) => ({ value: item.id, label: item.label })),
  ];

  const statusOptions = [
    { label: t('teachers.filter_status_all', 'جميع الحالات (عدا المؤرشف)'), value: 'all' },
    { label: t('teachers.active_accounts', 'حسابات نشطة'), value: 'active' },
    { label: t('teachers.activeTeaching', 'معلمون مباشرون'), value: 'teaching' },
    { label: t('teachers.inactive_accounts', 'غير النشطين'), value: 'inactive' },
    { label: t('common.archived', 'المؤرشفون'), value: 'archived' },
  ];

  const selectedTeacher = (teachers || []).find((person) => person.id === selectedTeacherId) || null;
  const isModalVisible = isAddModalOpen || Boolean(editingTeacher);

  const handleCloseStaffModal = () => {
    setIsAddModalOpen(false);
    setEditingTeacher(null);
  };

  const deleteConfirmMessage = teacherToDelete?.name
    ? `هل أنت متأكد من حذف المعلم "${teacherToDelete.name}"؟ لا يمكن التراجع عن هذا الإجراء.`
    : 'هل أنت متأكد من حذف هذا المعلم؟ لا يمكن التراجع عن هذا الإجراء.';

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
          academyId={academyId}
          onBack={() => setSelectedTeacherId(null)}
          onEdit={(person) => setEditingTeacher(person)}
          onDelete={requestDeleteTeacher}
          onArchive={handleArchiveTeacher}
        />

        {isModalVisible && (
          <AddStaffModal
            isOpen={isModalVisible}
            onClose={handleCloseStaffModal}
            academyId={academyId}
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
            teachers={teachers.filter(p => !p.is_archived)}
            statusFilter={statusFilter}
            setStatusFilter={setStatusFilter}
            t={t}
          />
        }
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        searchPlaceholder={t('teachers.searchPlaceholder', 'البحث بالاسم، الهاتف...')}
        filtersChildren={
          <>
            <Select
              title={t('teachers.status_title', 'حالة الحساب')}
              value={statusFilter}
              onChange={setStatusFilter}
              options={statusOptions}
              placeholder={t('teachers.filter_status_all', 'جميع الحالات')}
            />
            <Select
              title={t('teachers.title_filter_title', 'المسمى الوظيفي')}
              value={titleFilter}
              onChange={setTitleFilter}
              options={titleOptions}
              placeholder={t('teachers.allTitles', 'جميع المسميات')}
            />
            <Select
              title={t('teachers.ijaza_filter_title', 'الإجازات')}
              value={ijazaFilter}
              onChange={setIjazaFilter}
              options={ijazaOptions}
              placeholder={t('teachers.allIjazat', 'جميع الإجازات')}
            />
          </>
        }
        totalCount={teachers.filter(p => !p.is_archived).length}
        filteredCount={filteredTeachers.length}
        hasActiveFilters={hasActiveFilters}
        onResetFilters={resetFilters}
        onRefresh={fetchStaff}
        countUnitText="فرد"
        isLoading={loading}
        isRtl={isRtl}
        t={t}
      >
        {/* شبكة عرض البطاقات */}
        <TeacherGrid
          teachers={filteredTeachers}
          loading={loading}
          onToggleStatus={toggleStatus}
          onManageAvailability={(id) => setSelectedTeacherId(id)}
          onResetFilters={resetFilters}
          t={t}
        />
      </PageLayout>

      {/* نافذة إضافة / تعديل كادر */}
      {isModalVisible && (
        <AddStaffModal
          isOpen={isModalVisible}
          onClose={handleCloseStaffModal}
          academyId={academyId}
          initialTeacher={editingTeacher}
          onSuccess={fetchStaff}
        />
      )}

      {confirmModalElement}
    </>
  );
}
