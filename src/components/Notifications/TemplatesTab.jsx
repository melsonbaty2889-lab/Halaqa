/* src/components/Notifications/TemplatesTab.jsx */
import React, { useState } from 'react';
import { Plus, Save, Loader2, AlertCircle } from 'lucide-react';
import { Btn, Input } from '@/components/UI/UI';
import { Select } from '@/components/UI/Select';
import { UI } from '@/theme/styles';
import { getNotificationTypeLabel } from '@/constants/notificationConstants';
import { AVAILABLE_VARIABLES, getVariableLabel } from '@/data/reportTemplates';
import ChannelSelector from './ChannelSelector';

export default function TemplatesTab({
  t,
  currentLang,
  resolvedDirection,
  templates = [],
  selectedTemplate,
  isCreatingNew = false,
  loadingTemplates = false,
  savingTemplate = false,
  templateError = '',
  templateName,
  onTemplateNameChange,
  templateTitle,
  onTemplateTitleChange,
  templateEvent,
  onTemplateEventChange,
  templateLocale,
  onTemplateLocaleChange,
  templateBody,
  onTemplateBodyChange,
  templateChannels = [],
  onToggleTemplateChannel,
  triggerEventOptions = [],
  languageOptions = [],
  onNewTemplate,
  onSelectTemplate,
  onSaveTemplate,
}) {
  const [showSettings, setShowSettings] = useState(false);
  const [showVariables, setShowVariables] = useState(false);

  const variables = AVAILABLE_VARIABLES || [];
  const safeTemplateName = templateName || '';
  const safeTemplateBody = templateBody || '';

  return (
    <div className="grid grid-cols-1 md:grid-cols-12 gap-3.5 items-start">
      <div className={`${UI.card} p-3 md:col-span-4`}>
        <div className="flex items-center justify-between gap-2 mb-2.5">
          <span className="text-xs font-bold text-semantic-textPrimary">
            {t('comm.tmpl_list', 'القوالب')}
          </span>
          <button
            type="button"
            onClick={onNewTemplate}
            className="px-2.5 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1 cursor-pointer bg-semantic-actionPrimary/10 text-semantic-actionPrimary border border-semantic-actionPrimary/20"
          >
            <Plus size={12} />
            <span>{t('comm.new', 'جديد')}</span>
          </button>
        </div>

        {loadingTemplates ? (
          <div className="py-6 text-center text-semantic-actionPrimary">
            <Loader2 size={16} className="animate-spin mx-auto" />
          </div>
        ) : templates.length === 0 && !isCreatingNew ? (
          <div className="text-center py-4 text-[11px] text-semantic-textSecondary">
            {t('comm.no_tmpl', 'لا توجد قوالب محفوظة')}
          </div>
        ) : (
          <div className="flex md:flex-col gap-1.5 overflow-x-auto md:overflow-visible pb-1 md:pb-0">
            {templates.map((tmpl) => (
              <button
                key={tmpl.id}
                type="button"
                onClick={() => onSelectTemplate(tmpl)}
                className={`shrink-0 md:shrink w-44 md:w-full p-2.5 text-start rounded-xl border text-xs transition-all cursor-pointer ${
                  selectedTemplate?.id === tmpl.id && !isCreatingNew
                    ? 'bg-semantic-actionPrimary/10 border-semantic-actionPrimary text-semantic-actionPrimary font-bold'
                    : 'bg-semantic-surfaceInput border-semantic-borderInput text-semantic-textSecondary hover:border-semantic-actionPrimary/50'
                }`}
              >
                <div className="truncate">{tmpl.template_name}</div>
                <div className="flex items-center justify-between gap-1 text-[10px] opacity-75 mt-0.5">
                  <span className="truncate">
                    {getNotificationTypeLabel(tmpl.trigger_event, t)}
                  </span>
                  {tmpl.locale_code && (
                    <span className="uppercase shrink-0 px-1 py-0.2 rounded bg-semantic-surfaceCard border border-semantic-borderCard">
                      {tmpl.locale_code}
                    </span>
                  )}
                </div>
              </button>
            ))}
          </div>
        )}
      </div>

      <div className={`${UI.card} p-3.5 sm:p-4 md:col-span-8 space-y-3`}>
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-bold text-semantic-actionPrimary">
            {isCreatingNew
              ? t('comm.new_tmpl', 'قالب جديد')
              : t('comm.edit_tmpl', 'تعديل القالب')}
          </span>

          <div className="flex items-center gap-1.5">
            {variables.length > 0 && (
              <button
                type="button"
                onClick={() => setShowVariables((prev) => !prev)}
                className="px-2.5 py-1 rounded-lg text-[11px] font-semibold border border-semantic-borderInput bg-semantic-surfaceInput text-semantic-textSecondary hover:text-semantic-textPrimary cursor-pointer"
              >
                {t('comm.vars', 'المتغيرات')}
              </button>
            )}
            <button
              type="button"
              onClick={() => setShowSettings((prev) => !prev)}
              className="px-2.5 py-1 rounded-lg text-[11px] font-semibold border border-semantic-borderInput bg-semantic-surfaceInput text-semantic-textSecondary hover:text-semantic-textPrimary cursor-pointer"
            >
              {t('comm.settings', 'الإعدادات')}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block mb-1 text-[11px] font-semibold text-semantic-textSecondary">
              {t('comm.tmpl_name', 'اسم القالب')}
            </label>
            <Input
              type="text"
              placeholder={t('comm.tmpl_name_ph', 'مثال: تقرير المتابعة')}
              value={templateName}
              onChange={(e) => onTemplateNameChange(e.target.value)}
            />
          </div>
          <div>
            <label className="block mb-1 text-[11px] font-semibold text-semantic-textSecondary">
              {t('comm.tmpl_title', 'عنوان الرسالة')}
            </label>
            <Input
              type="text"
              placeholder={t('comm.tmpl_title_ph', 'مثال: ملخص المتابعة')}
              value={templateTitle}
              onChange={(e) => onTemplateTitleChange(e.target.value)}
            />
          </div>
        </div>

        {showSettings && (
          <div className="p-3 rounded-xl bg-semantic-surfaceInput/60 border border-semantic-borderInput space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Select
                label={t('comm.event_trigger', 'حدث التفعيل')}
                options={triggerEventOptions}
                value={templateEvent}
                onChange={onTemplateEventChange}
                placeholder={t('comm.select_event', 'اختر الحدث')}
                dir={resolvedDirection}
              />
             <Select
                label={t('comm.msg_lang', 'لغة الرسالة')}
                options={languageOptions}
                value={templateLocale}
                onChange={onTemplateLocaleChange}
                placeholder={t('comm.select_lang', 'اختر اللغة')}
                dir={resolvedDirection}
              />
            </div>

            <div>
              <label className="block mb-1 text-[11px] font-semibold text-semantic-textSecondary">
                {t('comm.channels', 'قنوات التوصيل')}
              </label>
              <ChannelSelector
                selectedChannels={templateChannels}
                onToggle={onToggleTemplateChannel}
              />
            </div>
          </div>
        )}

        {showVariables && variables.length > 0 && (
          <div className="flex flex-wrap gap-1.5 p-2 rounded-xl bg-semantic-surfaceInput/60 border border-semantic-borderInput">
            {variables.map((v, i) => {
              const varCode = v.key || v.code || '';
              return (
                <button
                  key={varCode || i}
                  type="button"
                  onClick={() =>
                    onTemplateBodyChange((prev) => `${prev}${prev ? ' ' : ''}${varCode}`)
                  }
                  className="px-2 py-1 rounded-lg text-[10px] font-mono bg-semantic-surfaceCard border border-semantic-borderCard text-semantic-actionPrimary hover:bg-semantic-actionPrimary/10 transition-colors cursor-pointer"
                >
                  + {getVariableLabel(v, currentLang, t)}
                </button>
              );
            })}
          </div>
        )}

        <div>
          <label className="block mb-1 text-[11px] font-semibold text-semantic-textSecondary">
            {t('comm.tmpl_body', 'نص القالب')}
          </label>
          <textarea
            rows={5}
            placeholder={t('comm.tmpl_body_ph', 'اكتب نص القالب...')}
            value={templateBody}
            onChange={(e) => onTemplateBodyChange(e.target.value)}
            className="w-full p-3 rounded-xl text-xs leading-relaxed resize-none bg-semantic-surfaceInput border border-semantic-borderInput text-semantic-textPrimary placeholder-semantic-textSecondary focus:outline-none focus:border-semantic-actionPrimary focus:ring-2 focus:ring-semantic-actionPrimary/20 transition-colors"
          />
        </div>

        {templateError && (
          <div
            role="alert"
            className="p-2.5 rounded-xl border border-semantic-danger/30 bg-semantic-danger/10 text-semantic-danger text-xs font-semibold flex items-center gap-2"
          >
            <AlertCircle size={15} className="shrink-0" />
            <span>{templateError}</span>
          </div>
        )}

        <Btn
          variant="primary"
          size="md"
          fullWidth
          onClick={onSaveTemplate}
          disabled={savingTemplate || !safeTemplateName.trim() || !safeTemplateBody.trim()}
          startIcon={
            savingTemplate ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />
          }
        >
          {t('comm.save_tmpl', 'حفظ القالب')}
        </Btn>
      </div>
    </div>
  );
}
