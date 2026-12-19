import React, { forwardRef } from 'react';

export const Table = forwardRef(({ children, style = {}, className = '', ...props }, ref) => (
  <div className="w-full overflow-x-auto">
    <table
      ref={ref}
      style={style}
      className={`ui-table w-full border-collapse ${className}`}
      {...props}
    >
      {children}
    </table>
  </div>
));
Table.displayName = 'Table';

export const THead = forwardRef(({ children, style = {}, className = '', ...props }, ref) => (
  <thead ref={ref} style={style} className={className} {...props}>
    {children}
  </thead>
));
THead.displayName = 'THead';

export const TBody = forwardRef(({ children, style = {}, className = '', ...props }, ref) => (
  <tbody ref={ref} style={style} className={className} {...props}>
    {children}
  </tbody>
));
TBody.displayName = 'TBody';

export const TR = forwardRef(({ children, style = {}, className = '', ...props }, ref) => (
  <tr ref={ref} style={style} className={className} {...props}>
    {children}
  </tr>
));
TR.displayName = 'TR';

export const TH = forwardRef(({ children, style = {}, className = '', ...props }, ref) => (
  <th
    ref={ref}
    style={style}
    className={`ui-th px-3 py-3.5 text-start text-xs text-semantic-actionPrimary font-bold border-b-2 border-semantic-borderInput whitespace-nowrap ${className}`}
    {...props}
  >
    {children}
  </th>
));
TH.displayName = 'TH';

export const TD = forwardRef(({ children, style = {}, className = '', ...props }, ref) => (
  <td
    ref={ref}
    style={style}
    className={`ui-td px-3 py-3.5 text-sm border-b border-semantic-borderInput text-semantic-textPrimary whitespace-nowrap text-start ${className}`}
    {...props}
  >
    {children}
  </td>
));
TD.displayName = 'TD';

export default Table;
