'use client';
import { useEffect, useRef, useState } from 'react';
import { AXIS_LABELS, riskBand } from '@/engine/risk';
import { RISK_AXES, type RiskVector } from '@/engine/types';
import { audio } from '@/lib/audio';

export function Btn({ children, onClick, primary, small, disabled, title, className = '' }: {
  children: React.ReactNode; onClick?: () => void; primary?: boolean; small?: boolean; disabled?: boolean; title?: string; className?: string;
}) {
  return (
    <button
      className={`btn ${primary ? 'primary' : ''} ${small ? 'small' : ''} ${className}`}
      onClick={() => { audio.click(); onClick?.(); }}
      disabled={disabled}
      title={title}
      data-magnet
    >
      {children}
    </button>
  );
}

export const Divider = ({ label }: { label?: string }) => (
  <div className="divider" aria-hidden>
    <span style={{ fontSize: 11 }}>◆</span>
    {label && <span className="italiana" style={{ fontSize: 12 }}>{label}</span>}
    {label && <span style={{ fontSize: 11 }}>◆</span>}
  </div>
);

export function EBadge({ E, hidden }: { E: number; hidden?: boolean }) {
  const cls = hidden ? 'violet' : E >= 60 ? 'aurora' : E >= 40 ? 'gilt' : 'ember';
  const icon = E >= 60 ? '✦' : E >= 40 ? '◇' : '▲';
  return (
    <span className={`chip ${cls}`} aria-label={`Ethics ${Math.round(E)}`}>
      <span aria-hidden>{icon}</span>
      <span className="num" style={{ fontSize: 12.5 }}>E {Math.round(E)}</span>
    </span>
  );
}

/** Six-axis radar with textured fills (color-independent: hatching density encodes severity). */
export function RiskRadar({ risk, hidden, size = 180, label }: { risk: RiskVector; hidden?: RiskVector; size?: number; label?: string }) {
  const c = size / 2;
  const r = size / 2 - 26;
  const pt = (i: number, v: number) => {
    const a = (Math.PI * 2 * i) / 6 - Math.PI / 2;
    return [c + Math.cos(a) * r * (v / 100), c + Math.sin(a) * r * (v / 100)];
  };
  const poly = (rv: RiskVector) => RISK_AXES.map((ax, i) => pt(i, rv[ax]).join(',')).join(' ');
  const id = useRef(`h${Math.random().toString(36).slice(2, 8)}`).current;
  const desc = RISK_AXES.map((a) => `${AXIS_LABELS[a]} ${riskBand(risk[a])}`).join(', ');
  return (
    <svg width={size} height={size} role="img" aria-label={`${label ?? 'Risk radar'}: ${desc}`}>
      <defs>
        <pattern id={id} width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <line x1="0" y1="0" x2="0" y2="5" stroke="#FF4D3D" strokeWidth="1.2" opacity="0.5" />
        </pattern>
        <pattern id={`${id}v`} width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(-45)">
          <line x1="0" y1="0" x2="0" y2="4" stroke="#B9A3FF" strokeWidth="1.2" opacity="0.6" />
        </pattern>
      </defs>
      {[25, 50, 75, 100].map((v) => (
        <polygon key={v} points={RISK_AXES.map((_, i) => pt(i, v).join(',')).join(' ')} fill="none" stroke="rgba(234,248,255,.12)" />
      ))}
      {RISK_AXES.map((ax, i) => {
        const [x, y] = pt(i, 118);
        return <text key={ax} x={x} y={y} fill="rgba(234,248,255,.7)" fontSize="9" textAnchor="middle" dominantBaseline="middle" className="mono">{ax}</text>;
      })}
      {hidden && <polygon points={poly(hidden)} fill={`url(#${id}v)`} stroke="#B9A3FF" strokeDasharray="3 2" />}
      <polygon points={poly(risk)} fill={`url(#${id})`} stroke="#FF4D3D" strokeOpacity={0.9} />
      <polygon points={poly(risk)} fill="rgba(60,242,214,.06)" stroke="none" />
    </svg>
  );
}

export function hashStr(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

/** Procedural sigil from the house-name hash: polygon count, glyph and color. */
export function Sigil({ name, size = 56 }: { name: string; size?: number }) {
  const h = hashStr(name || 'house');
  const n = 5 + (h % 5);
  const hue = h % 360;
  const glyphs = '✦✧❂◈❈✺✹❖⟡⌘';
  const glyph = glyphs[(h >> 8) % glyphs.length];
  const c = size / 2;
  const pts = Array.from({ length: n * 2 }, (_, i) => {
    const a = (Math.PI * i) / n - Math.PI / 2;
    const rr = i % 2 ? c * 0.62 : c * 0.92;
    return `${c + Math.cos(a) * rr},${c + Math.sin(a) * rr}`;
  }).join(' ');
  return (
    <svg width={size} height={size} aria-label={`Sigil of ${name}`} role="img">
      <defs>
        <radialGradient id={`wax${h}`} cx="40%" cy="35%">
          <stop offset="0%" stopColor={`hsl(${hue} 70% 62%)`} />
          <stop offset="100%" stopColor={`hsl(${hue} 60% 22%)`} />
        </radialGradient>
      </defs>
      <polygon points={pts} fill={`url(#wax${h})`} stroke="#D9B26B" strokeWidth="1" />
      <circle cx={c} cy={c} r={c * 0.45} fill="none" stroke="rgba(234,248,255,.45)" />
      <text x={c} y={c + 1} textAnchor="middle" dominantBaseline="middle" fill="#EAF8FF" fontSize={size * 0.34}>{glyph}</text>
    </svg>
  );
}

export function CountUp({ value, duration = 1400, decimals = 0, prefix = '' }: { value: number; duration?: number; decimals?: number; prefix?: string }) {
  const [v, setV] = useState(0);
  const from = useRef(0);
  useEffect(() => {
    const start = performance.now();
    const a = from.current;
    let raf = 0;
    const step = (t: number) => {
      const k = Math.min(1, (t - start) / duration);
      const e = 1 - Math.pow(1 - k, 3);
      setV(a + (value - a) * e);
      if (k < 1) raf = requestAnimationFrame(step);
      else from.current = value;
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [value, duration]);
  return <span className="num">{prefix}{v.toFixed(decimals)}</span>;
}

export function BudgetBar({ cost, budget }: { cost: number; budget: number }) {
  const over = cost > budget;
  const pct = Math.min(100, (cost / budget) * 100);
  return (
    <div style={{ width: 250 }} aria-label={`Round budget: ${Math.round(cost)} of ${budget}`}>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5 }} className="muted">
        <span className="italiana" style={{ fontSize: 12 }}>Round budget</span>
        <span className="num" style={{ color: over ? 'var(--ember)' : 'var(--gilt)' }}>{Math.round(cost)} / {budget}</span>
      </div>
      <div style={{ height: 6, borderRadius: 6, background: 'rgba(234,248,255,.08)', overflow: 'hidden', marginTop: 6 }}>
        <div style={{
          width: `${pct}%`, height: '100%', transition: 'width .5s cubic-bezier(.2,.8,.2,1)',
          background: over ? 'linear-gradient(90deg,#FF4D3D,#7A2BD6)' : 'linear-gradient(90deg,#D9B26B,#FFF1B8,#D9B26B)', backgroundSize: '200% 100%',
          animation: over ? 'pulse 1s infinite' : 'shimmer 3s linear infinite',
        }} />
      </div>
    </div>
  );
}

export const fmt = (n: number) => (Math.abs(n) >= 1000 ? `${(n / 1000).toFixed(1)}k` : Math.round(n).toString());
