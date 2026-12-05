/* src/hooks/useTeachers.ts */
import { useCallback } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { normalizePhone } from '@/utils/formatters';

export interface Teacher {
  id: string;
  user_id?: string | null;
  academy_id?: string | null;
  name: string;
  phone?: string | null;
  email?: string | null;
  specialization?: string | null;
  bio?: Record<string, any> | null;
  ijazas?: string[];
  languages?: string[];
  teaching_mode?: string;
  employment_type?: string;
  monthly_salary?: number;
  hourly_rate?: number;
  mobile_wallet?: string | null;
  instapay_id?: string | null;
  international_payout?: Record<string, any> | null;
  max_halaqas?: number;
  max_students?: number;
  experience_years?: number;
  rating?: number;
  is_active?: boolean;
  is_teaching?: boolean;
  is_archived?: boolean;
  country?: string | null;
  timezone?: string | null;
  metadata?: Record<string, any> | null;
  created_at?: string;
  updated_at?: string;
  country_code?: string;
  [key: string]: any;
}

export interface UseTeachersProps {
  academyId?: string | null;
  enabled?: boolean;
}

export interface TeacherOperationResult<T = any> {
  success: boolean;
  data?: T;
  error?: string;
}

const isValidAcademyIdValue = (id?: string | null): id is string =>
  Boolean(
    id &&
      id !== 'undefined' &&
      id !== 'null' &&
      id !== 'temp_no_academy' &&
      typeof id === 'string' &&
      id.trim() !== ''
  );

const resolveAcademyId = (propAcademyId?: string | null): string | null => {
  if (isValidAcademyIdValue(propAcademyId)) return propAcademyId;
  if (typeof window !== 'undefined') {
    const stored =
      localStorage.getItem('active_academy_id') || localStorage.getItem('academy_id');
    if (isValidAcademyIdValue(stored)) return stored;
  }
  return null;
};

const sanitizePayload = (data: Partial<Teacher>) => {
  const payload = { ...data };
  delete payload.country_code;
  delete payload.academy_teachers;
  delete payload.id;
  delete payload.created_at;
  delete payload.updated_at;
  return payload;
};

export const useTeachers = ({
  academyId: propAcademyId,
  enabled = true,
}: UseTeachersProps = {}) => {
  const queryClient = useQueryClient();
  const academyId = resolveAcademyId(propAcademyId);
  const hasAcademy = isValidAcademyIdValue(academyId);
  const queryKey = ['teachers', hasAcademy ? academyId : 'all'];

  const {
    data: teachers = [],
    isLoading: loading,
    error: queryError,
    refetch,
  } = useQuery({
    queryKey,
    queryFn: async (): Promise<Teacher[]> => {
      if (hasAcademy) {
        const { data: relations, error: relError } = await supabase
          .from('academy_teachers')
          .select('teacher_id, is_active')
          .eq('academy_id', academyId!);

        if (relError) throw relError;

        const teacherIds = (relations || []).map((r: any) => r.teacher_id);
        if (teacherIds.length === 0) return [];

        const { data: teachersData, error: teachersError } = await supabase
          .from('teachers')
          .select('*')
          .in('id', teacherIds)
          .eq('is_archived', false)
          .order('created_at', { ascending: false });

        if (teachersError) throw teachersError;
        return (teachersData || []) as Teacher[];
      }

      const { data, error: supabaseError } = await supabase
        .from('teachers')
        .select('*')
        .eq('is_archived', false)
        .order('created_at', { ascending: false });

      if (supabaseError) throw supabaseError;
      return (data || []) as Teacher[];
    },
    enabled,
    retry: 1,
  });

  const addTeacherMutation = useMutation({
    mutationFn: async (teacherData: Partial<Teacher>): Promise<Teacher> => {
      const targetAcademyId = resolveAcademyId(academyId);
      const validTargetAcademy = isValidAcademyIdValue(targetAcademyId);

      const countryCode = teacherData.country_code || teacherData.country || undefined;
      const normalizedPhone = teacherData.phone
        ? countryCode
          ? normalizePhone(teacherData.phone, countryCode)
          : normalizePhone(teacherData.phone)
        : null;

      const payload = sanitizePayload({
        ...teacherData,
        ...(validTargetAcademy && !teacherData.academy_id
          ? { academy_id: targetAcademyId }
          : {}),
        phone: normalizedPhone,
      });

      const { data: newTeacher, error: insertError } = await supabase
        .from('teachers')
        .insert([payload])
        .select()
        .single();

      if (insertError) throw insertError;

      if (validTargetAcademy && newTeacher) {
        const { error: relError } = await supabase
          .from('academy_teachers')
          .insert([
            {
              academy_id: targetAcademyId,
              teacher_id: newTeacher.id,
              is_active: true,
            },
          ]);

        if (relError) throw relError;
      }

      return newTeacher as Teacher;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['teachers'] });
    },
  });

  const updateTeacherMutation = useMutation({
    mutationFn: async ({
      id,
      teacherData,
    }: {
      id: string;
      teacherData: Partial<Teacher>;
    }): Promise<Teacher> => {
      const countryCode = teacherData.country_code || teacherData.country || undefined;
      const normalizedPhone = teacherData.phone
        ? countryCode
          ? normalizePhone(teacherData.phone, countryCode)
          : normalizePhone(teacherData.phone)
        : teacherData.phone;

      const payload = sanitizePayload({
        ...teacherData,
        ...(teacherData.phone !== undefined && { phone: normalizedPhone }),
      });

      const { data, error: updateError } = await supabase
        .from('teachers')
        .update(payload)
        .eq('id', id)
        .select()
        .single();

      if (updateError) throw updateError;
      return data as Teacher;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['teachers'] });
    },
  });

  const addTeacher = useCallback(
    async (teacherData: Partial<Teacher>): Promise<TeacherOperationResult<Teacher>> => {
      try {
        const created = await addTeacherMutation.mutateAsync(teacherData);
        return { success: true, data: created };
      } catch (err: any) {
        console.error('🚨 Error adding teacher:', err);
        return { success: false, error: err?.message || 'حدث خطأ أثناء إضافة المعلم' };
      }
    },
    [addTeacherMutation]
  );

  const updateTeacher = useCallback(
    async (
      id: string,
      teacherData: Partial<Teacher>
    ): Promise<TeacherOperationResult<Teacher>> => {
      try {
        const updated = await updateTeacherMutation.mutateAsync({ id, teacherData });
        return { success: true, data: updated };
      } catch (err: any) {
        console.error('🚨 Error updating teacher:', err);
        return { success: false, error: err?.message || 'حدث خطأ أثناء تحديث بيانات المعلم' };
      }
    },
    [updateTeacherMutation]
  );

  const handleRefetch = useCallback(async () => {
    await refetch();
  }, [refetch]);

  return {
    teachers,
    loading,
    error: queryError ? (queryError as Error).message : null,
    refetch: handleRefetch,
    addTeacher,
    updateTeacher,
    isAdding: addTeacherMutation.isPending,
    isUpdating: updateTeacherMutation.isPending,
    academyId: hasAcademy ? academyId : null,
  };
};

export default useTeachers;
