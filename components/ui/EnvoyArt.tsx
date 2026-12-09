'use client';
// Cute animal portraits for every Envoy. All share a 260×290 frame and a common soft, round style.
import type * as React from 'react';
import type { Envoy } from '@/engine/types';

type P = { envoy: Envoy; charging: boolean };

const MIRROR = 'matrix(-1 0 0 1 260 0)';

function star(x: number, y: number, s: number) {
  return `M${x},${y - s} Q${x},${y} ${x + s},${y} Q${x},${y} ${x},${y + s} Q${x},${y} ${x - s},${y} Q${x},${y} ${x},${y - s} Z`;
}

/** Big sparkly eyes, rosy cheeks and a tiny mouth. */
function Face({ x = 130, y, gap, r, iris, mouth = 'w', mouthY, blush = '#FF8FB1', gold = false }: {
  x?: number; y: number; gap: number; r: number; iris: string; mouth?: 'w' | 'smile' | 'wide' | 'none'; mouthY?: number; blush?: string; gold?: boolean;
}) {
  const my = mouthY ?? y + r * 2.1;
  return (
    <g>
      {[-1, 1].map((s) => <ellipse key={`b${s}`} cx={x + s * (gap + r * 0.55)} cy={y + r * 1.35} rx={r * 0.8} ry={r * 0.42} fill={blush} opacity=".55" />)}
      <g className="fig-blink">
        {[-1, 1].map((s) => {
          const cx = x + s * gap;
          return gold ? (
            <g key={s}>
              <ellipse cx={cx} cy={y} rx={r} ry={r * 1.12} fill={iris} />
              <ellipse cx={cx} cy={y + r * 0.1} rx={r * 0.62} ry={r * 0.78} fill="#140C2A" />
              <circle cx={cx - r * 0.3} cy={y - r * 0.35} r={r * 0.32} fill="#fff" />
              <circle cx={cx + r * 0.3} cy={y + r * 0.35} r={r * 0.14} fill="#fff" />
            </g>
          ) : (
            <g key={s}>
              <ellipse cx={cx} cy={y} rx={r} ry={r * 1.15} fill="#1B1640" />
              <ellipse cx={cx} cy={y + r * 0.45} rx={r * 0.72} ry={r * 0.52} fill={iris} opacity=".9" />
              <circle cx={cx - r * 0.34} cy={y - r * 0.42} r={r * 0.4} fill="#fff" />
              <circle cx={cx + r * 0.36} cy={y + r * 0.22} r={r * 0.17} fill="#fff" opacity=".9" />
            </g>
          );
        })}
      </g>
      {mouth === 'w' && <path d={`M${x - 7},${my} q3.5,4.5 7,0 q3.5,4.5 7,0`} fill="none" stroke="#3A1E2E" strokeWidth="2" strokeLinecap="round" />}
      {mouth === 'smile' && <path d={`M${x - 6},${my} q6,6 12,0`} fill="none" stroke="#3A1E2E" strokeWidth="2" strokeLinecap="round" />}
      {mouth === 'wide' && <path d={`M${x - 16},${my} q16,13 32,0`} fill="none" stroke="#3A1E2E" strokeWidth="2.2" strokeLinecap="round" />}
    </g>
  );
}

function Sparkles({ c }: { c: string }) {
  const pts: [number, number, number][] = [[40, 80, 9], [220, 70, 11], [30, 190, 7], [232, 180, 8], [70, 30, 6], [195, 250, 7], [60, 250, 6], [130, 20, 8]];
  return <g>{pts.map(([x, y, s], i) => <path key={i} d={star(x, y, s)} fill={i % 2 ? '#FFF6D8' : c} className="fig-twinkle" style={{ animationDelay: `${i * 0.15}s`, animationDuration: '.9s' }} />)}</g>;
}

function Motes({ c }: { c: string }) {
  return <>{[40, 70, 190, 215, 100, 165].map((x, i) => <path key={i} d={star(x, 250, i % 2 ? 3 : 4.5)} fill={c} className="fig-mote" style={{ animationDelay: `${i * 0.6}s`, animationDuration: `${3.2 + (i % 3) * 0.8}s` }} />)}</>;
}

