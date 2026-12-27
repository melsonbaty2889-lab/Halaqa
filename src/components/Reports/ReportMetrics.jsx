import React from 'react';
import { useTranslation } from 'react-i18next';
import { Send, CheckCircle2, Clock, AlertCircle, Users } from 'lucide-react';
import { Card, Btn } from '@/components/UI/UI';

export default function ReportMetrics({
  totalCount = 0,
  completionPercentage = 0,
  remainingCount = 0,
  unsentCount = 0,
  onBulkSend = null
}) {
  const { t, i18n } = useTranslation();
  const currentLang = i18n?.language || 'ar';
  const isRtl = i18n?.dir ? i18n.dir() === 'rtl' : currentLang.startsWith('ar');

  const roundedPercentage = Math.min(100, Math.max(0, Math.round(completionPercentage || 0)));

  return (
    <div className="flex flex-col gap-3 mb-4 font-cairo" dir={isRtl ? 'rtl' : 'ltr'}>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        <Card className="p-3 text-center card-surface rounded-xl relative overflow-hidden min-w-0">
          <div className="flex items-center justify-center gap-1.5 mb-1 min-w-0">
            <Users className="w-3.5 h-3.5 text-semantic-textSecondary shrink-0" />
            <span className="text-[11px] text-semantic-textSecondary font-semibold truncate">
              {t('reports.metrics.total', 'الإجمالي')}
            </span>
          </div>
          <span className="text-lg font-bold text-semantic-textPrimary">
            {totalCount}
          </span>
        </Card>

        <Card className="p-3 text-center card-surface rounded-xl relative overflow-hidden min-w-0">
          <div className="flex items-center justify-center gap-1.5 mb-1 min-w-0">
            <CheckCircle2 className="w-3.5 h-3.5 text-semantic-success shrink-0" />
            <span className="text-[11px] text-semantic-textSecondary font-semibold truncate">
              {t('reports.metrics.completion', 'نسبة الإنجاز')}
            </span>
          </div>
          <span className="text-lg font-bold text-semantic-success">
            {roundedPercentage}%
          </span>
          <div className="w-full bg-semantic-surfaceInput h-1 rounded-full mt-1.5 overflow-hidden">
            <div
              className="bg-semantic-success h-full transition-all duration-500"
              style={{ width: `${roundedPercentage}%` }}
            />
          </div>
        </Card>

        <Card className="p-3 text-center card-surface rounded-xl relative overflow-hidden min-w-0">
          <div className="flex items-center justify-center gap-1.5 mb-1 min-w-0">
            <Clock className="w-3.5 h-3.5 text-semantic-warning shrink-0" />
            <span className="text-[11px] text-semantic-textSecondary font-semibold truncate">
              {t('reports.metrics.remaining', 'المتبقي')}
            </span>
          </div>
          <span className="text-lg font-bold text-semantic-warning">
            {remainingCount}
          </span>
        </Card>

        <Card className="p-3 text-center card-surface rounded-xl relative overflow-hidden min-w-0">
          <div className="flex items-center justify-center gap-1.5 mb-1 min-w-0">
            <AlertCircle className="w-3.5 h-3.5 text-semantic-danger shrink-0" />
            <span className="text-[11px] text-semantic-textSecondary font-semibold truncate">
              {t('reports.metrics.unsent', 'غير مرسل')}
            </span>
          </div>
          <span className="text-lg font-bold text-semantic-danger">
            {unsentCount}
          </span>
        </Card>
      </div>

      {unsentCount > 0 && onBulkSend && (
        <Btn
          variant="primary"
          onClick={onBulkSend}
          className="w-full py-2.5 bg-semantic-success hover:bg-brandEmerald-dark border-0 text-semantic-textPrimary font-bold text-sm flex items-center justify-center gap-2 rounded-xl shadow-main transition-all cursor-pointer active:scale-[0.99]"
        >
          <Send className="w-4 h-4 shrink-0" />
          <span className="truncate">
            {t('reports.metrics.send_next', 'إرسال التالي تلقائياً ({{count}} متبقي)', {
              count: unsentCount
            })}
          </span>
        </Btn>
      )}
    </div>
  );
}
