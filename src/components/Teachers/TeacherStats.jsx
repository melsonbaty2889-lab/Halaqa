// src/components/Teachers/TeacherStats.jsx
import React from 'react';

export default function TeacherStats({ teachers = [], statusFilter, setStatusFilter, t }) {
  const activePool = (teachers || []).filter((s) => !s?.is_archived);

  const stats = {
    total: activePool.length,
    teaching: activePool.filter((s) => s.is_teaching === true).length,
    active: activePool.filter((s) => s.is_active === true).length,
    inactive: activePool.filter((s) => s.is_active === false).length,
  };

  const handleSelect = (filterKey) => {
    if (typeof setStatusFilter === 'function') {
      setStatusFilter(filterKey);
    }
  };

  const handleKeyDown = (e, filterKey) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      handleSelect(filterKey);
    }
  };

  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-3">
      {/* إجمالي الكادر */}
      <div
        role="button"
        tabIndex={0}
        onClick={() => handleSelect('all')}
        onKeyDown={(e) => handleKeyDown(e, 'all')}
        className={`bg-semantic-surfaceCard border rounded-xl p-2.5 sm:p-3 text-center relative overflow-hidden shadow-sm cursor-pointer transition-all ${
          statusFilter === 'all'
            ? 'border-semantic-actionPrimary ring-1 ring-semantic-actionPrimary'
            : 'border-semantic-borderCard hover:border-semantic-borderHover'
        }`}
      >
        <div className="absolute top-0 start-0 end-0 h-1 bg-semantic-actionPrimary"></div>
        <p className="text-[10px] sm:text-xs text-semantic-textSecondary whitespace-nowrap font-medium">
          {t('teachers.totalStaff', 'إجمالي الكادر')}
        </p>
        <p className="text-base sm:text-xl font-bold text-semantic-textPrimary mt-1">{stats.total}</p>
      </div>

      {/* المعلمون المباشرون */}
      <div
        role="button"
        tabIndex={0}
        onClick={() => handleSelect('teaching')}
        onKeyDown={(e) => handleKeyDown(e, 'teaching')}
        className={`bg-semantic-surfaceCard border rounded-xl p-2.5 sm:p-3 text-center relative overflow-hidden shadow-sm cursor-pointer transition-all ${
          statusFilter === 'teaching'
            ? 'border-brandEmerald-light ring-1 ring-brandEmerald-light'
            : 'border-semantic-borderCard hover:border-semantic-borderHover'
        }`}
      >
        <div className="absolute top-0 start-0 end-0 h-1 bg-brandEmerald-light"></div>
        <p className="text-[10px] sm:text-xs text-semantic-textSecondary whitespace-nowrap font-medium">
          {t('teachers.activeTeaching', 'المعلمون المباشرون')}
        </p>
        <p className="text-base sm:text-xl font-bold text-brandEmerald-light mt-1">{stats.teaching}</p>
      </div>

      {/* الحسابات النشطة */}
      <div
        role="button"
        tabIndex={0}
        onClick={() => handleSelect('active')}
        onKeyDown={(e) => handleKeyDown(e, 'active')}
        className={`bg-semantic-surfaceCard border rounded-xl p-2.5 sm:p-3 text-center relative overflow-hidden shadow-sm cursor-pointer transition-all ${
          statusFilter === 'active'
            ? 'border-semantic-success ring-1 ring-semantic-success'
            : 'border-semantic-borderCard hover:border-semantic-borderHover'
        }`}
      >
        <div className="absolute top-0 start-0 end-0 h-1 bg-semantic-success"></div>
        <p className="text-[10px] sm:text-xs text-semantic-textSecondary whitespace-nowrap font-medium">
          {t('teachers.activeAccounts', 'الحسابات النشطة')}
        </p>
        <p className="text-base sm:text-xl font-bold text-semantic-success mt-1">{stats.active}</p>
      </div>

      {/* غير النشطين */}
      <div
        role="button"
        tabIndex={0}
        onClick={() => handleSelect('inactive')}
        onKeyDown={(e) => handleKeyDown(e, 'inactive')}
        className={`bg-semantic-surfaceCard border rounded-xl p-2.5 sm:p-3 text-center relative overflow-hidden shadow-sm cursor-pointer transition-all ${
          statusFilter === 'inactive'
            ? 'border-semantic-danger ring-1 ring-semantic-danger'
            : 'border-semantic-borderCard hover:border-semantic-borderHover'
        }`}
      >
        <div className="absolute top-0 start-0 end-0 h-1 bg-semantic-danger"></div>
        <p className="text-[10px] sm:text-xs text-semantic-textSecondary whitespace-nowrap font-medium">
          {t('teachers.inactiveAccounts', 'غير النشطين')}
        </p>
        <p className="text-base sm:text-xl font-bold text-semantic-danger mt-1">{stats.inactive}</p>
      </div>
    </div>
  );
}
