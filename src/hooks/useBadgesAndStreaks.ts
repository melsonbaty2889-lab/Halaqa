import { useState, useCallback } from 'react';
import { supabase } from '@/lib/supabase';

// ── Types & Interfaces ──────────────────────────────────────────

export type SupportedLanguage = 'ar' | 'en' | 'fr' | 'tr' | 'ur' | 'id';

export interface MultiLangName {
  ar?: string;
  en?: string;
  fr?: string;
  tr?: string;
  ur?: string;
  id?: string;
  [key: string]: string | undefined;
}

export interface Badge {
  id: string;
  academy_id?: string | null;
  title?: string;
  description?: string;
  titles?: MultiLangName | string;
  descriptions?: MultiLangName | string;
  icon_url?: string | null;
  points_rewarded?: number;
  is_active: boolean;
}

export interface StudentBadge {
  id: string;
  student_id: string;
  badge_id: string;
  unlocked_at?: string;
  academy_id?: string | null;
  reason?: string | null;
  badge_titles?: MultiLangName | string;
  badge_descriptions?: MultiLangName | string;
  badge_icon_url?: string | null;
  badge_points_rewarded?: number;
  badge_is_active?: boolean;
  badge?: Badge;
}

export interface StudentStreak {
  id?: string;
  student_id: string;
  academy_id?: string;
  current_streak: number;
  longest_streak: number;
  last_activity_date?: string;
  total_active_days?: number;
  is_archived?: boolean;
}

export interface TopAchiever {
  id: string;
  academy_id: string;
  student_name: MultiLangName | string;
  points: number;
  level_score?: number;
  avatar_url?: string;
  halaqa_name?: MultiLangName | string;
}

const DEFAULT_FETCH_TIMEOUT_MS = 15000;
const SUPPORTED_LANGUAGES: SupportedLanguage[] = ['ar', 'en', 'fr', 'tr', 'ur', 'id'];

async function runWithTimeout<T>(
  operation: (signal: AbortSignal) => PromiseLike<T>,
  timeoutMs = DEFAULT_FETCH_TIMEOUT_MS
): Promise<T> {
  const controller = new AbortController();
  const safeTimeout = Math.max(Number(timeoutMs) || DEFAULT_FETCH_TIMEOUT_MS, 1000);

  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      controller.abort();
      reject(new Error('انتهت مهلة الاتصال بقاعدة البيانات.'));
    }, safeTimeout);

    Promise.resolve()
      .then(() => operation(controller.signal))
      .then(
        (result) => {
          clearTimeout(timer);
          resolve(result);
        },
        (err) => {
          clearTimeout(timer);
          reject(err);
        }
      );
  });
}

// ── Helper Function ─────────────────────────────────────────────

export function getLocalizedName(
  name: MultiLangName | string | null | undefined,
  currentLang: SupportedLanguage = 'ar'
): string {
  if (!name) return '';
  if (typeof name === 'string') return name;

  const order = [currentLang, ...SUPPORTED_LANGUAGES.filter((l) => l !== currentLang)];
  for (const key of order) {
    if (name[key]) return name[key]!;
  }
  return Object.values(name).find(Boolean) || '';
}

// ── Main Hook ───────────────────────────────────────────────────

