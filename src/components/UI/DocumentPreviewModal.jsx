import React, { useState, useEffect, useRef } from 'react';
import {
  FileText,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  ExternalLink,
  Download,
  Volume2,
  Video,
  Play,
  Pause,
  RotateCcw as RewindIcon,
  RotateCw as ForwardIcon,
} from 'lucide-react';
import Modal from './Modal';

const IMAGE_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'image/heic',
  'image/heif',
];

const AUDIO_MIME_TYPES = [
  'audio/mpeg',
  'audio/mp3',
  'audio/wav',
  'audio/ogg',
  'audio/mp4',
  'audio/aac',
  'audio/webm',
];

const VIDEO_MIME_TYPES = [
  'video/mp4',
  'video/webm',
  'video/ogg',
  'video/quicktime',
];

const isImage = (mime, url) => {
  const normalizedMime = mime?.toLowerCase().trim();
  if (normalizedMime && IMAGE_MIME_TYPES.includes(normalizedMime)) return true;
  if (normalizedMime?.startsWith('image/')) return true;
  if (!url) return false;
  return /\.(jpg|jpeg|png|webp|gif|heic|heif)(\?.*)?$/i.test(url);
};

const isAudio = (mime, url) => {
  const normalizedMime = mime?.toLowerCase().trim();
  if (normalizedMime && AUDIO_MIME_TYPES.includes(normalizedMime)) return true;
  if (normalizedMime?.startsWith('audio/')) return true;
  if (!url) return false;
  return /\.(mp3|wav|ogg|m4a|aac|webm)(\?.*)?$/i.test(url);
};

const isVideo = (mime, url) => {
  const normalizedMime = mime?.toLowerCase().trim();
  if (normalizedMime && VIDEO_MIME_TYPES.includes(normalizedMime)) return true;
  if (normalizedMime?.startsWith('video/')) return true;
  if (!url) return false;
  return /\.(mp4|webm|ogg|mov)(\?.*)?$/i.test(url);
};

const isPdf = (mime, url) => {
  const normalizedMime = mime?.toLowerCase().trim();
  if (normalizedMime === 'application/pdf') return true;
  if (!url) return false;
  return /\.pdf(\?.*)?$/i.test(url);
};

