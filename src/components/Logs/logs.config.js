// src/components/Logs/logs.config.js

const SUPPORTED_LANGS = ['ar', 'en', 'fr', 'tr', 'ur', 'id'];

export const TECHNICAL_KEYS = [
  'id',
  'created_at',
  'updated_at',
  'student_id',
  'group_id',
  'halaqa_id',
  'academy_id',
  'user_id',
  'entity_id',
  'changed_by',
  'parent_id',
  'added_by',
  'avatar_url',
  'level_score',
  'current_surah_id',
  'last_payment_date',
  'next_payment_date',
  'last_activity_date',
  'current_quarter_index',
  'freeze_cards_remaining',
  'badges',
  'record_id',
  'ip_address'
];

const pickLocalizedField = (obj, lang) => {
  if (!obj || typeof obj !== 'object') return null;
  const order = [
    lang,
    'ar',
    'en',
    ...SUPPORTED_LANGS.filter((l) => l !== lang && l !== 'ar' && l !== 'en')
  ];
  for (const code of order) {
    const candidate = obj[code];
    if (typeof candidate === 'string' && candidate.trim() !== '') {
      return candidate;
    }
  }
  const fallbackKeys = ['full_name', 'name', 'title', 'label'];
  for (const k of fallbackKeys) {
    if (typeof obj[k] === 'string' && obj[k].trim() !== '') {
      return obj[k];
    }
  }
  return null;
};

export const toHumanValue = (val, t, lang = 'ar') => {
  if (val === null || val === undefined || val === '' || val === '{}') return '—';

  const normalizedLang = SUPPORTED_LANGS.find((c) => String(lang || '').toLowerCase().startsWith(c)) || 'ar';

  if (typeof val === 'boolean') {
    if (typeof t === 'function') {
      const translated = t(val ? 'values.true' : 'values.false', {
        defaultValue: val ? 'نعم' : 'لا'
      });
      if (typeof translated === 'string' && translated.trim() !== '') return translated;
    }
    return val ? 'نعم' : 'لا';
  }

  if (typeof val === 'object') {
    if (Array.isArray(val)) {
      if (val.length === 0) return '—';
      return val
        .map((item) => toHumanValue(item, t, normalizedLang))
        .filter((item) => item && item !== '—')
        .join(', ');
    }

    const localized = pickLocalizedField(val, normalizedLang);
    if (localized) return localized;

    try {
      return JSON.stringify(val);
    } catch {
      return '—';
    }
  }

  if (typeof val === 'string' && /^\d{4}-\d{2}-\d{2}(T|\b)/.test(val)) {
    const dateObj = new Date(val);
    if (!Number.isNaN(dateObj.getTime())) {
      try {
        return dateObj.toLocaleString(normalizedLang, {
          year: 'numeric',
          month: 'short',
          day: 'numeric',
          hour: '2-digit',
          minute: '2-digit'
        });
      } catch {
        return dateObj.toLocaleString('ar', {
          year: 'numeric',
          month: 'short',
          day: 'numeric',
          hour: '2-digit',
          minute: '2-digit'
        });
      }
    }
  }

  const strVal = String(val).trim();
  const lowerKey = strVal.toLowerCase();

  if (typeof t === 'function') {
    const translationKey = `values.${lowerKey}`;
    const translated = t(translationKey, { defaultValue: '' });
    if (translated && typeof translated === 'string' && translated !== translationKey) {
      return translated;
    }
    if (translated && typeof translated === 'object') {
      const picked = pickLocalizedField(translated, normalizedLang);
      if (picked) return picked;
    }
  }

  return strVal;
};
```[cite: 1, 4]

---

### 2. `src/components/Logs/OperationBadge.jsx`

```jsx
// src/components/Logs/OperationBadge.jsx
import React from 'react';

