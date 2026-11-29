import React, { useState, useEffect, useRef } from 'react';
import {
  FileText,
  Upload,
  Trash2,
  CheckCircle2,
  XCircle,
  Clock,
  ExternalLink,
  Loader2,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { UI } from '@/theme/styles';
import { Card, Badge, EmptyState } from '@/components/UI';
import { useAcademyDocuments } from '@/hooks/useAcademyDocuments';

export default function AcademyDocumentsManager({
  academyId,
  userRole,
  onNotify,
}) {
  const { t, i18n } = useTranslation();
  const isRtl = ['ar', 'ur'].some((lang) =>
    (i18n?.language || 'ar').startsWith(lang)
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
  const [notes, setNotes] = useState('');
  const [selectedFile, setSelectedFile] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');

  const fileInputRef = useRef(null);

  useEffect(() => {
    if (successToast && typeof onNotify === 'function') {
      onNotify(successToast, 'success');
    }
  }, [successToast, onNotify]);

  const onSubmitUpload = async (e) => {
    e.preventDefault();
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

  const onDeleteDoc = async (docId) => {
    setErrorMsg('');
    const res = await handleDelete(docId);
    if (!res.success && res.error) {
      setErrorMsg(res.error);
      if (typeof onNotify === 'function') onNotify(res.error, 'error');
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
          <span>{t('academy_documents.status_approved', 'مقبول')}</span>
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
                'يتم تسجيل المستندات المرفوعة بحالة قيد المراجعة حتى اعتمادها من السوبر أدمن.'
              )}
            </p>
          </Card.Header>

          <Card.Body className="space-y-4">
            {errorMsg && <p className={UI.errorText}>{errorMsg}</p>}

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-semantic-textSecondary">
                  {t('academy_documents.document_type', 'نوع المستند')}
                </label>
                <select
                  value={documentType}
                  onChange={(e) => setDocumentType(e.target.value)}
                  className={`${UI.input} dropdown-surface`}
                >
                  <option value="commercial_reg">
                    {t('academy_documents.types.commercial_reg', 'السجل التجاري')}
                  </option>
                  <option value="tax_card">
                    {t('academy_documents.types.tax_card', 'البطاقة الضريبية')}
                  </option>
                  <option value="license">
                    {t('academy_documents.types.license', 'الترخيص / الاعتماد')}
                  </option>
                  <option value="other">
                    {t('academy_documents.types.other', 'مستند آخر')}
                  </option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-semantic-textSecondary">
                  {t('academy_documents.expires_at', 'تاريخ الانتهاء (اختياري)')}
                </label>
                <input
                  type="date"
                  value={expiresAt}
                  onChange={(e) => setExpiresAt(e.target.value)}
                  className={UI.input}
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-semantic-textSecondary">
                  {t('academy_documents.file_label', 'الملف')}
                </label>
                <input
                  ref={fileInputRef}
                  type="file"
                  onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
                  className={UI.input}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-semantic-textSecondary">
                {t('academy_documents.notes', 'ملاحظات (اختياري)')}
              </label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder={t(
                  'academy_documents.notes_placeholder',
                  'أضف أي ملاحظات توضيحية للمستند...'
                )}
                className={UI.input}
              />
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={uploading || !academyId}
                className={UI.btnPrimary}
              >
                {uploading ? (
                  <Loader2 size={16} className="animate-spin" />
                ) : (
                  <Upload size={16} />
                )}
                <span>
                  {uploading
                    ? t('academy_documents.uploading', 'جاري الرفع...')
                    : t('academy_documents.upload_btn', 'رفع المستند')}
                </span>
              </button>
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
              <Loader2 size={18} className="animate-spin text-semantic-actionPrimary" />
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
                            {t('academy_documents.expires_at', 'تاريخ الانتهاء')}:{' '}
                            <strong className="text-semantic-textPrimary">
                              {String(doc.expires_at).slice(0, 10)}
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
                        <button
                          type="button"
                          disabled={isOpening}
                          onClick={() => onViewDoc(doc)}
                          className={`${UI.btnSecondary} !w-auto px-3 py-2 text-xs disabled:opacity-50`}
                        >
                          {isOpening ? (
                            <Loader2 size={14} className="animate-spin" />
                          ) : (
                            <ExternalLink size={14} />
                          )}
                          <span>{t('academy_documents.view_file', 'عرض')}</span>
                        </button>
                      )}

                      {canManageStatus && (
                        <>
                          <button
                            type="button"
                            disabled={isBusyStatus || doc.status === 'approved'}
                            onClick={() => onStatusChange(doc.id, 'approved')}
                            className={`${UI.btnEmerald} !w-auto px-3 py-2 text-xs disabled:opacity-50`}
                          >
                            {isBusyStatus ? (
                              <Loader2 size={14} className="animate-spin" />
                            ) : (
                              <CheckCircle2 size={14} />
                            )}
                            <span>
                              {t('academy_documents.approve', 'قبول')}
                            </span>
                          </button>

                          <button
                            type="button"
                            disabled={isBusyStatus || doc.status === 'rejected'}
                            onClick={() => onStatusChange(doc.id, 'rejected')}
                            className="px-3 py-2 rounded-xl text-xs font-bold bg-semantic-dangerBg text-semantic-danger border border-semantic-danger/40 hover:opacity-90 disabled:opacity-50 cursor-pointer flex items-center gap-1.5"
                          >
                            <XCircle size={14} />
                            <span>{t('academy_documents.reject', 'رفض')}</span>
                          </button>
                        </>
                      )}

                      <button
                        type="button"
                        disabled={isDeleting}
                        onClick={() => onDeleteDoc(doc.id)}
                        className="px-3 py-2 rounded-xl text-xs font-bold bg-semantic-surfaceSecondary text-semantic-textSecondary hover:text-semantic-danger border border-semantic-borderCard cursor-pointer flex items-center gap-1.5 disabled:opacity-50"
                      >
                        <Trash2 size={14} />
                        <span>{t('common.delete', 'حذف')}</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Card.Body>
      </Card>
    </div>
  );
}