function Stage({ envoy, charging, children }: P & { children: React.ReactNode }) {
  const c = envoy.color, id = envoy.id;
  return (
    <>
      <defs>
        <radialGradient id={`halo-${id}`} cx="50%" cy="50%" r="50%"><stop offset="0" stopColor={c} stopOpacity=".38" /><stop offset=".6" stopColor={c} stopOpacity=".08" /><stop offset="1" stopColor={c} stopOpacity="0" /></radialGradient>
        <linearGradient id={`gilt-${id}`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#FFF1B8" /><stop offset=".5" stopColor="#E7C178" /><stop offset="1" stopColor="#B88A3E" /></linearGradient>
        <filter id={`glow-${id}`} x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="3" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge></filter>
      </defs>
      <circle cx="130" cy="150" r="125" fill={`url(#halo-${id})`} className="fig-breathe" />
      <ellipse cx="130" cy="278" rx="62" ry="8" fill="#000" opacity=".28" />
      <Motes c={c} />
      <g className="fig-bob">{children}</g>
      {charging && <Sparkles c={c} />}
    </>
  );
}

/** The Cartographer: a round star-owl wrapped in a brass orbit ring, with a map tucked under its wing. */
export function Cartographer(p: P) {
  const id = p.envoy.id;
  return (
    <Stage {...p}>
      <defs><linearGradient id="owl-b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#5A5FC8" /><stop offset="1" stopColor="#2C2E7A" /></linearGradient></defs>
      <ellipse cx="130" cy="160" rx="100" ry="22" fill="none" stroke={`url(#gilt-${id})`} strokeWidth="3" opacity=".55" transform="rotate(-12 130 160)" />
      {[-1, 1].map((s) => <path key={s} d="M78,112 C72,92 78,78 88,72 C92,86 100,96 108,104 Z" fill="url(#owl-b)" transform={s > 0 ? MIRROR : undefined} />)}
      <ellipse cx="130" cy="176" rx="68" ry="80" fill="url(#owl-b)" />
      {[-1, 1].map((s) => <ellipse key={s} cx={130 + s * 62} cy="200" rx="18" ry="40" fill="#2A2C70" transform={`rotate(${s * -14} ${130 + s * 62} 200)`} />)}
      {[[66, 190], [190, 204], [70, 214], [186, 180]].map(([x, y], i) => <path key={i} d={star(x, y, 3.2)} fill="#FFE9A8" className="fig-twinkle" style={{ animationDelay: `${i * 0.5}s` }} />)}
      <ellipse cx="130" cy="216" rx="40" ry="38" fill="#F6E9CF" />
      {[[116, 204], [132, 204], [148, 204], [124, 220], [140, 220], [132, 236]].map(([x, y], i) => <path key={i} d={`M${x - 5},${y} q5,5 10,0`} fill="none" stroke="#D9B26B" strokeWidth="1.6" strokeLinecap="round" />)}
      {[-1, 1].map((s) => <circle key={s} cx={130 + s * 24} cy="150" r="27" fill="#EDE4FF" />)}
      <Face y={150} gap={24} r={14} iris="#E7B54A" mouth="none" />
      <path d="M124,170 L136,170 L130,180 Z" fill={`url(#gilt-${id})`} />
      <path d={star(130, 94, 7)} fill="#FFE9A8" className="fig-twinkle" filter={`url(#glow-${id})`} />
      <g transform="rotate(-18 186 236)"><rect x="168" y="228" width="36" height="16" rx="8" fill="#F4E2B8" /><path d="M176,236 h20 M180,232 l4,8 6,-6 4,4" stroke="#B88A3E" strokeWidth="1.2" fill="none" /></g>
      {[-1, 1].map((s) => <path key={s} d={`M${130 + s * 20 - 8},254 q4,8 8,0 q4,8 8,0`} fill="#E7B54A" />)}
    </Stage>
  );
}

/** The Lantern Fox: a fox kit with nine fluffy glowing tails and a little paper lantern. */
export function LanternFox(p: P) {
  const id = p.envoy.id;
  const fur = '#F28C3E', cream = '#FFF3E0';
  return (
    <Stage {...p}>
      {Array.from({ length: 9 }, (_, i) => (
        <g key={i} transform={`rotate(${-80 + i * 20} 130 232)`}>
          <g className="fig-sway" style={{ animationDelay: `${i * 0.25}s`, transformOrigin: '130px 232px' }}>
            <path d="M130,232 C98,200 98,116 130,84 C162,116 162,200 130,232 Z" fill={fur} stroke="#FFD0A0" strokeOpacity=".5" />
            <path d="M130,84 C144,96 148,112 142,120 C136,112 124,112 118,120 C112,112 116,96 130,84 Z" fill={cream} />
            <circle cx="130" cy="98" r="4" fill="#FFE9A8" filter={`url(#glow-${id})`} className="fig-twinkle" style={{ animationDelay: `${i * 0.3}s` }} />
          </g>
        </g>
      ))}
      <ellipse cx="130" cy="240" rx="42" ry="34" fill={fur} />
      <ellipse cx="130" cy="248" rx="25" ry="24" fill={cream} />
      {[-1, 1].map((s) => <ellipse key={s} cx={130 + s * 20} cy="270" rx="13" ry="8" fill={cream} />)}
      {[-1, 1].map((s) => (
        <g key={s} transform={s > 0 ? MIRROR : undefined}>
          <path d="M80,132 C72,100 76,72 90,64 C104,74 114,94 116,112 Z" fill={fur} />
          <path d="M87,122 C83,102 86,86 92,80 C100,88 105,100 107,110 Z" fill="#FFC2AE" />
        </g>
      ))}
      <ellipse cx="130" cy="156" rx="64" ry="54" fill={fur} />
      <path d="M68,160 C80,198 112,208 130,208 C148,208 180,198 192,160 C172,176 150,172 130,180 C110,172 88,176 68,160 Z" fill={cream} />
      <Face y={152} gap={25} r={12.5} iris="#E8913A" mouthY={186} />
      <ellipse cx="130" cy="178" rx="6" ry="4.4" fill="#3A1E2E" />
      <g className="fig-sway" style={{ transformOrigin: '204px 186px', animationDuration: '2.6s' }}>
        <path d="M204,186 v14" stroke="#B88A3E" strokeWidth="1.5" />
        <rect x="190" y="200" width="28" height="34" rx="12" fill="#FF7A59" filter={`url(#glow-${id})`} />
        <path d="M197,204 v26 M204,201 v32 M211,204 v26" stroke="#FFD0A0" strokeWidth="1" opacity=".7" />
        <rect x="196" y="197" width="16" height="5" rx="2" fill={`url(#gilt-${id})`} />
        <rect x="196" y="232" width="16" height="5" rx="2" fill={`url(#gilt-${id})`} />
      </g>
    </Stage>
  );
}

/** The Glass Oracle: a crystal bunny cradling a little cloud-filled sphere. */
export function GlassOracle(p: P) {
  const id = p.envoy.id;
  return (
    <Stage {...p}>
      <defs>
        <linearGradient id="bun-g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#E9FBFF" /><stop offset=".6" stopColor="#B4E9FA" /><stop offset="1" stopColor="#9DB8FF" /></linearGradient>
        <radialGradient id="bun-orb" cx="38%" cy="34%" r="70%"><stop offset="0" stopColor="#FFFFFF" /><stop offset=".45" stopColor="#D9CCFF" /><stop offset="1" stopColor="#7A63E0" /></radialGradient>
      </defs>
      <g className="fig-sway" style={{ transformOrigin: '130px 120px', animationDuration: '3s' }}>
        {[-1, 1].map((s) => (
          <g key={s} transform={s > 0 ? MIRROR : undefined}>
            <ellipse cx="104" cy="72" rx="16" ry="44" fill="url(#bun-g)" transform="rotate(-12 104 72)" opacity=".95" />
            <ellipse cx="104" cy="76" rx="7" ry="30" fill="#E6C8FF" transform="rotate(-12 104 76)" />
          </g>
        ))}
      </g>
      <ellipse cx="130" cy="236" rx="46" ry="40" fill="url(#bun-g)" opacity=".95" />
      <ellipse cx="130" cy="150" rx="58" ry="50" fill="url(#bun-g)" />
      <path d="M90,126 q14,-22 40,-24" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" opacity=".8" />
      <path d="M100,214 l14,40 M160,214 l-12,38" stroke="#fff" strokeOpacity=".35" />
      <Face y={152} gap={23} r={11.5} iris="#9A7BFF" mouthY={180} />
      <path d="M126,172 h8 l-4,4 Z" fill="#FF9EC4" />
      <circle cx="130" cy="236" r="25" fill="url(#bun-orb)" />
      {[0, 1, 2].map((i) => <circle key={i} cx={124 + i * 7} cy={238 - (i % 2) * 6} r={7} fill="#fff" opacity=".55" className="fig-swirl" style={{ animationDelay: `${i * 0.7}s` }} />)}
      <circle cx="121" cy="226" r="5" fill="#fff" opacity=".9" />
      <path d="M112,262 h36 l-6,8 h-24 Z" fill={`url(#gilt-${id})`} />
      {[-1, 1].map((s) => <ellipse key={s} cx={130 + s * 24} cy="232" rx="10" ry="8" fill="#E9FBFF" />)}
    </Stage>
  );
}

/** The Leviathan Pilot: a smiley axolotl in a glowing diving bubble. */
export function LeviathanPilot(p: P) {
  const c = p.envoy.color, id = p.envoy.id;
  return (
    <Stage {...p}>
      <defs><linearGradient id="axo-s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#1E6C82" /><stop offset="1" stopColor="#123A5A" /></linearGradient></defs>
      <ellipse cx="130" cy="246" rx="54" ry="32" fill="url(#axo-s)" />
      <path d="M96,240 q34,16 68,0" fill="none" stroke={c} strokeWidth="2" opacity=".8" />
      <circle cx="130" cy="252" r="7" fill={c} filter={`url(#glow-${id})`} className="fig-twinkle" />
      <ellipse cx="130" cy="210" rx="48" ry="9" fill={`url(#gilt-${id})`} />
      {[-1, 1].map((s) => (
        <g key={s} transform={s > 0 ? MIRROR : undefined}>
          {[[-34, 72, 122], [0, 66, 144], [34, 72, 166]].map(([a, x, y], i) => (
            <g key={i} transform={`rotate(${a} ${x} ${y})`}>
              <ellipse cx={x} cy={y} rx="16" ry="6.5" fill="#FF7FB8" />
              <circle cx={x - 13} cy={y} r="3.4" fill={c} filter={`url(#glow-${id})`} className="fig-twinkle" style={{ animationDelay: `${i * 0.4}s` }} />
            </g>
          ))}
        </g>
      ))}
      <ellipse cx="130" cy="150" rx="54" ry="46" fill="#FFC1DA" />
      <Face y={150} gap={29} r={9.5} iris="#5A3AA0" mouth="wide" mouthY={172} blush="#FF7FB8" />
      <circle cx="130" cy="142" r="76" fill={c} fillOpacity=".08" stroke="#AEF6FF" strokeWidth="3" strokeOpacity=".75" />
      <path d="M80,104 q20,-30 56,-34" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" opacity=".55" />
      <path d="M150,68 q16,-18 30,-14" fill="none" stroke="#7FB8C8" strokeWidth="2.5" />
      <circle cx="182" cy="54" r="7" fill="#FFF6B0" filter={`url(#glow-${id})`} className="fig-twinkle" />
      {[[60, 70, 5], [208, 120, 4], [196, 86, 3]].map(([x, y, r], i) => <circle key={i} cx={x} cy={y} r={r} fill="none" stroke="#AEF6FF" strokeOpacity=".7" className="fig-twinkle" style={{ animationDelay: `${i * 0.6}s` }} />)}
    </Stage>
  );
}

/** The Ironbloom: a hedgehog with flowers blooming between its spines and a tiny brass chest plate. */
export function Ironbloom(p: P) {
  const id = p.envoy.id;
  const spikes = Array.from({ length: 15 }, (_, i) => {
    const a = Math.PI * (1.02 + (i / 14) * 0.96);
    const pt = (r: number, t: number) => `${(130 + r * Math.cos(t)).toFixed(1)},${(168 + r * Math.sin(t)).toFixed(1)}`;
    return `M${pt(60, a - 0.1)} L${pt(86, a)} L${pt(60, a + 0.1)} Z`;
  }).join(' ');
  const flowers: [number, number, string][] = [[78, 112, '#FF9EC4'], [112, 86, '#FFE27A'], [150, 84, '#B9A3FF'], [184, 108, '#FF9EC4'], [200, 148, '#FFE27A']];
  return (
    <Stage {...p}>
      <path d={spikes} fill="#8A6347" stroke="#6E4C36" strokeLinejoin="round" />
      <ellipse cx="130" cy="166" rx="70" ry="62" fill="#8A6347" />
      {flowers.map(([x, y, col], i) => (
        <g key={i} className="fig-twinkle" style={{ animationDelay: `${i * 0.4}s`, animationDuration: '3.4s' }}>
          <path d={`M${x - 10},${y + 8} q-6,-8 0,-12 q4,6 0,12`} fill="#7ED67E" />
          {[0, 72, 144, 216, 288].map((a) => <circle key={a} cx={x + 6 * Math.cos((a * Math.PI) / 180)} cy={y + 6 * Math.sin((a * Math.PI) / 180)} r="5" fill={col} />)}
          <circle cx={x} cy={y} r="3.6" fill="#FFF6D8" />
        </g>
      ))}
      <g className="fig-sway" style={{ transformOrigin: '130px 108px' }}>
        <path d="M130,108 q-2,-16 2,-26" stroke="#5FBF5F" strokeWidth="3" fill="none" strokeLinecap="round" />
        <ellipse cx="122" cy="84" rx="9" ry="5" fill="#8BE38B" transform="rotate(-30 122 84)" />
        <ellipse cx="141" cy="82" rx="9" ry="5" fill="#8BE38B" transform="rotate(30 141 82)" />
      </g>
      <ellipse cx="130" cy="246" rx="46" ry="32" fill="#F4D9B8" />
      {[-1, 1].map((s) => <circle key={s} cx={130 + s * 44} cy="130" r="12" fill="#F4D9B8" stroke="#8A6347" strokeWidth="3" />)}
      <ellipse cx="130" cy="176" rx="54" ry="44" fill="#F8E2C6" />
      <Face y={168} gap={22} r={10.5} iris="#4FAF6A" mouthY={196} />
      <ellipse cx="130" cy="188" rx="6" ry="4.5" fill="#3A1E2E" />
      <path d="M110,232 h40 v14 q0,14 -20,18 q-20,-4 -20,-18 Z" fill={`url(#gilt-${id})`} />
      <path d="M130,240 q-8,8 0,16 q8,-8 0,-16" fill="#5FBF5F" />
      {[-1, 1].map((s) => <ellipse key={s} cx={130 + s * 22} cy="272" rx="12" ry="7" fill="#F4D9B8" />)}
    </Stage>
  );
}

/** The Assayer: a raccoon with a jeweler's monocle, proudly holding a sparkling gem. */
export function Assayer(p: P) {
  const id = p.envoy.id;
  return (
    <Stage {...p}>
      <g transform="rotate(-20 200 236)">
        {[0, 1, 2, 3].map((i) => <ellipse key={i} cx={186 + i * 12} cy="236" rx="9" ry="13" fill={i % 2 ? '#4A4460' : '#B8B2C8'} />)}
      </g>
      <ellipse cx="130" cy="240" rx="44" ry="36" fill="#A9A3BC" />
      <ellipse cx="130" cy="248" rx="28" ry="26" fill="#ECE8F4" />
      {[-1, 1].map((s) => (
        <g key={s} transform={s > 0 ? MIRROR : undefined}>
          <path d="M80,128 C76,104 84,86 96,82 C106,92 112,106 112,116 Z" fill="#A9A3BC" />
          <path d="M87,120 C85,106 90,96 96,93 C102,100 105,108 105,114 Z" fill="#4A4460" />
        </g>
      ))}
      <ellipse cx="130" cy="156" rx="64" ry="52" fill="#B8B2C8" />
      <path d="M72,150 C84,130 112,136 130,148 C148,136 176,130 188,150 C176,168 150,166 130,160 C110,166 84,168 72,150 Z" fill="#3E3856" />
      <path d="M96,184 C108,202 152,202 164,184 C152,176 108,176 96,184 Z" fill="#F4F0FA" />
      {[-1, 1].map((s) => <path key={s} d={`M${130 + s * 30 - 12},128 q12,-8 24,0`} fill="none" stroke="#F4F0FA" strokeWidth="4" strokeLinecap="round" />)}
      <Face y={152} gap={26} r={11} iris="#7A9CFF" mouthY={192} />
      <ellipse cx="130" cy="182" rx="6.5" ry="4.5" fill="#2A1E2E" />
      <circle cx="156" cy="152" r="17" fill="#CFF4FF" fillOpacity=".25" stroke={`url(#gilt-${id})`} strokeWidth="4" />
      <path d="M170,162 q12,24 2,46" fill="none" stroke={`url(#gilt-${id})`} strokeWidth="1.6" />
      <g filter={`url(#glow-${id})`}>
        <path d="M116,236 l14,-12 l14,12 l-14,18 Z" fill="#7FE6FF" />
        <path d="M116,236 h28 M124,236 l6,18 M136,236 l-6,18 M122,230 l8,6 8,-6" stroke="#fff" strokeOpacity=".7" strokeWidth="1" fill="none" />
      </g>
      <path d={star(150, 222, 5)} fill="#fff" className="fig-twinkle" />
      {[-1, 1].map((s) => <ellipse key={s} cx={130 + s * 20} cy="244" rx="10" ry="8" fill="#B8B2C8" />)}
    </Stage>
  );
}

/** The Moth Sovereign: a fluffy moth with velvet wings, feathery antennae and a tiny crown. */
export function MothSovereign(p: P) {
  const id = p.envoy.id;
  return (
    <Stage {...p}>
      <defs>
        <linearGradient id="moth-w" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#E7D6FF" /><stop offset=".6" stopColor="#B49AF0" /><stop offset="1" stopColor="#8A6ED8" /></linearGradient>
      </defs>
      <g className="fig-wing" style={{ transformOrigin: '130px 170px' }}>
        {[-1, 1].map((s) => (
          <g key={s} transform={s > 0 ? MIRROR : undefined}>
            <path d="M124,160 C100,100 46,82 26,104 C10,128 34,176 70,188 C96,196 116,184 124,170 Z" fill="url(#moth-w)" />
            <path d="M124,186 C96,190 66,206 64,232 C64,256 96,256 112,236 C122,222 126,204 124,186 Z" fill="url(#moth-w)" />
            <circle cx="66" cy="134" r="14" fill="#FFF4E6" opacity=".85" />
            <circle cx="66" cy="134" r="7" fill="#FFB0D0" />
            <circle cx="92" cy="226" r="7" fill="#FFF4E6" opacity=".8" />
            {[[38, 112], [32, 140], [44, 166]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="3" fill="#FFF4E6" opacity=".7" />)}
          </g>
        ))}
      </g>
      {[-1, 1].map((s) => (
        <g key={s} transform={s > 0 ? MIRROR : undefined}>
          <path d="M116,106 C108,82 98,66 84,58" fill="none" stroke="#C9B4F0" strokeWidth="2.5" strokeLinecap="round" />
          {[0, 1, 2, 3, 4].map((i) => <path key={i} d={`M${112 - i * 6},${96 - i * 8} l-8,-2`} stroke="#C9B4F0" strokeWidth="2" strokeLinecap="round" />)}
        </g>
      ))}
      <ellipse cx="130" cy="230" rx="32" ry="40" fill="#FFF4E6" />
      {[214, 232, 250].map((y) => <path key={y} d={`M${104 + (y - 214) / 6},${y} q26,8 ${52 - (y - 214) / 3},0`} fill="none" stroke="#C9B4F0" strokeWidth="3" />)}
      {Array.from({ length: 9 }, (_, i) => <circle key={i} cx={96 + i * 8.5} cy={190 - Math.abs(i - 4) * 2} r="11" fill="#FFFFFF" />)}
      <ellipse cx="130" cy="146" rx="48" ry="44" fill="#FFF4E6" />
      {[-1, 1].map((s) => <circle key={s} cx={130 + s * 40} cy="126" r="12" fill="#FFF4E6" />)}
      <Face y={148} gap={20} r={11.5} iris="#9A7BFF" mouth="smile" mouthY={174} />
      <path d="M114,104 l4,-16 8,10 4,-14 4,14 8,-10 4,16 Z" fill={`url(#gilt-${id})`} />
      <circle cx="130" cy="88" r="2.6" fill="#FF9EC4" />
    </Stage>
  );
}

/** The Broker of Shadows: a smug little black cat in a top hat and bow tie, with gold coins orbiting. */
export function BrokerOfShadows(p: P) {
  const id = p.envoy.id;
  const coins = [195, 160, 20, -15];
  return (
    <Stage {...p}>
      <defs><linearGradient id="cat-b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#3E3470" /><stop offset="1" stopColor="#1E1840" /></linearGradient></defs>
      <path d="M170,256 C206,250 214,210 198,190 C192,182 184,188 190,196 C200,212 192,236 166,240" fill="none" stroke="url(#cat-b)" strokeWidth="11" strokeLinecap="round" />
      <ellipse cx="130" cy="240" rx="44" ry="36" fill="url(#cat-b)" stroke="#9A7BFF" strokeOpacity=".5" />
      <path d="M116,206 L130,250 L144,206 Z" fill="#F4F0FA" />
      <path d="M116,212 l14,6 l14,-6 v14 l-14,-6 l-14,6 Z" fill={`url(#gilt-${id})`} />
      {[-1, 1].map((s) => <ellipse key={s} cx={130 + s * 20} cy="272" rx="13" ry="7" fill="#2E2658" />)}
      {[-1, 1].map((s) => (
        <g key={s} transform={s > 0 ? MIRROR : undefined}>
          <path d="M76,140 C72,110 76,86 86,74 C100,84 112,100 116,114 Z" fill="url(#cat-b)" stroke="#9A7BFF" strokeOpacity=".5" />
          <path d="M84,128 C82,108 86,94 90,88 C98,96 104,106 106,114 Z" fill="#FF9EC4" opacity=".75" />
        </g>
      ))}
      <ellipse cx="130" cy="156" rx="62" ry="50" fill="url(#cat-b)" stroke="#9A7BFF" strokeOpacity=".5" />
      <g transform="rotate(10 150 100)">
        <ellipse cx="150" cy="106" rx="26" ry="6" fill="#151030" />
        <rect x="134" y="70" width="32" height="36" rx="4" fill="#151030" />
        <rect x="134" y="94" width="32" height="7" fill={`url(#gilt-${id})`} />
      </g>
      <Face y={154} gap={25} r={13} iris="#FFD36B" gold mouthY={184} blush="#C86FBF" />
      <path d="M126,176 h8 l-4,4 Z" fill="#FF9EC4" />
      {[-1, 1].map((s) => <path key={s} d={`M${130 + s * 30},180 l${s * 26},-4 M${130 + s * 30},186 l${s * 26},4`} stroke="#C9B4F0" strokeOpacity=".6" strokeWidth="1.2" />)}
      {coins.map((a, i) => {
        const x = 130 + 104 * Math.cos((a * Math.PI) / 180), y = 222 + 26 * Math.sin((a * Math.PI) / 180);
        return <g key={a} className="fig-coin" style={{ animationDelay: `${i * 0.3}s`, transformOrigin: `${x}px ${y}px` }}><circle cx={x} cy={y} r="10" fill={`url(#gilt-${id})`} /><circle cx={x} cy={y} r="6.5" fill="none" stroke="#B88A3E" strokeWidth="1.2" /></g>;
      })}
    </Stage>
  );
}