export default function OperationBadge({ operation, t, lang = 'ar' }) {
  const getLabel = (key, fallback) => {
    if (typeof t === 'function') {
      const res = t(key, { defaultValue: fallback });
      if (typeof res === 'string' && res.trim() !== '') return res;
      if (res && typeof res === 'object') {
        return res[lang] || res.ar || res.en || Object.values(res)[0] || fallback;
      }
    }
    return fallback;
  };

  const normalizedOp = String(operation || '').toUpperCase();

  let opStr = getLabel('logs.operation', 'عملية');
  let badgeStyle =
    'bg-semantic-surfaceInput text-semantic-textSecondary border-semantic-borderInput';

  switch (normalizedOp) {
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
      opStr = operation ? String(operation) : getLabel('logs.operation', 'عملية');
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
```[cite: 1, 3]

---

### 3. `src/components/Logs/CompactDiffViewer.jsx`

```jsx
// src/components/Logs/CompactDiffViewer.jsx
import React, { useMemo, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowLeftRight } from 'lucide-react';
import { TECHNICAL_KEYS, toHumanValue } from './logs.config';

const SUPPORTED_LANGS = ['ar', 'en', 'fr', 'tr', 'ur', 'id'];

export default function CompactDiffViewer({ log, isAdvancedMode, onlyChanged, t: propT }) {
  const { t: hookT, i18n } = useTranslation();
  const t = typeof propT === 'function' ? propT : hookT;

  const currentLang = useMemo(() => {
    const rawLang = String(i18n?.language || 'ar').toLowerCase();
    return SUPPORTED_LANGS.find((code) => rawLang.startsWith(code)) || 'ar';
  }, [i18n?.language]);

  const formatSafeDisplay = useCallback(
    (val) => {
      const humanValue = toHumanValue(val, t, currentLang);
      if (humanValue === null || humanValue === undefined) return '—';
      if (typeof humanValue === 'object') {
        try {
          return JSON.stringify(humanValue);
        } catch {
          return '—';
        }
      }
      return String(humanValue);
    },
    [t, currentLang]
  );

  const getLabel = useCallback(
    (key) => {
      if (!key) return '';
      if (typeof t === 'function') {
        const translated = t(`fields.${key}`, { defaultValue: '' });
        if (typeof translated === 'string' && translated.trim() !== '' && translated !== `fields.${key}`) {
          return translated;
        }
        if (translated && typeof translated === 'object') {
          return translated[currentLang] || translated.ar || translated.en || key;
        }
      }
      return key;
    },
    [t, currentLang]
  );

  const isUpdate = log?.operation === 'UPDATE' && log?.old_data && log?.new_data;

  if (isUpdate) {
    const allKeys = Array.from(
      new Set([...Object.keys(log.old_data || {}), ...Object.keys(log.new_data || {})])
    );

    const filteredKeys = allKeys.filter((key) => {
      if (!isAdvancedMode && TECHNICAL_KEYS.includes(key)) return false;

      const oldVal = formatSafeDisplay(log.old_data?.[key]);
      const newVal = formatSafeDisplay(log.new_data?.[key]);
      const isChanged = oldVal !== newVal;

      if (onlyChanged && !isChanged) return false;
      return true;
    });

    if (filteredKeys.length === 0) {
      return (
        <div className="text-[11px] text-semantic-textSecondary text-center py-2">
          {typeof t === 'function'
            ? t('logs.onlyTechnicalChanges', { defaultValue: 'جميع الحقول المعدلة ذات طابع تقني داخلي' })
            : 'جميع الحقول المعدلة ذات طابع تقني داخلي'}
        </div>
      );
    }

    return (
      <div className="space-y-1.5">
        <div className="divide-y divide-semantic-borderCard border border-semantic-borderCard rounded-xl bg-semantic-surfaceCard overflow-hidden">
          {filteredKeys.map((key) => {
            const oldVal = formatSafeDisplay(log.old_data?.[key]);
            const newVal = formatSafeDisplay(log.new_data?.[key]);
            const label = getLabel(key);

            return (
              <div
                key={key}
                className="p-2.5 text-xs flex flex-col gap-1.5 sm:flex-row sm:items-center sm:justify-between"
              >
                <span className="text-semantic-textSecondary font-medium text-[11px]">
                  {label}:
                </span>
                <div className="flex items-center gap-2 text-[11px] font-mono">
                  <span className="line-through text-semantic-danger bg-semantic-dangerBg px-2 py-0.5 rounded border border-semantic-danger/30">
                    {oldVal}
                  </span>
                  <ArrowLeftRight size={12} className="text-semantic-textSecondary shrink-0" />
                  <span className="text-semantic-actionPrimary font-bold bg-semantic-actionPrimary/10 px-2 py-0.5 rounded border border-semantic-actionPrimary/25">
                    {newVal}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  const displayData = log?.new_data || log?.old_data || log?.metadata || {};
  const entries = Object.entries(displayData).filter(([key, val]) => {
    if (!isAdvancedMode) {
      if (TECHNICAL_KEYS.includes(key)) return false;
      const strVal = formatSafeDisplay(val);
      if (!strVal || strVal === 'false' || strVal === '0' || strVal === '—') return false;
    }
    return true;
  });

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
      {entries.map(([key, val]) => {
        const label = getLabel(key);
        const formattedVal = formatSafeDisplay(val);

        return (
          <div
            key={key}
            className="flex items-center justify-between p-2.5 rounded-xl bg-semantic-surfaceCard border border-semantic-borderCard text-xs"
          >
            <span className="text-semantic-textSecondary text-[11px] font-medium">
              {label}
            </span>
            <span className="font-semibold text-semantic-textPrimary text-[11px] truncate max-w-[180px]">
              {formattedVal}
            </span>
          </div>
        );
      })}
    </div>
  );
}
