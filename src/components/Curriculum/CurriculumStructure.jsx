import React, { useState, useMemo } from 'react';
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
  FilePlus2,
  HelpCircle,
  ClipboardCheck,
} from 'lucide-react';
import Card from '@/components/UI/Card';
import Btn from '@/components/UI/Btn';
import Badge from '@/components/UI/Badge';
import EmptyState from '@/components/UI/EmptyState';
import ConfirmModal from '@/components/UI/ConfirmModal';
import { toSafeText } from '@/hooks/useCurriculumManagement';
import {
  CURRICULUM_CONTENT_TYPE_OPTIONS,
  CURRICULUM_ITEM_TYPE_OPTIONS,
  mapOptionsWithTranslation,
} from '@/constants/curriculumOptions';

const ICON_BTN_STYLE = { padding: '6px 8px', minHeight: 32 };
const ITEM_ICON_BTN_STYLE = { padding: '4px 6px', minHeight: 28 };

export default function CurriculumStructure({
  levels = [],
  progressByItemId = {},
  isStudentView = false,
  onAddLevel,
  onRenameLevel,
  onDeleteLevel,
  onReorderLevel,
  onAddItem,
  onEditItem,
  onDeleteItem,
  onReorderItem,
  onSelectItem,
  onManageQuestions,
  onTakeQuiz,
  dir = 'rtl',
}) {
  const { t, i18n } = useTranslation();
  const currentLang = i18n?.language || 'ar';
  const isRtl = dir === 'rtl';
  const DirectionIcon = isRtl ? ChevronLeft : ChevronRight;

  const [pendingDelete, setPendingDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [expandedItems, setExpandedItems] = useState({});
  const [expandedLevels, setExpandedLevels] = useState({});

  const canManage = !isStudentView;
  const allowAddLevel = canManage && Boolean(onAddLevel);
  const allowRenameLevel = canManage && Boolean(onRenameLevel);
  const allowDeleteLevel = canManage && Boolean(onDeleteLevel);
  const allowReorderLevel = canManage && Boolean(onReorderLevel);
  const allowAddItem = canManage && Boolean(onAddItem);
  const allowEditItem = canManage && Boolean(onEditItem);
  const allowDeleteItem = canManage && Boolean(onDeleteItem);
  const allowReorderItem = canManage && Boolean(onReorderItem);
  const allowManageQuestions = canManage && Boolean(onManageQuestions);

  const toggleItemDetails = (itemId) => {
    setExpandedItems((prev) => ({
      ...prev,
      [itemId]: !prev[itemId],
    }));
  };

  const toggleLevelItems = (levelId, defaultOpen) => {
    setExpandedLevels((prev) => ({
      ...prev,
      [levelId]: prev[levelId] === undefined ? !defaultOpen : !prev[levelId],
    }));
  };

  const contentTypeMap = useMemo(() => {
    const map = {};
    mapOptionsWithTranslation(CURRICULUM_CONTENT_TYPE_OPTIONS, t).forEach((opt) => {
      map[opt.value] = opt.label;
    });
    return map;
  }, [t]);

  const itemTypeMap = useMemo(() => {
    const map = {};
    mapOptionsWithTranslation(CURRICULUM_ITEM_TYPE_OPTIONS, t).forEach((opt) => {
      map[opt.value] = opt.label;
    });
    return map;
  }, [t]);

  const handleConfirmDelete = async () => {
    if (!pendingDelete || deleting || !canManage) return;
    setDeleting(true);
    try {
      if (pendingDelete.kind === 'level' && onDeleteLevel) {
        await onDeleteLevel(pendingDelete.level);
      } else if (pendingDelete.kind === 'item' && onDeleteItem) {
        await onDeleteItem(pendingDelete.item, pendingDelete.level);
      }
      setPendingDelete(null);
    } finally {
      setDeleting(false);
    }
  };

  const getExpandArrowClass = (isOpen) => {
    if (!isOpen) return '';
    return isRtl ? '-rotate-90' : 'rotate-90';
  };

  return (
    <>
      <Card
        dir={dir}
        className="w-full font-cairo text-semantic-textPrimary p-3.5 sm:p-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-semantic-borderCard pb-3 mb-4">
          <div className="flex items-center gap-2 min-w-0">
            <BookOpen className="w-5 h-5 text-semantic-actionPrimary shrink-0" />
            <h3 className="font-bold text-sm sm:text-base text-semantic-textPrimary m-0 truncate">
              {t('curriculum.structure.title', 'مستويات ودروس المنهج')}
            </h3>
          </div>

          {allowAddLevel && (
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

        <div className="flex flex-col gap-3">
          {levels.length === 0 ? (
            <EmptyState
              title={t('curriculum.structure.emptyTitle', 'لا توجد مستويات بعد')}
              description={
                isStudentView
                  ? t(
                      'curriculum.structure.studentEmpty',
                      'لا توجد مستويات مضافة لهذا المنهج بعد.'
                    )
                  : t(
                      'curriculum.structure.empty',
                      'ابدأ بإضافة أول مستوى لتنظيم دروس هذا المنهج'
                    )
              }
              icon={Layers}
              actionText={
                allowAddLevel ? t('curriculum.structure.addLevel', 'إضافة مستوى') : undefined
              }
              onAction={allowAddLevel ? onAddLevel : undefined}
              isRtl={isRtl}
            />
          ) : (
            levels.map((level, levelIdx) => {
              const levelTitle =
                level.displayTitle ||
                level.level_name ||
                toSafeText(level.title, currentLang) ||
                t('curriculum.levels.untitled', 'مستوى بدون عنوان');

              const hasItems = Array.isArray(level.items) && level.items.length > 0;
              const itemsCount =
                level.items_count ?? (hasItems ? level.items.length : 0);
              const isLevelExpanded =
                expandedLevels[level.id] !== undefined
                  ? Boolean(expandedLevels[level.id])
                  : hasItems;

              const hasLevelActions =
                allowAddItem || allowReorderLevel || allowRenameLevel || allowDeleteLevel;

              return (
                <Card
                  key={level.id}
                  style={{
                    padding: 14,
                    background: 'var(--color-surface-input)',
                    boxShadow: 'none',
                  }}
                >
                  <div className="flex flex-col gap-3">
                    <div className="flex items-start justify-between gap-2.5">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="p-2 rounded-lg bg-semantic-successBg text-semantic-success border border-semantic-successBorder shrink-0">
                          <Layers className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <span className="block text-sm font-bold text-semantic-textPrimary break-words">
                            {levelTitle}
                          </span>
                          <span className="block text-xs text-semantic-textSecondary mt-0.5">
                            {t('curriculum.levels.studentsCount', 'الطلاب')}:{' '}
                            {level.students_count ?? 0}
                            {level.passing_score !== undefined && level.passing_score !== null
                              ? ` • ${t('curriculum.levels.passingScoreLabel', 'درجة النجاح')}: ${level.passing_score}%`
                              : ''}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <Badge
                          color="var(--color-text-secondary)"
                          className="whitespace-nowrap"
                        >
                          {itemsCount} {t('curriculum.structure.itemsCount', 'عناصر')}
                        </Badge>

                        <button
                          type="button"
                          onClick={() => toggleLevelItems(level.id, hasItems)}
                          aria-expanded={isLevelExpanded}
                          aria-label={t('curriculum.levels.toggleItems', 'عرض عناصر المستوى')}
                          title={t('curriculum.levels.toggleItems', 'عرض عناصر المستوى')}
                          className="p-1.5 rounded-lg bg-semantic-surfaceCard border border-semantic-borderCard text-semantic-textSecondary hover:text-semantic-actionPrimary transition-colors shrink-0 cursor-pointer"
                        >
                          <DirectionIcon
                            className={`w-3.5 h-3.5 transition-transform duration-200 ${getExpandArrowClass(
                              isLevelExpanded
                            )}`}
                          />
                        </button>
                      </div>
                    </div>

                    {hasLevelActions && (
                      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-semantic-borderCard">
                        {allowAddItem ? (
                          <Btn
                            type="button"
                            variant="secondary"
                            size="sm"
                            onClick={() => onAddItem(level)}
                            startIcon={<FilePlus2 className="w-3.5 h-3.5 shrink-0" />}
                            className="whitespace-nowrap"
                            style={ICON_BTN_STYLE}
                          >
                            {t('curriculum.items.add', 'إضافة عنصر')}
                          </Btn>
                        ) : (
                          <span />
                        )}

                        <div className="flex items-center gap-1.5 flex-wrap">
                          {allowReorderLevel && (
                            <>
                              <Btn
                                type="button"
                                variant="outline"
                                size="sm"
                                disabled={levelIdx === 0}
                                onClick={() => onReorderLevel(levelIdx, 'up')}
                                aria-label={t('common.moveUp', 'نقل لأعلى')}
                                title={t('common.moveUp', 'نقل لأعلى')}
                                style={ICON_BTN_STYLE}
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
                                style={ICON_BTN_STYLE}
                              >
                                <ArrowDown className="w-3.5 h-3.5" />
                              </Btn>
                            </>
                          )}

                          {allowRenameLevel && (
                            <Btn
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() => onRenameLevel(level)}
                              aria-label={t('common.rename', 'إعادة تسمية')}
                              title={t('common.rename', 'إعادة تسمية')}
                              style={ICON_BTN_STYLE}
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </Btn>
                          )}

                          {allowDeleteLevel && (
                            <Btn
                              type="button"
                              variant="danger"
                              size="sm"
                              onClick={() =>
                                setPendingDelete({
                                  kind: 'level',
                                  level,
                                  title: levelTitle,
                                })
                              }
                              aria-label={t('common.delete', 'حذف')}
                              title={t('common.delete', 'حذف')}
                              style={ICON_BTN_STYLE}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </Btn>
                          )}
                        </div>
                      </div>
                    )}
                  </div>

                  {isLevelExpanded && (
                    <>
                      {hasItems ? (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 mt-3">
                          {level.items.map((item, itemIdx) => {
                            const itemTitle =
                              item.displayTitle ||
                              toSafeText(item.title, currentLang) ||
                              t('curriculum.items.untitled', 'عنصر بدون عنوان');
                            const itemProg = progressByItemId?.[item.id];
                            const hasScore =
                              itemProg &&
                              itemProg.score !== null &&
                              itemProg.score !== undefined;
                            const isExpanded = Boolean(expandedItems[item.id]);

                            const detailRows = [];
                            const contentLabel =
                              contentTypeMap[item.content_type || 'quran'] ||
                              item.content_type;
                            const itemTypeLabel = itemTypeMap[item.item_type];

                            if (contentLabel) {
                              detailRows.push({
                                label: t('curriculum.items.contentType', 'نوع المحتوى'),
                                value: contentLabel,
                              });
                            }
                            if (itemTypeLabel) {
                              detailRows.push({
                                label: t('curriculum.items.type', 'التصنيف'),
                                value: itemTypeLabel,
                              });
                            }
                            if (item.surah_number) {
                              detailRows.push({
                                label: t('curriculum.items.surahNumber', 'السورة'),
                                value: String(item.surah_number),
                              });
                            }
                            if (item.from_ayah || item.to_ayah) {
                              detailRows.push({
                                label: t('curriculum.items.ayahs', 'الآيات'),
                                value: `${item.from_ayah || '—'} - ${item.to_ayah || '—'}`,
                              });
                            }
                            if (item.book_name) {
                              detailRows.push({
                                label: t('curriculum.items.bookName', 'الكتاب'),
                                value: item.book_name,
                              });
                            }
                            if (item.chapter_number) {
                              detailRows.push({
                                label: t('curriculum.items.chapterNumber', 'الباب'),
                                value: String(item.chapter_number),
                              });
                            }
                            if (item.from_page || item.to_page) {
                              detailRows.push({
                                label: t('curriculum.items.pages', 'الصفحات'),
                                value: `${item.from_page || '—'} - ${item.to_page || '—'}`,
                              });
                            }
                            if (item.estimated_duration) {
                              detailRows.push({
                                label: t('curriculum.items.duration', 'المدة المقدرة'),
                                value: `${item.estimated_duration} ${t(
                                  'common.minutesShort',
                                  'د'
                                )}`,
                              });
                            }

                            return (
                              <div
                                key={item.id}
                                className="p-3 rounded-xl bg-semantic-surfaceCard border border-semantic-borderCard hover:border-semantic-borderHover flex flex-col gap-2.5 transition-all"
                              >
                                <div className="flex items-center justify-between gap-2 min-w-0">
                                  <button
                                    type="button"
                                    onClick={() => onSelectItem && onSelectItem(item, level)}
                                    className="flex items-center gap-2 min-w-0 flex-1 text-start bg-transparent border-0 p-0 cursor-pointer group"
                                  >
                                    <span className="text-xs sm:text-sm font-bold text-semantic-textPrimary group-hover:text-semantic-actionPrimary transition-colors truncate">
                                      {itemTitle}
                                    </span>
                                    {hasScore && (
                                      <span className="text-[10px] font-bold font-mono px-2 py-0.5 rounded bg-semantic-surfaceInput border border-semantic-borderInput text-semantic-actionPrimary shrink-0">
                                        {itemProg.score}%
                                      </span>
                                    )}
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => toggleItemDetails(item.id)}
                                    aria-expanded={isExpanded}
                                    aria-label={t(
                                      'curriculum.items.toggleDetails',
                                      'تفاصيل العنصر'
                                    )}
                                    title={t(
                                      'curriculum.items.toggleDetails',
                                      'تفاصيل العنصر'
                                    )}
                                    className="p-1.5 rounded-lg bg-semantic-surfaceInput border border-semantic-borderInput text-semantic-textSecondary hover:text-semantic-actionPrimary transition-colors shrink-0 cursor-pointer"
                                  >
                                    <DirectionIcon
                                      className={`w-3.5 h-3.5 transition-transform duration-200 ${getExpandArrowClass(
                                        isExpanded
                                      )}`}
                                    />
                                  </button>
                                </div>

                                {isExpanded && (
                                  <div className="p-2.5 rounded-lg bg-semantic-surfaceInput border border-semantic-borderInput grid grid-cols-2 gap-2.5 text-[11px]">
                                    {detailRows.length > 0 ? (
                                      detailRows.map((row) => (
                                        <div key={row.label} className="min-w-0">
                                          <span className="block text-semantic-textMuted">
                                            {row.label}
                                          </span>
                                          <span className="block font-semibold text-semantic-textPrimary break-words leading-snug mt-0.5">
                                            {row.value}
                                          </span>
                                        </div>
                                      ))
                                    ) : (
                                      <span className="col-span-2 text-semantic-textMuted">
                                        {t(
                                          'curriculum.items.noExtraDetails',
                                          'لا توجد تفاصيل إضافية لهذا العنصر.'
                                        )}
                                      </span>
                                    )}
                                  </div>
                                )}

                                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-semantic-borderCard">
                                  <div className="flex items-center gap-1.5 flex-wrap">
                                    {allowManageQuestions && (
                                      <Btn
                                        type="button"
                                        variant="ghost"
                                        size="sm"
                                        onClick={() => onManageQuestions(item, level)}
                                        startIcon={
                                          <HelpCircle className="w-3.5 h-3.5 shrink-0" />
                                        }
                                        className="whitespace-nowrap"
                                        style={ITEM_ICON_BTN_STYLE}
                                      >
                                        {t('curriculum.questions.manageBtn', 'الأسئلة')} (
                                        {item.questions_count ?? 0})
                                      </Btn>
                                    )}

                                    {onTakeQuiz && (
                                      <Btn
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        onClick={() => onTakeQuiz(item, level)}
                                        startIcon={
                                          <ClipboardCheck className="w-3.5 h-3.5 shrink-0" />
                                        }
                                        className="whitespace-nowrap"
                                        style={ITEM_ICON_BTN_STYLE}
                                      >
                                        {t('curriculum.quiz.startBtn', 'حل الأسئلة')}
                                      </Btn>
                                    )}
                                  </div>

                                  <div className="flex items-center gap-1 flex-wrap">
                                    {allowReorderItem && (
                                      <>
                                        <Btn
                                          type="button"
                                          variant="ghost"
                                          size="sm"
                                          disabled={itemIdx === 0}
                                          onClick={() => onReorderItem(level, itemIdx, 'up')}
                                          aria-label={t('common.moveUp', 'نقل لأعلى')}
                                          title={t('common.moveUp', 'نقل لأعلى')}
                                          style={ITEM_ICON_BTN_STYLE}
                                        >
                                          <ArrowUp className="w-3.5 h-3.5" />
                                        </Btn>
                                        <Btn
                                          type="button"
                                          variant="ghost"
                                          size="sm"
                                          disabled={itemIdx === level.items.length - 1}
                                          onClick={() =>
                                            onReorderItem(level, itemIdx, 'down')
                                          }
                                          aria-label={t('common.moveDown', 'نقل لأسفل')}
                                          title={t('common.moveDown', 'نقل لأسفل')}
                                          style={ITEM_ICON_BTN_STYLE}
                                        >
                                          <ArrowDown className="w-3.5 h-3.5" />
                                        </Btn>
                                      </>
                                    )}

                                    {allowEditItem && (
                                      <Btn
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        onClick={() => onEditItem(item, level)}
                                        aria-label={t('common.edit', 'تعديل')}
                                        title={t('common.edit', 'تعديل')}
                                        style={ITEM_ICON_BTN_STYLE}
                                      >
                                        <Pencil className="w-3.5 h-3.5" />
                                      </Btn>
                                    )}

                                    {allowDeleteItem && (
                                      <Btn
                                        type="button"
                                        variant="danger"
                                        size="sm"
                                        onClick={() =>
                                          setPendingDelete({
                                            kind: 'item',
                                            item,
                                            level,
                                            title: itemTitle,
                                          })
                                        }
                                        aria-label={t('common.delete', 'حذف')}
                                        title={t('common.delete', 'حذف')}
                                        style={ITEM_ICON_BTN_STYLE}
                                      >
                                        <Trash2 className="w-3.5 h-3.5" />
                                      </Btn>
                                    )}
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      ) : (
                        <div className="mt-3 p-3 rounded-xl bg-semantic-surfaceCard border border-dashed border-semantic-borderCard text-center text-xs text-semantic-textMuted">
                          {isStudentView
                            ? t(
                                'curriculum.levels.studentEmptyItems',
                                'لا توجد عناصر مضافة في هذا المستوى بعد.'
                              )
                            : t(
                                'curriculum.levels.emptyItemsHint',
                                'لا توجد عناصر في هذا المستوى بعد؛ استخدم زر «إضافة عنصر» لإضافة أول درس.'
                              )}
                        </div>
                      )}
                    </>
                  )}
                </Card>
              );
            })
          )}
        </div>
      </Card>

      {canManage && (
        <ConfirmModal
          isOpen={Boolean(pendingDelete)}
          onClose={() => !deleting && setPendingDelete(null)}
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
                  'curriculum.levels.confirmDeleteCascade',
                  'هل أنت متأكد من حذف هذا المستوى؟ سيؤدي ذلك إلى حذف جميع العناصر والأسئلة وسجلات التقدم المرتبطة به.'
                )
              : t(
                  'curriculum.items.confirmDeleteCascade',
                  'هل أنت متأكد من حذف هذا العنصر؟ سيؤدي ذلك إلى حذف الأسئلة وسجلات التقدم المرتبطة به.'
                )
          }
          confirmText={t('common.delete', 'حذف')}
          cancelText={t('common.cancel', 'إلغاء')}
          t={t}
          lang={currentLang}
          isArabic={isRtl}
        />
      )}
    </>
  );
}
