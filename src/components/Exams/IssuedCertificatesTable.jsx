import React from 'react';
import { Loader2, Printer, ExternalLink, Copy, Check } from 'lucide-react';
import { UI } from '@/theme/styles';

export default function IssuedCertificatesTable({
  tx,
  loadingCertificates,
  filteredCertificates,
  studentNameMap,
  curriculumTitlesMap,
  formatExamDate,
  currentLang,
  copiedCode,
  onCopyCode,
  onOpenCertificate
}) {
  return (
    <div className={`${UI.card} p-5`}>
      {loadingCertificates ? (
        <div className="text-center text-semantic-actionPrimary py-6 text-xs font-bold flex items-center justify-center gap-2">
          <Loader2 className="animate-spin w-4 h-4" />
          <span>{tx('exams.loadingCertificates', 'جاري تحميل الشهادات الصادرة...')}</span>
        </div>
      ) : filteredCertificates.length === 0 ? (
        <div className="text-center text-semantic-textMuted py-8 text-xs">
          {tx('exams.noCertificates', 'لا توجد شهادات صادرة مطابقة للبحث.')}
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-start">
            <thead>
              <tr className="border-b border-semantic-borderCard text-semantic-textSecondary font-bold">
                <th className="pb-3 px-3 text-start">{tx('exams.table.student', 'المتعلم')}</th>
                <th className="pb-3 px-3 text-start">{tx('exams.table.curriculum', 'المنهج')}</th>
                <th className="pb-3 px-3 text-center">{tx('exams.table.score', 'الدرجة')}</th>
                <th className="pb-3 px-3 text-center">{tx('exams.table.code', 'رمز التحقق')}</th>
                <th className="pb-3 px-3 text-center">{tx('exams.table.date', 'التاريخ')}</th>
                <th className="pb-3 px-3 text-center">{tx('exams.table.actions', 'الإجراءات')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-semantic-borderCard font-medium">
              {filteredCertificates.map((cert) => {
                const meta =
                  cert?.metadata && typeof cert.metadata === 'object' ? cert.metadata : {};
                const scoreVal = meta.score ?? meta.exam_score ?? null;
                const code = cert?.verification_code || '';
                const verifyUrl =
                  cert?.verified_url ||
                  (typeof window !== 'undefined' && code
                    ? `${window.location.origin}/verify/${code}`
                    : '');

                return (
                  <tr
                    key={cert.id}
                    className="hover:bg-semantic-surfaceInput transition-colors text-semantic-textPrimary"
                  >
                    <td className="py-3.5 px-3 font-bold text-start">
                      {studentNameMap.get(String(cert.student_id)) ||
                        tx('exams.studentUnavailable', 'غير متوفر')}
                    </td>
                    <td className="py-3.5 px-3 text-start text-semantic-textSecondary">
                      {curriculumTitlesMap[cert.curriculum_id] || '—'}
                    </td>
                    <td className="py-3.5 px-3 text-center font-extrabold font-mono text-semantic-success">
                      {scoreVal !== null && scoreVal !== undefined ? `${scoreVal}%` : '—'}
                    </td>
                    <td className="py-3.5 px-3 text-center font-mono text-[11px]">
                      <div className="inline-flex items-center gap-1.5">
                        <span>{code || '—'}</span>
                        {code && (
                          <button
                            type="button"
                            onClick={() => onCopyCode(code)}
                            className="p-1 rounded hover:bg-semantic-surfaceSecondary text-semantic-textSecondary cursor-pointer"
                            title={tx('exams.copyCode', 'نسخ الرمز')}
                          >
                            {copiedCode === code ? (
                              <Check className="w-3 h-3 text-semantic-success" />
                            ) : (
                              <Copy className="w-3 h-3" />
                            )}
                          </button>
                        )}
                      </div>
                    </td>
                    <td className="py-3.5 px-3 text-center text-semantic-textMuted font-mono text-[11px]">
                      {formatExamDate(cert?.issued_at, currentLang)}
                    </td>
                    <td className="py-3.5 px-3 text-center">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onOpenCertificate(cert)}
                          className="p-1.5 rounded-lg border text-[10px] font-bold bg-semantic-actionPrimary/10 text-semantic-actionPrimary border-semantic-actionPrimary/30 hover:bg-semantic-actionPrimary hover:text-semantic-textPrimary inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Printer className="w-3 h-3" />
                          <span>{tx('exams.viewCert', 'عرض الشهادة')}</span>
                        </button>
                        {verifyUrl && (
                          <a
                            href={verifyUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="p-1.5 rounded-lg border text-[10px] font-bold bg-semantic-surfaceInput text-semantic-textSecondary border-semantic-borderInput hover:text-semantic-textPrimary inline-flex items-center gap-1"
                          >
                            <ExternalLink className="w-3 h-3" />
                            <span>{tx('exams.verify', 'تحقق')}</span>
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
    </div>
  );
}
