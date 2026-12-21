import React, { useRef, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { X, Printer, ShieldCheck, Award } from 'lucide-react';
import { UI } from '@/theme/styles';
import { getText, formatExamDate } from '@/utils/textUtils';

const RTL_LANGS = ['ar', 'ur'];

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
  const baseLang = String(currentLang).split('-')[0].toLowerCase();
  const isRtl =
    isRtlProp !== undefined
      ? isRtlProp
      : RTL_LANGS.includes(baseLang);

  const tx = useCallback(
    (key, fallback, options) => getText(t, key, fallback, options),
    [t]
  );

  if (!isOpen || !certData) return null;

  const {
    studentName = tx('cert.defaultStudent', 'اسم الطالب'),
    examTarget = tx('cert.defaultTarget', 'عنوان المنهج أو الاختبار'),
    score,
    date = null,
    verificationCode = '',
    academyName = tx('cert.defaultInstitution', 'اسم الجهة التعليمية'),
    tajweedGrade = 'excellent',
  } = certData;

  const formattedDate = formatExamDate(date || new Date(), currentLang);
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
      ? tx('cert.gradeExcellent', 'امتياز')
      : tajweedGrade === 'good'
        ? tx('cert.gradeGood', 'جيد')
        : tx('exams.rating.needsWork', 'يحتاج متابعة');

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-semantic-bgPage/85 backdrop-blur-md overflow-y-auto font-cairo">
      <div className="fixed top-4 end-4 z-50 flex items-center gap-3 print:hidden">
        <button
          type="button"
          onClick={handlePrint}
          className={`${UI.btnPrimary} px-5 py-2.5 rounded-xl text-xs font-extrabold inline-flex items-center gap-2 shadow-main cursor-pointer`}
        >
          <Printer className="w-4 h-4" />
          <span>{tx('cert.printBtn', 'طباعة / تصدير')}</span>
        </button>
        <button
          type="button"
          onClick={onClose}
          className={`${UI.btnSecondary} p-2.5 rounded-xl cursor-pointer`}
          aria-label={tx('common.close', 'إغلاق')}
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="w-full max-w-3xl my-8 print:m-0 print:w-full print:max-w-none">
        <div
          ref={printRef}
          className={`certificate-container ${UI.card} relative border-8 border-double border-semantic-actionPrimary/40 p-6 sm:p-8 md:p-12 rounded-2xl text-center shadow-main text-semantic-textPrimary overflow-hidden`}
          dir={isRtl ? 'rtl' : 'ltr'}
        >
          <div className="absolute top-2 start-2 w-10 h-10 border-t-2 border-s-2 border-semantic-actionPrimary/60" />
          <div className="absolute top-2 end-2 w-10 h-10 border-t-2 border-e-2 border-semantic-actionPrimary/60" />
          <div className="absolute bottom-2 start-2 w-10 h-10 border-b-2 border-s-2 border-semantic-actionPrimary/60" />
          <div className="absolute bottom-2 end-2 w-10 h-10 border-b-2 border-e-2 border-semantic-actionPrimary/60" />

          <div className="flex flex-col sm:flex-row justify-between items-center gap-3 mb-6 border-b border-semantic-borderCard pb-4">
            <div className="text-start">
              <h4 className="text-sm font-extrabold text-semantic-actionPrimary">
                {academyName}
              </h4>
              <p className="text-[10px] text-semantic-textSecondary mt-0.5">
                {tx('cert.subHeader', 'الشؤون التعليمية')}
              </p>
            </div>
            <Award className="w-10 h-10 text-semantic-actionPrimary shrink-0 mx-2" />
            <div className="text-end font-mono text-[10px] text-semantic-textSecondary">
              <span>{tx('cert.verificationCode', 'رمز التحقق')}</span>
              <br />
              <strong className="text-semantic-textPrimary font-bold">
                {verificationCode || tx('common.notAvailable', 'غير متوفر')}
              </strong>
            </div>
          </div>

          <div className="my-6">
            <h1 className="text-2xl md:text-3xl font-black text-semantic-actionPrimary tracking-wide">
              {tx('cert.certTitle', 'شهادة إتمام')}
            </h1>
            <p className="text-[10px] text-semantic-textSecondary mt-1 tracking-widest uppercase font-semibold">
              {tx('cert.certSubTitle', 'توثيق رسمي')}
            </p>
          </div>

          <div className="my-8 leading-relaxed space-y-3">
            <p className="text-xs text-semantic-textSecondary">
              {tx('cert.certBody1', 'يُشهد بأن المتعلم:')}
            </p>
            <div className="text-xl md:text-2xl font-black text-semantic-textPrimary my-3 underline decoration-semantic-actionPrimary/40 underline-offset-8">
              {studentName}
            </div>
            <p className="text-xs text-semantic-textSecondary">
              {tx('cert.certBody2', 'قد أتم بنجاح:')}{' '}
              <span className="font-bold text-semantic-textPrimary">
                {examTarget}
              </span>
            </p>
            {score !== undefined && score !== null && (
              <p className="text-xs text-semantic-textSecondary">
                {tx('cert.certBody3', 'النتيجة:')}{' '}
                <span className="font-bold text-semantic-success">{score}%</span>{' '}
                {tx('cert.tajweedText', 'التقدير:')}{' '}
                <span className="font-bold text-semantic-textPrimary">
                  {gradeText}
                </span>
              </p>
            )}
          </div>

          <div className="mt-10 pt-6 border-t border-semantic-borderCard grid grid-cols-1 sm:grid-cols-3 items-center gap-4 text-xs">
            <div className="text-start">
              <p className="text-semantic-textSecondary text-[10px]">
                {tx('cert.issueDate', 'تاريخ الإصدار')}
              </p>
              <p className="font-bold text-semantic-textPrimary text-xs mt-0.5">
                {formattedDate || tx('common.notAvailable', 'غير متوفر')}
              </p>
            </div>

            <div className="flex flex-col items-center justify-center">
              {qrCodeUrl ? (
                <div className="bg-semantic-surfaceCard p-1 rounded-lg shadow-main border border-semantic-borderCard">
                  <img
                    src={qrCodeUrl}
                    alt={tx('cert.qrAlt', 'رمز التحقق')}
                    className="w-16 h-16 object-contain"
                  />
                </div>
              ) : (
                <div className="px-2.5 py-1.5 rounded-lg border border-semantic-borderCard text-[10px] text-semantic-textMuted">
                  {tx('cert.qrUnavailable', 'بدون رمز تحقق')}
                </div>
              )}
              <span className="text-[9px] text-semantic-textSecondary mt-1 flex items-center gap-1 font-bold">
                <ShieldCheck className="w-3 h-3 text-semantic-success" />{' '}
                {tx('cert.verified', 'موثق إلكترونياً')}
              </span>
            </div>

            <div className="text-end">
              <p className="text-semantic-textSecondary text-[10px]">
                {tx('cert.signatureTitle', 'الاعتماد')}
              </p>
              <p className="font-bold text-semantic-actionPrimary text-xs mt-0.5">
                {tx('cert.signatureValue', 'لجنة التقييم')}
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
