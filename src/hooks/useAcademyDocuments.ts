// src/hooks/useAcademyDocuments.ts
import { useState, useEffect, useCallback, useRef } from 'react';
import { supabase } from '@/lib/supabase';

export type AcademyDocumentStatus = 'pending' | 'approved' | 'rejected';

export interface AcademyDocument {
  id: string;
  academy_id: string;
  file_url: string;
  file_name?: string | null;
  file_size?: number | null;
  mime_type?: string | null;
  document_type: string;
  uploaded_by?: string | null;
  uploaded_at?: string | null;
  notes?: string | null;
  metadata?: Record<string, any> | null;
  expires_at?: string | null;
  status: AcademyDocumentStatus | string;
  updated_at?: string | null;
  created_at: string;
}

export type TranslateFunction = (key: string, fallback?: string) => string;

export interface UseAcademyDocumentsProps {
  academyId?: string | null;
  userRole?: string | null;
  t?: TranslateFunction;
}

export interface UploadAcademyDocumentPayload {
  file: File;
  documentType: string;
  notes?: string;
  expiresAt?: string | null;
  metadata?: Record<string, any>;
}

export interface OperationResult {
  success: boolean;
  error?: string;
}

const STORAGE_BUCKET = 'documents';
const ALLOWED_ROLES = ['super_admin', 'admin', 'manager'];

const extractStoragePath = (fileUrl?: string | null): string | null => {
  if (!fileUrl) return null;

  try {
    const parsed = new URL(fileUrl);
    const possibleMarkers = [
      `/object/public/${STORAGE_BUCKET}/`,
      `/object/sign/${STORAGE_BUCKET}/`,
      `/object/authenticated/${STORAGE_BUCKET}/`,
      `/${STORAGE_BUCKET}/`,
    ];

    for (const marker of possibleMarkers) {
      const idx = parsed.pathname.indexOf(marker);
      if (idx !== -1) {
        return decodeURIComponent(parsed.pathname.slice(idx + marker.length));
      }
    }
  } catch {
    const fallbackMarkers = [
      `/object/public/${STORAGE_BUCKET}/`,
      `/object/sign/${STORAGE_BUCKET}/`,
      `/object/authenticated/${STORAGE_BUCKET}/`,
      `/${STORAGE_BUCKET}/`,
    ];

    for (const marker of fallbackMarkers) {
      const idx = fileUrl.indexOf(marker);
      if (idx !== -1) {
        return decodeURIComponent(
          fileUrl.slice(idx + marker.length).split('?')[0]
        );
      }
    }
  }

  return null;
};

