/* src/components/UI/Input.jsx */
import React, { useState, forwardRef, useId } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { useTranslation } from 'react-i18next';

export const Input = forwardRef(({
  label,
  value,
  onChange,
  type = 'text',
  placeholder = '',
  as = 'input',
  className = '',
  style = {},
  id: customId,
  startIcon = null,
  endIcon = null,
  errorText = '',
  helperText = '',
  onFocus,
  onBlur,
  dir: customDir,
  ...props
}, ref) => {
  const { i18n } = useTranslation();
  const currentLang = i18n?.language || 'ar';

  const isRtl = customDir ? customDir === 'rtl' : ['ar', 'ur'].includes(currentLang);
  const activeDir = isRtl ? 'rtl' : 'ltr';

  const [isFocused, setIsFocused] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const generatedInputId = useId();
  const generatedDescribedById = useId();

  const inputId = customId || generatedInputId;
  const describedById = errorText || helperText ? generatedDescribedById : undefined;

  const isPasswordType = type === 'password';
  const actualType = isPasswordType ? (showPassword ? 'text' : 'password') : type;

  const handleFocus = (e) => {
    setIsFocused(true);
    if (typeof onFocus === 'function') onFocus(e);
  };

  const handleBlur = (e) => {
    setIsFocused(false);
    if (typeof onBlur === 'function') onBlur(e);
  };

  const borderClass = errorText
    ? 'border-semantic-danger'
    : isFocused
      ? 'border-semantic-actionPrimary ring-2 ring-semantic-actionPrimary/30'
      : 'border-semantic-borderInput';

  const startPadClass = startIcon ? 'ps-10' : 'ps-3.5';
  const endPadClass = endIcon || isPasswordType ? 'pe-10' : 'pe-3.5';

  const fieldClasses = `w-full rounded-[10px] py-2.5 ${startPadClass} ${endPadClass} text-sm font-cairo text-semantic-textPrimary bg-semantic-surfaceInput border ${borderClass} outline-none transition-all duration-200 text-start [color-scheme:dark] ${className}`;

  return (
    <div className="mb-4 w-full box-border" dir={activeDir}>
      {label && (
        <label
          htmlFor={inputId}
          className={`text-xs mb-1.5 block font-semibold text-start ${
            errorText ? 'text-semantic-danger' : 'text-semantic-actionPrimary'
          }`}
        >
          {label}
        </label>
      )}

      <div className="relative w-full flex items-center">
        {startIcon && (
          <span className="absolute start-3 flex items-center text-semantic-textSecondary pointer-events-none">
            {startIcon}
          </span>
        )}

        {as === 'textarea' ? (
          <textarea
            ref={ref}
            id={inputId}
            value={value}
            onChange={onChange}
            onFocus={handleFocus}
            onBlur={handleBlur}
            placeholder={placeholder}
            aria-invalid={!!errorText}
            aria-describedby={describedById}
            dir={activeDir}
            autoCorrect="off"
            style={style}
            className={`ui-textarea resize-y min-h-[90px] ${fieldClasses}`}
            {...props}
          />
        ) : (
          <input
            ref={ref}
            id={inputId}
            type={actualType}
            value={value}
            onChange={onChange}
            onFocus={handleFocus}
            onBlur={handleBlur}
            placeholder={placeholder}
            aria-invalid={!!errorText}
            aria-describedby={describedById}
            dir={activeDir}
            autoCorrect="off"
            style={style}
            className={`ui-input min-h-[44px] ${fieldClasses}`}
            {...props}
          />
        )}

        {isPasswordType ? (
          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label={isRtl ? 'إخفاء كلمة المرور' : 'Hide password'}
            className="absolute end-3 bg-transparent border-0 p-0 flex items-center text-semantic-textSecondary hover:text-semantic-textPrimary cursor-pointer"
          >
            {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>
        ) : (
          endIcon && (
            <span className="absolute end-3 flex items-center text-semantic-textSecondary pointer-events-none">
              {endIcon}
            </span>
          )
        )}
      </div>

      {(errorText || helperText) && (
        <span
          id={describedById}
          role={errorText ? 'alert' : undefined}
          className={`text-xs mt-1 block text-start ${
            errorText ? 'text-semantic-danger' : 'text-semantic-textSecondary'
          }`}
        >
          {errorText || helperText}
        </span>
      )}
    </div>
  );
});

Input.displayName = 'Input';
export default Input;
