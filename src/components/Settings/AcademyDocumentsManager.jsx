import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  FileText,
  Upload,
  Trash2,
  CheckCircle2,
  XCircle,
  Clock,
  ExternalLink,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { UI } from '@/theme/styles';
import { Card, Badge, EmptyState } from '@/components/UI';
import Select from '@/components/UI/Select';
import CustomDatePicker from '@/components/UI/CustomDatePicker';
import Input from '@/components/UI/Input';
import Btn from '@/components/UI/Btn';
import LoadingButton from '@/components/UI/LoadingButton';
import ConfirmModal from '@/components/UI/ConfirmModal';
import { useAcademyDocuments } from '@/hooks/useAcademyDocuments';
import { formatGregorianDate, formatHijriDate } from '@/utils/dateUtils';

const FOUNDATIONAL_DOC_TYPES = new Set(['articles_of_assoc']);

const formatDateToInputValue = (dateVal) => {
  if (!dateVal) return '';
  if (typeof dateVal === 'string') {
    return dateVal.split('T')[0];
  }
  if (dateVal instanceof Date && !isNaN(dateVal.getTime())) {
    const year = dateVal.getFullYear();
    const month = String(dateVal.getMonth() + 1).padStart(2, '0');
    const day = String(dateVal.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }
  return '';
};

const formatDocumentDate = (dateStr, mode, lang) => {
  if (!dateStr) return '';
  const cleanStr = String(dateStr).split('T')[0];
  const parts = cleanStr.split('-');
  const parsed =
    parts.length === 3
      ? new Date(
          parseInt(parts[0], 10),
          parseInt(parts[1], 10) - 1,
          parseInt(parts[2], 10),
          12,
          0,
          0
        )
      : new Date(dateStr);

  if (isNaN(parsed.getTime())) return cleanStr;
  return mode === 'hijri'
    ? formatHijriDate(parsed, lang)
    : formatGregorianDate(parsed, lang);
};

export default function AcademyDocumentsManager({
  academyId,
  userRole,
  onNotify,
}) {
  const { t, i18n } = useTranslation();
  const currentLang = i18n?.language || 'ar';
  const isRtl = ['ar', 'ur'].some((lang) =>
    currentLang.toLowerCase().startsWith(lang)
  );

  const {
    documents,
    loading,
    uploading,
    updatingStatusId,
    isDeleting,
    openingDocId,
    successToast,
    canManageStatus,
    handleUpload,
    handleViewDocument,
    handleUpdateStatus,
    handleDelete,
  } = useAcademyDocuments({
    academyId,
    userRole,
    t,
  });

  const [documentType, setDocumentType] = useState('commercial_reg');
  const [expiresAt, setExpiresAt] = useState('');
  const [dateCalendarMode, setDateCalendarMode] = useState('gregorian');
  const [notes, setNotes] = useState('');
  const [selectedFile, setSelectedFile] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [deletingDocId, setDeletingDocId] = useState(null);
  const [pendingDeleteDoc, setPendingDeleteDoc] = useState(null);

  const fileInputRef = useRef(null);

  const documentTypeOptions = useMemo(
    () => [
      {
        value: 'commercial_reg',
        label: t('academy_documents.types.commercial_reg', 'السجل التجاري'),
      },
      {
        value: 'tax_card',
        label: t('academy_documents.types.tax_card', 'البطاقة الضريبية'),
      },
      {
        value: 'license',
        label: t('academy_documents.types.license', 'الترخيص'),
      },
      {
        value: 'accreditation',
        label: t('academy_documents.types.accreditation', 'شهادة الاعتماد'),
      },
      {
        value: 'articles_of_assoc',
        label: t('academy_documents.types.articles_of_assoc', 'عقد التأسيس'),
      },
      {
        value: 'other',
        label: t('academy_documents.types.other', 'مستند آخر'),
      },
    ],
    [t]
  );

  const hasActiveSameTypeDoc = useMemo(() => {
    if (documentType === 'other') return false;
    return documents.some(
      (doc) =>
        doc.document_type === documentType &&
        String(doc.status || 'pending').toLowerCase() !== 'rejected'
    );
  }, [documents, documentType]);

  const isFoundationalDoc = FOUNDATIONAL_DOC_TYPES.has(documentType);

  const dateFieldLabel = isFoundationalDoc
    ? t('academy_documents.issue_date_optional', 'تاريخ الإصدار (اختياري)')
    : t('academy_documents.expires_at', 'تاريخ الانتهاء (اختياري)');

  useEffect(() => {
    if (successToast && typeof onNotify === 'function') {
      onNotify(successToast, 'success');
    }
  }, [successToast, onNotify]);

  const onSubmitUpload = async (e) => {
    e.preventDefault();
    if (uploading) return;
    setErrorMsg('');

    if (!selectedFile) {
      const msg = t(
        'academy_documents.file_required',
        'يرجى اختيار ملف أولاً'
      );
      setErrorMsg(msg);
      if (typeof onNotify === 'function') onNotify(msg, 'error');
      return;
    }

    const res = await handleUpload({
      file: selectedFile,
      documentType,
      notes,
      expiresAt: expiresAt || null,
      metadata: {
        calendar_mode: dateCalendarMode,
        date_kind: isFoundationalDoc ? 'issue' : 'expiry',
      },
    });

    if (!res.success) {
      const msg =
        res.error ||
        t('academy_documents.upload_error', 'حدث خطأ أثناء رفع المستند');
      setErrorMsg(msg);
      if (typeof onNotify === 'function') onNotify(msg, 'error');
      return;
    }

    setSelectedFile(null);
    setNotes('');
    setExpiresAt('');
    setDateCalendarMode('gregorian');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const onViewDoc = async (doc) => {
    setErrorMsg('');
    const res = await handleViewDocument(doc);
    if (!res.success && res.error) {
      setErrorMsg(res.error);
      if (typeof onNotify === 'function') onNotify(res.error, 'error');
    }
  };

  const onDeleteDoc = (doc) => {
    if (!doc?.id || deletingDocId || pendingDeleteDoc) return;
    setPendingDeleteDoc(doc);
  };

  const onConfirmDelete = async () => {
    const doc = pendingDeleteDoc;
    if (!doc?.id || deletingDocId) return;

    setErrorMsg('');
    setDeletingDocId(doc.id);
    try {
      const res = await handleDelete(doc.id);
      if (!res.success && res.error) {
        setErrorMsg(res.error);
        if (typeof onNotify === 'function') onNotify(res.error, 'error');
      }
    } finally {
      setDeletingDocId(null);
      setPendingDeleteDoc(null);
    }
  };

  const onStatusChange = async (docId, nextStatus) => {
    setErrorMsg('');
    const res = await handleUpdateStatus(docId, nextStatus);
    if (!res.success && res.error) {
      setErrorMsg(res.error);
      if (typeof onNotify === 'function') onNotify(res.error, 'error');
    }
  };

  const renderStatusBadge = (status) => {
    const normalized = String(status || 'pending').toLowerCase();

    if (normalized === 'approved') {
      return (
        <Badge variant="success">
          <CheckCircle2 size={13} />
          <span>{t('academy_documents.status_approved', 'معتمد')}</span>
        </Badge>
      );
    }

    if (normalized === 'rejected') {
      return (
        <Badge variant="danger">
          <XCircle size={13} />
          <span>{t('academy_documents.status_rejected', 'مرفوض')}</span>
        </Badge>
      );
    }

    return (
      <Badge variant="warning">
        <Clock size={13} />
        <span>{t('academy_documents.status_pending', 'قيد المراجعة')}</span>
      </Badge>
    );
  };

  return (
    <div className="space-y-6 text-start" dir={isRtl ? 'rtl' : 'ltr'}>
      <Card>
        <form onSubmit={onSubmitUpload} className="space-y-4">
          <Card.Header className="space-y-1">
            <div className="flex items-center gap-2">
              <Upload size={18} className="text-semantic-actionPrimary" />
              <h3 className={UI.title}>
                {t('academy_documents.upload_title', 'رفع مستند جديد للأكاديمية')}
              </h3>
            </div>
            <p className={UI.subtitle}>
              {t(
                'academy_documents.pending_notice',
                'يتم تسجيل المستندات المرفوعة بحالة قيد المراجعة حتى اعتمادها من الإدارة.'
              )}
            </p>
          </Card.Header>

          <Card.Body className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-start">
              <div className="space-y-1.5">
                <Select
                  label={t('academy_documents.document_type', 'نوع المستند')}
                  value={documentType}
                  onChange={(val) => setDocumentType(String(val))}
                  options={documentTypeOptions}
                  searchable={false}
                  t={t}
                />
                {hasActiveSameTypeDoc && (
                  <p className="text-xs text-semantic-textSecondary">
                    {t(
                      'academy_documents.duplicate_type_notice',
                      'يوجد مستند مسجل من نفس النوع مسبقاً؛ سيتم حفظ الملف كمستند إضافي أو تجديد.'
                    )}
                  </p>
                )}
              </div>

              <CustomDatePicker
                label={dateFieldLabel}
                value={expiresAt}
                futureYearsOffset={25}
                onChange={(dateVal, meta) => {
                  setExpiresAt(formatDateToInputValue(dateVal));
                  if (meta?.calendarMode) {
                    setDateCalendarMode(meta.calendarMode);
                  }
                }}
                lang={currentLang}
                t={t}
              />

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-semantic-actionPrimary mb-1.5">
                  {t('academy_documents.file_label', 'الملف المرفق')}
                </label>
                <input
                  ref={fileInputRef}
                  type="file"
                  onChange={(e) => {
                    setSelectedFile(e.target.files?.[0] || null);
                    if (errorMsg) setErrorMsg('');
                  }}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-semantic-borderInput bg-semantic-surfaceInput hover:border-semantic-actionPrimary text-xs flex items-center justify-between gap-2.5 transition-colors cursor-pointer text-start"
                >
                  <span className="truncate font-medium text-semantic-textPrimary min-w-0">
                    {selectedFile
                      ? selectedFile.name
                      : t('academy_documents.choose_file', 'اختيار ملف المستند')}
                  </span>
                  <span className="shrink-0 whitespace-nowrap px-2 py-1 rounded-lg bg-semantic-actionPrimary/15 text-semantic-actionPrimary font-bold">
                    {t('academy_documents.browse', 'استعراض')}
                  </span>
                </button>
              </div>
            </div>

            <Input
              label={t('academy_documents.notes', 'ملاحظات (اختياري)')}
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={t(
                'academy_documents.notes_placeholder',
                'أضف أي ملاحظات توضيحية للمستند...'
              )}
              style={{ marginBottom: 0 }}
            />

            {errorMsg && <p className={UI.errorText}>{errorMsg}</p>}

            <div className="pt-2">
              <LoadingButton
                type="submit"
                variant="primary"
                isLoading={uploading}
                disabled={uploading || !academyId}
                startIcon={<Upload size={16} />}
              >
                {uploading
                  ? t('academy_documents.uploading', 'جاري الرفع...')
                  : t('academy_documents.upload_btn', 'رفع المستند')}
              </LoadingButton>
            </div>
          </Card.Body>
        </form>
      </Card>

      <Card>
        <Card.Header>
          <div className="flex items-center gap-2">
            <FileText size={18} className="text-semantic-actionPrimary" />
            <h3 className={UI.title}>
              {t('academy_documents.list_title', 'المستندات المسجلة')}
            </h3>
          </div>
        </Card.Header>

        <Card.Body>
          {loading ? (
            <div className="py-8 flex items-center justify-center gap-2 text-semantic-textSecondary text-xs font-semibold">
              <span>{t('common.loading', 'جاري التحميل...')}</span>
            </div>
          ) : documents.length === 0 ? (
            <EmptyState
              icon={FileText}
              title={t('academy_documents.empty', 'لا توجد مستندات مسجلة حالياً.')}
              description={t(
                'academy_documents.empty_desc',
                'ارفع مستندات الأكاديمية من النموذج بالأعلى ليتم مراجعتها واعتمادها.'
              )}
              isRtl={isRtl}
            />
          ) : (
            <div className="space-y-3">
              {documents.map((doc) => {
                const isBusyStatus = updatingStatusId === doc.id;
                const isOpening = openingDocId === doc.id;
                const isRowDeleting =
                  deletingDocId === doc.id ||
                  (isDeleting && deletingDocId === doc.id);
                const docCalMode =
                  doc.metadata?.calendar_mode === 'hijri'
                    ? 'hijri'
                    : 'gregorian';
                const isDocFoundational =
                  doc.metadata?.date_kind === 'issue' ||
                  FOUNDATIONAL_DOC_TYPES.has(doc.document_type);
                const dateLabelText = isDocFoundational
                  ? t('academy_documents.issue_date', 'تاريخ الإصدار')
                  : t('academy_documents.expires_at', 'تاريخ الانتهاء');

                return (
                  <div
                    key={doc.id}
                    className="p-4 rounded-xl bg-semantic-surfaceInput border border-semantic-borderCard flex flex-col md:flex-row md:items-center md:justify-between gap-4"
                  >
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-sm text-semantic-textPrimary">
                          {doc.file_name || doc.document_type}
                        </span>
                        {renderStatusBadge(doc.status)}
                      </div>

                      <div className="text-xs text-semantic-textSecondary flex flex-wrap gap-3">
                        <span>
                          {t('academy_documents.document_type', 'نوع المستند')}:{' '}
                          <strong className="text-semantic-textPrimary">
                            {t(
                              `academy_documents.types.${doc.document_type}`,
                              doc.document_type
                            )}
                          </strong>
                        </span>

                        {doc.expires_at && (
                          <span>
                            {dateLabelText}:{' '}
                            <strong className="text-semantic-textPrimary">
                              {formatDocumentDate(
                                doc.expires_at,
                                docCalMode,
                                currentLang
                              )}
                            </strong>
                          </span>
                        )}
                      </div>

                      {doc.notes && (
                        <p className="text-xs text-semantic-textMuted">
                          {doc.notes}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {(doc.file_url || doc.metadata?.storage_path) && (
                        <Btn
                          type="button"
                          variant="secondary"
                          size="sm"
                          loading={isOpening}
                          disabled={isOpening}
                          onClick={() => onViewDoc(doc)}
                          startIcon={<ExternalLink size={14} />}
                        >
                          {t('academy_documents.view_file', 'عرض')}
                        </Btn>
                      )}

                      {canManageStatus && (
                        <>
                          <Btn
                            type="button"
                            variant="emerald"
                            size="sm"
                            loading={isBusyStatus}
                            disabled={isBusyStatus || doc.status === 'approved'}
                            onClick={() => onStatusChange(doc.id, 'approved')}
                            startIcon={<CheckCircle2 size={14} />}
                          >
                            {t('academy_documents.approve', 'اعتماد')}
                          </Btn>

                          <Btn
                            type="button"
                            variant="danger"
                            size="sm"
                            disabled={isBusyStatus || doc.status === 'rejected'}
                            onClick={() => onStatusChange(doc.id, 'rejected')}
                            startIcon={<XCircle size={14} />}
                          >
                            {t('academy_documents.reject', 'رفض')}
                          </Btn>
                        </>
                      )}

                      <Btn
                        type="button"
                        variant="ghost"
                        size="sm"
                        loading={isRowDeleting}
                        disabled={isRowDeleting}
                        onClick={() => onDeleteDoc(doc)}
                        startIcon={<Trash2 size={14} />}
                      >
                        {t('common.delete', 'حذف')}
                      </Btn>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Card.Body>
      </Card>

      <ConfirmModal
        isOpen={Boolean(pendingDeleteDoc)}
        onClose={() => {
          if (!deletingDocId && !isDeleting) {
            setPendingDeleteDoc(null);
          }
        }}
        onConfirm={onConfirmDelete}
        variant="danger"
        isLoading={Boolean(deletingDocId) || isDeleting}
        message={
          pendingDeleteDoc
            ? t(
                'academy_documents.confirm_delete',
                'هل أنت متأكد من حذف المستند "{{name}}"؟',
                { name: pendingDeleteDoc.file_name || pendingDeleteDoc.document_type }
              )
            : ''
        }
        t={t}
        lang={currentLang}
        isArabic={isRtl}
      />
    </div>
  );
}
