import React, { useState, useMemo, useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Eye, Settings2, ChevronDown, ChevronUp, Copy, Check } from 'lucide-react';
import { Card, Btn } from '@/components/UI/UI';
import { getNotificationDirection } from '@/constants/notificationConstants';

const TOKEN_SPLIT_REGEX = /(\{\{[^}]+\}\})/g;
const TOKEN_EXACT_REGEX = /^\{\{[^}]+\}\}$/;

function renderTemplateLineWithTokens(line, isRtl) {
  const parts = String(line).split(TOKEN_SPLIT_REGEX);
  return parts.map((part, idx) => {
    if (!part) return null;
    if (TOKEN_EXACT_REGEX.test(part)) {
      return (
        <bdi
          key={idx}
          dir="ltr"
          className="inline-block px-1 py-0.5 mx-0.5 rounded bg-semantic-surfaceSecondary text-semantic-textPrimary font-mono text-[11px]"
        >
          {part}
        </bdi>
      );
    }
    return (
      <span key={idx} dir={isRtl ? 'rtl' : 'ltr'}>
        {part}
      </span>
    );
  });
}

async function copyTextToClipboard(text) {
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(text);
    return true;
  }

  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.setAttribute('readonly', '');
  textarea.style.position = 'fixed';
  textarea.style.opacity = '0';
  document.body.appendChild(textarea);
  textarea.select();
  const ok = document.execCommand('copy');
  document.body.removeChild(textarea);
  return ok;
}

export default function TemplateSettings({
  templateText,
  onNavigateToTemplates,
  localeCode,
}) {
  const { t, i18n } = useTranslation();
  const currentLang = String(localeCode || i18n?.language || 'ar').toLowerCase();
  const resolvedDirection = i18n?.dir ? i18n.dir() : getNotificationDirection(currentLang);
  const isRtl = resolvedDirection === 'rtl';
  const [isOpen, setIsOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const copyTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

  const lines = useMemo(() => {
    if (!templateText) return [];
    return String(templateText).split(/\r?\n/);
  }, [templateText]);

  const handleNavigate = () => {
    if (typeof onNavigateToTemplates === 'function') {
      onNavigateToTemplates();
    }
  };

  const handleCopyTemplate = async () => {
    if (!templateText) return;
    try {
      const ok = await copyTextToClipboard(templateText);
      if (!ok) return;
      setCopied(true);
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
      copyTimerRef.current = setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy template:', err);
    }
  };

  return (
    <Card
      dir={resolvedDirection}
      className="p-3 card-surface rounded-xl mb-4 font-cairo"
    >
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0 flex-wrap">
          <Eye className="w-4 h-4 text-semantic-success shrink-0" />
          <span className="text-xs font-bold text-semantic-textPrimary">
            {t('reports.template_preview', 'قالب التقرير اليومي')}
          </span>
          <span
            className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${
              templateText
                ? 'bg-semantic-success/10 text-semantic-success border-semantic-success/30'
                : 'bg-semantic-warning/10 text-semantic-warning border-semantic-warning/30'
            }`}
          >
            {templateText
              ? t('reports.template_active', 'مفعّل')
              : t('reports.template_missing', 'غير محدد')}
          </span>
        </div>

        <div className="flex items-center justify-between sm:justify-end gap-1.5 shrink-0">
          <div className="flex items-center gap-1.5">
            {templateText && (
              <Btn
                type="button"
                variant="outline"
                onClick={handleCopyTemplate}
                className="py-1 px-2 text-[11px] whitespace-nowrap border-semantic-borderCard text-semantic-textSecondary hover:text-semantic-textPrimary hover:bg-semantic-surfaceSecondary flex items-center gap-1 rounded-lg"
              >
                {copied ? (
                  <Check size={12} className="text-semantic-success shrink-0" />
                ) : (
                  <Copy size={12} className="shrink-0" />
                )}
                <span>
                  {copied
                    ? t('reports.copied_short', 'تم النسخ')
                    : t('reports.copy_template', 'نسخ')}
                </span>
              </Btn>
            )}

            <Btn
              type="button"
              variant="outline"
              onClick={handleNavigate}
              className="py-1 px-2.5 text-[11px] whitespace-nowrap border-semantic-borderCard text-semantic-textSecondary hover:text-semantic-textPrimary hover:bg-semantic-surfaceSecondary flex items-center gap-1 rounded-lg"
            >
              <Settings2 size={12} className="shrink-0" />
              <span>{t('reports.edit_template', 'إدارة القوالب')}</span>
            </Btn>
          </div>

          <button
            type="button"
            onClick={() => setIsOpen((prev) => !prev)}
            aria-expanded={isOpen}
            aria-label={t('reports.toggle_template', 'عرض أو إخفاء القالب')}
            className="text-semantic-textSecondary hover:text-semantic-textPrimary p-1 cursor-pointer transition-colors shrink-0"
          >
            {isOpen ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
          </button>
        </div>
      </div>

      {isOpen && (
        <div
          dir={isRtl ? 'rtl' : 'ltr'}
          className="mt-2.5 p-2.5 bg-semantic-surfaceInput border border-semantic-borderInput rounded-lg text-xs text-semantic-textSecondary leading-relaxed space-y-1 break-words"
        >
          {lines.length > 0 ? (
            lines.map((line, index) => (
              <div
                key={index}
                dir={isRtl ? 'rtl' : 'ltr'}
                className={isRtl ? 'text-right' : 'text-left'}
              >
                {line.trim() === '' ? '\u00A0' : renderTemplateLineWithTokens(line, isRtl)}
              </div>
            ))
          ) : (
            <div>{t('reports.no_template', 'لم يتم تحديد قالب بعد.')}</div>
          )}
        </div>
      )}
    </Card>
  );
}
