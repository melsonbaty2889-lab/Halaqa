// src/components/Certificates/CertificatesPage.jsx
import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Award, ExternalLink, Copy, Check, Eye } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAcademy } from '@/context/AcademyContext';
import { PageLayout } from '@/components/UI';
import { UI } from '@/theme/styles';
import { toSafeText, formatExamDate } from '@/utils/textUtils';
import CertificateModal from './CertificateModal';

const RTL_LANGS = ['ar', 'ur'];

const extractScore = (metadata) => {
  if (!metadata || typeof metadata !== 'object') return null;
  const raw = metadata.score ?? metadata.exam_score ?? metadata.grade ?? null;
  if (raw === null || raw === undefined || raw === '') return null;
  return raw;
};

export default function CertificatesPage() {
  const { t, i18n } = useTranslation();
  const { academy } = useAcademy();

  const currentLang = i18n?.language || 'ar';
  const baseLang = String(currentLang).split('-')[0].toLowerCase();
  const isRtl = i18n?.dir ? i18n.dir() === 'rtl' : RTL_LANGS.includes(baseLang);

  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [copiedCode, setCopiedCode] = useState('');
  const [selectedCert, setSelectedCert] = useState(null);

  const loadCertificates = useCallback(async () => {
    setLoading(true);
    try {
      let query = supabase
        .from('certificates')
        .select(
          `
          id,
          student_id,
          curriculum_id,
          verification_code,
          certificate_type,
          issued_at,
          verified_url,
          metadata,
          students!inner (
            id,
            name,
            academy_id
          ),
          curricula (
            id,
            title
          )
        `
        )
        .order('issued_at', { ascending: false });

      if (academy?.id) {
        query = query.eq('students.academy_id', academy.id);
      }

      const { data, error } = await query;
      if (error) throw error;
      setRows(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('Error loading certificates:', err);
      setRows([]);
    } finally {
      setLoading(false);
    }
  }, [academy?.id]);

  useEffect(() => {
    loadCertificates();
  }, [loadCertificates]);

  const filteredRows = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter((item) => {
      const studentName = toSafeText(item.students?.name, currentLang || 'ar').toLowerCase();
      const curriculumTitle = toSafeText(item.curricula?.title, currentLang || 'ar').toLowerCase();
      const code = String(item.verification_code || '').toLowerCase();
      return studentName.includes(q) || curriculumTitle.includes(q) || code.includes(q);
    });
  }, [rows, searchTerm, currentLang]);

  const handleCopy = async (code) => {
    if (!code || typeof navigator === 'undefined' || !navigator.clipboard) return;
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(code);
      setTimeout(() => setCopiedCode(''), 1800);
    } catch {
      // Ignored
    }
  };

  const openModalForRow = (row) => {
    const score = extractScore(row.metadata);
    const tajweedGrade =
      row.metadata && typeof row.metadata === 'object' && row.metadata.tajweedGrade
        ? row.metadata.tajweedGrade
        : 'excellent';

    setSelectedCert({
      studentName:
        toSafeText(row.students?.name, currentLang || 'ar') ||
        t('cert.defaultStudent', 'اسم الطالب'),
      examTarget:
        toSafeText(row.curricula?.title, currentLang || 'ar') ||
        t('cert.defaultTarget', 'المنهج أو البرنامج'),
      score: score ?? undefined,
      date: row.issued_at,
      verificationCode: row.verification_code,
      academyName:
        toSafeText(academy?.name, currentLang || 'ar') ||
        t('cert.defaultInstitution', 'اسم المركز أو الأكاديمية'),
      tajweedGrade,
    });
  };

  const hasActiveFilters = Boolean(searchTerm.trim());

  return (
    <PageLayout
      title={t('certificates.list.title', 'الشهادات الصادرة')}
      subtitle={t(
        'certificates.list.subtitle',
        'سجل الشهادات ورموز التحقق الخاصة بالطلاب'
      )}
      icon={Award}
      searchQuery={searchTerm}
      onSearchChange={setSearchTerm}
      searchPlaceholder={t(
        'certificates.list.searchPlaceholder',
        'بحث بالاسم أو المنهج أو الرمز'
      )}
      totalCount={rows.length}
      filteredCount={filteredRows.length}
      hasActiveFilters={hasActiveFilters}
      onResetFilters={() => setSearchTerm('')}
      countUnitText={t('certificates.list.unit', 'شهادة')}
      isLoading={loading}
      isRtl={isRtl}
      t={t}
      onRefresh={loadCertificates}
    >
      {filteredRows.length === 0 ? (
        <div
          className={`${UI.card} p-8 rounded-2xl border border-semantic-borderCard text-center text-sm text-semantic-textSecondary`}
        >
          {t('certificates.list.empty', 'لا توجد شهادات مطابقة.')}
        </div>
      ) : (
        <div
          className={`${UI.card} rounded-2xl border border-semantic-borderCard overflow-x-auto`}
        >
          <table className="w-full text-start text-xs">
            <thead>
              <tr className="border-b border-semantic-borderCard text-semantic-textSecondary">
                <th className="py-3 px-4 text-start font-bold">
                  {t('certificates.list.student', 'الطالب')}
                </th>
                <th className="py-3 px-4 text-start font-bold">
                  {t('certificates.list.curriculum', 'المنهج أو البرنامج')}
                </th>
                <th className="py-3 px-4 text-start font-bold">
                  {t('certificates.list.score', 'الدرجة')}
                </th>
                <th className="py-3 px-4 text-start font-bold">
                  {t('certificates.list.issuedAt', 'تاريخ الإصدار')}
                </th>
                <th className="py-3 px-4 text-start font-bold">
                  {t('certificates.list.code', 'الرمز')}
                </th>
                <th className="py-3 px-4 text-start font-bold">
                  {t('certificates.list.status', 'الحالة')}
                </th>
                <th className="py-3 px-4 text-end font-bold">
                  {t('common.actions', 'الإجراءات')}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-semantic-borderCard">
              {filteredRows.map((row) => {
                const score = extractScore(row.metadata);
                const isVerified = Boolean(row.verification_code);
                const verifyHref = `/verify/${encodeURIComponent(row.verification_code)}`;

                return (
                  <tr
                    key={row.id}
                    className="hover:bg-semantic-surfaceInput/50 transition-colors"
                  >
                    <td className="py-3 px-4 font-bold text-semantic-textPrimary">
                      {toSafeText(row.students?.name, currentLang || 'ar') || '—'}
                    </td>
                    <td className="py-3 px-4 text-semantic-textSecondary">
                      {toSafeText(row.curricula?.title, currentLang || 'ar') || '—'}
                    </td>
                    <td className="py-3 px-4 font-semibold text-semantic-textPrimary">
                      {score !== null ? `${score}%` : '—'}
                    </td>
                    <td className="py-3 px-4 text-semantic-textSecondary font-mono">
                      {formatExamDate(row.issued_at, currentLang || 'ar')}
                    </td>
                    <td className="py-3 px-4 font-mono text-[11px]">
                      <div className="inline-flex items-center gap-1.5">
                        <span>{row.verification_code}</span>
                        <button
                          type="button"
                          onClick={() => handleCopy(row.verification_code)}
                          className="p-1 rounded hover:bg-semantic-surfaceInput text-semantic-textSecondary cursor-pointer"
                          aria-label={t('common.copy', 'نسخ')}
                        >
                          {copiedCode === row.verification_code ? (
                            <Check className="w-3.5 h-3.5 text-semantic-success" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      {isVerified ? (
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-semantic-successBg text-semantic-success border border-semantic-successBorder">
                          {t('certificates.verify.activeStatus', 'سارية')}
                        </span>
                      ) : (
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-semantic-dangerBg text-semantic-danger">
                          {t('certificates.list.unverified', 'غير مفعّلة')}
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-end">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openModalForRow(row)}
                          className={`${UI.btnSecondary} px-2.5 py-1.5 rounded-lg text-[11px] inline-flex items-center gap-1 cursor-pointer`}
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>{t('common.view', 'عرض')}</span>
                        </button>
                        {isVerified && (
                          <a
                            href={verifyHref}
                            target="_blank"
                            rel="noreferrer"
                            className={`${UI.link} text-[11px] inline-flex items-center gap-1`}
                          >
                            <span>{t('certificates.list.verifyLink', 'تحقق')}</span>
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <CertificateModal
        isOpen={Boolean(selectedCert)}
        onClose={() => setSelectedCert(null)}
        certData={selectedCert}
        isRtl={isRtl}
        currentLang={currentLang}
      />
    </PageLayout>
  );
}
