import React, { useEffect, useState } from 'react';
import ReactDom from 'react-dom';
import {
  Trash2, Archive, ArchiveRestore,
  HelpCircle, X, Loader2
} from 'lucide-react';

const VARIANT_CONFIG = {
  danger: {
    Icon: Trash2,
    iconClass: 'text-semantic-danger',
    iconWrapClass: 'bg-semantic-danger/15 border-semantic-danger/30',
    btnClass: 'bg-semantic-danger text-semantic-textPrimary',
    defaultTitleKey: 'confirmModal.dangerTitle',
    defaultTitle: 'تأكيد الحذف',
    defaultConfirmKey: 'common.delete',
    defaultConfirmText: 'حذف',
  },
  'secure-delete': {
    Icon: Trash2,
    iconClass: 'text-semantic-danger',
    iconWrapClass: 'bg-semantic-danger/15 border-semantic-danger/30',
    btnClass: 'bg-semantic-danger text-semantic-textPrimary',
    defaultTitleKey: 'confirmModal.dangerTitle',
    defaultTitle: 'تأكيد الحذف',
    defaultConfirmKey: 'common.delete',
    defaultConfirmText: 'حذف',
  },
  info: {
    Icon: ArchiveRestore,
    iconClass: 'text-semantic-success',
    iconWrapClass: 'bg-semantic-success/15 border-semantic-success/30',
    btnClass: 'bg-semantic-success text-semantic-textPrimary',
    defaultTitleKey: 'confirmModal.restoreTitle',
    defaultTitle: 'تأكيد الاستعادة',
    defaultConfirmKey: 'common.restore',
    defaultConfirmText: 'استعادة',
  },
  alert: {
    Icon: HelpCircle,
    iconClass: 'text-semantic-actionPrimary',
    iconWrapClass: 'bg-semantic-actionPrimary/15 border-semantic-actionPrimary/30',
    btnClass: 'bg-semantic-actionPrimary text-semantic-textPrimary',
    defaultTitleKey: 'confirmModal.alertTitle',
    defaultTitle: 'تنبيه',
    defaultConfirmKey: 'common.ok',
    defaultConfirmText: 'حسناً',
  },
  prompt: {
    Icon: HelpCircle,
    iconClass: 'text-semantic-actionPrimary',
    iconWrapClass: 'bg-semantic-actionPrimary/15 border-semantic-actionPrimary/30',
    btnClass: 'bg-semantic-actionPrimary text-semantic-textPrimary',
    defaultTitleKey: 'confirmModal.promptTitle',
    defaultTitle: 'إدخال التفاصيل',
    defaultConfirmKey: 'common.send',
    defaultConfirmText: 'إرسال',
  },
  warning: {
    Icon: Archive,
    iconClass: 'text-semantic-actionPrimary',
    iconWrapClass: 'bg-semantic-actionPrimary/15 border-semantic-actionPrimary/30',
    btnClass: 'bg-semantic-actionPrimary text-semantic-textPrimary',
    defaultTitleKey: 'confirmModal.warningTitle',
    defaultTitle: 'تأكيد الإجراء',
    defaultConfirmKey: 'common.confirm',
    defaultConfirmText: 'تأكيد',
  },
};

