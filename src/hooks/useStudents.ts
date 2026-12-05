/* src/hooks/useStudents.ts */
import { useState, useEffect, useCallback } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { Student, StudentFilters } from '@/types/student';
import { normalizePhone } from '@/utils/formatters';

export interface UseStudentsOptions {
  academyId?: string | null;
  initialFilters?: Partial<StudentFilters>;
  enabled?: boolean;
}

export interface StudentOperationResult<T = any> {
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

export const useStudents = (
  optionsOrAcademyId?: UseStudentsOptions | string | null,
  legacyInitialFilters?: Partial<StudentFilters>
) => {
  const queryClient = useQueryClient();

  const propAcademyId =
    typeof optionsOrAcademyId === 'string' || optionsOrAcademyId === null
      ? optionsOrAcademyId
      : (optionsOrAcademyId as UseStudentsOptions)?.academyId;

  const initialFilters =
    typeof optionsOrAcademyId === 'object' && optionsOrAcademyId !== null
      ? (optionsOrAcademyId as UseStudentsOptions)?.initialFilters
      : legacyInitialFilters;

  const enabled =
    typeof optionsOrAcademyId === 'object' && optionsOrAcademyId !== null
      ? (optionsOrAcademyId as UseStudentsOptions)?.enabled ?? true
      : true;

  const academyId = resolveAcademyId(propAcademyId);
  const hasAcademy = isValidAcademyId(academyId);

  const [filters, setFilters] = useState<StudentFilters>({
    searchTerm: '',
    gender: 'all',
    halaqaId: 'all',
    isArchived: false,
    ...initialFilters,
  });

  const [debouncedSearchTerm, setDebouncedSearchTerm] = useState<string>(
    filters.searchTerm || ''
  );

  useEffect(() => {
    if (initialFilters) {
      setFilters((prev) => ({ ...prev, ...initialFilters }));
    }
  }, [initialFilters]);

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearchTerm(filters.searchTerm || '');
    }, 300);

    return () => clearTimeout(handler);
  }, [filters.searchTerm]);

  const queryKey = [
    'students',
    hasAcademy ? academyId : 'no-academy',
    filters.gender,
    filters.halaqaId,
    filters.isArchived,
    debouncedSearchTerm,
  ];

  const {
    data: students = [],
    isLoading: loading,
    error: queryError,
    refetch,
  } = useQuery({
    queryKey,
    queryFn: async (): Promise<Student[]> => {
      if (!hasAcademy) return [];

      try {
        const {
          data: { user },
        } = await supabase.auth.getUser();
        let userRole = 'admin';
        let currentTeacherRecordId: string | null = null;
        let teacherHalaqaIds: string[] = [];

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

              const { data: teacherHalaqas } = await supabase
                .from('halaqas')
                .select('id')
                .eq('teacher_id', currentTeacherRecordId);

              if (teacherHalaqas) {
                teacherHalaqaIds = teacherHalaqas.map((h: any) => h.id);
              }
            }
          }
        }

        let query = supabase
          .from('students')
          .select(`
            *,
            halaqas (
              id,
              name,
              target_audience
            ),
            parents (
              id,
              name,
              phone,
              email
            )
          `)
          .eq('academy_id', academyId!)
          .eq('is_archived', Boolean(filters.isArchived));

        if (userRole === 'teacher') {
          if (teacherHalaqaIds.length === 0) return [];
          query = query.in('halaqa_id', teacherHalaqaIds);
        }

        if (filters.gender && filters.gender !== 'all') {
          query = query.eq('gender', filters.gender);
        }

        if (filters.halaqaId && filters.halaqaId !== 'all') {
          if (filters.halaqaId === 'none') {
            query = query.is('halaqa_id', null);
          } else {
            query = query.eq('halaqa_id', filters.halaqaId);
          }
        }

        if (debouncedSearchTerm && debouncedSearchTerm.trim() !== '') {
          const rawTerm = debouncedSearchTerm.trim();
          const term = `%${rawTerm}%`;
          const normalizedTerm = normalizePhone(rawTerm);

          query = query.or(
            `name->>ar.ilike.${term},name->>en.ilike.${term},name->>tr.ilike.${term},name->>fr.ilike.${term},name->>ur.ilike.${term},name->>id.ilike.${term},student_code.ilike.${term},phone.ilike.%${normalizedTerm}%`
          );
        }

        const { data, error } = await query.order('created_at', { ascending: false });

        if (error) throw error;
        return (data as Student[]) || [];
      } catch (err: any) {
        console.warn('Students Query Error:', err?.message || err);
        return [];
      }
    },
    enabled: hasAcademy && enabled,
    retry: 1,
  });

  const assignHalaqaMutation = useMutation({
    mutationFn: async ({
      studentId,
      halaqaId,
      notes,
    }: {
      studentId: string;
      halaqaId: string | null;
      notes?: string;
    }) => {
      const targetAcademyId = resolveAcademyId(academyId);

      await supabase
        .from('student_halaqas')
        .update({ left_at: new Date().toISOString(), status: 'transferred' })
        .eq('student_id', studentId)
        .is('left_at', null);

      const { error: studentError } = await supabase
        .from('students')
        .update({ halaqa_id: halaqaId, updated_at: new Date().toISOString() })
        .eq('id', studentId);

      if (studentError) throw studentError;

      if (halaqaId && targetAcademyId) {
        const { error: historyError } = await supabase
          .from('student_halaqas')
          .insert([
            {
              academy_id: targetAcademyId,
              student_id: studentId,
              halaqa_id: halaqaId,
              status: 'active',
              notes,
            },
          ]);

        if (historyError) throw historyError;
      }
    },
    onSuccess: () => {
      if (hasAcademy) {
        queryClient.invalidateQueries({ queryKey: ['students', academyId] });
        queryClient.invalidateQueries({ queryKey: ['halaqas', academyId] });
      }
    },
  });

  const archiveMutation = useMutation({
    mutationFn: async ({
      studentId,
      currentStatus,
    }: {
      studentId: string;
      currentStatus: boolean;
    }) => {
      const { error } = await supabase
        .from('students')
        .update({
          is_archived: !currentStatus,
          updated_at: new Date().toISOString(),
        })
        .eq('id', studentId);

      if (error) throw error;
    },
    onSuccess: () => {
      if (hasAcademy) {
        queryClient.invalidateQueries({ queryKey: ['students', academyId] });
      }
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (studentId: string) => {
      const { error } = await supabase.from('students').delete().eq('id', studentId);
      if (error) throw error;
    },
    onSuccess: () => {
      if (hasAcademy) {
        queryClient.invalidateQueries({ queryKey: ['students', academyId] });
      }
    },
  });

  const assignStudentToHalaqa = useCallback(
    async (
      studentId: string,
      halaqaId: string | null,
      notes?: string
    ): Promise<StudentOperationResult> => {
      try {
        await assignHalaqaMutation.mutateAsync({ studentId, halaqaId, notes });
        return { success: true };
      } catch (err: any) {
        return { success: false, error: err?.message || 'فشلت عملية تسكين الطالب بالحلقة' };
      }
    },
    [assignHalaqaMutation]
  );

  const toggleArchiveStudent = useCallback(
    async (
      studentId: string,
      currentStatus: boolean
    ): Promise<StudentOperationResult> => {
      try {
        await archiveMutation.mutateAsync({ studentId, currentStatus });
        return { success: true };
      } catch (err: any) {
        return { success: false, error: err?.message || 'فشلت عملية الأرشفة' };
      }
    },
    [archiveMutation]
  );

  const deleteStudent = useCallback(
    async (studentId: string): Promise<StudentOperationResult> => {
      try {
        await deleteMutation.mutateAsync(studentId);
        return { success: true };
      } catch (err: any) {
        return { success: false, error: err?.message || 'فشلت عملية الحذف' };
      }
    },
    [deleteMutation]
  );

  const handleRefetch = useCallback(async () => {
    await refetch();
  }, [refetch]);

  return {
    students,
    loading,
    error: queryError ? (queryError as Error).message : null,
    filters,
    setFilters,
    refetch: handleRefetch,
    assignStudentToHalaqa,
    toggleArchiveStudent,
    deleteStudent,
    isAssigning: assignHalaqaMutation.isPending,
    isArchiving: archiveMutation.isPending,
    isDeleting: deleteMutation.isPending,
    academyId: hasAcademy ? academyId : null,
  };
};

export default useStudents;
