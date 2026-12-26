// src/components/Student/StudentProfile.jsx
import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import {
  ArrowRight, ArrowLeft, Edit, Trash2, BookOpen, FileText,
  UserCheck, UserX, Phone, MessageSquare, Archive, ArchiveRestore
} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { PageLayout } from '@/components/UI';
import { formatName, formatRiwayah, formatCountry } from '@/utils/formatters';
import { calculateAge } from '@/utils/dateUtils';
import StudentDocuments from './StudentDocuments';
import CurriculumProgress from '@/components/Curriculum/CurriculumProgress';

const getHalaqaName = (h, isRtl) => {
  if (!h) return '';
  if (typeof h.name === 'object' && h.name !== null) {
    return isRtl ? (h.name.ar || h.name.en || '') : (h.name.en || h.name.ar || '');
  }
  return h.name_ar || h.name_en || h.name || '';
};

const StudentProfile = ({
  student,
  academyId,
  halaqas = [],
  canManage = true,
  onBack,
  onEdit,
  onDelete,
  onArchive,
}) => {
  const { t, i18n } = useTranslation();
  const currentLang = i18n.language || 'ar';
  const isRtl = i18n.dir ? i18n.dir() === 'rtl' : true;
  const [activeTab, setActiveTab] = useState('overview');
  const [fetchedParent, setFetchedParent] = useState(null);

  useEffect(() => {
    let active = true;
    const parentId = student?.parent_id || student?.parents?.id;
    const hasDirectParentInfo = Boolean(
      (student?.parent_name || student?.parents?.name) &&
        (student?.parent_phone || student?.parents?.phone)
    );

    if (!parentId || hasDirectParentInfo) {
      setFetchedParent(null);
      return;
    }

    (async () => {
      try {
        const { data, error } = await supabase
          .from('parents')
          .select('id, name, phone, email')
          .eq('id', parentId)
          .maybeSingle();

        if (!error && active && data) {
          setFetchedParent(data);
        }
      } catch (err) {
        console.error('Error fetching student parent record:', err);
      }
    })();

    return () => {
      active = false;
    };
  }, [student?.id, student?.parent_id, student?.parent_name, student?.parent_phone, student?.parents]);

  if (!student) return null;

  const BackIcon = isRtl ? ArrowRight : ArrowLeft;
  const studentName = formatName(student.name || student.full_name || '');
  const currentHalaqa = halaqas.find((h) => h.id === student.halaqa_id);
  const halaqaName = currentHalaqa
    ? getHalaqaName(currentHalaqa, isRtl)
    : t('students.no_halaqa', 'غير مسكن بحلقة');

  const age = student.birth_date ? calculateAge(student.birth_date) : null;
  const isArchived = Boolean(
    student.is_archived || student.status === 'archived' || student.status === 'graduated'
  );

  const notesObj =
    typeof student.notes === 'object' && student.notes !== null ? student.notes : null;

  const parentName =
    student.parent_name || student.parents?.name || fetchedParent?.name || '';
  const parentPhone =
    student.parent_phone || student.parents?.phone || fetchedParent?.phone || '';
  const rawWhatsapp =
    student.parent_whatsapp || notesObj?.parent_whatsapp || parentPhone || '';
  const cleanWhatsapp = String(rawWhatsapp).replace(/[^0-9]/g, '');

  const getMemorizationSystemLabel = (sys) => {
    switch (sys) {
      case 'juz': return t('students.sys_juz', 'أجزاء كاملة');
      case 'pages': return t('students.sys_pages', 'صفحات');
      case 'quarters': return t('students.sys_quarters', 'أرباع');
      case 'hizb': return t('students.sys_hizb', 'أحزاب');
      case 'lines': return t('students.sys_lines', 'أسطر');
      case 'ayah_based': return t('students.sys_ayah_based', 'بالآيات');
      default: return t('common.unspecified', 'غير محدد');
    }
  };

  const getNotesText = () => {
    if (!student.notes) return null;
    if (typeof student.notes === 'string') return student.notes;
    if (typeof student.notes === 'object' && student.notes.text) return student.notes.text;
    return null;
  };

  const notesText = getNotesText();

  return (
    <PageLayout
      title={studentName}
      subtitle={t('students.profile_subtitle', 'الملف الشخصي للطالب')}
      icon={BookOpen}
      hideToolbar
      filtersChildren={
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              className="px-3 py-2 bg-semantic-surfaceInput hover:bg-semantic-borderInput/50 text-semantic-textSecondary hover:text-semantic-textPrimary rounded-xl transition-colors flex items-center gap-2 text-xs font-semibold active:scale-95 border border-semantic-borderCard cursor-pointer self-start"
            >
              <BackIcon className="w-4 h-4" />
              <span>{t('common.back', 'رجوع')}</span>
            </button>
          )}

          {canManage && (
            <div className="flex items-center gap-2 flex-wrap">
              {onEdit && (
                <button
                  type="button"
                  onClick={() => onEdit(student)}
                  className="px-3 py-2 bg-semantic-warning/10 hover:bg-semantic-warning/20 text-semantic-warning border border-semantic-warning/20 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 active:scale-95 cursor-pointer"
                >
                  <Edit className="w-4 h-4" />
                  <span>{t('common.edit', 'تعديل')}</span>
                </button>
              )}

              {onArchive && (
                <button
                  type="button"
                  onClick={() => onArchive(student)}
                  className={`px-3 py-2 border rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 active:scale-95 cursor-pointer ${
                    isArchived
                      ? 'bg-semantic-success/10 hover:bg-semantic-success/20 text-semantic-success border-semantic-success/20'
                      : 'bg-semantic-actionPrimary/10 hover:bg-semantic-actionPrimary/20 text-semantic-actionPrimary border-semantic-actionPrimary/20'
                  }`}
                >
                  {isArchived ? (
                    <>
                      <ArchiveRestore className="w-4 h-4" />
                      <span>{t('students.unarchive', 'إلغاء الأرشفة')}</span>
                    </>
                  ) : (
                    <>
                      <Archive className="w-4 h-4" />
                      <span>{t('students.archive', 'أرشفة')}</span>
                    </>
                  )}
                </button>
              )}

              {onDelete && (
                <button
                  type="button"
                  onClick={() => onDelete(student.id)}
                  className="px-3 py-2 bg-semantic-error/10 hover:bg-semantic-error/20 text-semantic-error border border-semantic-error/20 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 active:scale-95 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>{t('common.delete', 'حذف')}</span>
                </button>
              )}
            </div>
          )}
        </div>
      }
      isRtl={isRtl}
      t={t}
    >
      <div className="space-y-6 text-semantic-textPrimary">
        <div className="flex items-center gap-2 border-b border-semantic-borderCard pb-2">
          <button
            type="button"
            onClick={() => setActiveTab('overview')}
            className={`px-4 py-2 text-sm font-medium rounded-xl transition-all cursor-pointer ${
              activeTab === 'overview'
                ? 'bg-semantic-actionPrimary text-white shadow-md font-bold'
                : 'text-semantic-textSecondary hover:bg-semantic-surfaceCard hover:text-semantic-textPrimary'
            }`}
          >
            {t('students.tab_overview', 'نظرة عامة')}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('documents')}
            className={`px-4 py-2 text-sm font-medium rounded-xl transition-all flex items-center gap-2 cursor-pointer ${
              activeTab === 'documents'
                ? 'bg-semantic-actionPrimary text-white shadow-md font-bold'
                : 'text-semantic-textSecondary hover:bg-semantic-surfaceCard hover:text-semantic-textPrimary'
            }`}
          >
            <FileText className="w-4 h-4" />
            <span>{t('students.tab_documents', 'المستندات والملفات')}</span>
          </button>
        </div>

        {activeTab === 'overview' && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="space-y-6">
              <div className="bg-semantic-surfaceCard border border-semantic-borderCard rounded-2xl p-5 space-y-4 shadow-sm">
                <h3 className="text-sm font-bold text-semantic-textPrimary border-b border-semantic-borderCard pb-2 flex items-center gap-2">
                  <BookOpen className="w-4 h-4 text-semantic-actionPrimary" />
                  <span>{t('students.academic_info', 'البيانات الأكاديمية')}</span>
                </h3>
                <div className="space-y-3 text-sm">
                  <div>
                    <span className="text-semantic-textSecondary block text-xs">{t('students.halaqa', 'الحلقة:')}</span>
                    <span className="text-semantic-textPrimary font-medium">{halaqaName}</span>
                  </div>
                  <div>
                    <span className="text-semantic-textSecondary block text-xs">{t('students.preferred_riwayah', 'الرواية المفضلة:')}</span>
                    <span className="text-semantic-textPrimary font-medium">
                      {formatRiwayah(student.preferred_riwayah, currentLang, t('common.unspecified', 'غير محددة'))}
                    </span>
                  </div>
                  <div>
                    <span className="text-semantic-textSecondary block text-xs">{t('students.current_juz', 'الجزء الحالي:')}</span>
                    <span className="text-semantic-textPrimary font-medium">
                      {student.current_juz ? `${t('students.juz', 'الجزء')} ${student.current_juz}` : t('common.unspecified', 'غير محدد')}
                    </span>
                  </div>
                  <div>
                    <span className="text-semantic-textSecondary block text-xs">{t('students.memorization_system', 'نظام المراجعة:')}</span>
                    <span className="text-semantic-textPrimary font-medium">
                      {getMemorizationSystemLabel(student.memorization_system)}
                    </span>
                  </div>
                  <div>
                    <span className="text-semantic-textSecondary block text-xs">{t('students.status', 'حالة الطالب:')}</span>
                    <span className="inline-block mt-1">
                      {isArchived ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-semantic-warning/10 text-semantic-warning border border-semantic-warning/20">
                          <Archive className="w-3 h-3" />
                          <span>{student.status === 'graduated' ? t('common.graduated', 'متخرج') : t('common.archived', 'مؤرشف')}</span>
                        </span>
                      ) : student.status === 'active' ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-semantic-success/10 text-semantic-success border border-semantic-success/20">
                          <UserCheck className="w-3 h-3" />
                          <span>{t('common.active', 'نشط')}</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-semantic-error/10 text-semantic-error border border-semantic-error/20">
                          <UserX className="w-3 h-3" />
                          <span>{t('common.inactive', 'غير نشط')}</span>
                        </span>
                      )}
                    </span>
                  </div>
                </div>
              </div>

              <CurriculumProgress
                studentId={student.id}
                student={student}
                dir={isRtl ? 'rtl' : 'ltr'}
              />
            </div>

            <div className="bg-semantic-surfaceCard border border-semantic-borderCard rounded-2xl p-5 space-y-4 md:col-span-2 shadow-sm self-start">
              <h3 className="text-sm font-bold text-semantic-textPrimary border-b border-semantic-borderCard pb-2">
                {t('students.personal_and_parent_info', 'البيانات الشخصية وولي الأمر')}
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="text-semantic-textSecondary block text-xs">{t('students.gender', 'الجنس:')}</span>
                  <span className="text-semantic-textPrimary font-medium">
                    {student.gender === 'female' ? t('common.female', 'أنثى') : t('common.male', 'ذكر')}
                  </span>
                </div>
                <div>
                  <span className="text-semantic-textSecondary block text-xs">{t('students.birth_date', 'تاريخ الميلاد والعمر:')}</span>
                  <div className="text-semantic-textPrimary font-medium flex items-center gap-2 mt-0.5" dir={isRtl ? 'rtl' : 'ltr'}>
                    <span dir="ltr" className="text-sm">{student.birth_date || t('common.unspecified', 'غير محدد')}</span>
                    {age !== null && (
                      <span className="text-xs text-semantic-actionPrimary font-normal bg-semantic-actionPrimary/10 px-2 py-0.5 rounded-md border border-semantic-actionPrimary/20">
                        ({age} {t('common.years_old', 'سنة')})
                      </span>
                    )}
                  </div>
                </div>
                <div>
                  <span className="text-semantic-textSecondary block text-xs">{t('students.country', 'دولة الإقامة:')}</span>
                  <span className="text-semantic-textPrimary font-medium">
                    {formatCountry(student.country, currentLang, t('common.unspecified', 'غير محددة'))}
                  </span>
                </div>
                <div>
                  <span className="text-semantic-textSecondary block text-xs">{t('students.nationality', 'الجنسية:')}</span>
                  <span className="text-semantic-textPrimary font-medium">
                    {formatCountry(student.nationality, currentLang, t('common.unspecified', 'غير محددة'))}
                  </span>
                </div>
                <div>
                  <span className="text-semantic-textSecondary block text-xs">{t('students.parent_name', 'ولي الأمر:')}</span>
                  <span className="text-semantic-textPrimary font-medium">
                    {parentName || t('common.unspecified', 'غير محدد')}
                  </span>
                </div>
                <div>
                  <span className="text-semantic-textSecondary block text-xs">{t('students.parent_phone', 'هاتف ولي الأمر:')}</span>
                  {parentPhone ? (
                    <a
                      href={`tel:${parentPhone}`}
                      className="text-semantic-actionPrimary hover:underline font-medium inline-flex items-center gap-1"
                      dir="ltr"
                    >
                      <Phone className="w-3.5 h-3.5" />
                      <span>{parentPhone}</span>
                    </a>
                  ) : (
                    <span className="text-semantic-textPrimary font-medium">{t('common.unspecified', 'غير محدد')}</span>
                  )}
                </div>
                <div>
                  <span className="text-semantic-textSecondary block text-xs">{t('students.parent_whatsapp', 'واتساب ولي الأمر:')}</span>
                  {cleanWhatsapp ? (
                    <a
                      href={`https://wa.me/${cleanWhatsapp}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-semantic-success hover:underline font-medium inline-flex items-center gap-1"
                      dir="ltr"
                    >
                      <MessageSquare className="w-3.5 h-3.5" />
                      <span>{rawWhatsapp}</span>
                    </a>
                  ) : (
                    <span className="text-semantic-textPrimary font-medium">{t('common.unspecified', 'غير محدد')}</span>
                  )}
                </div>
              </div>

              {notesText && (
                <div className="pt-3 border-t border-semantic-borderCard">
                  <span className="text-semantic-textSecondary block text-xs mb-1">{t('common.notes', 'ملاحظات:')}</span>
                  <p className="text-xs text-semantic-textSecondary bg-semantic-surfaceInput p-3 rounded-xl border border-semantic-borderInput">
                    {notesText}
                  </p>
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'documents' && (
          <StudentDocuments
            studentId={student.id}
            academyId={academyId || student.academy_id}
            onBack={() => setActiveTab('overview')}
          />
        )}
      </div>
    </PageLayout>
  );
};

export default StudentProfile;
