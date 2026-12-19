import React, { forwardRef } from 'react';

const VARIANT_CLASSES = {
  default: 'bg-semantic-surfaceCard border-semantic-borderCard shadow-main',
  interactive:
    'bg-semantic-surfaceCard border-semantic-actionPrimary ring-2 ring-semantic-actionPrimary/20 hover:border-semantic-actionPrimaryHover cursor-pointer shadow-main',
  warning: 'bg-semantic-dangerBg border-semantic-danger/40 shadow-main',
};

const Card = forwardRef(
  ({ children, variant = 'default', hoverable = false, className = '', ...props }, ref) => {
    const variantClass = VARIANT_CLASSES[variant] || VARIANT_CLASSES.default;
    const hoverClass =
      hoverable && variant !== 'interactive'
        ? 'hover:border-semantic-borderHover cursor-pointer'
        : '';

    return (
      <div
        ref={ref}
        className={`w-full rounded-2xl border p-5 text-semantic-textPrimary text-start backdrop-blur-md transition-all duration-200 ${variantClass} ${hoverClass} ${className}`}
        {...props}
      >
        {children}
      </div>
    );
  }
);
Card.displayName = 'Card';

const CardHeader = forwardRef(({ children, className = '', ...props }, ref) => (
  <div
    ref={ref}
    className={`border-b border-semantic-borderCard pb-3 mb-4 text-start ${className}`}
    {...props}
  >
    {children}
  </div>
));
CardHeader.displayName = 'Card.Header';

const CardBody = forwardRef(({ children, className = '', ...props }, ref) => (
  <div ref={ref} className={`text-start ${className}`} {...props}>
    {children}
  </div>
));
CardBody.displayName = 'Card.Body';

const CardFooter = forwardRef(({ children, className = '', ...props }, ref) => (
  <div
    ref={ref}
    className={`border-t border-semantic-borderCard pt-3 mt-4 flex items-center justify-end gap-2.5 ${className}`}
    {...props}
  >
    {children}
  </div>
));
CardFooter.displayName = 'Card.Footer';

Card.Header = CardHeader;
Card.Body = CardBody;
Card.Footer = CardFooter;

export { CardHeader, CardBody, CardFooter };
export default Card;
