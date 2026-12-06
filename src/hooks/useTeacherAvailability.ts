/* src/hooks/useTeacherAvailability.ts */
import { useCallback } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { normalizeDayValue } from '@/constants/days';
import { DEFAULT_TIMEZONE, parseClockMinutes } from '@/utils/timeUtils';
import { normalizeDbEndTime } from '@/utils/scheduleTimeUtils';

export interface TeacherAvailabilitySlot {
  id: string;
  teacher_id: string;
  academy_id?: string | null;
  day_of_week: string;
  start_time: string;
  end_time: string;
  timezone?: string | null;
  notes?: string | null;
  is_active?: boolean;
  is_archived?: boolean;
  archived_at?: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface HalaqaScheduleItem {
  id: string;
  name?: Record<string, string> | string | null;
  teacher_id?: string | null;
  academy_id?: string | null;
  days_of_week?: string[] | null;
  start_time?: string | null;
  end_time?: string | null;
  is_archived?: boolean;
  status?: 'active' | 'paused' | string | null;
}

export interface UseTeacherAvailabilityOptions {
  academyId?: string | null;
  teacherId?: string | null;
  enabled?: boolean;
}

export interface AvailabilityOperationResult<T = any> {
  success: boolean;
  data?: T;
  error?: string;
}

const isValidId = (id?: string | null): id is string =>
  Boolean(
    id &&
      id !== 'undefined' &&
      id !== 'null' &&
      id !== 'temp_no_academy' &&
      typeof id === 'string' &&
      id.trim() !== ''
  );

const resolveAcademyId = (propAcademyId?: string | null): string | null => {
  if (isValidId(propAcademyId)) return propAcademyId;
  if (typeof window !== 'undefined') {
    const stored =
      localStorage.getItem('active_academy_id') || localStorage.getItem('academy_id');
    if (isValidId(stored)) return stored;
  }
  return null;
};

export const useTeacherAvailability = ({
  academyId: propAcademyId,
  teacherId,
  enabled = true,
}: UseTeacherAvailabilityOptions = {}) => {
  const queryClient = useQueryClient();
  const academyId = resolveAcademyId(propAcademyId);
  const hasAcademy = isValidId(academyId);
  const hasTeacher = isValidId(teacherId);

  const queryKey = [
    'teacher-availability',
    hasAcademy ? academyId : 'all',
    hasTeacher ? teacherId : 'none',
  ];

  const {
    data: queryData,
    isLoading: loading,
    error: queryError,
    refetch,
  } = useQuery({
    queryKey,
    queryFn: async () => {
      if (!hasTeacher) {
        return {
          slots: [] as TeacherAvailabilitySlot[],
          archivedSlots: [] as TeacherAvailabilitySlot[],
          teacherHalaqas: [] as HalaqaScheduleItem[],
        };
      }

      const availQuery = supabase
        .from('teacher_availability')
        .select('*')
        .eq('teacher_id', teacherId!)
        .order('day_of_week', { ascending: true })
        .order('start_time', { ascending: true });

      const halaqasQuery = supabase
        .from('halaqas')
        .select(
          'id, name, teacher_id, academy_id, days_of_week, start_time, end_time, is_archived, status'
        )
        .eq('teacher_id', teacherId!)
        .eq('is_archived', false);

      const [availRes, halaqasRes] = await Promise.all([availQuery, halaqasQuery]);

      if (availRes.error) throw availRes.error;
      if (halaqasRes.error) throw halaqasRes.error;

      const rawSlots = (availRes.data || []) as TeacherAvailabilitySlot[];
      const matchingAcademySlots = hasAcademy
        ? rawSlots.filter((s) => !s.academy_id || s.academy_id === academyId)
        : rawSlots;

      const effectiveSlots =
        matchingAcademySlots.length > 0 ? matchingAcademySlots : rawSlots;

      const slots = effectiveSlots.filter((s) => !s.is_archived);
      const archivedSlots = effectiveSlots
        .filter((s) => Boolean(s.is_archived))
        .sort((a, b) => {
          const tA = a.archived_at ? new Date(a.archived_at).getTime() : 0;
          const tB = b.archived_at ? new Date(b.archived_at).getTime() : 0;
          return tB - tA;
        });

      const rawHalaqas = (halaqasRes.data || []) as HalaqaScheduleItem[];
      const matchingAcademyHalaqas = hasAcademy
        ? rawHalaqas.filter((h) => !h.academy_id || h.academy_id === academyId)
        : rawHalaqas;

      return {
        slots,
        archivedSlots,
        teacherHalaqas:
          matchingAcademyHalaqas.length > 0 ? matchingAcademyHalaqas : rawHalaqas,
      };
    },
    enabled: hasTeacher && enabled,
    retry: 1,
  });

  const invalidateScheduleQueries = useCallback(async () => {
    await queryClient.invalidateQueries({ queryKey: ['teacher-availability'] });
    await queryClient.invalidateQueries({ queryKey: ['halaqas'] });
  }, [queryClient]);

  const addSlotsMutation = useMutation({
    mutationFn: async (
      slots: Array<{
        day_of_week: string;
        start_time: string;
        end_time: string;
        timezone?: string;
        notes?: string | null;
        is_active?: boolean;
      }>
    ) => {
      if (!hasTeacher) throw new Error('يرجى اختيار المعلم أولاً.');
      if (!hasAcademy) throw new Error('تعذر تحديد الأكاديمية الحالية للحفظ.');

      const rowsToInsert = slots.map((slot) => ({
        academy_id: academyId!,
        teacher_id: teacherId!,
        day_of_week: normalizeDayValue(slot.day_of_week) || slot.day_of_week,
        start_time: slot.start_time,
        end_time: normalizeDbEndTime(slot.start_time, slot.end_time),
        timezone: slot.timezone || DEFAULT_TIMEZONE,
        notes: slot.notes ?? null,
        is_active: slot.is_active !== false,
        is_archived: false,
      }));

      const { data, error } = await supabase
        .from('teacher_availability')
        .insert(rowsToInsert)
        .select();

      if (error) throw error;
      return (data || []) as TeacherAvailabilitySlot[];
    },
    onSuccess: async (insertedRows) => {
      queryClient.setQueryData(
        queryKey,
        (
          prev:
            | {
                slots: TeacherAvailabilitySlot[];
                archivedSlots: TeacherAvailabilitySlot[];
                teacherHalaqas: HalaqaScheduleItem[];
              }
            | undefined
        ) => {
          const currentSlots = prev?.slots || [];
          const newActiveSlots = (insertedRows || []).filter((s) => !s.is_archived);
          return {
            slots: [...currentSlots, ...newActiveSlots],
            archivedSlots: prev?.archivedSlots || [],
            teacherHalaqas: prev?.teacherHalaqas || [],
          };
        }
      );
      await invalidateScheduleQueries();
    },
  });

  const updateSlotMutation = useMutation({
    mutationFn: async ({
      slotId,
      updates,
    }: {
      slotId: string;
      updates: Partial<TeacherAvailabilitySlot>;
    }) => {
      const cleanUpdates: Record<string, any> = {
        ...updates,
        updated_at: new Date().toISOString(),
      };
      if (cleanUpdates.day_of_week) {
        cleanUpdates.day_of_week =
          normalizeDayValue(cleanUpdates.day_of_week) || cleanUpdates.day_of_week;
      }
      if (cleanUpdates.start_time && cleanUpdates.end_time) {
        cleanUpdates.end_time = normalizeDbEndTime(
          cleanUpdates.start_time,
          cleanUpdates.end_time
        );
      }

      const { data, error } = await supabase
        .from('teacher_availability')
        .update(cleanUpdates)
        .eq('id', slotId)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: invalidateScheduleQueries,
  });

  const addAvailabilitySlots = useCallback(
    async (
      slots: Array<{
        day_of_week: string;
        start_time: string;
        end_time: string;
        timezone?: string;
        notes?: string | null;
        is_active?: boolean;
      }>
    ): Promise<AvailabilityOperationResult> => {
      try {
        const data = await addSlotsMutation.mutateAsync(slots);
        return { success: true, data };
      } catch (err: any) {
        return { success: false, error: err?.message || 'حدث خطأ أثناء الحفظ' };
      }
    },
    [addSlotsMutation]
  );

  const updateAvailabilitySlot = useCallback(
    async (
      slotId: string,
      updates: Partial<TeacherAvailabilitySlot>
    ): Promise<AvailabilityOperationResult> => {
      try {
        const data = await updateSlotMutation.mutateAsync({ slotId, updates });
        return { success: true, data };
      } catch (err: any) {
        return { success: false, error: err?.message || 'حدث خطأ أثناء التحديث' };
      }
    },
    [updateSlotMutation]
  );

  const archiveAvailabilitySlot = useCallback(
    (slotId: string) =>
      updateAvailabilitySlot(slotId, {
        is_archived: true,
        is_active: false,
        archived_at: new Date().toISOString(),
      }),
    [updateAvailabilitySlot]
  );

  const restoreAvailabilitySlot = useCallback(
    (slotId: string) =>
      updateAvailabilitySlot(slotId, {
        is_archived: false,
        is_active: false,
        archived_at: null,
      }),
    [updateAvailabilitySlot]
  );

  const handleRefetch = useCallback(async () => {
    await refetch();
  }, [refetch]);

  return {
    slots: queryData?.slots || [],
    archivedSlots: queryData?.archivedSlots || [],
    teacherHalaqas: queryData?.teacherHalaqas || [],
    loading,
    isMutating: addSlotsMutation.isPending || updateSlotMutation.isPending,
    error: queryError ? (queryError as Error).message : null,
    refetch: handleRefetch,
    addAvailabilitySlots,
    updateAvailabilitySlot,
    archiveAvailabilitySlot,
    restoreAvailabilitySlot,
    academyId: hasAcademy ? academyId : null,
  };
};

export const checkHalaqaAgainstTeacherSchedule = ({
  startTime,
  endTime,
  daysOfWeek = [],
  availabilitySlots = [],
  existingHalaqas = [],
  excludeHalaqaId = null,
}: {
  startTime?: string | null;
  endTime?: string | null;
  daysOfWeek?: string[];
  availabilitySlots?: TeacherAvailabilitySlot[];
  existingHalaqas?: HalaqaScheduleItem[];
  excludeHalaqaId?: string | null;
}) => {
  const startMins = parseClockMinutes(startTime || '');
  const endMins = parseClockMinutes(endTime || '');
  const normalizedDays = Array.from(
    new Set((daysOfWeek || []).map((d) => normalizeDayValue(d)).filter(Boolean))
  );

  if (startMins === null || endMins === null || endMins <= startMins) {
    return { outsideAvailability: false, hasConflict: false, conflictingHalaqas: [] };
  }

  const activeSlots = (availabilitySlots || []).filter(
    (s) => !s.is_archived && s.is_active !== false
  );

  let outsideAvailability = false;
  if (activeSlots.length > 0) {
    const dayFilteredSlots =
      normalizedDays.length > 0
        ? activeSlots.filter((s) => normalizedDays.includes(normalizeDayValue(s.day_of_week)))
        : activeSlots;

    if (dayFilteredSlots.length === 0) {
      outsideAvailability = true;
    } else {
      const fitsSlot = dayFilteredSlots.some((slot) => {
        const sStart = parseClockMinutes(slot.start_time || '');
        const sEnd = parseClockMinutes(slot.end_time || '');
        if (sStart === null || sEnd === null) return false;
        return startMins >= sStart && endMins <= sEnd;
      });
      outsideAvailability = !fitsSlot;
    }
  }

  const conflictingHalaqas = (existingHalaqas || []).filter((h) => {
    if (!h || h.is_archived) return false;
    if (excludeHalaqaId && String(h.id) === String(excludeHalaqaId)) return false;

    const hDays = (Array.isArray(h.days_of_week) ? h.days_of_week : [])
      .map((d) => normalizeDayValue(d))
      .filter(Boolean);
    const sharesDay =
      normalizedDays.length === 0 ||
      hDays.length === 0 ||
      normalizedDays.some((d) => hDays.includes(d));

    if (!sharesDay) return false;

    const hStart = parseClockMinutes(h.start_time || '');
    const hEnd = parseClockMinutes(h.end_time || '');
    if (hStart === null || hEnd === null) return false;

    return startMins < hEnd && endMins > hStart;
  });

  return {
    outsideAvailability,
    hasConflict: conflictingHalaqas.length > 0,
    conflictingHalaqas,
  };
};

export default useTeacherAvailability;
