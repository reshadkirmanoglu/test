import React from 'react';

/** Bilora loqo nişanı: mavi kvadrat üzərində "b" hərfi (sütun + dairəvi qövs) və çəhrayı işıq nöqtəsi. */
export const BiloraMark: React.FC<{ className?: string; title?: string }> = ({ className = 'size-9', title }) => {
  const id = React.useId().replace(/:/g, '');
  return (
    <svg viewBox="0 0 48 48" className={className} role={title ? 'img' : undefined} aria-hidden={title ? undefined : true}>
      {title && <title>{title}</title>}
      <defs>
        <linearGradient id={`bg${id}`} x1="0" y1="0" x2="48" y2="48" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#5B9BFF" />
          <stop offset="1" stopColor="#2F63E8" />
        </linearGradient>
        <radialGradient id={`gl${id}`} cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(8 6) scale(30)">
          <stop offset="0" stopColor="#F3B6CB" stopOpacity=".75" />
          <stop offset="1" stopColor="#F3B6CB" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="48" height="48" rx="14" fill={`url(#bg${id})`} />
      <rect width="48" height="48" rx="14" fill={`url(#gl${id})`} />
      <path d="M16 11.5v25" stroke="#fff" strokeWidth="5" strokeLinecap="round" />
      <circle cx="25.5" cy="28" r="8.5" fill="none" stroke="#fff" strokeWidth="5" />
      <circle cx="35.5" cy="13" r="3" fill="#FFD3E1" />
    </svg>
  );
};
