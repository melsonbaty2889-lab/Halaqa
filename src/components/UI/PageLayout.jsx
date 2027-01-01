/* src/components/UI/PageLayout.jsx */
import React from 'react';
import { ListFilter, FilterX, RefreshCw } from 'lucide-react';

export default function PageLayout({
  // 1. ترويسة الصفحة
  title,
  subtitle,
  icon: Icon,
  actionButtonText,
  onActionButtonClick,

  // 2. كروت الإحصائيات التفاعلية
  statsGrid,

  // 3. الفلاتر والبحث
  searchQuery,
  onSearchChange,
  searchPlaceholder,
  filtersChildren,

  // 4. تذييل النتائج وحالة الفلاتر
  totalCount = 0,
  filteredCount = 0,
  hasActiveFilters = false,
  onResetFilters,
  onRefresh,
  countUnitText = 'عنصر', // 'طالب' | 'فرد' | 'حلقة' | 'ولي أمر'
  countLabel,

  // 5. المحتوى والتحكم
  children,
  isLoading = false,
  hideToolbar = false,
  isRtl = true,
  containerClassName = '',
  t = (s) => s,
}) {
  const hasSearch = typeof onSearchChange === 'function';

  return (
    <div
      className={`w-full max-w-7xl mx-auto px-3 sm:px-5 lg:px-6 py-3 sm:py-4 space-y-4 sm:space-y-5 overflow-x-clip text-semantic-textPrimary ${containerClassName}`}
      dir={isRtl ? 'rtl' : 'ltr'}
    >
      {/* 1. رأس الصفحة القياسي */}
      <div className="bg-semantic-surfaceCard border border-semantic-borderCard rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 sm:gap-4 shadow-main min-w-0">
        <div className="flex items-center gap-3 text-start w-full sm:w-auto min-w-0">
          {Icon && (
            <div className="flex shrink-0 items-center justify-center w-11 h-11 rounded-xl bg-semantic-actionPrimary/10 text-semantic-actionPrimary border border-semantic-actionPrimary/20">
              <Icon className="w-5 h-5" />
            </div>
          )}
          <div className="min-w-0 flex-1">
            <h1 className="text-base sm:text-lg font-bold text-semantic-textPrimary leading-snug truncate">
              {title}
            </h1>
            {subtitle && (
              <p className="text-xs text-semantic-textSecondary truncate">
                {subtitle}
              </p>
            )}
          </div>
        </div>

        {actionButtonText && (
          <button
            type="button"
            onClick={onActionButtonClick}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-semantic-actionPrimary hover:bg-semantic-actionPrimaryHover text-semantic-textPrimary font-semibold rounded-xl text-xs sm:text-sm transition-all shadow-md active:scale-95 shrink-0 cursor-pointer whitespace-nowrap"
          >
            <span>{actionButtonText}</span>
          </button>
        )}
      </div>

      {/* 2. شبكة كروت الإحصائيات */}
      {statsGrid && <div className="min-w-0">{statsGrid}</div>}

      {/* 3. شريط البحث والفلترة الموحد */}
      {!hideToolbar && (
        <div className="bg-semantic-surfaceCard/60 p-3 sm:p-4 rounded-2xl border border-semantic-borderCard space-y-3 shadow-md relative z-20 overflow-visible min-w-0">
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-2.5 items-center overflow-visible min-w-0">
            {hasSearch && (
              <div
                className={`relative w-full z-10 min-w-0 ${
                  filtersChildren ? 'xl:col-span-5' : 'xl:col-span-12'
                }`}
              >
                <input
                  type="text"
                  value={searchQuery ?? ''}
                  onChange={(e) => onSearchChange(e.target.value)}
                  placeholder={searchPlaceholder || t('common.search', 'البحث...')}
                  className="w-full bg-semantic-surfaceInput border border-semantic-borderInput rounded-xl px-3 py-2 text-xs sm:text-sm text-semantic-textPrimary placeholder-semantic-textSecondary focus:outline-none focus:border-semantic-actionPrimary transition-colors"
                />
              </div>
            )}

            {filtersChildren && (
              <div
                className={`w-full overflow-visible min-w-0 ${
                  hasSearch ? 'xl:col-span-7' : 'xl:col-span-12'
                }`}
              >
                {filtersChildren}
              </div>
            )}
          </div>

          {/* سطر التذييل الموحد القياسي لجميع الشاشات */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-semantic-textSecondary pt-2.5 px-1 border-t border-semantic-borderCard/40 relative z-0 min-w-0">
            <span className="flex items-center gap-1.5 font-medium min-w-0">
              <ListFilter className="w-3.5 h-3.5 text-semantic-actionPrimary shrink-0" />
              <span className="truncate">
                {countLabel || `عرض ${filteredCount} من إجمالي ${totalCount} ${countUnitText}`}
              </span>
            </span>

            <div className="flex items-center gap-3 shrink-0">
              {hasActiveFilters && onResetFilters && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    onResetFilters();
                  }}
                  className="flex items-center gap-1 text-semantic-actionPrimary hover:underline font-medium transition-colors cursor-pointer whitespace-nowrap"
                >
                  <FilterX className="w-3.5 h-3.5" />
                  <span>{t('common.reset_filters', 'إلغاء الفلاتر')}</span>
                </button>
              )}

              {onRefresh && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    onRefresh();
                  }}
                  className="flex items-center gap-1 text-semantic-textSecondary hover:text-semantic-textPrimary transition-colors cursor-pointer p-1 rounded-lg hover:bg-semantic-surfaceInput"
                  title={t('common.refresh', 'تحديث البيانات')}
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 4. محتوى الصفحة أو حالة التحميل */}
      {isLoading ? (
        <div className="text-center py-12 text-sm text-semantic-textSecondary">
          {t('loading', 'جاري تحميل البيانات...')}
        </div>
      ) : (
        <div className="min-w-0">{children}</div>
      )}
    </div>
  );
}
