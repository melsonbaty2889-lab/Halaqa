// src/components/Certificates/CertificateVerify.jsx
import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { supabase } from '@/lib/supabase';
import { PageLayout } from '@/components/UI';
import { UI } from '@/theme/styles';
import { ShieldCheck, ShieldAlert, Award, Calendar, CheckCircle2, ArrowRight, ArrowLeft } from 'lucide-react';

const SUPPORTED_LANGS = ['ar', 'en', 'fr', 'tr', 'ur', 'id'];

const toSafeText = (val, lang = 'ar') => {
  if (val === null || val === undefined) return '';
  if (typeof val === 'string' || typeof val === 'number') return String(val);
  if (typeof val === 'object') {
    const picked = val[lang] || val.ar || val.en || Object.values(val)[0];
    if (typeof picked === 'string' || typeof picked === 'number') return String(picked);
    return '';
  }
  return '';
};

const formatIssuedDate = (dateValue, lang = 'ar') => {
  if (!dateValue) return '—';
  const date = new Date(dateValue);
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

export default function CertificateVerify() {
  const { t, i18n } = useTranslation();
  const currentLang = i18n?.language || 'ar';
  const isRtl = i18n?.dir ? i18n.dir() === 'rtl' : true;
  const BackArrow = isRtl ? ArrowRight : ArrowLeft;

  const { code: routeCode } = useParams();
  const code = routeCode || (typeof window !== 'undefined' ? window.location.pathname.split('/verify/')[1] : '');

  const [loading, setLoading] = useState(true);
  const [cert, setCert] = useState(null);
  const [statusKind, setStatusKind] = useState(null); // 'missing_code' | 'not_found' | 'connection_error' | null
  const [error, setError] = useState(null);

  useEffect(() => {
    let isActive = true;

    async function verifyCertificate() {
      const cleanCode = decodeURIComponent(code || '').trim();
      if (!cleanCode) {
        if (!isActive) return;
        setCert(null);
        setStatusKind('missing_code');
        setError(t('certificates.verify.errors.missingCode', 'رمز التحقق غير مكتمل.'));
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setCert(null);
        setStatusKind(null);
        setError(null);

        const { data, error: rpcErr } = await supabase
          .rpc('verify_certificate', { p_code: cleanCode.toUpperCase() });

        if (rpcErr) {
          throw rpcErr;
        }

        const record = Array.isArray(data) ? data[0] : data;

        if (!isActive) return;

        if (!record) {
          setStatusKind('not_found');
          setError(
            t(
              'certificates.verify.errors.notFound',
              'لم يتم العثور على شهادة معتمدة بهذا الرمز. يرجى التأكد من الرمز المدخل.'
            )
          );
        } else {
          setCert(record);
        }
      } catch (err) {
        if (!isActive) return;
        console.error('🚨 خطأ أثناء التحقق من الشهادة:', err);
        setStatusKind('connection_error');
        setError(
          t(
            'certificates.verify.errors.connection',
            'حدث خطأ أثناء الاتصال بقاعدة البيانات للتحقق من الشهادة.'
          )
        );
      } finally {
        if (isActive) {
          setLoading(false);
        }
      }
    }

    verifyCertificate();

    return () => {
      isActive = false;
    };
  }, [code, t]);

  const studentDisplayName =
    toSafeText(cert?.student_name, currentLang) ||
    t('certificates.verify.defaultStudent', 'طالب الأكاديمية');

  const curriculumDisplayName =
    toSafeText(cert?.curriculum_title, currentLang) ||
    t('certificates.verify.defaultCurriculum', 'اختبار المنهج القرآني');

  const errorHeading =
    statusKind === 'not_found'
      ? t('certificates.verify.notFoundTitle', 'الشهادة غير موجودة')
      : statusKind === 'missing_code'
        ? t('certificates.verify.missingCodeTitle', 'رمز التحقق مطلوب')
        : t('certificates.verify.invalidTitle', 'تعذّر إثبات صحة الشهادة');

  return (
    <div className="min-h-screen bg-semantic-bgPage text-semantic-textPrimary flex flex-col items-center justify-center p-4 font-cairo">
      <div className="w-full max-w-lg">
        <PageLayout
          title={t('certificates.verify.title', 'نظام التوثيق والتحقق المعتمد')}
          subtitle={t('certificates.verify.subtitle', 'بوابة الاستعلام عن الشهادات والترقيات القرآنية الرسمية')}
          icon={Award}
          hideToolbar
          isLoading={loading}
          isRtl={isRtl}
          t={t}
        >
          {error ? (
            <div className={`${UI.card} p-6 rounded-2xl border border-semantic-danger/30 bg-semantic-dangerBg text-center`}>
              <ShieldAlert className="w-12 h-12 text-semantic-danger mx-auto mb-3" />
              <h2 className="text-base font-bold text-semantic-danger mb-2">
                {errorHeading}
              </h2>
              <p className="text-xs text-semantic-textSecondary leading-relaxed mb-6">{error}</p>
              <div className="p-3 bg-semantic-surfaceInput border border-semantic-borderInput rounded-xl text-[11px] font-mono text-semantic-textMuted mb-4">
                {t('certificates.verify.searchCodeLabel', 'رمز البحث')}: {code || 'N/A'}
              </div>
              <Link
                to="/"
                className="inline-flex items-center gap-2 text-xs text-semantic-actionPrimary font-bold hover:underline"
              >
                <BackArrow className="w-4 h-4" />
                {t('certificates.verify.backHome', 'العودة للصفحة الرئيسية')}
              </Link>
            </div>
          ) : (
            <div className={`${UI.card} p-6 rounded-2xl border border-semantic-successBorder shadow-main relative overflow-hidden`}>
              <div className="flex items-center justify-between pb-4 mb-5 border-b border-semantic-borderCard">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold bg-semantic-successBg text-semantic-success border border-semantic-successBorder">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  {t('certificates.verify.verifiedBadge', 'شهادة موثوقة ومسجلة')}
                </span>
                <span className="text-[10px] font-mono text-semantic-textSecondary">
                  ID: {cert?.verification_code}
                </span>
              </div>

              <div className="space-y-4 text-xs">
                <div>
                  <span className="text-semantic-textSecondary block text-[10px] mb-1">
                    {t('certificates.verify.studentLabel', 'اسم الطالب المعتمد:')}
                  </span>
                  <p className="text-base font-extrabold text-semantic-actionPrimary m-0">
                    {studentDisplayName}
                  </p>
                </div>

                <div>
                  <span className="text-semantic-textSecondary block text-[10px] mb-1">
                    {t('certificates.verify.curriculumLabel', 'المجال / المنهج الاجتيازي:')}
                  </span>
                  <p className="font-bold text-semantic-textPrimary text-sm m-0">
                    {curriculumDisplayName}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-4 pt-3 border-t border-semantic-borderCard">
                  <div>
                    <span className="text-semantic-textSecondary block text-[10px] mb-1">
                      {t('certificates.verify.dateLabel', 'تاريخ التوثيق:')}
                    </span>
                    <p className="font-bold text-semantic-textPrimary flex items-center gap-1 m-0">
                      <Calendar className="w-3.5 h-3.5 text-semantic-textSecondary shrink-0" />
                      {formatIssuedDate(cert?.issued_at, currentLang)}
                    </p>
                  </div>
                  <div>
                    <span className="text-semantic-textSecondary block text-[10px] mb-1">
                      {t('certificates.verify.statusLabel', 'الحالة النظامية:')}
                    </span>
                    <p className="font-bold text-semantic-success flex items-center gap-1 m-0">
                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                      {t('certificates.verify.activeStatus', 'سارية وموثقة')}
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-6 pt-4 border-t border-semantic-borderCard text-center text-[10px] text-semantic-textMuted">
                {t('certificates.verify.footer', 'تم إصدار هذه البيانات رسمياً بواسطة منصة إدارة الحلقة القرآنية.')}
              </div>
            </div>
          )}
        </PageLayout>
      </div>
    </div>
  );
}
