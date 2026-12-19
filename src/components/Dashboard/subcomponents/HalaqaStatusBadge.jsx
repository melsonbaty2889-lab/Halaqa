import React from 'react';
import { RefreshCw, CheckCircle2, Hourglass } from 'lucide-react';
import { Badge } from '@/components/UI/Badge';

export const HalaqaStatusBadge = ({ isLive, isFinished, t }) => {
  const variant = isLive ? 'danger' : isFinished ? 'success' : 'primary';

  const statusLabel = isLive
    ? t('dashboard.status.live', 'مباشر')
    : isFinished
      ? t('dashboard.status.finished', 'مكتملة')
      : t('dashboard.status.scheduled', 'مجدولة');

  const StatusIcon = isLive ? RefreshCw : isFinished ? CheckCircle2 : Hourglass;

  return (
    <Badge
      variant={variant}
      className="px-2 py-0.5 min-h-0 rounded-full text-xs font-extrabold shrink-0"
    >
      <StatusIcon size={12} className={isLive ? 'animate-spin' : ''} />
      <span>{statusLabel}</span>
    </Badge>
  );
};
