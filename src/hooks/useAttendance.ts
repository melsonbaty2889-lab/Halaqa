/* src/hooks/useAttendance.ts */
import { useState, useEffect, useMemo, useCallback } from 'react';
import { supabase } from '@/lib/supabase';
import { getOrCreateSession } from '@/lib/sessionService';

// ── Constants ───────────────────────────────────────────────────
export const DEFAULT_STATS = {
  total: 0,
  present: 0,
  absent: 0,
  late: 0,
  excused: 0,
  rate: 0,
};

// ── Types & Interfaces ──────────────────────────────────────────
export type AttendanceStatus = 'present' | 'absent' | 'late' | 'excused';
export type AttendanceStatusFilter = 'all' | AttendanceStatus;

export interface LocalizedTextMap {
  ar?: string;
  en?: string;
  fr?: string;
  tr?: string;
  ur?: string;
  id?: string;
  [key: string]: string | undefined;
}

export interface StudentNameObject extends LocalizedTextMap {
  id?: string;
  full_name?: string;
}

export interface Student {
  id: string;
  name: string | StudentNameObject;
  halaqa_id?: string;
  halaqa_ids?: string[];
  educational_track?: string;
  track?: string;
  phone?: string;
  [key: string]: any;
}

export interface Halaqa {
  id: string;
  name?: string | LocalizedTextMap;
  educational_track?: string;
  curriculum_id?: string | null;
  teacher_id?: string | null;
  days_of_week?: string[];
  track?: string;
  is_archived?: boolean;
  [key: string]: any;
}

export interface CurriculumInfo {
  id: string;
  title?: LocalizedTextMap | string;
  description?: LocalizedTextMap | string | null;
  category?: string | null;
  code?: string | null;
  is_active?: boolean;
}

export interface CurriculumItemEntry {
  id: string;
  level_id: string;
  title?: LocalizedTextMap | string;
  item_type: string;
  content_type: string;
  order_index: number;
  surah_number?: number | null;
  from_ayah?: number | null;
  to_ayah?: number | null;
  book_name?: string | null;
  chapter_number?: number | null;
  from_page?: number | null;
  to_page?: number | null;
  level_title?: LocalizedTextMap | string | null;
}

export interface AttendanceEntry {
  status: AttendanceStatus;
  notes: string;
  new_memorization: string;
  retention_assignment: string;
  lesson_activity: string;
  curriculum_item_id: string | null;
  session_grade: number;
}

export interface AttendanceRecordPayload {
  student_id: string;
  academy_id: string;
  halaqa_id: string;
  session_id: string | null;
  date: string;
  status: AttendanceStatus;
  notes: string | null;
  new_memorization: string | null;
  retention_assignment: string | null;
  lesson_activity: string | null;
  curriculum_item_id: string | null;
  session_grade: number | null;
  updated_at?: string;
}

export interface MessageState {
  text: string;
  type: 'error' | 'success' | 'info' | '';
}

export interface UseAttendanceProps {
  students?: Student[];
  academyId?: string;
  halaqas?: Halaqa[];
  t?: (key: string, fallback?: string) => string;
  i18n?: {
    language?: string;
    exists?: (key: string) => boolean;
  };
}

// ── Helpers ─────────────────────────────────────────────────────

const resolveLocalizedLabel = (
  value: string | LocalizedTextMap | null | undefined,
  lang: string
): string => {
  if (!value) return '';
  if (typeof value === 'string') return value;
  if (typeof value === 'object') {
    return (
      value[lang] ||
      value.ar ||
      value.en ||
      value.fr ||
      value.tr ||
      value.ur ||
      value.id ||
      Object.values(value).find((v) => typeof v === 'string' && v.trim() !== '') ||
      ''
    );
  }
  return String(value);
};

