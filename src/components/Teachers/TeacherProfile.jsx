/* src/components/Teachers/TeacherProfile.jsx */
import React, { useState, useMemo } from 'react';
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
  UserX,
  Phone,
  Mail,
  Briefcase,
  Users,
  Layers,
  FileText
} from 'lucide-react';
import { getStaffTitleLabel } from '@/constants/staffTitles';
import { getIjazatOptions } from '@/constants/ijazat';
import TeacherAvailabilityManager from './TeacherAvailabilityManager';

export default function TeacherProfile({
  teacher,
  academyId,
  onBack,
  onEdit,
  onDelete,
  onArchive,
  onToggleStatus
}) {
  const { t, i18n } = useTranslation();
  const currentLang = String(i18n?.language || 'ar').toLowerCase();
  const isRtl = i18n?.dir
    ? i18n.dir() === 'rtl'
    : ['ar', 'ur'].some((lang) => currentLang.startsWith(lang));
  const [activeTab, setActiveTab] = useState('overview');

  const ijazatMap = useMemo(() => {
    const options = getIjazatOptions(t) || [];
    return options.reduce((acc, item) => {
      if (item?.id) acc[item.id] = item.label || item.id;
      return acc;
    }, {});
  }, [t]);

  const bioText = useMemo(() => {
    const bio = teacher?.bio;
    if (!bio) return '';
    if (typeof bio === 'string') return bio.trim();
    if (typeof bio === 'object') {
      const langKey = currentLang.split('-')[0];
      return (
        bio[langKey] ||
        bio.ar ||
        bio.en ||
        bio.tr ||
        bio.fr ||
        bio.ur ||
        bio.id ||
        Object.values(bio).find((v) => typeof v === 'string' && v.trim()) ||
        ''
      ).trim();
    }
    return '';
  }, [teacher?.bio, currentLang]);

  if (!teacher) return null;

  const effectiveAcademyId = teacher?.academy_id || academyId || null;
  const BackIcon = isRtl ? ArrowRight : ArrowLeft;
  const rawSpecialization =
    teacher?.specialization || teacher?.metadata?.selected_title || '';
  const specializationLabel = rawSpecialization
    ? getStaffTitleLabel(rawSpecialization, t)
    : t('common.unspecified', 'غير محدد');

  const teachingModeMap = {
    online: t('teachers.modeOnline', 'أونلاين'),
    offline: t('teachers.modeOffline', 'حضوري'),
    hybrid: t('teachers.modeHybrid', 'مدمج')
  };
  const teachingModeLabel = teacher?.teaching_mode
    ? teachingModeMap[teacher.teaching_mode] || teacher.teaching_mode
    : t('common.unspecified', 'غير محدد');

  const isArchived = Boolean(teacher?.is_archived);
  const isActive = !isArchived && teacher?.is_active !== false;

  const teacherIjazas = Array.isArray(teacher?.ijazas) ? teacher.ijazas : [];
  const experienceYears =
    teacher?.experience_years !== null && teacher?.experience_years !== undefined
      ? teacher.experience_years
      : t('common.unspecified', 'غير محدد');

  const maxHalaqas =
    teacher?.max_halaqas !== null && teacher?.max_halaqas !== undefined
      ? teacher.max_halaqas
      : t('common.unspecified', 'غير محدد');

  const maxStudents =
    teacher?.max_students !== null && teacher?.max_students !== undefined
      ? teacher.max_students
      : t('common.unspecified', 'غير محدد');

  return (
    <div
      dir={isRtl ? 'rtl' : 'ltr'}
      className="space-y-4 text-semantic-textPrimary text-start"
    >
      {/* الشريط العلوي */}
      <div className="bg-semantic-surfaceCard border border-semantic-borderCard rounded-2xl p-3.5 sm:p-5 flex flex-col gap-3.5 shadow-sm">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={onBack}
              className="px-3 py-2 bg-semantic-surfaceInput hover:bg-semantic-borderInput/50 text-semantic-textSecondary hover:text-semantic-textPrimary rounded-xl transition-colors flex items-center gap-1.5 text-xs sm:text-sm font-medium border border-semantic-borderCard shrink-0 cursor-pointer"
            >
              <BackIcon className="w-4 h-4" />
              <span>{t('common.back', 'رجوع')}</span>
            </button>

            <div className="min-w-0">
              <h1 className="text-base sm:text-xl font-bold text-semantic-textPrimary truncate">
                <bdi>{teacher?.name}</bdi>
              </h1>
              <p className="text-xs text-semantic-textSecondary mt-0.5">
                {t('teachers.profileSubtitle', 'الملف الشخصي للمعلم')}
              </p>
            </div>
          </div>
        </div>

        {/* أزرار الإجراءات */}
        <div className="flex items-center gap-2 flex-wrap pt-2.5 border-t border-semantic-borderCard/70">
          {onEdit && (
            <button
              type="button"
              onClick={() => onEdit(teacher)}
              className="px-3 py-2 bg-semantic-warning/10 hover:bg-semantic-warning/20 text-semantic-warning border border-semantic-warning/20 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer"
            >
              <Edit className="w-3.5 h-3.5" />
              <span>{t('common.edit', 'تعديل')}</span>
            </button>
          )}

          {onToggleStatus && !isArchived && (
            <button
              type="button"
              onClick={() => onToggleStatus(teacher.id, isActive)}
              className={`px-3 py-2 border rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                isActive
                  ? 'bg-semantic-dangerBg hover:bg-semantic-dangerBg/80 text-semantic-danger border-semantic-danger/30'
                  : 'bg-semantic-successBg hover:bg-semantic-successBg/80 text-semantic-success border-semantic-successBorder/30'
              }`}
            >
              {isActive ? (
                <>
                  <UserX className="w-3.5 h-3.5" />
                  <span>{t('teachers.deactivate', 'إيقاف مؤقت')}</span>
                </>
              ) : (
                <>
                  <UserCheck className="w-3.5 h-3.5" />
                  <span>{t('teachers.activate', 'تنشيط')}</span>
                </>
              )}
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
                  <ArchiveRestore className="w-3.5 h-3.5" />
                  <span>{t('teachers.unarchive', 'إلغاء الأرشفة')}</span>
                </>
              ) : (
                <>
                  <Archive className="w-3.5 h-3.5" />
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
              <Trash2 className="w-3.5 h-3.5" />
              <span>{t('common.delete', 'حذف')}</span>
            </button>
          )}
        </div>
      </div>

      {/* التبويبات */}
      <div className="bg-semantic-surfaceCard/60 border border-semantic-borderCard rounded-2xl p-1.5 flex items-center gap-2">
        <button
          type="button"
          onClick={() => setActiveTab('overview')}
          className={`flex-1 sm:flex-initial px-4 py-2 text-xs sm:text-sm rounded-xl transition-all flex items-center justify-center gap-2 cursor-pointer ${
            activeTab === 'overview'
              ? 'bg-semantic-actionPrimary text-white shadow-sm font-bold'
              : 'text-semantic-textSecondary hover:bg-semantic-surfaceCard hover:text-semantic-textPrimary font-medium'
          }`}
        >
          <BookOpen className="w-4 h-4 shrink-0" />
          <span>{t('teachers.tabOverview', 'نظرة عامة')}</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('availability')}
          className={`flex-1 sm:flex-initial px-4 py-2 text-xs sm:text-sm rounded-xl transition-all flex items-center justify-center gap-2 cursor-pointer ${
            activeTab === 'availability'
              ? 'bg-semantic-actionPrimary text-white shadow-sm font-bold'
              : 'text-semantic-textSecondary hover:bg-semantic-surfaceCard hover:text-semantic-textPrimary font-medium'
          }`}
        >
          <Calendar className="w-4 h-4 shrink-0" />
          <span>{t('teachers.availabilityShortTitle', 'مواعيد المعلم')}</span>
        </button>
      </div>

      {/* محتوى تبويب نظرة عامة */}
      {activeTab === 'overview' && (
        <div className="space-y-4 sm:space-y-6">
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
                    {t('teachers.experienceYears', 'سنوات الخبرة')}
                  </span>
                  <span className="inline-flex items-center gap-1 text-semantic-textPrimary font-medium">
                    <Briefcase className="w-3.5 h-3.5 text-semantic-textSecondary" />
                    <bdi>{experienceYears}</bdi>
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <span className="text-semantic-textSecondary block text-xs">
                      {t('teachers.maxHalaqas', 'أقصى عدد حلقات')}
                    </span>
                    <span className="inline-flex items-center gap-1 text-semantic-textPrimary font-medium">
                      <Layers className="w-3.5 h-3.5 text-semantic-textSecondary" />
                      <bdi>{maxHalaqas}</bdi>
                    </span>
                  </div>

                  <div>
                    <span className="text-semantic-textSecondary block text-xs">
                      {t('teachers.maxStudents', 'أقصى عدد طلاب')}
                    </span>
                    <span className="inline-flex items-center gap-1 text-semantic-textPrimary font-medium">
                      <Users className="w-3.5 h-3.5 text-semantic-textSecondary" />
                      <bdi>{maxStudents}</bdi>
                    </span>
                  </div>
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
                <span>{t('teachers.locationAndContact', 'الموقع والتواصل')}</span>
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

                <div>
                  <span className="text-semantic-textSecondary block text-xs">
                    {t('staff.fields.phone', 'رقم التواصل')}
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-semantic-textPrimary font-medium">
                    <Phone className="w-3.5 h-3.5 text-semantic-textSecondary" />
                    <bdi dir="ltr">{teacher?.phone || t('common.unspecified', 'غير محدد')}</bdi>
                  </span>
                </div>

                <div>
                  <span className="text-semantic-textSecondary block text-xs">
                    {t('staff.fields.email', 'البريد الإلكتروني')}
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-semantic-textPrimary font-medium break-all">
                    <Mail className="w-3.5 h-3.5 text-semantic-textSecondary shrink-0" />
                    <bdi dir="ltr">{teacher?.email || t('common.unspecified', 'غير محدد')}</bdi>
                  </span>
                </div>
              </div>
            </div>
          </div>

          {(teacherIjazas.length > 0 || bioText) && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
              {teacherIjazas.length > 0 && (
                <div className="bg-semantic-surfaceCard border border-semantic-borderCard rounded-2xl p-4 sm:p-5 space-y-3 shadow-sm">
                  <h3 className="text-sm font-bold text-semantic-textPrimary border-b border-semantic-borderCard pb-2 flex items-center gap-2">
                    <Award className="w-4 h-4 text-semantic-actionPrimary" />
                    <span>{t('staff.ijazat.title', 'الإجازات والسند القرآني')}</span>
                  </h3>

                  <div className="flex flex-wrap gap-2">
                    {teacherIjazas.map((ijazaId) => (
                      <span
                        key={ijazaId}
                        className="px-2.5 py-1 rounded-xl text-xs font-medium bg-semantic-surfaceInput text-semantic-textPrimary border border-semantic-borderCard"
                      >
                        <bdi>{ijazatMap[ijazaId] || ijazaId}</bdi>
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {bioText && (
                <div className="bg-semantic-surfaceCard border border-semantic-borderCard rounded-2xl p-4 sm:p-5 space-y-3 shadow-sm">
                  <h3 className="text-sm font-bold text-semantic-textPrimary border-b border-semantic-borderCard pb-2 flex items-center gap-2">
                    <FileText className="w-4 h-4 text-semantic-actionPrimary" />
                    <span>{t('teachers.bio', 'النبذة التعريفية')}</span>
                  </h3>

                  <p className="text-sm text-semantic-textSecondary leading-relaxed whitespace-pre-line">
                    <bdi>{bioText}</bdi>
                  </p>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* محتوى تبويب مواعيد التوفر */}
      {activeTab === 'availability' && (
        <div className="bg-semantic-surfaceCard border border-semantic-borderCard rounded-2xl p-3.5 sm:p-5 shadow-sm">
          <TeacherAvailabilityManager
            academyId={effectiveAcademyId}
            teacherId={teacher.id}
            teacherName={teacher.name || ''}
          />
        </div>
      )}
    </div>
  );
}
