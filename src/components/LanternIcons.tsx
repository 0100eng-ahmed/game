import React from 'react';

export function LanternEmblemSvg({ className = 'w-14 h-14' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 64 64"
      className={className}
      aria-hidden="true"
      fill="none"
    >
      <circle cx="32" cy="36" r="27" fill="rgba(245, 168, 56, 0.16)" />
      <path
        d="M24 14C24 9.58 27.58 6 32 6C36.42 6 40 9.58 40 14"
        stroke="#b09158"
        strokeWidth="3.2"
        strokeLinecap="round"
      />
      <path
        d="M19 19L24 13H40L45 19H19Z"
        fill="#3a332f"
        stroke="#151218"
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
      <rect
        x="17"
        y="19"
        width="30"
        height="4"
        rx="1.2"
        fill="#6e5a44"
        stroke="#151218"
        strokeWidth="1.8"
      />
      <rect
        x="20"
        y="23"
        width="24"
        height="26"
        rx="2"
        fill="#241914"
        stroke="#151218"
        strokeWidth="2.4"
      />
      <path
        d="M32 27C32 27 38 33 38 38.5C38 42.09 35.31 45 32 45C28.69 45 26 42.09 26 38.5C26 33 32 27 32 27Z"
        fill="#ff8f24"
      />
      <path
        d="M32 32C32 32 35.5 35.8 35.5 39C35.5 41.21 33.93 43 32 43C30.07 43 28.5 41.21 28.5 39C28.5 35.8 32 32 32 32Z"
        fill="#ffe070"
      />
      <circle cx="32" cy="40" r="1.8" fill="#fff9df" />
      <line x1="25.5" y1="23" x2="25.5" y2="49" stroke="#594a3b" strokeWidth="1.8" />
      <line x1="38.5" y1="23" x2="38.5" y2="49" stroke="#594a3b" strokeWidth="1.8" />
      <rect
        x="17"
        y="49"
        width="30"
        height="6"
        rx="1.5"
        fill="#473c33"
        stroke="#151218"
        strokeWidth="2.2"
      />
    </svg>
  );
}

export function OilDropIconSvg({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" fill="none">
      <path
        d="M12 2.5C12 2.5 5 10.2 5 15C5 18.866 8.134 22 12 22C15.866 22 19 18.866 19 15C19 10.2 12 2.5 12 2.5Z"
        fill="#f2911d"
        stroke="#1e140d"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path
        d="M9.5 14C9.5 12 10.8 9.8 11.4 9C11.1 10.8 11.1 12.6 11.5 14.3C11.7 15.2 11 16 10.2 15.8C9.7 15.6 9.5 14.8 9.5 14Z"
        fill="#ffea9c"
      />
    </svg>
  );
}

export function StarIconSvg({
  filled,
  className = 'w-6 h-6',
}: {
  filled: boolean;
  className?: string;
}) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path
        d="M12 2.5L14.9 8.4L21.4 9.3L16.7 13.9L17.8 20.4L12 17.3L6.2 20.4L7.3 13.9L2.6 9.3L9.1 8.4L12 2.5Z"
        fill={filled ? '#ffd24d' : '#1f212e'}
        stroke={filled ? '#9c6e1c' : '#3e4257'}
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function SoundIconSvg({
  muted,
  className = 'w-4 h-4',
}: {
  muted: boolean;
  className?: string;
}) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" fill="none">
      <path
        d="M4 9.5H8L13 5V19L8 14.5H4V9.5Z"
        fill="currentColor"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      {muted ? (
        <path
          d="M16.5 9.5L21 14M21 9.5L16.5 14"
          stroke="#f87171"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
      ) : (
        <path
          d="M16.5 8.5C17.8 9.8 17.8 14.2 16.5 15.5M19 6C21.5 8.8 21.5 15.2 19 18"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
        />
      )}
    </svg>
  );
}

export function PauseIconSvg({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" fill="currentColor">
      <rect x="6" y="5" width="4" height="14" rx="1" />
      <rect x="14" y="5" width="4" height="14" rx="1" />
    </svg>
  );
}

export function RestartIconSvg({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" fill="none">
      <path
        d="M4.5 11.5A7.5 7.5 0 1 1 6.7 16.8"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <path
        d="M4.5 6.5V11.5H9.5"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function SettingsIconSvg({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" fill="none">
      <circle cx="12" cy="12" r="3" stroke="currentColor" strokeWidth="2" />
      <path
        d="M12 3.5V5.5M12 18.5V20.5M3.5 12H5.5M18.5 12H20.5M5.9 5.9L7.4 7.4M16.6 16.6L18.1 18.1M18.1 5.9L16.6 7.4M7.4 16.6L5.9 18.1"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}
