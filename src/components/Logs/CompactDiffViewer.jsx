// src/components/Logs/CompactDiffViewer.jsx
import React, { useMemo, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowLeftRight } from 'lucide-react';
import { TECHNICAL_KEYS, SUPPORTED_LANGS, toHumanValue } from './logs.config';

export default function CompactDiffViewer({ log, isAdvancedMode, onlyChanged, t: propT }) {
  const { t: hookT, i18n } = useTranslation();
  const translateFn = typeof propT === 'function' ? propT : hookT;

  const currentLang = useMemo(() => {
    const rawLang = String(i18n?.language || 'ar').toLowerCase();
    const matched = SUPPORTED_LANGS.find((code) => rawLang.startsWith(code));
    return matched || 'ar';
  }, [i18n?.language]);

  const formatSafeDisplay = useCallback(
    (val) => {
      const humanValue = toHumanValue(val, translateFn, currentLang);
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
    [translateFn, currentLang]
  );

  const getLabel = useCallback(
    (key) => {
      if (!key) return '';
      if (typeof translateFn === 'function') {
        const res = translateFn(`fields.${key}`, { defaultValue: key });
        if (typeof res === 'string' && res.trim() !== '') return res;
        if (res && typeof res === 'object') {
          return res[currentLang] || res.ar || res.en || key;
        }
      }
      return key;
    },
    [translateFn, currentLang]
  );

  const getText = useCallback(
    (key, fallback) => {
      if (typeof translateFn === 'function') {
        const res = translateFn(key, { defaultValue: fallback });
        if (typeof res === 'string' && res.trim() !== '') return res;
        if (res && typeof res === 'object') {
          return res[currentLang] || res.ar || res.en || fallback;
        }
      }
      return fallback;
    },
    [translateFn, currentLang]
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
          {getText('logs.onlyTechnicalFieldsChanged', 'جميع الحقول المعدلة ذات طابع تقني داخلي')}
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

  const displayData = log?.new_data || log?.old_data || {};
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