const DocumentPreviewModal = ({
  previewDoc,
  onClose,
  zoomScale: externalZoom,
  setZoomScale: externalSetZoom,
  t = (key, fallback) => fallback || key,
  dir = 'rtl',
}) => {
  const [internalZoom, setInternalZoom] = useState(1);
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const audioRef = useRef(null);

  const zoomScale = externalZoom !== undefined ? externalZoom : internalZoom;
  const setZoomScale = externalSetZoom || setInternalZoom;

  useEffect(() => {
    setZoomScale(1);
    setIsPlayingAudio(false);
  }, [previewDoc?.file_url, setZoomScale]);

  if (!previewDoc) return null;

  const fileUrl = previewDoc.file_url || previewDoc.signedUrl || '';
  const fileName =
    previewDoc.file_name || t('curriculum.file.defaultName', 'ملف المنهج المرفق');
  const mimeType = previewDoc.mime_type || '';

  const fileSizeLabel = (() => {
    const bytes = Number(previewDoc?.file_size);
    if (!Number.isFinite(bytes) || bytes <= 0) return '';
    const mb = bytes / (1024 * 1024);
    return mb >= 1 ? `${mb.toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`;
  })();

  const fileExtLabel = (() => {
    const fromName = String(fileName || '').split('.').pop();
    if (fromName && fromName !== fileName) return fromName.toUpperCase();
    const fromMime = String(mimeType || '').split('/').pop();
    return fromMime ? fromMime.toUpperCase() : '';
  })();

  const showImage = isImage(mimeType, fileUrl);
  const showAudio = !showImage && isAudio(mimeType, fileUrl);
  const showVideo = !showImage && !showAudio && isVideo(mimeType, fileUrl);
  const showPdf = !showImage && !showAudio && !showVideo && isPdf(mimeType, fileUrl);

  const toggleAudioPlay = () => {
    const el = audioRef.current;
    if (!el) return;
    if (el.paused) {
      el.play().catch(() => {});
    } else {
      el.pause();
    }
  };

  const seekAudio = (deltaSeconds) => {
    const el = audioRef.current;
    if (!el) return;
    const duration = Number.isFinite(el.duration) ? el.duration : Infinity;
    el.currentTime = Math.max(0, Math.min(duration, (el.currentTime || 0) + deltaSeconds));
  };

  const headerTitle = (
    <span className="inline-flex items-center gap-2 min-w-0" title={fileName}>
      {showAudio ? (
        <Volume2 className="w-4 h-4 text-semantic-actionPrimary shrink-0" />
      ) : showVideo ? (
        <Video className="w-4 h-4 text-semantic-actionPrimary shrink-0" />
      ) : (
        <FileText className="w-4 h-4 text-semantic-actionPrimary shrink-0" />
      )}
      <span className="truncate">{fileName}</span>
    </span>
  );

  return (
    <Modal
      open={Boolean(previewDoc)}
      onClose={onClose}
      title={headerTitle}
      className="max-w-5xl h-[90vh] !p-0"
    >
      <div dir={dir} className="flex flex-col flex-1 min-h-0 overflow-hidden font-cairo">
        <div className="flex items-center justify-end px-3 py-2 border-b border-semantic-borderCard bg-semantic-surfaceCard shrink-0 gap-1.5 flex-wrap">
          {(fileExtLabel || fileSizeLabel) && (
            <span className="me-auto text-[11px] text-semantic-textSecondary truncate">
              {[fileExtLabel, fileSizeLabel].filter(Boolean).join(' • ')}
            </span>
          )}

          {showImage && (
            <div className="flex items-center bg-semantic-surfaceInput rounded-lg p-0.5 border border-semantic-borderInput gap-0.5 me-1">
              <button
                type="button"
                onClick={() => setZoomScale((prev) => Math.min(prev + 0.25, 3))}
                className="p-1.5 text-semantic-textSecondary hover:text-semantic-textPrimary hover:bg-semantic-borderInput/30 rounded-md transition-colors cursor-pointer"
                title={t('common.zoom_in', 'تكبير')}
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setZoomScale((prev) => Math.max(prev - 0.25, 0.5))}
                className="p-1.5 text-semantic-textSecondary hover:text-semantic-textPrimary hover:bg-semantic-borderInput/30 rounded-md transition-colors cursor-pointer"
                title={t('common.zoom_out', 'تصغير')}
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setZoomScale(1)}
                className="p-1.5 text-semantic-textSecondary hover:text-semantic-textPrimary hover:bg-semantic-borderInput/30 rounded-md transition-colors cursor-pointer"
                title={t('common.reset_zoom', 'إعادة ضبط')}
              >
                <RotateCcw className="w-3 h-3" />
              </button>
            </div>
          )}

          {fileUrl && (
            <>
              <a
                href={fileUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="p-1.5 text-semantic-textSecondary hover:text-semantic-textPrimary bg-semantic-surfaceInput hover:bg-semantic-borderInput/50 rounded-lg transition-colors flex items-center justify-center border border-semantic-borderCard"
                title={t('common.open_external', 'فتح في نافذة جديدة')}
              >
                <ExternalLink className="w-4 h-4" />
              </a>

              <a
                href={fileUrl}
                download={fileName}
                className="px-2.5 py-1.5 text-xs font-bold text-semantic-textSecondary hover:text-semantic-textPrimary bg-semantic-surfaceInput hover:bg-semantic-borderInput/50 rounded-lg transition-colors inline-flex items-center gap-1.5 border border-semantic-borderCard"
                title={t('common.download', 'تحميل')}
              >
                <Download className="w-3.5 h-3.5" />
                <span>{t('common.download', 'تحميل')}</span>
              </a>
            </>
          )}
        </div>

        <div className="flex-1 bg-semantic-bgPage/80 p-3 sm:p-4 overflow-auto overscroll-contain flex items-center justify-center">
          {showImage ? (
            <div className="w-full h-full flex items-center justify-center overflow-auto p-2">
              <img
                src={fileUrl}
                alt={fileName}
                style={{
                  transform: `scale(${zoomScale})`,
                  transition: 'transform 0.15s ease-in-out',
                }}
                className="max-w-full max-h-full object-contain rounded-xl shadow-main origin-center"
              />
            </div>
          ) : showAudio ? (
            <div className="w-full max-w-xl bg-semantic-surfaceCard border border-semantic-borderCard rounded-2xl p-5 sm:p-6 space-y-4 shadow-main text-center">
              <div className="w-12 h-12 rounded-2xl bg-semantic-surfaceInput border border-semantic-borderCard flex items-center justify-center mx-auto text-semantic-actionPrimary">
                <Volume2 className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <p className="text-sm font-bold text-semantic-textPrimary m-0 truncate">
                  {fileName}
                </p>
                <p className="text-xs text-semantic-textSecondary m-0">
                  {t('curriculum.viewer.audioHint', 'استمع للمادة الصوتية مباشرة داخل الصفحة')}
                </p>
              </div>

              <div className="flex items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={() => seekAudio(-10)}
                  className="px-3 py-2 rounded-xl bg-semantic-surfaceInput border border-semantic-borderCard text-semantic-textPrimary text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                  title={t('curriculum.viewer.rewind10', 'رجوع 10 ثوانٍ')}
                >
                  <RewindIcon className="w-4 h-4" />
                  <span>-10s</span>
                </button>

                <button
                  type="button"
                  onClick={toggleAudioPlay}
                  className="px-4 py-2 rounded-xl bg-semantic-actionPrimary text-semantic-textPrimary text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  {isPlayingAudio ? (
                    <>
                      <Pause className="w-4 h-4" />
                      <span>{t('common.pause', 'إيقاف')}</span>
                    </>
                  ) : (
                    <>
                      <Play className="w-4 h-4" />
                      <span>{t('common.play', 'تشغيل')}</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => seekAudio(10)}
                  className="px-3 py-2 rounded-xl bg-semantic-surfaceInput border border-semantic-borderCard text-semantic-textPrimary text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                  title={t('curriculum.viewer.forward10', 'تقديم 10 ثوانٍ')}
                >
                  <span>+10s</span>
                  <ForwardIcon className="w-4 h-4" />
                </button>
              </div>

              <audio
                ref={audioRef}
                key={fileUrl}
                src={fileUrl}
                controls
                preload="metadata"
                onPlay={() => setIsPlayingAudio(true)}
                onPause={() => setIsPlayingAudio(false)}
                onEnded={() => setIsPlayingAudio(false)}
                className="w-full"
              />
            </div>
          ) : showVideo ? (
            <div className="w-full max-w-4xl flex items-center justify-center">
              <video
                key={fileUrl}
                src={fileUrl}
                controls
                autoPlay
                playsInline
                preload="metadata"
                className="w-full max-h-[75vh] rounded-xl bg-semantic-bgPage shadow-main"
              />
            </div>
          ) : showPdf ? (
            <iframe
              key={fileUrl}
              src={fileUrl}
              title={fileName}
              className="w-full h-full rounded-xl border border-semantic-borderCard bg-semantic-textPrimary"
            />
          ) : (
            <div className="text-center space-y-4 p-6 bg-semantic-surfaceCard border border-semantic-borderCard rounded-2xl max-w-sm mx-auto shadow-main">
              <FileText className="w-14 h-14 text-semantic-textSecondary mx-auto" />
              <p className="text-sm text-semantic-textSecondary m-0">
                {t(
                  'documents.cannot_preview',
                  'لا يمكن معاينة هذا النوع من الملفات مباشرة.'
                )}
              </p>
              {fileUrl && (
                <a
                  href={fileUrl}
                  download={fileName}
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-semantic-actionPrimary text-semantic-textPrimary font-bold rounded-xl text-xs shadow-main transition-all"
                >
                  <Download className="w-4 h-4" />
                  <span>{t('common.download_file', 'تحميل الملف')}</span>
                </a>
              )}
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
};

export default DocumentPreviewModal;
