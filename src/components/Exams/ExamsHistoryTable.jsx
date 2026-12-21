import React from 'react';
import { Loader2, Printer } from 'lucide-react';
import { UI } from '@/theme/styles';

export default function ExamsHistoryTable({
  tx,
  loadingLogs,
  filteredLogs,
  formatStudentName,
  getExamSummaryText,
  scopeLabelMap,
  formatExamDate,
  currentLang,
  issuingCertId,
  onPrintCertificate
}) {
  return (
    <div className={`${UI.card} p-5`}>
      {loadingLogs ? (
        <div className="text-center text-semantic-actionPrimary py-6 text-xs font-bold flex items-center justify-center gap-2">
          <Loader2 className="animate-spin w-4 h-4" />
          <span>{tx('exams.loadingLogs', 'جاري تحميل السجل...')}</span>
        </div>
      ) : filteredLogs.length === 0 ? (
        <div className="text-center text-semantic-textMuted py-8 text-xs">
          {tx('exams.noLogs', 'لا توجد اختبارات مسجلة.')}
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-start">
            <thead>
              <tr className="border-b border-semantic-borderCard text-semantic-textSecondary font-bold">
                <th className="pb-3 px-3 text-start">{tx('exams.table.student', 'المتعلم')}</th>
                <th className="pb-3 px-3 text-start">{tx('exams.table.scope', 'الموضوع')}</th>
                <th className="pb-3 px-3 text-center">{tx('exams.table.score', 'الدرجة')}</th>
                <th className="pb-3 px-3 text-center">{tx('exams.table.rating', 'التقدير')}</th>
                <th className="pb-3 px-3 text-center">{tx('exams.table.date', 'التاريخ')}</th>
                <th className="pb-3 px-3 text-center">{tx('exams.table.certificate', 'الشهادة')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-semantic-borderCard font-medium">
              {filteredLogs.map((log) => {
                const studentName =
                  formatStudentName(log.students?.name) ||
                  tx('exams.studentUnavailable', 'غير متوفر');
                const examSummary = getExamSummaryText(log);
                const scopeKey = log.exam_scope || log.exam_type;
                const canIssueCert = Number(log.final_score) >= 75;
                const isThisIssuing = issuingCertId === log.id;

                return (
                  <tr
                    key={log.id}
                    className="hover:bg-semantic-surfaceInput transition-colors text-semantic-textPrimary"
                  >
                    <td className="py-3.5 px-3 font-bold text-start">{studentName}</td>
                    <td className="py-3.5 px-3 text-start">
                      <span className="bg-semantic-surfaceInput border border-semantic-borderInput text-[10px] px-1.5 py-0.5 rounded text-semantic-textSecondary me-1.5">
                        {scopeLabelMap[scopeKey] || scopeKey || tx('exams.types.general', 'اختبار')}
                      </span>
                      <span className="text-semantic-textSecondary">{examSummary}</span>
                    </td>
                    <td
                      className={`py-3.5 px-3 text-center font-extrabold font-mono ${
                        log.final_score >= 90
                          ? 'text-semantic-success'
                          : log.final_score >= 75
                          ? 'text-semantic-actionPrimary'
                          : 'text-semantic-danger'
                      }`}
                    >
                      {log.final_score}%
                    </td>
                    <td className="py-3.5 px-3 text-center text-[11px] text-semantic-textSecondary">
                      {log.tajweed_grade === 'excellent'
                        ? tx('exams.rating.excellent', 'ممتاز')
                        : log.tajweed_grade === 'good'
                        ? tx('exams.rating.good', 'جيد')
                        : tx('exams.rating.needsWork', 'يحتاج متابعة')}
                    </td>
                    <td className="py-3.5 px-3 text-center text-semantic-textMuted font-mono text-[11px]">
                      {formatExamDate(log.date, currentLang)}
                    </td>
                    <td className="py-3.5 px-3 text-center">
                      <button
                        type="button"
                        onClick={() => onPrintCertificate(log)}
                        disabled={!canIssueCert || isThisIssuing}
                        className={`p-1.5 rounded-lg border text-[10px] font-bold inline-flex items-center gap-1.5 transition-all cursor-pointer ${
                          canIssueCert
                            ? 'bg-semantic-actionPrimary/10 text-semantic-actionPrimary border-semantic-actionPrimary/30 hover:bg-semantic-actionPrimary hover:text-semantic-textPrimary'
                            : 'bg-semantic-surfaceInput text-semantic-textMuted border-semantic-borderInput opacity-40 cursor-not-allowed'
                        }`}
                        title={tx('exams.viewCertTitle', 'عرض الشهادة')}
                      >
                        {isThisIssuing ? (
                          <Loader2 className="w-3 h-3 animate-spin" />
                        ) : (
                          <Printer className="w-3 h-3" />
                        )}
                        <span>{tx('exams.viewCert', 'عرض الشهادة')}</span>
                      </button>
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
