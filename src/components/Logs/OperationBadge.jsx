// src/components/Logs/OperationBadge.jsx
import React from 'react';
import { Badge } from '@/components/UI/Badge';

export default function OperationBadge({ operation, t }) {
  const getLabel = (key, fallback) => {
    if (typeof t === 'function') {
      const res = t(key, { defaultValue: fallback });
      if (typeof res === 'string' && res.trim() !== '') return res;
      if (res && typeof res === 'object') {
        return res.ar || res.en || fallback;
      }
    }
    return fallback;
  };

  let opStr = getLabel('logs.operation', 'عملية');
  let variant = 'default';

  switch (operation) {
    case 'INSERT':
      opStr = getLabel('logs.insertOp', 'إضافة');
      variant = 'primary';
      break;
    case 'UPDATE':
      opStr = getLabel('logs.updateOp', 'تعديل');
      variant = 'info';
      break;
    case 'DELETE':
      opStr = getLabel('logs.deleteOp', 'حذف');
      variant = 'danger';
      break;
    default:
      if (operation) {
        opStr = String(operation);
      }
      break;
  }

  return (
    <Badge
      variant={variant}
      className="px-2 py-0.5 min-h-0 rounded-lg text-xs font-bold shrink-0"
    >
      {opStr}
    </Badge>
  );
}