const ConfirmModal = ({
  isOpen,
  onClose,
  onConfirm,
  title,
  message,
  confirmText,
  cancelText,
  variant = 'warning',
  isLoading = false,
  promptPlaceholder = '',
  requiredConfirmWord = '',
  t = (key, fallback) => fallback,
  lang = 'ar',
  isArabic = true,
  children,
}) => {
  const cleanLang = (lang || 'ar').toLowerCase().split('-')[0];
  const isRtl = isArabic !== undefined ? isArabic : ['ar', 'ur'].includes(cleanLang);

  const [inputValue, setInputValue] = useState('');

  useEffect(() => {
    if (isOpen) {
      setInputValue('');
    }
  }, [isOpen]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && isOpen && !isLoading) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isLoading, onClose]);

  if (!isOpen || typeof window === 'undefined') return null;

  const cfg = VARIANT_CONFIG[variant] || VARIANT_CONFIG.warning;
  const IconComponent = cfg.Icon;

  const isConfirmDisabled =
    isLoading ||
    (variant === 'secure-delete' &&
      requiredConfirmWord &&
      inputValue.trim() !== requiredConfirmWord.trim()) ||
    (variant === 'prompt' && !inputValue.trim());

  const handleConfirmClick = () => {
    if (isConfirmDisabled) return;
    if (variant === 'prompt') {
      onConfirm(inputValue);
    } else {
      onConfirm();
    }
  };

  return ReactDom.createPortal(
    <div
      dir={isRtl ? 'rtl' : 'ltr'}
      role="dialog"
      aria-modal="true"
      onClick={(e) => e.target === e.currentTarget && !isLoading && onClose()}
      className="fixed inset-0 z-[99999] flex items-center justify-center p-4 bg-semantic-bgPage/80 backdrop-blur-sm"
    >
      <div className="relative w-full max-w-[440px] rounded-[20px] p-6 bg-semantic-surfaceCard border border-semantic-borderInput shadow-main text-start text-semantic-textPrimary">
        <button
          type="button"
          onClick={onClose}
          disabled={isLoading}
          aria-label={t('common.close', 'إغلاق')}
          className={`absolute top-4 ${isRtl ? 'left-4' : 'right-4'} bg-transparent border-0 text-semantic-textSecondary hover:text-semantic-textPrimary cursor-pointer min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl`}
        >
          <X size={20} />
        </button>

        <div className="flex items-start gap-4 mb-5">
          <div
            className={`p-3 rounded-2xl border flex items-center justify-center shrink-0 ${cfg.iconWrapClass}`}
          >
            <IconComponent size={22} className={cfg.iconClass} />
          </div>
          <div className={`flex-1 ${isRtl ? 'pl-8' : 'pr-8'}`}>
            <h3 className="m-0 text-base font-bold text-semantic-textPrimary">
              {title || t(cfg.defaultTitleKey, cfg.defaultTitle)}
            </h3>
            <p className="mt-1.5 mb-0 text-xs text-semantic-textSecondary leading-relaxed">
              {message || t('confirmModal.defaultMessage', 'هل أنت متأكد من الاستمرار في هذا الإجراء؟')}
            </p>
          </div>
        </div>

        {variant === 'prompt' && (
          <div className="mb-4">
            <input
              type="text"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              placeholder={promptPlaceholder || t('common.typeHere', 'اكتب هنا...')}
              className="w-full px-3.5 py-2.5 rounded-xl text-xs border border-semantic-borderInput bg-semantic-surfaceInput text-semantic-textPrimary outline-none focus:border-semantic-actionPrimary"
            />
          </div>
        )}

        {variant === 'secure-delete' && requiredConfirmWord && (
          <div className="mb-4">
            <p className="text-xs text-semantic-textSecondary mb-1.5">
              {t('confirmModal.typeWordToConfirm', 'اكتب كلمة')}{' '}
              <strong className="text-semantic-danger">"{requiredConfirmWord}"</strong>{' '}
              {t('confirmModal.toConfirm', 'لتأكيد الإجراء:')}
            </p>
            <input
              type="text"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl text-xs border border-semantic-borderInput bg-semantic-surfaceInput text-semantic-textPrimary outline-none focus:border-semantic-actionPrimary"
            />
          </div>
        )}

        {children && <div className="mb-4">{children}</div>}

        <div className="flex items-center gap-3 mt-5">
          {variant !== 'alert' && (
            <button
              type="button"
              onClick={onClose}
              disabled={isLoading}
              className="flex-1 px-4 py-2.5 rounded-xl text-xs font-bold border border-semantic-borderInput bg-transparent text-semantic-textPrimary cursor-pointer min-h-[44px] flex items-center justify-center"
            >
              {cancelText || t('common.cancel', 'إلغاء')}
            </button>
          )}

          <button
            type="button"
            onClick={handleConfirmClick}
            disabled={isConfirmDisabled}
            className={`flex-1 px-4 py-2.5 rounded-xl text-xs font-bold border-0 min-h-[44px] flex items-center justify-center gap-2 transition-opacity ${cfg.btnClass} ${
              isConfirmDisabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'
            }`}
          >
            {isLoading ? (
              <Loader2 size={18} className="animate-spin" />
            ) : (
              confirmText || t(cfg.defaultConfirmKey, cfg.defaultConfirmText)
            )}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
};

export default ConfirmModal;
