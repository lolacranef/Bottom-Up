'use client';
// Envoy portraits: each envoy's imagined form (astrolabe keeper, glass seer, diver, mech-botanist, clockwork appraiser,
// shadow broker…) blended with the animal it stands for. All share a 260×290 frame.
import type * as React from 'react';
import type { Envoy } from '@/engine/types';

type P = { envoy: Envoy; charging: boolean };

const MIRROR = 'matrix(-1 0 0 1 260 0)';
const BOTH = [-1, 1] as const;
const mir = (s: number) => (s > 0 ? MIRROR : undefined);
const rad = (a: number) => (a * Math.PI) / 180;

function star(x: number, y: number, s: number) {
  return `M${x},${y - s} Q${x},${y} ${x + s},${y} Q${x},${y} ${x},${y + s} Q${x},${y} ${x - s},${y} Q${x},${y} ${x},${y - s} Z`;
}

const INK = '#1E1020';

/** Classic hand-drawn animated eyes: white almond, big coloured iris, inked upper lid and a lash flick. */
function Eyes({ uid, x = 130, y, gap, w, h, tilt = 10, iris }: { uid: string; x?: number; y: number; gap: number; w: number; h: number; tilt?: number; iris: string; glow?: string }) {
  const H = h * 1.25;
  return (
    <g>
      <defs><radialGradient id={`eye-${uid}`} cx="50%" cy="40%" r="60%"><stop offset="0" stopColor="#FFFBEA" /><stop offset=".3" stopColor={iris} /><stop offset="1" stopColor="#2A1630" /></radialGradient></defs>
      <g className="fig-blink">
        {BOTH.map((s) => {
          const cx = x + s * gap;
          const top = `M${cx - w},${y} Q${cx},${y - H * 1.5} ${cx + w},${y}`;
          return (
            <g key={s} transform={`rotate(${-s * tilt} ${cx} ${y})`}>
              <path d={`${top} Q${cx},${y + H * 1.1} ${cx - w},${y} Z`} fill="#FFF8EC" stroke={INK} strokeWidth="1" />
              <circle cx={cx + s * w * 0.06} cy={y - H * 0.12} r={H * 0.56} fill={`url(#eye-${uid})`} />
              <circle cx={cx + s * w * 0.06} cy={y - H * 0.12} r={H * 0.28} fill="#0A0610" />
              <circle cx={cx + s * w * 0.06 - H * 0.2} cy={y - H * 0.36} r={H * 0.15} fill="#fff" />
              <circle cx={cx + s * w * 0.06 + H * 0.22} cy={y + H * 0.1} r={H * 0.07} fill="#fff" />
              <path d={top} fill="none" stroke={INK} strokeWidth="2.6" strokeLinecap="round" />
              <path d={`M${cx + s * w},${y} q${s * 4},-3 ${s * 6},-8`} fill="none" stroke={INK} strokeWidth="1.8" strokeLinecap="round" />
            </g>
          );
        })}
      </g>
    </g>
  );
}

/** Big round eyes (owl, loupes): white, large iris, inked lid arc. */
function RoundEye({ uid, cx, cy, r, iris, ring, ringW = 2.5 }: { uid: string; cx: number; cy: number; r: number; iris: string; ring: string; glow?: string; ringW?: number }) {
  return (
    <g>
      <defs><radialGradient id={`reye-${uid}`} cx="50%" cy="40%" r="55%"><stop offset="0" stopColor="#FFFBEA" /><stop offset=".4" stopColor={iris} /><stop offset="1" stopColor="#2A1630" /></radialGradient></defs>
      <circle cx={cx} cy={cy} r={r + ringW} fill="none" stroke={ring} strokeWidth={ringW} />
      <circle cx={cx} cy={cy} r={r} fill="#FFF8EC" stroke={INK} strokeWidth="1" />
      <circle cx={cx} cy={cy + r * 0.08} r={r * 0.66} fill={`url(#reye-${uid})`} />
      <circle cx={cx} cy={cy + r * 0.08} r={r * 0.32} fill="#0A0610" />
      <circle cx={cx - r * 0.24} cy={cy - r * 0.2} r={r * 0.16} fill="#fff" />
      <path d={`M${cx - r * 0.95},${cy - r * 0.2} A${r},${r} 0 0 1 ${cx + r * 0.95},${cy - r * 0.2}`} fill="none" stroke={INK} strokeWidth="2.4" strokeLinecap="round" />
    </g>
  );
}

function Dots({ pts, c, r = 1.8, glow }: { pts: [number, number][]; c: string; r?: number; glow: string }) {
  return <g filter={glow}>{pts.map(([x, y], i) => <circle key={i} cx={x} cy={y} r={r} fill={c} className="fig-twinkle" style={{ animationDelay: `${(i % 7) * 0.35}s`, animationDuration: '3.2s' }} />)}</g>;
}

function Sparkles({ c }: { c: string }) {
  const pts: [number, number, number][] = [[40, 80, 9], [220, 70, 11], [30, 190, 7], [232, 180, 8], [70, 30, 6], [195, 250, 7], [60, 250, 6], [130, 16, 8]];
  return <g>{pts.map(([x, y, s], i) => <path key={i} d={star(x, y, s)} fill={i % 2 ? '#FFF6D8' : c} className="fig-twinkle" style={{ animationDelay: `${i * 0.15}s`, animationDuration: '.9s' }} />)}</g>;
}

