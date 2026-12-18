/* src/components/Halaqat/HalaqaCardItem.jsx */
import React from 'react';
import { useTranslation } from 'react-i18next';
import {
  BookOpen, ChevronLeft, ChevronRight, User, Clock,
  Edit3, Users, Layers
} from 'lucide-react';
import { getLocalizedContent } from './HalaqaConstants';
import { formatTimeRange } from '@/utils/formatters';
import {
  DEFAULT_TIMEZONE,
  getBrowserTimezone,
  normalizeTimeFormat,
  formatConvertedSlotRange
} from '@/utils/timeUtils';
import { getDaysOptions, normalizeDayValue } from '@/constants/days';
import StatusToggle from '@/components/UI/StatusToggle';

export default function HalaqaCardItem({
  halaqa,
  teachers = [],
  fromTimezone,
  toTimezone,
  timeFormat = '12h',
  getLocalizedText,
  onSelectHalaqa,
  onEdit,
  onToggleArchive,
  onNavigateToAttendance
}) {
  const { t, i18n } = useTranslation();
  const currentLang = i18n?.language || 'ar';
  const isRtl = ['ar', 'ur'].some((lang) => String(currentLang).toLowerCase().startsWith(lang));

  const halaqaName =
    getLocalizedContent(halaqa?.name, currentLang, getLocalizedText) || halaqa?.name_text;

  const rawCurriculumTitle =
    halaqa?.curricula?.title ?? halaqa?.curriculum?.title ?? halaqa?.curriculum_title ?? '';
  const curriculumName =
    getLocalizedContent(rawCurriculumTitle, currentLang, getLocalizedText) ||
    (typeof rawCurriculumTitle === 'string' ? rawCurriculumTitle : '');

  const audienceLabel =
    typeof halaqa?.target_audience === 'string' ? halaqa.target_audience.trim() : '';
  const trackLabel =
    typeof halaqa?.educational_track === 'string' ? halaqa.educational_track.trim() : '';

  // جلب اسم المعلم
  const rawTeacher = halaqa?.teacher || halaqa?.teacher_name || halaqa?.teacher_id;
  let teacherName = '';

  if (typeof rawTeacher === 'object' && rawTeacher !== null) {
    teacherName =
      getLocalizedContent(rawTeacher.name || rawTeacher.full_name, currentLang, getLocalizedText) ||
      rawTeacher.email;
  } else if (typeof rawTeacher === 'string') {
    teacherName = rawTeacher;
  }

  if (!teacherName && halaqa?.teacher_id && Array.isArray(teachers)) {
    const foundTeacher = teachers.find((item) => String(item.id) === String(halaqa.teacher_id));
    if (foundTeacher) {
      teacherName =
        getLocalizedContent(
          foundTeacher.name || foundTeacher.full_name,
          currentLang,
          getLocalizedText
        ) || foundTeacher.email;
    }
  }
  if (typeof teacherName !== 'string') {
    teacherName = getLocalizedContent(teacherName, currentLang, getLocalizedText) || '';
  }

  const effectiveFromTz =
    fromTimezone || halaqa?.timezone || halaqa?.academy_timezone || DEFAULT_TIMEZONE;
  const effectiveToTz = toTimezone || getBrowserTimezone(effectiveFromTz);
  const effectiveFormat = normalizeTimeFormat(timeFormat, '12h');

  let startTimeLabel = '';
  let endTimeLabel = '';
  let fallbackTimeRange = '';
  let dayShift = 0;
  let endDayShift = 0;

  if (halaqa?.start_time && halaqa?.end_time) {
    const converted = formatConvertedSlotRange({
      startTime: halaqa.start_time,
      endTime: halaqa.end_time,
      fromTimezone: effectiveFromTz,
      toTimezone: effectiveToTz,
      timeFormat: effectiveFormat,
      lang: currentLang
    });

    if (converted?.startFormatted && converted?.endFormatted) {
      startTimeLabel = converted.startFormatted;
      endTimeLabel = converted.endFormatted;
      dayShift = converted.dayShift || 0;
      endDayShift = converted.endDayShift ?? dayShift;
    }
  }

  if (!startTimeLabel || !endTimeLabel) {
    fallbackTimeRange = formatTimeRange(halaqa?.start_time, halaqa?.end_time, currentLang);
  }

  const isArchived = Boolean(halaqa?.is_archived);
  const ArrowIcon = isRtl ? ChevronLeft : ChevronRight;

  // تنسيق وتوحيد أيام الانعقاد باستخدام الدالة المعيارية وإزالة أي تكرار نهائياً
  const formatDays = (daysArray) => {
    if (!Array.isArray(daysArray) || daysArray.length === 0) return null;
    const daysOptions = getDaysOptions(t);

    const uniqueNormalizedDays = Array.from(new Set(daysArray.map(normalizeDayValue))).filter(
      Boolean
    );

    return uniqueNormalizedDays
      .map((dayVal) => {
        const found = daysOptions.find(
          (d) => (d?.value || '').toLowerCase() === String(dayVal).toLowerCase()
        );
        return found ? found.label : dayVal;
      })
      .filter(Boolean)
      .join(isRtl ? '، ' : ', ');
  };

  const formattedDays = formatDays(halaqa?.days_of_week);

  // احتساب عدد الطلاب الفعلي بدقة من مصفوفة الطلاب المباشرة أو الاحتياطية
  const getStudentsCount = () => {
    if (Array.isArray(halaqa?.students)) {
      return halaqa.students.filter(
        (student) => !student.status || student.status === 'active' || student.status === 'Active'
      ).length;
    }
    if (Array.isArray(halaqa?.student_halaqas)) {
      return halaqa.student_halaqas.filter((item) => !item.status || item.status === 'active')
        .length;
    }
    if (typeof halaqa?.students_count === 'number') return halaqa.students_count;
    if (typeof halaqa?.student_count === 'number') return halaqa.student_count;

    return 0;
  };

  const studentsCount = getStudentsCount();
  const maxStudents = halaqa?.max_students || 15;

  const handleCardClick = () => {
    if (onNavigateToAttendance) {
      onNavigateToAttendance(halaqa?.id, { isArchived });
    } else if (onSelectHalaqa) {
      onSelectHalaqa(halaqa);
    }
  };

  const hasTimeRange = Boolean((startTimeLabel && endTimeLabel) || fallbackTimeRange);
  const hasTimeData = Boolean(formattedDays || hasTimeRange);

  const dayShiftLabel =
    dayShift > 0
      ? t('timezones.nextDayLabel', 'اليوم التالي')
      : dayShift < 0
      ? t('timezones.prevDayLabel', 'اليوم السابق')
      : '';

  const spanShiftLabel =
    endDayShift > dayShift
      ? t('timezones.endsNextDayLabel', 'ينتهي اليوم التالي')
      : endDayShift < dayShift
      ? t('timezones.endsPrevDayLabel', 'ينتهي اليوم السابق')
      : '';

  return (
    <div
      onClick={handleCardClick}
      className={`border rounded-2xl p-3.5 sm:p-4 transition-all duration-200 cursor-pointer group hover:shadow-lg relative overflow-hidden flex flex-col justify-between gap-3 text-start ${
        isArchived
          ? 'bg-semantic-surfaceInput/30 border-semantic-borderCard/40 opacity-60 hover:opacity-90 grayscale-[15%]'
          : 'bg-semantic-surfaceCard border-semantic-borderCard hover:border-semantic-actionPrimary/50 shadow-sm'
      }`}
      dir={isRtl ? 'rtl' : 'ltr'}
    >
      {/* 1. السطر العلوي: اسم الحلقة + زر التبديل الموحد + زر التعديل */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          <div
            className={`w-9 h-9 sm:w-10 sm:h-10 rounded-xl border flex items-center justify-center shrink-0 transition-colors ${
              isArchived
                ? 'bg-semantic-surfaceInput/50 border-semantic-borderCard/50 text-semantic-textMuted'
                : 'bg-semantic-surfaceInput border-semantic-borderInput text-semantic-actionPrimary group-hover:border-semantic-actionPrimary/50'
            }`}
          >
            <BookOpen className="w-4 h-4 sm:w-5 sm:h-5" />
          </div>

          <div className="min-w-0 flex-1">
            <h3
              className={`font-extrabold text-sm sm:text-base transition-colors leading-snug m-0 truncate text-start ${
                isArchived
                  ? 'text-semantic-textMuted'
                  : 'text-semantic-textPrimary group-hover:text-semantic-actionPrimary'
              }`}
            >
              {halaqaName || t('unnamedHalaqa', 'حلقة بدون اسم')}
            </h3>
          </div>
        </div>

        {/* الحاوية الجانبية لأزرار التحكم */}
        <div className="flex items-center gap-2 shrink-0">
          {onToggleArchive && (
            <StatusToggle
              checked={!isArchived}
              onChange={() => onToggleArchive(halaqa)}
              activeLabel={t('activeSession', 'نشطة')}
              inactiveLabel={t('archived', 'مؤرشفة')}
            />
          )}

          {onEdit && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onEdit(halaqa);
              }}
              className="p-1.5 rounded-lg text-semantic-textMuted hover:text-semantic-actionPrimary hover:bg-semantic-surfaceInput transition-colors cursor-pointer shrink-0 border border-transparent hover:border-semantic-borderInput"
              title={t('common.edit', 'تعديل الحلقة')}
            >
              <Edit3 className="w-3.5 h-3.5" />
            </button>
          )}

          <ArrowIcon className="w-4 h-4 text-semantic-textSecondary group-hover:text-semantic-actionPrimary transition-transform group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5 shrink-0" />
        </div>
      </div>

      {/* 2. السطر الأوسط: اسم المعلم + عدد الطلاب */}
      <div className="flex items-center justify-between gap-2 text-xs border-t border-semantic-borderInput/40 pt-2.5">
        <div className="flex items-center gap-1.5 min-w-0 flex-1">
          <User className="w-3.5 h-3.5 shrink-0 text-semantic-actionPrimary" />
          <span className="font-semibold text-semantic-textSecondary truncate">
            {teacherName || (
              <span className="text-amber-500/90 font-normal">{t('unassigned', 'بدون معلم')}</span>
            )}
          </span>
        </div>

        <div className="flex items-center gap-1 text-[11px] font-bold text-semantic-textMuted bg-semantic-surfaceInput/60 px-2 py-0.5 rounded-lg border border-semantic-borderInput/50 shrink-0">
          <Users className="w-3 h-3 shrink-0 text-semantic-actionPrimary" />
          <span>
            <bdi>{studentsCount}</bdi>/<bdi>{maxStudents}</bdi>{' '}
            {studentsCount === 1 ? t('students_unit', 'طالب') : t('students_plural', 'طلاب')}
          </span>
        </div>
      </div>

      {/* شارات المنهج والفئة والمسار (تظهر فقط لو متوفرة) */}
      {(curriculumName || audienceLabel || trackLabel) && (
        <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
          {curriculumName && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-semantic-actionPrimary/10 text-semantic-actionPrimary border border-semantic-actionPrimary/20 font-semibold truncate max-w-full">
              <Layers className="w-3 h-3 shrink-0" />
              <span className="truncate">{curriculumName}</span>
            </span>
          )}
          {audienceLabel && (
            <span className="px-2 py-0.5 rounded-lg bg-semantic-surfaceInput/70 text-semantic-textSecondary border border-semantic-borderInput/50 font-medium">
              {audienceLabel}
            </span>
          )}
          {trackLabel && (
            <span className="px-2 py-0.5 rounded-lg bg-semantic-surfaceInput/70 text-semantic-textSecondary border border-semantic-borderInput/50 font-medium">
              {trackLabel}
            </span>
          )}
        </div>
      )}

      {/* 3. السطر السفلي: الأيام والأوقات */}
      {hasTimeData && (
        <div className="flex items-center gap-1.5 text-[11px] text-semantic-textMuted bg-semantic-surfaceInput/30 p-2 rounded-xl border border-semantic-borderInput/30 mt-0.5">
          <Clock className="w-3 h-3 shrink-0 text-semantic-actionPrimary/80" />
          <div className="flex flex-wrap items-center gap-1.5 flex-1 text-start min-w-0">
            {formattedDays && (
              <span className="font-medium text-semantic-textSecondary">{formattedDays}</span>
            )}
            {formattedDays && hasTimeRange && <span className="opacity-40">•</span>}
            {startTimeLabel && endTimeLabel ? (
              <span dir="ltr" className="inline-flex items-center gap-1 font-semibold text-semantic-textPrimary">
                <bdi>{startTimeLabel}</bdi>
                <span>-</span>
                <bdi>{endTimeLabel}</bdi>
              </span>
            ) : (
              fallbackTimeRange && <bdi>{fallbackTimeRange}</bdi>
            )}
            {dayShiftLabel && (
              <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-semantic-actionPrimary/15 text-semantic-actionPrimary">
                {dayShiftLabel}
              </span>
            )}
            {spanShiftLabel && (
              <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-semantic-surfaceInput text-semantic-textSecondary">
                {spanShiftLabel}
              </span>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
