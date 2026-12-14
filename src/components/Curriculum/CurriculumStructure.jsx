import React from 'react';
import { useTranslation } from 'react-i18next';
import { BookOpen, Layers, ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import { UI } from '@/theme/styles';

export default function CurriculumStructure({
  levels = [],
  onAddLevel,
  onSelectItem,
  dir = 'rtl'
}) {
  const { t } = useTranslation();
  const isRtl = dir === 'rtl';
  const DirectionIcon = isRtl ? ChevronLeft : ChevronRight;

  return (
    <div
      dir={dir}
      className={`${UI.card} w-full p-5 shadow-main flex flex-col gap-4 font-cairo text-semantic-textPrimary`}
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-semantic-borderCard pb-3">
        <div className="flex items-center gap-2">
          <BookOpen className="w-5 h-5 text-semantic-actionPrimary shrink-0" />
          <h3 className="font-bold text-base text-semantic-textPrimary m-0">
            {t('curriculum.structure.title', 'هيكل المناهج ومستويات الحفظ')}
          </h3>
        </div>

        {onAddLevel && (
          <button
            type="button"
            onClick={onAddLevel}
            className={`${UI.btnSecondary} w-auto px-3 py-1.5 text-xs`}
          >
            <Plus className="w-4 h-4 text-semantic-actionPrimary shrink-0" />
            <span>{t('curriculum.structure.addLevel', 'إضافة مستوى')}</span>
          </button>
        )}
      </div>

      {/* Levels List */}
      <div className="flex flex-col gap-3">
        {levels.length === 0 ? (
          <div className="text-center py-8 text-semantic-textSecondary text-sm">
            {t('curriculum.structure.empty', 'لا توجد مستويات منهجية مسجلة')}
          </div>
        ) : (
          levels.map((level) => {
            const itemsCount =
              level.items_count ?? (Array.isArray(level.items) ? level.items.length : 0);

            return (
              <div
                key={level.id || level.name}
                className="p-4 rounded-xl bg-semantic-surfaceInput border border-semantic-borderInput flex flex-col gap-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="p-2 rounded-lg bg-semantic-successBg text-semantic-success border border-semantic-successBorder shrink-0">
                      <Layers className="w-4 h-4" />
                    </div>
                    <span className="text-sm font-bold text-semantic-textPrimary truncate">
                      {level.level_name || level.name}
                    </span>
                  </div>
                  <span className="text-xs px-2 py-0.5 rounded bg-semantic-surfaceSecondary text-semantic-textSecondary font-mono shrink-0">
                    {itemsCount} {t('curriculum.structure.itemsCount', 'عناصر')}
                  </span>
                </div>

                {/* Items Grid */}
                {Array.isArray(level.items) && level.items.length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-1">
                    {level.items.map((item) => (
                      <button
                        key={item.id || item.title}
                        type="button"
                        onClick={() => onSelectItem && onSelectItem(item)}
                        className="p-2.5 rounded-lg bg-semantic-surfaceCard border border-semantic-borderCard hover:border-semantic-borderHover flex items-center justify-between gap-2 text-start transition-all group cursor-pointer"
                      >
                        <span className="text-xs text-semantic-textSecondary group-hover:text-semantic-textPrimary transition-colors truncate">
                          {item.title || item.name}
                        </span>
                        <DirectionIcon className="w-3.5 h-3.5 text-semantic-textMuted group-hover:text-semantic-actionPrimary transition-colors shrink-0" />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
