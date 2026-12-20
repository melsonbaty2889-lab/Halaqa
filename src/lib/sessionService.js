// src/lib/sessionService.js
import { supabase } from './supabase';
import { sendNotification } from './notificationService.js';
import { NOTIFICATION_TYPES } from '../constants/notificationConstants.js';

const getTodayDateString = () => {
  const d = new Date();
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const toSafeNumberOrNull = (val) => {
  if (val === undefined || val === null || val === '') return null;
  const num = Number(val);
  return Number.isFinite(num) ? num : null;
};

const ALLOWED_EXAM_TYPES = new Set(['weekly', 'monthly', 'quarterly', 'final']);

const normalizeExamType = (examType) => {
  if (typeof examType === 'string' && ALLOWED_EXAM_TYPES.has(examType)) {
    return examType;
  }
  return 'monthly';
};

/**
 * جلب جلسة اليوم للحلقة أو إنشاء واحدة جديدة تلقائياً مع دعم نوع الجلسة والمعلم
 */
export const getOrCreateSession = async ({
  academyId,
  halaqaId,
  teacherId,
  sessionType = 'standard',
  sessionNotes = null
}) => {
  if (!academyId || !halaqaId) {
    throw new Error('academyId and halaqaId are required to get or create a session.');
  }

  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);

  const endOfDay = new Date();
  endOfDay.setHours(23, 59, 59, 999);

  const { data: existingSession, error: fetchError } = await supabase
    .from('attendance_sessions')
    .select('*')
    .eq('academy_id', academyId)
    .eq('halaqa_id', halaqaId)
    .eq('session_type', sessionType)
    .gte('session_date', startOfDay.toISOString())
    .lte('session_date', endOfDay.toISOString())
    .maybeSingle();

  if (fetchError) {
    console.error('🚨 Error fetching session:', fetchError.message);
    throw fetchError;
  }

  if (existingSession) {
    return existingSession;
  }

  const { data: newSession, error: insertError } = await supabase
    .from('attendance_sessions')
    .insert([
      {
        academy_id: academyId,
        halaqa_id: halaqaId,
        teacher_id: teacherId || null,
        session_date: new Date().toISOString(),
        session_type: sessionType,
        session_notes: sessionNotes
      }
    ])
    .select()
    .single();

  if (insertError) {
    console.error('🚨 Error creating session:', insertError.message);
    throw insertError;
  }

  return newSession;
};

export const fetchAttendance = async (academyId, date) => {
  if (!academyId || !date) return [];

  const { data, error } = await supabase
    .from('attendance')
    .select('*')
    .eq('academy_id', academyId)
    .eq('date', date);

  if (error) {
    console.error('🚨 Error fetching attendance:', error.message);
    throw error;
  }
  return data || [];
};

export const upsertAttendance = async (records) => {
  if (!records || !Array.isArray(records) || records.length === 0) return true;

  const { data, error } = await supabase
    .from('attendance')
    .upsert(records, { onConflict: 'student_id,halaqa_id,date' })
    .select();

  if (error) {
    console.error('🚨 Error upserting attendance:', error.message);
    throw error;
  }
  return data || true;
};

export const saveDailySession = async ({
  studentId,
  academyId,
  halaqaId,
  teacherId,
  attendanceStatus,
  attendanceNotes,
  hifzData,
  sessionType = 'standard'
}) => {
  try {
    if (!studentId || !academyId) {
      throw new Error('studentId and academyId are required.');
    }

    const today = getTodayDateString();
    let sessionId = null;

    if (halaqaId) {
      const session = await getOrCreateSession({
        academyId,
        halaqaId,
        teacherId,
        sessionType
      });
      sessionId = session?.id || null;
    }

    const { data: attendanceRow, error: attendanceError } = await supabase
      .from('attendance')
      .upsert(
        {
          student_id: studentId,
          academy_id: academyId,
          halaqa_id: halaqaId || null,
          session_id: sessionId,
          date: today,
          status: attendanceStatus,
          notes: attendanceNotes || null,
          curriculum_item_id: hifzData?.curriculumItemId || null
        },
        { onConflict: 'student_id,halaqa_id,date' }
      )
      .select('id')
      .maybeSingle();

    if (attendanceError) throw attendanceError;

    const attendanceId = attendanceRow?.id || null;

    if ((attendanceStatus === 'present' || attendanceStatus === 'late') && hifzData) {
      const { error: progressError } = await supabase
        .from('daily_progress')
        .insert([
          {
            student_id: studentId,
            academy_id: academyId,
            teacher_id: teacherId || null,
            halaqa_id: halaqaId || null,
            attendance_id: attendanceId,
            curriculum_item_id: hifzData.curriculumItemId || null,
            date: today,
            hifz_surah_id: hifzData.hifzSurahId || null,
            hifz_from_ayah: hifzData.hifzFromAyah || null,
            hifz_to_ayah: hifzData.hifzToAyah || null,
            review_surah_id: hifzData.reviewSurahId || null,
            review_from_ayah: hifzData.reviewFromAyah || null,
            review_to_ayah: hifzData.reviewToAyah || null,
            grade: hifzData.grade || null,
            mistakes_count: toSafeNumberOrNull(hifzData.mistakes),
            notes: hifzData.notes || null
          }
        ]);

      if (progressError) throw progressError;

      if (hifzData.hifzSurahId) {
        const { error: studentUpdateErr } = await supabase
          .from('students')
          .update({
            current_surah_id: hifzData.hifzSurahId,
            updated_at: new Date().toISOString()
          })
          .eq('id', studentId)
          .eq('academy_id', academyId);

        if (studentUpdateErr) {
          console.warn('⚠️ Failed to update student current_surah_id:', studentUpdateErr.message);
        }
      }

      try {
        await sendNotification({
          userId: studentId,
          academyId,
          notificationType: NOTIFICATION_TYPES.RECITATION,
          titleKey: 'notifications.recitation.title',
          messageKey: 'notifications.recitation.message',
          metadata: {
            grade: hifzData.grade || null
          },
          entityType: 'daily_progress',
          actionUrl: '/dashboard'
        });
      } catch (notifErr) {
        console.warn('⚠️ Recitation notification skipped:', notifErr?.message || notifErr);
      }
    } else if (attendanceStatus) {
      try {
        await sendNotification({
          userId: studentId,
          academyId,
          notificationType: NOTIFICATION_TYPES.ATTENDANCE,
          titleKey: 'notifications.attendance.title',
          messageKey: 'notifications.attendance.message',
          metadata: {
            status: attendanceStatus
          },
          entityType: 'attendance',
          actionUrl: '/dashboard'
        });
      } catch (notifErr) {
        console.warn('⚠️ Attendance notification skipped:', notifErr?.message || notifErr);
      }
    }

    return { success: true, error: null, sessionId };
  } catch (error) {
    console.error('🚨 Error saving daily session:', error.message);
    return { success: false, error: error.message };
  }
};

