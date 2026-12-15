import React, { useState } from 'react';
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
import Card from '@/components/UI/Card';
import Btn from '@/components/UI/Btn';
import Badge from '@/components/UI/Badge';
import EmptyState from '@/components/UI/EmptyState';
import ConfirmModal from '@/components/UI/ConfirmModal';
import { toSafeText } from '@/hooks/useCurriculumManagement';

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
  const { t, i18n } = useTranslation();
  const currentLang = i18n?.language || 'ar';
  const isRtl = dir === 'rtl';
  const DirectionIcon = isRtl ? ChevronLeft : ChevronRight;

  const [pendingDelete, setPendingDelete] = useState(null);

  const handleConfirmDelete = async () => {
    if (!pendingDelete) return;
    if (pendingDelete.kind === 'level' && onDeleteLevel) {
      await onDeleteLevel(pendingDelete.level);
    } else if (pendingDelete.kind === 'item' && onDeleteItem) {
      await onDeleteItem(pendingDelete.item, pendingDelete.level);
    }
    setPendingDelete(null);
  };

  return (
    <>
      <Card
        dir={dir}
        className="w-full font-cairo text-semantic-textPrimary"
        style={{ padding: isRtl ? '16px' : '16px' }}
      >
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-semantic-borderCard pb-3 mb-4">
          <div className="flex items-center gap-2 min-w-0">
            <BookOpen className="w-5 h-5 text-semantic-actionPrimary shrink-0" />
            <h3 className="font-bold text-sm sm:text-base text-semantic-textPrimary m-0 truncate">
              {t('curriculum.structure.title', 'هيكل المناهج ومستويات الحفظ')}
            </h3>
          </div>

          {onAddLevel && (
            <Btn
              type="button"
              variant="secondary"
              size="sm"
              onClick={onAddLevel}
              startIcon={<Plus className="w-4 h-4 shrink-0" />}
              className="whitespace-nowrap"
            >
              {t('curriculum.structure.addLevel', 'إضافة مستوى')}
            </Btn>
          )}
        </div>

        {/* Levels List */}
        <div className="flex flex-col gap-3">
          {levels.length === 0 ? (
            <EmptyState
              title={t('curriculum.structure.emptyTitle', 'لا توجد مستويات مسجلة')}
              description={t(
                'curriculum.structure.empty',
                'لا توجد مستويات منهجية مسجلة لهذا المنهج'
              )}
              icon={Layers}
              actionText={
                onAddLevel
                  ? t('curriculum.structure.addLevel', 'إضافة مستوى')
                  : undefined
              }
              onAction={onAddLevel}
              isRtl={isRtl}
            />
          ) : (
            levels.map((level, levelIdx) => {
              const levelTitle =
                level.displayTitle ||
                level.level_name ||
                toSafeText(level.title, currentLang) ||
                t('curriculum.levels.untitled', 'مستوى بدون عنوان');

              const itemsCount =
                level.items_count ?? (Array.isArray(level.items) ? level.items.length : 0);

              return (
                <Card
                  key={level.id}
                  style={{
                    padding: 14,
                    background: 'var(--color-surface-input)',
                    boxShadow: 'none'
                  }}
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="p-2 rounded-lg bg-semantic-successBg text-semantic-success border border-semantic-successBorder shrink-0">
                        <Layers className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <span className="block text-sm font-bold text-semantic-textPrimary truncate">
                          {levelTitle}
                        </span>
                        {level.passing_score !== undefined && level.passing_score !== null && (
                          <span className="block text-[11px] text-semantic-textSecondary font-mono">
                            {t('curriculum.levels.passingScore', 'درجة النجاح (%)')}: {level.passing_score}%
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 flex-wrap">
                      <Badge
                        color="var(--color-text-secondary)"
                        className="font-mono whitespace-nowrap"
                      >
                        {itemsCount} {t('curriculum.structure.itemsCount', 'عناصر')}
                      </Badge>

                      {onReorderLevel && (
                        <>
                          <Btn
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={levelIdx === 0}
                            onClick={() => onReorderLevel(levelIdx, 'up')}
                            aria-label={t('common.moveUp', 'نقل لأعلى')}
                            title={t('common.moveUp', 'نقل لأعلى')}
                            style={{ padding: '6px 8px', minHeight: 34 }}
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </Btn>
                          <Btn
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={levelIdx === levels.length - 1}
                            onClick={() => onReorderLevel(levelIdx, 'down')}
                            aria-label={t('common.moveDown', 'نقل لأسفل')}
                            title={t('common.moveDown', 'نقل لأسفل')}
                            style={{ padding: '6px 8px', minHeight: 34 }}
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </Btn>
                        </>
                      )}

                      {onAddItem && (
                        <Btn
                          type="button"
                          variant="secondary"
                          size="sm"
                          onClick={() => onAddItem(level)}
                          aria-label={t('curriculum.items.add', 'إضافة عنصر')}
                          title={t('curriculum.items.add', 'إضافة عنصر')}
                          style={{ padding: '6px 8px', minHeight: 34 }}
                        >
                          <FilePlus2 className="w-3.5 h-3.5" />
                        </Btn>
                      )}

                      {onRenameLevel && (
                        <Btn
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => onRenameLevel(level)}
                          aria-label={t('common.rename', 'إعادة تسمية')}
                          title={t('common.rename', 'إعادة تسمية')}
                          style={{ padding: '6px 8px', minHeight: 34 }}
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </Btn>
                      )}

                      {onDeleteLevel && (
                        <Btn
                          type="button"
                          variant="danger"
                          size="sm"
                          onClick={() =>
                            setPendingDelete({
                              kind: 'level',
                              level,
                              title: levelTitle
                            })
                          }
                          aria-label={t('common.delete', 'حذف')}
                          title={t('common.delete', 'حذف')}
                          style={{ padding: '6px 8px', minHeight: 34 }}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </Btn>
                      )}
                    </div>
                  </div>

                  {/* Items Grid */}
                  {Array.isArray(level.items) && level.items.length > 0 && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2 mt-3">
                      {level.items.map((item, itemIdx) => {
                        const itemTitle =
                          item.displayTitle ||
                          toSafeText(item.title, currentLang) ||
                          t('curriculum.items.untitled', 'عنصر بدون عنوان');

                        return (
                          <div
                            key={item.id}
                            className="p-2.5 rounded-xl bg-semantic-surfaceCard border border-semantic-borderCard hover:border-semantic-borderHover flex items-center justify-between gap-2 transition-all group"
                          >
                            <button
                              type="button"
                              onClick={() => onSelectItem && onSelectItem(item, level)}
                              className="flex-1 min-w-0 flex items-center justify-between gap-2 text-start cursor-pointer bg-transparent border-0 p-0"
                            >
                              <div className="min-w-0 flex-1">
                                <span className="block text-xs font-semibold text-semantic-textSecondary group-hover:text-semantic-textPrimary transition-colors truncate">
                                  {itemTitle}
                                </span>
                                <span className="block text-[10px] text-semantic-textMuted font-mono truncate">
                                  {item.content_type || 'quran'}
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
                                  <Btn
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    disabled={itemIdx === 0}
                                    onClick={() => onReorderItem(level, itemIdx, 'up')}
                                    aria-label={t('common.moveUp', 'نقل لأعلى')}
                                    title={t('common.moveUp', 'نقل لأعلى')}
                                    style={{ padding: '4px 6px', minHeight: 30 }}
                                  >
                                    <ArrowUp className="w-3 h-3" />
                                  </Btn>
                                  <Btn
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    disabled={itemIdx === level.items.length - 1}
                                    onClick={() => onReorderItem(level, itemIdx, 'down')}
                                    aria-label={t('common.moveDown', 'نقل لأسفل')}
                                    title={t('common.moveDown', 'نقل لأسفل')}
                                    style={{ padding: '4px 6px', minHeight: 30 }}
                                  >
                                    <ArrowDown className="w-3 h-3" />
                                  </Btn>
                                </>
                              )}

                              {onEditItem && (
                                <Btn
                                  type="button"
                                  variant="outline"
                                  size="sm"
                                  onClick={() => onEditItem(item, level)}
                                  aria-label={t('common.edit', 'تعديل')}
                                  title={t('common.edit', 'تعديل')}
                                  style={{ padding: '4px 6px', minHeight: 30 }}
                                >
                                  <Pencil className="w-3 h-3" />
                                </Btn>
                              )}

                              {onDeleteItem && (
                                <Btn
                                  type="button"
                                  variant="danger"
                                  size="sm"
                                  onClick={() =>
                                    setPendingDelete({
                                      kind: 'item',
                                      item,
                                      level,
                                      title: itemTitle
                                    })
                                  }
                                  aria-label={t('common.delete', 'حذف')}
                                  title={t('common.delete', 'حذف')}
                                  style={{ padding: '4px 6px', minHeight: 30 }}
                                >
                                  <Trash2 className="w-3 h-3" />
                                </Btn>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </Card>
              );
            })
          )}
        </div>
      </Card>

      <ConfirmModal
        isOpen={Boolean(pendingDelete)}
        onClose={() => setPendingDelete(null)}
        onConfirm={handleConfirmDelete}
        variant="danger"
        title={
          pendingDelete?.kind === 'level'
            ? t('curriculum.levels.deleteTitle', 'حذف المستوى')
            : t('curriculum.items.deleteTitle', 'حذف العنصر')
        }
        message={
          pendingDelete?.kind === 'level'
            ? t(
                'curriculum.levels.confirmDelete',
                'هل أنت متأكد من حذف هذا المستوى وجميع العناصر التابعة له؟'
              )
            : t(
                'curriculum.items.confirmDelete',
                'هل أنت متأكد من حذف هذا العنصر من المنهج؟'
              )
        }
        confirmText={t('common.delete', 'حذف')}
        cancelText={t('common.cancel', 'إلغاء')}
        t={t}
        lang={currentLang}
        isArabic={isRtl}
      />
    </>
  );
}
