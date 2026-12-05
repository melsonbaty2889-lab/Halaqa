/* src/components/Parents/ParentsManagement.jsx */
import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Users, Link2, Edit3, Phone, Mail, CheckCircle2, XCircle } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import PageLayout from '@/components/UI/PageLayout';
import Select from '@/components/UI/Select';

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

  const [activeTab, setActiveTab] = useState('list');
  const [parents, setParents] = useState([]);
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
      setParents(Array.isArray(data) ? data : []);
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
        searchQuery={activeTab === 'list' ? searchQuery : ''}
        onSearchChange={setSearchQuery}
        searchPlaceholder={t('parents.search_placeholder', 'ابحث بالاسم، الهاتف، أو البريد...')}
        filtersChildren={
          activeTab === 'list' ? (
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
          ) : null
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
        <div className="flex gap-2 p-1 rounded-xl bg-semantic-surfaceInput border border-semantic-borderCard mb-4">
          <button
            type="button"
            onClick={() => setActiveTab('list')}
            className={`flex-1 py-2 px-3 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${
              activeTab === 'list'
                ? 'bg-semantic-surfaceCard text-semantic-actionPrimary shadow-sm'
                : 'text-semantic-textSecondary hover:text-semantic-textPrimary'
            }`}
          >
            <Users size={15} />
            <span>{t('parents.tab_list', 'قائمة الأولياء')}</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('link')}
            className={`flex-1 py-2 px-3 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${
              activeTab === 'link'
                ? 'bg-semantic-surfaceCard text-semantic-actionPrimary shadow-sm'
                : 'text-semantic-textSecondary hover:text-semantic-textPrimary'
            }`}
          >
            <Link2 size={15} />
            <span>{t('parents.tab_link', 'ربط الأبناء')}</span>
          </button>
        </div>

        {activeTab === 'list' ? (
          filteredParents.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {filteredParents.map((p) => {
                const isActive = p.is_active !== false;
                return (
                  <div
                    key={p.id}
                    className="bg-semantic-surfaceCard border border-semantic-borderCard rounded-2xl p-4 flex flex-col justify-between gap-3 hover:border-semantic-borderHover transition"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="text-sm font-bold text-semantic-textPrimary m-0 truncate">
                            {p.name}
                          </h3>
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                              isActive
                                ? 'bg-semantic-successBg text-semantic-success border-semantic-successBorder'
                                : 'bg-semantic-dangerBg text-semantic-danger border-semantic-danger/40'
                            }`}
                          >
                            {isActive
                              ? t('status_active', 'نشط')
                              : t('status_inactive', 'غير نشط')}
                          </span>
                        </div>

                        <div className="flex items-center gap-1.5 text-xs text-semantic-textSecondary">
                          <Phone size={13} className="shrink-0 text-semantic-actionPrimary" />
                          <span dir="ltr">{p.phone}</span>
                        </div>

                        <div className="flex items-center gap-1.5 text-xs text-semantic-textSecondary truncate">
                          <Mail size={13} className="shrink-0 text-semantic-textMuted" />
                          <span className="truncate">
                            {p.email || t('parents.no_email', 'غير مدخل')}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleToggleActive(p)}
                          className="bg-semantic-surfaceInput border border-semantic-borderInput text-semantic-textSecondary hover:text-semantic-textPrimary hover:border-semantic-borderHover p-2 rounded-xl cursor-pointer transition"
                          title={
                            isActive
                              ? t('common.disable', 'تعطيل')
                              : t('common.enable', 'تفعيل')
                          }
                        >
                          {isActive ? <XCircle size={15} /> : <CheckCircle2 size={15} />}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleOpenEdit(p)}
                          className="bg-semantic-surfaceInput border border-semantic-borderInput text-semantic-actionPrimary hover:border-semantic-borderHover p-2 rounded-xl cursor-pointer transition"
                          title={t('common.edit', 'تعديل')}
                        >
                          <Edit3 size={15} />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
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
          )
        ) : (
          <ParentStudentLink
            academyId={academyId}
            students={students}
            isRtl={isRtl}
            onLinksSaved={fetchParents}
          />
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
