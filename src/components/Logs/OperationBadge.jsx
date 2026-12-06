// src/components/Logs/OperationBadge.jsx
import React from 'react';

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
  let badgeStyle =
    'bg-semantic-surfaceInput text-semantic-textSecondary border-semantic-borderInput';

  switch (operation) {
    case 'INSERT':
      opStr = getLabel('logs.insertOp', 'إضافة');
      badgeStyle =
        'bg-semantic-actionPrimary/10 text-semantic-actionPrimary border-semantic-actionPrimary/25 shadow-[0_0_8px_var(--color-action-primary-glow)]';
      break;
    case 'UPDATE':
      opStr = getLabel('logs.updateOp', 'تعديل');
      badgeStyle =
        'bg-semantic-actionPrimary/10 text-semantic-actionPrimary border-semantic-actionPrimary/25 shadow-[0_0_8px_var(--color-action-primary-glow)]';
      break;
    case 'DELETE':
      opStr = getLabel('logs.deleteOp', 'حذف');
      badgeStyle =
        'bg-semantic-dangerBg text-semantic-danger border-semantic-danger/30 shadow-[0_0_8px_var(--color-danger-bg)]';
      break;
    default:
      if (operation) {
        opStr = String(operation);
      }
      break;
  }

  return (
    <span
      className={`px-2 py-0.5 rounded-lg text-[10px] font-bold border shrink-0 inline-block text-center ${badgeStyle}`}
    >
      {opStr}
    </span>
  );
}
