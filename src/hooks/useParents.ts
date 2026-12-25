/* src/hooks/useParents.ts */
import { useState, useCallback } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { Parent, ParentFilters } from '@/types/parent';
import { normalizePhone } from '@/utils/formatters';

export interface UseParentsOptions {
  academyId?: string | null;
  initialFilters?: Partial<ParentFilters>;
  enabled?: boolean;
}

export interface ParentOperationResult<T = any> {
  success: boolean;
  data?: T;
  error?: string;
}

export interface SecondaryGuardianInput {
  studentId: string;
  name: string;
  phone: string;
  email?: string | null;
  country_code?: string | null;
  preferred_language?: string;
  relationship_type?:
    | 'father'
    | 'mother'
    | 'guardian'
    | 'grandfather'
    | 'grandmother'
    | 'uncle'
    | 'aunt'
    | 'brother'
    | 'sister'
    | 'other';
  can_pay?: boolean;
  can_view_reports?: boolean;
  can_receive_notifications?: boolean;
  can_pickup_student?: boolean;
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

export const useParents = (optionsOrAcademyId?: UseParentsOptions | string | null) => {
  const queryClient = useQueryClient();

  const propAcademyId =
    typeof optionsOrAcademyId === 'string' || optionsOrAcademyId === null
      ? optionsOrAcademyId
      : (optionsOrAcademyId as UseParentsOptions)?.academyId;

  const initialFilters =
    typeof optionsOrAcademyId === 'object' && optionsOrAcademyId !== null
      ? (optionsOrAcademyId as UseParentsOptions)?.initialFilters
      : undefined;

  const enabled =
    typeof optionsOrAcademyId === 'object' && optionsOrAcademyId !== null
      ? (optionsOrAcademyId as UseParentsOptions)?.enabled ?? true
      : true;

  const academyId = resolveAcademyId(propAcademyId);
  const hasAcademy = isValidAcademyId(academyId);

  const [filters, setFilters] = useState<ParentFilters>({
    searchTerm: '',
    preferred_language: 'all',
    ...initialFilters,
  });

  const queryKey = ['parents', hasAcademy ? academyId : 'no-academy', filters];

  const {
    data: parents = [],
    isLoading: loading,
    error: queryError,
    refetch,
  } = useQuery({
    queryKey,
    queryFn: async (): Promise<Parent[]> => {
      if (!hasAcademy) return [];

      try {
        let query = supabase
          .from('parents')
          .select('*')
          .eq('academy_id', academyId!);

        if (filters.preferred_language && filters.preferred_language !== 'all') {
          query = query.eq('preferred_language', filters.preferred_language);
        }

        if (filters.searchTerm && filters.searchTerm.trim() !== '') {
          const rawTerm = filters.searchTerm.trim();
          const term = `%${rawTerm}%`;
          const normalizedTerm = normalizePhone(rawTerm);

          query = query.or(
            `name.ilike.${term},phone.ilike.%${normalizedTerm}%,email.ilike.${term}`
          );
        }

        const { data, error } = await query.order('created_at', { ascending: false });
        if (error) throw error;

        const list = (data as Parent[]) || [];
        if (list.length === 0) return [];

        const parentIds = list.map((p) => p.id).filter(Boolean);
        const { data: guardianLinks } = await supabase
          .from('student_guardians')
          .select(
            'id, parent_id, student_id, relationship_type, is_primary, can_pay, can_view_reports, can_receive_notifications, can_pickup_student'
          )
          .in('parent_id', parentIds);

        const linksByParent = new Map<string, any[]>();
        (guardianLinks || []).forEach((link: any) => {
          if (!link?.parent_id) return;
          if (!linksByParent.has(link.parent_id)) linksByParent.set(link.parent_id, []);
          linksByParent.get(link.parent_id)!.push(link);
        });

        return list.map((parent) => {
          const links = linksByParent.get(parent.id) || [];
          return {
            ...parent,
            guardian_links: links,
            children_count: links.length,
          } as Parent;
        });
      } catch (err: any) {
        console.warn('Parents Query Error:', err?.message || err);
        return [];
      }
    },
    enabled: hasAcademy && enabled,
    retry: 1,
  });

  const upsertParentMutation = useMutation({
    mutationFn: async (parentData: {
      name: string | Record<string, string>;
      phone: string;
      email?: string | null;
      country_code?: string | null;
      preferred_language?: string;
      is_active?: boolean;
    }) => {
      const targetAcademyId = resolveAcademyId(academyId);
      if (!isValidAcademyId(targetAcademyId)) {
        throw new Error('Academy ID is missing or invalid');
      }

      const resolvedName =
        typeof parentData.name === 'object' && parentData.name !== null
          ? parentData.name.ar ||
            parentData.name.en ||
            Object.values(parentData.name).find((v) => typeof v === 'string' && v.trim()) ||
            ''
          : String(parentData.name || '').trim();

      const countryCode = parentData.country_code || undefined;
      const normalizedPhone = countryCode
        ? normalizePhone(parentData.phone, countryCode)
        : normalizePhone(parentData.phone);

      const { data: existingParent } = await supabase
        .from('parents')
        .select('*')
        .eq('academy_id', targetAcademyId)
        .eq('phone', normalizedPhone)
        .maybeSingle();

      if (existingParent) {
        const { data: updatedParent, error: updateError } = await supabase
          .from('parents')
          .update({
            name: resolvedName || existingParent.name,
            email: parentData.email !== undefined ? parentData.email : existingParent.email,
            country_code: countryCode || existingParent.country_code || null,
            preferred_language:
              parentData.preferred_language || existingParent.preferred_language || 'ar',
            is_active:
              typeof parentData.is_active === 'boolean'
                ? parentData.is_active
                : existingParent.is_active,
            updated_at: new Date().toISOString(),
          })
          .eq('id', existingParent.id)
          .select()
          .single();

        if (updateError) throw updateError;
        return updatedParent;
      }

      const { data: newParent, error } = await supabase
        .from('parents')
        .insert([
          {
            academy_id: targetAcademyId,
            name: resolvedName,
            phone: normalizedPhone,
            email: parentData.email || null,
            country_code: countryCode || null,
            preferred_language: parentData.preferred_language || 'ar',
            is_active:
              typeof parentData.is_active === 'boolean' ? parentData.is_active : true,
          },
        ])
        .select()
        .single();

      if (error) throw error;
      return newParent;
    },
    onSuccess: () => {
      if (hasAcademy) {
        queryClient.invalidateQueries({ queryKey: ['parents', academyId] });
      }
    },
  });

  const addSecondaryGuardianMutation = useMutation({
    mutationFn: async (input: SecondaryGuardianInput) => {
      const targetAcademyId = resolveAcademyId(academyId);
      if (!isValidAcademyId(targetAcademyId)) {
        throw new Error('Academy ID is missing or invalid');
      }
      if (!input.studentId) {
        throw new Error('Student ID is required');
      }

      // 1) التحقق من الحد الأقصى (2 أولياء أمر للطالب)
      const { data: existingLinks, error: countError } = await supabase
        .from('student_guardians')
        .select('id, parent_id, is_primary')
        .eq('student_id', input.studentId);

      if (countError) throw countError;
      if ((existingLinks || []).length >= 2) {
        throw new Error('MAX_GUARDIANS_REACHED');
      }

      // 2) إنشاء أو جلب ولي الأمر الثانوي داخل نفس الأكاديمية
      const secondaryParent = await upsertParentMutation.mutateAsync({
        name: input.name,
        phone: input.phone,
        email: input.email || null,
        country_code: input.country_code || null,
        preferred_language: input.preferred_language || 'ar',
        is_active: true,
      });

      const alreadyLinked = (existingLinks || []).some(
        (l: any) => l.parent_id === secondaryParent.id
      );
      if (alreadyLinked) {
        throw new Error('GUARDIAN_ALREADY_LINKED');
      }

      // 3) ربطه كولي أمر ثانوي (is_primary: false)
      const { data: linkData, error: linkError } = await supabase
        .from('student_guardians')
        .insert([
          {
            student_id: input.studentId,
            parent_id: secondaryParent.id,
            relationship_type: input.relationship_type || 'mother',
            is_primary: false,
            can_pay: Boolean(input.can_pay),
            can_view_reports: input.can_view_reports !== false,
            can_receive_notifications: input.can_receive_notifications !== false,
            can_pickup_student: Boolean(input.can_pickup_student),
          },
        ])
        .select()
        .single();

      if (linkError) throw linkError;
      return { parent: secondaryParent, link: linkData };
    },
    onSuccess: () => {
      if (hasAcademy) {
        queryClient.invalidateQueries({ queryKey: ['parents', academyId] });
      }
    },
  });

  const removeSecondaryGuardianMutation = useMutation({
    mutationFn: async ({ studentId, parentId }: { studentId: string; parentId: string }) => {
      const { error } = await supabase
        .from('student_guardians')
        .delete()
        .eq('student_id', studentId)
        .eq('parent_id', parentId)
        .eq('is_primary', false);

      if (error) throw error;
    },
    onSuccess: () => {
      if (hasAcademy) {
        queryClient.invalidateQueries({ queryKey: ['parents', academyId] });
      }
    },
  });

  const toggleActiveMutation = useMutation({
    mutationFn: async ({ parentId, isActive }: { parentId: string; isActive: boolean }) => {
      const { data, error } = await supabase
        .from('parents')
        .update({
          is_active: isActive,
          updated_at: new Date().toISOString(),
        })
        .eq('id', parentId)
        .select()
        .single();

      if (error) throw error;
      return data as Parent;
    },
    onSuccess: () => {
      if (hasAcademy) {
        queryClient.invalidateQueries({ queryKey: ['parents', academyId] });
      }
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (parentId: string) => {
      const { error } = await supabase.from('parents').delete().eq('id', parentId);
      if (error) throw error;
    },
    onSuccess: () => {
      if (hasAcademy) {
        queryClient.invalidateQueries({ queryKey: ['parents', academyId] });
      }
    },
  });

  const upsertParent = useCallback(
    async (parentData: {
      name: string | Record<string, string>;
      phone: string;
      email?: string | null;
      country_code?: string | null;
      preferred_language?: string;
      is_active?: boolean;
    }): Promise<ParentOperationResult<Parent>> => {
      try {
        const result = await upsertParentMutation.mutateAsync(parentData);
        return { success: true, data: result };
      } catch (err: any) {
        return { success: false, error: err?.message || 'فشلت عملية حفظ بيانات ولي الأمر' };
      }
    },
    [upsertParentMutation]
  );

  const addSecondaryGuardian = useCallback(
    async (input: SecondaryGuardianInput): Promise<ParentOperationResult> => {
      try {
        const result = await addSecondaryGuardianMutation.mutateAsync(input);
        return { success: true, data: result };
      } catch (err: any) {
        return { success: false, error: err?.message || 'فشلت عملية إضافة ولي الأمر الثانوي' };
      }
    },
    [addSecondaryGuardianMutation]
  );

  const removeSecondaryGuardian = useCallback(
    async (studentId: string, parentId: string): Promise<ParentOperationResult> => {
      try {
        await removeSecondaryGuardianMutation.mutateAsync({ studentId, parentId });
        return { success: true };
      } catch (err: any) {
        return { success: false, error: err?.message || 'فشلت عملية إزالة ولي الأمر الثانوي' };
      }
    },
    [removeSecondaryGuardianMutation]
  );

  const toggleParentActive = useCallback(
    async (parentId: string, isActive: boolean): Promise<ParentOperationResult<Parent>> => {
      try {
        const updated = await toggleActiveMutation.mutateAsync({ parentId, isActive });
        return { success: true, data: updated };
      } catch (err: any) {
        return { success: false, error: err?.message || 'فشلت عملية تحديث حالة ولي الأمر' };
      }
    },
    [toggleActiveMutation]
  );

  const deleteParent = useCallback(
    async (parentId: string): Promise<ParentOperationResult> => {
      try {
        await deleteMutation.mutateAsync(parentId);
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
    parents,
    loading,
    error: queryError ? (queryError as Error).message : null,
    filters,
    setFilters,
    refetch: handleRefetch,
    upsertParent,
    addSecondaryGuardian,
    removeSecondaryGuardian,
    toggleParentActive,
    deleteParent,
    isUpserting: upsertParentMutation.isPending,
    isAddingSecondary: addSecondaryGuardianMutation.isPending,
    isRemovingSecondary: removeSecondaryGuardianMutation.isPending,
    isTogglingActive: toggleActiveMutation.isPending,
    isDeleting: deleteMutation.isPending,
    academyId: hasAcademy ? academyId : null,
  };
};

export default useParents;
