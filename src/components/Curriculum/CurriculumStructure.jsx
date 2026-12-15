import React from 'react';
import { useTranslation } from 'react-i18next';
import {
  BookOpen,
  Layers,
  ChevronLeft,
  ChevronRight,
  Plus,
  Pencil,
  Trash2,
  ArrowUp,
  ArrowDown,
  FilePlus2
} from 'lucide-react';
import { UI } from '@/theme/styles';

export default function CurriculumStructure({
  levels = [],
  onAddLevel,
  onRenameLevel,
  onDeleteLevel,
  onReorderLevel,
  onAddItem,
  onEditItem,
  onDeleteItem,
  onReorderItem,
  onSelectItem,
  dir = 'rtl'
}) {
  const { t } = useTranslation();
  const isRtl = dir === 'rtl';
  const DirectionIcon = isRtl ? ChevronLeft : ChevronRight;

  return (
    <div
      dir={dir}
      className={`${UI.card} w-full p-4 sm:p-5 shadow-main flex flex-col gap-4 font-cairo text-semantic-textPrimary`}
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-semantic-borderCard pb-3">
        <div className="flex items-center gap-2 min-w-0">
          <BookOpen className="w-5 h-5 text-semantic-actionPrimary shrink-0" />
          <h3 className="font-bold text-sm sm:text-base text-semantic-textPrimary m-0 truncate">
            {t('curriculum.structure.title', 'هيكل المناهج ومستويات الحفظ')}
          </h3>
        </div>

        {onAddLevel && (
          <button
            type="button"
            onClick={onAddLevel}
            className={`${UI.btnSecondary} w-auto px-3 py-1.5 text-xs whitespace-nowrap`}
          >
            <Plus className="w-4 h-4 text-semantic-actionPrimary shrink-0" />
            <span>{t('curriculum.structure.addLevel', 'إضافة مستوى')}</span>
          </button>
        )}
      </div>

      {/* Levels List */}
      <div className="flex flex-col gap-3">
        {levels.length === 0 ? (
          <div className="text-center py-8 text-semantic-textSecondary text-xs sm:text-sm">
            {t('curriculum.structure.empty', 'لا توجد مستويات منهجية مسجلة لهذا المنهج')}
          </div>
        ) : (
          levels.map((level, levelIdx) => {
            const itemsCount =
              level.items_count ?? (Array.isArray(level.items) ? level.items.length : 0);

            return (
              <div
                key={level.id}
                className="p-3.5 sm:p-4 rounded-xl bg-semantic-surfaceInput border border-semantic-borderInput flex flex-col gap-3"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="p-2 rounded-lg bg-semantic-successBg text-semantic-success border border-semantic-successBorder shrink-0">
                      <Layers className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <span className="block text-sm font-bold text-semantic-textPrimary truncate">
                        {level.level_name || level.name}
                      </span>
                      {level.passing_score !== undefined && level.passing_score !== null && (
                        <span className="block text-[11px] text-semantic-textSecondary font-mono">
                          {t('curriculum.levels.passingScore', 'درجة النجاح (%)')}: {level.passing_score}%
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-xs px-2.5 py-1 rounded-lg bg-semantic-surfaceSecondary text-semantic-textSecondary font-mono whitespace-nowrap">
                      {itemsCount} {t('curriculum.structure.itemsCount', 'عناصر')}
                    </span>

                    {onReorderLevel && (
                      <>
                        <button
                          type="button"
                          disabled={levelIdx === 0}
                          onClick={() => onReorderLevel(levelIdx, 'up')}
                          title={t('common.moveUp', 'نقل لأعلى')}
                          className="p-1.5 rounded-lg bg-semantic-surfaceCard border border-semantic-borderCard text-semantic-textSecondary hover:text-semantic-textPrimary disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={levelIdx === levels.length - 1}
                          onClick={() => onReorderLevel(levelIdx, 'down')}
                          title={t('common.moveDown', 'نقل لأسفل')}
                          className="p-1.5 rounded-lg bg-semantic-surfaceCard border border-semantic-borderCard text-semantic-textSecondary hover:text-semantic-textPrimary disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                      </>
                    )}

                    {onAddItem && (
                      <button
                        type="button"
                        onClick={() => onAddItem(level)}
                        title={t('curriculum.items.add', 'إضافة عنصر')}
                        className="p-1.5 rounded-lg bg-semantic-surfaceCard border border-semantic-borderCard text-semantic-actionPrimary hover:border-semantic-borderHover cursor-pointer"
                      >
                        <FilePlus2 className="w-3.5 h-3.5" />
                      </button>
                    )}

                    {onRenameLevel && (
                      <button
                        type="button"
                        onClick={() => onRenameLevel(level)}
                        title={t('common.rename', 'إعادة تسمية')}
                        className="p-1.5 rounded-lg bg-semantic-surfaceCard border border-semantic-borderCard text-semantic-textSecondary hover:text-semantic-textPrimary cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                    )}

                    {onDeleteLevel && (
                      <button
                        type="button"
                        onClick={() => onDeleteLevel(level)}
                        title={t('common.delete', 'حذف')}
                        className="p-1.5 rounded-lg bg-semantic-dangerBg border border-semantic-danger/30 text-semantic-danger hover:opacity-90 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Items Grid */}
                {Array.isArray(level.items) && level.items.length > 0 && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2 mt-0.5">
                    {level.items.map((item, itemIdx) => (
                      <div
                        key={item.id}
                        className="p-2.5 rounded-lg bg-semantic-surfaceCard border border-semantic-borderCard hover:border-semantic-borderHover flex items-center justify-between gap-2 transition-all group"
                      >
                        <button
                          type="button"
                          onClick={() => onSelectItem && onSelectItem(item, level)}
                          className="flex-1 min-w-0 flex items-center justify-between gap-2 text-start cursor-pointer"
                        >
                          <div className="min-w-0 flex-1">
                            <span className="block text-xs font-semibold text-semantic-textSecondary group-hover:text-semantic-textPrimary transition-colors truncate">
                              {item.displayTitle}
                            </span>
                            <span className="block text-[10px] text-semantic-textMuted font-mono truncate">
                              {item.content_type || 'text'}
                              {item.surah_number ? ` · S${item.surah_number}` : ''}
                              {item.from_ayah || item.to_ayah
                                ? ` (${item.from_ayah || ''}-${item.to_ayah || ''})`
                                : ''}
                              {item.book_name ? ` · ${item.book_name}` : ''}
                              {item.from_page || item.to_page
                                ? ` · P${item.from_page || ''}-${item.to_page || ''}`
                                : ''}
                            </span>
                          </div>
                          <DirectionIcon className="w-3.5 h-3.5 text-semantic-textMuted group-hover:text-semantic-actionPrimary transition-colors shrink-0" />
                        </button>

                        <div className="flex items-center gap-1 shrink-0">
                          {onReorderItem && (
                            <>
                              <button
                                type="button"
                                disabled={itemIdx === 0}
                                onClick={() => onReorderItem(level, itemIdx, 'up')}
                                title={t('common.moveUp', 'نقل لأعلى')}
                                className="p-1 text-semantic-textMuted hover:text-semantic-textPrimary disabled:opacity-30 cursor-pointer"
                              >
                                <ArrowUp className="w-3 h-3" />
                              </button>
                              <button
                                type="button"
                                disabled={itemIdx === level.items.length - 1}
                                onClick={() => onReorderItem(level, itemIdx, 'down')}
                                title={t('common.moveDown', 'نقل لأسفل')}
                                className="p-1 text-semantic-textMuted hover:text-semantic-textPrimary disabled:opacity-30 cursor-pointer"
                              >
                                <ArrowDown className="w-3 h-3" />
                              </button>
                            </>
                          )}

                          {onEditItem && (
                            <button
                              type="button"
                              onClick={() => onEditItem(item, level)}
                              title={t('common.edit', 'تعديل')}
                              className="p-1 text-semantic-textSecondary hover:text-semantic-textPrimary cursor-pointer"
                            >
                              <Pencil className="w-3 h-3" />
                            </button>
                          )}

                          {onDeleteItem && (
                            <button
                              type="button"
                              onClick={() => onDeleteItem(item, level)}
                              title={t('common.delete', 'حذف')}
                              className="p-1 text-semantic-danger hover:opacity-80 cursor-pointer"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                      </div>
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
