import { useState, useCallback } from 'react';
import { supabase } from '@/lib/supabase';

export type CertificateType =
  | 'ijazah'
  | 'shahadah'
  | 'course_completion'
  | 'appreciation'
  | 'achievement'
  | 'participation';

export interface CertificateRecord {
  id: string;
  student_id: string;
  curriculum_id: string;
  verification_code: string;
  issued_at: string;
  pdf_url?: string | null;
  issued_by?: string | null;
  metadata?: Record<string, unknown>;
  certificate_type: CertificateType;
  qr_hash?: string | null;
  verified_url?: string | null;
  updated_at?: string;
  created_at?: string;
}

export interface IssueCertificateInput {
  student_id: string;
  curriculum_id: string;
  certificate_type?: CertificateType;
  verification_code?: string;
  qr_hash?: string;
  pdf_url?: string | null;
  issued_by?: string | null;
  verified_url?: string | null;
  metadata?: Record<string, unknown>;
}

const ALLOWED_TYPES: CertificateType[] = [
  'ijazah',
  'shahadah',
  'course_completion',
  'appreciation',
  'achievement',
  'participation',
];

function generateVerificationCode(): string {
  const rand = Math.random().toString(36).substring(2, 6).toUpperCase();
  const tail = Date.now().toString(36).slice(-4).toUpperCase();
  return `CERT-${tail}${rand}`;
}

export function useCertificates(academyId?: string | null) {
  const [certificates, setCertificates] = useState<CertificateRecord[]>([]);
  const [loading, setLoading] = useState<boolean>(false);

  const fetchCertificates = useCallback(
    async (studentId?: string, curriculumId?: string) => {
      setLoading(true);
      try {
        let query = supabase
          .from('certificates')
          .select('*')
          .order('issued_at', { ascending: false });

        if (studentId) {
          query = query.eq('student_id', studentId);
        }
        if (curriculumId) {
          query = query.eq('curriculum_id', curriculumId);
        }

        const { data, error } = await query;
        if (error) throw error;

        let rows = (data as CertificateRecord[]) || [];

        if (academyId) {
          const { data: studentsData } = await supabase
            .from('students')
            .select('id')
            .eq('academy_id', academyId);
          const allowedIds = new Set((studentsData || []).map((s) => s.id));
          rows = rows.filter((row) => allowedIds.has(row.student_id));
        }

        setCertificates(rows);
      } catch (err) {
        console.error('Error fetching certificates:', err);
        setCertificates([]);
      } finally {
        setLoading(false);
      }
    },
    [academyId]
  );

  const issueCertificate = useCallback(
    async (certData: IssueCertificateInput) => {
      if (!certData?.student_id || !certData?.curriculum_id) {
        return {
          success: false,
          error: new Error('student_id and curriculum_id are required'),
        };
      }

      try {
        const verificationCode = (
          certData.verification_code || generateVerificationCode()
        ).toUpperCase();

        const qrHash =
          certData.qr_hash ||
          `${verificationCode}-${Date.now().toString(36).toUpperCase()}`;

        const certificateType: CertificateType =
          certData.certificate_type && ALLOWED_TYPES.includes(certData.certificate_type)
            ? certData.certificate_type
            : 'achievement';

        const origin =
          typeof window !== 'undefined' ? window.location.origin : '';
        const verifiedUrl =
          certData.verified_url ||
          (origin ? `${origin}/verify/${verificationCode}` : null);

        const payload = {
          student_id: certData.student_id,
          curriculum_id: certData.curriculum_id,
          verification_code: verificationCode,
          certificate_type: certificateType,
          qr_hash: qrHash,
          verified_url: verifiedUrl,
          pdf_url: certData.pdf_url ?? null,
          issued_by: certData.issued_by ?? null,
          metadata: certData.metadata ?? {},
        };

        const { data, error } = await supabase
          .from('certificates')
          .insert([payload])
          .select()
          .single();

        if (error) throw error;

        const created = data as CertificateRecord;
        setCertificates((prev) => [created, ...prev]);

        return { success: true, data: created };
      } catch (err: unknown) {
        const message =
          err && typeof err === 'object' && 'message' in err
            ? String((err as { message?: unknown }).message)
            : String(err);
        console.error('Error issuing certificate:', message);
        return { success: false, error: err };
      }
    },
    []
  );

  const updateCertificateMetadata = useCallback(
    async (
      certificateId: string,
      verificationCode: string,
      extraMetadata: Record<string, unknown> = {}
    ) => {
      if (!certificateId) {
        return { success: false, error: new Error('certificateId is required') };
      }

      try {
        const { data: currentRow, error: fetchErr } = await supabase
          .from('certificates')
          .select('metadata, verification_code')
          .eq('id', certificateId)
          .maybeSingle();

        if (fetchErr) throw fetchErr;

        const code = (verificationCode || currentRow?.verification_code || '').toUpperCase();
        const origin = typeof window !== 'undefined' ? window.location.origin : '';
        const verifiedUrl = origin && code ? `${origin}/verify/${code}` : null;

        const mergedMeta = {
          ...(currentRow?.metadata && typeof currentRow.metadata === 'object'
            ? currentRow.metadata
            : {}),
          ...extraMetadata,
        };

        const { data, error } = await supabase
          .from('certificates')
          .update({
            metadata: mergedMeta,
            verified_url: verifiedUrl,
          })
          .eq('id', certificateId)
          .select()
          .single();

        if (error) throw error;

        const updated = data as CertificateRecord;
        setCertificates((prev) =>
          prev.map((item) => (item.id === updated.id ? updated : item))
        );

        return { success: true, data: updated };
      } catch (err: unknown) {
        return { success: false, error: err };
      }
    },
    []
  );

  return {
    certificates,
    loading,
    fetchCertificates,
    issueCertificate,
    updateCertificateMetadata,
  };
}

export default useCertificates;
