/* src/components/Notifications/CommunicationHub.jsx */
import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Send, Radio, FileText, Sparkles, Bell,
  Plus, Save, Loader2, History, RefreshCw,
  MessageSquare, Mail, Sparkle, AlertCircle, Eye, X
} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { Btn, Input } from '@/components/UI/UI';
import PageLayout from '@/components/UI/PageLayout';
import { Select } from '@/components/UI/Select';
import { UI } from '@/theme/styles';
import { getSupportedLanguages } from '@/constants/languages';
import { handleDatabaseError } from '@/utils/errorHandler';
import { resolveLocalizedText } from '@/utils/formatters';
import { useWhatsApp } from '@/hooks/useWhatsApp';
import {
  AVAILABLE_VARIABLES,
  PRESET_TEMPLATES,
  getVariableLabel,
  getPresetTemplateContent
} from '@/data/reportTemplates';
import {
  NOTIFICATION_CHANNELS,
  NOTIFICATION_TYPES,
  getNotificationDirection,
  getNotificationTypeLabel,
  getNotificationTypeOptions,
  normalizeNotificationLocale,
} from '@/constants/notificationConstants';
import LivePreview from './LivePreview';

const formatPreviewDate = (lang) => {
  const locale = normalizeNotificationLocale(lang, 'ar');
  return new Intl.DateTimeFormat(locale, {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    numberingSystem: 'latn'
  }).format(new Date());
};

const formatLogDateTime = (value, lang) => {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const locale = normalizeNotificationLocale(lang, 'ar');
  return new Intl.DateTimeFormat(locale, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    numberingSystem: 'latn'
  }).format(date);
};

