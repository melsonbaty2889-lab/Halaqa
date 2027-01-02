/* src/components/Notifications/CommunicationHub.jsx */
import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Send, Radio, FileText, History, Eye, X } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import PageLayout from '@/components/UI/PageLayout';
import { getSupportedLanguages } from '@/constants/languages';
import { handleDatabaseError } from '@/utils/errorHandler';
import { resolveLocalizedText } from '@/utils/formatters';
import { useWhatsApp } from '@/hooks/useWhatsApp';
import {
  NOTIFICATION_CHANNELS,
  NOTIFICATION_TYPES,
  getNotificationDirection,
  getNotificationTypeOptions,
  normalizeNotificationLocale,
} from '@/constants/notificationConstants';
import BroadcastTab from './BroadcastTab';
import TemplatesTab from './TemplatesTab';
import LogsTab from './LogsTab';
import LivePreview from './LivePreview';

const formatPreviewDate = (lang) => {
  const locale = normalizeNotificationLocale(lang, 'ar');
  return new Intl.DateTimeFormat(locale, {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    numberingSystem: 'latn',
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
    numberingSystem: 'latn',
  }).format(date);
};

const renderBroadcastTemplate = (text, vars = {}) => {
  if (!text) return '';

  const replacements = {
    student_name: vars.studentName || '',
    date: vars.date || '',
    status: vars.status || '',
    attendance_status: vars.status || '',
    memorization: vars.memorization || '',
    new_memorization: vars.memorization || '',
    review: vars.review || '',
    rating: vars.rating || '',
    session_grade: vars.rating || '',
    test_name: vars.testName || '',
    score: vars.score || '',
    notes: vars.notes || '',
    academy_name: vars.academyName || '',
  };

  return String(text).replace(
    /\{\{\s*([a-zA-Z0-9_]+)\s*\}\}|\{\s*([a-zA-Z0-9_]+)\s*\}/g,
    (match, doubleKey, singleKey) => {
      const key = (doubleKey || singleKey || '').trim();
      if (Object.prototype.hasOwnProperty.call(replacements, key) && replacements[key] !== '') {
        return replacements[key];
      }
      return '';
    }
  );
};

