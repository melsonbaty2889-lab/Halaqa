import React from 'react';
import { useTranslation } from 'react-i18next';
import { Award, Printer } from 'lucide-react';
import {
  Card,
  Table,
  THead,
  TBody,
  TR,
  TH,
  TD,
  Badge,
  Btn,
  EmptyState,
  Skeleton
} from '@/components/UI';
import { formatExamDate } from '@/utils/textUtils';

export default function ExamsHistoryTable({
  loadingLogs,
  filteredLogs,
  formatStudentName,
  getExamSummaryText,
  scopeLabelMap,
  currentLang = 'ar',
  issuingCertId,
  onPrintCertificate
}) {
  const { t } = useTranslation();

  return (
    <Card className="p-4">
      {loadingLogs ? (
        <Skeleton className="h-32 w-full" />
      ) : filteredLogs.length === 0 ? (
        <EmptyState
          icon={Award}
          title={t('exams.noLogs', 'لا توجد اختبارات مسجلة.')}
        />
      ) : (
        <Table>
          <THead>
            <TR>
              <TH>{t('exams.table.student', 'الطالب')}</TH>
              <TH>{t('exams.table.scope', 'الموضوع')}</TH>
              <TH className="text-center">{t('exams.table.score', 'الدرجة')}</TH>
              <TH className="text-center">{t('exams.table.rating', 'التقدير')}</TH>
              <TH className="text-center">{t('exams.table.date', 'التاريخ')}</TH>
              <TH className="text-center">{t('exams.table.certificate', 'الشهادة')}</TH>
            </TR>
          </THead>
          <TBody>
            {filteredLogs.map((log) => {
              const studentName =
                (typeof formatStudentName === 'function'
                  ? formatStudentName(log.students?.name)
                  : '') || t('common.notAvailable', 'غير متوفر');
              const examSummary =
                typeof getExamSummaryText === 'function'
                  ? getExamSummaryText(log)
                  : log.notes || '—';
              const scopeKey = log.exam_scope || log.exam_type;
              const scoreNum = Number(log.final_score);
              const scoreVariant =
                scoreNum >= 90 ? 'success' : scoreNum >= 75 ? 'primary' : 'danger';
              const canIssueCert = scoreNum >= 75;
              const isThisIssuing = issuingCertId === log.id;

              return (
                <TR key={log.id} className="hover:bg-semantic-surfaceInput transition-colors">
                  <TD className="font-bold">{studentName}</TD>
                  <TD>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <Badge variant="neutral">
                        {scopeLabelMap?.[scopeKey] ||
                          scopeKey ||
                          t('exams.types.general', 'اختبار')}
                      </Badge>
                      <span className="text-semantic-textSecondary">{examSummary}</span>
                    </div>
                  </TD>
                  <TD className="text-center">
                    <Badge variant={scoreVariant} className="font-mono">
                      {log.final_score}%
                    </Badge>
                  </TD>
                  <TD className="text-center text-semantic-textSecondary">
                    {log.tajweed_grade === 'excellent'
                      ? t('exams.rating.excellent', 'ممتاز')
                      : log.tajweed_grade === 'good'
                        ? t('exams.rating.good', 'جيد')
                        : t('exams.rating.needsWork', 'متابعة')}
                  </TD>
                  <TD className="text-center font-mono text-[11px] text-semantic-textMuted">
                    {formatExamDate(log.date, currentLang || 'ar')}
                  </TD>
                  <TD className="text-center">
                    <Btn
                      variant="secondary"
                      size="sm"
                      disabled={!canIssueCert || isThisIssuing}
                      loading={isThisIssuing}
                      onClick={() => onPrintCertificate(log)}
                    >
                      {!isThisIssuing && <Printer className="w-3.5 h-3.5" />}
                      <span>{t('exams.viewCert', 'عرض الشهادة')}</span>
                    </Btn>
                  </TD>
                </TR>
              );
            })}
          </TBody>
        </Table>
      )}
    </Card>
  );
}
