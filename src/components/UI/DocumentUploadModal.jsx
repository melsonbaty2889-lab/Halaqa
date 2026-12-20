import React, { useState, useRef, useEffect, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import {
  UploadCloud,
  CheckCircle2,
  AlertCircle,
  Trash2,
  RefreshCw,
} from 'lucide-react';
import Modal from './Modal';
import Select from '@/components/UI/Select';
import Btn from '@/components/UI/Btn';

const DEFAULT_DOCUMENT_TYPES = [
  'id_card',
  'passport',
  'birth_certificate',
  'parent_consent',
  'medical_report',
  'payment_receipt',
  'certificate',
  'other',
];

const DEFAULT_MAX_FILE_SIZE_MB = 25;
const DEFAULT_ACCEPTED_FILE_TYPES =
  '.jpg,.jpeg,.png,.webp,.gif,.heic,.heif,.pdf,.doc,.docx,.txt,.xls,.xlsx,.csv,.mp3,.wav,.m4a,.ogg,.mp4,.webm,.mov';

export const DocumentUploadModal = ({
  isOpen,
  onClose,
  onUpload,
  isLoading = false,
  typeOptions: customTypeOptions,
  defaultDocumentType,
  accept = DEFAULT_ACCEPTED_FILE_TYPES,
  maxSizeMb = DEFAULT_MAX_FILE_SIZE_MB,
  showTypeSelect = true,
  showNotes = true,
  requireNotesOnOther = true,
  titleText,
  submitText,
  dir: explicitDir,
}) => {
  const { t, i18n } = useTranslation();
  const fileInputRef = useRef(null);

  const resolvedOptions = useMemo(() => {
    if (Array.isArray(customTypeOptions) && customTypeOptions.length > 0) {
      return customTypeOptions;
    }
    return DEFAULT_DOCUMENT_TYPES.map((type) => ({
      value: type,
      label: t(`documents.types.${type}`, type.replace('_', ' ')),
    }));
  }, [customTypeOptions, t]);

  const initialType =
    defaultDocumentType || resolvedOptions[0]?.value || 'other';

  const [selectedFile, setSelectedFile] = useState(null);
  const [documentType, setDocumentType] = useState(initialType);
  const [notes, setNotes] = useState('');
  const [error, setError] = useState(null);

  useEffect(() => {
    setDocumentType(defaultDocumentType || resolvedOptions[0]?.value || 'other');
  }, [defaultDocumentType, resolvedOptions]);

  if (!isOpen) return null;

  const maxBytes =
    Math.max(1, Number(maxSizeMb) || DEFAULT_MAX_FILE_SIZE_MB) * 1024 * 1024;
  const resolvedDir = explicitDir || (i18n?.dir ? i18n.dir() : 'rtl');

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > maxBytes) {
      setError(
        t(
          'documents.error_size_limit',
          `حجم الملف يتجاوز الحد المسموح (${maxSizeMb} ميجابايت)`
        )
      );
      return;
    }

    setError(null);
    setSelectedFile(file);
  };

  const handleRemoveFile = (e) => {
    e.stopPropagation();
    setSelectedFile(null);
    setError(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleResetAndClose = () => {
    if (isLoading) return;
    setSelectedFile(null);
    setNotes('');
    setError(null);
    setDocumentType(defaultDocumentType || resolvedOptions[0]?.value || 'other');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
    onClose?.();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isLoading) return;

    if (!selectedFile) {
      setError(t('documents.error_select_file', 'يرجى اختيار ملف أولاً'));
      return;
    }

    if (
      showNotes &&
      requireNotesOnOther &&
      documentType === 'other' &&
      !notes.trim()
    ) {
      setError(
        t(
          'documents.error_notes_required_for_other',
          'يرجى إدخال ملاحظات توضيحية عند اختيار نوع "أخرى"'
        )
      );
      return;
    }

    setError(null);
    const result = await onUpload?.({
      file: selectedFile,
      documentType: showTypeSelect ? documentType : initialType,
      notes: showNotes ? notes.trim() : '',
    });

    if (result === false) return;
    handleResetAndClose();
  };

  const modalTitle = (
    <span className="inline-flex items-center gap-2.5 min-w-0">
      <span className="p-1.5 bg-semantic-actionPrimary/10 text-semantic-actionPrimary rounded-xl border border-semantic-actionPrimary/20 shrink-0 inline-flex">
        <UploadCloud className="w-4 h-4" />
      </span>
      <span className="truncate">
        {titleText || t('documents.upload_title', 'رفع ملف جديد')}
      </span>
    </span>
  );

  return (
    <Modal
      open={isOpen}
      onClose={handleResetAndClose}
      closeOnBackdropClick={!isLoading}
      title={modalTitle}
      className="max-w-lg"
    >
      <div dir={resolvedDir} className="space-y-5 font-cairo">
        <form onSubmit={handleSubmit} className="space-y-5">
          {showTypeSelect && (
            <div className="space-y-1.5 relative z-20">
              <label className="block text-xs font-medium text-semantic-textSecondary">
                {t('documents.type_label', 'نوع المستند')}{' '}
                <span className="text-semantic-actionPrimary">*</span>
              </label>
              <Select
                value={documentType}
                onChange={(val) => {
                  setDocumentType(String(val));
                  if (error) setError(null);
                }}
                options={resolvedOptions}
                placeholder={t('documents.type_label', 'نوع المستند')}
                t={t}
              />
            </div>
          )}

          <div className="space-y-1.5 relative z-10">
            <label className="block text-xs font-medium text-semantic-textSecondary">
              {t('documents.file_label', 'الملف')}{' '}
              <span className="text-semantic-actionPrimary">*</span>
            </label>

            <input
              ref={fileInputRef}
              type="file"
              onChange={handleFileChange}
              className="hidden"
              accept={accept}
            />

            <div
              onClick={() => !isLoading && fileInputRef.current?.click()}
              className={`relative border-2 border-dashed rounded-xl p-5 text-center cursor-pointer transition-all ${
                selectedFile
                  ? 'border-semantic-success/50 bg-semantic-success/5'
                  : 'border-semantic-borderInput hover:border-semantic-actionPrimary/50 bg-semantic-surfaceInput/50 hover:bg-semantic-surfaceInput'
              }`}
            >
              {selectedFile ? (
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <CheckCircle2 className="w-6 h-6 text-semantic-success shrink-0" />
                    <div className="text-start overflow-hidden">
                      <p className="text-sm font-medium text-semantic-textPrimary truncate m-0">
                        {selectedFile.name}
                      </p>
                      <p className="text-xs text-semantic-textSecondary m-0">
                        {(selectedFile.size / (1024 * 1024)).toFixed(2)} MB
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        fileInputRef.current?.click();
                      }}
                      disabled={isLoading}
                      className="p-1.5 text-semantic-textSecondary hover:text-semantic-actionPrimary hover:bg-semantic-surfaceInput rounded-lg transition-colors cursor-pointer"
                      title={t('common.change', 'تغيير')}
                    >
                      <RefreshCw className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={handleRemoveFile}
                      disabled={isLoading}
                      className="p-1.5 text-semantic-textSecondary hover:text-semantic-danger hover:bg-semantic-surfaceInput rounded-lg transition-colors cursor-pointer"
                      title={t('common.remove', 'إلغاء')}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-2 pointer-events-none">
                  <UploadCloud className="w-8 h-8 text-semantic-actionPrimary mx-auto" />
                  <p className="text-sm font-medium text-semantic-textPrimary m-0">
                    {t('documents.drag_drop_text', 'انقر هنا لاختيار ملف من جهازك')}
                  </p>
                  <p className="text-xs text-semantic-textSecondary m-0">
                    PDF, Word, Excel, CSV, TXT, Audio, Video, Images (MAX.{' '}
                    {maxSizeMb}MB)
                  </p>
                </div>
              )}
            </div>
          </div>

          {error && (
            <div className="flex items-center gap-2 p-3 bg-semantic-danger/10 border border-semantic-danger/20 rounded-xl text-semantic-danger text-xs">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {showNotes && (
            <div className="space-y-1.5 relative z-10">
              <label className="block text-xs font-medium text-semantic-textSecondary">
                {t('documents.notes_label', 'ملاحظات')}{' '}
                {showTypeSelect &&
                  requireNotesOnOther &&
                  documentType === 'other' && (
                    <span className="text-semantic-actionPrimary">*</span>
                  )}
              </label>
              <textarea
                value={notes}
                onChange={(e) => {
                  setNotes(e.target.value);
                  if (error) setError(null);
                }}
                placeholder={t(
                  'documents.notes_placeholder',
                  'تفاصيل أو ملاحظات إضافية...'
                )}
                rows={3}
                disabled={isLoading}
                className="w-full bg-semantic-surfaceInput border border-semantic-borderInput text-semantic-textPrimary placeholder-semantic-textSecondary text-sm rounded-xl p-3 focus:outline-none focus:border-semantic-actionPrimary transition-colors resize-none disabled:opacity-50"
              />
            </div>
          )}

          <div className="flex items-center justify-end gap-3 pt-2 relative z-10">
            <Btn
              type="button"
              variant="ghost"
              onClick={handleResetAndClose}
              disabled={isLoading}
            >
              {t('common.cancel', 'إلغاء')}
            </Btn>
            <Btn
              type="submit"
              variant="primary"
              loading={isLoading}
              disabled={isLoading || !selectedFile}
            >
              {submitText || t('common.upload', 'رفع')}
            </Btn>
          </div>
        </form>
      </div>
    </Modal>
  );
};

export default DocumentUploadModal;