const createEmptyAttendanceEntry = (
  status: AttendanceStatus = 'present'
): AttendanceEntry => ({
  status,
  notes: '',
  new_memorization: '',
  retention_assignment: '',
  lesson_activity: '',
  curriculum_item_id: null,
  session_grade: 10,
});

// ── Main Hook ───────────────────────────────────────────────────

export function useAttendance({
  students = [],
  academyId,
  halaqas = [],
  t,
  i18n,
}: UseAttendanceProps = {}) {
  const currentLang = String(i18n?.language || 'ar').toLowerCase();
  const isRtl = currentLang === 'ar' || currentLang.startsWith('ur');

  const [selectedDate, setSelectedDate] = useState<string>(
    () => new Date().toISOString().split('T')[0]
  );
  const [selectedHalaqaId, setSelectedHalaqaId] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<AttendanceStatusFilter>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [attendanceData, setAttendanceData] = useState<Record<string, AttendanceEntry>>({});
  const [enrolledStudentIds, setEnrolledStudentIds] = useState<string[]>([]);
  const [curriculumInfo, setCurriculumInfo] = useState<CurriculumInfo | null>(null);
  const [curriculumItems, setCurriculumItems] = useState<CurriculumItemEntry[]>([]);
  const [loadingFetch, setLoadingFetch] = useState<boolean>(false);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [message, setMessage] = useState<MessageState>({ text: '', type: '' });

  // 🛠️ دالة ترجمة مساعدة
  const translateText = useCallback(
    (key: string, defaultText: string): string => {
      try {
        if (typeof t === 'function') {
          return t(key, defaultText);
        }
      } catch (err) {
        console.warn('Translation lookup failed:', err);
      }
      return defaultText;
    },
    [t]
  );

  // 🔍 استخراج النص القابل للبحث
  const getSearchableName = useCallback(
    (nameData: string | StudentNameObject | undefined): string => {
      if (!nameData) return '';
      if (typeof nameData === 'string') return nameData;
      if (typeof nameData === 'object') {
        return Object.values(nameData).filter(Boolean).join(' ');
      }
      return String(nameData);
    },
    []
  );

  // 🎯 الحلقة النشطة ومعلومات مادتها/منهجها
  const activeHalaqa = useMemo(() => {
    if (!Array.isArray(halaqas) || !selectedHalaqaId) return null;
    return halaqas.find((h) => h && String(h.id) === String(selectedHalaqaId)) || null;
  }, [halaqas, selectedHalaqaId]);

  const effectiveTrack = useMemo(() => {
    return (
      activeHalaqa?.educational_track ||
      activeHalaqa?.track ||
      'hifz'
    );
  }, [activeHalaqa]);

  const curriculumTitle = useMemo(() => {
    return resolveLocalizedLabel(curriculumInfo?.title, currentLang);
  }, [curriculumInfo, currentLang]);

  // 📚 جلب الطلاب المنتسبين للحلقة عبر student_halaqas والمنهج المرتبط بالحلقة
  useEffect(() => {
    let isCancelled = false;

    const loadHalaqaContext = async () => {
      if (!selectedHalaqaId) {
        if (!isCancelled) {
          setEnrolledStudentIds([]);
          setCurriculumInfo(null);
          setCurriculumItems([]);
        }
        return;
      }

      try {
        let linksQuery = supabase
          .from('student_halaqas')
          .select('student_id, status, is_archived')
          .eq('halaqa_id', selectedHalaqaId)
          .eq('is_archived', false);

        if (academyId) {
          linksQuery = linksQuery.eq('academy_id', academyId);
        }

        const linksRes = await linksQuery;
        if (!isCancelled && !linksRes.error && Array.isArray(linksRes.data)) {
          const ids = linksRes.data
            .filter((row: any) => row?.student_id && row?.status !== 'inactive')
            .map((row: any) => String(row.student_id));
          setEnrolledStudentIds(ids);
        }

        const curriculumId = activeHalaqa?.curriculum_id;
        if (!curriculumId) {
          if (!isCancelled) {
            setCurriculumInfo(null);
            setCurriculumItems([]);
          }
          return;
        }

        const { data: currData, error: currError } = await supabase
          .from('curricula')
          .select('id, title, description, category, code, is_active')
          .eq('id', curriculumId)
          .maybeSingle();

        if (!isCancelled && !currError) {
          setCurriculumInfo(currData || null);
        }

        const { data: levelsData, error: levelsError } = await supabase
          .from('curriculum_levels')
          .select('id, title, order_index')
          .eq('curriculum_id', curriculumId)
          .order('order_index', { ascending: true });

        if (!isCancelled && !levelsError && Array.isArray(levelsData) && levelsData.length > 0) {
          const levelIds = levelsData.map((lvl: any) => lvl.id).filter(Boolean);
          const levelTitleMap = new Map<string, any>();
          levelsData.forEach((lvl: any) => {
            if (lvl?.id) levelTitleMap.set(String(lvl.id), lvl.title);
          });

          const { data: itemsData, error: itemsError } = await supabase
            .from('curriculum_items')
            .select(
              'id, level_id, title, item_type, content_type, order_index, surah_number, from_ayah, to_ayah, book_name, chapter_number, from_page, to_page'
            )
            .in('level_id', levelIds)
            .order('order_index', { ascending: true });

          if (!isCancelled && !itemsError && Array.isArray(itemsData)) {
            setCurriculumItems(
              itemsData.map((it: any) => ({
                ...it,
                level_title: levelTitleMap.get(String(it.level_id)) || null,
              }))
            );
          }
        } else if (!isCancelled) {
          setCurriculumItems([]);
        }
      } catch (err) {
        console.warn('Halaqa curriculum/enrollment load warning:', err);
      }
    };

    loadHalaqaContext();

    return () => {
      isCancelled = true;
    };
  }, [selectedHalaqaId, activeHalaqa?.curriculum_id, academyId]);

  // 🔍 الطلاب المطابقون للحلقة والبحث (مرجع الإحصائيات)
  const baseFilteredStudents = useMemo(() => {
    if (!Array.isArray(students)) return [];

    const query = searchQuery.trim().toLowerCase();
    const enrolledSet = new Set(enrolledStudentIds.map(String));

    return students.filter((student) => {
      if (!student) return false;

      const studentIdStr = String(student.id || '');
      const directMatch =
        student.halaqa_id && String(student.halaqa_id) === String(selectedHalaqaId);
      const listMatch =
        Array.isArray(student.halaqa_ids) &&
        student.halaqa_ids.some((hid) => String(hid) === String(selectedHalaqaId));
      const junctionMatch = enrolledSet.has(studentIdStr);

      const matchHalaqa =
        !selectedHalaqaId || directMatch || listMatch || junctionMatch;

      const studentNameStr = getSearchableName(student.name).toLowerCase();
      const matchSearch = !query || studentNameStr.includes(query);

      return matchHalaqa && matchSearch;
    });
  }, [students, selectedHalaqaId, enrolledStudentIds, searchQuery, getSearchableName]);

  // 🔍 فلترة الطلاب بحسب الحالة المختارة أيضاً
  const filteredStudents = useMemo(() => {
    if (statusFilter === 'all') return baseFilteredStudents;

    return baseFilteredStudents.filter((student) => {
      const currentStatus: AttendanceStatus =
        attendanceData[student.id]?.status || 'present';
      return currentStatus === statusFilter;
    });
  }, [baseFilteredStudents, statusFilter, attendanceData]);

  // 📊 حساب الإحصائيات
  const stats = useMemo(() => {
    const total = baseFilteredStudents.length;
    if (total === 0) return DEFAULT_STATS;

    let present = 0,
      absent = 0,
      late = 0,
      excused = 0;

    baseFilteredStudents.forEach((st) => {
      const status = attendanceData[st.id]?.status || 'present';
      if (status === 'present') present++;
      else if (status === 'absent') absent++;
      else if (status === 'late') late++;
      else if (status === 'excused') excused++;
    });

    const rate = Math.round(((present + late) / total) * 100);
    return { total, present, absent, late, excused, rate };
  }, [baseFilteredStudents, attendanceData]);

  // 🔄 جلب سجل الحضور لليوم المحدد من Supabase
  const fetchAttendance = useCallback(async () => {
    if (!academyId || !selectedDate) {
      setAttendanceData({});
      setLoadingFetch(false);
      return;
    }

    setLoadingFetch(true);
    setMessage({ text: '', type: '' });

    try {
      let query = supabase
        .from('attendance')
        .select('*')
        .eq('academy_id', academyId)
        .eq('date', selectedDate);

      if (selectedHalaqaId) {
        query = query.eq('halaqa_id', selectedHalaqaId);
      }

      const { data, error } = await query;
      if (error) throw error;

      const mappedData: Record<string, AttendanceEntry> = {};
      if (data && Array.isArray(data)) {
        data.forEach((record: any) => {
          if (record && record.student_id) {
            mappedData[record.student_id] = {
              status: record.status || 'present',
              notes: record.notes || '',
              new_memorization: record.new_memorization || '',
              retention_assignment: record.retention_assignment || '',
              lesson_activity: record.lesson_activity || '',
              curriculum_item_id: record.curriculum_item_id || null,
              session_grade: record.session_grade ?? 10,
            };
          }
        });
      }
      setAttendanceData(mappedData);
    } catch (error: any) {
      console.warn('Attendance fetch error:', error?.message || error);
      setMessage({
        text: translateText('fetchFailed', 'تعذر استرجاع سجلات الحضور لهذا اليوم.'),
        type: 'error',
      });
      setAttendanceData({});
    } finally {
      setLoadingFetch(false);
    }
  }, [academyId, selectedDate, selectedHalaqaId, translateText]);

  useEffect(() => {
    fetchAttendance();
  }, [fetchAttendance]);

  // ⚡ تحديث حقل طالب محدد
  const updateStudentField = useCallback(
    (studentId: string, field: keyof AttendanceEntry, value: any) => {
      setAttendanceData((prev) => ({
        ...prev,
        [studentId]: {
          ...createEmptyAttendanceEntry(),
          ...(prev[studentId] || {}),
          [field]: value,
        },
      }));
    },
    []
  );

  // 🚀 تسجيل الجميع حضوراً بضغطة واحدة
  const handleMarkAllPresent = useCallback(() => {
    if (filteredStudents.length === 0) return;
    setAttendanceData((prev) => {
      const updated = { ...prev };
      filteredStudents.forEach((st) => {
        if (st?.id) {
          updated[st.id] = {
            ...createEmptyAttendanceEntry('present'),
            ...(prev[st.id] || {}),
            status: 'present',
          };
        }
      });
      return updated;
    });
    setMessage({
      text: translateText('allMarkedPresent', 'تم تحديد جميع الطلاب المعروضين كحضور 🟢'),
      type: 'success',
    });
  }, [filteredStudents, translateText]);

  // 🔥 الحفظ المجمع مع ربط session_id و curriculum_item_id تلقائياً
  const handleSaveAttendance = async () => {
    if (!academyId) {
      setMessage({
        text: translateText('errorLoading', 'حدث خطأ في معرف الأكاديمية'),
        type: 'error',
      });
      return;
    }

    const recordsToSave = statusFilter === 'all' ? baseFilteredStudents : filteredStudents;

    if (recordsToSave.length === 0) {
      setMessage({
        text: translateText('noStudentsToSave', 'لا يوجد طلاب متاحين للحفظ'),
        type: 'error',
      });
      return;
    }

    setIsSaving(true);
    setMessage({ text: '', type: '' });

    const fallbackHalaqaId = halaqas && halaqas.length > 0 ? halaqas[0].id : null;
    const activeHalaqaId = selectedHalaqaId || fallbackHalaqaId;

    try {
      // 1️⃣ جلب أو إنشاء رأس الجلسة للحصول على session_id
      let sessionId: string | null = null;
      if (activeHalaqaId) {
        const currentHalaqa = halaqas.find((h) => String(h.id) === String(activeHalaqaId));
        const session = await getOrCreateSession({
          academyId,
          halaqaId: activeHalaqaId,
          teacherId: currentHalaqa?.teacher_id || null,
          sessionType:
            currentHalaqa?.educational_track ||
            currentHalaqa?.track ||
            'standard',
        });
        sessionId = session?.id || null;
      }

      const attendanceRecords: AttendanceRecordPayload[] = [];

      for (const student of recordsToSave) {
        if (!student?.id) continue;

        const currentRecord = attendanceData[student.id];
        const isPresent =
          !currentRecord?.status ||
          currentRecord.status === 'present' ||
          currentRecord.status === 'late';

        const targetHalaqaId =
          selectedHalaqaId || student.halaqa_id || fallbackHalaqaId;

        if (!targetHalaqaId) {
          throw new Error(
            translateText('noHalaqaError', 'تعذر تحديد الحلقة التابع لها الطالب.')
          );
        }

        attendanceRecords.push({
          student_id: student.id,
          academy_id: academyId,
          halaqa_id: targetHalaqaId,
          session_id: sessionId,
          date: selectedDate,
          status: currentRecord?.status || 'present',
          notes: (currentRecord?.notes || '').trim() || null,
          new_memorization: isPresent
            ? (currentRecord?.new_memorization || '').trim() || null
            : null,
          retention_assignment: isPresent
            ? (currentRecord?.retention_assignment || '').trim() || null
            : null,
          lesson_activity: isPresent
            ? (currentRecord?.lesson_activity || '').trim() || null
            : null,
          curriculum_item_id: isPresent
            ? currentRecord?.curriculum_item_id || null
            : null,
          session_grade: isPresent ? Number(currentRecord?.session_grade ?? 10) : null,
          updated_at: new Date().toISOString(),
        });
      }

      if (attendanceRecords.length === 0) {
        setMessage({
          text: translateText('noStudentsToSave', 'لا يوجد طلاب للحفظ'),
          type: 'error',
        });
        return;
      }

      // 2️⃣ الحفظ المجمع في Supabase مع الـ session_id و curriculum_item_id
      const { error } = await supabase
        .from('attendance')
        .upsert(attendanceRecords, { onConflict: 'student_id,halaqa_id,date' });

      if (error) throw error;

      setMessage({
        text: translateText(
          'attendanceSavedSuccess',
          'تم توثيق واعتماد سجل الحضور والتسميع اليومي بنجاح! 🎉'
        ),
        type: 'success',
      });
    } catch (error: any) {
      console.warn('Save error:', error?.message || error);
      setMessage({
        text: `${translateText('saveFailed', 'فشل الحفظ:')} ${error?.message || ''}`,
        type: 'error',
      });
    } finally {
      setIsSaving(false);
    }
  };

  return {
    isRtl,
    selectedDate,
    setSelectedDate,
    selectedHalaqaId,
    setSelectedHalaqaId,
    activeHalaqa,
    effectiveTrack,
    curriculumInfo,
    curriculumTitle,
    curriculumItems,
    statusFilter,
    setStatusFilter,
    searchQuery,
    setSearchQuery,
    attendanceData,
    loadingFetch,
    isSaving,
    message,
    setMessage,
    filteredStudents,
    stats,
    updateStudentField,
    handleMarkAllPresent,
    handleSaveAttendance,
    translateText,
    refetchAttendance: fetchAttendance,
  };
}

export default useAttendance;
