'use client';
// The Provenance mark: a faceted lodestone inside a gilt astrolabe ring.
export function LogoMark({ size = 28 }: { size?: number }) {
  return (
    <svg viewBox="0 0 128 128" width={size} height={size} aria-hidden style={{ flex: 'none', filter: 'drop-shadow(0 0 8px rgba(60,242,214,.35))' }}>
      <defs>
        <linearGradient id="lm-g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#FFF1B8" /><stop offset=".5" stopColor="#D9B26B" /><stop offset="1" stopColor="#8A6A2E" /></linearGradient>
        <linearGradient id="lm-a" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#F2FCFF" /><stop offset="1" stopColor="#3CF2D6" /></linearGradient>
        <linearGradient id="lm-b" x1="1" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#C6B4FF" /><stop offset="1" stopColor="#3CF2D6" /></linearGradient>
        <linearGradient id="lm-c" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#2AA597" /><stop offset="1" stopColor="#3B1F78" /></linearGradient>
      </defs>
      <circle cx="64" cy="64" r="56" fill="none" stroke="url(#lm-g)" strokeWidth="3" />
      <circle cx="64" cy="64" r="48" fill="none" stroke="#D9B26B" strokeOpacity=".4" strokeWidth="1.2" />
      <ellipse cx="64" cy="64" rx="60" ry="15" fill="none" stroke="url(#lm-g)" strokeWidth="1.6" strokeDasharray="3 5" transform="rotate(-18 64 64)" />
      <polygon points="64,18 64,60 36,56" fill="url(#lm-a)" />
      <polygon points="64,18 92,56 64,60" fill="url(#lm-b)" />
      <polygon points="36,56 64,60 64,110" fill="url(#lm-c)" />
      <polygon points="92,56 64,110 64,60" fill="#24186A" />
      <polyline points="64,18 36,56 64,110 92,56 64,18" fill="none" stroke="#FFF1B8" strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M96 22 l2.2 5.6 5.6 2.2 -5.6 2.2 -2.2 5.6 -2.2 -5.6 -5.6 -2.2 5.6 -2.2z" fill="#FFF1B8" />
    </svg>
  );
}
