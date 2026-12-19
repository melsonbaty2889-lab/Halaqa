/* src/components/UI/Modal.jsx */
import React, { useEffect, useId, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import { X } from 'lucide-react';

let activeModalsCount = 0;
let originalBodyOverflow = '';
let originalBodyTouchAction = '';
const modalStack = [];

export const Modal = ({
  open,
  onClose,
  title,
  children,
  className = '',
  style = {},
  closeOnBackdropClick = true,
}) => {
  const { t, i18n } = useTranslation();
  const titleId = useId();
  const modalRef = useRef(null);
  const previousActiveElementRef = useRef(null);
  const modalIdRef = useRef(titleId);

  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!open) return;

    const currentModalId = modalIdRef.current;
    modalStack.push(currentModalId);

    if (typeof document !== 'undefined' && document.activeElement) {
      previousActiveElementRef.current = document.activeElement;
    }

    if (activeModalsCount === 0) {
      originalBodyOverflow = document.body.style.overflow;
      originalBodyTouchAction = document.body.style.touchAction;
      document.body.style.overflow = 'hidden';
      document.body.style.touchAction = 'none';
    }
    activeModalsCount++;

    const focusTimeout = setTimeout(() => {
      modalRef.current?.focus();
    }, 50);

    const handleKeyDown = (e) => {
      const isTopModal = modalStack[modalStack.length - 1] === currentModalId;
      if (!isTopModal) return;

      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onCloseRef.current?.();
        return;
      }

      if (e.key === 'Tab' && modalRef.current) {
        const focusableElements = modalRef.current.querySelectorAll(
          'a[href]:not([tabindex="-1"]), button:not([disabled]):not([tabindex="-1"]), textarea:not([disabled]):not([tabindex="-1"]), input:not([disabled]):not([tabindex="-1"]), select:not([disabled]):not([tabindex="-1"]), [tabindex]:not([tabindex="-1"])'
        );

        if (focusableElements.length === 0) {
          e.preventDefault();
          return;
        }

        const firstElement = focusableElements[0];
        const lastElement = focusableElements[focusableElements.length - 1];

        if (e.shiftKey) {
          if (document.activeElement === firstElement || document.activeElement === modalRef.current) {
            e.preventDefault();
            lastElement.focus();
          }
        } else if (document.activeElement === lastElement) {
          e.preventDefault();
          firstElement.focus();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);

    return () => {
      clearTimeout(focusTimeout);
      window.removeEventListener('keydown', handleKeyDown);

      const stackIndex = modalStack.indexOf(currentModalId);
      if (stackIndex !== -1) {
        modalStack.splice(stackIndex, 1);
      }

      activeModalsCount--;

      if (activeModalsCount <= 0) {
        activeModalsCount = 0;
        document.body.style.overflow = originalBodyOverflow;
        document.body.style.touchAction = originalBodyTouchAction;
      }

      const prevEl = previousActiveElementRef.current;
      if (prevEl && typeof prevEl.focus === 'function' && document.body.contains(prevEl)) {
        prevEl.focus();
      }
    };
  }, [open]);

  if (!open || typeof window === 'undefined') return null;

  const handleBackdropClick = (e) => {
    const isTopModal = modalStack[modalStack.length - 1] === modalIdRef.current;
    if (closeOnBackdropClick && isTopModal && e.target === e.currentTarget) {
      onCloseRef.current?.();
    }
  };

  const isRtl = i18n.dir ? i18n.dir() === 'rtl' : true;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby={title ? titleId : undefined}
      dir={isRtl ? 'rtl' : 'ltr'}
      onClick={handleBackdropClick}
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-semantic-bgPage/80 backdrop-blur-sm px-2 py-2.5 sm:px-3 sm:py-4 touch-none"
    >
      <div
        ref={modalRef}
        tabIndex={-1}
        style={style}
        className={`ui-modal outline-none w-[96vw] sm:w-[min(95vw,680px)] max-h-[92vh] sm:max-h-[88vh] flex flex-col overflow-hidden overscroll-contain touch-pan-y box-border rounded-[14px] sm:rounded-[18px] p-3.5 sm:px-[22px] sm:py-[20px] bg-semantic-surfaceCard border border-semantic-borderInput shadow-main text-start text-semantic-textPrimary ${className}`}
      >
        <div className="flex justify-between items-center gap-2 mb-2.5 sm:mb-3.5 shrink-0 pb-2 border-b border-semantic-borderInput">
          {title && (
            <h3
              id={titleId}
              className="font-bold text-semantic-actionPrimary text-base sm:text-lg m-0 leading-snug flex-1 min-w-0"
            >
              {title}
            </h3>
          )}
          <button
            type="button"
            onClick={() => onCloseRef.current?.()}
            aria-label={t('common.close', 'إغلاق')}
            className="bg-transparent border-0 text-semantic-textSecondary hover:text-semantic-textPrimary cursor-pointer p-1 leading-none inline-flex items-center justify-center rounded-md shrink-0"
          >
            <X size={20} />
          </button>
        </div>

        <div className="flex-1 min-h-0 flex flex-col overflow-y-auto overscroll-contain pe-0.5 sm:pe-1.5">
          {children}
        </div>
      </div>
    </div>,
    document.body
  );
};

export default Modal;
