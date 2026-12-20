import React, { useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { X, Printer, ShieldCheck, Award } from 'lucide-react';
import { UI } from '@/theme/styles';

const SUPPORTED_LANGS = ['ar', 'en', 'fr', 'tr', 'ur', 'id'];

const resolveLocale = (lang = 'ar') => {
  const baseLang = String(lang || 'ar').split('-')[0].toLowerCase();
  return SUPPORTED_LANGS.includes(baseLang) ? baseLang : 'ar';
};

const formatCertificateDate = (value, lang = 'ar') => {
  const locale = resolveLocale(lang);
  const targetDate = value ? new Date(value) : new Date();
  if (Number.isNaN(targetDate.getTime())) {
    return value ? String(value) : '';
  }

  return new Intl.DateTimeFormat(locale, {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    numberingSystem: 'latn',
  }).format(targetDate);
};

export default function CertificateModal({
  isOpen,
  onClose,
  certData,
  isRtl: isRtlProp,
  currentLang: currentLangProp,
}) {
  const { t, i18n } = useTranslation();
  const printRef = useRef(null);

  const currentLang = currentLangProp || i18n?.language || 'ar';
  const rtlLanguages = ['ar', 'ur'];
  const isRtl =
    isRtlProp !== undefined
      ? isRtlProp
      : rtlLanguages.some((lang) => String(currentLang).startsWith(lang));

  if (!isOpen || !certData) return null;

  const {
    studentName = t('cert.defaultStudent', 'اسم الطالب'),
    examTarget = t('cert.defaultTarget', 'عنوان المنهج أو الاختبار'),
    score,
    date = null,
    verificationCode = '',
    academyName = t('cert.defaultInstitution', 'اسم الجهة التعليمية'),
    tajweedGrade = 'excellent',
  } = certData;

  const formattedDate = formatCertificateDate(date, currentLang);
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const verifyUrl =
    origin && verificationCode ? `${origin}/verify/${verificationCode}` : '';
  const qrCodeUrl = verifyUrl
    ? `https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${encodeURIComponent(verifyUrl)}`
    : '';

  const handlePrint = () => {
    window.print();
  };

  const gradeText =
    tajweedGrade === 'excellent'
      ? t('cert.gradeExcellent', 'امتياز')
      : t('cert.gradeGood', 'جيد');

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-semantic-bgPage/85 backdrop-blur-md overflow-y-auto font-cairo">
      {/* شريط الأزرار العلوي */}
      <div className="fixed top-4 end-4 z-50 flex items-center gap-3 print:hidden">
        <button
          type="button"
          onClick={handlePrint}
          className={`${UI.btnPrimary} px-5 py-2.5 rounded-xl text-xs font-extrabold inline-flex items-center gap-2 shadow-main cursor-pointer`}
        >
          <Printer className="w-4 h-4" />
          <span>{t('cert.printBtn', 'طباعة / تصدير')}</span>
        </button>
        <button
          type="button"
          onClick={onClose}
          className={`${UI.btnSecondary} p-2.5 rounded-xl cursor-pointer`}
          aria-label={t('common.close', 'إغلاق')}
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* قالب الشهادة التفاعلي والجاهز للطباعة */}
      <div className="w-full max-w-3xl my-8 print:m-0 print:w-full print:max-w-none">
        <div
          ref={printRef}
          className={`certificate-container ${UI.card} relative border-8 border-double border-semantic-actionPrimary/40 p-6 sm:p-8 md:p-12 rounded-2xl text-center shadow-main text-semantic-textPrimary overflow-hidden`}
          dir={isRtl ? 'rtl' : 'ltr'}
        >
          {/* الزوايا الزخرفية للشهادة */}
          <div className="absolute top-2 start-2 w-10 h-10 border-t-2 border-s-2 border-semantic-actionPrimary/60" />
          <div className="absolute top-2 end-2 w-10 h-10 border-t-2 border-e-2 border-semantic-actionPrimary/60" />
          <div className="absolute bottom-2 start-2 w-10 h-10 border-b-2 border-s-2 border-semantic-actionPrimary/60" />
          <div className="absolute bottom-2 end-2 w-10 h-10 border-b-2 border-e-2 border-semantic-actionPrimary/60" />

          {/* الهيدر */}
          <div className="flex flex-col sm:flex-row justify-between items-center gap-3 mb-6 border-b border-semantic-borderCard pb-4">
            <div className="text-start">
              <h4 className="text-sm font-extrabold text-semantic-actionPrimary">
                {academyName}
              </h4>
              <p className="text-[10px] text-semantic-textSecondary mt-0.5">
                {t('cert.subHeader', 'الشؤون التعليمية')}
              </p>
            </div>
            <Award className="w-10 h-10 text-semantic-actionPrimary shrink-0 mx-2" />
            <div className="text-end font-mono text-[10px] text-semantic-textSecondary">
              <span>{t('cert.verificationCode', 'رمز التحقق')}</span>
              <br />
              <strong className="text-semantic-textPrimary font-bold">
                {verificationCode || t('common.notAvailable', 'غير متوفر')}
              </strong>
            </div>
          </div>

          {/* العنوان الرئيسي */}
          <div className="my-6">
            <h1 className="text-2xl md:text-3xl font-black text-semantic-actionPrimary tracking-wide">
              {t('cert.certTitle', 'شهادة إتمام')}
            </h1>
            <p className="text-[10px] text-semantic-textSecondary mt-1 tracking-widest uppercase font-semibold">
              {t('cert.certSubTitle', 'توثيق رسمي')}
            </p>
          </div>

          {/* محتوى الشهادة */}
          <div className="my-8 leading-relaxed space-y-3">
            <p className="text-xs text-semantic-textSecondary">
              {t('cert.certBody1', 'يُشهد بأن المتعلم:')}
            </p>
            <div className="text-xl md:text-2xl font-black text-semantic-textPrimary my-3 underline decoration-semantic-actionPrimary/40 underline-offset-8">
              {studentName}
            </div>
            <p className="text-xs text-semantic-textSecondary">
              {t('cert.certBody2', 'قد أتم بنجاح:')}{' '}
              <span className="font-bold text-semantic-textPrimary">
                {examTarget}
              </span>
            </p>
            {score !== undefined && score !== null && (
              <p className="text-xs text-semantic-textSecondary">
                {t('cert.certBody3', 'النتيجة:')}{' '}
                <span className="font-bold text-semantic-success">{score}%</span>{' '}
                {t('cert.tajweedText', 'التقدير:')}{' '}
                <span className="font-bold text-semantic-textPrimary">
                  {gradeText}
                </span>
              </p>
            )}
          </div>

          {/* الفوتر: التاريخ، الـ QR، والاعتماد */}
          <div className="mt-10 pt-6 border-t border-semantic-borderCard grid grid-cols-1 sm:grid-cols-3 items-center gap-4 text-xs">
            <div className="text-start">
              <p className="text-semantic-textSecondary text-[10px]">
                {t('cert.issueDate', 'تاريخ الإصدار')}
              </p>
              <p className="font-bold text-semantic-textPrimary text-xs mt-0.5">
                {formattedDate || t('common.notAvailable', 'غير متوفر')}
              </p>
            </div>

            <div className="flex flex-col items-center justify-center">
              {qrCodeUrl ? (
                <div className="bg-semantic-surfaceCard p-1 rounded-lg shadow-main border border-semantic-borderCard">
                  <img
                    src={qrCodeUrl}
                    alt={t('cert.qrAlt', 'رمز التحقق')}
                    className="w-16 h-16 object-contain"
                  />
                </div>
              ) : (
                <div className="px-2.5 py-1.5 rounded-lg border border-semantic-borderCard text-[10px] text-semantic-textMuted">
                  {t('cert.qrUnavailable', 'بدون رمز تحقق')}
                </div>
              )}
              <span className="text-[9px] text-semantic-textSecondary mt-1 flex items-center gap-1 font-bold">
                <ShieldCheck className="w-3 h-3 text-semantic-success" />{' '}
                {t('cert.verified', 'موثق إلكترونياً')}
              </span>
            </div>

            <div className="text-end">
              <p className="text-semantic-textSecondary text-[10px]">
                {t('cert.signatureTitle', 'الاعتماد')}
              </p>
              <p className="font-bold text-semantic-actionPrimary text-xs mt-0.5">
                {t('cert.signatureValue', 'لجنة التقييم')}
              </p>
            </div>
          </div>
        </div>
      </div>

      <style>{`
        @media print {
          body * {
            visibility: hidden;
          }
          .certificate-container, .certificate-container * {
            visibility: visible;
          }
          .certificate-container {
            position: absolute;
            inset-inline-start: 0;
            top: 0;
            width: 100%;
          }
        }
      `}</style>
    </div>
  );
}
