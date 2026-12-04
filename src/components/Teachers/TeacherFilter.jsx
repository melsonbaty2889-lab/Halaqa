/* src/components/Teachers/TeacherFilter.jsx */
import React from 'react';
import { Search, RefreshCw } from 'lucide-react';
import { UI } from '@/theme/styles';
import { Select } from '@/components/UI';
import { getStaffTitles } from '@/constants/staffTitles';
import { getIjazatOptions } from '@/constants/ijazat';

export default function TeacherFilter({
  searchQuery,
  setSearchQuery,
  searchTerm,
  setSearchTerm,
  statusFilter = 'all',
  setStatusFilter = () => {},
  titleFilter,
  setTitleFilter,
  selectedTitle,
  setSelectedTitle,
  ijazaFilter,
  setIjazaFilter,
  selectedIjaza,
  setSelectedIjaza,
  onRefresh,
  t = (s) => s
}) {
  const queryValue = searchQuery !== undefined ? searchQuery : (searchTerm ?? '');
  const handleQueryChange = setSearchQuery || setSearchTerm || (() => {});

  const titleValue = titleFilter !== undefined ? titleFilter : (selectedTitle ?? 'all');
  const handleTitleChange = setTitleFilter || setSelectedTitle || (() => {});

  const ijazaValue = ijazaFilter !== undefined ? ijazaFilter : (selectedIjaza ?? 'all');
  const handleIjazaChange = setIjazaFilter || setSelectedIjaza || (() => {});

  const titlesList = getStaffTitles(t);
  const ijazatOptions = getIjazatOptions(t);

  const statusOptions = [
    { value: 'all', label: t('teachers.filter_status_all', 'الكل (غير المؤرشف)') },
    { value: 'active', label: t('common.active', 'نشط') },
    { value: 'inactive', label: t('common.inactive', 'غير نشط') },
    { value: 'archived', label: t('common.archived', 'مؤرشف') },
    ...(statusFilter === 'teaching'
      ? [{ value: 'teaching', label: t('teachers.activeTeaching', 'المعلمون المباشرون') }]
      : [])
  ];

  const titleOptions = [
    { value: 'all', label: t('teachers.allTitles', 'جميع المسميات') },
    ...titlesList.map((item) => ({ value: item.value, label: item.label }))
  ];

  const ijazaOptions = [
    { value: 'all', label: t('teachers.allIjazat', 'جميع الإجازات') },
    ...ijazatOptions.map((item) => ({ value: item.id, label: item.label }))
  ];

  return (
    <div className={`${UI.card} p-3 sm:p-4 space-y-3`}>
      {/* حقل البحث الشامل */}
      <div className="relative w-full">
        <Search className="w-4 h-4 absolute start-3 top-3.5 text-semantic-textSecondary" />
        <input
          type="text"
          placeholder={t('teachers.searchPlaceholder', 'البحث بالاسم، الهاتف...')}
          value={queryValue}
          onChange={(e) => handleQueryChange(e.target.value)}
          className={`${UI.input} ps-9 w-full`}
        />
      </div>

      {/* قوائم الفلترة وزر التحديث متجاوبة بالكامل */}
      <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
        <div className="sm:col-span-3">
          <Select
            title={t('teachers.status_title', 'حالة الحساب')}
            placeholder={t('teachers.filter_status_all', 'الكل (غير المؤرشف)')}
            value={statusFilter}
            onChange={(v) => setStatusFilter(v)}
            options={statusOptions}
          />
        </div>

        <div className="sm:col-span-4">
          <Select
            title={t('teachers.title_filter_title', 'المسمى الوظيفي')}
            placeholder={t('teachers.allTitles', 'جميع المسميات')}
            value={titleValue}
            onChange={(v) => handleTitleChange(v)}
            options={titleOptions}
          />
        </div>

        <div className="sm:col-span-3">
          <Select
            title={t('teachers.ijaza_filter_title', 'الإجازات')}
            placeholder={t('teachers.allIjazat', 'جميع الإجازات')}
            value={ijazaValue}
            onChange={(v) => handleIjazaChange(v)}
            options={ijazaOptions}
          />
        </div>

        <div className="sm:col-span-2 flex justify-end">
          <button
            type="button"
            onClick={onRefresh}
            className="w-full sm:w-auto p-2.5 bg-semantic-surfaceInput hover:border-semantic-borderHover text-semantic-textSecondary hover:text-semantic-textPrimary border border-semantic-borderInput rounded-xl transition-colors cursor-pointer flex items-center justify-center gap-2 shrink-0"
            title={t('common.refresh', 'تحديث البيانات')}
          >
            <RefreshCw className="w-4 h-4" />
            <span className="sm:hidden text-xs">{t('common.refresh', 'تحديث')}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