export function useBadgesAndStreaks(academyId?: string | null) {
  const [academyBadges, setAcademyBadges] = useState<Badge[]>([]);
  const [topAchievers, setTopAchievers] = useState<TopAchiever[]>([]);
  const [studentStreak, setStudentStreak] = useState<StudentStreak | null>(null);
  const [studentBadges, setStudentBadges] = useState<StudentBadge[]>([]);
  const [loadingAcademyBadges, setLoadingAcademyBadges] = useState<boolean>(false);
  const [loadingAchievers, setLoadingAchievers] = useState<boolean>(false);
  const [loadingStreak, setLoadingStreak] = useState<boolean>(false);
  const [loadingBadges, setLoadingBadges] = useState<boolean>(false);
  const [errorAcademyBadges, setErrorAcademyBadges] = useState<string | null>(null);
  const [errorAchievers, setErrorAchievers] = useState<string | null>(null);
  const [errorStreak, setErrorStreak] = useState<string | null>(null);
  const [errorBadges, setErrorBadges] = useState<string | null>(null);

  const isValidAcademyId = Boolean(
    academyId &&
    academyId !== 'undefined' &&
    typeof academyId === 'string' &&
    academyId.trim() !== ''
  );

  // 0. جلب كتالوج أوسمة الأكاديمية النشطة حسب academy_id
  const fetchAcademyBadges = useCallback(
    async (timeoutMs = DEFAULT_FETCH_TIMEOUT_MS) => {
      if (!isValidAcademyId) {
        setAcademyBadges([]);
        return;
      }
      setLoadingAcademyBadges(true);
      setErrorAcademyBadges(null);

      try {
        const { data, error } = await runWithTimeout(
          (signal) =>
            supabase
              .from('badges')
              .select('*')
              .eq('academy_id', academyId!)
              .eq('is_active', true)
              .order('points_rewarded', { ascending: true })
              .abortSignal(signal),
          timeoutMs
        );

        if (error) throw error;
        setAcademyBadges((data as Badge[]) || []);
      } catch (err: any) {
        console.error('Error fetching academy badges:', err);
        setAcademyBadges([]);
        setErrorAcademyBadges(err?.message || 'تعذر جلب أوسمة الأكاديمية.');
      } finally {
        setLoadingAcademyBadges(false);
      }
    },
    [academyId, isValidAcademyId]
  );

  // 1. جلب قائمة الأوائل والمتصدرين من الـ View
  const fetchTopAchievers = useCallback(
    async (limit = 10, timeoutMs = DEFAULT_FETCH_TIMEOUT_MS) => {
      if (!isValidAcademyId) return;
      setLoadingAchievers(true);
      setErrorAchievers(null);

      try {
        const { data, error } = await runWithTimeout(
          (signal) =>
            supabase
              .from('vw_top_achievers')
              .select('*')
              .eq('academy_id', academyId!)
              .order('points', { ascending: false })
              .limit(limit)
              .abortSignal(signal),
          timeoutMs
        );

        if (error) throw error;
        setTopAchievers((data as TopAchiever[]) || []);
      } catch (err: any) {
        console.error('Error fetching top achievers:', err);
        setTopAchievers([]);
        setErrorAchievers(err?.message || 'تعذر تحديث نقاط لوحة المتصدرين.');
      } finally {
        setLoadingAchievers(false);
      }
    },
    [academyId, isValidAcademyId]
  );

  // 2. جلب سلسلة المواظبة (Streak) للطالب
  const fetchStudentStreak = useCallback(
    async (studentId: string, timeoutMs = DEFAULT_FETCH_TIMEOUT_MS) => {
      if (!studentId) {
        setStudentStreak(null);
        return;
      }
      setLoadingStreak(true);
      setErrorStreak(null);

      try {
        let query = supabase
          .from('student_streaks')
          .select('*')
          .eq('student_id', studentId)
          .eq('is_archived', false);

        if (isValidAcademyId) {
          query = query.eq('academy_id', academyId!);
        }

        const { data, error } = await runWithTimeout(
          (signal) => query.abortSignal(signal).maybeSingle(),
          timeoutMs
        );

        if (error) throw error;
        setStudentStreak((data as StudentStreak) || null);
      } catch (err: any) {
        console.error('Error fetching student streak:', err);
        setStudentStreak(null);
        setErrorStreak(err?.message || 'تعذر جلب سلسلة المواظبة.');
      } finally {
        setLoadingStreak(false);
      }
    },
    [academyId, isValidAcademyId]
  );

  // 3. جلب الأوسمة المكتسبة للطالب من v_student_badges_details
  const fetchStudentBadges = useCallback(
    async (studentId: string, timeoutMs = DEFAULT_FETCH_TIMEOUT_MS) => {
      if (!studentId) {
        setStudentBadges([]);
        return;
      }
      setLoadingBadges(true);
      setErrorBadges(null);

      try {
        let query = supabase
          .from('v_student_badges_details')
          .select('*')
          .eq('student_id', studentId);

        if (isValidAcademyId) {
          query = query.eq('academy_id', academyId!);
        }

        const { data, error } = await runWithTimeout(
          (signal) => query.order('unlocked_at', { ascending: false }).abortSignal(signal),
          timeoutMs
        );

        if (error) throw error;

        const normalized: StudentBadge[] = ((data as any[]) || []).map((row) => ({
          id: row.id,
          student_id: row.student_id,
          badge_id: row.badge_id,
          unlocked_at: row.unlocked_at,
          academy_id: row.academy_id,
          reason: row.reason,
          badge_titles: row.badge_titles,
          badge_descriptions: row.badge_descriptions,
          badge_icon_url: row.badge_icon_url,
          badge_points_rewarded: row.badge_points_rewarded,
          badge_is_active: row.badge_is_active,
          badge: {
            id: row.badge_id,
            academy_id: row.academy_id,
            titles: row.badge_titles,
            descriptions: row.badge_descriptions,
            icon_url: row.badge_icon_url,
            points_rewarded: row.badge_points_rewarded,
            is_active: row.badge_is_active ?? true,
          },
        }));

        setStudentBadges(normalized);
      } catch (err: any) {
        console.error('Error fetching student badges:', err);
        setStudentBadges([]);
        setErrorBadges(err?.message || 'تعذر جلب الأوسمة.');
      } finally {
        setLoadingBadges(false);
      }
    },
    [academyId, isValidAcademyId]
  );

  return {
    academyBadges,
    topAchievers,
    studentStreak,
    studentBadges,
    loadingAcademyBadges,
    loadingAchievers,
    loadingStreak,
    loadingBadges,
    loading: loadingAcademyBadges || loadingAchievers || loadingStreak || loadingBadges,
    errorAcademyBadges,
    errorAchievers,
    errorStreak,
    errorBadges,
    error: errorAcademyBadges || errorAchievers || errorStreak || errorBadges,
    fetchAcademyBadges,
    fetchTopAchievers,
    fetchStudentStreak,
    fetchStudentBadges,
    getLocalizedName,
  };
}

export default useBadgesAndStreaks;
