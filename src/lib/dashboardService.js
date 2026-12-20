// src/lib/dashboardService.js

const CAIRO_TIME_ZONE = 'Africa/Cairo';

const getCairoDateKey = (date = new Date()) => {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: CAIRO_TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    numberingSystem: 'latn'
  });
  return formatter.format(date);
};

const getCairoTime24 = (date = new Date()) => {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: CAIRO_TIME_ZONE,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
    numberingSystem: 'latn'
  }).formatToParts(date);

  const map = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return `${map.hour || '00'}:${map.minute || '00'}:${map.second || '00'}`;
};

/**
 * جلب إحصائيات لوحة التحكم بناءً على صلاحيات المستخدم والأكاديمية
 * @param {Object} supabase - عميل Supabase
 * @param {Object} profile - ملف شخصي يحوي role و academy_id
 */
export async function getDashboardStats(supabase, profile) {
  try {
    const today = getCairoDateKey(new Date());

    // 🔴 صلاحية الأدمن العام 'super_admin'
    if (profile?.role === 'super_admin') {
      const [{ count: studentsCount }, { count: academiesCount }] = await Promise.all([
        supabase.from('students').select('*', { count: 'exact', head: true }),
        supabase.from('academies').select('*', { count: 'exact', head: true })
      ]);

      return {
        studentsCount: studentsCount || 0,
        academiesCount: academiesCount || 0,
        attendanceRate: null,
        totalSessions: 0,
        overdueCount: 0,
        activeHalaqasData: [],
        avgStreak: 0,
        atRiskStudents: [],
        lastSessionDate: null,
        topPerformers: []
      };
    }

    // 🟢 صلاحية مدير الأكاديمية أو المعلم
    else if (profile?.academy_id) {
      const academyId = profile.academy_id;

      // تنفيذ الاستعلامات المستقلة بالتوازي لتسريع الاستجابة
      const [
        { count: studentsCount },
        { data: streakData },
        { data: attendanceData, error: attError },
        { data: lastSessionRows, error: lastSessionError },
        { data: progressData, count: progressCount },
        { count: overdueCount },
        { data: halaqasData, error: halaqasError }
      ] = await Promise.all([
        // أ) إجمالي عدد طلاب الأكاديمية
        supabase.from('students').select('*', { count: 'exact', head: true }).eq('academy_id', academyId),

        // ب) متوسط سلاسل الحفظ الاستمرارية (Streaks)
        supabase.from('student_streaks').select('student_id, current_streak, last_activity_date, students(name)').eq('academy_id', academyId),

        // ج) حساب نسبة الحضور اليومي
        supabase.from('attendance').select('status, halaqa_id').eq('academy_id', academyId).eq('date', today),

        // د) آخر جلسة اتسجل فيها حضور للأكاديمية
        supabase.from('attendance').select('date').eq('academy_id', academyId).order('date', { ascending: false }).limit(1),

        // هـ) إجمالي ورد التسميع اليومي والمتصدرين
        supabase.from('daily_progress').select('student_id, grade, students(name)', { count: 'exact' }).eq('academy_id', academyId).eq('date', today),

        // و) الاشتراكات المتأخرة
        supabase.from('payments').select('*', { count: 'exact', head: true }).eq('academy_id', academyId).eq('status', 'overdue'),

        // ز) جلب حلقات اليوم النشطة
        supabase.from('halaqas').select(`
          id,
          name,
          start_time,
          end_time,
          teaching_type,
          educational_track,
          teachers (
            name
          )
        `).eq('academy_id', academyId).eq('is_archived', false)
      ]);

      // ب) معالجة متوسط سلاسل الحفظ الاستمرارية
      let avgStreak = 0;
      if (streakData && streakData.length > 0) {
        const totalStreak = streakData.reduce((acc, curr) => acc + (curr.current_streak || 0), 0);
        avgStreak = Math.round(totalStreak / streakData.length);
      }

      // د) آخر جلسة حضور والطلاب الغائبون فيها فقط
      let lastSessionDate = null;
      let atRiskStudents = [];

      if (!lastSessionError && Array.isArray(lastSessionRows) && lastSessionRows.length > 0) {
        lastSessionDate = lastSessionRows[0].date || null;
      }

      if (lastSessionDate) {
        const { data: absentRows, error: absentError } = await supabase
          .from('attendance')
          .select('student_id, status, students(name)')
          .eq('academy_id', academyId)
          .eq('date', lastSessionDate)
          .eq('status', 'absent');

        if (!absentError && Array.isArray(absentRows)) {
          atRiskStudents = absentRows.slice(0, 5).map(s => ({
            id: s.student_id,
            name: s.students?.name || null
          }));
        }
      }

      // ج) معالجة نسبة الحضور اليومي من إجمالي طلاب الأكاديمية
      const totalStudents = studentsCount || 0;
      let attendanceRate = null;
      if (!attError && attendanceData && attendanceData.length > 0 && totalStudents > 0) {
        const presentCount = attendanceData.filter(a => a.status === 'present' || a.status === 'late').length;
        attendanceRate = `${((presentCount / totalStudents) * 100).toFixed(1)}%`;
      }

      // هـ) معالجة أبطال التسميع اليومي
      let topPerformers = [];
      if (progressData && progressData.length > 0) {
        const studentMap = {};
        progressData.forEach(p => {
          if (!p.student_id) return;
          if (!studentMap[p.student_id]) {
            studentMap[p.student_id] = {
              id: p.student_id,
              name: p.students?.name || null,
              sessionsCount: 0
            };
          }
          studentMap[p.student_id].sessionsCount += 1;
        });

        topPerformers = Object.values(studentMap)
          .sort((a, b) => b.sessionsCount - a.sessionsCount)
          .slice(0, 5);
      }

      // ز) معالجة الحلقات النشطة
      let activeHalaqasData = [];

      if (!halaqasError && halaqasData) {
        const currentCairoTime = getCairoTime24(new Date());

        const formatTimeDisplay = (timeStr) => {
          if (!timeStr || typeof timeStr !== 'string' || !timeStr.includes(':')) {
            return { ar: '', en: '' };
          }
          const parts = timeStr.split(':');
          const hourStr = parts[0];
          const minuteStr = parts[1] || '00';
          let hour = parseInt(hourStr, 10);
          if (isNaN(hour)) return { ar: '', en: '' };

          const ampmAr = hour >= 12 ? 'م' : 'ص';
          const ampmEn = hour >= 12 ? 'PM' : 'AM';
          hour = hour % 12 || 12;
          const formattedHour = hour < 10 ? `0${hour}` : hour;
          return {
            ar: `${formattedHour}:${minuteStr} ${ampmAr}`,
            en: `${formattedHour}:${minuteStr} ${ampmEn}`
          };
        };

        activeHalaqasData = halaqasData.map(halaqa => {
          let status = 'upcoming';
          if (halaqa.start_time && halaqa.end_time) {
            if (currentCairoTime >= halaqa.start_time && currentCairoTime <= halaqa.end_time) {
              status = 'live';
            } else if (currentCairoTime > halaqa.end_time) {
              status = 'finished';
            }
          }

          const startFormatted = formatTimeDisplay(halaqa.start_time);
          const endFormatted = formatTimeDisplay(halaqa.end_time);

          const halaqaAttendance = attendanceData?.filter(a => a.halaqa_id === halaqa.id) || [];
          let attendance_rate = null;
          if (halaqaAttendance.length > 0) {
            const presentCount = halaqaAttendance.filter(a => a.status === 'present' || a.status === 'late').length;
            attendance_rate = Math.round((presentCount / halaqaAttendance.length) * 100);
          }

          return {
            id: halaqa.id,
            name: halaqa.name,
            teacher_name: halaqa.teachers?.name || null,
            time_display_ar: startFormatted.ar ? `${startFormatted.ar} - ${endFormatted.ar}` : '',
            time_display_en: startFormatted.en ? `${startFormatted.en} - ${endFormatted.en}` : '',
            teaching_type: halaqa.teaching_type || 'حضوري',
            status,
            attendance_rate
          };
        });
      }

      return {
        studentsCount: totalStudents,
        academiesCount: null,
        attendanceRate,
        totalSessions: progressCount || 0,
        overdueCount: overdueCount || 0,
        activeHalaqasData,
        avgStreak,
        atRiskStudents,
        lastSessionDate,
        topPerformers
      };
    }

    return {
      studentsCount: 0,
      academiesCount: 0,
      attendanceRate: null,
      totalSessions: 0,
      overdueCount: 0,
      activeHalaqasData: [],
      avgStreak: 0,
      atRiskStudents: [],
      lastSessionDate: null,
      topPerformers: []
    };
  } catch (error) {
    console.error('Error fetching dashboard stats:', error);
    return {
      studentsCount: 0,
      academiesCount: 0,
      attendanceRate: null,
      totalSessions: 0,
      overdueCount: 0,
      activeHalaqasData: [],
      avgStreak: 0,
      atRiskStudents: [],
      lastSessionDate: null,
      topPerformers: []
    };
  }
}