export default function CommunicationHub({ academyId, academyName }) {
  const { t, i18n } = useTranslation();
  const currentLang = i18n.language || 'ar';
  const resolvedDirection = i18n?.dir ? i18n.dir() : getNotificationDirection(currentLang);
  const isRtl = resolvedDirection === 'rtl';

  const { sendCustomMessage, sending: sendingWhatsApp } = useWhatsApp();

  const [activeTab, setActiveTab] = useState('broadcast');
  const [showMobilePreview, setShowMobilePreview] = useState(false);

  const [selectedChannels, setSelectedChannels] = useState([NOTIFICATION_CHANNELS.WHATSAPP]);
  const [targetAudience, setTargetAudience] = useState('all');
  const [broadcastTitle, setBroadcastTitle] = useState('');
  const [broadcastBody, setBroadcastBody] = useState('');
  const [isDispatching, setIsDispatching] = useState(false);
  const [broadcastStatus, setBroadcastStatus] = useState(null);

  const [templates, setTemplates] = useState([]);
  const [selectedTemplate, setSelectedTemplate] = useState(null);
  const [isCreatingNew, setIsCreatingNew] = useState(false);
  const [templateName, setTemplateName] = useState('');
  const [templateTitle, setTemplateTitle] = useState('');
  const [templateEvent, setTemplateEvent] = useState(NOTIFICATION_TYPES.RECITATION);
  const [templateLocale, setTemplateLocale] = useState(normalizeNotificationLocale(currentLang, 'ar'));
  const [templateBody, setTemplateBody] = useState('');
  const [templateChannels, setTemplateChannels] = useState([NOTIFICATION_CHANNELS.WHATSAPP]);
  const [savingTemplate, setSavingTemplate] = useState(false);
  const [loadingTemplates, setLoadingTemplates] = useState(false);
  const [templateError, setTemplateError] = useState('');

  const [logs, setLogs] = useState([]);
  const [loadingLogs, setLoadingLogs] = useState(false);

  const targetAudienceOptions = useMemo(() => [
    { value: 'all', label: t('comm.aud_all', 'جميع المستفيدين') },
    { value: 'present_today', label: t('comm.aud_present', 'الحاضرون اليوم') },
    { value: 'absent_today', label: t('comm.aud_absent', 'الغائبون اليوم') },
    { value: 'huffaz', label: t('comm.aud_huffaz', 'المتمون للمقرر') },
  ], [t]);

  const triggerEventOptions = useMemo(
    () => getNotificationTypeOptions(t, { locale: currentLang }),
    [t, currentLang]
  );

  const languageOptions = useMemo(() => {
    const langs = getSupportedLanguages(t) || [];
    return langs.map((lang) => ({
      value: lang.code,
      label: lang.nativeName && lang.nativeName !== lang.name
        ? `${lang.nativeName} (${lang.name})`
        : lang.name,
    }));
  }, [t]);

  const loadTemplateIntoForm = useCallback((tmpl) => {
    setTemplateError('');
    setSelectedTemplate(tmpl);
    setIsCreatingNew(false);
    setTemplateName(tmpl.template_name || '');
    setTemplateTitle(tmpl.title || '');
    setTemplateEvent(tmpl.trigger_event || NOTIFICATION_TYPES.RECITATION);
    setTemplateLocale(normalizeNotificationLocale(tmpl.locale_code || currentLang, 'ar'));
    setTemplateBody(tmpl.template_body || '');
    setTemplateChannels(tmpl.channels || [NOTIFICATION_CHANNELS.WHATSAPP]);
  }, [currentLang]);

  const fetchTemplates = useCallback(async () => {
    if (!academyId) return;
    setLoadingTemplates(true);
    try {
      const { data, error } = await supabase
        .from('notification_templates')
        .select('*')
        .eq('academy_id', academyId)
        .order('created_at', { ascending: false });
      if (error) throw error;
      setTemplates(data || []);
      if (data && data.length > 0 && !selectedTemplate && !isCreatingNew) {
        loadTemplateIntoForm(data[0]);
      }
    } catch (err) {
      setTemplateError(handleDatabaseError(err, 'fetch', currentLang));
    } finally {
      setLoadingTemplates(false);
    }
  }, [academyId, selectedTemplate, isCreatingNew, loadTemplateIntoForm, currentLang]);

  const fetchLogs = useCallback(async () => {
    if (!academyId) return;
    setLoadingLogs(true);
    try {
      const { data, error } = await supabase
        .from('notification_logs')
        .select('*')
        .eq('academy_id', academyId)
        .order('created_at', { ascending: false })
        .limit(30);
      if (error) throw error;
      setLogs(data || []);
    } catch (err) {
      console.error('Error fetching logs:', err);
    } finally {
      setLoadingLogs(false);
    }
  }, [academyId]);

  useEffect(() => {
    if (activeTab === 'templates') fetchTemplates();
    if (activeTab === 'logs') fetchLogs();
  }, [activeTab, fetchTemplates, fetchLogs]);

  const handleNewTemplate = () => {
    setTemplateError('');
    setSelectedTemplate(null);
    setIsCreatingNew(true);
    setTemplateName('');
    setTemplateTitle('');
    setTemplateEvent(NOTIFICATION_TYPES.RECITATION);
    setTemplateLocale(normalizeNotificationLocale(currentLang, 'ar'));
    setTemplateBody('');
    setTemplateChannels([NOTIFICATION_CHANNELS.WHATSAPP]);
  };

  const handleSaveTemplate = async () => {
    if (!templateName.trim() || !templateBody.trim() || !academyId) return;
    setSavingTemplate(true);
    setTemplateError('');
    const isUpdate = Boolean(selectedTemplate?.id);
    try {
      const payload = {
        academy_id: academyId,
        template_name: templateName.trim(),
        title: templateTitle.trim(),
        trigger_event: templateEvent,
        locale_code: templateLocale,
        template_body: templateBody,
        channels: templateChannels,
        is_active: true,
        updated_at: new Date().toISOString()
      };
      if (isUpdate) {
        const { error } = await supabase
          .from('notification_templates')
          .update(payload)
          .eq('id', selectedTemplate.id);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('notification_templates')
          .insert([payload]);
        if (error) throw error;
      }
      setIsCreatingNew(false);
      await fetchTemplates();
    } catch (err) {
      setTemplateError(handleDatabaseError(err, isUpdate ? 'update' : 'insert', currentLang));
    } finally {
      setSavingTemplate(false);
    }
  };

  const toggleChannel = (chId, target = 'broadcast') => {
    const setter = target === 'template' ? setTemplateChannels : setSelectedChannels;
    setter(prev => prev.includes(chId) ? prev.filter(c => c !== chId) : [...prev, chId]);
  };

  const currentAcademyDisplayName = useMemo(
    () => resolveLocalizedText(academyName, currentLang, t('comm.academy_default', 'الأكاديمية')),
    [academyName, currentLang, t]
  );

  const handleSendBroadcast = async () => {
    if (!academyId || !broadcastTitle.trim() || !broadcastBody.trim()) return;

    if (!selectedChannels.length) {
      setBroadcastStatus({
        type: 'error',
        text: t('comm.no_channel_selected', 'اختر قناة إرسال واحدة على الأقل.'),
      });
      return;
    }

    setIsDispatching(true);
    setBroadcastStatus(null);

    try {
      const formattedMessage = `*${broadcastTitle.trim()}* — ${currentAcademyDisplayName}\n\n${broadcastBody.trim()}`;

      let recipients = [];
      if (selectedChannels.includes(NOTIFICATION_CHANNELS.WHATSAPP)) {
        let query = supabase
          .from('students')
          .select('id, name, parent_whatsapp, parent_phone')
          .eq('academy_id', academyId);

        if (targetAudience === 'present_today' || targetAudience === 'absent_today') {
          const todayIso = new Date().toISOString().slice(0, 10);
          const statusFilter = targetAudience === 'present_today' ? 'present' : 'absent';
          const { data: attendanceRows, error: attError } = await supabase
            .from('attendance_records')
            .select('student_id')
            .eq('academy_id', academyId)
            .eq('record_date', todayIso)
            .eq('status', statusFilter);

          if (attError) throw attError;
          const ids = [...new Set((attendanceRows || []).map((r) => r.student_id).filter(Boolean))];
          if (ids.length === 0) {
            setBroadcastStatus({
              type: 'info',
              text: t('comm.no_recipients_audience', 'لا يوجد مستفيدون مطابقون للفئة المحددة اليوم.'),
            });
            return;
          }
          query = query.in('id', ids);
        }

        const { data: studentsData, error: studentsError } = await query;
        if (studentsError) throw studentsError;

        recipients = (studentsData || [])
          .map((s) => ({
            id: s.id,
            name: resolveLocalizedText(s.name, currentLang, ''),
            phone: s.parent_whatsapp || s.parent_phone || '',
          }))
          .filter((s) => Boolean(s.phone));

        if (recipients.length === 0) {
          setBroadcastStatus({
            type: 'error',
            text: t('comm.no_whatsapp_phones', 'لا توجد أرقام واتساب مسجلة للفئة المختارة.'),
          });
          return;
        }

        sendCustomMessage(recipients[0].phone, formattedMessage);
      }

      const logRows = selectedChannels.map((channel) => ({
        academy_id: academyId,
        channel_used: channel,
        trigger_event: NOTIFICATION_TYPES.ANNOUNCEMENT,
        status: channel === NOTIFICATION_CHANNELS.WHATSAPP ? 'sent' : 'queued',
        sent_text: formattedMessage,
        created_at: new Date().toISOString(),
      }));

      const { error: logError } = await supabase.from('notification_logs').insert(logRows);
      if (logError) {
        console.error('Error recording broadcast logs:', logError);
      }

      setBroadcastStatus({
        type: 'success',
        text:
          recipients.length > 1
            ? t(
                'comm.broadcast_opened_first',
                'تم فتح واتساب لأول مستفيد ({{count}} أرقام مطابقة للفئة).',
                { count: recipients.length }
              )
            : t('comm.broadcast_sent', 'تم تجهيز التعميم وتسجيله في سجل الإرسال.'),
      });

      if (activeTab === 'logs') {
        await fetchLogs();
      }
    } catch (err) {
      console.error('Broadcast dispatch error:', err);
      setBroadcastStatus({
        type: 'error',
        text: handleDatabaseError(err, 'insert', currentLang),
      });
    } finally {
      setIsDispatching(false);
    }
  };

  const previewText = useMemo(() => {
    const body = activeTab === 'broadcast' ? broadcastBody : templateBody;
    if (!body) return t('comm.preview_empty', 'معاينة نص الرسالة ستظهر هنا...');
    return body
      .replace(/\{student_name\}|\{\{student_name\}\}/g, t('comm.var_student', '[اسم الطالب]'))
      .replace(/\{date\}|\{\{date\}\}/g, formatPreviewDate(currentLang))
      .replace(/\{status\}|\{attendance_status\}|\{\{status\}\}|\{\{attendance_status\}\}/g, t('comm.var_attendance', '[حضور / غياب]'))
      .replace(/\{memorization\}|\{new_memorization\}|\{\{memorization\}\}|\{\{new_memorization\}\}/g, t('comm.var_new', '[الحفظ الجديد]'))
      .replace(/\{review\}|\{\{review\}\}/g, t('comm.var_review', '[المراجعة]'))
      .replace(/\{rating\}|\{session_grade\}|\{\{rating\}\}|\{\{session_grade\}\}/g, t('comm.var_grade', '[التقييم]'))
      .replace(/\{\{test_name\}\}/g, t('comm.var_test', '[اسم الاختبار]'))
      .replace(/\{\{score\}\}/g, t('comm.var_score', '[الدرجة]'))
      .replace(/\{\{notes\}\}/g, t('comm.var_notes', '[ملاحظات]'));
  }, [broadcastBody, templateBody, activeTab, currentLang, t]);

  const hubTabs = [
    { id: 'broadcast', label: t('comm.tab_broadcast', 'تعميم جماعي'), Icon: Send },
    { id: 'templates', label: t('comm.tab_templates', 'قوالب الرسائل'), Icon: FileText },
    { id: 'logs', label: t('comm.tab_logs', 'سجل الإرسال'), Icon: History },
  ];

  const channelOptions = [
    { id: NOTIFICATION_CHANNELS.WHATSAPP, label: 'WhatsApp', icon: <MessageSquare size={14} className="text-semantic-success shrink-0" /> },
    { id: NOTIFICATION_CHANNELS.EMAIL, label: 'Email', icon: <Mail size={14} className="text-semantic-actionPrimary shrink-0" /> },
    { id: NOTIFICATION_CHANNELS.APP, label: t('comm.app_notice', 'إشعار التطبيق'), icon: <Bell size={14} className="text-semantic-textSecondary shrink-0" /> },
  ];

  const labelClass = 'block mb-1 text-[11px] font-semibold text-semantic-textSecondary';
  const textareaClass = 'w-full p-3 rounded-xl text-xs leading-relaxed resize-none bg-semantic-surfaceInput border border-semantic-borderInput text-semantic-textPrimary placeholder-semantic-textSecondary focus:outline-none focus:border-semantic-actionPrimary focus:ring-2 focus:ring-semantic-actionPrimary/20 transition-colors';
  const sectionTitleClass = 'text-xs font-bold text-semantic-actionPrimary flex items-center gap-1.5';

  const renderChannelSelector = (activeList, target) => (
    <div className="grid grid-cols-3 gap-1.5 sm:gap-2">
      {channelOptions.map(ch => {
        const active = activeList.includes(ch.id);
        return (
          <button
            key={ch.id}
            type="button"
            onClick={() => toggleChannel(ch.id, target)}
            className={`min-w-0 px-2 py-2 sm:p-2.5 rounded-xl border text-[11px] sm:text-xs flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
              active
                ? 'bg-semantic-success/10 border-semantic-success text-semantic-success font-bold'
                : 'bg-semantic-surfaceInput border-semantic-borderInput text-semantic-textSecondary hover:border-semantic-borderHover hover:text-semantic-textPrimary'
            }`}
          >
            {ch.icon}
            <span className="truncate">{ch.label}</span>
          </button>
        );
      })}
    </div>
  );

  return (
    <PageLayout
      title={t('comm.hub_title', 'مركز التواصل')}
      subtitle={currentAcademyDisplayName}
      icon={Radio}
      hideToolbar
      isRtl={isRtl}
      t={t}
    >
      {/* شريط التبويب الموحد مع زر المعاينة على الموبايل */}
      <div className="flex items-center gap-2 min-w-0">
        <div className="grid grid-cols-3 flex-1 gap-1 p-1 rounded-xl border border-semantic-borderCard bg-semantic-surfaceCard/70 min-w-0">
          {hubTabs.map(({ id, label, Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTab(id)}
              className={`min-w-0 px-2 py-2 rounded-lg text-[11px] sm:text-xs font-bold transition-all flex items-center justify-center gap-1 cursor-pointer ${
                activeTab === id
                  ? 'bg-semantic-actionPrimary text-semantic-textPrimary shadow-main'
                  : 'text-semantic-textSecondary hover:text-semantic-textPrimary'
              }`}
            >
              <Icon size={13} className="shrink-0" />
              <span className="truncate">{label}</span>
            </button>
          ))}
        </div>

        {activeTab !== 'logs' && (
          <button
            type="button"
            onClick={() => setShowMobilePreview(true)}
            className="lg:hidden shrink-0 px-3 py-2.5 rounded-xl text-[11px] font-bold border border-semantic-borderCard bg-semantic-surfaceCard/80 text-semantic-textPrimary flex items-center gap-1 cursor-pointer"
          >
            <Eye size={13} />
            <span>{t('comm.preview', 'معاينة')}</span>
          </button>
        )}
      </div>

      {activeTab !== 'logs' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          <div className="lg:col-span-7 xl:col-span-8 flex flex-col gap-3 min-w-0">
            {activeTab === 'broadcast' && (
              <div className={`${UI.card} p-3.5 sm:p-5 space-y-3.5`}>
                <h2 className={sectionTitleClass}>
                  <Sparkles size={14} />
                  <span>{t('comm.bcast_title', 'إرسال تعميم جديد')}</span>
                </h2>

                <div>
                  <label className={labelClass}>{t('comm.channels', 'قنوات التوصيل')}</label>
                  {renderChannelSelector(selectedChannels, 'broadcast')}
                </div>

                <Select
                  label={t('comm.target', 'الفئة المستهدفة')}
                  options={targetAudienceOptions}
                  value={targetAudience}
                  onChange={setTargetAudience}
                  placeholder={t('comm.select_target', 'اختر الفئة')}
                  dir={resolvedDirection}
                />

                <div>
                  <label className={labelClass}>{t('comm.subject', 'العنوان')}</label>
                  <Input
                    type="text"
                    placeholder={t('comm.subject_ph', 'عنوان الرسالة أو الموضوع')}
                    value={broadcastTitle}
                    onChange={(e) => setBroadcastTitle(e.target.value)}
                  />
                </div>

                {(PRESET_TEMPLATES || []).length > 0 && (
                  <div>
                    <div className="flex items-center gap-1 mb-1.5 text-[11px] font-semibold text-semantic-textSecondary">
                      <Sparkle size={11} className="text-semantic-actionPrimary" />
                      <span>{t('comm.presets', 'قوالب سريعة')}</span>
                    </div>
                    <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                      {PRESET_TEMPLATES.map((preset, idx) => {
                        const { title: presetTitle, body: presetBody } = getPresetTemplateContent(preset, currentLang);
                        return (
                          <button
                            key={preset.id || idx}
                            type="button"
                            onClick={() => {
                              setBroadcastTitle(presetTitle || '');
                              setBroadcastBody(presetBody || '');
                            }}
                            className="shrink-0 px-2.5 py-1 rounded-lg text-[11px] bg-semantic-surfaceInput border border-semantic-borderInput text-semantic-textPrimary hover:border-semantic-actionPrimary/50 transition-colors cursor-pointer"
                          >
                            + {presetTitle}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                <div>
                  <label className={labelClass}>{t('comm.body', 'نص الرسالة')}</label>
                  <textarea
                    rows={5}
                    placeholder={t('comm.body_ph', 'اكتب نص الرسالة...')}
                    value={broadcastBody}
                    onChange={(e) => setBroadcastBody(e.target.value)}
                    className={textareaClass}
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
                  onClick={handleSendBroadcast}
                  disabled={isDispatching || sendingWhatsApp || !broadcastTitle.trim() || !broadcastBody.trim()}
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
            )}

            {activeTab === 'templates' && (
              <div className="grid grid-cols-1 md:grid-cols-12 gap-3.5 items-start">
                <div className={`${UI.card} p-3 md:col-span-4`}>
                  <div className="flex items-center justify-between gap-2 mb-2.5">
                    <span className="text-xs font-bold text-semantic-textPrimary">{t('comm.tmpl_list', 'القوالب')}</span>
                    <button
                      type="button"
                      onClick={handleNewTemplate}
                      className="px-2 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1 cursor-pointer bg-semantic-actionPrimary/10 text-semantic-actionPrimary border border-semantic-actionPrimary/20"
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
                      {templates.map(tmpl => (
                        <button
                          key={tmpl.id}
                          type="button"
                          onClick={() => loadTemplateIntoForm(tmpl)}
                          className={`shrink-0 md:shrink w-44 md:w-full p-2.5 text-start rounded-xl border text-xs transition-all cursor-pointer ${
                            selectedTemplate?.id === tmpl.id && !isCreatingNew
                              ? 'bg-semantic-actionPrimary/10 border-semantic-actionPrimary text-semantic-actionPrimary font-bold'
                              : 'bg-semantic-surfaceInput border-semantic-borderInput text-semantic-textSecondary hover:border-semantic-actionPrimary/50'
                          }`}
                        >
                          <div className="truncate">{tmpl.template_name}</div>
                          <div className="text-[10px] opacity-70 mt-0.5 truncate">
                            {getNotificationTypeLabel(tmpl.trigger_event, t)}
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div className={`${UI.card} p-3.5 sm:p-4 md:col-span-8 space-y-3`}>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className={labelClass}>{t('comm.tmpl_name', 'اسم القالب')}</label>
                      <Input
                        type="text"
                        placeholder={t('comm.tmpl_name_ph', 'مثال: تقرير المتابعة')}
                        value={templateName}
                        onChange={(e) => setTemplateName(e.target.value)}
                      />
                    </div>
                    <div>
                      <label className={labelClass}>{t('comm.tmpl_title', 'عنوان الرسالة')}</label>
                      <Input
                        type="text"
                        placeholder={t('comm.tmpl_title_ph', 'مثال: ملخص المتابعة')}
                        value={templateTitle}
                        onChange={(e) => setTemplateTitle(e.target.value)}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <Select
                      label={t('comm.event_trigger', 'حدث التفعيل')}
                      options={triggerEventOptions}
                      value={templateEvent}
                      onChange={setTemplateEvent}
                      placeholder={t('comm.select_event', 'اختر الحدث')}
                      dir={resolvedDirection}
                    />
                    <Select
                      label={t('comm.msg_lang', 'اللغة')}
                      options={languageOptions}
                      value={templateLocale}
                      onChange={setTemplateLocale}
                      placeholder={t('comm.select_lang', 'اختر اللغة')}
                      dir={resolvedDirection}
                    />
                  </div>

                  <div>
                    <label className={labelClass}>{t('comm.channels', 'قنوات التوصيل')}</label>
                    {renderChannelSelector(templateChannels, 'template')}
                  </div>

                  {(AVAILABLE_VARIABLES || []).length > 0 && (
                    <div>
                      <label className={labelClass}>{t('comm.vars', 'المتغيرات')}</label>
                      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                        {AVAILABLE_VARIABLES.map((v, i) => {
                          const varCode = v.key || v.code || '';
                          return (
                            <button
                              key={varCode || i}
                              type="button"
                              onClick={() => setTemplateBody(prev => `${prev}${prev ? ' ' : ''}${varCode}`)}
                              className="shrink-0 px-2 py-1 rounded-lg text-[10px] font-mono bg-semantic-surfaceInput border border-semantic-borderInput text-semantic-actionPrimary hover:bg-semantic-actionPrimary/10 transition-colors cursor-pointer"
                            >
                              + {getVariableLabel(v, currentLang)}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  <textarea
                    rows={5}
                    placeholder={t('comm.tmpl_body_ph', 'نص القالب...')}
                    value={templateBody}
                    onChange={(e) => setTemplateBody(e.target.value)}
                    className={textareaClass}
                  />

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
                    onClick={handleSaveTemplate}
                    disabled={savingTemplate || !templateName.trim() || !templateBody.trim()}
                    startIcon={savingTemplate ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
                  >
                    {t('comm.save_tmpl', 'حفظ القالب')}
                  </Btn>
                </div>
              </div>
            )}
          </div>

          {/* معاينة سطح المكتب */}
          <div className="hidden lg:flex lg:col-span-5 xl:col-span-4 lg:sticky lg:top-4 justify-center">
            <LivePreview
              isRtl={isRtl}
              title={broadcastTitle}
              templateTitle={templateTitle}
              currentAcademyDisplayName={currentAcademyDisplayName}
              previewText={previewText}
            />
          </div>
        </div>
      )}

      {/* نافذة معاينة الموبايل */}
      {activeTab !== 'logs' && showMobilePreview && (
        <div className="fixed inset-0 z-50 lg:hidden flex flex-col justify-end bg-black/60 backdrop-blur-xs">
          <div className="rounded-t-2xl border-t border-semantic-borderCard bg-semantic-surfaceCard p-4 space-y-3 max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-semantic-textPrimary">{t('comm.preview', 'معاينة الرسالة')}</span>
              <button
                type="button"
                onClick={() => setShowMobilePreview(false)}
                className="p-1.5 rounded-lg border border-semantic-borderInput text-semantic-textSecondary hover:text-semantic-textPrimary cursor-pointer"
                aria-label={t('common.close', 'إغلاق')}
              >
                <X size={16} />
              </button>
            </div>
            <div className="flex justify-center">
              <LivePreview
                isRtl={isRtl}
                title={broadcastTitle}
                templateTitle={templateTitle}
                currentAcademyDisplayName={currentAcademyDisplayName}
                previewText={previewText}
              />
            </div>
          </div>
        </div>
      )}

      {activeTab === 'logs' && (
        <div className={`${UI.card} p-3.5 sm:p-5`}>
          <div className="flex items-center justify-between gap-2 mb-3.5">
            <h2 className={sectionTitleClass}>
              <History size={14} />
              <span>{t('comm.logs_title', 'سجل الإرسال')}</span>
            </h2>
            <button
              type="button"
              onClick={fetchLogs}
              className="px-2.5 py-1.5 rounded-lg text-[11px] font-bold flex items-center gap-1.5 cursor-pointer border border-semantic-borderCard text-semantic-textSecondary hover:text-semantic-textPrimary"
            >
              <RefreshCw size={12} className={loadingLogs ? 'animate-spin' : ''} />
              <span>{t('comm.refresh', 'تحديث')}</span>
            </button>
          </div>

          {loadingLogs ? (
            <div className="py-10 text-center">
              <Loader2 size={20} className="animate-spin mx-auto mb-2 text-semantic-actionPrimary" />
              <span className="text-xs text-semantic-textSecondary">{t('comm.fetching_logs', 'جاري التحميل...')}</span>
            </div>
          ) : logs.length === 0 ? (
            <div className="text-center py-8 rounded-xl border border-dashed border-semantic-borderInput bg-semantic-surfaceInput/40">
              <History className="w-9 h-9 mx-auto mb-2 text-semantic-textSecondary opacity-60" />
              <p className="text-xs text-semantic-textSecondary">{t('comm.no_logs', 'لا توجد سجلات إرسال')}</p>
            </div>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-semantic-borderCard">
              <table className="w-full text-start text-xs text-semantic-textPrimary">
                <thead className="bg-semantic-surfaceInput/60">
                  <tr className="border-b border-semantic-borderCard text-[11px] text-semantic-textSecondary">
                    <th className="p-2.5 text-start font-bold whitespace-nowrap">{t('comm.col_channel', 'القناة')}</th>
                    <th className="p-2.5 text-start font-bold whitespace-nowrap">{t('comm.col_type', 'النوع')}</th>
                    <th className="p-2.5 text-start font-bold whitespace-nowrap">{t('comm.col_status', 'الحالة')}</th>
                    <th className="p-2.5 text-start font-bold whitespace-nowrap">{t('comm.col_text', 'النص')}</th>
                    <th className="p-2.5 text-start font-bold whitespace-nowrap">{t('comm.col_date', 'التاريخ')}</th>
                  </tr>
                </thead>
                <tbody>
                  {logs.map(log => {
                    const logType = log.trigger_event || log.notification_type;
                    return (
                      <tr
                        key={log.id}
                        className="border-b border-semantic-borderCard last:border-0 hover:bg-semantic-surfaceInput/50 transition-colors"
                      >
                        <td className="p-2.5 font-mono text-[10px] uppercase text-semantic-success">{log.channel_used}</td>
                        <td className="p-2.5 whitespace-nowrap text-semantic-textPrimary">
                          {logType ? getNotificationTypeLabel(logType, t) : '—'}
                        </td>
                        <td className="p-2.5">
                          <span
                            className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold border whitespace-nowrap ${
                              log.status === 'delivered' || log.status === 'sent'
                                ? 'bg-semantic-success/10 text-semantic-success border-semantic-success/20'
                                : 'bg-semantic-danger/10 text-semantic-danger border-semantic-danger/30'
                            }`}
                          >
                            {log.status}
                          </span>
                        </td>
                        <td className="p-2.5 max-w-xs truncate text-semantic-textSecondary">{log.sent_text}</td>
                        <td className="p-2.5 text-[10px] text-semantic-textSecondary whitespace-nowrap">
                          {formatLogDateTime(log.created_at, currentLang)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </PageLayout>
  );
}
