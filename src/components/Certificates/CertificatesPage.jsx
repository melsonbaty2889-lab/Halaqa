import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Award, Search, ExternalLink, Copy, Check, Eye } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAcademy } from '@/context/AcademyContext';
import { PageLayout } from '@/components/UI';
import { UI } from '@/theme/styles';
import CertificateModal from './CertificateModal';

const SUPPORTED_LANGS = ['ar', 'en', 'fr', 'tr', 'ur', 'id'];

const toSafeText = (value, lang = 'ar') => {
  if (value === null || value === undefined) return '';
  if (typeof value === 'string' || typeof value === 'number') return String(value);
  if (typeof value === 'object') {
    const baseLang = String(lang || 'ar').split('-')[0].toLowerCase();
    const picked =
      value[baseLang] ||
      value.ar ||
      value.en ||
      Object.values(value).find((v) => typeof v === 'string' || typeof v === 'number');
    return picked !== undefined ? String(picked) : '';
  }
  return '';
};

const formatDateLatn = (value, lang = 'ar') => {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  const baseLang = String(lang || 'ar').split('-')[0].toLowerCase();
  const locale = SUPPORTED_LANGS.includes(baseLang) ? baseLang : 'ar';
  return new Intl.DateTimeFormat(locale, {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    numberingSystem: 'latn',
  }).format(date);
};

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
  const isRtl = i18n?.dir ? i18n.dir() === 'rtl' : true;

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
      const studentName = toSafeText(item.students?.name, currentLang).toLowerCase();
      const curriculumTitle = toSafeText(item.curricula?.title, currentLang).toLowerCase();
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
        toSafeText(row.students?.name, currentLang) ||
        t('cert.defaultStudent', 'اسم الطالب'),
      examTarget:
        toSafeText(row.curricula?.title, currentLang) ||
        t('cert.defaultTarget', 'عنوان المنهج أو الاختبار'),
      score: score ?? undefined,
      date: row.issued_at,
      verificationCode: row.verification_code,
      academyName:
        toSafeText(academy?.name, currentLang) ||
        t('cert.defaultInstitution', 'اسم الجهة التعليمية'),
      tajweedGrade,
    });
  };

  return (
    <PageLayout
      title={t('certificates.list.title', 'الشهادات الصادرة')}
      subtitle={t(
        'certificates.list.subtitle',
        'سجل الشهادات المعتمدة ورموز التحقق الخاصة بالمتعلمين'
      )}
      icon={Award}
      isLoading={loading}
      isRtl={isRtl}
      t={t}
      onRefresh={loadCertificates}
    >
      <div className={`${UI.card} p-4 rounded-2xl border border-semantic-borderCard mb-4`}>
        <div className="relative">
          <Search className="w-4 h-4 text-semantic-textMuted absolute top-1/2 -translate-y-1/2 start-3" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder={t(
              'certificates.list.searchPlaceholder',
              'بحث بالاسم أو المنهج أو الكود'
            )}
            className={`${UI.input} ps-9 w-full`}
          />
        </div>
      </div>

      {filteredRows.length === 0 ? (
        <div
          className={`${UI.card} p-8 rounded-2xl border border-semantic-borderCard text-center text-sm text-semantic-textSecondary`}
        >
          {t('certificates.list.empty', 'لا توجد شهادات صادرة مطابقة.')}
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
                  {t('certificates.list.curriculum', 'المنهج')}
                </th>
                <th className="py-3 px-4 text-start font-bold">
                  {t('certificates.list.score', 'الدرجة')}
                </th>
                <th className="py-3 px-4 text-start font-bold">
                  {t('certificates.list.issuedAt', 'تاريخ الإصدار')}
                </th>
                <th className="py-3 px-4 text-start font-bold">
                  {t('certificates.list.code', 'الكود')}
                </th>
                <th className="py-3 px-4 text-start font-bold">
                  {t('certificates.list.status', 'حالة التحقق')}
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
                      {toSafeText(row.students?.name, currentLang) || '—'}
                    </td>
                    <td className="py-3 px-4 text-semantic-textSecondary">
                      {toSafeText(row.curricula?.title, currentLang) || '—'}
                    </td>
                    <td className="py-3 px-4 font-semibold text-semantic-textPrimary">
                      {score !== null ? `${score}%` : '—'}
                    </td>
                    <td className="py-3 px-4 text-semantic-textSecondary">
                      {formatDateLatn(row.issued_at, currentLang)}
                    </td>
                    <td className="py-3 px-4 font-mono text-[11px]">
                      <div className="inline-flex items-center gap-1.5">
                        <span>{row.verification_code}</span>
                        <button
                          type="button"
                          onClick={() => handleCopy(row.verification_code)}
                          className="p-1 rounded hover:bg-semantic-surfaceInput text-semantic-textSecondary"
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
                          {t('certificates.verify.activeStatus', 'سارية وموثقة')}
                        </span>
                      ) : (
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-semantic-dangerBg text-semantic-danger">
                          {t('certificates.list.unverified', 'غير موثقة')}
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-end">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openModalForRow(row)}
                          className={`${UI.btnSecondary} px-2.5 py-1.5 rounded-lg text-[11px] inline-flex items-center gap-1`}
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
