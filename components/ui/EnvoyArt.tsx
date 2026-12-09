'use client';
// Envoy portraits: sleek alien creatures with bioluminescent markings, in the same night-glow style as the vistas.
// All share a 260×290 frame. Original designs; each keeps the animal named in its description.
import type * as React from 'react';
import type { Envoy } from '@/engine/types';

type P = { envoy: Envoy; charging: boolean };

const MIRROR = 'matrix(-1 0 0 1 260 0)';
const BOTH = [-1, 1] as const;
const mir = (s: number) => (s > 0 ? MIRROR : undefined);

function star(x: number, y: number, s: number) {
  return `M${x},${y - s} Q${x},${y} ${x + s},${y} Q${x},${y} ${x},${y + s} Q${x},${y} ${x - s},${y} Q${x},${y} ${x},${y - s} Z`;
}

/** Almond eyes with a luminous iris, round pupil and a glint. Outer corners lifted. */
function Eyes({ uid, x = 130, y, gap, w, h, tilt = 10, iris, glow }: { uid: string; x?: number; y: number; gap: number; w: number; h: number; tilt?: number; iris: string; glow: string }) {
  return (
    <g>
      <defs>
        <radialGradient id={`eye-${uid}`} cx="50%" cy="50%" r="60%"><stop offset="0" stopColor="#FFFBEA" /><stop offset=".35" stopColor={iris} /><stop offset="1" stopColor="#140E3A" /></radialGradient>
      </defs>
      <g className="fig-blink">
        {BOTH.map((s) => {
          const cx = x + s * gap;
          return (
            <g key={s} transform={`rotate(${-s * tilt} ${cx} ${y})`}>
              <path d={`M${cx - w},${y} Q${cx},${y - h * 1.5} ${cx + w},${y} Q${cx},${y + h * 1.2} ${cx - w},${y} Z`} fill={`url(#eye-${uid})`} filter={glow} />
              <ellipse cx={cx} cy={y - h * 0.05} rx={h * 0.42} ry={h * 0.5} fill="#06041A" />
              <circle cx={cx - h * 0.22} cy={y - h * 0.28} r={h * 0.16} fill="#fff" />
            </g>
          );
        })}
      </g>
    </g>
  );
}

/** Glowing freckle dots, the signature bioluminescent markings. */
function Dots({ pts, c, r = 1.8, glow }: { pts: [number, number][]; c: string; r?: number; glow: string }) {
  return <g filter={glow}>{pts.map(([x, y], i) => <circle key={i} cx={x} cy={y} r={r} fill={c} className="fig-twinkle" style={{ animationDelay: `${(i % 7) * 0.35}s`, animationDuration: '3.2s' }} />)}</g>;
}
const sym = (pts: [number, number][]): [number, number][] => [...pts, ...pts.map(([x, y]) => [260 - x, y] as [number, number])];
const line = (x0: number, y0: number, x1: number, y1: number, n: number): [number, number][] => Array.from({ length: n }, (_, i) => [x0 + ((x1 - x0) * i) / (n - 1), y0 + ((y1 - y0) * i) / (n - 1)]);

function Sparkles({ c }: { c: string }) {
  const pts: [number, number, number][] = [[40, 80, 9], [220, 70, 11], [30, 190, 7], [232, 180, 8], [70, 30, 6], [195, 250, 7], [60, 250, 6], [130, 16, 8]];
  return <g>{pts.map(([x, y, s], i) => <path key={i} d={star(x, y, s)} fill={i % 2 ? '#FFF6D8' : c} className="fig-twinkle" style={{ animationDelay: `${i * 0.15}s`, animationDuration: '.9s' }} />)}</g>;
}

function Spores({ c }: { c: string }) {
  return <>{[40, 70, 190, 215, 100, 165, 230, 26].map((x, i) => <circle key={i} cx={x} cy={256} r={i % 2 ? 1.6 : 2.4} fill={i % 3 ? c : '#9AF0FF'} className="fig-mote" style={{ animationDelay: `${i * 0.5}s`, animationDuration: `${3.6 + (i % 3) * 0.9}s` }} />)}</>;
}

