import React from 'react';
import { useTranslation } from 'react-i18next';
import { Award, Printer, ExternalLink, Copy, Check } from 'lucide-react';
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

export default function IssuedCertificatesTable({
  loadingCertificates,
  filteredCertificates,
  studentNameMap,
  curriculumTitlesMap,
  currentLang = 'ar',
  copiedCode,
  onCopyCode,
  onOpenCertificate
}) {
  const { t } = useTranslation();

  return (
    <Card className="p-4">
      {loadingCertificates ? (
        <Skeleton className="h-32 w-full" />
      ) : filteredCertificates.length === 0 ? (
        <EmptyState
          icon={Award}
          title={t('exams.noCertificates', 'لا توجد شهادات مطابقة.')}
        />
      ) : (
        <Table>
          <THead>
            <TR>
              <TH>{t('exams.table.student', 'الطالب')}</TH>
              <TH>{t('exams.table.curriculum', 'المنهج أو البرنامج')}</TH>
              <TH className="text-center">{t('exams.table.score', 'الدرجة')}</TH>
              <TH className="text-center">{t('exams.table.code', 'الرمز')}</TH>
              <TH className="text-center">{t('exams.table.date', 'التاريخ')}</TH>
              <TH className="text-center">{t('common.actions', 'الإجراءات')}</TH>
            </TR>
          </THead>
          <TBody>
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
                <TR key={cert.id} className="hover:bg-semantic-surfaceInput transition-colors">
                  <TD className="font-bold">
                    {studentNameMap?.get(String(cert.student_id)) ||
                      t('common.notAvailable', 'غير متوفر')}
                  </TD>
                  <TD className="text-semantic-textSecondary">
                    {curriculumTitlesMap?.[cert.curriculum_id] || '—'}
                  </TD>
                  <TD className="text-center">
                    {scoreVal !== null && scoreVal !== undefined ? (
                      <Badge variant="success" className="font-mono">
                        {scoreVal}%
                      </Badge>
                    ) : (
                      '—'
                    )}
                  </TD>
                  <TD className="text-center font-mono text-[11px]">
                    <div className="inline-flex items-center gap-1.5">
                      <span>{code || '—'}</span>
                      {code && (
                        <button
                          type="button"
                          onClick={() => onCopyCode(code)}
                          className="p-1 rounded hover:bg-semantic-surfaceSecondary text-semantic-textSecondary cursor-pointer"
                          aria-label={t('exams.copyCode', 'نسخ الرمز')}
                        >
                          {copiedCode === code ? (
                            <Check className="w-3.5 h-3.5 text-semantic-success" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>
                      )}
                    </div>
                  </TD>
                  <TD className="text-center font-mono text-[11px] text-semantic-textMuted">
                    {formatExamDate(cert?.issued_at, currentLang || 'ar')}
                  </TD>
                  <TD className="text-center">
                    <div className="inline-flex items-center gap-2">
                      <Btn
                        variant="secondary"
                        size="sm"
                        onClick={() => onOpenCertificate(cert)}
                      >
                        <Printer className="w-3.5 h-3.5" />
                        <span>{t('exams.viewCert', 'عرض الشهادة')}</span>
                      </Btn>
                      {verifyUrl && (
                        <a
                          href={verifyUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[11px] font-bold text-semantic-actionPrimary hover:underline"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                          <span>{t('exams.verify', 'تحقق')}</span>
                        </a>
                      )}
                    </div>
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
