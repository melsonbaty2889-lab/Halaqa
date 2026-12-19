import React, { forwardRef } from 'react';

const Spinner = ({ size = 18 }) => (
  <svg
    className="animate-spin inline-block"
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
  >
    <circle
      cx="12"
      cy="12"
      r="10"
      stroke="currentColor"
      strokeWidth="3"
      strokeDasharray="31.4 31.4"
      className="opacity-25"
    />
    <circle
      cx="12"
      cy="12"
      r="10"
      stroke="currentColor"
      strokeWidth="3"
      strokeDasharray="15.7 31.4"
      strokeLinecap="round"
    />
  </svg>
);

const SIZE_CLASSES = {
  sm: 'px-3 py-1.5 min-h-[36px] text-xs',
  md: 'px-[18px] py-2.5 min-h-[44px] text-sm',
  lg: 'px-6 py-3 min-h-[52px] text-base',
};

const VARIANT_CLASSES = {
  primary:
    'bg-semantic-actionPrimary text-semantic-textPrimary font-bold shadow-main hover:brightness-110 hover:-translate-y-px',
  emerald:
    'bg-semantic-success text-semantic-textPrimary font-bold shadow-main hover:brightness-110 hover:-translate-y-px',
  secondary:
    'bg-semantic-actionPrimary/10 text-semantic-actionPrimary border border-semantic-actionPrimary/25 hover:brightness-110 hover:-translate-y-px',
  outline:
    'bg-transparent text-semantic-textPrimary border border-semantic-borderInput hover:brightness-110 hover:-translate-y-px',
  ghost:
    'bg-semantic-surfaceInput text-semantic-textPrimary border border-semantic-borderInput hover:brightness-110 hover:-translate-y-px',
  danger:
    'bg-semantic-dangerBg text-semantic-danger border border-semantic-danger/25 hover:brightness-110 hover:-translate-y-px',
  success:
    'bg-semantic-successBg text-semantic-success border border-semantic-successBorder font-bold hover:brightness-110 hover:-translate-y-px',
  failed:
    'bg-semantic-danger text-semantic-textPrimary font-bold hover:brightness-110 hover:-translate-y-px',
  google:
    'bg-semantic-surfaceSecondary text-semantic-textPrimary border border-semantic-borderInput hover:brightness-110 hover:-translate-y-px',
};

export const Btn = forwardRef(({
  children,
  onClick,
  variant = 'primary',
  size = 'md',
  fullWidth = false,
  style = {},
  disabled = false,
  loading = false,
  isLoading = false,
  startIcon = null,
  endIcon = null,
  type = 'button',
  className = '',
  'aria-label': ariaLabel,
  ...props
}, ref) => {
  const isBtnLoading = loading || isLoading;
  const isDisabled = disabled || isBtnLoading;

  const sizeClass = SIZE_CLASSES[size] || SIZE_CLASSES.md;
  const variantClass = VARIANT_CLASSES[variant] || VARIANT_CLASSES.primary;

  return (
    <button
      ref={ref}
      type={type}
      onClick={onClick}
      disabled={isDisabled}
      aria-busy={isBtnLoading}
      aria-disabled={isDisabled}
      aria-label={ariaLabel || (typeof children === 'string' ? children : undefined)}
      style={style}
      className={`ui-button inline-flex items-center justify-center gap-2 rounded-xl font-cairo font-semibold box-border transition-all duration-200 ${
        fullWidth ? 'w-full' : 'w-auto'
      } ${
        isDisabled ? 'opacity-65 cursor-not-allowed' : 'cursor-pointer'
      } ${sizeClass} ${variantClass} ${className}`}
      {...props}
    >
      {isBtnLoading ? <Spinner size={18} /> : startIcon}
      {children}
      {!isBtnLoading && endIcon}
    </button>
  );
});

Btn.displayName = 'Btn';

export default Btn;