function Stage({ envoy, charging, children }: P & { children: React.ReactNode }) {
  const c = envoy.color, id = envoy.id;
  return (
    <>
      <defs>
        <radialGradient id={`halo-${id}`} cx="50%" cy="50%" r="50%"><stop offset="0" stopColor={c} stopOpacity=".32" /><stop offset=".55" stopColor="#3CF2D6" stopOpacity=".06" /><stop offset="1" stopColor={c} stopOpacity="0" /></radialGradient>
        <linearGradient id={`gilt-${id}`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#FFF1B8" /><stop offset=".5" stopColor="#E7C178" /><stop offset="1" stopColor="#B88A3E" /></linearGradient>
        <filter id={`glow-${id}`} x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="2.4" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge></filter>
      </defs>
      <circle cx="130" cy="150" r="128" fill={`url(#halo-${id})`} className="fig-breathe" />
      <ellipse cx="130" cy="280" rx="70" ry="7" fill="#3CF2D6" opacity=".12" />
      <Spores c={c} />
      <g className="fig-bob">{children}</g>
      {charging && <Sparkles c={c} />}
    </>
  );
}

const skin = (id: string, a: string, b: string) => <linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={a} /><stop offset="1" stopColor={b} /></linearGradient>;

/** The Cartographer: a tall night-owl whose folded wings carry a glowing star map, ringed by a brass orbit. */
export function Cartographer(p: P) {
  const id = p.envoy.id, c = p.envoy.color, G = `url(#glow-${id})`;
  return (
    <Stage {...p}>
      <defs>{skin('owl-b', '#2E3C92', '#0F1542')}{skin('owl-f', '#C9D6FF', '#5A6CC0')}</defs>
      <ellipse cx="130" cy="156" rx="108" ry="22" fill="none" stroke={`url(#gilt-${id})`} strokeWidth="2.5" opacity=".5" transform="rotate(-12 130 156)" />
      {BOTH.map((s) => (
        <g key={s} transform={mir(s)}>
          <path d="M106,104 C96,74 84,54 64,38 C76,62 86,86 96,110 Z" fill="url(#owl-b)" />
          <path d="M100,98 C92,76 82,60 68,46" fill="none" stroke={c} strokeWidth="1.4" filter={G} opacity=".9" />
          <path d="M94,138 C60,170 54,238 78,286 C90,246 98,196 108,160 Z" fill="#17204E" />
          <path d="M84,186 L74,214 L86,246 L80,268 M84,186 L96,204" fill="none" stroke="#9AF0FF" strokeWidth=".9" opacity=".55" />
        </g>
      ))}
      <Dots pts={sym([[84, 186], [74, 214], [86, 246], [80, 268], [96, 204]])} c="#BFF6FF" r={2} glow={G} />
      <path d="M130,88 C170,88 188,130 184,182 C180,236 158,266 130,274 C102,266 80,236 76,182 C72,130 90,88 130,88 Z" fill="url(#owl-b)" />
      {[[22, 196], [18, 214], [14, 232], [9, 250]].map(([w, y]) => <path key={y} d={`M${130 - w},${y} L130,${y + 7} L${130 + w},${y}`} fill="none" stroke={c} strokeWidth="1.5" opacity=".75" filter={G} />)}
      <path d="M130,100 C150,88 178,98 178,128 C178,158 152,178 130,186 C108,178 82,158 82,128 C82,98 110,88 130,100 Z" fill="url(#owl-f)" opacity=".92" />
      <path d="M130,100 C150,88 178,98 178,128 C178,158 152,178 130,186 C108,178 82,158 82,128 C82,98 110,88 130,100 Z" fill="none" stroke="#9AF0FF" strokeWidth="1.4" opacity=".8" filter={G} />
      <path d="M130,104 L130,148" stroke="#5A6CC0" strokeWidth="2" />
      <Eyes uid="owl" y={130} gap={24} w={15} h={11} tilt={8} iris="#FFC24A" glow={G} />
      <Dots pts={sym([[100, 150], [106, 155], [113, 158]])} c="#3CF2D6" r={1.5} glow={G} />
      <path d="M126,150 L134,150 L130,166 Z" fill={`url(#gilt-${id})`} />
      <path d={star(130, 82, 6)} fill="#FFE9A8" className="fig-twinkle" filter={G} />
      {BOTH.map((s) => <path key={s} d={`M${130 + s * 14 - 6},272 l3,8 3,-6 3,6 3,-8`} fill="none" stroke={`url(#gilt-${id})`} strokeWidth="2" />)}
    </Stage>
  );
}

/** The Lantern Fox: a long-eared night fox; nine fibre-fine tails end in lantern-glow tips. */
export function LanternFox(p: P) {
  const id = p.envoy.id, c = p.envoy.color, G = `url(#glow-${id})`;
  return (
    <Stage {...p}>
      <defs>{skin('fox-s', '#2E2870', '#100E34')}{skin('fox-h', '#3A3486', '#1A1648')}</defs>
      {Array.from({ length: 9 }, (_, i) => (
        <g key={i} transform={`rotate(${-72 + i * 18} 130 250)`}>
          <g className="fig-sway" style={{ animationDelay: `${i * 0.22}s`, transformOrigin: '130px 250px' }}>
            <path d="M130,250 C116,214 118,170 130,128 C142,170 144,214 130,250 Z" fill="#231E5A" stroke={c} strokeOpacity=".55" strokeWidth="1" />
            <path d="M130,246 C127,212 133,174 130,138" fill="none" stroke={c} strokeWidth="1.2" opacity=".75" filter={G} />
            <ellipse cx="130" cy="130" rx="4.5" ry="9" fill="#FFE2B0" filter={G} className="fig-twinkle" style={{ animationDelay: `${i * 0.3}s` }} />
          </g>
        </g>
      ))}
      <path d="M130,176 C158,178 178,212 174,248 C172,268 158,280 130,282 C102,280 88,268 86,248 C82,212 102,178 130,176 Z" fill="url(#fox-s)" />
      {[214, 234].map((y, i) => <path key={y} d={`M${104 - i * 4},${y} q${26 + i * 4},14 ${52 + i * 8},0`} fill="none" stroke={c} strokeWidth="1.4" opacity=".6" filter={G} />)}
      {BOTH.map((s) => <path key={s} d="M110,222 C110,250 108,270 106,283 L120,283 C120,266 122,246 122,224 Z" fill="url(#fox-h)" transform={mir(s)} />)}
      <Dots pts={sym([[113, 280], [116, 250]])} c={c} glow={G} />
      <path d="M112,168 C112,190 118,204 130,212 C142,204 148,190 148,168 Z" fill="url(#fox-s)" />
      {BOTH.map((s) => (
        <g key={s} transform={mir(s)}>
          <path d="M98,120 C84,100 78,74 82,46 C102,58 118,84 122,108 Z" fill="url(#fox-h)" />
          <path d="M97,112 C88,96 84,76 86,56 C100,68 110,86 114,104 Z" fill={c} opacity=".16" />
          <path d="M96,108 C90,92 87,76 87,60 M90,84 l-5,-4 M93,96 l5,-5" fill="none" stroke={c} strokeWidth="1.2" filter={G} />
        </g>
      ))}
      <path d="M130,96 C156,96 172,112 182,144 C170,148 158,160 130,198 C102,160 90,148 78,144 C88,112 104,96 130,96 Z" fill="url(#fox-h)" />
      <path d="M130,104 L130,160" stroke={c} strokeWidth="1" opacity=".45" filter={G} />
      <Dots pts={sym([...line(112, 110, 124, 158, 5), [100, 150], [106, 158]])} c={c} r={1.6} glow={G} />
      <Eyes uid="fox" y={136} gap={22} w={13} h={9} tilt={14} iris="#FFB067" glow={G} />
      <ellipse cx="130" cy="188" rx="5" ry="3.5" fill="#06041A" />
      <circle cx="128" cy="187" r="1.2" fill={c} />
    </Stage>
  );
}

/** The Glass Oracle: a long-eared hare whose ears are glassy membranes veined with light; a smoky sphere floats before it. */
export function GlassOracle(p: P) {
  const id = p.envoy.id, c = p.envoy.color, G = `url(#glow-${id})`;
  return (
    <Stage {...p}>
      <defs>
        {skin('hare-s', '#25337E', '#0E1440')}
        <radialGradient id="hare-orb" cx="40%" cy="35%" r="70%"><stop offset="0" stopColor="#FFFFFF" /><stop offset=".4" stopColor={c} /><stop offset="1" stopColor="#1E1460" /></radialGradient>
      </defs>
      <g className="fig-sway" style={{ transformOrigin: '130px 112px', animationDuration: '3.4s' }}>
        {BOTH.map((s) => (
          <g key={s} transform={mir(s)}>
            <path d="M112,112 C96,72 92,32 102,6 C118,30 124,70 122,106 Z" fill={c} fillOpacity=".22" stroke={c} strokeOpacity=".75" strokeWidth="1.2" filter={G} />
            <path d="M108,102 C102,72 100,46 103,20 M104,62 l-6,-8 M105,78 l7,-8 M103,44 l6,-7 M106,90 l-7,-6" fill="none" stroke="#E4DAFF" strokeWidth="1.1" filter={G} />
          </g>
        ))}
      </g>
      <path d="M130,170 C156,172 170,206 168,240 C166,266 152,280 130,282 C108,280 94,266 92,240 C90,206 104,172 130,170 Z" fill="url(#hare-s)" />
      {BOTH.map((s) => <path key={s} d="M150,244 c10,-14 -4,-28 -16,-16" fill="none" stroke={c} strokeWidth="1.4" opacity=".7" filter={G} transform={mir(s)} />)}
      <path d="M130,98 C156,98 170,118 168,140 C166,162 148,184 130,190 C112,184 94,162 92,140 C90,118 104,98 130,98 Z" fill="url(#hare-s)" />
      <Dots pts={[...sym([[104, 152], [108, 158], [114, 162], [104, 124], [110, 118]]), [130, 108], [124, 114], [136, 114]]} c="#E4DAFF" r={1.5} glow={G} />
      <Eyes uid="hare" y={138} gap={22} w={13} h={10} tilt={6} iris={c} glow={G} />
      <ellipse cx="130" cy="176" rx="4" ry="3" fill="#06041A" />
      {BOTH.map((s) => <path key={s} d="M114,178 q-22,-2 -36,8 M114,182 q-18,4 -28,14" fill="none" stroke={c} strokeWidth=".9" opacity=".6" filter={G} transform={mir(s)} />)}
      <circle cx="130" cy="236" r="21" fill="url(#hare-orb)" filter={G} />
      {[0, 1, 2].map((i) => <circle key={i} cx={124 + i * 6} cy={238 - (i % 2) * 6} r={6} fill="#fff" opacity=".35" className="fig-swirl" style={{ animationDelay: `${i * 0.7}s` }} />)}
      {BOTH.map((s) => <ellipse key={s} cx={130 + s * 22} cy="250" rx="7" ry="10" fill="#1C2766" />)}
    </Stage>
  );
}

/** The Leviathan Pilot: a deep-sea salamander with glowing gill fronds and a finned, spotted tail. */
export function LeviathanPilot(p: P) {
  const id = p.envoy.id, c = p.envoy.color, G = `url(#glow-${id})`;
  const fronds: [number, number, number, number][] = [[82, 128, 42, 92], [78, 148, 30, 146], [82, 168, 44, 200]];
  const tail = 'M116,182 C100,222 110,258 146,264 C180,268 200,244 188,220';
  return (
    <Stage {...p}>
      <defs>{skin('axo-h', '#17607E', '#0B2842')}</defs>
      <path d={tail} fill="none" stroke={c} strokeOpacity=".16" strokeWidth="44" strokeLinecap="round" />
      <path d={tail} fill="none" stroke="#0F3552" strokeWidth="28" strokeLinecap="round" />
      <path d={tail} fill="none" stroke={c} strokeWidth="1.2" opacity=".5" strokeDasharray="2 10" filter={G} />
      <Dots pts={[[108, 214], [114, 240], [132, 256], [156, 261], [176, 252], [186, 232]]} c={c} r={2.4} glow={G} />
      {BOTH.map((s) => (
        <g key={s} transform={mir(s)}>
          {fronds.map(([x0, y0, x1, y1], i) => {
            const a = (Math.atan2(y1 - y0, x1 - x0) * 180) / Math.PI;
            return (
              <g key={i} className="fig-sway" style={{ transformOrigin: `${x0}px ${y0}px`, animationDelay: `${i * 0.4}s`, animationDuration: '3s' }}>
                <path d={`M${x0},${y0} L${x1},${y1}`} stroke="#0F3552" strokeWidth="4" strokeLinecap="round" />
                {[0.3, 0.5, 0.7, 0.9].map((t) => {
                  const x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t;
                  return <ellipse key={t} cx={x} cy={y} rx="2" ry="7" fill={c} opacity=".55" transform={`rotate(${a} ${x} ${y})`} filter={G} />;
                })}
                <circle cx={x1} cy={y1} r="3" fill="#BFFFF4" filter={G} className="fig-twinkle" />
              </g>
            );
          })}
        </g>
      ))}
      <path d="M130,104 C168,104 186,124 184,148 C182,172 160,188 130,190 C100,188 78,172 76,148 C74,124 92,104 130,104 Z" fill="url(#axo-h)" />
      <Dots pts={sym([[104, 118], [112, 112], [96, 128], [108, 166], [100, 158]])} c={c} r={1.7} glow={G} />
      <path d="M130,110 L130,130" stroke={c} strokeWidth="1" opacity=".5" filter={G} />
      <Eyes uid="axo" y={140} gap={32} w={10} h={8} tilt={4} iris={c} glow={G} />
      <path d="M114,168 q16,7 32,0" fill="none" stroke="#051426" strokeWidth="2" strokeLinecap="round" />
      {[[56, 70, 5], [206, 110, 4], [196, 76, 3], [70, 46, 3]].map(([x, y, r], i) => <circle key={i} cx={x} cy={y} r={r} fill="none" stroke="#AEF6FF" strokeOpacity=".6" className="fig-twinkle" style={{ animationDelay: `${i * 0.6}s` }} />)}
    </Stage>
  );
}

/** The Ironbloom: an armour-plated grazer whose shell has become a garden of glowing fronds and caps. */
export function Ironbloom(p: P) {
  const id = p.envoy.id, c = p.envoy.color, G = `url(#glow-${id})`;
  const flora: [number, number, 'curl' | 'cap'][] = [[64, 176, 'curl'], [80, 142, 'cap'], [104, 116, 'curl'], [130, 106, 'cap'], [156, 116, 'curl'], [180, 142, 'cap'], [196, 176, 'curl'], [92, 128, 'cap'], [168, 128, 'cap']];
  return (
    <Stage {...p}>
      <defs>{skin('irn-p', '#34465A', '#141C26')}{skin('irn-s', '#3A5060', '#16222C')}</defs>
      <path d="M50,228 C46,150 92,108 130,108 C168,108 214,150 210,228 Z" fill="url(#irn-p)" />
      {[0, 1, 2].map((k) => <path key={k} d={`M${60 + k * 18},224 C${58 + k * 18},${162 + k * 14} ${98 + k * 8},${122 + k * 14} 130,${120 + k * 14} C${162 - k * 8},${122 + k * 14} ${202 - k * 18},${162 + k * 14} ${200 - k * 18},224`} fill="none" stroke={c} strokeOpacity=".35" strokeWidth="1.4" filter={G} />)}
      {flora.map(([x, y, kind], i) => (
        <g key={i} className="fig-sway" style={{ transformOrigin: `${x}px ${y}px`, animationDelay: `${i * 0.3}s`, animationDuration: '3.8s' }}>
          {kind === 'curl'
            ? <path d={`M${x},${y} q-2,-14 6,-20 q8,-4 6,6 q-2,6 -6,2`} fill="none" stroke={c} strokeWidth="2" filter={G} />
            : <><path d={`M${x},${y} v-10`} stroke="#C9F7D0" strokeWidth="1.6" /><path d={`M${x - 7},${y - 10} q7,-11 14,0 Z`} fill="#9AF0FF" filter={G} className="fig-twinkle" style={{ animationDelay: `${i * 0.4}s` }} /></>}
        </g>
      ))}
      {BOTH.map((s) => <path key={s} d="M92,236 L90,276 L108,276 L110,238 Z" fill="url(#irn-s)" transform={mir(s)} />)}
      <Dots pts={sym([[94, 276], [99, 278], [104, 276]])} c={c} r={1.4} glow={G} />
      <path d="M130,150 C156,150 168,170 164,196 C160,222 146,240 130,248 C114,240 100,222 96,196 C92,170 104,150 130,150 Z" fill="url(#irn-s)" />
      {[[20, 164], [16, 178]].map(([w, y]) => <path key={y} d={`M${130 - w},${y} L130,${y + 8} L${130 + w},${y}`} fill="none" stroke={c} strokeWidth="1.3" opacity=".6" filter={G} />)}
      <Eyes uid="irn" y={196} gap={21} w={11} h={8} tilt={10} iris={c} glow={G} />
      <Dots pts={sym([[118, 216], [122, 226], [126, 234]])} c={c} r={1.5} glow={G} />
      <ellipse cx="130" cy="244" rx="6" ry="4" fill={c} filter={G} opacity=".9" />
    </Stage>
  );
}

/** The Assayer: a slender ring-tailed appraiser with a natural crystal lens grown over one eye. */
export function Assayer(p: P) {
  const id = p.envoy.id, c = p.envoy.color, G = `url(#glow-${id})`;
  const tail = 'M150,264 C210,262 228,200 208,160 C194,134 166,140 174,162';
  return (
    <Stage {...p}>
      <defs>{skin('lem-s', '#2C3262', '#121430')}{skin('lem-h', '#363E78', '#181B44')}</defs>
      <path d={tail} fill="none" stroke="#1B1F48" strokeWidth="18" strokeLinecap="round" />
      <path d={tail} fill="none" stroke={c} strokeWidth="18" strokeDasharray="7 13" opacity=".4" filter={G} />
      <path d="M130,176 C156,178 172,210 168,244 C166,268 152,280 130,282 C108,280 94,268 92,244 C88,210 104,178 130,176 Z" fill="url(#lem-s)" />
      <path d="M130,182 L130,272" stroke={c} strokeWidth="1" opacity=".35" filter={G} />
      <g filter={G}>
        <path d="M118,232 l12,-14 l12,14 l-12,20 Z" fill="#7FE6FF" opacity=".9" />
        <path d="M118,232 h24 M130,218 v34" stroke="#fff" strokeOpacity=".6" strokeWidth=".8" />
      </g>
      {BOTH.map((s) => <path key={s} d="M98,206 C104,224 110,234 118,236" fill="none" stroke="url(#lem-h)" strokeWidth="9" strokeLinecap="round" transform={mir(s)} />)}
      {BOTH.map((s) => (
        <g key={s} transform={mir(s)}>
          <path d="M96,122 C78,98 76,70 88,56 C104,66 114,90 114,112 Z" fill="url(#lem-h)" />
          <path d="M93,110 C84,94 84,76 89,66" fill="none" stroke={c} strokeWidth="1.2" filter={G} />
        </g>
      ))}
      <path d="M130,98 C162,98 178,118 176,142 C174,166 152,188 130,194 C108,188 86,166 84,142 C82,118 98,98 130,98 Z" fill="url(#lem-h)" />
      <path d="M86,136 C98,122 116,126 130,136 C144,126 162,122 174,136 C164,152 146,152 130,146 C114,152 96,152 86,136 Z" fill="#0A0B22" opacity=".75" />
      <Dots pts={sym([[90, 132], [96, 126], [104, 123], [96, 148], [104, 152]])} c={c} r={1.7} glow={G} />
      <Eyes uid="lem" y={138} gap={24} w={13} h={10} tilt={6} iris="#9AF0FF" glow={G} />
      <path d="M154,120 L169,129 L169,147 L154,156 L139,147 L139,129 Z" fill="#CFF4FF" fillOpacity=".16" stroke={`url(#gilt-${id})`} strokeWidth="2" filter={G} />
      <ellipse cx="130" cy="180" rx="5" ry="3.5" fill="#06041A" />
      <Dots pts={[[130, 108], [130, 116], [130, 124]]} c={c} r={1.4} glow={G} />
    </Stage>
  );
}

/** The Moth Sovereign: a great velvet moth with luminous eye-spots, light-veined wings and feathered antennae. */
export function MothSovereign(p: P) {
  const id = p.envoy.id, c = p.envoy.color, G = `url(#glow-${id})`;
  return (
    <Stage {...p}>
      <defs>
        <linearGradient id="moth-w" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#1A1550" /><stop offset=".7" stopColor="#2E2A80" /><stop offset="1" stopColor="#4A3AA0" /></linearGradient>
        {skin('moth-b', '#2E2870', '#141038')}
      </defs>
      <g className="fig-wing" style={{ transformOrigin: '130px 170px' }}>
        {BOTH.map((s) => (
          <g key={s} transform={mir(s)}>
            <path d="M124,150 C100,90 40,62 18,92 C2,120 30,176 74,186 C100,192 118,178 124,162 Z" fill="url(#moth-w)" stroke="#9AF0FF" strokeOpacity=".3" />
            <path d="M124,180 C96,190 62,214 62,246 C64,270 100,262 114,236 C122,220 126,200 124,180 Z" fill="url(#moth-w)" stroke="#9AF0FF" strokeOpacity=".3" />
            <path d="M122,156 C96,130 62,108 34,100 M122,160 C92,150 58,146 26,130 M122,166 C96,172 70,178 48,172 M122,190 C100,206 84,226 76,248" fill="none" stroke="#9AF0FF" strokeWidth="1" opacity=".45" filter={G} />
            <circle cx="66" cy="130" r="14" fill="none" stroke={c} strokeWidth="2" filter={G} />
            <circle cx="66" cy="130" r="6" fill="#B9A3FF" filter={G} className="fig-twinkle" />
            <circle cx="92" cy="232" r="7" fill="none" stroke={c} strokeWidth="1.6" filter={G} />
          </g>
        ))}
        <Dots pts={sym([[28, 104], [22, 130], [34, 160], [56, 180], [70, 250]])} c="#BFF6FF" r={1.8} glow={G} />
      </g>
      {BOTH.map((s) => (
        <g key={s} transform={mir(s)}>
          <path d="M122,124 C112,96 98,76 76,62" fill="none" stroke={c} strokeWidth="1.5" filter={G} />
          {[0, 1, 2, 3, 4, 5].map((i) => { const t = i / 6; const x = 122 - 44 * t, y = 124 - 60 * t + 14 * t * t; return <path key={i} d={`M${x},${y} l-7,3 M${x},${y} l3,-7`} stroke={c} strokeWidth=".9" opacity=".7" />; })}
          <circle cx="76" cy="62" r="3" fill="#BFF6FF" filter={G} className="fig-twinkle" />
        </g>
      ))}
      <path d="M118,190 C116,230 122,260 130,272 C138,260 144,230 142,190 Z" fill="url(#moth-b)" />
      {[204, 220, 236, 252].map((y, i) => <path key={y} d={`M${119 + i * 1.5},${y} q${11 - i * 1.5},5 ${22 - i * 3},0`} fill="none" stroke={c} strokeWidth="1.2" opacity=".6" filter={G} />)}
      <ellipse cx="130" cy="172" rx="19" ry="22" fill="url(#moth-b)" />
      {Array.from({ length: 7 }, (_, i) => <ellipse key={i} cx={112 + i * 6} cy={160 + Math.abs(i - 3) * 2} rx="5" ry="8" fill="#3E3690" />)}
      <ellipse cx="130" cy="140" rx="22" ry="20" fill="url(#moth-b)" />
      <Eyes uid="moth" y={140} gap={12} w={10} h={9} tilt={22} iris="#BFF6FF" glow={G} />
      <path d="M122,122 l4,-10 4,6 4,-6 4,10 Z" fill={`url(#gilt-${id})`} filter={G} />
    </Stage>
  );
}

/** The Broker of Shadows: a sleek twin-tailed night panther with violet light-stripes and a gold collar; coins drift around it. */
export function BrokerOfShadows(p: P) {
  const id = p.envoy.id, c = p.envoy.color, G = `url(#glow-${id})`;
  const coins = [195, 160, 20, -15];
  const tails = ['M150,268 C196,264 214,222 200,190 C194,176 182,178 186,190', 'M110,268 C70,264 50,232 60,204 C64,192 74,194 72,204'];
  return (
    <Stage {...p}>
      <defs>{skin('pan-s', '#2A2058', '#0D0A24')}{skin('pan-h', '#342872', '#16103A')}</defs>
      {tails.map((d, i) => <g key={i}><path d={d} fill="none" stroke="#1A1440" strokeWidth="10" strokeLinecap="round" /><path d={d} fill="none" stroke="#C86FFF" strokeWidth="10" strokeDasharray="4 11" opacity=".55" filter={G} /></g>)}
      <path d="M130,178 C158,180 176,212 172,248 C170,268 156,280 130,282 C104,280 90,268 88,248 C84,212 102,180 130,178 Z" fill="url(#pan-s)" />
      {[208, 226, 244].map((y, i) => <path key={y} d={`M${106 - i * 3},${y} q${24 + i * 3},12 ${48 + i * 6},0`} fill="none" stroke="#C86FFF" strokeWidth="1.5" opacity=".6" filter={G} />)}
      {BOTH.map((s) => <path key={s} d="M110,222 C110,250 108,270 106,283 L120,283 C120,266 122,246 122,224 Z" fill="url(#pan-h)" transform={mir(s)} />)}
      <path d="M112,170 C112,190 118,204 130,212 C142,204 148,190 148,170 Z" fill="url(#pan-s)" />
      <path d="M110,192 Q130,208 150,192" fill="none" stroke={`url(#gilt-${id})`} strokeWidth="2.5" />
      <circle cx="130" cy="206" r="5" fill={`url(#gilt-${id})`} filter={G} />
      {BOTH.map((s) => (
        <g key={s} transform={mir(s)}>
          <path d="M96,124 C88,104 88,84 94,68 C110,78 118,94 120,110 Z" fill="url(#pan-h)" />
          <path d="M94,70 L91,58" stroke={c} strokeWidth="1.6" filter={G} />
          <path d="M99,114 C96,100 96,88 98,80" fill="none" stroke="#C86FFF" strokeWidth="1.1" opacity=".7" filter={G} />
        </g>
      ))}
      <path d="M130,100 C160,100 176,120 172,146 C168,168 150,186 130,192 C110,186 92,168 88,146 C84,120 100,100 130,100 Z" fill="url(#pan-h)" />
      <g fill="none" stroke="#C86FFF" strokeWidth="1.8" filter={G} opacity=".85">
        <path d="M130,104 v18" />
        {BOTH.map((s) => <path key={s} d="M118,108 q4,8 2,16 M96,152 q12,0 20,6 M94,162 q10,2 16,8" transform={mir(s)} />)}
      </g>
      <Eyes uid="pan" y={142} gap={22} w={14} h={9} tilt={14} iris="#FFD36B" glow={G} />
      <Dots pts={sym([[112, 164], [117, 170]])} c="#C86FFF" r={1.4} glow={G} />
      <path d="M125,176 h10 l-5,5 Z" fill="#1A0E3A" stroke="#C86FFF" strokeOpacity=".6" strokeWidth=".8" />
      {coins.map((a, i) => {
        const x = 130 + 104 * Math.cos((a * Math.PI) / 180), y = 222 + 26 * Math.sin((a * Math.PI) / 180);
        return <g key={a} className="fig-coin" style={{ animationDelay: `${i * 0.3}s`, transformOrigin: `${x}px ${y}px` }}><circle cx={x} cy={y} r="9" fill={`url(#gilt-${id})`} filter={G} /><circle cx={x} cy={y} r="5.5" fill="none" stroke="#B88A3E" strokeWidth="1.1" /></g>;
      })}
    </Stage>
  );
}
