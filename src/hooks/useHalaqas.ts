/* src/hooks/useHalaqas.ts */
import { useState, useCallback } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { Halaqa, HalaqaFilters } from '@/types/halaqa';
import { formatTimeForDb } from '@/utils/dateUtils';

export interface UseHalaqasOptions {
  academyId?: string | null;
  initialFilters?: Partial<HalaqaFilters>;
  enabled?: boolean;
}

export interface HalaqaOperationResult<T = any> {
  success: boolean;
  data?: T;
  error?: string;
}

const isValidAcademyId = (id?: string | null): id is string =>
  Boolean(
    id &&
      id !== 'undefined' &&
      id !== 'null' &&
      id !== 'temp_no_academy' &&
      typeof id === 'string' &&
      id.trim() !== ''
  );

const resolveAcademyId = (propAcademyId?: string | null): string | null => {
  if (isValidAcademyId(propAcademyId)) return propAcademyId;
  if (typeof window !== 'undefined') {
    const stored =
      localStorage.getItem('active_academy_id') || localStorage.getItem('academy_id');
    if (isValidAcademyId(stored)) return stored;
  }
  return null;
};

const sanitizeHalaqaPayload = (data: Partial<Halaqa>) => {
  const cleaned = { ...data };
  delete cleaned.id;
  delete cleaned.academyId;
  delete cleaned.track;
  delete cleaned.type;
  delete cleaned.timezone;
  delete cleaned.selectedDays;
  delete cleaned.name_text;
  delete cleaned.teachers;
  delete cleaned.curricula;
  delete cleaned.student_halaqas;
  delete cleaned.students;
  delete cleaned.students_count;
  delete cleaned.student_count;
  delete cleaned.created_at;
  return cleaned;
};

