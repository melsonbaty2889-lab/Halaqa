// src/components/Attendance/AttendanceStats.jsx
import React from 'react';
import { useTranslation } from 'react-i18next';

export default function AttendanceStats({
  stats,
  activeStatus = 'all',
  onSelectStatus,
}) {
  const { t } = useTranslation();

  const handleCardClick = (statusKey) => {
    if (typeof onSelectStatus === 'function') {
      onSelectStatus(statusKey);
    }
  };

  const isInteractive = typeof onSelectStatus === 'function';

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2 sm:gap-3">
      {/* إجمالي الطلاب */}
      <div
        onClick={() => handleCardClick('all')}
        className={`bg-semantic-surfaceCard border rounded-xl p-2.5 sm:p-3 text-center relative overflow-hidden shadow-sm transition-all ${
          isInteractive ? 'cursor-pointer' : ''
        } ${
          activeStatus === 'all'
            ? 'border-semantic-actionPrimary ring-1 ring-semantic-actionPrimary'
            : 'border-semantic-borderCard hover:border-semantic-borderCard/80'
        }`}
      >
        <div
          className={`absolute top-0 start-0 end-0 h-1 transition-colors ${
            activeStatus === 'all' ? 'bg-semantic-actionPrimary' : 'bg-transparent'
          }`}
        />
        <p className="text-[10px] sm:text-xs text-semantic-textSecondary whitespace-nowrap font-medium">
          {t('attendance.totalStudents', 'إجمالي الطلاب')}
        </p>
        <p className="text-base sm:text-xl font-bold text-semantic-textPrimary mt-1">
          {stats?.total || 0}
        </p>
      </div>

      {/* الحاضرون */}
      <div
        onClick={() => handleCardClick('present')}
        className={`bg-semantic-surfaceCard border rounded-xl p-2.5 sm:p-3 text-center relative overflow-hidden shadow-sm transition-all ${
          isInteractive ? 'cursor-pointer' : ''
        } ${
          activeStatus === 'present'
            ? 'border-semantic-success ring-1 ring-semantic-success'
            : 'border-semantic-borderCard hover:border-semantic-borderCard/80'
        }`}
      >
        <div
          className={`absolute top-0 start-0 end-0 h-1 transition-colors ${
            activeStatus === 'present' ? 'bg-semantic-success' : 'bg-transparent'
          }`}
        />
        <p className="text-[10px] sm:text-xs text-semantic-textSecondary whitespace-nowrap font-medium">
          {t('attendance.present', 'الحاضرون')}
        </p>
        <p className="text-base sm:text-xl font-bold text-semantic-success mt-1">
          {stats?.present || 0}
        </p>
      </div>

      {/* المتأخرون */}
      <div
        onClick={() => handleCardClick('late')}
        className={`bg-semantic-surfaceCard border rounded-xl p-2.5 sm:p-3 text-center relative overflow-hidden shadow-sm transition-all ${
          isInteractive ? 'cursor-pointer' : ''
        } ${
          activeStatus === 'late'
            ? 'border-semantic-actionPrimary ring-1 ring-semantic-actionPrimary'
            : 'border-semantic-borderCard hover:border-semantic-borderCard/80'
        }`}
      >
        <div
          className={`absolute top-0 start-0 end-0 h-1 transition-colors ${
            activeStatus === 'late' ? 'bg-semantic-actionPrimary' : 'bg-transparent'
          }`}
        />
        <p className="text-[10px] sm:text-xs text-semantic-textSecondary whitespace-nowrap font-medium">
          {t('attendance.late', 'المتأخرون')}
        </p>
        <p className="text-base sm:text-xl font-bold text-semantic-actionPrimary mt-1">
          {stats?.late || 0}
        </p>
      </div>

      {/* الغائبون */}
      <div
        onClick={() => handleCardClick('absent')}
        className={`bg-semantic-surfaceCard border rounded-xl p-2.5 sm:p-3 text-center relative overflow-hidden shadow-sm transition-all ${
          isInteractive ? 'cursor-pointer' : ''
        } ${
          activeStatus === 'absent'
            ? 'border-semantic-danger ring-1 ring-semantic-danger'
            : 'border-semantic-borderCard hover:border-semantic-borderCard/80'
        }`}
      >
        <div
          className={`absolute top-0 start-0 end-0 h-1 transition-colors ${
            activeStatus === 'absent' ? 'bg-semantic-danger' : 'bg-transparent'
          }`}
        />
        <p className="text-[10px] sm:text-xs text-semantic-textSecondary whitespace-nowrap font-medium">
          {t('attendance.absent', 'الغائبون')}
        </p>
        <p className="text-base sm:text-xl font-bold text-semantic-danger mt-1">
          {stats?.absent || 0}
        </p>
      </div>

      {/* المستأذنون */}
      <div
        onClick={() => handleCardClick('excused')}
        className={`bg-semantic-surfaceCard border rounded-xl p-2.5 sm:p-3 text-center relative overflow-hidden shadow-sm transition-all col-span-2 sm:col-span-1 ${
          isInteractive ? 'cursor-pointer' : ''
        } ${
          activeStatus === 'excused'
            ? 'border-semantic-warning ring-1 ring-semantic-warning'
            : 'border-semantic-borderCard hover:border-semantic-borderCard/80'
        }`}
      >
        <div
          className={`absolute top-0 start-0 end-0 h-1 transition-colors ${
            activeStatus === 'excused' ? 'bg-semantic-warning' : 'bg-transparent'
          }`}
        />
        <p className="text-[10px] sm:text-xs text-semantic-textSecondary whitespace-nowrap font-medium">
          {t('attendance.excused', 'المستأذنون')}
        </p>
        <p className="text-base sm:text-xl font-bold text-semantic-warning mt-1">
          {stats?.excused || 0}
        </p>
      </div>
    </div>
  );
      }