export const saveStudentExam = async ({
  studentId,
  academyId,
  teacherId,
  halaqaId,
  curriculumItemId,
  examType,
  examScope,
  fromSurahId,
  toSurahId,
  fromAyah,
  toAyah,
  mistakes,
  prompts,
  tajweedGrade,
  finalScore,
  maxScore = 100,
  notes
}) => {
  try {
    if (!studentId || !academyId) {
      throw new Error('studentId and academyId are required to save an exam.');
    }

    const today = getTodayDateString();
    const safeExamType = normalizeExamType(examType);
    const safeMaxScore = toSafeNumberOrNull(maxScore) ?? 100;
    const parsedScore = toSafeNumberOrNull(finalScore);
    const safeFinalScore =
      parsedScore === null
        ? null
        : Math.min(safeMaxScore, Math.max(0, parsedScore));

    const payload = {
      student_id: studentId,
      academy_id: academyId,
      teacher_id: teacherId || null,
      halaqa_id: halaqaId || null,
      curriculum_item_id: curriculumItemId || null,
      exam_type: safeExamType,
      exam_scope: examScope || null,
      from_surah_id: toSafeNumberOrNull(fromSurahId),
      to_surah_id: toSafeNumberOrNull(toSurahId),
      from_ayah: toSafeNumberOrNull(fromAyah),
      to_ayah: toSafeNumberOrNull(toAyah),
      mistakes: toSafeNumberOrNull(mistakes),
      prompts: toSafeNumberOrNull(prompts),
      tajweed_grade: tajweedGrade || null,
      final_score: safeFinalScore,
      max_score: safeMaxScore,
      notes: notes || null,
      date: today
    };

    const { data, error } = await supabase
      .from('exams')
      .insert([payload])
      .select()
      .single();

    if (error) throw error;

    const warnings = [];

    if (safeFinalScore !== null) {
      const { error: scoreUpdateErr } = await supabase
        .from('students')
        .update({
          last_test_score: safeFinalScore,
          updated_at: new Date().toISOString()
        })
        .eq('id', studentId)
        .eq('academy_id', academyId);

      if (scoreUpdateErr) {
        console.warn('⚠️ Failed to update student last_test_score:', scoreUpdateErr.message);
        warnings.push('student_score_update_failed');
      }
    }

    try {
      await sendNotification({
        userId: studentId,
        academyId,
        notificationType: NOTIFICATION_TYPES.EXAM,
        titleKey: 'notifications.exam.title',
        messageKey: 'notifications.exam.message',
        metadata: {
          score: safeFinalScore,
          maxScore: safeMaxScore,
          examType: safeExamType,
          examScope: examScope || null
        },
        entityType: 'exam',
        entityId: data?.id || null,
        actionUrl: '/dashboard'
      });
    } catch (notifErr) {
      console.warn('⚠️ Exam notification skipped:', notifErr?.message || notifErr);
      warnings.push('notification_failed');
    }

    return {
      success: true,
      data: data ? [data] : [],
      exam: data || null,
      warnings
    };
  } catch (error) {
    console.error('🚨 Error saving exam:', error.message);
    return { success: false, error: error.message };
  }
};

export const sessionService = {
  fetchAttendance,
  upsertAttendance,
  saveDailySession,
  saveStudentExam,
  getOrCreateSession
};
