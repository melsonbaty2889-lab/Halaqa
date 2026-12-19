import React from 'react';

const KEYFRAMES_STYLE = `
  @keyframes skeletonWave {
    0% { background-position: 200% 0; }
    100% { background-position: -200% 0; }
  }
`;

let isSkeletonStyleInjected = false;

function ensureSkeletonKeyframes() {
  if (isSkeletonStyleInjected || typeof document === 'undefined') return;
  if (document.getElementById('ui-skeleton-keyframes')) {
    isSkeletonStyleInjected = true;
    return;
  }
  const styleEl = document.createElement('style');
  styleEl.id = 'ui-skeleton-keyframes';
  styleEl.textContent = KEYFRAMES_STYLE;
  document.head.appendChild(styleEl);
  isSkeletonStyleInjected = true;
}

export function Skeleton({
  width = '100%',
  height = '20px',
  borderRadius = '6px',
  className = '',
  style = {},
  ...props
}) {
  ensureSkeletonKeyframes();

  return (
    <div
      role="status"
      aria-hidden="true"
      className={`select-none pointer-events-none inline-block ${className}`}
      style={{
        width,
        height,
        borderRadius,
        background:
          'linear-gradient(90deg, var(--color-surface-card) 25%, var(--color-border-input) 50%, var(--color-surface-card) 75%)',
        backgroundSize: '200% 100%',
        animation: 'skeletonWave 1.6s infinite linear',
        ...style,
      }}
      {...props}
    />
  );
}

export function CardSkeleton({ className = '', style = {}, ...props }) {
  return (
    <div
      role="status"
      aria-hidden="true"
      style={style}
      className={`p-5 rounded-xl border border-semantic-borderInput bg-semantic-card flex flex-col gap-3 w-full select-none ${className}`}
      {...props}
    >
      <Skeleton width="40%" height="14px" />
      <Skeleton width="70%" height="28px" borderRadius="8px" />
    </div>
  );
}

export function PageSkeleton({ className = '', style = {}, ...props }) {
  return (
    <div
      style={style}
      className={`w-full space-y-6 select-none pointer-events-none ${className}`}
      {...props}
    >
      <div className="flex justify-between items-center p-4 rounded-xl border border-semantic-borderInput bg-semantic-card">
        <div className="space-y-2 w-1/3">
          <Skeleton width="60%" height="20px" borderRadius="6px" />
          <Skeleton width="40%" height="12px" borderRadius="4px" />
        </div>
        <Skeleton width="100px" height="36px" borderRadius="8px" />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <CardSkeleton />
        <CardSkeleton />
        <CardSkeleton />
        <CardSkeleton />
      </div>

      <div className="border border-semantic-borderInput bg-semantic-card rounded-2xl p-5 space-y-4">
        <div className="flex justify-between items-center pb-3 border-b border-semantic-borderInput">
          <Skeleton width="150px" height="20px" />
          <Skeleton width="80px" height="30px" borderRadius="6px" />
        </div>
        <div className="space-y-3">
          <Skeleton width="100%" height="45px" borderRadius="8px" />
          <Skeleton width="100%" height="45px" borderRadius="8px" />
          <Skeleton width="100%" height="45px" borderRadius="8px" />
          <Skeleton width="100%" height="45px" borderRadius="8px" />
        </div>
      </div>
    </div>
  );
}

export default Skeleton;
