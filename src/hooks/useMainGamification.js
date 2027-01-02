/* src/hooks/useMainGamification.js */
import { useState, useEffect, useMemo, useCallback } from 'react';
import { supabase } from '@/lib/supabase';
import useBadgesAndStreaks, { getLocalizedName } from '@/hooks/useBadgesAndStreaks';
import { ROLES, isSuperAdmin, isAdmin as checkIsAdmin } from '@/constants/roles';

export default function useMainGamification({
  academyId,
  session,
  normalizedRole,
  students,
  currentLang,
  resolveLocale,
  t,
}) {
  const [parentRecordId, setParentRecordId] = useState(null);
  const [selectedGamificationStudentId, setSelectedGamificationStudentId] = useState(null);

  const isStudentRole = normalizedRole === ROLES.STUDENT;

  const currentStudentId = useMemo(() => {
    if (!isStudentRole || !session?.user?.id || !Array.isArray(students)) return null;
    const matched = students.find((s) => s?.user_id === session.user.id);
    return matched?.id || null;
  }, [isStudentRole, session?.user?.id, students]);

  useEffect(() => {
    if (normalizedRole !== ROLES.PARENT || !academyId || !session?.user?.id) {
      setParentRecordId(null);
      return;
    }

    let cancelled = false;

    (async () => {
      try {
        const { data, error } = await supabase
          .from('parents')
          .select('id')
          .eq('profile_id', session.user.id)
          .eq('academy_id', academyId)
          .maybeSingle();

        if (cancelled) return;
        if (error) {
          console.error('Error fetching parent record:', error);
        }

        if (data?.id) {
          setParentRecordId(data.id);
          return;
        }

        const { data: linkedId, error: rpcError } = await supabase.rpc('claim_parent_record');

        if (cancelled) return;
        if (rpcError) {
          console.error('Error claiming parent record:', rpcError);
          setParentRecordId(null);
          return;
        }

        setParentRecordId(linkedId || null);
      } catch (err) {
        if (!cancelled) {
          console.error('Unexpected error resolving parent record:', err);
          setParentRecordId(null);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [normalizedRole, academyId, session?.user?.id]);

  const {
    academyBadges,
    topAchievers,
    studentStreak,
    studentBadges,
    loading: loadingGamification,
    error: gamificationError,
    fetchAcademyBadges,
    fetchTopAchievers,
    fetchStudentStreak,
    fetchStudentBadges,
  } = useBadgesAndStreaks(academyId);

  const isStaffGamificationViewer =
    checkIsAdmin(normalizedRole) ||
    isSuperAdmin(normalizedRole) ||
    normalizedRole === ROLES.MANAGER ||
    normalizedRole === ROLES.TEACHER;

  const gamificationStudentId = useMemo(() => {
    if (isStudentRole) return currentStudentId;
    if (normalizedRole === ROLES.PARENT && Array.isArray(students)) {
      const child = students.find((s) => s?.parent_id === parentRecordId);
      return child?.id || null;
    }
    if (isStaffGamificationViewer && Array.isArray(students) && students.length > 0) {
      if (selectedGamificationStudentId) {
        const exists = students.some((s) => s?.id === selectedGamificationStudentId);
        if (exists) return selectedGamificationStudentId;
      }
      return students[0]?.id || null;
    }
    return null;
  }, [
    isStudentRole,
    currentStudentId,
    normalizedRole,
    students,
    parentRecordId,
    isStaffGamificationViewer,
    selectedGamificationStudentId,
  ]);

  const refreshGamification = useCallback(() => {
    if (academyId) {
      fetchAcademyBadges();
      fetchTopAchievers(10);
    }
    if (gamificationStudentId) {
      fetchStudentStreak(gamificationStudentId);
      fetchStudentBadges(gamificationStudentId);
    }
  }, [
    academyId,
    gamificationStudentId,
    fetchAcademyBadges,
    fetchTopAchievers,
    fetchStudentStreak,
    fetchStudentBadges,
  ]);

  useEffect(() => {
    refreshGamification();
  }, [refreshGamification]);

  const formattedLeaderboard = useMemo(
    () =>
      (topAchievers || []).map((row) => ({
        ...row,
        full_name:
          row.full_name ||
          getLocalizedName(row.student_name, resolveLocale(currentLang)) ||
          t('gamification.student', 'طالب'),
      })),
    [topAchievers, currentLang, resolveLocale, t]
  );

  const gamificationQuest = useMemo(
    () => ({
      description: t('gamification.defaultQuest', 'الالتزام بالتحفيظ طوال الأسبوع'),
      current: studentStreak?.current_streak || 0,
      target: 7,
      rewardPoints: 50,
    }),
    [studentStreak?.current_streak, t]
  );

  const resetGamificationSelection = useCallback(() => {
    setSelectedGamificationStudentId(null);
  }, []);

  return {
    parentRecordId,
    currentStudentId,
    academyBadges,
    studentStreak,
    studentBadges,
    loadingGamification,
    gamificationError,
    formattedLeaderboard,
    gamificationQuest,
    refreshGamification,
    setSelectedGamificationStudentId,
    resetGamificationSelection,
  };
}
