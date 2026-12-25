/* src/components/Parents/ParentCardItem.jsx */
import React from 'react';
import { useTranslation } from 'react-i18next';
import {
  User,
  ChevronLeft,
  ChevronRight,
  Phone,
  Mail,
  Edit3,
  CheckCircle2,
  XCircle,
  Users
} from 'lucide-react';
import { formatName } from '@/utils/formatters';

export default function ParentCardItem({
  parent,
  childrenCount,
  onClick,
  onEdit,
  onToggleActive,
  readOnly = false,
  isRtl: propIsRtl
}) {
  const { t, i18n } = useTranslation();
  const currentLang = String(i18n?.language || 'ar').toLowerCase();
  const isRtl =
    typeof propIsRtl === 'boolean'
      ? propIsRtl
      : i18n?.dir
      ? i18n.dir() === 'rtl'
      : ['ar', 'ur'].some((lang) => currentLang.startsWith(lang));

  const parentName =
    typeof formatName === 'function'
      ? formatName(parent?.name || t('parents.unnamed', 'ولي أمر بدون اسم'))
      : parent?.name || t('parents.unnamed', 'ولي أمر بدون اسم');

  const isArchived = Boolean(parent?.is_archived);
  const isActive = !isArchived && parent?.is_active !== false;

  const badgeLabel = isArchived
    ? t('common.archived', 'مؤرشف')
    : isActive
    ? t('status_active', 'نشط')
    : t('status_inactive', 'غير نشط');

  const badgeClass = isArchived
    ? 'bg-semantic-warning/15 text-semantic-warning border-semantic-warning/30'
    : isActive
    ? 'bg-semantic-successBg text-semantic-success border-semantic-successBorder'
    : 'bg-semantic-dangerBg text-semantic-danger border-semantic-danger/40';

  const resolvedChildrenCount =
    typeof childrenCount === 'number'
      ? childrenCount
      : Array.isArray(parent?.students)
      ? parent.students.length
      : typeof parent?.children_count === 'number'
      ? parent.children_count
      : null;

  const ArrowIcon = isRtl ? ChevronLeft : ChevronRight;
  const dir = isRtl ? 'rtl' : 'ltr';

  return (
    <div
      dir={dir}
      onClick={() => onClick && onClick(parent)}
      className={`border rounded-2xl p-3.5 sm:p-4 transition-all duration-200 group hover:shadow-lg relative overflow-hidden text-start ${
        onClick ? 'cursor-pointer' : ''
      } ${
        isArchived
          ? 'bg-semantic-surfaceInput/30 border-semantic-borderCard/50 opacity-75'
          : 'bg-semantic-surfaceCard border-semantic-borderCard hover:border-semantic-actionPrimary/50'
      }`}
    >
      <div className="flex items-center justify-between gap-2.5 sm:gap-3.5">
        {/* معلومات ولي الأمر */}
        <div className="flex items-center gap-3 min-w-0 flex-1">
          <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-xl bg-semantic-surfaceInput border border-semantic-borderInput flex items-center justify-center text-semantic-textSecondary group-hover:border-semantic-actionPrimary/50 group-hover:text-semantic-actionPrimary transition-colors shrink-0">
            <User className="w-5 h-5 sm:w-6 sm:h-6" />
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="font-bold text-semantic-textPrimary text-sm sm:text-base group-hover:text-semantic-actionPrimary transition-colors leading-tight m-0 truncate">
                <bdi>{parentName}</bdi>
              </h3>
            </div>

            <div className="flex items-center gap-x-3 gap-y-1 text-xs text-semantic-textSecondary mt-1.5 flex-wrap">
              {parent?.phone && (
                <span
                  className="flex items-center gap-1 font-mono text-[11px] text-semantic-textSecondary"
                  dir="ltr"
                >
                  <Phone className="w-3 h-3 shrink-0 text-semantic-actionPrimary" />
                  <span>
                    <bdi dir="ltr">{parent.phone}</bdi>
                  </span>
                </span>
              )}

              <span className="flex items-center gap-1 text-[11px] text-semantic-textSecondary min-w-0">
                <Mail className="w-3 h-3 shrink-0 text-semantic-textMuted" />
                <span className="truncate">
                  {parent?.email || t('parents.no_email', 'غير مدخل')}
                </span>
              </span>

              {resolvedChildrenCount !== null && (
                <span className="flex items-center gap-1 text-[11px] font-medium text-semantic-actionPrimary">
                  <Users className="w-3 h-3 shrink-0" />
                  <span>
                    <bdi>{resolvedChildrenCount}</bdi>{' '}
                    {resolvedChildrenCount === 1
                      ? t('parents.child_unit', 'ابن')
                      : t('parents.children_plural', 'أبناء')}
                  </span>
                </span>
              )}
            </div>
          </div>
        </div>

        {/* شارة الحالة والأزرار والسهم */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${badgeClass}`}>
            {badgeLabel}
          </span>

          {!readOnly && onToggleActive && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onToggleActive(parent);
              }}
              className="p-1.5 rounded-lg text-semantic-textSecondary hover:text-semantic-textPrimary hover:bg-semantic-surfaceInput transition-colors cursor-pointer shrink-0 border border-transparent hover:border-semantic-borderInput"
              title={
                isActive ? t('common.disable', 'تعطيل') : t('common.enable', 'تفعيل')
              }
            >
              {isActive ? <XCircle className="w-3.5 h-3.5" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
            </button>
          )}

          {!readOnly && onEdit && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onEdit(parent);
              }}
              className="p-1.5 rounded-lg text-semantic-actionPrimary hover:bg-semantic-surfaceInput transition-colors cursor-pointer shrink-0 border border-transparent hover:border-semantic-borderInput"
              title={t('common.edit', 'تعديل')}
            >
              <Edit3 className="w-3.5 h-3.5" />
            </button>
          )}

          {onClick && (
            <ArrowIcon className="w-4 h-4 text-semantic-textSecondary group-hover:text-semantic-actionPrimary transition-transform group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5 shrink-0" />
          )}
        </div>
      </div>
    </div>
  );
}
