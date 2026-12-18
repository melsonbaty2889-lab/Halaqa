/* src/components/Halaqat/HalaqasManager.jsx */
import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { useQueryClient } from '@tanstack/react-query';
import { BookOpen } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useHalaqas } from '@/hooks/useHalaqas';
import PageLayout from '@/components/UI/PageLayout';
import Select from '@/components/UI/Select';
import { normalizeDayValue } from '@/constants/days';
import {
  DEFAULT_TIMEZONE,
  getBrowserTimezone,
  normalizeTimeFormat
} from '@/utils/timeUtils';

import HalaqaCardItem from './HalaqaCardItem';
import HalaqaFormModal from './HalaqaFormModal';

const extractLocalizedText = (val, currentLang) => {
  if (!val) return '';
  if (typeof val === 'string') return val;
  if (typeof val === 'object') {
    return (
      val[currentLang] ||
      val.ar ||
      val.en ||
      val.tr ||
      val.fr ||
      val.ur ||
      val.id ||
      Object.values(val).find((v) => typeof v === 'string' && v.trim() !== '') ||
      ''
    );
  }
  return '';
};

export default function HalaqasManager({
  halaqas: propHalaqas,
  teachers = [],
  academyId,
  academyTimezone,
  viewerTimezone,
  timeFormat,
  onRefresh: propOnRefresh,
  isRtl: propIsRtl,
  isMobile,
  onCreateHalaqa: propOnCreateHalaqa,
  onUpdateHalaqa: propOnUpdateHalaqa,
  onToggleArchiveHalaqa: propOnToggleArchiveHalaqa,
  onNavigateToAttendance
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

  const hasExternalList = Array.isArray(propHalaqas);

  const {
    halaqas: hookHalaqas,
    loading: hookLoading,
    refetch: hookRefetch,
    createHalaqa: hookCreateHalaqa,
    updateHalaqa: hookUpdateHalaqa,
    toggleArchiveHalaqa: hookToggleArchiveHalaqa,
    academyId: resolvedAcademyId
  } = useHalaqas({
    academyId,
    enabled: !hasExternalList
  });

  const activeAcademyId = resolvedAcademyId || academyId || null;
  const safeHalaqas = useMemo(
    () => (hasExternalList ? propHalaqas : Array.isArray(hookHalaqas) ? hookHalaqas : []),
    [hasExternalList, propHalaqas, hookHalaqas]
  );

  const invalidateScheduleCache = useCallback(async () => {
    await queryClient.invalidateQueries({ queryKey: ['teacher-availability'] });
    await queryClient.invalidateQueries({ queryKey: ['halaqas'] });
  }, [queryClient]);

  const handleRefresh = useCallback(async () => {
    if (propOnRefresh) {
      await propOnRefresh();
    } else if (!hasExternalList) {
      await hookRefetch();
    }
  }, [propOnRefresh, hasExternalList, hookRefetch]);

  const handleCreateAction = useCallback(
    async (payload) => {
      if (propOnCreateHalaqa) {
        return propOnCreateHalaqa(payload);
      }
      return hookCreateHalaqa(payload);
    },
    [propOnCreateHalaqa, hookCreateHalaqa]
  );

  const handleUpdateAction = useCallback(
    async (payload) => {
      if (propOnUpdateHalaqa) {
        return propOnUpdateHalaqa(payload);
      }
      return hookUpdateHalaqa(payload);
    },
    [propOnUpdateHalaqa, hookUpdateHalaqa]
  );

  const handleToggleArchiveAction = useCallback(
    async (halaqaId, currentArchived) => {
      if (propOnToggleArchiveHalaqa) {
        return propOnToggleArchiveHalaqa(halaqaId, currentArchived);
      }
      return hookToggleArchiveHalaqa(halaqaId, currentArchived);
    },
    [propOnToggleArchiveHalaqa, hookToggleArchiveHalaqa]
  );

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [audienceFilter, setAudienceFilter] = useState('all');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingHalaqa, setEditingHalaqa] = useState(null);
  const [resolvedAcademyTz, setResolvedAcademyTz] = useState(
    academyTimezone || DEFAULT_TIMEZONE
  );
  const [resolvedTimeFormat, setResolvedTimeFormat] = useState(
    normalizeTimeFormat(timeFormat, '12h')
  );

  useEffect(() => {
    if (academyTimezone) {
      setResolvedAcademyTz(academyTimezone);
    }
  }, [academyTimezone]);

  useEffect(() => {
    if (timeFormat) {
      setResolvedTimeFormat(normalizeTimeFormat(timeFormat, '12h'));
    }
  }, [timeFormat]);

  const fetchDisplaySettings = useCallback(async () => {
    if (!activeAcademyId || (academyTimezone && timeFormat)) return;
    try {
      const promises = [];

      if (!academyTimezone) {
        promises.push(
          supabase
            .from('academies')
            .select('timezone')
            .eq('id', activeAcademyId)
            .maybeSingle()
        );
      } else {
        promises.push(Promise.resolve({ data: null, error: null }));
      }

      if (!timeFormat) {
        promises.push(
          supabase
            .from('settings')
            .select('value')
            .eq('academy_id', activeAcademyId)
            .eq('key', 'time_format')
            .maybeSingle()
        );
      } else {
        promises.push(Promise.resolve({ data: null, error: null }));
      }

      const [academyRes, formatRes] = await Promise.all(promises);

      if (!academyRes.error && academyRes.data?.timezone) {
        setResolvedAcademyTz(academyRes.data.timezone);
      }
      if (!formatRes.error && formatRes.data?.value) {
        setResolvedTimeFormat(normalizeTimeFormat(formatRes.data.value, '12h'));
      }
    } catch (err) {
      console.error('Error fetching halaqas display settings:', err);
    }
  }, [activeAcademyId, academyTimezone, timeFormat]);

  useEffect(() => {
    fetchDisplaySettings();
  }, [fetchDisplaySettings]);

  const effectiveSourceTz = academyTimezone || resolvedAcademyTz || DEFAULT_TIMEZONE;
  const effectiveViewerTz = viewerTimezone || getBrowserTimezone(effectiveSourceTz);
  const effectiveTimeFormat = timeFormat
    ? normalizeTimeFormat(timeFormat, '12h')
    : resolvedTimeFormat;

  const stats = useMemo(
    () => ({
      total: safeHalaqas.length,
      active: safeHalaqas.filter((h) => h && h.is_active !== false && !h.is_archived).length,
      noTeacher: safeHalaqas.filter((h) => h && !h.teacher_id && !h.is_archived).length,
      archived: safeHalaqas.filter((h) => h && h.is_archived === true).length
    }),
    [safeHalaqas]
  );

  const audienceOptions = useMemo(() => {
    const uniqueAudiences = Array.from(
      new Set(
        safeHalaqas
          .map((h) => (h?.target_audience || '').trim())
          .filter(Boolean)
      )
    );
    return [
      { label: t('halaqas.all_audiences', 'جميع الفئات'), value: 'all' },
      ...uniqueAudiences.map((val) => ({ label: val, value: val })),
    ];
  }, [safeHalaqas, t]);

  const filteredHalaqas = useMemo(
    () =>
      safeHalaqas.filter((item) => {
        if (!item) return false;

        const rawName =
          extractLocalizedText(item.name, currentLang) ||
          (typeof item.name_text === 'string' ? item.name_text : '');

        const safeSearchQuery = (searchQuery || '').toString().toLowerCase().trim();
        const safeName = (rawName || '').toString().toLowerCase();

        const matchesSearch = !safeSearchQuery || safeName.includes(safeSearchQuery);

        let matchesStatus = true;
        if (statusFilter === 'active')
          matchesStatus = item.is_active !== false && !item.is_archived;
        if (statusFilter === 'no_teacher')
          matchesStatus = !item.teacher_id && !item.is_archived;
        if (statusFilter === 'archived') matchesStatus = item.is_archived === true;

        const matchesAudience =
          audienceFilter === 'all' ||
          (item.target_audience || '') === audienceFilter;

        return matchesSearch && matchesStatus && matchesAudience;
      }),
    [safeHalaqas, searchQuery, statusFilter, audienceFilter, currentLang]
  );

  const resetFilters = () => {
    setSearchQuery('');
    setStatusFilter('all');
    setAudienceFilter('all');
  };

  const hasActiveFilters =
    Boolean((searchQuery || '').trim()) ||
    statusFilter !== 'all' ||
    audienceFilter !== 'all';

  const statusOptions = [
    { label: t('halaqas.all_status', 'جميع الحلقات'), value: 'all' },
    { label: t('halaqas.active', 'الحلقات النشطة'), value: 'active' },
    { label: t('halaqas.no_teacher', 'بدون معلم'), value: 'no_teacher' },
    { label: t('common.archived', 'المؤرشفة'), value: 'archived' }
  ];

  const handleEditHalaqa = (item) => {
    if (!item) return;

    const nameText =
      extractLocalizedText(item?.name, currentLang) ||
      (typeof item?.name === 'string' ? item.name : item?.name_text || '');

    const rawDays = Array.isArray(item.days_of_week) ? item.days_of_week : [];
    const normalizedDays = Array.from(new Set(rawDays.map(normalizeDayValue))).filter(
      Boolean
    );

    setEditingHalaqa({
      ...item,
      id: item.id,
      name_text: nameText,
      name: item.name,
      days_of_week: normalizedDays,
      curriculum_id: item.curriculum_id || '',
      educational_track: item.educational_track || '',
      teaching_type: item.teaching_type || 'online',
      target_audience: item.target_audience || '',
      teacher_id: item.teacher_id || '',
      start_time: item.start_time || '',
      end_time: item.end_time || '',
      max_students: item.max_students || 15
    });
    setIsAddModalOpen(true);
  };

  const handleModalSubmit = async (payload) => {
    try {
      if (editingHalaqa?.id) {
        const existingNameObj =
          typeof editingHalaqa.name === 'object' && editingHalaqa.name !== null
            ? editingHalaqa.name
            : { ar: '' };

        const updatedName = {
          ...existingNameObj,
          [currentLang]:
            payload.name_text ||
            payload.name?.[currentLang] ||
            existingNameObj[currentLang] ||
            ''
        };

        const cleanDays = Array.from(
          new Set(
            (Array.isArray(payload.days_of_week) ? payload.days_of_week : []).map(
              normalizeDayValue
            )
          )
        ).filter(Boolean);

        const updatePayload = {
          id: editingHalaqa.id,
          name: updatedName,
          teacher_id: payload.teacher_id || null,
          days_of_week: cleanDays,
          start_time: payload.start_time || null,
          end_time: payload.end_time || null,
          max_students: Number(payload.max_students) || 15,
          curriculum_id: payload.curriculum_id || null,
          educational_track: payload.educational_track || null,
          teaching_type: payload.teaching_type || 'online',
          target_audience: payload.target_audience || null
        };

        await handleUpdateAction(updatePayload);
      } else {
        const cleanDaysCreate = Array.from(
          new Set(
            (Array.isArray(payload.days_of_week) ? payload.days_of_week : []).map(
              normalizeDayValue
            )
          )
        ).filter(Boolean);

        await handleCreateAction({ ...payload, days_of_week: cleanDaysCreate });
      }

      setIsAddModalOpen(false);
      setEditingHalaqa(null);
      await invalidateScheduleCache();
      if (propOnRefresh) {
        await propOnRefresh();
      }
    } catch (err) {
      console.error('Error submitting halaqa form:', err);
    }
  };

  const handleToggleArchive = async (halaqa) => {
    if (!halaqa?.id) return;
    try {
      await handleToggleArchiveAction(halaqa.id, Boolean(halaqa.is_archived));
      await invalidateScheduleCache();
    } catch (err) {
      console.error('Error toggling archive status:', err);
    }
  };

  const getEmptyStateMessage = () => {
    if ((searchQuery || '').trim() !== '') {
      return t('no_search_results', 'لم يتم العثور على حلقات تطابق البحث.');
    }
    if (statusFilter === 'no_teacher') {
      return t('halaqas.no_unassigned_halaqas', 'لا توجد حلقات بدون معلم حالياً.');
    }
    if (statusFilter === 'archived') {
      return t('halaqas.no_archived_halaqas', 'لا توجد حلقات مؤرشفة.');
    }
    if (statusFilter === 'active') {
      return t('halaqas.no_active_halaqas', 'لا توجد حلقات نشطة حالياً.');
    }
    return t('halaqas.no_halaqas', 'لا توجد حلقات مضافة بعد.');
  };

  return (
    <>
      <PageLayout
        title={t('halaqas.title', 'إدارة الحلقات والفصول')}
        subtitle={t('halaqas.subtitle', 'تنظيم وتوزيع الطلاب والمعلمين على الحلقات')}
        icon={BookOpen}
        actionButtonText={t('halaqas.add_new', 'إنشاء حلقة جديدة')}
        onActionButtonClick={() => {
          setEditingHalaqa(null);
          setIsAddModalOpen(true);
        }}
        statsGrid={
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-3">
            <div
              onClick={() => setStatusFilter('all')}
              className={`bg-semantic-surfaceCard border rounded-xl p-2.5 sm:p-3 text-center relative overflow-hidden shadow-sm cursor-pointer transition-all ${
                statusFilter === 'all'
                  ? 'border-semantic-actionPrimary ring-1 ring-semantic-actionPrimary'
                  : 'border-semantic-borderCard hover:border-semantic-borderCard/80'
              }`}
            >
              <div
                className={`absolute top-0 start-0 end-0 h-1 transition-colors ${
                  statusFilter === 'all' ? 'bg-semantic-actionPrimary' : 'bg-transparent'
                }`}
              />
              <p className="text-[10px] sm:text-xs text-semantic-textSecondary whitespace-nowrap font-medium">
                {t('halaqas.total', 'إجمالي الحلقات')}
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
                  : 'border-semantic-borderCard hover:border-semantic-borderCard/80'
              }`}
            >
              <div
                className={`absolute top-0 start-0 end-0 h-1 transition-colors ${
                  statusFilter === 'active' ? 'bg-semantic-success' : 'bg-transparent'
                }`}
              />
              <p className="text-[10px] sm:text-xs text-semantic-textSecondary whitespace-nowrap font-medium">
                {t('halaqas.active', 'الحلقات النشطة')}
              </p>
              <p className="text-base sm:text-xl font-bold text-semantic-success mt-1">
                {stats.active}
              </p>
            </div>

            <div
              onClick={() => setStatusFilter('no_teacher')}
              className={`bg-semantic-surfaceCard border rounded-xl p-2.5 sm:p-3 text-center relative overflow-hidden shadow-sm cursor-pointer transition-all ${
                statusFilter === 'no_teacher'
                  ? 'border-semantic-warning ring-1 ring-semantic-warning'
                  : 'border-semantic-borderCard hover:border-semantic-borderCard/80'
              }`}
            >
              <div
                className={`absolute top-0 start-0 end-0 h-1 transition-colors ${
                  statusFilter === 'no_teacher' ? 'bg-semantic-warning' : 'bg-transparent'
                }`}
              />
              <p className="text-[10px] sm:text-xs text-semantic-textSecondary whitespace-nowrap font-medium">
                {t('halaqas.no_teacher', 'بدون معلم')}
              </p>
              <p className="text-base sm:text-xl font-bold text-semantic-warning mt-1">
                {stats.noTeacher}
              </p>
            </div>

            <div
              onClick={() => setStatusFilter('archived')}
              className={`bg-semantic-surfaceCard border rounded-xl p-2.5 sm:p-3 text-center relative overflow-hidden shadow-sm cursor-pointer transition-all ${
                statusFilter === 'archived'
                  ? 'border-semantic-error ring-1 ring-semantic-error'
                  : 'border-semantic-borderCard hover:border-semantic-borderCard/80'
              }`}
            >
              <div
                className={`absolute top-0 start-0 end-0 h-1 transition-colors ${
                  statusFilter === 'archived' ? 'bg-semantic-error' : 'bg-transparent'
                }`}
              />
              <p className="text-[10px] sm:text-xs text-semantic-textSecondary whitespace-nowrap font-medium">
                {t('common.archived', 'المؤرشفة')}
              </p>
              <p className="text-base sm:text-xl font-bold text-semantic-error mt-1">
                {stats.archived}
              </p>
            </div>
          </div>
        }
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        searchPlaceholder={t('halaqas.search_placeholder', 'ابحث باسم الحلقة...')}
        filtersChildren={
          <div className="relative z-30 col-span-2 md:col-span-1 flex flex-wrap gap-2">
            <Select
              title={t('halaqas.filter_status_title', 'حالة الحلقة')}
              value={statusFilter}
              onChange={setStatusFilter}
              options={statusOptions}
              placeholder={t('halaqas.select_status', 'اختر الحالة...')}
            />
            <Select
              title={t('halaqas.filter_audience_title', 'الفئة المستهدفة')}
              value={audienceFilter}
              onChange={setAudienceFilter}
              options={audienceOptions}
              placeholder={t('halaqas.all_audiences', 'جميع الفئات')}
              searchable={false}
            />
          </div>
        }
        totalCount={stats.total}
        filteredCount={filteredHalaqas.length}
        hasActiveFilters={hasActiveFilters}
        onResetFilters={resetFilters}
        onRefresh={handleRefresh}
        countUnitText={t('common.halaqaUnit', 'حلقة')}
        isLoading={!hasExternalList && hookLoading}
        isRtl={isRtl}
        t={t}
      >
        {filteredHalaqas.length === 0 ? (
          <div className="text-center py-12 bg-semantic-surfaceCard rounded-2xl border border-semantic-borderCard space-y-3">
            <BookOpen className="w-12 h-12 text-semantic-textSecondary opacity-60 mx-auto" />
            <p className="text-semantic-textSecondary font-medium text-sm">
              {getEmptyStateMessage()}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 relative z-0">
            {filteredHalaqas.map((halaqa) => (
              <HalaqaCardItem
                key={halaqa?.id || Math.random()}
                halaqa={halaqa}
                teachers={teachers}
                fromTimezone={effectiveSourceTz}
                toTimezone={effectiveViewerTz}
                timeFormat={effectiveTimeFormat}
                onEdit={handleEditHalaqa}
                onToggleArchive={handleToggleArchive}
                onNavigateToAttendance={onNavigateToAttendance}
              />
            ))}
          </div>
        )}
      </PageLayout>

      {isAddModalOpen && (
        <HalaqaFormModal
          isOpen={isAddModalOpen}
          onClose={() => {
            setIsAddModalOpen(false);
            setEditingHalaqa(null);
          }}
          formData={editingHalaqa || {}}
          setFormData={setEditingHalaqa}
          handleSubmit={handleModalSubmit}
          teachers={teachers}
          academyId={activeAcademyId}
          isRtl={isRtl}
        />
      )}
    </>
  );
}