export const useHalaqas = (optionsOrAcademyId?: UseHalaqasOptions | string | null) => {
  const queryClient = useQueryClient();

  const propAcademyId =
    typeof optionsOrAcademyId === 'string' || optionsOrAcademyId === null
      ? optionsOrAcademyId
      : (optionsOrAcademyId as UseHalaqasOptions)?.academyId;

  const initialFilters =
    typeof optionsOrAcademyId === 'object' && optionsOrAcademyId !== null
      ? (optionsOrAcademyId as UseHalaqasOptions)?.initialFilters
      : undefined;

  const enabled =
    typeof optionsOrAcademyId === 'object' && optionsOrAcademyId !== null
      ? (optionsOrAcademyId as UseHalaqasOptions)?.enabled ?? true
      : true;

  const academyId = resolveAcademyId(propAcademyId);
  const hasAcademy = isValidAcademyId(academyId);

  const [filters, setFilters] = useState<HalaqaFilters>({
    searchTerm: '',
    status: 'all',
    target_audience: 'all',
    teaching_type: 'all',
    is_archived: false,
    ...initialFilters,
  });

  const queryKey = ['halaqas', hasAcademy ? academyId : 'no-academy', filters];

  const {
    data: halaqas = [],
    isLoading: loading,
    error: queryError,
    refetch,
  } = useQuery({
    queryKey,
    queryFn: async (): Promise<Halaqa[]> => {
      if (!hasAcademy) return [];

      try {
        const {
          data: { user },
        } = await supabase.auth.getUser();
        let userRole = 'admin';
        let currentTeacherRecordId: string | null = null;

        if (user) {
          const { data: profile } = await supabase
            .from('profiles')
            .select('role')
            .eq('id', user.id)
            .maybeSingle();

          if (profile?.role) {
            userRole = profile.role.toLowerCase().trim();
          }

          if (userRole === 'teacher') {
            const { data: teacherRec } = await supabase
              .from('teachers')
              .select('id')
              .or(`user_id.eq.${user.id},email.eq.${user.email}`)
              .maybeSingle();

            if (teacherRec?.id) {
              currentTeacherRecordId = teacherRec.id;
            }
          }
        }

        let query = supabase
          .from('halaqas')
          .select(`
            *,
            teachers (
              id,
              name,
              email,
              phone
            ),
            curricula (
              id,
              title
            )
          `)
          .eq('academy_id', academyId!);

        if (typeof filters.is_archived === 'boolean') {
          query = query.eq('is_archived', filters.is_archived);
        }

        if (userRole === 'teacher' && currentTeacherRecordId) {
          query = query.eq('teacher_id', currentTeacherRecordId);
        }

        if (filters.status && filters.status !== 'all') {
          query = query.eq('status', filters.status);
        }

        if (filters.target_audience && filters.target_audience !== 'all') {
          query = query.eq('target_audience', filters.target_audience);
        }

        if (filters.teaching_type && filters.teaching_type !== 'all') {
          query = query.eq('teaching_type', filters.teaching_type);
        }

        if (filters.searchTerm && filters.searchTerm.trim() !== '') {
          const term = `%${filters.searchTerm.trim()}%`;
          query = query.or(
            `name->>ar.ilike.${term},name->>en.ilike.${term},name->>tr.ilike.${term},name->>fr.ilike.${term},name->>ur.ilike.${term},name->>id.ilike.${term},code.ilike.${term}`
          );
        }

        const { data: halaqasData, error: halaqasError } = await query.order('created_at', {
          ascending: false,
        });
        if (halaqasError) throw halaqasError;

        if (!halaqasData || halaqasData.length === 0) return [];

        const halaqaIds = halaqasData.map((h: any) => h.id);

        const { data: studentsData, error: studentsError } = await supabase
          .from('students')
          .select('id, status, halaqa_id')
          .in('halaqa_id', halaqaIds);

        if (studentsError) {
          console.warn('Error fetching students count:', studentsError.message);
        }

        const halaqasWithStudents = halaqasData.map((halaqa: any) => {
          const halaqaStudents = (studentsData || []).filter(
            (s: any) => s.halaqa_id === halaqa.id && (!s.status || s.status === 'active')
          );

          return {
            ...halaqa,
            students: halaqaStudents,
            students_count: halaqaStudents.length,
          };
        });

        return halaqasWithStudents as Halaqa[];
      } catch (err: any) {
        console.warn('Halaqas Query Error:', err?.message || err);
        return [];
      }
    },
    enabled: hasAcademy && enabled,
    retry: 1,
  });

  const createHalaqaMutation = useMutation({
    mutationFn: async (halaqaData: Partial<Halaqa>) => {
      const targetAcademyId = resolveAcademyId(academyId);
      if (!isValidAcademyId(targetAcademyId)) {
        throw new Error('معرف الأكاديمية غير صالح أو غير موجود في الجلسة');
      }

      const cleanedData = sanitizeHalaqaPayload(halaqaData);
      const payload = {
        ...cleanedData,
        academy_id: targetAcademyId,
        start_time: formatTimeForDb(halaqaData.start_time),
        end_time: formatTimeForDb(halaqaData.end_time),
      };

      const { data, error } = await supabase
        .from('halaqas')
        .insert([payload])
        .select()
        .single();

      if (error) throw new Error(error.message);
      return data;
    },
    onSuccess: () => {
      if (hasAcademy) {
        queryClient.invalidateQueries({ queryKey: ['halaqas', academyId] });
        queryClient.invalidateQueries({ queryKey: ['teacher-availability'] });
      }
    },
  });

  const updateHalaqaMutation = useMutation({
    mutationFn: async ({ id, ...halaqaData }: Partial<Halaqa> & { id: string }) => {
      const cleanedData = sanitizeHalaqaPayload(halaqaData);
      const payload: any = {
        ...cleanedData,
        updated_at: new Date().toISOString(),
      };

      if (halaqaData.start_time) payload.start_time = formatTimeForDb(halaqaData.start_time);
      if (halaqaData.end_time) payload.end_time = formatTimeForDb(halaqaData.end_time);

      const { data, error } = await supabase
        .from('halaqas')
        .update(payload)
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      if (hasAcademy) {
        queryClient.invalidateQueries({ queryKey: ['halaqas', academyId] });
        queryClient.invalidateQueries({ queryKey: ['teacher-availability'] });
      }
    },
  });

  const archiveMutation = useMutation({
    mutationFn: async ({
      halaqaId,
      currentArchived,
    }: {
      halaqaId: string;
      currentArchived: boolean;
    }) => {
      const { error } = await supabase
        .from('halaqas')
        .update({
          is_archived: !currentArchived,
          updated_at: new Date().toISOString(),
        })
        .eq('id', halaqaId);

      if (error) throw error;
    },
    onMutate: async ({ halaqaId, currentArchived }) => {
      await queryClient.cancelQueries({ queryKey });
      const previousHalaqas = queryClient.getQueryData<Halaqa[]>(queryKey);

      if (previousHalaqas) {
        queryClient.setQueryData<Halaqa[]>(queryKey, (old = []) =>
          old.map((item) =>
            item.id === halaqaId ? { ...item, is_archived: !currentArchived } : item
          )
        );
      }

      return { previousHalaqas };
    },
    onError: (_err, _variables, context) => {
      if (context?.previousHalaqas) {
        queryClient.setQueryData(queryKey, context.previousHalaqas);
      }
    },
    onSettled: () => {
      if (hasAcademy) {
        queryClient.invalidateQueries({ queryKey: ['halaqas', academyId] });
        queryClient.invalidateQueries({ queryKey: ['teacher-availability'] });
      }
    },
  });

  const createHalaqa = useCallback(
    async (data: Partial<Halaqa>): Promise<HalaqaOperationResult<Halaqa>> => {
      try {
        const result = await createHalaqaMutation.mutateAsync(data);
        return { success: true, data: result };
      } catch (err: any) {
        return { success: false, error: err?.message || 'فشلت عملية إنشاء الحلقة' };
      }
    },
    [createHalaqaMutation]
  );

  const updateHalaqa = useCallback(
    async (
      data: Partial<Halaqa> & { id: string }
    ): Promise<HalaqaOperationResult<Halaqa>> => {
      try {
        const result = await updateHalaqaMutation.mutateAsync(data);
        return { success: true, data: result };
      } catch (err: any) {
        return { success: false, error: err?.message || 'فشلت عملية تعديل الحلقة' };
      }
    },
    [updateHalaqaMutation]
  );

  const toggleArchiveHalaqa = useCallback(
    async (halaqaId: string, currentArchived: boolean): Promise<HalaqaOperationResult> => {
      try {
        await archiveMutation.mutateAsync({ halaqaId, currentArchived });
        return { success: true };
      } catch (err: any) {
        return { success: false, error: err?.message || 'فشلت عملية الأرشفة' };
      }
    },
    [archiveMutation]
  );

  const handleRefetch = useCallback(async () => {
    await refetch();
  }, [refetch]);

  return {
    halaqas,
    loading,
    error: queryError ? (queryError as Error).message : null,
    filters,
    setFilters,
    refetch: handleRefetch,
    createHalaqa,
    updateHalaqa,
    toggleArchiveHalaqa,
    isCreating: createHalaqaMutation.isPending,
    isUpdating: updateHalaqaMutation.isPending,
    isTogglingArchive: archiveMutation.isPending,
    academyId: hasAcademy ? academyId : null,
  };
};

export default useHalaqas;
