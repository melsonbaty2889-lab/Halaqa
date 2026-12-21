import { toSafeText } from '@/utils/textUtils';

export function extractCertificateScore(metadata) {
  if (!metadata || typeof metadata !== 'object') return null;
  const raw = metadata.score ?? metadata.exam_score ?? metadata.grade ?? null;
  if (raw === null || raw === undefined || raw === '') return null;
  return raw;
}

export function buildCertificateData({
  studentName = '',
  examTarget = '',
  score,
  date = null,
  verificationCode = '',
  academyName = '',
  metadata = null,
  rating,
  lang = 'ar',
  fallbacks = {}
}) {
  const safeMeta = metadata && typeof metadata === 'object' ? metadata : {};
  const resolvedScore =
    score !== undefined ? score : extractCertificateScore(safeMeta) ?? undefined;
  const resolvedRating =
    rating || safeMeta.tajweedGrade || safeMeta.rating || 'good';

  return {
    studentName:
      toSafeText(studentName, lang) || fallbacks.studentName || 'اسم الطالب',
    examTarget:
      toSafeText(examTarget, lang) || fallbacks.examTarget || 'المنهج أو البرنامج',
    score: resolvedScore,
    date: date || null,
    verificationCode: verificationCode || '',
    academyName:
      toSafeText(academyName, lang) ||
      fallbacks.academyName ||
      'اسم المركز أو الأكاديمية',
    tajweedGrade: resolvedRating
  };
}
