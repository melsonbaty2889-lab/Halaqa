/* src/components/Notifications/BroadcastTab.jsx */
import React, { useState, useMemo } from 'react';
import { Sparkles, Sparkle, Send, Loader2, AlertCircle } from 'lucide-react';
import { Btn, Input } from '@/components/UI/UI';
import { Select } from '@/components/UI/Select';
import { UI } from '@/theme/styles';
import { PRESET_TEMPLATES, getPresetTemplateContent } from '@/data/reportTemplates';
import ChannelSelector from './ChannelSelector';

export default function BroadcastTab({
  t,
  currentLang,
  resolvedDirection,
  selectedChannels = [],
  onToggleChannel,
  targetAudience,
  onTargetAudienceChange,
  targetAudienceOptions = [],
  teacherScope = 'all',
  onTeacherScopeChange,
  selectedHalaqaId = '',
  onSelectedHalaqaIdChange,
  selectedTeacherId = '',
  onSelectedTeacherIdChange,
  halaqas = [],
  teachersList = [],
  broadcastTitle,
  onBroadcastTitleChange,
  broadcastBody,
  onBroadcastBodyChange,
  broadcastStatus,
  isDispatching = false,
  sendingWhatsApp = false,
  onSendBroadcast,
}) {
  const [showPresets, setShowPresets] = useState(false);

  const presets = PRESET_TEMPLATES || [];

  const teacherScopeOptions = useMemo(
    () => [
      { value: 'all', label: t('comm.teacher_scope_all', 'كل المعلمين') },
      { value: 'halaqa', label: t('comm.teacher_scope_halaqa', 'معلمو حلقة معينة') },
      { value: 'single', label: t('comm.teacher_scope_single', 'معلم واحد') },
    ],
    [t]
  );

  const halaqaOptions = useMemo(
    () => (halaqas || []).map((h) => ({ value: h.id, label: h.name })),
    [halaqas]
  );

  const teacherOptions = useMemo(
    () => (teachersList || []).map((tr) => ({ value: tr.id, label: tr.name })),
    [teachersList]
  );

  const isTeachersAudience = targetAudience === 'teachers';

  return (
    <div className={`${UI.card} p-4 sm:p-5 space-y-3.5`}>
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-xs font-bold text-semantic-actionPrimary flex items-center gap-1.5">
          <Sparkles size={14} />
          <span>{t('comm.bcast_title', 'إرسال تعميم جديد')}</span>
        </h2>

        {presets.length > 0 && (
          <button
            type="button"
            onClick={() => setShowPresets((prev) => !prev)}
            className="px-2.5 py-1 rounded-lg text-[11px] font-semibold border border-semantic-borderInput bg-semantic-surfaceInput text-semantic-textSecondary hover:text-semantic-textPrimary cursor-pointer flex items-center gap-1"
          >
            <Sparkle size={12} className="text-semantic-actionPrimary" />
            <span>{t('comm.presets', 'قوالب سريعة')}</span>
          </button>
        )}
      </div>

      {showPresets && presets.length > 0 && (
        <div className="flex flex-wrap gap-1.5 p-2 rounded-xl bg-semantic-surfaceInput/60 border border-semantic-borderInput">
          {presets.map((preset, idx) => {
            const { title: presetTitle, body: presetBody } = getPresetTemplateContent(preset, currentLang);
            return (
              <button
                key={preset.id || idx}
                type="button"
                onClick={() => {
                  onBroadcastTitleChange(presetTitle || '');
                  onBroadcastBodyChange(presetBody || '');
                  setShowPresets(false);
                }}
                className="px-2.5 py-1 rounded-lg text-[11px] bg-semantic-surfaceCard border border-semantic-borderCard text-semantic-textPrimary hover:border-semantic-actionPrimary/50 cursor-pointer"
              >
                + {presetTitle}
              </button>
            );
          })}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
        <div className="md:col-span-7">
          <label className="block mb-1 text-[11px] font-semibold text-semantic-textSecondary">
            {t('comm.channels', 'قنوات التوصيل')}
          </label>
          <ChannelSelector selectedChannels={selectedChannels} onToggle={onToggleChannel} />
        </div>
        <div className="md:col-span-5">
          <Select
            label={t('comm.target', 'الفئة المستهدفة')}
            options={targetAudienceOptions}
            value={targetAudience}
            onChange={(val) => {
              onTargetAudienceChange(val);
              if (val !== 'teachers' && onTeacherScopeChange) {
                onTeacherScopeChange('all');
              }
            }}
            placeholder={t('comm.select_target', 'اختر الفئة')}
            dir={resolvedDirection}
          />
        </div>
      </div>

      {isTeachersAudience && (
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
          <div className={teacherScope === 'all' ? 'md:col-span-12' : 'md:col-span-6'}>
            <Select
              label={t('comm.teacher_scope', 'نطاق الإرسال للمعلمين')}
              options={teacherScopeOptions}
              value={teacherScope}
              onChange={(val) => {
                onTeacherScopeChange?.(val);
                if (val === 'all') {
                  onSelectedHalaqaIdChange?.('');
                  onSelectedTeacherIdChange?.('');
                }
              }}
              dir={resolvedDirection}
            />
          </div>

          {teacherScope === 'halaqa' && (
            <div className="md:col-span-6">
              <Select
                label={t('comm.select_halaqa', 'اختر الحلقة')}
                options={halaqaOptions}
                value={selectedHalaqaId}
                onChange={(val) => onSelectedHalaqaIdChange?.(val)}
                placeholder={t('comm.select_halaqa_ph', 'اختر الحلقة')}
                dir={resolvedDirection}
              />
            </div>
          )}

          {teacherScope === 'single' && (
            <div className="md:col-span-6">
              <Select
                label={t('comm.select_teacher', 'اختر المعلم')}
                options={teacherOptions}
                value={selectedTeacherId}
                onChange={(val) => onSelectedTeacherIdChange?.(val)}
                placeholder={t('comm.select_teacher_ph', 'اختر المعلم')}
                dir={resolvedDirection}
              />
            </div>
          )}
        </div>
      )}

      <div>
        <label className="block mb-1 text-[11px] font-semibold text-semantic-textSecondary">
          {t('comm.subject', 'العنوان')}
        </label>
        <Input
          type="text"
          placeholder={t('comm.subject_ph', 'عنوان الرسالة أو الموضوع')}
          value={broadcastTitle}
          onChange={(e) => onBroadcastTitleChange(e.target.value)}
        />
      </div>

      <div>
        <label className="block mb-1 text-[11px] font-semibold text-semantic-textSecondary">
          {t('comm.body', 'نص الرسالة')}
        </label>
        <textarea
          rows={5}
          placeholder={t('comm.body_ph', 'اكتب نص الرسالة...')}
          value={broadcastBody}
          onChange={(e) => onBroadcastBodyChange(e.target.value)}
          className="w-full p-3 rounded-xl text-xs leading-relaxed resize-none bg-semantic-surfaceInput border border-semantic-borderInput text-semantic-textPrimary placeholder-semantic-textSecondary focus:outline-none focus:border-semantic-actionPrimary focus:ring-2 focus:ring-semantic-actionPrimary/20 transition-colors"
        />
      </div>

      {broadcastStatus && (
        <div
          role="status"
          className={`p-2.5 rounded-xl border text-xs font-semibold flex items-center gap-2 ${
            broadcastStatus.type === 'success'
              ? 'border-semantic-success/30 bg-semantic-success/10 text-semantic-success'
              : broadcastStatus.type === 'info'
              ? 'border-semantic-info/30 bg-semantic-info/10 text-semantic-info'
              : 'border-semantic-danger/30 bg-semantic-danger/10 text-semantic-danger'
          }`}
        >
          <AlertCircle size={15} className="shrink-0" />
          <span>{broadcastStatus.text}</span>
        </div>
      )}

      <Btn
        variant="primary"
        size="md"
        fullWidth
        onClick={onSendBroadcast}
        disabled={
          isDispatching ||
          sendingWhatsApp ||
          !broadcastTitle.trim() ||
          !broadcastBody.trim() ||
          (isTeachersAudience && teacherScope === 'halaqa' && !selectedHalaqaId) ||
          (isTeachersAudience && teacherScope === 'single' && !selectedTeacherId)
        }
        startIcon={
          isDispatching || sendingWhatsApp ? (
            <Loader2 size={15} className="animate-spin" />
          ) : (
            <Send size={15} />
          )
        }
      >
        {t('comm.send_btn', 'إرسال التعميم الآن')}
      </Btn>
    </div>
  );
}
