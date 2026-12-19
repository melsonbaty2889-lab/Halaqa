/* src/components/UI/Select.jsx */
import React, { useState, useRef, useEffect, useCallback, forwardRef, useId, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import { Search, X, Check, ChevronDown } from 'lucide-react';

const RTL_LANGUAGES = ['ar', 'ur'];

const selectRegistry = new Map();

const closeOtherSelects = (currentId) => {
  selectRegistry.forEach((closeFn, id) => {
    if (id !== currentId) closeFn();
  });
};

export const Select = forwardRef(({
  label,
  value,
  onChange,
  options = [],
  placeholder,
  searchPlaceholder,
  noOptionsMessage,
  errorText = '',
  error = null,
  searchable = true,
  disabled = false,
  className = '',
  style = {},
  id: customId,
  title,
  dir: customDir,
  t: customT,
  ...props
}, ref) => {
  const { t: i18nT, i18n } = useTranslation();
  const t = customT || i18nT;
  const currentLang = String(i18n?.language || 'ar').toLowerCase();

  const resolvedRtl =
    typeof i18n?.dir === 'function'
      ? i18n.dir(currentLang) === 'rtl'
      : RTL_LANGUAGES.some((lang) => currentLang.startsWith(lang));
  const dir = customDir || (resolvedRtl ? 'rtl' : 'ltr');

  const resolvedPlaceholder = placeholder ?? t('common.select', 'اختر...');
  const resolvedSearchPlaceholder = searchPlaceholder ?? t('common.search', 'بحث...');
  const resolvedNoOptionsMessage = noOptionsMessage ?? t('common.noOptions', 'لا توجد خيارات متاحة');
  const resolvedSheetTitle = title || label || resolvedPlaceholder || t('common.selectOption', 'اختر خياراً');

  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [coords, setCoords] = useState({ top: 0, left: 0, width: 0, openUpward: false });
  const [isMobile, setIsMobile] = useState(false);

  const triggerRef = useRef(null);
  const autoId = useId();
  const selectId = customId || autoId;
  const displayError = errorText || error;

  const safeValue = value !== undefined && value !== null ? String(value) : '';
  const selectedOption = options.find((o) => o && o.value !== undefined && String(o.value) === safeValue);

  useEffect(() => {
    const closeMe = () => setIsOpen(false);
    selectRegistry.set(selectId, closeMe);
    return () => selectRegistry.delete(selectId);
  }, [selectId]);

  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 640);
    };
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setIsOpen(false);
        setSearchTerm('');
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen]);

  const updatePosition = useCallback(() => {
    if (triggerRef.current) {
      const rect = triggerRef.current.getBoundingClientRect();
      const minWidth = 220;
      const computedWidth = Math.max(rect.width, minWidth);

      let leftPos = rect.left;
      if (leftPos + computedWidth > window.innerWidth) {
        leftPos = window.innerWidth - computedWidth - 12;
      }
      if (leftPos < 12) leftPos = 12;

      const spaceBelow = window.innerHeight - rect.bottom;
      const openUpward = spaceBelow < 220 && rect.top > 220;

      setCoords({
        top: openUpward ? rect.top - 8 : rect.bottom + 4,
        left: leftPos,
        width: computedWidth,
        openUpward,
      });
    }
  }, []);

  useEffect(() => {
    if (isOpen && !isMobile) {
      updatePosition();
      window.addEventListener('scroll', updatePosition, true);
      window.addEventListener('resize', updatePosition);
      return () => {
        window.removeEventListener('scroll', updatePosition, true);
        window.removeEventListener('resize', updatePosition);
      };
    }
  }, [isOpen, isMobile, updatePosition]);

  useEffect(() => {
    if (isOpen && isMobile) {
      const body = document.body;
      const html = document.documentElement;
      const prevBodyOverflow = body.style.overflow;
      const prevBodyOverscroll = body.style.overscrollBehavior;
      const prevHtmlOverflow = html.style.overflow;
      const prevHtmlOverscroll = html.style.overscrollBehavior;

      body.style.overflow = 'hidden';
      body.style.overscrollBehavior = 'none';
      html.style.overflow = 'hidden';
      html.style.overscrollBehavior = 'none';

      return () => {
        body.style.overflow = prevBodyOverflow;
        body.style.overscrollBehavior = prevBodyOverscroll;
        html.style.overflow = prevHtmlOverflow;
        html.style.overscrollBehavior = prevHtmlOverscroll;
      };
    }
  }, [isOpen, isMobile]);

  const filteredOptions = useMemo(() => {
    if (!searchTerm.trim()) return options;
    const query = searchTerm.toLowerCase().trim();
    return options.filter((opt) => {
      const labelMatch = String(opt?.label || '').toLowerCase().includes(query);
      const subLabelMatch = String(opt?.subLabel || '').toLowerCase().includes(query);
      const valueMatch = String(opt?.value || '').toLowerCase().includes(query);
      return labelMatch || subLabelMatch || valueMatch;
    });
  }, [options, searchTerm]);

  const shouldShowSearch = searchable && options.length > 5;

  const handleToggle = useCallback(() => {
    if (disabled) return;
    if (!isOpen) {
      updatePosition();
      closeOtherSelects(selectId);
    }
    setSearchTerm('');
    setIsOpen((prev) => !prev);
  }, [isOpen, disabled, updatePosition, selectId]);

  const handleOptionSelect = (optionValue) => {
    if (typeof onChange === 'function') {
      onChange(optionValue);
    }
    setIsOpen(false);
    setSearchTerm('');
  };

  const triggerBorderClass = displayError
    ? 'border-semantic-danger'
    : isOpen
      ? 'border-semantic-actionPrimary ring-2 ring-semantic-actionPrimary/30'
      : 'border-semantic-borderInput';

  return (
    <div className="w-full box-border relative" dir={dir}>
      {label && (
        <label
          htmlFor={selectId}
          className={`text-xs mb-1.5 block font-semibold text-start transition-colors ${
            displayError
              ? 'text-semantic-danger'
              : isOpen
                ? 'text-semantic-actionPrimary'
                : 'text-semantic-textSecondary'
          }`}
        >
          {label}
        </label>
      )}

      <button
        ref={(node) => {
          triggerRef.current = node;
          if (typeof ref === 'function') ref(node);
          else if (ref) ref.current = node;
        }}
        id={selectId}
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        onClick={handleToggle}
        style={style}
        className={`ui-select w-full min-h-[42px] bg-semantic-surfaceInput border ${triggerBorderClass} rounded-[10px] px-3 py-2 font-cairo text-sm flex justify-between items-center text-start transition-all ${
          selectedOption ? 'text-semantic-textPrimary' : 'text-semantic-textSecondary'
        } ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'} ${className}`}
        {...props}
      >
        <span className="overflow-hidden text-ellipsis whitespace-nowrap text-start flex-1">
          {selectedOption?.label || resolvedPlaceholder}
        </span>
        <ChevronDown
          size={16}
          className={`shrink-0 ms-2 transition-transform duration-200 ${
            isOpen ? 'rotate-180 text-semantic-actionPrimary' : 'text-semantic-textSecondary'
          }`}
        />
      </button>

      {displayError && (
        <span role="alert" className="text-xs mt-1 block text-start text-semantic-danger">
          {displayError}
        </span>
      )}

      {isOpen && typeof window !== 'undefined' && createPortal(
        isMobile ? (
          <div
            className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-semantic-bgPage/80 backdrop-blur-sm overscroll-none"
            onClick={() => setIsOpen(false)}
            dir={dir}
          >
            <div
              className="w-full max-w-md rounded-2xl shadow-main overflow-hidden flex flex-col max-h-[75vh] border border-semantic-borderCard bg-semantic-surfaceCard text-semantic-textPrimary"
              onClick={(e) => e.stopPropagation()}
              dir={dir}
            >
              <div className="flex items-center justify-between px-4 py-3 border-b border-semantic-borderInput bg-semantic-surfaceInput/40 shrink-0">
                <h3 className="text-sm font-bold m-0 text-semantic-textPrimary text-start">
                  {resolvedSheetTitle}
                </h3>
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="p-1.5 rounded-lg text-semantic-textSecondary hover:bg-semantic-surfaceInput hover:text-semantic-textPrimary cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>

              {shouldShowSearch && (
                <div className="px-3 py-2.5 border-b border-semantic-borderInput shrink-0">
                  <div className="relative">
                    <input
                      type="text"
                      placeholder={resolvedSearchPlaceholder}
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="w-full py-2 px-9 border border-semantic-borderInput bg-semantic-surfaceInput text-semantic-textPrimary rounded-xl text-xs outline-none transition focus:border-semantic-actionPrimary text-start"
                    />
                    <Search size={14} className="absolute top-3 start-3 text-semantic-textSecondary" />
                  </div>
                </div>
              )}

              <div className="overflow-y-auto px-3 py-2.5 space-y-1.5 flex-1 min-h-0 overscroll-contain touch-pan-y">
                {filteredOptions.length === 0 ? (
                  <div className="p-6 text-center text-xs text-semantic-textSecondary">
                    {resolvedNoOptionsMessage}
                  </div>
                ) : (
                  filteredOptions.map((option, idx) => {
                    const isSelected = String(option.value) === safeValue;
                    return (
                      <button
                        key={`${String(option.value)}-${idx}`}
                        type="button"
                        onClick={() => handleOptionSelect(option.value)}
                        className={`w-full flex items-center justify-between gap-2 px-3.5 py-3 min-h-[44px] rounded-xl text-xs transition text-start cursor-pointer border ${
                          isSelected
                            ? 'bg-semantic-actionPrimary/15 text-semantic-actionPrimary font-bold border-semantic-actionPrimary/30'
                            : 'border-transparent text-semantic-textPrimary font-medium hover:bg-semantic-surfaceInput'
                        }`}
                        dir={dir}
                      >
                        <span className="text-start flex-1 break-words leading-snug">{option.label}</span>
                        {isSelected && <Check size={16} className="shrink-0 text-semantic-actionPrimary" />}
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        ) : (
          <>
            <div
              className="fixed inset-0 z-[9998]"
              onClick={() => setIsOpen(false)}
            />
            <div
              dir={dir}
              style={{
                position: 'fixed',
                ...(coords.openUpward
                  ? { bottom: `${window.innerHeight - coords.top}px` }
                  : { top: `${coords.top}px` }),
                left: coords.left,
                width: coords.width,
              }}
              className="z-[9999] rounded-xl py-1.5 max-h-[240px] flex flex-col bg-semantic-surfaceCard border border-semantic-borderInput shadow-main backdrop-blur-md text-start"
            >
              {shouldShowSearch && (
                <div className="px-2.5 py-1.5 border-b border-semantic-borderInput">
                  <input
                    type="text"
                    placeholder={resolvedSearchPlaceholder}
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    autoFocus
                    className="w-full px-2.5 py-1.5 text-xs rounded-md border border-semantic-borderInput bg-semantic-surfaceInput text-semantic-textPrimary outline-none text-start"
                  />
                </div>
              )}

              <ul
                role="listbox"
                className="m-0 py-1 px-0 list-none overflow-y-auto max-h-[180px] overscroll-contain text-start"
              >
                {filteredOptions.length === 0 ? (
                  <li className="px-3.5 py-3 text-xs text-semantic-textSecondary text-center">
                    {resolvedNoOptionsMessage}
                  </li>
                ) : (
                  filteredOptions.map((o, idx) => {
                    const isSelected = String(o.value) === safeValue;
                    return (
                      <li
                        key={`${String(o.value)}-${idx}`}
                        role="option"
                        aria-selected={isSelected}
                        onClick={() => handleOptionSelect(o.value)}
                        className={`px-3.5 py-2.5 min-h-[38px] text-sm cursor-pointer text-start transition-colors flex items-center justify-between ${
                          isSelected
                            ? 'text-semantic-actionPrimary bg-semantic-actionPrimary/15 font-bold'
                            : 'text-semantic-textPrimary bg-transparent font-normal hover:bg-semantic-surfaceInput'
                        }`}
                      >
                        <span className="text-start flex-1 overflow-hidden text-ellipsis">{o.label}</span>
                        {isSelected && <Check size={16} className="text-semantic-actionPrimary shrink-0 ms-2" />}
                      </li>
                    );
                  })
                )}
              </ul>
            </div>
          </>
        ),
        document.body
      )}
    </div>
  );
});

Select.displayName = 'Select';
export default Select;