const normalizePhone = (value) => String(value || '').replace(/[^\d+]/g, '').trim();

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
  const [teacherScope, setTeacherScope] = useState('all');
  const [selectedHalaqaId, setSelectedHalaqaId] = useState('');
  const [selectedTeacherId, setSelectedTeacherId] = useState('');
  const [halaqas, setHalaqas] = useState([]);
  const [teachersList, setTeachersList] = useState([]);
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
  const [logsError, setLogsError] = useState('');

  useEffect(() => {
    if (!broadcastStatus) return;
    const timer = setTimeout(() => setBroadcastStatus(null), 5000);
    return () => clearTimeout(timer);
  }, [broadcastStatus]);

  useEffect(() => {
    setBroadcastStatus(null);
  }, [
    activeTab,
    broadcastTitle,
    broadcastBody,
    targetAudience,
    teacherScope,
    selectedHalaqaId,
    selectedTeacherId,
    selectedChannels,
  ]);

  const targetAudienceOptions = useMemo(
    () => [
      { value: 'all', label: t('comm.aud_all', 'جميع المستفيدين (أولياء الأمور)') },
      { value: 'present_today', label: t('comm.aud_present', 'الحاضرون اليوم') },
      { value: 'absent_today', label: t('comm.aud_absent', 'الغائبون اليوم') },
      { value: 'huffaz', label: t('comm.aud_huffaz', 'المتمون للمقرر') },
      { value: 'teachers', label: t('comm.aud_teachers', 'المعلمون') },
      { value: 'students', label: t('comm.aud_students', 'الطلاب (عبر ولي الأمر)') },
    ],
    [t]
  );

  const triggerEventOptions = useMemo(
    () => getNotificationTypeOptions(t, { locale: currentLang }),
    [t, currentLang]
  );

  const languageOptions = useMemo(() => {
    const langs = getSupportedLanguages(t) || [];
    return langs.map((lang) => ({
      value: lang.code,
      label:
        lang.nativeName && lang.nativeName !== lang.name
          ? `${lang.nativeName} (${lang.name})`
          : lang.name,
    }));
  }, [t]);

  const currentAcademyDisplayName = useMemo(
    () => resolveLocalizedText(academyName, currentLang, t('comm.academy_default', 'الأكاديمية')),
    [academyName, currentLang, t]
  );

  const hubSubtitle = useMemo(
    () => t('comm.hub_subtitle', 'إدارة التعاميم والقوالب وسجل الإرسال'),
    [t]
  );

  const loadTemplateIntoForm = useCallback(
    (tmpl) => {
      setTemplateError('');
      setSelectedTemplate(tmpl);
      setIsCreatingNew(false);
      setTemplateName(tmpl.template_name || '');
      setTemplateTitle(tmpl.title || '');
      setTemplateEvent(tmpl.trigger_event || NOTIFICATION_TYPES.RECITATION);
      setTemplateLocale(normalizeNotificationLocale(tmpl.locale_code || currentLang, 'ar'));
      setTemplateBody(tmpl.template_body || '');
      setTemplateChannels(tmpl.channels || [NOTIFICATION_CHANNELS.WHATSAPP]);
    },
    [currentLang]
  );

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
    setLogsError('');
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
      setLogsError(handleDatabaseError(err, 'fetch', currentLang));
    } finally {
      setLoadingLogs(false);
    }
  }, [academyId, currentLang]);

  const fetchTeachersAndHalaqas = useCallback(async () => {
    if (!academyId) return;
    try {
      const [relsRes, halaqasRes] = await Promise.all([
        supabase.from('academy_teachers').select('teacher_id').eq('academy_id', academyId),
        supabase
          .from('halaqas')
          .select('id, name, teacher_id')
          .eq('academy_id', academyId)
          .eq('is_archived', false),
      ]);

      if (!halaqasRes.error) {
        setHalaqas(
          (halaqasRes.data || []).map((h) => ({
            id: h.id,
            teacher_id: h.teacher_id || null,
            name: resolveLocalizedText(h.name, currentLang, h.id),
          }))
        );
      }

      const teacherIds = [...new Set((relsRes.data || []).map((r) => r.teacher_id).filter(Boolean))];
      if (teacherIds.length === 0) {
        setTeachersList([]);
        return;
      }

      const { data: teachersData, error: teachersError } = await supabase
        .from('teachers')
        .select('id, name, phone, email, user_id')
        .in('id', teacherIds);

      if (teachersError) throw teachersError;

      setTeachersList(
        (teachersData || []).map((tr) => ({
          id: tr.id,
          user_id: tr.user_id || null,
          name: resolveLocalizedText(tr.name, currentLang, tr.id),
          phone: normalizePhone(tr.phone),
          email: tr.email || '',
        }))
      );
    } catch (err) {
      console.error('Error fetching teachers/halaqas:', err);
    }
  }, [academyId, currentLang]);

  useEffect(() => {
    if (activeTab === 'templates') fetchTemplates();
    if (activeTab === 'logs') fetchLogs();
    if (activeTab === 'broadcast' && targetAudience === 'teachers') {
      fetchTeachersAndHalaqas();
    }
  }, [activeTab, targetAudience, fetchTemplates, fetchLogs, fetchTeachersAndHalaqas]);

  useEffect(() => {
    if (!selectedTemplate && isCreatingNew) {
      setTemplateLocale(normalizeNotificationLocale(currentLang, 'ar'));
    }
  }, [currentLang, selectedTemplate, isCreatingNew]);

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
        updated_at: new Date().toISOString(),
      };
      if (isUpdate) {
        const { error } = await supabase
          .from('notification_templates')
          .update(payload)
          .eq('id', selectedTemplate.id)
          .eq('academy_id', academyId);
        if (error) throw error;
      } else {
        const { error } = await supabase.from('notification_templates').insert([payload]);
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

  const toggleBroadcastChannel = (chId) => {
    setSelectedChannels((prev) =>
      prev.includes(chId) ? prev.filter((c) => c !== chId) : [...prev, chId]
    );
  };

  const toggleTemplateChannel = (chId) => {
    setTemplateChannels((prev) =>
      prev.includes(chId) ? prev.filter((c) => c !== chId) : [...prev, chId]
    );
  };

  const resolveRecipientsForAudience = useCallback(
    async ({ requirePhone = true } = {}) => {
      if (targetAudience === 'teachers') {
        const { data: rels, error: relsError } = await supabase
          .from('academy_teachers')
          .select('teacher_id')
          .eq('academy_id', academyId);

        if (relsError) throw relsError;

        let teacherIds = [...new Set((rels || []).map((r) => r.teacher_id).filter(Boolean))];
        if (teacherIds.length === 0) return [];

        if (teacherScope === 'single' && selectedTeacherId) {
          teacherIds = teacherIds.filter((id) => id === selectedTeacherId);
        } else if (teacherScope === 'halaqa' && selectedHalaqaId) {
          const { data: halaqaRow, error: halaqaError } = await supabase
            .from('halaqas')
            .select('teacher_id')
            .eq('academy_id', academyId)
            .eq('id', selectedHalaqaId)
            .maybeSingle();

          if (halaqaError) throw halaqaError;

          const halaqaTeacherId = halaqaRow?.teacher_id;
          if (!halaqaTeacherId) return [];
          teacherIds = teacherIds.filter((id) => id === halaqaTeacherId);
        }

        if (teacherIds.length === 0) return [];

        const { data: teachersData, error: teachersError } = await supabase
          .from('teachers')
          .select('id, name, phone, email, user_id')
          .in('id', teacherIds);

        if (teachersError) throw teachersError;

        const seenKeys = new Set();
        return (teachersData || [])
          .map((tr) => ({
            id: tr.id,
            user_id: tr.user_id || null,
            name: resolveLocalizedText(tr.name, currentLang, ''),
            phone: normalizePhone(tr.phone),
            email: tr.email || '',
          }))
          .filter((tr) => {
            const key = requirePhone ? tr.phone : tr.phone || tr.user_id || tr.id;
            if (!key || seenKeys.has(key)) return false;
            if (requirePhone && !tr.phone) return false;
            seenKeys.add(key);
            return true;
          });
      }

      let studentQuery = supabase
        .from('students')
        .select('id, name, parent_id, is_archived')
        .eq('academy_id', academyId)
        .eq('is_archived', false);

      if (targetAudience === 'present_today' || targetAudience === 'absent_today') {
        const todayIso = new Date().toISOString().slice(0, 10);
        const statusFilter = targetAudience === 'present_today' ? 'present' : 'absent';

        const { data: attendanceRows, error: attError } = await supabase
          .from('attendance')
          .select('student_id')
          .eq('academy_id', academyId)
          .eq('date', todayIso)
          .eq('status', statusFilter);

        if (attError) throw attError;

        const ids = [...new Set((attendanceRows || []).map((r) => r.student_id).filter(Boolean))];
        if (ids.length === 0) return [];
        studentQuery = studentQuery.in('id', ids);
      }

      const { data: studentsData, error: studentsError } = await studentQuery;
      if (studentsError) throw studentsError;

      const studentIds = (studentsData || []).map((s) => s.id).filter(Boolean);
      let guardiansByStudent = new Map();

      if (studentIds.length > 0) {
        const { data: guardiansData } = await supabase
          .from('student_guardians')
          .select('student_id, parent_id, can_receive_notifications, is_primary')
          .in('student_id', studentIds);

        if (Array.isArray(guardiansData)) {
          guardiansByStudent = guardiansData.reduce((acc, g) => {
            if (g.can_receive_notifications === false) return acc;
            const list = acc.get(g.student_id) || [];
            list.push(g);
            acc.set(g.student_id, list);
            return acc;
          }, new Map());
        }
      }

      const candidateParentIds = new Set(
        (studentsData || []).map((s) => s.parent_id).filter(Boolean)
      );
      guardiansByStudent.forEach((list) => {
        list.forEach((g) => {
          if (g.parent_id) candidateParentIds.add(g.parent_id);
        });
      });

      let parentsMap = new Map();
      if (candidateParentIds.size > 0) {
        const { data: parentsData, error: parentsError } = await supabase
          .from('parents')
          .select('id, phone, name, email, metadata, profile_id')
          .in('id', [...candidateParentIds]);

        if (parentsError) throw parentsError;
        parentsMap = new Map((parentsData || []).map((p) => [p.id, p]));
      }

      const seenPhones = new Set();
      return (studentsData || [])
        .map((s) => {
          const guardianList = guardiansByStudent.get(s.id) || [];
          const primaryGuardian = guardianList.find((g) => g.is_primary) || guardianList[0];
          const resolvedParentId = primaryGuardian?.parent_id || s.parent_id;
          const parent = resolvedParentId ? parentsMap.get(resolvedParentId) : null;
          const phone = normalizePhone(parent?.phone || parent?.metadata?.whatsapp || '');
          const studentName = resolveLocalizedText(s.name, currentLang, '');
          const parentName = resolveLocalizedText(parent?.name, currentLang, '');

          return {
            id: s.id,
            user_id: parent?.profile_id || null,
            name: targetAudience === 'students' ? studentName : parentName || studentName,
            phone,
            email: parent?.email || '',
          };
        })
        .filter((r) => {
          if (requirePhone && (!r.phone || seenPhones.has(r.phone))) return false;
          if (r.phone) seenPhones.add(r.phone);
          return true;
        });
    },
    [academyId, targetAudience, teacherScope, selectedTeacherId, selectedHalaqaId, currentLang]
  );

  const dispatchInAppNotifications = useCallback(
    async ({ recipients, titleText, bodyText, audienceGroup }) => {
      const locale = normalizeNotificationLocale(currentLang, 'ar');
      const uniqueUserIds = [
        ...new Set((recipients || []).map((r) => r.user_id).filter(Boolean)),
      ];

      if (uniqueUserIds.length === 0) {
        return { insertedCount: 0, skippedNoUser: true };
      }

      const rows = uniqueUserIds.map((userId) => ({
        academy_id: academyId,
        user_id: userId,
        title: { [locale]: titleText, ar: titleText },
        message: { [locale]: bodyText, ar: bodyText },
        notification_type: NOTIFICATION_TYPES.ANNOUNCEMENT,
        is_read: false,
        is_archived: false,
        priority: 'normal',
        metadata: {
          audience_group: audienceGroup,
          target_audience: targetAudience,
          teacher_scope: audienceGroup === 'teachers' ? teacherScope : undefined,
          halaqa_id:
            audienceGroup === 'teachers' && teacherScope === 'halaqa'
              ? selectedHalaqaId || null
              : undefined,
        },
        created_at: new Date().toISOString(),
      }));

      const { error } = await supabase.from('notifications').insert(rows);
      if (error) throw error;

      return { insertedCount: rows.length, skippedNoUser: false };
    },
    [academyId, currentLang, targetAudience, teacherScope, selectedHalaqaId]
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
      const formattedDate = formatPreviewDate(currentLang);
      const isWhatsappSelected = selectedChannels.includes(NOTIFICATION_CHANNELS.WHATSAPP);
      const isInAppSelected = selectedChannels.includes(NOTIFICATION_CHANNELS.APP);

      const audienceGroup =
        targetAudience === 'teachers'
          ? 'teachers'
          : targetAudience === 'students'
            ? 'students'
            : 'parents';

      const defaultGroupLabel =
        audienceGroup === 'teachers'
          ? t('comm.var_teachers_group', 'المعلمون الكرام')
          : audienceGroup === 'students'
            ? t('comm.var_students_group', 'أبناؤنا الطلاب')
            : t('comm.var_parents_group', 'أولياء الأمور الكرام');

      let recipients = [];
      let whatsappOpened = false;
      let inAppResult = { insertedCount: 0, skippedNoUser: false };

      if (isWhatsappSelected) {
        recipients = await resolveRecipientsForAudience({ requirePhone: true });

        if (recipients.length === 0) {
          setBroadcastStatus({
            type: 'error',
            text: t(
              'comm.no_whatsapp_phones',
              'لا توجد أرقام واتساب مسجلة للفئة المختارة.'
            ),
          });
          return;
        }
      } else if (isInAppSelected) {
        recipients = await resolveRecipientsForAudience({ requirePhone: false });
      }

      const recipientLabel =
        recipients.length === 1 && recipients[0]?.name
          ? recipients[0].name
          : defaultGroupLabel;

      const resolvedTitle = renderBroadcastTemplate(broadcastTitle.trim(), {
        studentName: recipientLabel,
        date: formattedDate,
        academyName: currentAcademyDisplayName,
      });

      const resolvedBody = renderBroadcastTemplate(broadcastBody.trim(), {
        studentName: recipientLabel,
        date: formattedDate,
        academyName: currentAcademyDisplayName,
        notes: t('comm.var_notes_empty', 'لا توجد ملاحظات إضافية'),
      });

      const formattedMessage = `*${resolvedTitle || broadcastTitle.trim()}* — ${currentAcademyDisplayName}\n\n${
        resolvedBody || broadcastBody.trim()
      }`;

      if (isWhatsappSelected) {
        sendCustomMessage(recipients[0].phone, formattedMessage);
        whatsappOpened = true;
      }

      if (isInAppSelected) {
        inAppResult = await dispatchInAppNotifications({
          recipients,
          titleText: resolvedTitle || broadcastTitle.trim(),
          bodyText: resolvedBody || broadcastBody.trim(),
          audienceGroup,
        });
      }

      const activeTemplateId =
        activeTab === 'templates' && !isCreatingNew ? selectedTemplate?.id || null : null;

      const logRows = selectedChannels.map((channel) => {
        const isWhatsappChannel = channel === NOTIFICATION_CHANNELS.WHATSAPP;
        const isInAppChannel = channel === NOTIFICATION_CHANNELS.APP;

        return {
          academy_id: academyId,
          recipient_user_id:
            audienceGroup === 'teachers' && teacherScope === 'single'
              ? recipients[0]?.user_id || null
              : null,
          template_id: activeTemplateId,
          channel_used: channel,
          locale_code: normalizeNotificationLocale(currentLang, 'ar'),
          status:
            (isWhatsappChannel && whatsappOpened) ||
            (isInAppChannel && inAppResult.insertedCount > 0)
              ? 'sent'
              : 'queued',
          sent_text: formattedMessage,
          metadata: {
            trigger_event: NOTIFICATION_TYPES.ANNOUNCEMENT,
            audience_group: audienceGroup,
            target_audience: targetAudience,
            teacher_scope: audienceGroup === 'teachers' ? teacherScope : undefined,
            halaqa_id:
              audienceGroup === 'teachers' && teacherScope === 'halaqa'
                ? selectedHalaqaId || null
                : undefined,
            recipients_count: isWhatsappChannel ? recipients.length : undefined,
            in_app_inserted_count: isInAppChannel ? inAppResult.insertedCount : undefined,
            opened_first_only: isWhatsappChannel && recipients.length > 1,
            delivery_mode: isWhatsappChannel
              ? 'whatsapp_manual'
              : isInAppChannel
                ? 'in_app_only'
                : 'channel_queue',
          },
          created_at: new Date().toISOString(),
        };
      });

      const { error: logError } = await supabase.from('notification_logs').insert(logRows);
      if (logError) {
        console.error('Error recording broadcast logs:', logError);
      }

      if (isWhatsappSelected) {
        setBroadcastStatus({
          type: 'success',
          text:
            recipients.length > 1
              ? t(
                  'comm.broadcast_opened_first',
                  'تم فتح واتساب لأول مستفيد ({{count}} أرقام مطابقة)، وتم تسجيل التعميم في السجل.',
                  { count: recipients.length }
                )
              : t('comm.broadcast_sent', 'تم تجهيز التعميم وتسجيله في سجل الإرسال.'),
        });
      } else if (isInAppSelected) {
        setBroadcastStatus({
          type: inAppResult.insertedCount > 0 ? 'success' : 'info',
          text:
            inAppResult.insertedCount > 0
              ? t(
                  'comm.in_app_sent_count',
                  'تم إرسال الإشعار الداخلي إلى {{count}} مستخدم وتسجيله في السجل.',
                  { count: inAppResult.insertedCount }
                )
              : t(
                  'comm.in_app_logged_only',
                  'تم تسجيل التعميم في السجل (لا يوجد حساب مستخدم مرتبط لإشعار داخلي).'
                ),
        });
      }

      if (activeTab === 'logs') {
        await fetchLogs();
      }
    } catch (err) {
      console.error('Broadcast dispatch error:', err?.code, err?.message, err);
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
    return renderBroadcastTemplate(body, {
      studentName: t('comm.var_student', '[اسم المستفيد]'),
      date: formatPreviewDate(currentLang),
      status: t('comm.var_attendance', '[حضور / غياب]'),
      memorization: t('comm.var_new', '[الحفظ الجديد]'),
      review: t('comm.var_review', '[المراجعة]'),
      rating: t('comm.var_grade', '[التقييم]'),
      testName: t('comm.var_test', '[اسم الاختبار]'),
      score: t('comm.var_score', '[الدرجة]'),
      notes: t('comm.var_notes', '[ملاحظات]'),
      academyName: currentAcademyDisplayName,
    });
  }, [broadcastBody, templateBody, activeTab, currentLang, currentAcademyDisplayName, t]);

  const hubTabs = [
    { id: 'broadcast', label: t('comm.tab_broadcast', 'تعميم جماعي'), Icon: Send },
    { id: 'templates', label: t('comm.tab_templates', 'قوالب الرسائل'), Icon: FileText },
    { id: 'logs', label: t('comm.tab_logs', 'سجل الإرسال'), Icon: History },
  ];

  const activeChannel =
    activeTab === 'templates'
      ? templateChannels[0] || NOTIFICATION_CHANNELS.WHATSAPP
      : selectedChannels[0] || NOTIFICATION_CHANNELS.WHATSAPP;

  return (
    <PageLayout
      title={t('comm.hub_title', 'مركز التواصل والإشعارات')}
      subtitle={hubSubtitle}
      icon={Radio}
      hideToolbar
      isRtl={isRtl}
      t={t}
    >
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2 min-w-0">
        <div className="grid grid-cols-3 gap-1 p-1 rounded-xl border border-semantic-borderCard bg-semantic-surfaceCard/80 w-full lg:w-auto min-w-0">
          {hubTabs.map(({ id, label, Icon }) => {
            const isActive = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => {
                  setActiveTab(id);
                  if (id === 'logs') setShowMobilePreview(false);
                }}
                className={`px-2 py-2 rounded-lg text-[11px] sm:text-xs font-bold transition-all flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap min-w-0 ${
                  isActive
                    ? 'bg-semantic-actionPrimary text-semantic-textPrimary shadow-main'
                    : 'text-semantic-textSecondary hover:text-semantic-textPrimary'
                }`}
              >
                <Icon size={13} className="shrink-0" />
                <span className="truncate">{label}</span>
              </button>
            );
          })}
        </div>

        {activeTab !== 'logs' && (
          <button
            type="button"
            onClick={() => setShowMobilePreview(true)}
            className="lg:hidden self-end px-3 py-1.5 rounded-xl text-[11px] sm:text-xs font-bold border border-semantic-borderCard bg-semantic-surfaceCard text-semantic-textPrimary hover:border-semantic-borderHover flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Eye size={13} className="text-semantic-actionPrimary shrink-0" />
            <span>{t('comm.preview', 'معاينة الرسالة')}</span>
          </button>
        )}
      </div>

      {activeTab !== 'logs' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          <div className="lg:col-span-7 xl:col-span-8 min-w-0">
            {activeTab === 'broadcast' && (
              <BroadcastTab
                t={t}
                currentLang={currentLang}
                resolvedDirection={resolvedDirection}
                selectedChannels={selectedChannels}
                onToggleChannel={toggleBroadcastChannel}
                targetAudience={targetAudience}
                onTargetAudienceChange={setTargetAudience}
                targetAudienceOptions={targetAudienceOptions}
                teacherScope={teacherScope}
                onTeacherScopeChange={setTeacherScope}
                selectedHalaqaId={selectedHalaqaId}
                onSelectedHalaqaIdChange={setSelectedHalaqaId}
                selectedTeacherId={selectedTeacherId}
                onSelectedTeacherIdChange={setSelectedTeacherId}
                halaqas={halaqas}
                teachersList={teachersList}
                broadcastTitle={broadcastTitle}
                onBroadcastTitleChange={setBroadcastTitle}
                broadcastBody={broadcastBody}
                onBroadcastBodyChange={setBroadcastBody}
                broadcastStatus={broadcastStatus}
                isDispatching={isDispatching}
                sendingWhatsApp={sendingWhatsApp}
                onSendBroadcast={handleSendBroadcast}
              />
            )}

            {activeTab === 'templates' && (
              <TemplatesTab
                t={t}
                currentLang={currentLang}
                resolvedDirection={resolvedDirection}
                templates={templates}
                selectedTemplate={selectedTemplate}
                isCreatingNew={isCreatingNew}
                loadingTemplates={loadingTemplates}
                savingTemplate={savingTemplate}
                templateError={templateError}
                templateName={templateName}
                onTemplateNameChange={setTemplateName}
                templateTitle={templateTitle}
                onTemplateTitleChange={setTemplateTitle}
                templateEvent={templateEvent}
                onTemplateEventChange={setTemplateEvent}
                templateLocale={templateLocale}
                onTemplateLocaleChange={setTemplateLocale}
                templateBody={templateBody}
                onTemplateBodyChange={setTemplateBody}
                templateChannels={templateChannels}
                onToggleTemplateChannel={toggleTemplateChannel}
                triggerEventOptions={triggerEventOptions}
                languageOptions={languageOptions}
                onNewTemplate={handleNewTemplate}
                onSelectTemplate={loadTemplateIntoForm}
                onSaveTemplate={handleSaveTemplate}
              />
            )}
          </div>

          <div className="hidden lg:flex lg:col-span-5 xl:col-span-4 lg:sticky lg:top-4 justify-center">
            <LivePreview
              isRtl={isRtl}
              title={broadcastTitle}
              templateTitle={templateTitle}
              currentAcademyDisplayName={currentAcademyDisplayName}
              previewText={previewText}
              activeChannel={activeChannel}
            />
          </div>
        </div>
      )}

      {activeTab === 'logs' && (
        <LogsTab
          t={t}
          logs={logs}
          loadingLogs={loadingLogs}
          logsError={logsError}
          onRefresh={fetchLogs}
          formatLogDateTime={formatLogDateTime}
          currentLang={currentLang}
        />
      )}

      {activeTab !== 'logs' && showMobilePreview && (
        <div
          className="fixed inset-0 z-50 lg:hidden flex flex-col justify-end bg-black/60 backdrop-blur-xs"
          onClick={() => setShowMobilePreview(false)}
        >
          <div
            className="rounded-t-2xl border-t border-semantic-borderCard bg-semantic-surfaceCard p-4 space-y-3 max-h-[85vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-semantic-textPrimary">
                {t('comm.preview', 'معاينة الرسالة')}
              </span>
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
                activeChannel={activeChannel}
                compact
              />
            </div>
          </div>
        </div>
      )}
    </PageLayout>
  );
}
