/* src/components/Teachers/TeacherProfile.jsx */
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  ArrowRight,
  ArrowLeft,
  Edit,
  Trash2,
  Archive,
  ArchiveRestore,
  BookOpen,
  Calendar,
  Award,
  Globe,
  Clock,
  Star,
  UserCheck,
  UserX
} from 'lucide-react';
import { getStaffTitleLabel } from '@/constants/staffTitles';
import TeacherAvailabilityManager from './TeacherAvailabilityManager';

export default function TeacherProfile({
  teacher,
  academyId,
  onBack,
  onEdit,
  onDelete,
  onArchive
}) {
  const { t, i18n } = useTranslation();
  const isRtl = i18n?.dir ? i18n.dir() === 'rtl' : true;
  const [activeTab, setActiveTab] = useState('overview');

  if (!teacher) return null;

  const BackIcon = isRtl ? ArrowRight : ArrowLeft;
  const rawSpecialization = teacher?.specialization || teacher?.metadata?.selected_title || '';
  const specializationLabel = rawSpecialization
    ? getStaffTitleLabel(rawSpecialization, t)
    : t('common.unspecified', 'غير محدد');

  const teachingModeLabel =
    teacher?.teaching_mode === 'online'
      ? t('teachers.modeOnline', 'أونلاين')
      : teacher?.teaching_mode || t('common.unspecified', 'غير محدد');

  const isArchived = Boolean(teacher?.is_archived);
  const isActive = !isArchived && teacher?.is_active !== false;

  return (
    <div
      dir={isRtl ? 'rtl' : 'ltr'}
      className="space-y-6 text-semantic-textPrimary text-start"
    >
      {/* الشريط العلوي */}
      <div className="bg-semantic-surfaceCard border border-semantic-borderCard rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-md">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onBack}
            className="p-2 bg-semantic-surfaceInput hover:bg-semantic-borderInput/50 text-semantic-textSecondary hover:text-semantic-textPrimary rounded-xl transition-colors flex items-center gap-1.5 text-xs sm:text-sm font-medium border border-semantic-borderCard shrink-0 cursor-pointer"
          >
            <BackIcon className="w-4 h-4 sm:w-5 sm:h-5" />
            <span>{t('common.back', 'رجوع')}</span>
          </button>

          <div className="min-w-0">
            <h1 className="text-lg sm:text-xl font-bold text-semantic-textPrimary truncate">
              <bdi>{teacher?.name}</bdi>
            </h1>
            <p className="text-xs text-semantic-textSecondary mt-0.5">
              {t('teachers.profileSubtitle', 'الملف الشخصي للمعلم')}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {onEdit && (
            <button
              type="button"
              onClick={() => onEdit(teacher)}
              className="px-3 py-2 bg-semantic-warning/10 hover:bg-semantic-warning/20 text-semantic-warning border border-semantic-warning/20 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer"
            >
              <Edit className="w-4 h-4" />
              <span>{t('common.edit', 'تعديل')}</span>
            </button>
          )}

          {onArchive && (
            <button
              type="button"
              onClick={() => onArchive(teacher)}
              className={`px-3 py-2 border rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                isArchived
                  ? 'bg-semantic-success/10 hover:bg-semantic-success/20 text-semantic-success border-semantic-success/20'
                  : 'bg-semantic-actionPrimary/10 hover:bg-semantic-actionPrimary/20 text-semantic-actionPrimary border-semantic-actionPrimary/20'
              }`}
            >
              {isArchived ? (
                <>
                  <ArchiveRestore className="w-4 h-4" />
                  <span>{t('teachers.unarchive', 'إلغاء الأرشفة')}</span>
                </>
              ) : (
                <>
                  <Archive className="w-4 h-4" />
                  <span>{t('teachers.archive', 'أرشفة')}</span>
                </>
              )}
            </button>
          )}

          {onDelete && (
            <button
              type="button"
              onClick={() => onDelete(teacher.id)}
              className="px-3 py-2 bg-semantic-error/10 hover:bg-semantic-error/20 text-semantic-error border border-semantic-error/20 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
              <span>{t('common.delete', 'حذف')}</span>
            </button>
          )}
        </div>
      </div>

      {/* التبويبات */}
      <div className="flex items-center gap-2 border-b border-semantic-borderCard pb-2 flex-wrap">
        <button
          type="button"
          onClick={() => setActiveTab('overview')}
          className={`px-4 py-2 text-xs sm:text-sm font-medium rounded-xl transition-all flex items-center gap-2 cursor-pointer ${
            activeTab === 'overview'
              ? 'bg-semantic-actionPrimary text-white shadow-md font-bold'
              : 'text-semantic-textSecondary hover:bg-semantic-surfaceCard hover:text-semantic-textPrimary'
          }`}
        >
          <BookOpen className="w-4 h-4" />
          <span>{t('teachers.tabOverview', 'نظرة عامة')}</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('availability')}
          className={`px-4 py-2 text-xs sm:text-sm font-medium rounded-xl transition-all flex items-center gap-2 cursor-pointer ${
            activeTab === 'availability'
              ? 'bg-semantic-actionPrimary text-white shadow-md font-bold'
              : 'text-semantic-textSecondary hover:bg-semantic-surfaceCard hover:text-semantic-textPrimary'
          }`}
        >
          <Calendar className="w-4 h-4" />
          <span>{t('teachers.availabilityShortTitle', 'مواعيد المعلم')}</span>
        </button>
      </div>

      {/* محتوى تبويب نظرة عامة */}
      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
          <div className="bg-semantic-surfaceCard border border-semantic-borderCard rounded-2xl p-4 sm:p-5 space-y-3 shadow-sm">
            <h3 className="text-sm font-bold text-semantic-textPrimary border-b border-semantic-borderCard pb-2 flex items-center gap-2">
              <Award className="w-4 h-4 text-semantic-actionPrimary" />
              <span>{t('teachers.academicInfo', 'البيانات المهنية')}</span>
            </h3>

            <div className="space-y-3 text-sm">
              <div>
                <span className="text-semantic-textSecondary block text-xs">
                  {t('teachers.specialization', 'التخصص')}
                </span>
                <span className="text-semantic-textPrimary font-medium">
                  <bdi>{specializationLabel}</bdi>
                </span>
              </div>

              <div>
                <span className="text-semantic-textSecondary block text-xs">
                  {t('teachers.teachingMode', 'نظام التدريس')}
                </span>
                <span className="text-semantic-textPrimary font-medium">
                  <bdi>{teachingModeLabel}</bdi>
                </span>
              </div>

              <div>
                <span className="text-semantic-textSecondary block text-xs">
                  {t('teachers.rating', 'التقييم')}
                </span>
                <span className="inline-flex items-center gap-1 text-semantic-textPrimary font-medium">
                  <Star className="w-3.5 h-3.5 text-semantic-warning" />
                  <bdi>{teacher?.rating ?? t('common.unspecified', 'غير محدد')}</bdi>
                </span>
              </div>

              <div>
                <span className="text-semantic-textSecondary block text-xs">
                  {t('teachers.status', 'الحالة')}
                </span>
                <span className="inline-block mt-1">
                  {isArchived ? (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-semantic-warning/10 text-semantic-warning border border-semantic-warning/20">
                      <Archive className="w-3 h-3" />
                      <span>{t('common.archived', 'مؤرشف')}</span>
                    </span>
                  ) : isActive ? (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-semantic-successBg text-semantic-success border border-semantic-successBorder/30">
                      <UserCheck className="w-3 h-3" />
                      <span>{t('common.active', 'نشط')}</span>
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-semantic-dangerBg text-semantic-danger border border-semantic-danger/30">
                      <UserX className="w-3 h-3" />
                      <span>{t('common.inactive', 'غير نشط')}</span>
                    </span>
                  )}
                </span>
              </div>
            </div>
          </div>

          <div className="bg-semantic-surfaceCard border border-semantic-borderCard rounded-2xl p-4 sm:p-5 space-y-3 shadow-sm">
            <h3 className="text-sm font-bold text-semantic-textPrimary border-b border-semantic-borderCard pb-2 flex items-center gap-2">
              <Globe className="w-4 h-4 text-semantic-actionPrimary" />
              <span>{t('teachers.locationInfo', 'الموقع والتوقيت')}</span>
            </h3>

            <div className="space-y-3 text-sm">
              <div>
                <span className="text-semantic-textSecondary block text-xs">
                  {t('teachers.country', 'الدولة')}
                </span>
                <span className="text-semantic-textPrimary font-medium">
                  <bdi>{teacher?.country || t('common.unspecified', 'غير محدد')}</bdi>
                </span>
              </div>

              <div>
                <span className="text-semantic-textSecondary block text-xs">
                  {t('teachers.timezone', 'المنطقة الزمنية')}
                </span>
                <span className="inline-flex items-center gap-1 text-semantic-textPrimary font-medium">
                  <Clock className="w-3.5 h-3.5 text-semantic-textSecondary" />
                  <bdi>{teacher?.timezone || t('common.unspecified', 'غير محدد')}</bdi>
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* محتوى تبويب مواعيد التوفر */}
      {activeTab === 'availability' && (
        <div className="bg-semantic-surfaceCard border border-semantic-borderCard rounded-2xl p-4 sm:p-5 shadow-sm">
          <TeacherAvailabilityManager
            academyId={academyId}
            teacherId={teacher.id}
            teacherName={teacher.name || ''}
          />
        </div>
      )}
    </div>
  );
}