export const useAcademyDocuments = ({
  academyId,
  userRole,
  t,
}: UseAcademyDocumentsProps = {}) => {
  const [documents, setDocuments] = useState<AcademyDocument[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [uploading, setUploading] = useState<boolean>(false);
  const [updatingStatusId, setUpdatingStatusId] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState<boolean>(false);
  const [openingDocId, setOpeningDocId] = useState<string | null>(null);
  const [successToast, setSuccessToast] = useState<string>('');

  const isMounted = useRef<boolean>(true);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    isMounted.current = true;
    return () => {
      isMounted.current = false;
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const normalizedRole = String(userRole || '').toLowerCase();
  const isSuperAdmin = normalizedRole === 'super_admin';
  const hasRoleAccess = Boolean(
    normalizedRole && ALLOWED_ROLES.includes(normalizedRole)
  );
  const hasValidAcademyId = Boolean(
    academyId &&
      academyId !== 'undefined' &&
      typeof academyId === 'string' &&
      academyId.trim() !== ''
  );
  const canQuery = hasRoleAccess && (isSuperAdmin || hasValidAcademyId);

  const translate = useCallback(
    (key: string, fallback: string) => (t ? t(key, fallback) : fallback),
    [t]
  );

  const showSuccess = useCallback((msg: string) => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    if (isMounted.current) setSuccessToast(msg);
    toastTimerRef.current = setTimeout(() => {
      if (isMounted.current) setSuccessToast('');
    }, 4000);
  }, []);

  const fetchDocuments = useCallback(async () => {
    if (!canQuery) {
      if (isMounted.current) {
        setDocuments([]);
        setLoading(false);
      }
      return;
    }

    if (isMounted.current) setLoading(true);

    try {
      let query = supabase
        .from('academy_documents')
        .select('*')
        .order('created_at', { ascending: false });

      if (!isSuperAdmin && academyId) {
        query = query.eq('academy_id', academyId);
      }

      const { data, error } = await query;
      if (error) throw error;

      if (isMounted.current) {
        setDocuments((data as AcademyDocument[]) || []);
      }
    } catch (err: any) {
      console.warn('Error fetching academy documents:', err?.message || err);
      if (isMounted.current) setDocuments([]);
    } finally {
      if (isMounted.current) setLoading(false);
    }
  }, [academyId, canQuery, isSuperAdmin]);

  useEffect(() => {
    fetchDocuments();
  }, [fetchDocuments]);

  const handleUpload = async ({
    file,
    documentType,
    notes,
    expiresAt,
    metadata,
  }: UploadAcademyDocumentPayload): Promise<OperationResult> => {
    if (!hasRoleAccess) {
      return {
        success: false,
        error: translate(
          'academy_documents.unauthorized',
          'غير مصرح لك برفع مستندات الأكاديمية'
        ),
      };
    }

    if (!hasValidAcademyId) {
      return {
        success: false,
        error: translate(
          'academy_documents.missing_academy',
          'يرجى تحديد الأكاديمية أولاً'
        ),
      };
    }

    if (isMounted.current) setUploading(true);

    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      const nameParts = file.name.split('.');
      const fileExt =
        nameParts.length > 1 ? nameParts.pop()!.toLowerCase() : 'bin';
      const uniqueId =
        typeof crypto !== 'undefined' && crypto.randomUUID
          ? crypto.randomUUID()
          : Math.random().toString(36).substring(2, 9);

      const filePath = `academies/${academyId}/${Date.now()}_${uniqueId}.${fileExt}`;

      const { error: uploadError } = await supabase.storage
        .from(STORAGE_BUCKET)
        .upload(filePath, file);

      if (uploadError) throw uploadError;

      const {
        data: { publicUrl },
      } = supabase.storage.from(STORAGE_BUCKET).getPublicUrl(filePath);

      const nowIso = new Date().toISOString();
      const { data, error: dbError } = await supabase
        .from('academy_documents')
        .insert([
          {
            academy_id: academyId!,
            file_url: publicUrl,
            file_name: file.name,
            file_size: file.size,
            mime_type: file.type ? file.type.toLowerCase() : null,
            document_type: documentType.trim(),
            uploaded_by: user?.id || null,
            uploaded_at: nowIso,
            notes: notes?.trim() ? notes.trim() : null,
            metadata: {
              ...(metadata || {}),
              storage_path: filePath,
            },
            expires_at: expiresAt || null,
            status: 'pending',
            updated_at: nowIso,
          },
        ])
        .select()
        .single();

      if (dbError) {
        await supabase.storage.from(STORAGE_BUCKET).remove([filePath]);
        throw dbError;
      }

      if (isMounted.current) {
        setDocuments((prev) => [data as AcademyDocument, ...prev]);
      }

      showSuccess(
        translate(
          'academy_documents.upload_success',
          'تم رفع المستند بنجاح وهو قيد المراجعة'
        )
      );
      return { success: true };
    } catch (err: any) {
      console.warn('Academy document upload error:', err?.message || err);
      return {
        success: false,
        error:
          err?.message ||
          translate('academy_documents.upload_error', 'حدث خطأ أثناء رفع المستند'),
      };
    } finally {
      if (isMounted.current) setUploading(false);
    }
  };

  const handleViewDocument = async (
    doc: AcademyDocument
  ): Promise<OperationResult> => {
    if (!doc) {
      return {
        success: false,
        error: translate('academy_documents.file_not_found', 'المستند غير موجود'),
      };
    }

    const storagePath =
      doc?.metadata?.storage_path || extractStoragePath(doc.file_url);

    if (!storagePath) {
      if (doc.file_url) {
        window.open(doc.file_url, '_blank', 'noopener,noreferrer');
        return { success: true };
      }
      return {
        success: false,
        error: translate(
          'academy_documents.invalid_path',
          'تعذر تحديد مسار الملف في التخزين'
        ),
      };
    }

    if (isMounted.current) setOpeningDocId(doc.id);

    try {
      const { data, error } = await supabase.storage
        .from(STORAGE_BUCKET)
        .createSignedUrl(storagePath, 60);

      if (error) throw error;
      if (!data?.signedUrl) {
        throw new Error('لم يتم إنشاء رابط العرض المؤقت');
      }

      window.open(data.signedUrl, '_blank', 'noopener,noreferrer');
      return { success: true };
    } catch (err: any) {
      console.warn('Open academy document error:', err?.message || err);
      return {
        success: false,
        error:
          err?.message ||
          translate('academy_documents.view_error', 'حدث خطأ أثناء فتح المستند'),
      };
    } finally {
      if (isMounted.current) setOpeningDocId(null);
    }
  };

  const handleUpdateStatus = async (
    docId: string,
    status: AcademyDocumentStatus
  ): Promise<OperationResult> => {
    if (!isSuperAdmin) {
      return {
        success: false,
        error: translate(
          'academy_documents.status_forbidden',
          'تغيير حالة المستند متاح للسوبر أدمن فقط'
        ),
      };
    }

    if (isMounted.current) setUpdatingStatusId(docId);

    try {
      const nowIso = new Date().toISOString();
      const { data, error } = await supabase
        .from('academy_documents')
        .update({ status, updated_at: nowIso })
        .eq('id', docId)
        .select()
        .single();

      if (error) throw error;

      if (isMounted.current) {
        setDocuments((prev) =>
          prev.map((doc) => (doc.id === docId ? (data as AcademyDocument) : doc))
        );
      }

      showSuccess(
        translate(
          'academy_documents.status_updated',
          'تم تحديث حالة المستند بنجاح'
        )
      );
      return { success: true };
    } catch (err: any) {
      console.warn('Update document status error:', err?.message || err);
      return {
        success: false,
        error: err?.message || 'حدث خطأ أثناء تحديث الحالة',
      };
    } finally {
      if (isMounted.current) setUpdatingStatusId(null);
    }
  };

  const handleDelete = async (
    docId: string,
    docPath?: string | null
  ): Promise<OperationResult> => {
    if (!docId) return { success: false, error: 'Document ID is missing' };
    if (!hasRoleAccess) {
      return { success: false, error: 'Unauthorized action' };
    }

    if (isMounted.current) setIsDeleting(true);

    try {
      const targetDoc = documents.find((d) => d.id === docId);
      const resolvedPath =
        docPath ||
        targetDoc?.metadata?.storage_path ||
        extractStoragePath(targetDoc?.file_url) ||
        null;

      const { error: dbError } = await supabase
        .from('academy_documents')
        .delete()
        .eq('id', docId);

      if (dbError) throw dbError;

      if (resolvedPath) {
        const { error: storageError } = await supabase.storage
          .from(STORAGE_BUCKET)
          .remove([resolvedPath]);

        if (storageError) {
          console.warn(
            'Storage remove warning:',
            storageError.message || storageError
          );
        }
      }

      if (isMounted.current) {
        setDocuments((prev) => prev.filter((doc) => doc.id !== docId));
      }

      showSuccess(
        translate('academy_documents.delete_success', 'تم حذف المستند بنجاح')
      );
      return { success: true };
    } catch (err: any) {
      console.warn('Delete academy document error:', err?.message || err);
      return {
        success: false,
        error: err?.message || 'حدث خطأ أثناء حذف المستند',
      };
    } finally {
      if (isMounted.current) setIsDeleting(false);
    }
  };

  return {
    documents,
    loading,
    uploading,
    updatingStatusId,
    isDeleting,
    openingDocId,
    successToast,
    canManageStatus: isSuperAdmin,
    handleUpload,
    handleViewDocument,
    handleUpdateStatus,
    handleDelete,
    refetchDocuments: fetchDocuments,
  };
};

export default useAcademyDocuments;
