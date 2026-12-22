import React, { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import {
  FileText,
  ExternalLink,
  Volume2,
  Video,
  BookOpen,
  Download,
} from 'lucide-react';
import Card from '@/components/UI/Card';
import Btn from '@/components/UI/Btn';
import Badge from '@/components/UI/Badge';

const formatFileSize = (bytes) => {
  const num = Number(bytes);
  if (!Number.isFinite(num) || num <= 0) return '';
  const sizeInMb = num / (1024 * 1024);
  if (sizeInMb >= 1) {
    return `${sizeInMb.toFixed(1)} MB`;
  }
  const sizeInKb = Math.max(1, Math.round(num / 1024));
  return `${sizeInKb} KB`;
};

const detectMediaKind = (mimeType = '', fileName = '') => {
  const mime = String(mimeType || '').toLowerCase();
  const name = String(fileName || '').toLowerCase();

  if (mime.startsWith('audio/') || /\.(mp3|wav|ogg|m4a|aac)(\?.*)?$/i.test(name)) {
    return 'audio';
  }
  if (mime.startsWith('video/') || /\.(mp4|webm|mov|ogg)(\?.*)?$/i.test(name)) {
    return 'video';
  }
  if (mime === 'application/pdf' || /\.pdf(\?.*)?$/i.test(name)) {
    return 'pdf';
  }
  return 'doc';
};

export default function CurriculumFileCard({
  curriculum,
  openingFile = false,
  downloadingFile = false,
  onOpenFile,
  onDownloadFile,
  dir = 'rtl',
}) {
  const { t } = useTranslation();

  if (!curriculum) return null;

  const fileObj = curriculum.file || null;
  const fileName =
    fileObj?.file_name ||
    t('curriculum.file.defaultName', 'ملف المنهج المرفق');
  const scopeLabel =
    (curriculum.curriculum_scope || 'academy_private') === 'academy_general'
      ? t('curriculum.scopes.general', 'مرجع عام للأكاديمية')
      : t('curriculum.scopes.private', 'خاص بالأكاديمية');

  const sizeLabel = formatFileSize(fileObj?.file_size);
  const mediaKind = useMemo(
    () => detectMediaKind(fileObj?.mime_type, fileName),
    [fileObj?.mime_type, fileName]
  );

  const MediaIcon =
    mediaKind === 'audio'
      ? Volume2
      : mediaKind === 'video'
      ? Video
      : mediaKind === 'pdf'
      ? BookOpen
      : FileText;

  const actionLabel = openingFile
    ? t('curriculum.file.opening', 'جاري التحضير...')
    : mediaKind === 'audio'
    ? t('curriculum.file.listen', 'استماع')
    : mediaKind === 'video'
    ? t('curriculum.file.watch', 'مشاهدة')
    : t('curriculum.file.browse', 'تصفح المنهج');

  const hasDownloadAction = Boolean(onDownloadFile || fileObj?.file_url);

  const handleDownloadClick = () => {
    if (onDownloadFile) {
      onDownloadFile(curriculum);
      return;
    }
    if (fileObj?.file_url) {
      const link = document.createElement('a');
      link.href = fileObj.file_url;
      link.download = fileName;
      link.rel = 'noopener noreferrer';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  };

  return (
    <Card
      dir={dir}
      className="w-full min-w-0 font-cairo text-semantic-textPrimary p-3.5 sm:p-4"
    >
      <div className="space-y-3 min-w-0">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 min-w-0">
          <div className="flex items-start sm:items-center gap-3 min-w-0 flex-1">
            <div className="p-2.5 rounded-xl bg-semantic-surfaceInput border border-semantic-borderCard text-semantic-actionPrimary shrink-0">
              <MediaIcon className="w-5 h-5" />
            </div>

            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-bold text-sm sm:text-base text-semantic-textPrimary m-0 break-words">
                  {curriculum.displayTitle}
                </h3>
                <Badge
                  color="var(--color-action-primary)"
                  className="whitespace-nowrap text-[11px]"
                >
                  {scopeLabel}
                </Badge>
              </div>

              <p className="text-xs text-semantic-textSecondary m-0 break-words">
                {fileName}
                {sizeLabel ? ` • ${sizeLabel}` : ''}
              </p>
            </div>
          </div>

          {onOpenFile && (
            <Btn
              type="button"
              variant="primary"
              size="sm"
              disabled={openingFile || !fileObj}
              onClick={onOpenFile}
              startIcon={<ExternalLink className="w-4 h-4 shrink-0" />}
              className="w-full sm:w-auto justify-center whitespace-nowrap shrink-0"
            >
              {actionLabel}
            </Btn>
          )}
        </div>

        {hasDownloadAction && (
          <div className="border-t border-semantic-borderInput/50 pt-2.5 flex items-center justify-between gap-2">
            <span className="text-[11px] text-semantic-textMuted truncate">
              {t('curriculum.file.offlineHint', 'النسخة الاحتياطية للمطالعة دون اتصال')}
            </span>
            <Btn
              type="button"
              variant="secondary"
              size="sm"
              disabled={downloadingFile || !fileObj}
              onClick={handleDownloadClick}
              startIcon={<Download className="w-3.5 h-3.5 shrink-0" />}
              className="w-auto justify-center whitespace-nowrap shrink-0"
            >
              {downloadingFile
                ? t('curriculum.file.downloading', 'جاري التحميل...')
                : t('common.download_file', 'تحميل الملف')}
            </Btn>
          </div>
        )}
      </div>
    </Card>
  );
}