/** A Destino-style surreal desert: dusk sky, low sun, ochre plain, a leaning obelisk and one long shadow. */
function Backdrop({ id, c }: { id: string; c: string }) {
  return (
    <>
      <defs>
        <linearGradient id={`sky-${id}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#5A3A7A" /><stop offset=".35" stopColor={c} stopOpacity=".85" /><stop offset=".62" stopColor="#F3A98C" /><stop offset=".72" stopColor="#FFE2B8" /></linearGradient>
        <linearGradient id={`sand-${id}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#E9B57A" /><stop offset="1" stopColor="#9A5A46" /></linearGradient>
        <clipPath id={`disc-${id}`}><circle cx="130" cy="146" r="128" /></clipPath>
      </defs>
      <g clipPath={`url(#disc-${id})`}>
        <rect x="0" y="0" width="260" height="290" fill={`url(#sky-${id})`} />
        <circle cx="186" cy="196" r="26" fill="#FFF2D2" opacity=".9" />
        {[[54, 70, 40, 6], [196, 52, 34, 5], [120, 112, 52, 6], [218, 132, 30, 4]].map(([x, y, rx, ry], i) => <ellipse key={i} cx={x} cy={y} rx={rx} ry={ry} fill="#FFF0E4" opacity=".35" />)}
        <path d="M0,204 C60,200 120,206 260,202 L260,290 L0,290 Z" fill={`url(#sand-${id})`} />
        <path d="M0,204 C60,200 120,206 260,202" fill="none" stroke="#FFE9C8" strokeOpacity=".6" />
        <path d="M30,204 L36,150 L42,151 L40,204 Z" fill="#7A4A5A" />
        <path d="M40,204 L120,214 L118,216 L36,206 Z" fill="#6A3A4A" opacity=".35" />
        <path d="M112,284 L150,284 L64,208 L56,208 Z" fill="#5A2E4A" opacity=".35" />
        {[[200, 226, 18], [86, 240, 26], [220, 262, 22]].map(([x, y, w], i) => <path key={i} d={`M${x - w},${y} q${w},-5 ${w * 2},0`} fill="none" stroke="#B87A56" strokeOpacity=".5" />)}
      </g>
      <circle cx="130" cy="146" r="128" fill="none" stroke={INK} strokeOpacity=".5" strokeWidth="1.5" />
    </>
  );
}

function Stage({ envoy, charging, children, motes = true }: P & { children: React.ReactNode; motes?: boolean }) {
  const c = envoy.color, id = envoy.id;
  return (
    <>
      <defs>
        <linearGradient id={`gilt-${id}`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#FFF1B8" /><stop offset=".5" stopColor="#D9B26B" /><stop offset="1" stopColor="#8A6A2E" /></linearGradient>
        <filter id={`glow-${id}`} x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="1.6" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge></filter>
        <filter id={`smoke-${id}`} x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="6" /></filter>
        {/* Hand-inked cel look: boiling line wobble, ink outline, one flat shadow band and a warm rim light. */}
        <filter id={`cel-${id}`} x="-10%" y="-10%" width="120%" height="120%" colorInterpolationFilters="sRGB">
          <feTurbulence type="fractalNoise" baseFrequency="0.04" numOctaves="2" seed="2" result="noise">
            <animate attributeName="seed" values="2;5;8" dur=".5s" calcMode="discrete" repeatCount="indefinite" />
          </feTurbulence>
          <feDisplacementMap in="SourceGraphic" in2="noise" scale="2.4" xChannelSelector="R" yChannelSelector="G" result="wob" />
          <feMorphology in="wob" operator="dilate" radius="1.8" result="fat" />
          <feFlood floodColor={INK} result="ink" />
          <feComposite in="ink" in2="fat" operator="in" result="outline" />
          <feOffset in="wob" dx="-7" dy="-5" result="shift" />
          <feComposite in="wob" in2="shift" operator="out" result="shadeMask" />
          <feFlood floodColor="#3A1A40" floodOpacity=".38" />
          <feComposite in2="shadeMask" operator="in" result="shade" />
          <feOffset in="wob" dx="2.5" dy="2.5" result="shift2" />
          <feComposite in="wob" in2="shift2" operator="out" result="rimMask" />
          <feFlood floodColor="#FFE2B8" floodOpacity=".45" />
          <feComposite in2="rimMask" operator="in" result="rim" />
          <feMerge><feMergeNode in="outline" /><feMergeNode in="wob" /><feMergeNode in="shade" /><feMergeNode in="rim" /></feMerge>
        </filter>
      </defs>
      <Backdrop id={id} c={c} />
      {motes && [40, 70, 190, 215, 100, 165].map((x, i) => <circle key={i} cx={x} cy={252} r={i % 2 ? 1.6 : 2.4} fill="#FFF2D2" className="fig-mote" style={{ animationDelay: `${i * 0.6}s`, animationDuration: `${3.2 + (i % 3) * 0.8}s` }} />)}
      <g className="fig-bob"><g filter={`url(#cel-${id})`}>{children}</g></g>
      {charging && <Sparkles c={c} />}
    </>
  );
}

const grad = (id: string, a: string, b: string, c2?: string) => (
  <linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={a} />{c2 && <stop offset=".6" stopColor={b} />}<stop offset="1" stopColor={c2 ?? b} /></linearGradient>
);

function scallops(x0: number, x1: number, y: number, w = 14) {
  const n = Math.max(1, Math.floor((x1 - x0) / w));
  return `M${x0},${y}` + ` q${w / 2},${w * 0.6} ${w},0`.repeat(n);
}

/** The Cartographer: a hooded astrolabe-keeper with an owl's face, ear tufts and a cloak of folded, star-mapped wings. */
export function Cartographer(p: P) {
  const id = p.envoy.id, c = p.envoy.color, G = `url(#glow-${id})`, gilt = `url(#gilt-${id})`;
  const stars: [number, number][] = [[96, 186], [110, 214], [88, 240], [120, 262], [150, 222], [170, 190], [162, 254], [184, 240]];
  return (
    <Stage {...p}>
      <defs>
        {grad('carto-c', '#231C52', '#120E30', '#07061A')}
        <linearGradient id="carto-h" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#2C2464" /><stop offset="1" stopColor="#100C2A" /></linearGradient>
        <radialGradient id="carto-d" cx="50%" cy="45%" r="60%"><stop offset="0" stopColor="#3A3290" /><stop offset="1" stopColor="#15113A" /></radialGradient>
        <radialGradient id="carto-o" cx="40%" cy="35%" r="65%"><stop offset="0" stopColor="#FFFFFF" /><stop offset=".35" stopColor={c} /><stop offset="1" stopColor="#0B0930" /></radialGradient>
        <clipPath id="carto-clip"><circle cx="130" cy="206" r="22" /></clipPath>
      </defs>
      <g className="fig-orbit-a">
        <ellipse cx="130" cy="96" rx="98" ry="24" fill="none" stroke={gilt} strokeWidth="1.6" opacity=".75" />
        {[0, 72, 144, 216, 288].map((a) => <circle key={a} cx={130 + 98 * Math.cos(rad(a))} cy={96 + 24 * Math.sin(rad(a))} r="2.4" fill="#FFF1B8" />)}
      </g>
      {/* cloak of folded wings */}
      {BOTH.map((s) => (
        <g key={s} transform={mir(s)}>
          <path d="M130,118 C96,120 70,156 58,204 C48,244 46,266 40,290 L130,290 Z" fill="url(#carto-c)" stroke={c} strokeOpacity=".35" />
          {[0, 1, 2, 3].map((r) => <path key={r} d={scallops(64 - r * 5, 128, 196 + r * 24)} fill="none" stroke="#3E3488" strokeWidth="1.3" />)}
          <path d="M40,290 q6,-10 12,0 q6,-10 12,0 q6,-10 12,0" fill="none" stroke={c} strokeOpacity=".5" />
        </g>
      ))}
      <polyline points={stars.map((q) => q.join(',')).join(' ')} fill="none" stroke={c} strokeOpacity=".45" strokeWidth="1" />
      {stars.map(([x, y], i) => <circle key={i} cx={x} cy={y} r={i % 3 === 0 ? 2.2 : 1.4} fill="#EAF8FF" className="fig-twinkle" style={{ animationDelay: `${i * 0.37}s` }} />)}
      <path d="M92,152 C108,172 152,172 168,152" fill="none" stroke={gilt} strokeWidth="2.4" />
      {/* hood with owl ear-tufts */}
      {BOTH.map((s) => (
        <g key={s} transform={mir(s)}>
          <path d="M94,62 C86,42 80,26 66,12 C88,18 104,34 112,50 Z" fill="url(#carto-h)" stroke={c} strokeOpacity=".55" />
          <path d="M92,52 C86,38 80,28 72,20" fill="none" stroke={gilt} strokeWidth="1.2" />
        </g>
      ))}
      <path d="M130,30 C93,30 74,64 77,104 C79,132 99,150 130,156 C161,150 181,132 183,104 C186,64 167,30 130,30 Z" fill="url(#carto-h)" stroke={c} strokeOpacity=".55" strokeWidth="1.2" />
      <path d="M130,30 C122,18 120,10 130,4 C140,10 138,18 130,30 Z" fill={gilt} />
      {/* owl facial disc */}
      <path d="M130,64 C148,52 174,62 174,94 C174,122 152,138 130,146 C108,138 86,122 86,94 C86,62 112,52 130,64 Z" fill="url(#carto-d)" stroke={gilt} strokeWidth="1.2" />
      <polygon points="130,62 134,69 130,76 126,69" fill={c} filter={G} className="fig-twinkle" />
      <g className="fig-blink">
        <RoundEye uid="carto-l" cx={114} cy={96} r={11} iris="#FFC24A" ring={gilt} glow={G} />
        <RoundEye uid="carto-r" cx={146} cy={96} r={11} iris="#FFC24A" ring={gilt} glow={G} />
      </g>
      <path d="M126,112 L134,112 L130,124 Z" fill={gilt} />
      {/* talons cradling the world-orb */}
      <circle cx="130" cy="206" r="22" fill="url(#carto-o)" filter={G} />
      <g clipPath="url(#carto-clip)">
        <g className="fig-meridians">
          {[-30, -15, 0, 15, 30, 45].map((dx) => <ellipse key={dx} cx={130 + dx} cy="206" rx="9" ry="22" fill="none" stroke="#fff" strokeOpacity=".3" />)}
          <path d="M112,198 q6,-6 12,0 q2,8 -8,8 Z M134,210 q8,-4 14,2 q-4,8 -12,4 Z M100,214 q6,-2 8,4 l-6,2 Z" fill="#3CF2D6" opacity=".55" />
        </g>
      </g>
      <path d="M100,224 C108,236 122,238 130,234 C138,238 152,236 160,224 C152,246 108,246 100,224 Z" fill="#191440" stroke={gilt} strokeWidth="1.2" />
      {BOTH.map((s) => <path key={s} d={`M${130 + s * 22},226 l${s * 3},-8 M${130 + s * 14},232 l${s * 2},-9`} stroke={gilt} strokeWidth="1.6" strokeLinecap="round" />)}
    </Stage>
  );
}

/** The Lantern Fox: a nine-tailed fox spirit made of paper-lantern light. */
export function LanternFox(p: P) {
  const id = p.envoy.id, c = p.envoy.color, G = `url(#glow-${id})`, gilt = `url(#gilt-${id})`;
  return (
    <Stage {...p}>
      {Array.from({ length: 9 }, (_, i) => (
        <g key={i} transform={`rotate(${-80 + i * 20} 130 220)`}>
          <g className="fig-sway" style={{ animationDelay: `${i * 0.25}s` }}>
            <path d="M130,220 C118,180 112,120 130,86 C148,120 142,180 130,220 Z" fill="#FFC98A" stroke="#E07A3A" strokeWidth="1.2" />
            {[120, 150, 180].map((y) => <path key={y} d={`M${124 + (y - 120) / 20},${y} h${12 - (y - 120) / 10}`} stroke="#E07A3A" strokeOpacity=".6" strokeWidth="1" />)}
            <ellipse cx="130" cy="94" rx="5" ry="7" fill="#FFF1B8" filter={G} className="fig-twinkle" style={{ animationDelay: `${i * 0.3}s` }} />
          </g>
        </g>
      ))}
      <path d="M96,284 C92,236 104,198 130,192 C156,198 168,236 164,284 Z" fill="#3A1E14" stroke={c} strokeOpacity=".6" />
      <path d="M112,284 C110,246 118,214 130,210 C142,214 150,246 148,284 Z" fill="#FFE2C0" opacity=".85" />
      {BOTH.map((s) => (
        <g key={s} transform={mir(s)}>
          <path d="M92,118 L100,62 L120,104 Z" fill="#C2622A" stroke={c} strokeWidth="1.2" />
          <path d="M98,76 L102,100 L112,104 Z" fill="#FFE2C0" opacity=".7" />
        </g>
      ))}
      <path d="M88,124 C90,98 110,92 130,92 C150,92 170,98 172,124 C170,150 150,172 130,196 C110,172 90,150 88,124 Z" fill="#D9782E" stroke={c} strokeWidth="1.4" />
      <path d="M104,150 C114,160 122,176 130,196 C138,176 146,160 156,150 C146,156 138,158 130,158 C122,158 114,156 104,150 Z" fill="#FFF0DC" />
      <path d="M120,106 l10,-8 l10,8" stroke="#FFF1B8" strokeWidth="1.4" fill="none" opacity=".85" filter={G} />
      <Eyes uid="fox" y={130} gap={22} w={12} h={9} tilt={12} iris="#FFD08A" glow={G} />
      <Dots pts={[[104, 142], [108, 148], [156, 142], [152, 148]]} c="#FFF1B8" r={1.4} glow={G} />
      <ellipse cx="130" cy="192" rx="5" ry="4" fill="#1A0A0C" />
      <path d="M184,170 V196" stroke={gilt} strokeWidth="1.4" />
      <g className="fig-sway" style={{ transformOrigin: '184px 170px', animationDuration: '2.8s' }}>
        <g filter={G}>
          <ellipse cx="184" cy="216" rx="17" ry="21" fill={c} opacity=".85" />
          {[-10, 0, 10].map((dx) => <path key={dx} d={`M${184 + dx},196 q${dx * 0.5},20 0,40`} stroke="#8A3A12" strokeOpacity=".6" fill="none" />)}
          <rect x="176" y="193" width="16" height="4" fill="#8A3A12" /><rect x="176" y="236" width="16" height="4" fill="#8A3A12" />
        </g>
      </g>
    </Stage>
  );
}

/** The Glass Oracle: a liquid-glass seer with long glass hare ears, cradling a smoke-filled sphere. */
export function GlassOracle(p: P) {
  const id = p.envoy.id, c = p.envoy.color, G = `url(#glow-${id})`;
  return (
    <Stage {...p}>
      <defs>
        <linearGradient id="glass-g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#FFFFFF" stopOpacity=".5" /><stop offset=".3" stopColor={c} stopOpacity=".35" /><stop offset=".7" stopColor="#3CF2D6" stopOpacity=".18" /><stop offset="1" stopColor="#FF8AD0" stopOpacity=".3" /></linearGradient>
      </defs>
      <g className="fig-orbit-a">
        {[0, 60, 120, 180, 240, 300].map((a, i) => <polygon key={a} points="0,-9 5,0 0,9 -5,0" transform={`translate(${130 + 104 * Math.cos(rad(a))} ${96 + 26 * Math.sin(rad(a))})`} fill={['#FF8AD0', '#3CF2D6', '#FFD36B', c, '#9AF0FF', '#FFFFFF'][i]} opacity=".85" />)}
      </g>
      {/* glass hare ears */}
      <g className="fig-sway" style={{ transformOrigin: '130px 60px', animationDuration: '3.4s' }}>
        {BOTH.map((s) => (
          <g key={s} transform={mir(s)}>
            <path d="M118,60 C102,42 96,16 104,2 C122,10 130,36 128,58 Z" fill="url(#glass-g)" stroke="#FFFFFF" strokeOpacity=".7" strokeWidth="1.3" />
            <path d="M120,54 C112,38 108,22 108,10 M110,30 l-5,-4 M113,42 l6,-5" fill="none" stroke={c} strokeWidth="1.1" filter={G} />
          </g>
        ))}
      </g>
      <path d="M130,112 C96,120 80,172 70,230 C64,262 62,276 58,290 L202,290 C198,276 196,262 190,230 C180,172 164,120 130,112 Z" fill="url(#glass-g)" stroke="#FFFFFF" strokeOpacity=".55" strokeWidth="1.4" />
      <path d="M104,144 C96,192 92,240 90,290 M156,144 C164,192 168,240 170,290" stroke="#FFFFFF" strokeOpacity=".3" fill="none" />
      <path d="M118,128 C112,172 112,230 116,290" stroke={c} strokeOpacity=".5" strokeWidth="3" fill="none" />
      <ellipse cx="130" cy="84" rx="30" ry="36" fill="url(#glass-g)" stroke="#FFFFFF" strokeOpacity=".7" strokeWidth="1.4" />
      <path d="M112,64 C118,54 132,52 140,56" stroke="#FFFFFF" strokeOpacity=".85" strokeWidth="3" fill="none" strokeLinecap="round" />
      <ellipse cx="130" cy="96" rx="16" ry="18" fill={c} opacity=".16" />
      <Eyes uid="hare" y={86} gap={13} w={8} h={6} tilt={4} iris={c} glow={G} />
      <path d="M126,100 h8 l-4,5 Z" fill="#FF8AD0" opacity=".85" />
      {BOTH.map((s) => <path key={s} d="M120,104 q-16,-2 -28,4 M120,108 q-14,2 -24,10" fill="none" stroke="#FFFFFF" strokeOpacity=".5" strokeWidth=".9" transform={mir(s)} />)}
      <path d="M98,212 C108,228 152,228 162,212" stroke="#FFFFFF" strokeOpacity=".7" strokeWidth="5" fill="none" strokeLinecap="round" />
      <circle cx="130" cy="190" r="28" fill="#0E0A2A" stroke="#FFFFFF" strokeOpacity=".8" strokeWidth="1.6" />
      <g filter={`url(#smoke-${id})`}>
        {[0, 1, 2, 3].map((i) => <circle key={i} cx={122 + (i % 2) * 14} cy={184 + Math.floor(i / 2) * 12} r={9} fill={i % 2 ? c : '#9AF0FF'} opacity=".75" className="fig-swirl" style={{ animationDelay: `${i * 0.8}s` }} />)}
      </g>
      <path d="M112,176 C118,168 128,166 134,168" stroke="#FFFFFF" strokeOpacity=".8" strokeWidth="2" fill="none" />
    </Stage>
  );
}

/** The Leviathan Pilot: an axolotl in a brass diving helmet, gills glowing through the vents, a whale circling behind. */
export function LeviathanPilot(p: P) {
  const id = p.envoy.id, c = p.envoy.color, G = `url(#glow-${id})`, gilt = `url(#gilt-${id})`;
  const fronds: [number, number, number, number][] = [[84, 76, 44, 46], [76, 98, 30, 96], [84, 120, 44, 150]];
  return (
    <Stage {...p} motes={false}>
      <g className="fig-orbit-a" opacity=".55">
        <path d="M40,96 C60,74 110,70 150,80 C170,84 190,80 206,68 C200,84 204,96 214,104 C196,100 180,104 160,110 C120,120 70,118 40,96 Z" fill="#0B2A3A" stroke={c} strokeOpacity=".8" />
        {[70, 90, 110, 130].map((x) => <circle key={x} cx={x} cy={98} r="1.6" fill={c} />)}
      </g>
      {[0, 1, 2].map((i) => <circle key={i} cx="130" cy="96" r={62 + i * 16} fill="none" stroke={c} strokeOpacity={0.25 - i * 0.06} strokeDasharray="3 7" className="fig-breathe" style={{ animationDelay: `${i * 0.5}s` }} />)}
      <path d="M74,290 C70,230 82,170 130,160 C178,170 190,230 186,290 Z" fill="#1E3A4A" stroke={gilt} strokeWidth="1.6" />
      {[184, 214, 244, 274].map((y) => <path key={y} d={`M${80 - (y - 184) * 0.05},${y} C110,${y + 8} 150,${y + 8} ${180 + (y - 184) * 0.05},${y}`} stroke="#0B2230" strokeWidth="3" fill="none" />)}
      <Dots pts={[[100, 200], [160, 200], [112, 240], [148, 240], [130, 262], [96, 270], [164, 270]]} c={c} r={3.4} glow={G} />
      <path d="M88,180 C70,160 74,130 90,116 M172,180 C190,160 186,130 170,116" stroke="#5A4A2A" strokeWidth="7" fill="none" />
      <path d="M88,180 C70,160 74,130 90,116 M172,180 C190,160 186,130 170,116" stroke="#D9B26B" strokeWidth="1.4" strokeDasharray="3 4" fill="none" />
      {/* axolotl gill fronds through the helmet vents */}
      {BOTH.map((s) => (
        <g key={s} transform={mir(s)}>
          {fronds.map(([x0, y0, x1, y1], i) => {
            const a = (Math.atan2(y1 - y0, x1 - x0) * 180) / Math.PI;
            return (
              <g key={i} className="fig-sway" style={{ transformOrigin: `${x0}px ${y0}px`, animationDelay: `${i * 0.4}s`, animationDuration: '3s' }}>
                <path d={`M${x0},${y0} L${x1},${y1}`} stroke="#C2457E" strokeWidth="4" strokeLinecap="round" />
                {[0.35, 0.55, 0.75, 0.95].map((t) => { const x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t; return <ellipse key={t} cx={x} cy={y} rx="2.2" ry="7" fill="#FF8AD0" opacity=".85" transform={`rotate(${a} ${x} ${y})`} />; })}
                <circle cx={x1} cy={y1} r="3" fill={c} filter={G} className="fig-twinkle" />
              </g>
            );
          })}
        </g>
      ))}
      <circle cx="130" cy="98" r="58" fill={gilt} />
      <circle cx="130" cy="98" r="52" fill="#3A2E14" />
      {BOTH.map((s) => [80, 98, 116].map((y) => <rect key={`${s}${y}`} x={s < 0 ? 76 : 178} y={y - 3} width="6" height="6" rx="1" fill="#1A1408" />))}
      <circle cx="130" cy="98" r="36" fill="#03141C" stroke={gilt} strokeWidth="6" />
      {/* the axolotl pilot inside */}
      <circle cx="130" cy="102" r="29" fill="#F38BBE" />
      <path d="M102,98 C108,80 152,80 158,98" fill="#FFB3D6" opacity=".6" />
      <g className="fig-blink">
        {BOTH.map((s) => <g key={s}><circle cx={130 + s * 15} cy="98" r="5" fill="#140A20" /><circle cx={130 + s * 15 - 1.6} cy="96.4" r="1.7" fill="#fff" /></g>)}
      </g>
      {BOTH.map((s) => <ellipse key={s} cx={130 + s * 21} cy="108" rx="5" ry="2.6" fill="#FF5FA2" opacity=".5" />)}
      <path d="M116,110 q14,9 28,0" fill="none" stroke="#5A1A3A" strokeWidth="2" strokeLinecap="round" />
      <circle cx="130" cy="98" r="30" fill={c} opacity=".12" />
      <path d="M108,80 C116,74 126,72 134,74" stroke="#FFFFFF" strokeOpacity=".6" strokeWidth="3" fill="none" strokeLinecap="round" />
      {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => <circle key={a} cx={130 + 44 * Math.cos(rad(a))} cy={98 + 44 * Math.sin(rad(a))} r="3" fill="#FFF1B8" />)}
      <rect x="118" y="38" width="24" height="8" rx="3" fill={gilt} />
      {[110, 150, 132, 96, 168].map((x, i) => <circle key={i} cx={x} cy={240} r={3 + (i % 3)} fill="none" stroke={c} strokeOpacity=".8" className="fig-mote" style={{ animationDelay: `${i * 0.7}s` }} />)}
    </Stage>
  );
}

/** The Ironbloom: a mech-botanist in a hedgehog helm of steel quills, armour overgrown with glowing flora. */
export function Ironbloom(p: P) {
  const id = p.envoy.id, c = p.envoy.color, G = `url(#glow-${id})`;
  const flower = (x: number, y: number, s: number, col: string, k: number) => (
    <g key={`${x}-${y}`} transform={`translate(${x} ${y}) scale(${s})`} filter={G}>
      {[0, 72, 144, 216, 288].map((a) => <ellipse key={a} cx="0" cy="-6" rx="3.4" ry="6" fill={col} transform={`rotate(${a})`} opacity=".9" />)}
      <circle r="3" fill="#FFF1B8" className="fig-twinkle" style={{ animationDelay: `${k * 0.4}s` }} />
    </g>
  );
  const quills = Array.from({ length: 17 }, (_, i) => {
    const a = rad(186 + i * 10.5);
    const pt = (r: number, t: number) => `${(130 + r * Math.cos(t)).toFixed(1)},${(104 + r * Math.sin(t)).toFixed(1)}`;
    return { d: `M${pt(40, a - 0.09)} L${pt(68 + (i % 2) * 6, a)} L${pt(40, a + 0.09)} Z`, tip: [130 + (68 + (i % 2) * 6) * Math.cos(a), 104 + (68 + (i % 2) * 6) * Math.sin(a)] as [number, number] };
  });
  return (
    <Stage {...p}>
      <path d="M70,290 L78,196 L100,166 L160,166 L182,196 L190,290 Z" fill="#2E3A44" stroke="#9AA8B4" strokeWidth="1.4" />
      <path d="M100,166 L130,190 L160,166 M130,190 V290 M78,226 H182 M84,258 H176" stroke="#5A6A78" strokeWidth="2" fill="none" />
      <path d="M60,178 L98,170 L96,208 L64,214 Z M200,178 L162,170 L164,208 L196,214 Z" fill="#3A4652" stroke="#9AA8B4" />
      <circle cx="130" cy="214" r="10" fill={c} filter={G} className="fig-twinkle" />
      <path d="M84,290 C70,240 110,226 92,190 C80,168 96,150 100,140" stroke="#2F7A3A" strokeWidth="4" fill="none" />
      <path d="M178,290 C190,250 152,232 170,196 C184,170 166,152 160,142" stroke="#2F7A3A" strokeWidth="4" fill="none" />
      {[[92, 250], [104, 200], [170, 240], [164, 186]].map(([x, y], i) => <path key={i} d={`M${x},${y} q${i % 2 ? 12 : -12},-6 ${i % 2 ? 16 : -16},4 q${i % 2 ? -8 : 8},6 ${i % 2 ? -16 : 16},-4`} fill="#3FA04A" />)}
      {/* hedgehog quills */}
      {quills.map((q, i) => <path key={i} d={q.d} fill="#6E7C88" stroke="#B4C2CC" strokeWidth=".6" />)}
      <Dots pts={quills.filter((_, i) => i % 2).map((q) => q.tip)} c={c} r={1.8} glow={G} />
      {flower(84, 70, 0.9, '#FF8AD0', 0)}{flower(118, 44, 1, c, 1)}{flower(158, 48, 0.9, '#FFD36B', 2)}{flower(184, 84, 0.85, '#9AF0FF', 3)}
      {/* helm with a pointed snout */}
      <path d="M88,104 C88,74 106,56 130,56 C154,56 172,74 172,104 C172,128 152,150 130,172 C108,150 88,128 88,104 Z" fill="#36444F" stroke="#B4C2CC" strokeWidth="1.6" />
      <path d="M130,58 V84 M100,70 L112,84 M160,70 L148,84" stroke="#5A6A78" strokeWidth="2" />
      <path d="M98,96 C110,88 150,88 162,96 L156,114 C144,108 116,108 104,114 Z" fill="#03100A" />
      <Eyes uid="irn" y={102} gap={17} w={9} h={7} tilt={8} iris={c} glow={G} />
      <path d="M118,128 L130,150 L142,128" stroke="#5A6A78" strokeWidth="1.6" fill="none" />
      <ellipse cx="130" cy="164" rx="6" ry="4.5" fill={c} filter={G} />
      {flower(96, 150, 0.9, c, 4)}{flower(176, 262, 1, '#9AF0FF', 5)}{flower(92, 236, 0.9, '#FF8AD0', 6)}
    </Stage>
  );
}

/** The Assayer: a clockwork raccoon appraiser with jeweller's loupes in its mask and a ringed brass tail. */
export function Assayer(p: P) {
  const id = p.envoy.id, c = p.envoy.color, G = `url(#glow-${id})`, gilt = `url(#gilt-${id})`;
  const gear = (x: number, y: number, r: number, k: number, rev = false) => (
    <g key={`${x}${y}`} className="fig-gear" style={{ transformOrigin: `${x}px ${y}px`, animationDirection: rev ? 'reverse' : undefined, animationDuration: `${6 + k * 2}s` }}>
      <circle cx={x} cy={y} r={r} fill="none" stroke={gilt} strokeWidth={r * 0.35} strokeDasharray={`${r * 0.4} ${r * 0.3}`} />
      <circle cx={x} cy={y} r={r * 0.62} fill="#2A1E0E" stroke={gilt} strokeWidth="1.4" />
      <circle cx={x} cy={y} r={r * 0.18} fill={gilt} />
    </g>
  );
  const tail = Array.from({ length: 10 }, (_, i) => {
    const t = i / 9, u = 1 - t;
    const x = u * u * 150 + 2 * u * t * 238 + t * t * 212, y = u * u * 276 + 2 * u * t * 250 + t * t * 160;
    return { x, y, r: 13 - t * 6, dark: i % 2 === 1 };
  });
  return (
    <Stage {...p}>
      {tail.map((s, i) => <circle key={i} cx={s.x} cy={s.y} r={s.r} fill={s.dark ? '#2A1E0E' : gilt} stroke="#8A6A2E" strokeWidth=".8" />)}
      <circle cx={tail[9].x} cy={tail[9].y} r="3" fill={c} filter={G} className="fig-twinkle" />
      <path d="M76,290 C74,230 86,178 130,168 C174,178 186,230 184,290 Z" fill="#2A2034" stroke={gilt} strokeWidth="1.4" />
      <path d="M130,168 L112,214 L130,290 L148,214 Z" fill="#14101C" />
      <circle cx="130" cy="226" r="34" fill="#120C08" stroke={gilt} strokeWidth="2" />
      {gear(120, 218, 16, 0)}{gear(144, 236, 11, 1, true)}{gear(124, 246, 8, 2, true)}
      <g className="fig-pendulum" style={{ transformOrigin: '130px 262px' }}>
        <path d="M130,262 V284" stroke={gilt} strokeWidth="1.6" /><circle cx="130" cy="286" r="4.5" fill={c} />
      </g>
      {/* raccoon ears */}
      {BOTH.map((s) => (
        <g key={s} transform={mir(s)}>
          <path d="M90,84 C80,60 86,40 100,34 C112,44 116,62 114,78 Z" fill="#3A2C18" stroke={gilt} strokeWidth="1.6" />
          <path d="M95,76 C89,60 92,48 100,42 C106,50 108,62 106,72 Z" fill="#120C08" />
        </g>
      ))}
      {/* brass raccoon head */}
      <path d="M84,104 C84,70 106,52 130,52 C154,52 176,70 176,104 C176,128 158,150 130,162 C102,150 84,128 84,104 Z" fill="#3A2C18" stroke={gilt} strokeWidth="2" />
      {[72, 86].map((y) => <path key={y} d={`M${100 - (y - 72) * 0.4},${y} H${160 + (y - 72) * 0.4}`} stroke="#5A4626" strokeWidth="1" />)}
      <path d="M84,100 C96,84 116,88 130,98 C144,88 164,84 176,100 C166,120 146,120 130,112 C114,120 94,120 84,100 Z" fill="#120C08" />
      {BOTH.map((s) => <path key={s} d="M96,82 q14,-8 26,0" fill="none" stroke="#FFF1B8" strokeWidth="2.6" strokeLinecap="round" opacity=".85" transform={mir(s)} />)}
      <path d="M108,132 C116,152 144,152 152,132 C142,124 118,124 108,132 Z" fill="#C9A86A" />
      <ellipse cx="130" cy="132" rx="6" ry="4" fill="#120C08" />
      <path d="M124,142 q6,4 12,0" stroke="#5A4626" strokeWidth="1.4" fill="none" />
      {/* loupe eyes: one big, one small */}
      <g className="fig-blink">
        <RoundEye uid="as-l" cx={110} cy={102} r={12} iris={c} ring={gilt} glow={G} ringW={5} />
        <RoundEye uid="as-r" cx={152} cy={104} r={7.5} iris={c} ring={gilt} glow={G} ringW={3.5} />
      </g>
      <path d="M93,102 H76 M152,116 C150,140 164,150 170,170" stroke={gilt} strokeWidth="1.4" fill="none" />
      <g transform="translate(196 168)" filter={G}>
        <polygon points="0,-12 10,-4 6,10 -6,10 -10,-4" fill={c} opacity=".9" className="fig-twinkle" />
        <path d="M-10,-4 L10,-4 M0,-12 L-6,10 M0,-12 L6,10" stroke="#FFFFFF" strokeOpacity=".7" />
      </g>
      <path d="M172,196 C184,188 188,180 190,176" stroke="#2A2034" strokeWidth="10" strokeLinecap="round" fill="none" />
    </Stage>
  );
}

/** The Moth Sovereign: a velvet-winged moth monarch drawn to light. */
export function MothSovereign(p: P) {
  const id = p.envoy.id, c = p.envoy.color, G = `url(#glow-${id})`, gilt = `url(#gilt-${id})`;
  return (
    <Stage {...p} motes={false}>
      <g className="fig-wing" style={{ transformOrigin: '130px 150px' }}>
        {BOTH.map((s) => (
          <g key={s} transform={s < 0 ? MIRROR : undefined}>
            <path d="M134,140 C160,70 230,40 250,72 C262,96 240,140 196,160 C176,168 150,160 134,150 Z" fill="#3A2E6A" stroke={c} strokeOpacity=".7" />
            <path d="M134,156 C170,160 220,176 226,214 C230,244 196,256 172,238 C152,222 140,190 134,164 Z" fill="#2C2458" stroke={c} strokeOpacity=".6" />
            <circle cx="206" cy="96" r="16" fill="#B9A3FF" opacity=".7" /><circle cx="206" cy="96" r="9" fill="#1A1440" /><circle cx="206" cy="96" r="3.4" fill="#FFFFFF" className="fig-twinkle" />
            <circle cx="194" cy="210" r="10" fill="#FFD36B" opacity=".6" /><circle cx="194" cy="210" r="4" fill="#1A1440" />
            {[0, 1, 2, 3].map((i) => <path key={i} d={`M140,${148 + i * 2} C${170 + i * 14},${120 - i * 14} ${200 + i * 10},${90 - i * 10} ${230 + i * 4},${80 - i * 2}`} stroke={c} strokeOpacity=".25" fill="none" />)}
            <path d="M134,140 C160,70 230,40 250,72" stroke="#FFFFFF" strokeOpacity=".35" strokeWidth="2" fill="none" />
          </g>
        ))}
      </g>
      <ellipse cx="130" cy="196" rx="20" ry="62" fill="#E8E0F4" />
      {[150, 170, 190, 210, 230].map((y) => <path key={y} d={`M${112 + (y - 150) * 0.05},${y} Q130,${y + 6} ${148 - (y - 150) * 0.05},${y}`} stroke="#B9A3FF" strokeWidth="2" fill="none" />)}
      <ellipse cx="130" cy="128" rx="24" ry="22" fill="#F4F0FF" />
      <path d="M108,128 C112,116 122,110 130,110 C138,110 148,116 152,128" fill="#FFFFFF" opacity=".7" />
      {BOTH.map((s) => (
        <g key={s}>
          <path d={`M${130 + s * 8},110 C${130 + s * 20},80 ${130 + s * 40},60 ${130 + s * 58},52`} stroke="#E8E0F4" strokeWidth="2" fill="none" />
          {Array.from({ length: 8 }, (_, i) => { const t = i / 8; const x = 130 + s * (10 + t * 46), y = 106 - t * 52; return <path key={i} d={`M${x},${y} l${s * 6},-8 M${x},${y} l${-s * 3},-9`} stroke="#E8E0F4" strokeOpacity=".8" strokeWidth="1" />; })}
          <circle cx={130 + s * 58} cy="52" r="2.6" fill={c} filter={G} className="fig-twinkle" />
        </g>
      ))}
      <path d="M112,112 L116,96 L124,106 L130,92 L136,106 L144,96 L148,112 Z" fill={gilt} />
      <circle cx="130" cy="98" r="2.4" fill={c} filter={G} />
      <Eyes uid="moth" y={130} gap={11} w={8} h={8} tilt={14} iris="#B9A3FF" glow={G} />
      {Array.from({ length: 10 }, (_, i) => <circle key={i} cx={40 + i * 20} cy={250} r={1.4 + (i % 3) * 0.6} fill={i % 2 ? '#FFF1B8' : c} className="fig-mote" style={{ animationDelay: `${i * 0.4}s` }} />)}
    </Stage>
  );
}

/** The Broker of Shadows: a smoke-cat in a tailored suit and hat, gold eyes, coins orbiting. */
export function BrokerOfShadows(p: P) {
  const id = p.envoy.id, c = p.envoy.color, G = `url(#glow-${id})`, gilt = `url(#gilt-${id})`, S = `url(#smoke-${id})`;
  return (
    <Stage {...p} motes={false}>
      <g className="fig-orbit-c">
        {[0, 60, 120, 180, 240, 300].map((a, i) => {
          const x = 130 + 108 * Math.cos(rad(a)), y = 150 + 30 * Math.sin(rad(a));
          return <g key={a} className="fig-coin" style={{ animationDelay: `${i * 0.3}s`, transformOrigin: `${x}px ${y}px` }}><circle cx={x} cy={y} r="9" fill={gilt} /><circle cx={x} cy={y} r="5.5" fill="none" stroke="#8A6A2E" strokeWidth="1.1" /></g>;
        })}
      </g>
      {/* smoky cat tail */}
      <path d="M176,276 C214,266 226,226 210,196 C202,182 188,186 194,198" fill="none" stroke="#1A0A30" strokeWidth="14" strokeLinecap="round" filter={S} />
      <path d="M176,276 C214,266 226,226 210,196 C202,182 188,186 194,198" fill="none" stroke="#2A1450" strokeWidth="8" strokeLinecap="round" />
      <path d="M180,272 C212,262 222,226 208,200" fill="none" stroke={c} strokeOpacity=".6" strokeWidth="1.2" filter={G} />
      <g filter={S} opacity=".7">
        {[0, 1, 2, 3, 4].map((i) => <circle key={i} cx={96 + i * 17} cy={176 - (i % 2) * 8} r={16 + (i % 3) * 4} fill={i % 2 ? '#3A1A6A' : '#1A0A30'} className="fig-swirl" style={{ animationDelay: `${i * 0.6}s` }} />)}
      </g>
      <path d="M70,290 C70,226 86,180 130,170 C174,180 190,226 190,290 Z" fill="#14101E" stroke={c} strokeOpacity=".5" />
      <path d="M130,170 L104,186 L118,250 L130,200 L142,250 L156,186 Z" fill="#0A0812" />
      <path d="M130,176 L120,194 L130,206 L140,194 Z" fill="#E8E0F4" />
      <path d="M130,200 L124,214 L130,252 L136,214 Z" fill={c} />
      <path d="M104,186 L96,214 L118,250 M156,186 L164,214 L142,250" stroke="#2A2238" strokeWidth="2" fill="none" />
      <path d="M150,212 h14" stroke="#E8E0F4" strokeWidth="3" />
      {[230, 250, 270].map((y) => <circle key={y} cx="130" cy={y + 4} r="2" fill={gilt} />)}
      {/* smoke-cat head */}
      <ellipse cx="130" cy="122" rx="38" ry="42" fill="#0E0A1A" filter={S} />
      {BOTH.map((s) => (
        <g key={s} transform={mir(s)}>
          <path d="M96,104 C90,80 92,60 100,46 C114,58 122,76 122,94 Z" fill="#120C22" stroke={c} strokeOpacity=".5" />
          <path d="M100,94 C98,78 99,66 102,58" fill="none" stroke="#C86FFF" strokeWidth="1.2" opacity=".7" filter={G} />
        </g>
      ))}
      <path d="M130,84 C156,84 162,106 160,126 C158,148 146,160 130,162 C114,160 102,148 100,126 C98,106 104,84 130,84 Z" fill="#120C22" />
      <g transform="rotate(-8 130 74)">
        <ellipse cx="130" cy="78" rx="30" ry="5" fill="#0A0812" />
        <path d="M112,78 C112,56 118,48 130,48 C142,48 148,56 148,78 Z" fill="#0A0812" />
        <rect x="112" y="68" width="36" height="6" fill={c} opacity=".75" />
      </g>
      <Eyes uid="cat" y={118} gap={15} w={10} h={7.5} tilt={14} iris="#FFD36B" glow={G} />
      <path d="M126,134 h8 l-4,4 Z" fill="#C86FFF" />
      <path d="M122,142 q4,4 8,0 q4,4 8,0" fill="none" stroke={c} strokeOpacity=".75" strokeWidth="1.4" />
      {BOTH.map((s) => <path key={s} d="M116,136 l-26,-4 M116,141 l-24,4" stroke="#C9B4F0" strokeOpacity=".5" strokeWidth="1" transform={mir(s)} />)}
      {[60, 200, 100, 160].map((x, i) => <circle key={i} cx={x} cy={250} r={6} fill="#2A1450" opacity=".7" filter={S} className="fig-mote" style={{ animationDelay: `${i * 0.9}s` }} />)}
    </Stage>
  );
}
