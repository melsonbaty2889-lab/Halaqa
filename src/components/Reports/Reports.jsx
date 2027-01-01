import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { FileBarChart, ExternalLink, Copy, Check, X } from 'lucide-react';

import { supabase } from '@/lib/supabase';
import { PageLayout, CardSkeleton, EmptyState } from '@/components/UI';
import Toast from '@/components/UI/Toast';
import Select from '@/components/UI/Select';
import { resolveLocalizedText, formatDigits } from '@/utils/formatters';
import {
  getNotificationDirection,
  normalizeNotificationLocale,
} from '@/constants/notificationConstants';

import CustomDatePicker from '@/components/UI/CustomDatePicker';
import TemplateSettings from '@/components/Reports/TemplateSettings';
import StudentReportCard from '@/components/Reports/StudentReportCard';
import {
  getParsedMessage,
  generateWhatsAppLink,
  resolveRecipientContact,
} from './ReportHelpers';

const toLocalIsoDate = (value = new Date()) => {
  const d = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

const getLocalizedHalaqaName = (halaqa, locale, isRtl) => {
  if (!halaqa) return '';
  if (typeof halaqa.name === 'object' && halaqa.name !== null) {
    return (
      halaqa.name[locale] ||
      (isRtl ? halaqa.name.ar || halaqa.name.en : halaqa.name.en || halaqa.name.ar) ||
      halaqa.name.tr ||
      halaqa.name.fr ||
      halaqa.name.ur ||
      halaqa.name.id ||
      Object.values(halaqa.name).find((v) => typeof v === 'string' && v.trim() !== '') ||
      ''
    );
  }
  return halaqa.name_ar || halaqa.name || '';
};

const normalizeCalendarType = (value) =>
  String(value || '').toLowerCase() === 'hijri' ? 'hijri' : 'gregorian';

export default function Reports({
  students = [],
  halaqas = [],
  academyId,
  onNavigateToTemplates,
  calendarType = 'gregorian',
}) {
  const { t, i18n } = useTranslation();
  const currentLang = String(i18n?.language || 'ar').toLowerCase();
  const normalizedLocale = normalizeNotificationLocale(currentLang, 'ar');
  const resolvedDirection = i18n?.dir ? i18n.dir() : getNotificationDirection(currentLang);
  const isRtl = resolvedDirection === 'rtl';

  const safeString = useCallback(
    (val) => resolveLocalizedText(val, normalizedLocale, ''),
    [normalizedLocale]
  );

  const [selectedDate, setSelectedDate] = useState(() => toLocalIsoDate());
  const [activeCalendarType, setActiveCalendarType] = useState(() =>
    normalizeCalendarType(calendarType)
  );
  const [reportsData, setReportsData] = useState({});
  const [templateId, setTemplateId] = useState(null);
  const [loading, setLoading] = useState(false);

  const [deliveryFilter, setDeliveryFilter] = useState('all');
  const [attendanceFilter, setAttendanceFilter] = useState('all');
  const [halaqaFilter, setHalaqaFilter] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');

  const [copiedIds, setCopiedIds] = useState(() => new Set());
  const [sentLogs, setSentLogs] = useState({});
  const [toastMessage, setToastMessage] = useState('');
  const [toastType, setToastType] = useState('info');
  const [whatsappPrompt, setWhatsappPrompt] = useState(null);

  const [editingPhoneStudentId, setEditingPhoneStudentId] = useState(null);
  const [tempPhoneValue, setTempPhoneValue] = useState('');
  const [savingPhone, setSavingPhone] = useState(false);
  const [localPhoneMap, setLocalPhoneMap] = useState({});
  const [parentPhoneMap, setParentPhoneMap] = useState({});
  const [parentIdMap, setParentIdMap] = useState({});

  const [messageTemplate, setMessageTemplate] = useState('');

  const fetchSeqRef = useRef(0);
  const sendingLockRef = useRef(new Set());
  const toastTimerRef = useRef(null);
  const activePromptStudentIdRef = useRef(null);
  const locallyResetIdsRef = useRef(new Set());

  useEffect(() => {
    activePromptStudentIdRef.current = whatsappPrompt?.studentId ?? null;
  }, [whatsappPrompt?.studentId]);

  useEffect(() => {
    locallyResetIdsRef.current.clear();
  }, [academyId, selectedDate, activeCalendarType]);

  useEffect(() => {
    setActiveCalendarType(normalizeCalendarType(calendarType));
  }, [calendarType]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const showToast = useCallback((msg, type = 'info') => {
    setToastMessage(msg);
    setToastType(type);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToastMessage(''), 3500);
  }, []);

  const formattedDateString = useMemo(() => {
    if (!selectedDate) return '';
    try {
      const [y, m, d] = String(selectedDate).split('-').map(Number);
      const dateObj = y && m && d ? new Date(y, m - 1, d) : new Date(selectedDate);
      const isHijri = activeCalendarType === 'hijri';
      const calendar = isHijri ? 'islamic-umalqura' : 'gregory';
      return new Intl.DateTimeFormat(normalizedLocale, {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        calendar,
        numberingSystem: 'latn',
      }).format(dateObj);
    } catch {
      return selectedDate;
    }
  }, [selectedDate, normalizedLocale, activeCalendarType]);

  const safeStudents = useMemo(() => (Array.isArray(students) ? students : []), [students]);
  const studentIdsSet = useMemo(
    () => new Set(safeStudents.map((s) => s?.id).filter(Boolean)),
    [safeStudents]
  );

  const getRecipient = useCallback(
    (student, rec) =>
      resolveRecipientContact({
        student,
        record: rec,
        parentPhoneMap,
        localPhoneMap,
        safeString,
      }),
    [parentPhoneMap, localPhoneMap, safeString]
  );

  const buildReportText = useCallback(
    (student, rec, recipientType) =>
      getParsedMessage({
        student,
        record: rec,
        template: messageTemplate,
        formattedDate: formattedDateString,
        locale: normalizedLocale,
        safeString,
        recipientType,
      }),
    [messageTemplate, formattedDateString, normalizedLocale, safeString]
  );

  const resolveParentIdForStudent = useCallback(
    async (studentId) => {
      if (parentIdMap[studentId]) return parentIdMap[studentId];

      const fromProp = safeStudents.find((s) => s?.id === studentId)?.parent_id;
      if (fromProp) {
        setParentIdMap((prev) => ({ ...prev, [studentId]: fromProp }));
        return fromProp;
      }

      const { data: guardianRow, error } = await supabase
        .from('student_guardians')
        .select('parent_id')
        .eq('student_id', studentId)
        .order('can_receive_notifications', { ascending: false, nullsFirst: false })
        .order('is_primary', { ascending: false, nullsFirst: false })
        .order('created_at', { ascending: true })
        .limit(1)
        .maybeSingle();

      if (error) throw error;

      if (guardianRow?.parent_id) {
        setParentIdMap((prev) => ({ ...prev, [studentId]: guardianRow.parent_id }));
        return guardianRow.parent_id;
      }

      return null;
    },
    [parentIdMap, safeStudents]
  );

  const fetchReportsAndTemplate = useCallback(async () => {
    if (!academyId) return;
    const reqId = ++fetchSeqRef.current;
    setLoading(true);

    try {
      const studentIds = safeStudents.map((s) => s?.id).filter(Boolean);
      const directParentIds = [
        ...new Set(safeStudents.map((s) => s?.parent_id).filter(Boolean)),
      ];

      const [tmplRes, viewRes, logsRes, guardiansRes, parentsRes] = await Promise.all([
        supabase
          .from('notification_templates')
          .select('*')
          .eq('academy_id', academyId)
          .eq('trigger_event', 'daily_report')
          .eq('locale_code', normalizedLocale)
          .eq('is_active', true)
          .maybeSingle(),
        supabase
          .from('v_daily_reports_status')
          .select('*')
          .eq('academy_id', academyId)
          .eq('date', selectedDate),
        studentIds.length > 0
          ? supabase
              .from('notification_logs')
              .select('student_id, recipient_user_id, created_at, metadata')
              .eq('academy_id', academyId)
              .eq('channel_used', 'whatsapp')
              .eq('status', 'sent')
              .in('student_id', studentIds)
              .filter('metadata->>report_date', 'eq', selectedDate)
          : Promise.resolve({ data: [], error: null }),
        studentIds.length > 0
          ? supabase
              .from('student_guardians')
              .select(
                'student_id, parent_id, is_primary, can_receive_notifications, created_at, parents(id, phone)'
              )
              .in('student_id', studentIds)
              .order('can_receive_notifications', { ascending: false, nullsFirst: false })
              .order('is_primary', { ascending: false, nullsFirst: false })
              .order('created_at', { ascending: true })
          : Promise.resolve({ data: [], error: null }),
        directParentIds.length > 0
          ? supabase
              .from('parents')
              .select('id, phone')
              .eq('academy_id', academyId)
              .in('id', directParentIds)
          : Promise.resolve({ data: [], error: null }),
      ]);

      if (reqId !== fetchSeqRef.current) return;
      if (viewRes.error) throw viewRes.error;

      const tmplData = tmplRes.data;
      if (tmplData?.template_body) {
        setTemplateId(tmplData.id);
        setMessageTemplate(tmplData.template_body);
      } else {
        setTemplateId(null);
        setMessageTemplate('');
      }

      const mappedData = {};
      const logsMap = {};

      (Array.isArray(viewRes.data) ? viewRes.data : []).forEach((rec) => {
        if (rec?.student_id && studentIdsSet.has(rec.student_id)) {
          mappedData[rec.student_id] = rec;
          if (rec.is_sent) logsMap[rec.student_id] = true;
        }
      });

      if (!logsRes.error && Array.isArray(logsRes.data)) {
        logsRes.data.forEach((row) => {
          const sid = row?.student_id;
          if (!sid || !studentIdsSet.has(sid)) return;
          const metaDate = row?.metadata?.report_date;
          if (!metaDate || metaDate === selectedDate) {
            logsMap[sid] = true;
          }
        });
      }

      const activePromptStudentId = activePromptStudentIdRef.current;

      setReportsData(mappedData);
      setSentLogs((prev) => {
        const merged = { ...logsMap };

        locallyResetIdsRef.current.forEach((resetId) => {
          if (prev[resetId] === false || activePromptStudentId === resetId) {
            delete merged[resetId];
          } else {
            locallyResetIdsRef.current.delete(resetId);
          }
        });

        if (activePromptStudentId && prev[activePromptStudentId] === false) {
          delete merged[activePromptStudentId];
        }

        return merged;
      });

      const initialParentIds = {};
      safeStudents.forEach((s) => {
        if (s?.id && s?.parent_id) initialParentIds[s.id] = s.parent_id;
      });
      if (Object.keys(initialParentIds).length > 0) {
        setParentIdMap((prev) => ({ ...initialParentIds, ...prev }));
      }

      if (studentIds.length > 0) {
        const phoneLookup = {};

        (guardiansRes.data || []).forEach((row) => {
          if (row?.student_id && !phoneLookup[row.student_id]) {
            const pPhone = row?.parents?.phone;
            if (pPhone) phoneLookup[row.student_id] = String(pPhone).trim();
          }
        });

        const directPhoneById = {};
        (parentsRes.data || []).forEach((p) => {
          if (p?.id && p?.phone) directPhoneById[p.id] = String(p.phone).trim();
        });

        safeStudents.forEach((s) => {
          if (
            s?.id &&
            s?.parent_id &&
            !phoneLookup[s.id] &&
            directPhoneById[s.parent_id]
          ) {
            phoneLookup[s.id] = directPhoneById[s.parent_id];
          }
        });

        setParentPhoneMap(phoneLookup);
      }
    } catch (err) {
      if (reqId !== fetchSeqRef.current) return;
      console.error('Error fetching reports data:', err);
      setReportsData({});
      setSentLogs({});
    } finally {
      if (reqId === fetchSeqRef.current) {
        setLoading(false);
      }
    }
  }, [academyId, selectedDate, normalizedLocale, safeStudents, studentIdsSet]);

  useEffect(() => {
    fetchReportsAndTemplate();
  }, [fetchReportsAndTemplate]);

  useEffect(() => {
    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === 'visible' && academyId) {
        fetchReportsAndTemplate();
      }
    };
    window.addEventListener('focus', handleVisibilityOrFocus);
    document.addEventListener('visibilitychange', handleVisibilityOrFocus);
    return () => {
      window.removeEventListener('focus', handleVisibilityOrFocus);
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
    };
  }, [academyId, fetchReportsAndTemplate]);

  const markAsSentInDB = useCallback(
    async (studentId, reportText, recipientType = 'parent') => {
      const lockKey = `${selectedDate}:${activeCalendarType}:${studentId}`;
      if (sendingLockRef.current.has(lockKey)) return;
      sendingLockRef.current.add(lockKey);

      locallyResetIdsRef.current.delete(studentId);
      setSentLogs((prev) => ({ ...prev, [studentId]: true }));
      try {
        const idempotencyKey = `${academyId}:${selectedDate}:${activeCalendarType}:${studentId}:whatsapp`;
        const { error } = await supabase.from('notification_logs').insert([
          {
            academy_id: academyId,
            student_id: studentId,
            recipient_user_id: null,
            channel_used: 'whatsapp',
            status: 'sent',
            sent_text: reportText,
            template_id: templateId,
            locale_code: normalizedLocale,
            idempotency_key: idempotencyKey,
            metadata: {
              report_date: selectedDate,
              calendar_type: activeCalendarType,
              recipient_type: recipientType,
            },
          },
        ]);
        if (error) {
          if (error.code === '23505') {
            showToast(t('reports.already_sent', 'تم تسجيل الإرسال مسبقاً'), 'info');
          } else {
            console.error('notification_logs insert failed:', error);
            showToast(
              error.message || t('reports.send_log_failed', 'تعذر تسجيل حالة الإرسال'),
              'error'
            );
          }
        }
      } catch (err) {
        console.error('Error recording notification log:', err);
        showToast(
          err?.message || t('reports.send_log_failed', 'تعذر تسجيل حالة الإرسال'),
          'error'
        );
      } finally {
        setTimeout(() => {
          sendingLockRef.current.delete(lockKey);
        }, 1200);
      }
    },
    [academyId, templateId, selectedDate, normalizedLocale, activeCalendarType, showToast, t]
  );

  const handleSendWhatsApp = useCallback(
    (student, record) => {
      const recipient = getRecipient(student, record);
      const text = buildReportText(student, record, recipient.recipientType);
      const link = generateWhatsAppLink(recipient, text);
      if (link === '#') return false;

      const studentName =
        safeString(student?.name || student?.student_name) ||
        t('reports.placeholders.student_name', 'الطالب');

      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
      setToastMessage('');

      const opened = window.open(link, '_blank', 'noopener,noreferrer');
      if (opened) {
        opened.opener = null;
      }

      // على الموبايل قد يعيد window.open قيمة null رغم فتح واتساب فعلياً،
      // لذلك نعرض شريط تأكيد/بديل هادئ بدل رسالة حجب متناقضة، ولا نسجل "مرسل" إلا بالتأكيد.
      setWhatsappPrompt({
        studentId: student.id,
        studentName,
        link,
        text,
        recipientType: recipient.recipientType,
      });

      return true;
    },
    [getRecipient, buildReportText, safeString, t]
  );

  const handleConfirmSentFromPrompt = useCallback(() => {
    if (!whatsappPrompt) return;
    markAsSentInDB(
      whatsappPrompt.studentId,
      whatsappPrompt.text,
      whatsappPrompt.recipientType
    );
    setWhatsappPrompt(null);
  }, [whatsappPrompt, markAsSentInDB]);

  const handleCopyPromptText = useCallback(async () => {
    if (!whatsappPrompt?.text || !navigator.clipboard?.writeText) return;
    try {
      await navigator.clipboard.writeText(whatsappPrompt.text);
      setCopiedIds((prev) => new Set(prev).add(whatsappPrompt.studentId));
      showToast(t('reports.copied_success', 'تم نسخ التقرير بنجاح'), 'success');
    } catch {
      showToast(t('reports.copy_failed', 'تعذر نسخ التقرير'), 'error');
    }
  }, [whatsappPrompt, showToast, t]);

  const handleCopyToClipboard = useCallback(
    async (student, record) => {
      const recipient = getRecipient(student, record);
      const text = buildReportText(student, record, recipient.recipientType);
      if (!navigator.clipboard?.writeText) return false;
      try {
        await navigator.clipboard.writeText(text);
        setCopiedIds((prev) => new Set(prev).add(student.id));
        showToast(t('reports.copied_success', 'تم نسخ التقرير بنجاح'), 'success');
        return true;
      } catch {
        showToast(t('reports.copy_failed', 'تعذر نسخ التقرير'), 'error');
        return false;
      }
    },
    [getRecipient, buildReportText, showToast, t]
  );

  const deliveryOptions = useMemo(
    () => [
      { label: t('reports.filters.all', 'جميع حالات الإرسال'), value: 'all' },
      { label: t('reports.filters.unsent', 'غير مرسل'), value: 'unsent' },
      { label: t('reports.filters.sent', 'مرسل'), value: 'sent' },
      { label: t('reports.filters.missing_phone', 'بدون رقم'), value: 'missing_phone' },
    ],
    [t]
  );

  const attendanceOptions = useMemo(
    () => [
      { label: t('reports.filters.all_attendance', 'جميع الحضور'), value: 'all' },
      { label: t('reports.filters.present', 'حاضر'), value: 'present' },
      { label: t('reports.filters.absent', 'غائب'), value: 'absent' },
    ],
    [t]
  );

  const halaqaOptions = useMemo(
    () => [
      { label: t('reports.filters.all_halaqas', 'جميع الحلقات'), value: 'all' },
      ...(Array.isArray(halaqas) ? halaqas : []).map((h) => ({
        value: h.id,
        label: getLocalizedHalaqaName(h, normalizedLocale, isRtl),
      })),
    ],
    [halaqas, normalizedLocale, isRtl, t]
  );

  const filteredStudents = useMemo(() => {
    const cleanSearch = safeString(searchTerm).toLowerCase().trim();
    return safeStudents.filter((student) => {
      if (!student) return false;
      const rec = reportsData[student.id];
      const status = rec?.attendance_status || rec?.status || 'present';
      const isSent = Boolean(sentLogs[student.id]);
      const hasPhone = Boolean(getRecipient(student, rec).phone);

      let matchesDelivery = true;
      const isLocallyReset = locallyResetIdsRef.current.has(student.id);
      const isPromptTarget = whatsappPrompt?.studentId === student.id;

      if (deliveryFilter === 'unsent') {
        matchesDelivery = !isSent || isPromptTarget;
      } else if (deliveryFilter === 'sent') {
        matchesDelivery = isSent || isLocallyReset || isPromptTarget;
      } else if (deliveryFilter === 'missing_phone') {
        matchesDelivery = !hasPhone;
      }

      let matchesAttendance = true;
      if (attendanceFilter === 'present') {
        matchesAttendance = status === 'present' || status === 'late';
      } else if (attendanceFilter === 'absent') {
        matchesAttendance = status === 'absent' || status === 'excused';
      }

      const matchesHalaqa =
        halaqaFilter === 'all' || String(student?.halaqa_id || '') === String(halaqaFilter);

      const studentName = safeString(student?.name || student?.student_name).toLowerCase();
      const recipientPhone = getRecipient(student, rec).phone.toLowerCase();

      return (
        matchesDelivery &&
        matchesAttendance &&
        matchesHalaqa &&
        (!cleanSearch || studentName.includes(cleanSearch) || recipientPhone.includes(cleanSearch))
      );
    });
  }, [
    safeStudents,
    reportsData,
    deliveryFilter,
    attendanceFilter,
    halaqaFilter,
    searchTerm,
    sentLogs,
    whatsappPrompt?.studentId,
    safeString,
    getRecipient,
  ]);

  const unsentStudents = useMemo(() => {
    return safeStudents.filter((student) => {
      if (!student) return false;
      const rec = reportsData[student.id];
      const phone = getRecipient(student, rec).phone;
      return !sentLogs[student.id] && phone;
    });
  }, [safeStudents, reportsData, sentLogs, getRecipient]);

  const missingPhoneCount = useMemo(
    () =>
      safeStudents.filter((student) => {
        if (!student) return false;
        const rec = reportsData[student.id];
        return !getRecipient(student, rec).phone;
      }).length,
    [safeStudents, reportsData, getRecipient]
  );

  const handleBulkSendNext = useCallback(() => {
    if (unsentStudents.length === 0) return;
    const nextStudent = unsentStudents[0];
    const rec = reportsData[nextStudent.id] || {};
    const currentName =
      safeString(nextStudent?.name || nextStudent?.student_name) ||
      t('reports.placeholders.student_name', 'الطالب');

    const didOpen = handleSendWhatsApp(nextStudent, rec);
    if (!didOpen) return;

    if (unsentStudents.length > 1) {
      const followingStudent = unsentStudents[1];
      const followingName =
        safeString(followingStudent?.name || followingStudent?.student_name) ||
        t('reports.placeholders.student_name', 'الطالب');

      showToast(
        t('reports.bulk_next_toast', 'تم تجهيز واتساب لـ {{current}} — التالي: {{next}}', {
          current: currentName,
          next: followingName,
        }),
        'info'
      );

      setTimeout(() => {
        const element = document.getElementById(`student-card-${followingStudent.id}`);
        if (element) {
          element.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      }, 400);
    } else {
      showToast(
        t('reports.bulk_last_toast', 'تم تجهيز واتساب لـ {{current}} — انتهت القائمة المتبقية', {
          current: currentName,
        }),
        'success'
      );
    }
  }, [unsentStudents, reportsData, handleSendWhatsApp, safeString, showToast, t]);

  const totalCount = safeStudents.length;
  const sentCount = useMemo(
    () => safeStudents.filter((s) => s?.id && sentLogs[s.id]).length,
    [safeStudents, sentLogs]
  );
  const remainingCount = Math.max(0, totalCount - sentCount);
  const completionPercentage = totalCount > 0 ? Math.round((sentCount / totalCount) * 100) : 0;
  const normalizedBaseCalendar = normalizeCalendarType(calendarType);
  const isCalendarOverridden = activeCalendarType !== normalizedBaseCalendar;
  const hasActiveFilters =
    Boolean(searchTerm.trim()) ||
    deliveryFilter !== 'all' ||
    attendanceFilter !== 'all' ||
    halaqaFilter !== 'all';

  const resetAllFilters = useCallback(() => {
    setSearchTerm('');
    setDeliveryFilter('all');
    setAttendanceFilter('all');
    setHalaqaFilter('all');
  }, []);

  return (
    <div
      className="min-h-screen overflow-x-hidden p-3 sm:p-4 bg-transparent text-semantic-textPrimary font-cairo"
      dir={resolvedDirection}
    >
      <Toast
        isOpen={Boolean(toastMessage) && !whatsappPrompt}
        message={toastMessage}
        type={toastType}
        onClose={() => setToastMessage('')}
      />

      {whatsappPrompt && (
        <div
          role="region"
          aria-label={t('reports.whatsapp_confirm_title', 'تأكيد إرسال واتساب')}
          className="fixed bottom-20 sm:bottom-6 inset-x-3 sm:inset-x-auto sm:end-4 sm:max-w-md z-[90] rounded-xl border border-semantic-borderCard bg-semantic-surfaceCard shadow-2xl p-2.5 flex flex-col gap-2 overflow-visible"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="text-xs text-semantic-textPrimary leading-snug min-w-0">
              <span className="font-bold text-semantic-textPrimary block">
                {t('reports.whatsapp_confirm_title', 'إذا لم يفتح واتساب تلقائياً')}
              </span>
              <span className="text-semantic-textSecondary line-clamp-1">
                {t(
                  'reports.whatsapp_confirm_desc',
                  'تقرير {{name}} — افتحه أو أكّد الإرسال',
                  { name: whatsappPrompt.studentName }
                )}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setWhatsappPrompt(null)}
              aria-label={t('common.close', 'إغلاق')}
              className="p-1 rounded-lg border border-semantic-borderCard text-semantic-textSecondary hover:text-semantic-textPrimary shrink-0"
            >
              <X size={13} />
            </button>
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            <button
              type="button"
              onClick={handleConfirmSentFromPrompt}
              className="inline-flex items-center justify-center gap-1 px-2 py-1.5 rounded-lg bg-semantic-success text-semantic-textPrimary text-[11px] font-bold hover:opacity-90 transition-opacity whitespace-nowrap"
            >
              <Check size={12} className="shrink-0" />
              <span>{t('reports.confirm_sent_short', 'تأكيد')}</span>
            </button>
            <a
              href={whatsappPrompt.link}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-1 px-2 py-1.5 rounded-lg border border-semantic-borderCard bg-semantic-surfaceSecondary text-semantic-textPrimary text-[11px] font-semibold hover:bg-semantic-borderInput transition-colors whitespace-nowrap"
            >
              <ExternalLink size={12} className="shrink-0" />
              <span>{t('reports.open_whatsapp_short', 'واتساب')}</span>
            </a>
            <button
              type="button"
              onClick={handleCopyPromptText}
              className="inline-flex items-center justify-center gap-1 px-2 py-1.5 rounded-lg border border-semantic-borderCard bg-semantic-surfaceSecondary text-semantic-textPrimary text-[11px] font-semibold hover:bg-semantic-borderInput transition-colors whitespace-nowrap"
            >
              <Copy size={12} className="shrink-0" />
              <span>{t('reports.card.copy', 'نسخ')}</span>
            </button>
          </div>
        </div>
      )}

      <PageLayout
        title={t('reports.title', 'التقارير والتحليلات')}
        subtitle={t('reports.subtitle', 'متابعة التقارير اليومية وإرسالها عبر الواتساب')}
        icon={FileBarChart}
        actionButtonText={
          unsentStudents.length > 0
            ? t('reports.send_next_auto', 'إرسال التالي تلقائياً ({{count}})', {
                count: unsentStudents.length,
              })
            : undefined
        }
        onActionButtonClick={unsentStudents.length > 0 ? handleBulkSendNext : undefined}
        statsGrid={
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-3">
            <div
              onClick={() => setDeliveryFilter('all')}
              className={`bg-semantic-surfaceCard border rounded-xl p-2.5 sm:p-3 text-center relative overflow-hidden shadow-sm cursor-pointer transition-all ${
                deliveryFilter === 'all'
                  ? 'border-semantic-actionPrimary ring-1 ring-semantic-actionPrimary'
                  : 'border-semantic-borderCard hover:border-semantic-borderCard/80'
              }`}
            >
              <div className="absolute top-0 start-0 end-0 h-1 bg-semantic-actionPrimary" />
              <p className="text-[10px] sm:text-xs text-semantic-textSecondary whitespace-nowrap font-medium">
                {t('reports.metrics.total', 'الإجمالي')}
              </p>
              <p className="text-base sm:text-xl font-bold text-semantic-textPrimary mt-1">
                {totalCount}
              </p>
            </div>

            <div
              onClick={() => setDeliveryFilter('sent')}
              className={`bg-semantic-surfaceCard border rounded-xl p-2.5 sm:p-3 text-center relative overflow-hidden shadow-sm cursor-pointer transition-all ${
                deliveryFilter === 'sent'
                  ? 'border-semantic-success ring-1 ring-semantic-success'
                  : 'border-semantic-borderCard hover:border-semantic-borderCard/80'
              }`}
            >
              <div className="absolute top-0 start-0 end-0 h-1 bg-semantic-success" />
              <p className="text-[10px] sm:text-xs text-semantic-textSecondary whitespace-nowrap font-medium">
                {t('reports.metrics.completion', 'نسبة الإنجاز')}
              </p>
              <p className="text-base sm:text-xl font-bold text-semantic-success mt-1">
                {completionPercentage}%
              </p>
            </div>

            <div
              onClick={() => setDeliveryFilter('unsent')}
              className={`bg-semantic-surfaceCard border rounded-xl p-2.5 sm:p-3 text-center relative overflow-hidden shadow-sm cursor-pointer transition-all ${
                deliveryFilter === 'unsent'
                  ? 'border-semantic-error ring-1 ring-semantic-error'
                  : 'border-semantic-borderCard hover:border-semantic-borderCard/80'
              }`}
            >
              <div className="absolute top-0 start-0 end-0 h-1 bg-semantic-error" />
              <p className="text-[10px] sm:text-xs text-semantic-textSecondary whitespace-nowrap font-medium">
                {t('reports.metrics.unsent', 'غير مرسل')}
              </p>
              <p className="text-base sm:text-xl font-bold text-semantic-error mt-1">
                {remainingCount}
              </p>
            </div>

            <div
              onClick={() => setDeliveryFilter('missing_phone')}
              className={`bg-semantic-surfaceCard border rounded-xl p-2.5 sm:p-3 text-center relative overflow-hidden shadow-sm cursor-pointer transition-all ${
                deliveryFilter === 'missing_phone'
                  ? 'border-semantic-warning ring-1 ring-semantic-warning'
                  : 'border-semantic-borderCard hover:border-semantic-borderCard/80'
              }`}
            >
              <div className="absolute top-0 start-0 end-0 h-1 bg-semantic-warning" />
              <p className="text-[10px] sm:text-xs text-semantic-textSecondary whitespace-nowrap font-medium">
                {t('reports.metrics.missing_phone', 'بدون رقم')}
              </p>
              <p className="text-base sm:text-xl font-bold text-semantic-warning mt-1">
                {missingPhoneCount}
              </p>
            </div>
          </div>
        }
        searchQuery={searchTerm}
        onSearchChange={setSearchTerm}
        searchPlaceholder={t('reports.search_placeholder', 'بحث باسم الطالب أو رقم ولي الأمر...')}
        filtersChildren={
          <>
            <div className="relative z-40 col-span-1">
              <Select
                value={deliveryFilter}
                onChange={(val) => setDeliveryFilter(val || 'all')}
                options={deliveryOptions}
                placeholder={t('reports.filters.all', 'جميع حالات الإرسال')}
              />
            </div>

            <div className="relative z-30 col-span-1">
              <Select
                value={attendanceFilter}
                onChange={(val) => setAttendanceFilter(val || 'all')}
                options={attendanceOptions}
                placeholder={t('reports.filters.all_attendance', 'جميع الحضور')}
              />
            </div>

            {halaqaOptions.length > 1 && (
              <div className="relative z-25 col-span-1">
                <Select
                  value={halaqaFilter}
                  onChange={(val) => setHalaqaFilter(val || 'all')}
                  options={halaqaOptions}
                  placeholder={t('reports.filters.all_halaqas', 'جميع الحلقات')}
                />
              </div>
            )}

            <div className="relative z-20 col-span-2 md:col-span-1">
              <CustomDatePicker
                selectedDate={selectedDate}
                calendarType={activeCalendarType}
                onCalendarTypeChange={(nextType) =>
                  setActiveCalendarType(normalizeCalendarType(nextType))
                }
                onChange={(newDate, mode) => {
                  setSelectedDate(toLocalIsoDate(newDate));
                  if (mode) {
                    setActiveCalendarType(normalizeCalendarType(mode));
                  }
                }}
                variant="compact"
                label={t('reports.report_date', 'تاريخ التقرير')}
              />
            </div>
          </>
        }
        totalCount={totalCount}
        filteredCount={filteredStudents.length}
        hasActiveFilters={hasActiveFilters}
        onResetFilters={resetAllFilters}
        onRefresh={fetchReportsAndTemplate}
        countUnitText={t('reports.unit', 'طالب')}
        isRtl={isRtl}
        t={t}
      >
        <div className="space-y-4">
          {isCalendarOverridden && (
            <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-semantic-warning/10 border border-semantic-warning/40 text-xs text-semantic-warning">
              <span>
                {t(
                  'reports.calendar_override_notice',
                  'التقويم الحالي ({{current}}) مختلف عن إعداد الأكاديمية ({{base}}).',
                  {
                    current:
                      activeCalendarType === 'hijri'
                        ? t('common.hijri', 'هجري')
                        : t('common.gregorian', 'ميلادي'),
                    base:
                      normalizedBaseCalendar === 'hijri'
                        ? t('common.hijri', 'هجري')
                        : t('common.gregorian', 'ميلادي'),
                  }
                )}
              </span>
              <button
                type="button"
                onClick={() => setActiveCalendarType(normalizedBaseCalendar)}
                className="underline font-bold whitespace-nowrap"
              >
                {t('reports.reset_calendar', 'رجوع للأصل')}
              </button>
            </div>
          )}

          <TemplateSettings
            templateText={messageTemplate}
            onNavigateToTemplates={onNavigateToTemplates}
          />

          {loading ? (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 min-w-0">
              <CardSkeleton />
              <CardSkeleton />
            </div>
          ) : filteredStudents.length === 0 ? (
            <EmptyState
              icon={FileBarChart}
              title={t('reports.no_data_title', 'لا توجد تقارير مطابقة')}
              description={t('reports.no_data', 'لا توجد نتائج مطابقة لليوم المحدد.')}
              actionText={
                hasActiveFilters ? t('reports.reset_filters', 'إعادة ضبط الفلاتر') : undefined
              }
              onAction={hasActiveFilters ? resetAllFilters : undefined}
              isRtl={isRtl}
            />
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 relative z-0 min-w-0">
              {filteredStudents.map((student) => {
                const rec = reportsData[student.id];
                const recipient = getRecipient(student, rec);
                const previewText = buildReportText(student, rec, recipient.recipientType);
                const isEditingThisCard = editingPhoneStudentId === student.id;
                const isPromptTargetCard = whatsappPrompt?.studentId === student.id;

                return (
                  <div
                    id={`student-card-${student.id}`}
                    key={student.id}
                    className={`min-w-0 relative ${isEditingThisCard ? 'z-30' : 'z-0'} ${
                      isPromptTargetCard ? 'ring-2 ring-semantic-success/70 rounded-xl' : ''
                    }`}
                  >
                    <StudentReportCard
                      student={student}
                      record={rec}
                      isSent={!!sentLogs[student.id]}
                      isCopied={copiedIds.has(student.id)}
                      parentPhone={recipient.phone}
                      recipientType={recipient.recipientType}
                      previewText={previewText}
                      isEditingPhone={isEditingThisCard}
                      tempPhoneValue={tempPhoneValue}
                      savingPhone={savingPhone}
                      safeString={safeString}
                      onCopy={handleCopyToClipboard}
                      onSendWhatsApp={handleSendWhatsApp}
                      onResetSent={(id) => {
                        locallyResetIdsRef.current.add(id);
                        setSentLogs((p) => {
                          const c = { ...p };
                          delete c[id];
                          return c;
                        });
                        setWhatsappPrompt((prev) => (prev?.studentId === id ? null : prev));
                      }}
                      onStartEditPhone={(id, p) => {
                        setEditingPhoneStudentId(id);
                        setTempPhoneValue(p || '');
                      }}
                      onSavePhone={async (id, overridePhone) => {
                        const rawPhone = formatDigits(
                          String(overridePhone ?? tempPhoneValue ?? '')
                        ).trim();

                        if (!rawPhone) {
                          showToast(
                            t('reports.phone_required', 'من فضلك أدخل رقم الهاتف أولاً'),
                            'warning'
                          );
                          return;
                        }

                        const normalizedPhone = rawPhone.startsWith('00')
                          ? `+${rawPhone.slice(2).replace(/[^\d]/g, '')}`
                          : rawPhone.replace(/[^\d+]/g, '');

                        const digitsOnly = normalizedPhone.replace(/[^\d]/g, '');
                        const hasPlus = normalizedPhone.startsWith('+');
                        const looksLocalZero = !hasPlus && digitsOnly.startsWith('0');

                        if (digitsOnly.length < 8 || digitsOnly.length > 15) {
                          showToast(
                            t(
                              'reports.phone_invalid_length',
                              'الرقم غير صحيح: يجب أن يكون بين 8 و15 رقماً'
                            ),
                            'error'
                          );
                          return;
                        }

                        const cleanPhone = hasPlus ? `+${digitsOnly}` : digitsOnly;

                        setSavingPhone(true);
                        try {
                          const currentRecipient = getRecipient(student, rec);
                          if (currentRecipient.recipientType === 'student') {
                            const { data: updatedStudent, error: studentErr } = await supabase
                              .from('students')
                              .update({ phone: cleanPhone })
                              .eq('id', id)
                              .eq('academy_id', academyId)
                              .select('id');
                            if (studentErr) throw studentErr;
                            if (!updatedStudent || updatedStudent.length === 0) {
                              throw new Error(
                                'لم يتم تعديل رقم الطالب (تحقق من صلاحيات RLS أو academy_id)'
                              );
                            }
                            setLocalPhoneMap((p) => ({ ...p, [id]: cleanPhone }));
                            setEditingPhoneStudentId(null);
                            showToast(
                              t('reports.phone_updated', 'تم تحديث رقم الهاتف بنجاح'),
                              'success'
                            );
                            return;
                          }

                          let parentId = await resolveParentIdForStudent(id);

                          if (parentId) {
                            const { data: updatedRows, error: updateErr } = await supabase
                              .from('parents')
                              .update({ phone: cleanPhone })
                              .eq('id', parentId)
                              .eq('academy_id', academyId)
                              .select('id');
                            if (updateErr) throw updateErr;
                            if (!updatedRows || updatedRows.length === 0) {
                              throw new Error(
                                'لم يتم تعديل أي سجل (تحقق من صلاحيات RLS أو academy_id)'
                              );
                            }
                          } else {
                            const { data: insertedParent, error: insertErr } = await supabase
                              .from('parents')
                              .insert([
                                {
                                  academy_id: academyId,
                                  phone: cleanPhone,
                                  name: { ar: 'ولي أمر', en: 'Parent' },
                                  is_active: true,
                                },
                              ])
                              .select('id')
                              .single();
                            if (insertErr) throw insertErr;

                            parentId = insertedParent.id;
                            setParentIdMap((prev) => ({ ...prev, [id]: parentId }));

                            const { error: linkErr } = await supabase
                              .from('students')
                              .update({ parent_id: parentId })
                              .eq('id', id)
                              .eq('academy_id', academyId);
                            if (linkErr) {
                              console.error(
                                'Could not link students.parent_id (check RLS):',
                                linkErr
                              );
                              setLocalPhoneMap((p) => ({ ...p, [id]: cleanPhone }));
                              setParentPhoneMap((p) => ({ ...p, [id]: cleanPhone }));
                              showToast(
                                t(
                                  'reports.parent_link_failed',
                                  'تم إنشاء سجل ولي الأمر لكن تعذر ربطه بالطالب'
                                ),
                                'warning'
                              );
                              return;
                            }
                          }

                          setLocalPhoneMap((p) => ({ ...p, [id]: cleanPhone }));
                          setParentPhoneMap((p) => ({ ...p, [id]: cleanPhone }));
                          setEditingPhoneStudentId(null);

                          if (looksLocalZero || !hasPlus) {
                            showToast(
                              t(
                                'reports.phone_saved_check_code',
                                'تم الحفظ، لكن الرقم بدون كود دولة (+) — راجعه قبل الإرسال'
                              ),
                              'warning'
                            );
                          } else {
                            showToast(
                              t('reports.phone_updated', 'تم تحديث رقم الهاتف بنجاح'),
                              'success'
                            );
                          }
                        } catch (err) {
                          console.error('Failed to update phone number:', err);
                          showToast(
                            err?.message ||
                              t('reports.phone_update_failed', 'تعذر تحديث رقم الهاتف'),
                            'error'
                          );
                        } finally {
                          setSavingPhone(false);
                        }
                      }}
                      onCancelEditPhone={() => setEditingPhoneStudentId(null)}
                      setTempPhoneValue={setTempPhoneValue}
                    />
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </PageLayout>
    </div>
  );
}
