import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Eye, Settings2, ChevronDown, ChevronUp } from 'lucide-react';
import { Card, Btn } from '@/components/UI/UI';

export default function TemplateSettings({ templateText, onNavigateToTemplates }) {
  const { t, i18n } = useTranslation();
  const isRtl = i18n?.dir ? i18n.dir() === 'rtl' : i18n.language?.startsWith('ar');
  const [isOpen, setIsOpen] = useState(false);

  return (
    <Card
      dir={isRtl ? 'rtl' : 'ltr'}
      className="p-3 card-surface rounded-xl mb-4 font-cairo"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <Eye className="w-4 h-4 text-semantic-success shrink-0" />
          <span className="text-xs font-bold text-semantic-textPrimary truncate">
            {t('reports.template_preview', 'قالب التقرير اليومي')}
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Btn
            variant="outline"
            onClick={onNavigateToTemplates}
            className="py-1 px-2.5 text-[11px] border-semantic-borderCard text-semantic-textSecondary hover:text-semantic-textPrimary hover:bg-semantic-surfaceSecondary flex items-center gap-1 rounded-lg"
          >
            <Settings2 size={12} className="shrink-0" />
            <span>{t('reports.edit_template', 'إدارة القوالب')}</span>
          </Btn>

          <button
            type="button"
            onClick={() => setIsOpen(!isOpen)}
            aria-label={t('reports.toggle_template', 'عرض أو إخفاء القالب')}
            className="text-semantic-textSecondary hover:text-semantic-textPrimary p-1 cursor-pointer transition-colors"
          >
            {isOpen ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
          </button>
        </div>
      </div>

      {isOpen && (
        <div
          dir="auto"
          className="mt-2.5 p-2.5 bg-semantic-surfaceInput border border-semantic-borderInput rounded-lg text-xs text-semantic-textSecondary font-mono whitespace-pre-wrap leading-relaxed"
        >
          {templateText || t('reports.no_template', 'لم يتم تحديد قالب بعد.')}
        </div>
      )}
    </Card>
  );
}
