/* src/components/Teachers/TeacherCard.jsx */
import React from 'react';
import { useTranslation } from 'react-i18next';
import { User, ChevronLeft, ChevronRight, Phone, Award } from 'lucide-react';
import { getStaffTitleLabel } from '@/constants/staffTitles';

export default function TeacherCard({ person, onClick }) {
  const { t, i18n } = useTranslation();
  const isRtl = i18n?.dir ? i18n.dir() === 'rtl' : true;

  const rawSpecialization = person?.specialization || person?.metadata?.selected_title || '';
  const specializationLabel = rawSpecialization ? getStaffTitleLabel(rawSpecialization, t) : '';
  const displayPhone = person?.phone ? person.phone.replace(/^EG/i, '+20 ') : '';
  const isArchived = Boolean(person?.is_archived);
  const isActive = !isArchived && person?.is_active !== false;

  const badgeLabel = isArchived
    ? t('common.archived', 'مؤرشف')
    : isActive
    ? t('common.active', 'نشط')
    : t('common.inactive', 'غير نشط');

  const badgeClass = isArchived
    ? 'bg-semantic-warning/15 text-semantic-warning border-semantic-warning/30'
    : isActive
    ? 'bg-semantic-successBg text-semantic-success border-semantic-successBorder/30'
    : 'bg-semantic-dangerBg text-semantic-danger border-semantic-danger/30';

  const ArrowIcon = isRtl ? ChevronLeft : ChevronRight;

  return (
    <div
      dir={isRtl ? 'rtl' : 'ltr'}
      onClick={() => onClick && onClick(person)}
      className="bg-semantic-surfaceCard border border-semantic-borderCard hover:border-semantic-actionPrimary/50 rounded-2xl p-3.5 sm:p-4 transition-all duration-200 cursor-pointer group hover:shadow-lg relative overflow-hidden text-start"
    >
      <div className="flex items-center justify-between gap-2.5 sm:gap-4">
        {/* معلومات المعلم الأساسية */}
        <div className="flex items-center gap-3 min-w-0 flex-1">
          {/* الحاوية الرمزية المطابقة تماماً للطالب */}
          <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-xl bg-semantic-surfaceInput border border-semantic-borderInput flex items-center justify-center text-semantic-textSecondary group-hover:border-semantic-actionPrimary/50 group-hover:text-semantic-actionPrimary transition-colors shrink-0 overflow-hidden">
            {person?.avatar_url ? (
              <img src={person.avatar_url} alt={person.name} className="w-full h-full object-cover" />
            ) : (
              <User className="w-5 h-5 sm:w-6 sm:h-6" />
            )}
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="font-bold text-semantic-textPrimary text-sm sm:text-base group-hover:text-semantic-actionPrimary transition-colors leading-tight m-0 truncate">
                <bdi>{person?.name}</bdi>
              </h3>
            </div>

            <div className="flex items-center gap-x-3 gap-y-1 text-xs text-semantic-textSecondary mt-1.5 flex-wrap">
              {specializationLabel && (
                <span className="flex items-center gap-1 text-semantic-textSecondary font-medium">
                  <Award className="w-3.5 h-3.5 shrink-0 text-semantic-actionPrimary" />
                  <span className="truncate"><bdi>{specializationLabel}</bdi></span>
                </span>
              )}

              {displayPhone && (
                <span className="flex items-center gap-1 font-mono text-[11px] text-semantic-textSecondary" dir="ltr">
                  <Phone className="w-3 h-3 shrink-0" />
                  <span><bdi dir="ltr">{displayPhone}</bdi></span>
                </span>
              )}
            </div>
          </div>
        </div>

        {/* شارة الحالة وسهم الانتقال المطابق للطالب */}
        <div className="flex items-center gap-2 shrink-0">
          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${badgeClass}`}>
            {badgeLabel}
          </span>

          <ArrowIcon className="w-4 h-4 text-semantic-textSecondary group-hover:text-semantic-actionPrimary transition-transform group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5" />
        </div>
      </div>
    </div>
  );
}
