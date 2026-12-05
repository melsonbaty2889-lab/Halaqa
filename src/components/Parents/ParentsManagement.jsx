/* src/components/Parents/ParentsManagement.jsx */
import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Users, Link2 } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import PageLayout from '@/components/UI/PageLayout';
import Select from '@/components/UI/Select';
import { UI } from '@/theme/styles';

import ParentCardItem from './ParentCardItem';
import ParentModal from './ParentModal';
import ParentStudentLink from './ParentStudentLink';

export default function ParentsManagement({ academyId, students = [], isRtl: propIsRtl }) {
  const { t, i18n } = useTranslation();
  const currentLang = String(i18n?.language || 'ar').toLowerCase();
  const isRtl =
    typeof propIsRtl === 'boolean'
      ? propIsRtl
      : i18n?.dir
      ? i18n.dir() === 'rtl'
      : ['ar', 'ur'].some((lang) => currentLang.startsWith(lang));

  const [viewMode, setViewMode] = useState('list');
  const [parents, setParents] = useState([]);
  const [guardianLinks, setGuardianLinks] = useState([]);
  const [loading, setLoading] = useState(true);

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [sortBy, setSortBy] = useState('newest');

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [parentToEdit, setParentToEdit] = useState(null);

  const fetchParents = useCallback(async () => {
    try {
      setLoading(true);
      let query = supabase.from('parents').select('*').order('created_at', { ascending: false });
      if (academyId) query = query.eq('academy_id', academyId);

      const { data, error } = await query;
      if (error) throw error;
      const list = Array.isArray(data) ? data : [];
      setParents(list);

      const parentIds = list.map((item) => item?.id).filter(Boolean);
      if (parentIds.length > 0) {
        const { data: linksData, error: linksError } = await supabase
          .from('student_guardians')
          .select('parent_id, student_id')
          .in('parent_id', parentIds);

        if (!linksError && Array.isArray(linksData)) {
          setGuardianLinks(linksData);
        } else {
          setGuardianLinks([]);
        }
      } else {
        setGuardianLinks([]);
      }
    } catch (err) {
      console.error('خطأ في جلب الأولياء:', err.message);
    } finally {
      setLoading(false);
    }
  }, [academyId]);

  useEffect(() => {
    fetchParents();
  }, [fetchParents]);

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
    try {
      const { error } = await supabase
        .from('parents')
        .update({ is_active: nextActive })
        .eq('id', parent.id);
      if (error) throw error;
      setParents((prev) =>
        prev.map((item) => (item.id === parent.id ? { ...item, is_active: nextActive } : item))
      );
    } catch (err) {
      console.error('خطأ في تحديث حالة ولي الأمر:', err.message);
    }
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

    (Array.isArray(guardianLinks) ? guardianLinks : []).forEach((link) => {
      addLink(link?.parent_id, link?.student_id);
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
  }, [guardianLinks, students]);

  const stats = useMemo(() => {
    const list = Array.isArray(parents) ? parents : [];
    const activeCount = list.filter((p) => p && p.is_active !== false).length;
    const inactiveCount = list.filter((p) => p && p.is_active === false).length;
    const withEmailCount = list.filter((p) => p && Boolean((p.email || '').trim())).length;

    return {
      total: list.length,
      active: activeCount,
      inactive: inactiveCount,
      withEmail: withEmailCount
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
    { label: t('parents.with_email', 'لديهم بريد إلكتروني'), value: 'with_email' }
  ];

  const sortOptions = [
    { label: t('students.sort_newest', 'الأحدث إضافةً'), value: 'newest' },
    { label: t('students.sort_name', 'ترتيب أبجدي'), value: 'name' }
  ];

  const dir = isRtl ? 'rtl' : 'ltr';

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
          academyId={academyId}
          students={students}
          isRtl={isRtl}
          onLinksSaved={fetchParents}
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
        onRefresh={fetchParents}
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
        academyId={academyId}
        onSaved={fetchParents}
        isRtl={isRtl}
      />
    </div>
  );
}
