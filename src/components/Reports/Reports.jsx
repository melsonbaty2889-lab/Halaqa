import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { FileBarChart, Users, UserCheck, UserX, RotateCcw } from 'lucide-react';

import { supabase } from '@/lib/supabase';
import { Btn, PageLayout, CardSkeleton, EmptyState } from '@/components/UI';
import { resolveLocalizedText } from '@/utils/formatters';
import {
  getNotificationDirection,
  normalizeNotificationLocale,
} from '@/constants/notificationConstants';

import CustomDatePicker from '@/components/UI/CustomDatePicker';
import TemplateSettings from '@/components/Reports/TemplateSettings';
import ReportMetrics from '@/components/Reports/ReportMetrics';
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

export default function Reports({ students = [], academyId, onNavigateToTemplates }) {
  const { t, i18n } = useTranslation();
  const currentLang = i18n?.language || 'ar';
  const normalizedLocale = normalizeNotificationLocale(currentLang, 'ar');
  const resolvedDirection = i18n?.dir ? i18n.dir() : getNotificationDirection(currentLang);
  const isRtl = resolvedDirection === 'rtl';

  const safeString = useCallback(
    (val) => resolveLocalizedText(val, normalizedLocale, ''),
    [normalizedLocale]
  );

  const [selectedDate, setSelectedDate] = useState(() => toLocalIsoDate());
  const [reportsData, setReportsData] = useState({});
  const [templateId, setTemplateId] = useState(null);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [copiedIds, setCopiedIds] = useState(() => new Set());
  const [sentLogs, setSentLogs] = useState({});
  const [toastMessage, setToastMessage] = useState('');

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

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const showToast = useCallback((msg) => {
    setToastMessage(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToastMessage(''), 2500);
  }, []);

  const formattedDateString = useMemo(() => {
    if (!selectedDate) return '';
    try {
      return new Intl.DateTimeFormat(normalizedLocale, {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        numberingSystem: 'latn',
      }).format(new Date(selectedDate));
    } catch {
      return selectedDate;
    }
  }, [selectedDate, normalizedLocale]);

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

      const dayStart = `${selectedDate}T00:00:00.000Z`;
      const dayEnd = `${selectedDate}T23:59:59.999Z`;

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
              .or(
                `student_id.in.(${studentIds.join(',')}),recipient_user_id.in.(${studentIds.join(',')})`
              )
              .gte('created_at', dayStart)
              .lte('created_at', dayEnd)
          : Promise.resolve({ data: [], error: null }),
        studentIds.length > 0
          ? supabase
              .from('student_guardians')
              .select('student_id, parent_id, is_primary, can_receive_notifications, created_at, parents(id, phone)')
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
          const sid = row?.student_id || row?.recipient_user_id;
          if (!sid || !studentIdsSet.has(sid)) return;
          const metaDate = row?.metadata?.report_date;
          if (!metaDate || metaDate === selectedDate) {
            logsMap[sid] = true;
          }
        });
      }

      setReportsData(mappedData);
      setSentLogs(logsMap);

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

  const markAsSentInDB = useCallback(
    async (studentId, reportText, recipientType = 'parent') => {
      const lockKey = `${selectedDate}:${studentId}`;
      if (sendingLockRef.current.has(lockKey)) return;
      sendingLockRef.current.add(lockKey);

      setSentLogs((prev) => ({ ...prev, [studentId]: true }));
      try {
        const { error } = await supabase.from('notification_logs').insert([
          {
            academy_id: academyId,
            student_id: studentId,
            recipient_user_id: studentId,
            channel_used: 'whatsapp',
            status: 'sent',
            sent_text: reportText,
            template_id: templateId,
            locale_code: normalizedLocale,
            idempotency_key: `${academyId}:${selectedDate}:${studentId}:whatsapp`,
            metadata: {
              report_date: selectedDate,
              recipient_type: recipientType,
            },
          },
        ]);
        if (error) {
          console.error('notification_logs insert failed:', error);
        }
      } catch (err) {
        console.error('Error recording notification log:', err);
      } finally {
        setTimeout(() => {
          sendingLockRef.current.delete(lockKey);
        }, 1200);
      }
    },
    [academyId, templateId, selectedDate, normalizedLocale]
  );

  const handleSendWhatsApp = useCallback(
    (student, record) => {
      const recipient = getRecipient(student, record);
      const text = getParsedMessage({
        student,
        record,
        template: messageTemplate,
        formattedDate: formattedDateString,
        locale: normalizedLocale,
        safeString,
        recipientType: recipient.recipientType,
      });
      const link = generateWhatsAppLink(recipient, text);
      if (link === '#') return;
      markAsSentInDB(student.id, text, recipient.recipientType);
      const opened = window.open(link, '_blank', 'noopener,noreferrer');
      if (opened) opened.opener = null;
    },
    [
      getRecipient,
      messageTemplate,
      formattedDateString,
      normalizedLocale,
      safeString,
      markAsSentInDB,
    ]
  );

  const handleCopyToClipboard = useCallback(
    (student, record) => {
      const recipient = getRecipient(student, record);
      const text = getParsedMessage({
        student,
        record,
        template: messageTemplate,
        formattedDate: formattedDateString,
        locale: normalizedLocale,
        safeString,
        recipientType: recipient.recipientType,
      });
      navigator.clipboard?.writeText(text);
      setCopiedIds((prev) => new Set(prev).add(student.id));
      showToast(t('reports.copied_success', 'تم نسخ التقرير بنجاح'));
    },
    [getRecipient, messageTemplate, formattedDateString, normalizedLocale, safeString, showToast, t]
  );

  const filteredStudents = useMemo(() => {
    const cleanSearch = safeString(searchTerm).toLowerCase().trim();
    return safeStudents.filter((student) => {
      if (!student) return false;
      const rec = reportsData[student.id];
      const status = rec?.attendance_status || rec?.status || 'present';

      let matchesTab = true;
      if (activeTab === 'present') matchesTab = status === 'present' || status === 'late';
      else if (activeTab === 'absent') matchesTab = status === 'absent' || status === 'excused';
      else if (activeTab === 'unsent') matchesTab = !sentLogs[student.id];

      const studentName = safeString(student?.name || student?.student_name).toLowerCase();
      const recipientPhone = getRecipient(student, rec).phone.toLowerCase();

      return (
        matchesTab &&
        (!cleanSearch || studentName.includes(cleanSearch) || recipientPhone.includes(cleanSearch))
      );
    });
  }, [safeStudents, reportsData, activeTab, searchTerm, sentLogs, safeString, getRecipient]);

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
        return !sentLogs[student.id] && !getRecipient(student, rec).phone;
      }).length,
    [safeStudents, reportsData, sentLogs, getRecipient]
  );

  const handleBulkSendNext = useCallback(() => {
    if (unsentStudents.length === 0) return;
    const nextStudent = unsentStudents[0];
    const rec = reportsData[nextStudent.id] || {};

    handleSendWhatsApp(nextStudent, rec);

    if (unsentStudents.length > 1) {
      const nextStudentId = unsentStudents[1].id;
      setTimeout(() => {
        const element = document.getElementById(`student-card-${nextStudentId}`);
        if (element) {
          element.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      }, 400);
    }
  }, [unsentStudents, reportsData, handleSendWhatsApp]);

  const totalCount = safeStudents.length;
  const sentCount = useMemo(
    () => safeStudents.filter((s) => s?.id && sentLogs[s.id]).length,
    [safeStudents, sentLogs]
  );
  const remainingCount = Math.max(0, totalCount - sentCount);
  const completionPercentage = totalCount > 0 ? Math.round((sentCount / totalCount) * 100) : 0;
  const hasActiveFilters = Boolean(searchTerm.trim()) || activeTab !== 'all';

  const filterTabs = useMemo(
    () => [
      { id: 'all', label: t('reports.tabs.all', 'الكل'), icon: Users },
      { id: 'unsent', label: t('reports.tabs.unsent', 'غير مرسل'), icon: RotateCcw },
      { id: 'present', label: t('reports.tabs.present', 'حاضر'), icon: UserCheck },
      { id: 'absent', label: t('reports.tabs.absent', 'غائب'), icon: UserX },
    ],
    [t]
  );

  return (
    <div
      className="min-h-screen p-3 sm:p-4 bg-transparent text-semantic-textPrimary font-cairo"
      dir={resolvedDirection}
    >
      {toastMessage && (
        <div className="fixed bottom-5 start-1/2 -translate-x-1/2 bg-semantic-success text-semantic-textPrimary font-bold px-4 py-2 rounded-full text-xs shadow-main z-50">
          {toastMessage}
        </div>
      )}

      <PageLayout
        title={t('reports.title', 'التقارير والتحليلات')}
        subtitle={t('reports.subtitle', 'متابعة التقارير اليومية وإرسالها عبر الواتساب')}
        icon={FileBarChart}
        searchQuery={searchTerm}
        onSearchChange={setSearchTerm}
        searchPlaceholder={t('reports.search_placeholder', 'بحث باسم الطالب أو رقم ولي الأمر...')}
        filtersChildren={
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 min-w-0">
            <div className="grid grid-cols-4 sm:flex sm:items-center gap-1.5 min-w-0 w-full">
              {filterTabs.map((tab) => {
                const IconComponent = tab.icon;
                const isActive = activeTab === tab.id;
                return (
                  <Btn
                    key={tab.id}
                    variant={isActive ? 'primary' : 'outline'}
                    onClick={() => setActiveTab(tab.id)}
                    className={`px-2 sm:px-3.5 py-2 text-[11px] sm:text-xs font-semibold whitespace-nowrap rounded-xl flex items-center justify-center gap-1.5 transition-all min-w-0 ${
                      isActive
                        ? 'bg-semantic-success text-semantic-textPrimary border-semantic-successBorder'
                        : 'bg-semantic-surfaceCard text-semantic-textSecondary border-semantic-borderCard hover:text-semantic-textPrimary'
                    }`}
                  >
                    <IconComponent className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{tab.label}</span>
                  </Btn>
                );
              })}
            </div>

            <div className="shrink-0">
              <CustomDatePicker
                selectedDate={selectedDate}
                onChange={(newDate) => setSelectedDate(toLocalIsoDate(newDate))}
                variant="compact"
                label={t('reports.report_date', 'تاريخ التقرير')}
              />
            </div>
          </div>
        }
        totalCount={totalCount}
        filteredCount={filteredStudents.length}
        hasActiveFilters={hasActiveFilters}
        onResetFilters={() => {
          setSearchTerm('');
          setActiveTab('all');
        }}
        onRefresh={fetchReportsAndTemplate}
        countUnitText={t('reports.unit', 'طالب')}
        isRtl={isRtl}
        t={t}
      >
        <div className="space-y-4">
          <ReportMetrics
            totalCount={totalCount}
            completionPercentage={completionPercentage}
            remainingCount={remainingCount}
            unsentCount={unsentStudents.length}
            missingPhoneCount={missingPhoneCount}
            activeTab={activeTab}
            onBulkSend={handleBulkSendNext}
            onSelectAll={() => setActiveTab('all')}
            onSelectRemaining={() => setActiveTab('unsent')}
            onSelectUnsent={() => setActiveTab('unsent')}
          />

          <TemplateSettings
            templateText={messageTemplate}
            onNavigateToTemplates={onNavigateToTemplates}
          />

          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              <CardSkeleton />
              <CardSkeleton />
              <CardSkeleton />
            </div>
          ) : filteredStudents.length === 0 ? (
            <EmptyState
              icon={FileBarChart}
              title={t('reports.no_data_title', 'لا توجد تقارير مطابقة')}
              description={t('reports.no_data', 'لا توجد نتائج مطابقة لليوم المحدد.')}
              actionText={hasActiveFilters ? t('reports.reset_filters', 'إعادة ضبط الفلاتر') : undefined}
              onAction={
                hasActiveFilters
                  ? () => {
                      setSearchTerm('');
                      setActiveTab('all');
                    }
                  : undefined
              }
              isRtl={isRtl}
            />
          ) : (
            <div className="flex flex-col gap-2.5">
              {filteredStudents.map((student) => {
                const rec = reportsData[student.id];
                const recipient = getRecipient(student, rec);

                return (
                  <div id={`student-card-${student.id}`} key={student.id}>
                    <StudentReportCard
                      student={student}
                      record={rec}
                      isSent={!!sentLogs[student.id]}
                      isCopied={copiedIds.has(student.id)}
                      parentPhone={recipient.phone}
                      recipientType={recipient.recipientType}
                      isEditingPhone={editingPhoneStudentId === student.id}
                      tempPhoneValue={tempPhoneValue}
                      savingPhone={savingPhone}
                      safeString={safeString}
                      onCopy={handleCopyToClipboard}
                      onSendWhatsApp={handleSendWhatsApp}
                      onResetSent={(id) =>
                        setSentLogs((p) => {
                          const c = { ...p };
                          delete c[id];
                          return c;
                        })
                      }
                      onStartEditPhone={(id, p) => {
                        setEditingPhoneStudentId(id);
                        setTempPhoneValue(p || '');
                      }}
                      onSavePhone={async (id) => {
                        const cleanPhone = tempPhoneValue.trim();
                        setSavingPhone(true);
                        try {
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
                              throw new Error('No parent row updated (check RLS or academy_id)');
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
                              console.warn('Could not link students.parent_id (check RLS):', linkErr);
                            }
                          }

                          setLocalPhoneMap((p) => ({ ...p, [id]: cleanPhone }));
                          setParentPhoneMap((p) => ({ ...p, [id]: cleanPhone }));
                          setEditingPhoneStudentId(null);
                          showToast(t('reports.phone_updated', 'تم تحديث رقم الهاتف بنجاح'));
                        } catch (err) {
                          console.error('Failed to update phone number:', err);
                          showToast(t('reports.phone_update_failed', 'تعذر تحديث رقم الهاتف'));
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
