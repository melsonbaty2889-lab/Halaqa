import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { BookOpen, Users, UserCheck, UserX, RotateCcw, Loader2 } from 'lucide-react';

import { supabase } from '@/lib/supabase';
import { Card, Btn, PageLayout } from '@/components/UI';

import CustomDatePicker from '@/components/UI/CustomDatePicker';
import TemplateSettings from '@/components/Reports/TemplateSettings';
import ReportMetrics from '@/components/Reports/ReportMetrics';
import StudentReportCard from '@/components/Reports/StudentReportCard';
import { getParsedMessage, generateWhatsAppLink } from './ReportHelpers';

export default function Reports({ students = [], academyId }) {
  const { t, i18n } = useTranslation();
  const currentLang = i18n.language || 'ar';
  const isRtl = currentLang.startsWith('ar');

  const safeString = useCallback((val) => {
    if (val === null || val === undefined) return '';
    if (typeof val === 'string') return val;
    if (typeof val === 'number') return String(val);
    if (typeof val === 'object') return val[currentLang] || val.ar || val.en || '';
    return String(val);
  }, [currentLang]);

  const [selectedDate, setSelectedDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [reportsData, setReportsData] = useState({});
  const [templateId, setTemplateId] = useState(null);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [copiedId, setCopiedId] = useState(null);
  const [sentLogs, setSentLogs] = useState({});
  const [toastMessage, setToastMessage] = useState('');

  const [editingPhoneStudentId, setEditingPhoneStudentId] = useState(null);
  const [tempPhoneValue, setTempPhoneValue] = useState('');
  const [savingPhone, setSavingPhone] = useState(false);
  const [localPhoneMap, setLocalPhoneMap] = useState({});

  const [messageTemplate, setMessageTemplate] = useState('');

  const showToast = useCallback((msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(''), 2500);
  }, []);

  const formattedDateString = useMemo(() => {
    if (!selectedDate) return '';
    try {
      return new Intl.DateTimeFormat(currentLang, {
        day: 'numeric',
        month: 'short',
        year: 'numeric'
      }).format(new Date(selectedDate));
    } catch {
      return selectedDate;
    }
  }, [selectedDate, currentLang]);

  const fetchReportsAndTemplate = useCallback(async () => {
    if (!academyId) return;
    setLoading(true);
    try {
      const { data: tmplData } = await supabase
        .from('notification_templates')
        .select('*')
        .eq('academy_id', academyId)
        .eq('trigger_event', 'daily_report')
        .eq('is_active', true)
        .maybeSingle();

      if (tmplData && tmplData.template_body) {
        setTemplateId(tmplData.id);
        setMessageTemplate(tmplData.template_body);
      }

      const { data: viewData, error } = await supabase
        .from('v_daily_reports_status')
        .select('*')
        .eq('academy_id', academyId)
        .eq('date', selectedDate);

      if (error) throw error;

      const mappedData = {};
      const logsMap = {};

      const safeViewData = Array.isArray(viewData) ? viewData : [];
      safeViewData.forEach(rec => {
        if (rec && rec.student_id) {
          mappedData[rec.student_id] = rec;
          if (rec.is_sent) logsMap[rec.student_id] = true;
        }
      });

      setReportsData(mappedData);
      setSentLogs(logsMap);
    } catch (err) {
      console.error('Error fetching reports data:', err);
      setReportsData({});
      setSentLogs({});
    } finally {
      setLoading(false);
    }
  }, [academyId, selectedDate]);

  useEffect(() => {
    fetchReportsAndTemplate();
  }, [fetchReportsAndTemplate]);

  const markAsSentInDB = async (studentId, reportText) => {
    setSentLogs(prev => ({ ...prev, [studentId]: true }));
    try {
      await supabase.from('notification_logs').insert([{
        academy_id: academyId,
        recipient_user_id: studentId,
        channel_used: 'whatsapp',
        status: 'sent',
        sent_text: reportText,
        template_id: templateId
      }]);
    } catch (err) {
      console.error('Error recording notification log:', err);
    }
  };

  const handleSendWhatsApp = useCallback((student, record) => {
    const text = getParsedMessage({
      student,
      record,
      template: messageTemplate,
      formattedDate: formattedDateString,
      locale: currentLang,
      safeString
    });
    const phone = localPhoneMap[student.id] || safeString(student?.parent_phone || student?.phone || record?.parent_phone);
    const link = generateWhatsAppLink(phone, text);
    markAsSentInDB(student.id, text);
    window.open(link, '_blank');
  }, [messageTemplate, formattedDateString, currentLang, safeString, localPhoneMap]);

  const handleCopyToClipboard = (student, record) => {
    const text = getParsedMessage({
      student,
      record,
      template: messageTemplate,
      formattedDate: formattedDateString,
      locale: currentLang,
      safeString
    });
    navigator.clipboard.writeText(text);
    setCopiedId(student.id);
    markAsSentInDB(student.id, text);
    showToast(t('reports.copied_success', { defaultValue: isRtl ? "تم نسخ التقرير بنجاح" : "Report copied to clipboard" }));
    setTimeout(() => setCopiedId(null), 2000);
  };

  const safeStudents = useMemo(() => Array.isArray(students) ? students : [], [students]);

  const filteredStudents = useMemo(() => {
    const cleanSearch = safeString(searchTerm).toLowerCase().trim();
    return safeStudents.filter(student => {
      if (!student) return false;
      const rec = reportsData[student.id];
      const status = rec?.attendance_status || rec?.status || 'present';

      let matchesTab = true;
      if (activeTab === 'present') matchesTab = (status === 'present' || status === 'late');
      else if (activeTab === 'absent') matchesTab = (status === 'absent' || status === 'excused');
      else if (activeTab === 'unsent') matchesTab = !sentLogs[student.id];

      const studentName = safeString(student?.name || student?.student_name).toLowerCase();
      const parentPhone = (localPhoneMap[student.id] || safeString(student?.parent_phone || student?.phone)).toLowerCase();

      return matchesTab && (!cleanSearch || studentName.includes(cleanSearch) || parentPhone.includes(cleanSearch));
    });
  }, [safeStudents, reportsData, activeTab, searchTerm, sentLogs, safeString, localPhoneMap]);

  const unsentStudents = useMemo(() => {
    return safeStudents.filter(student => {
      if (!student) return false;
      const phone = localPhoneMap[student.id] || safeString(student?.parent_phone || student?.phone);
      return !sentLogs[student.id] && phone;
    });
  }, [safeStudents, sentLogs, localPhoneMap, safeString]);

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
  const sentCount = Object.keys(sentLogs).length;
  const remainingCount = Math.max(0, totalCount - sentCount);
  const completionPercentage = totalCount > 0 ? Math.round((sentCount / totalCount) * 100) : 0;
  const hasActiveFilters = Boolean(searchTerm.trim()) || activeTab !== 'all';

  return (
    <div className="min-h-screen p-4 bg-transparent text-semantic-textPrimary">
      {toastMessage && (
        <div className="fixed bottom-5 left-1/2 -translate-x-1/2 bg-semantic-success text-semantic-textPrimary font-bold px-4 py-2 rounded-full text-xs shadow-xl z-[9999] animate-bounce">
          {toastMessage}
        </div>
      )}

      <PageLayout
        title={t('reports.title', { defaultValue: isRtl ? "تقارير الحلقة الذكية" : "Smart Halaqa Reports" })}
        icon={BookOpen}
        searchQuery={searchTerm}
        onSearchChange={setSearchTerm}
        searchPlaceholder={t('reports.search_placeholder', { defaultValue: isRtl ? "بحث باسم الطالب..." : "Search..." })}
        filtersChildren={
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
              {[
                { id: 'all', label: t('reports.tabs.all', { defaultValue: isRtl ? "الكل" : "All" }), icon: Users },
                { id: 'unsent', label: t('reports.tabs.unsent', { defaultValue: isRtl ? "غير مرسل" : "Unsent" }), icon: RotateCcw },
                { id: 'present', label: t('reports.tabs.present', { defaultValue: isRtl ? "حاضر" : "Present" }), icon: UserCheck },
                { id: 'absent', label: t('reports.tabs.absent', { defaultValue: isRtl ? "غائب" : "Absent" }), icon: UserX }
              ].map(tab => {
                const IconComponent = tab.icon;
                const isActive = activeTab === tab.id;
                return (
                  <Btn
                    key={tab.id}
                    variant={isActive ? 'primary' : 'outline'}
                    onClick={() => setActiveTab(tab.id)}
                    className={`px-3 py-1.5 text-xs font-semibold whitespace-nowrap rounded-lg flex items-center gap-1.5 transition-all ${
                      isActive
                        ? 'bg-semantic-success text-semantic-textPrimary border-semantic-successBorder'
                        : 'bg-semantic-surfaceCard text-semantic-textSecondary border-semantic-borderCard hover:text-semantic-textPrimary'
                    }`}
                  >
                    <IconComponent className="w-3.5 h-3.5" />
                    <span>{tab.label}</span>
                  </Btn>
                );
              })}
            </div>

            <CustomDatePicker
              selectedDate={selectedDate}
              onChange={(newDate) => setSelectedDate(newDate)}
              variant="compact"
            />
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
        countUnitText={t('reports.unit', { defaultValue: isRtl ? 'طالب' : 'student' })}
        isRtl={isRtl}
        t={t}
      >
        <div className="space-y-4">
          <ReportMetrics
            totalCount={totalCount}
            completionPercentage={completionPercentage}
            remainingCount={remainingCount}
            unsentCount={unsentStudents.length}
            onBulkSend={handleBulkSendNext}
          />

          <TemplateSettings
            templateText={messageTemplate}
            setTemplateText={setMessageTemplate}
            formattedDate={formattedDateString}
          />

          {loading ? (
            <div className="flex flex-col items-center justify-center py-12 text-semantic-success">
              <Loader2 className="w-7 h-7 animate-spin mb-2" />
              <span className="text-xs text-semantic-textSecondary">
                {t('reports.loading', { defaultValue: isRtl ? 'جاري تحميل التقارير...' : 'Loading reports...' })}
              </span>
            </div>
          ) : filteredStudents.length === 0 ? (
            <Card className="text-center p-8 text-semantic-textSecondary text-xs bg-semantic-surfaceCard border-semantic-borderCard rounded-xl">
              {t('reports.no_data', { defaultValue: isRtl ? 'لا توجد نتائج مطابقة لليوم المحدد.' : 'No matching records found.' })}
            </Card>
          ) : (
            <div className="flex flex-col gap-2.5">
              {filteredStudents.map(student => (
                <div id={`student-card-${student.id}`} key={student.id}>
                  <StudentReportCard
                    student={student}
                    record={reportsData[student.id]}
                    isSent={!!sentLogs[student.id]}
                    parentPhone={localPhoneMap[student.id] || safeString(student?.parent_phone || student?.phone)}
                    isEditingPhone={editingPhoneStudentId === student.id}
                    tempPhoneValue={tempPhoneValue}
                    savingPhone={savingPhone}
                    copiedId={copiedId}
                    safeString={safeString}
                    onCopy={handleCopyToClipboard}
                    onSendWhatsApp={handleSendWhatsApp}
                    onResetSent={(id) => setSentLogs(p => { const c = { ...p }; delete c[id]; return c; })}
                    onStartEditPhone={(id, p) => { setEditingPhoneStudentId(id); setTempPhoneValue(p || ''); }}
                    onSavePhone={async (id) => {
                      setSavingPhone(true);
                      try {
                        await supabase.from('students').update({ parent_phone: tempPhoneValue.trim() }).eq('id', id);
                        setLocalPhoneMap(p => ({ ...p, [id]: tempPhoneValue.trim() }));
                        setEditingPhoneStudentId(null);
                        showToast(t('reports.phone_updated', { defaultValue: isRtl ? "تم تحديث رقم الهاتف بنجاح" : "Phone number updated" }));
                      } catch (err) {
                        console.error('Failed to update phone number:', err);
                      } finally {
                        setSavingPhone(false);
                      }
                    }}
                    onCancelEditPhone={() => setEditingPhoneStudentId(null)}
                    setTempPhoneValue={setTempPhoneValue}
                  />
                </div>
              ))}
            </div>
          )}
        </div>
      </PageLayout>
    </div>
  );
}
