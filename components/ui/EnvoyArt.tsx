'use client';
// Animated portraits for every Envoy, each drawn from its own description. All share a 260×290 frame.
import type { Envoy } from '@/engine/types';

type P = { envoy: Envoy; charging: boolean };

function Defs({ envoy }: { envoy: Envoy }) {
  const c = envoy.color, id = envoy.id;
  return (
    <defs>
      <radialGradient id={`halo-${id}`} cx="50%" cy="42%" r="50%"><stop offset="0" stopColor={c} stopOpacity=".5" /><stop offset=".55" stopColor={c} stopOpacity=".1" /><stop offset="1" stopColor={c} stopOpacity="0" /></radialGradient>
      <radialGradient id={`orb-${id}`} cx="40%" cy="35%" r="65%"><stop offset="0" stopColor="#FFFFFF" /><stop offset=".35" stopColor={c} /><stop offset="1" stopColor="#0B0930" /></radialGradient>
      <linearGradient id={`gilt-${id}`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#FFF1B8" /><stop offset=".5" stopColor="#D9B26B" /><stop offset="1" stopColor="#8A6A2E" /></linearGradient>
      <linearGradient id={`body-${id}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#2A2260" /><stop offset="1" stopColor="#090722" /></linearGradient>
      <filter id={`glow-${id}`} x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="3" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge></filter>
      <filter id={`smoke-${id}`} x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="6" /></filter>
    </defs>
  );
}

function Motes({ c }: { c: string }) {
  return <>{[40, 70, 190, 215, 100, 165].map((x, i) => <circle key={i} cx={x} cy={250} r={i % 2 ? 1.6 : 2.4} fill={c} className="fig-mote" style={{ animationDelay: `${i * 0.6}s`, animationDuration: `${3.2 + (i % 3) * 0.8}s` }} />)}</>;
}

function Scan({ envoy, charging }: P) {
  return charging ? <rect x="20" y="0" width="220" height="6" fill={envoy.color} opacity=".8" className="fig-scan" filter={`url(#glow-${envoy.id})`} /> : null;
}

/** The Lantern Fox: a nine-tailed fox spirit made of paper-lantern light. */
export function LanternFox(p: P) {
  const { envoy } = p; const c = envoy.color, id = envoy.id;
  return (
    <>
      <Defs envoy={envoy} />
      <circle cx="130" cy="140" r="125" fill={`url(#halo-${id})`} className="fig-breathe" />
      <g className="fig-bob">
        {Array.from({ length: 9 }, (_, i) => {
          const a = -80 + i * 20;
          return (
            <g key={i} transform={`rotate(${a} 130 220)`}>
              <g className="fig-sway" style={{ animationDelay: `${i * 0.25}s` }}>
                <path d="M130,220 C118,180 112,120 130,86 C148,120 142,180 130,220 Z" fill={c} opacity=".28" stroke={c} strokeOpacity=".7" />
                {[120, 150, 180].map((y) => <path key={y} d={`M${124 + (y - 120) / 20},${y} h${12 - (y - 120) / 10}`} stroke="#FFF1B8" strokeOpacity=".5" strokeWidth="1" />)}
                <ellipse cx="130" cy="94" rx="5" ry="7" fill="#FFF1B8" filter={`url(#glow-${id})`} className="fig-twinkle" style={{ animationDelay: `${i * 0.3}s` }} />
              </g>
            </g>
          );
        })}
        {/* body */}
        <path d="M96,284 C92,236 104,198 130,192 C156,198 168,236 164,284 Z" fill="#3A1E14" stroke={c} strokeOpacity=".6" />
        <path d="M112,284 C110,246 118,214 130,210 C142,214 150,246 148,284 Z" fill="#FFE2C0" opacity=".85" />
        {/* head */}
        <path d="M92,118 L100,62 L120,104 Z" fill="#C2622A" stroke={c} strokeWidth="1.2" />
        <path d="M168,118 L160,62 L140,104 Z" fill="#C2622A" stroke={c} strokeWidth="1.2" />
        <path d="M98,76 L102,100 L112,104 Z M162,76 L158,100 L148,104 Z" fill="#FFE2C0" opacity=".7" />
        <path d="M88,124 C90,98 110,92 130,92 C150,92 170,98 172,124 C170,150 150,172 130,196 C110,172 90,150 88,124 Z" fill="#D9782E" stroke={c} strokeWidth="1.4" />
        <path d="M104,150 C114,160 122,176 130,196 C138,176 146,160 156,150 C146,156 138,158 130,158 C122,158 114,156 104,150 Z" fill="#FFF0DC" />
        <circle cx="130" cy="194" r="5" fill="#1A0A0C" />
        <g className="fig-eyes" filter={`url(#glow-${id})`}>
          <path d="M106,128 q9,-8 18,0 q-9,4 -18,0 Z" fill="#FFF1B8" />
          <path d="M136,128 q9,-8 18,0 q-9,4 -18,0 Z" fill="#FFF1B8" />
        </g>
        <path d="M120,108 l10,-8 l10,8" stroke="#FFF1B8" strokeWidth="1.4" fill="none" opacity=".8" />
        {/* paper lantern hanging in front */}
        <path d="M184,170 V196" stroke={`url(#gilt-${id})`} strokeWidth="1.4" />
        <g filter={`url(#glow-${id})`}>
          <ellipse cx="184" cy="216" rx="17" ry="21" fill={c} opacity=".85" />
          {[-10, 0, 10].map((dx) => <path key={dx} d={`M${184 + dx},196 q${dx * 0.5},20 0,40`} stroke="#8A3A12" strokeOpacity=".6" fill="none" />)}
          <rect x="176" y="193" width="16" height="4" fill="#8A3A12" /><rect x="176" y="236" width="16" height="4" fill="#8A3A12" />
        </g>
      </g>
      <Motes c={c} />
      <Scan {...p} />
    </>
  );
}

/** The Glass Oracle: a faceless figure of liquid glass holding a smoke-filled sphere. */
export function GlassOracle(p: P) {
  const { envoy } = p; const c = envoy.color, id = envoy.id;
  return (
    <>
      <Defs envoy={envoy} />
      <defs>
        <linearGradient id={`glass-${id}`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#FFFFFF" stopOpacity=".5" /><stop offset=".3" stopColor={c} stopOpacity=".35" /><stop offset=".7" stopColor="#3CF2D6" stopOpacity=".18" /><stop offset="1" stopColor="#FF8AD0" stopOpacity=".3" /></linearGradient>
      </defs>
      <circle cx="130" cy="130" r="125" fill={`url(#halo-${id})`} className="fig-breathe" />
      <g className="fig-bob">
        {/* prism shards orbiting */}
        <g className="fig-orbit-a">
          {[0, 60, 120, 180, 240, 300].map((a, i) => <polygon key={a} points="0,-9 5,0 0,9 -5,0" transform={`translate(${130 + 104 * Math.cos((a * Math.PI) / 180)} ${96 + 26 * Math.sin((a * Math.PI) / 180)})`} fill={['#FF8AD0', '#3CF2D6', '#FFD36B', c, '#9AF0FF', '#FFFFFF'][i]} opacity=".85" />)}
        </g>
        {/* flowing glass robe */}
        <path d="M130,108 C96,116 80,170 70,230 C64,262 62,276 58,290 L202,290 C198,276 196,262 190,230 C180,170 164,116 130,108 Z" fill={`url(#glass-${id})`} stroke="#FFFFFF" strokeOpacity=".55" strokeWidth="1.4" />
        <path d="M104,140 C96,190 92,240 90,290 M156,140 C164,190 168,240 170,290" stroke="#FFFFFF" strokeOpacity=".3" fill="none" />
        <path d="M118,124 C112,170 112,230 116,290" stroke={c} strokeOpacity=".5" strokeWidth="3" fill="none" />
        {/* smooth faceless head */}
        <ellipse cx="130" cy="74" rx="30" ry="38" fill={`url(#glass-${id})`} stroke="#FFFFFF" strokeOpacity=".7" strokeWidth="1.4" />
        <path d="M112,56 C118,44 132,42 140,46" stroke="#FFFFFF" strokeOpacity=".85" strokeWidth="3" fill="none" strokeLinecap="round" />
        <ellipse cx="130" cy="86" rx="16" ry="20" fill={c} opacity=".18" />
        {/* hands and sphere */}
        <path d="M98,212 C108,228 152,228 162,212" stroke="#FFFFFF" strokeOpacity=".7" strokeWidth="5" fill="none" strokeLinecap="round" />
        <circle cx="130" cy="190" r="28" fill="#0E0A2A" stroke="#FFFFFF" strokeOpacity=".8" strokeWidth="1.6" />
        <g filter={`url(#smoke-${id})`}>
          {[0, 1, 2, 3].map((i) => <circle key={i} cx={122 + (i % 2) * 14} cy={184 + Math.floor(i / 2) * 12} r={9} fill={i % 2 ? c : '#9AF0FF'} opacity=".75" className="fig-swirl" style={{ animationDelay: `${i * 0.8}s` }} />)}
        </g>
        <path d="M112,176 C118,168 128,166 134,168" stroke="#FFFFFF" strokeOpacity=".8" strokeWidth="2" fill="none" />
      </g>
      <Motes c={c} />
      <Scan {...p} />
    </>
  );
}

/** The Leviathan Pilot: a deep-sea entity in a bioluminescent diving suit, with a whale-song aura. */
export function LeviathanPilot(p: P) {
  const { envoy } = p; const c = envoy.color, id = envoy.id;
  return (
    <>
      <Defs envoy={envoy} />
      <circle cx="130" cy="130" r="125" fill={`url(#halo-${id})`} className="fig-breathe" />
      {/* whale circling behind */}
      <g className="fig-orbit-a" opacity=".55">
        <path d="M40,96 C60,74 110,70 150,80 C170,84 190,80 206,68 C200,84 204,96 214,104 C196,100 180,104 160,110 C120,120 70,118 40,96 Z" fill="#0B2A3A" stroke={c} strokeOpacity=".8" />
        {[70, 90, 110, 130].map((x) => <circle key={x} cx={x} cy={98} r="1.6" fill={c} />)}
      </g>
      {/* sound rings */}
      {[0, 1, 2].map((i) => <circle key={i} cx="130" cy="86" r={56 + i * 16} fill="none" stroke={c} strokeOpacity={0.25 - i * 0.06} strokeDasharray="3 7" className="fig-breathe" style={{ animationDelay: `${i * 0.5}s` }} />)}
      <g className="fig-bob">
        {/* suit */}
        <path d="M74,290 C70,230 82,170 130,160 C178,170 190,230 186,290 Z" fill="#1E3A4A" stroke={`url(#gilt-${id})`} strokeWidth="1.6" />
        {[184, 214, 244, 274].map((y) => <path key={y} d={`M${80 + (y - 184) * -0.05},${y} C110,${y + 8} 150,${y + 8} ${180 + (y - 184) * 0.05},${y}`} stroke="#0B2230" strokeWidth="3" fill="none" />)}
        {/* bioluminescent markings */}
        {[[100, 200], [160, 200], [112, 240], [148, 240], [130, 262], [96, 270], [164, 270]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={i % 2 ? 3 : 4.4} fill={c} filter={`url(#glow-${id})`} className="fig-twinkle" style={{ animationDelay: `${i * 0.3}s` }} />)}
        {/* air hoses */}
        <path d="M88,180 C70,160 74,120 92,104 M172,180 C190,160 186,120 168,104" stroke="#5A4A2A" strokeWidth="7" fill="none" />
        <path d="M88,180 C70,160 74,120 92,104 M172,180 C190,160 186,120 168,104" stroke="#D9B26B" strokeWidth="1.4" strokeDasharray="3 4" fill="none" />
        {/* brass helmet */}
        <circle cx="130" cy="98" r="58" fill={`url(#gilt-${id})`} />
        <circle cx="130" cy="98" r="52" fill="#3A2E14" />
        <circle cx="130" cy="98" r="36" fill="#03141C" stroke={`url(#gilt-${id})`} strokeWidth="6" />
        <circle cx="130" cy="98" r="30" fill={c} opacity=".18" />
        {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => <circle key={a} cx={130 + 44 * Math.cos((a * Math.PI) / 180)} cy={98 + 44 * Math.sin((a * Math.PI) / 180)} r="3" fill="#FFF1B8" />)}
        <g className="fig-eyes" filter={`url(#glow-${id})`}>
          <circle cx="118" cy="98" r="6" fill={c} /><circle cx="142" cy="98" r="6" fill={c} />
          <circle cx="118" cy="98" r="2.4" fill="#FFFFFF" /><circle cx="142" cy="98" r="2.4" fill="#FFFFFF" />
        </g>
        <path d="M110,82 C118,76 128,74 136,76" stroke="#FFFFFF" strokeOpacity=".6" strokeWidth="3" fill="none" strokeLinecap="round" />
        <rect x="118" y="38" width="24" height="8" rx="3" fill={`url(#gilt-${id})`} />
      </g>
      {/* bubbles */}
      {[110, 150, 132, 96, 168].map((x, i) => <circle key={i} cx={x} cy={240} r={3 + (i % 3)} fill="none" stroke={c} strokeOpacity=".8" className="fig-mote" style={{ animationDelay: `${i * 0.7}s` }} />)}
      <Scan {...p} />
    </>
  );
}

/** The Ironbloom: a mech-botanist whose armor is overgrown with glowing flora. */
export function Ironbloom(p: P) {
  const { envoy } = p; const c = envoy.color, id = envoy.id;
  const flower = (x: number, y: number, s: number, col: string, k: number) => (
    <g key={`${x}-${y}`} transform={`translate(${x} ${y}) scale(${s})`} filter={`url(#glow-${id})`}>
      {[0, 72, 144, 216, 288].map((a) => <ellipse key={a} cx="0" cy="-6" rx="3.4" ry="6" fill={col} transform={`rotate(${a})`} opacity=".9" />)}
      <circle r="3" fill="#FFF1B8" className="fig-twinkle" style={{ animationDelay: `${k * 0.4}s` }} />
    </g>
  );
  return (
    <>
      <Defs envoy={envoy} />
      <circle cx="130" cy="130" r="125" fill={`url(#halo-${id})`} className="fig-breathe" />
      <g className="fig-bob">
        {/* armored body */}
        <path d="M70,290 L78,196 L100,166 L160,166 L182,196 L190,290 Z" fill="#2E3A44" stroke="#9AA8B4" strokeWidth="1.4" />
        <path d="M100,166 L130,190 L160,166 M130,190 V290 M78,226 H182 M84,258 H176" stroke="#5A6A78" strokeWidth="2" fill="none" />
        <path d="M60,178 L98,170 L96,208 L64,214 Z M200,178 L162,170 L164,208 L196,214 Z" fill="#3A4652" stroke="#9AA8B4" />
        <circle cx="130" cy="214" r="10" fill={c} filter={`url(#glow-${id})`} className="fig-twinkle" />
        {/* helmet */}
        <path d="M90,112 L98,58 L130,40 L162,58 L170,112 L152,150 L108,150 Z" fill="#36444F" stroke="#B4C2CC" strokeWidth="1.6" />
        <path d="M100,96 L160,96 L154,110 L106,110 Z" fill="#03100A" />
        <g className="fig-eyes"><rect x="108" y="100" width="44" height="5" rx="2.5" fill={c} filter={`url(#glow-${id})`} /></g>
        <path d="M130,40 V70 M98,58 L114,78 M162,58 L146,78" stroke="#5A6A78" strokeWidth="2" />
        {/* vines */}
        <path d="M84,290 C70,240 110,226 92,190 C80,168 98,140 110,120 C118,104 104,80 112,60" stroke="#2F7A3A" strokeWidth="4" fill="none" />
        <path d="M178,290 C190,250 152,232 170,196 C184,170 160,150 156,128" stroke="#2F7A3A" strokeWidth="4" fill="none" />
        {[[92, 250], [104, 200], [96, 150], [112, 74], [170, 240], [164, 186], [156, 136]].map(([x, y], i) => <path key={i} d={`M${x},${y} q${i % 2 ? 12 : -12},-6 ${i % 2 ? 16 : -16},4 q${i % 2 ? -8 : 8},6 ${i % 2 ? -16 : 16},-4`} fill="#3FA04A" />)}
        {flower(112, 58, 1.2, '#FF8AD0', 0)}{flower(96, 150, 1, c, 1)}{flower(170, 196, 1.1, '#FFD36B', 2)}{flower(92, 236, 0.9, '#FF8AD0', 3)}{flower(158, 128, 0.9, c, 4)}{flower(176, 262, 1, '#9AF0FF', 5)}
      </g>
      {/* drifting petals */}
      {[60, 96, 168, 204, 130].map((x, i) => <ellipse key={i} cx={x} cy={250} rx="3" ry="5" fill={i % 2 ? '#FF8AD0' : c} className="fig-mote" style={{ animationDelay: `${i * 0.8}s` }} />)}
      <Scan {...p} />
    </>
  );
}

/** The Assayer: a clockwork appraiser with jeweler's loupes for eyes. */
export function Assayer(p: P) {
  const { envoy } = p; const c = envoy.color, id = envoy.id;
  const gear = (x: number, y: number, r: number, k: number, rev = false) => (
    <g key={`${x}${y}`} className="fig-gear" style={{ transformOrigin: `${x}px ${y}px`, animationDirection: rev ? 'reverse' : undefined, animationDuration: `${6 + k * 2}s` }}>
      <circle cx={x} cy={y} r={r} fill="none" stroke={`url(#gilt-${id})`} strokeWidth={r * 0.35} strokeDasharray={`${r * 0.4} ${r * 0.3}`} />
      <circle cx={x} cy={y} r={r * 0.62} fill="#2A1E0E" stroke={`url(#gilt-${id})`} strokeWidth="1.4" />
      <circle cx={x} cy={y} r={r * 0.18} fill={`url(#gilt-${id})`} />
    </g>
  );
  return (
    <>
      <Defs envoy={envoy} />
      <circle cx="130" cy="130" r="125" fill={`url(#halo-${id})`} className="fig-breathe" />
      <g className="fig-bob">
        {/* coat */}
        <path d="M76,290 C74,230 86,178 130,168 C174,178 186,230 184,290 Z" fill="#2A2034" stroke={`url(#gilt-${id})`} strokeWidth="1.4" />
        <path d="M130,168 L112,214 L130,290 L148,214 Z" fill="#14101C" />
        {/* exposed clockwork chest */}
        <circle cx="130" cy="226" r="34" fill="#120C08" stroke={`url(#gilt-${id})`} strokeWidth="2" />
        {gear(120, 218, 16, 0)}{gear(144, 236, 11, 1, true)}{gear(124, 246, 8, 2, true)}
        {/* pendulum */}
        <g className="fig-pendulum" style={{ transformOrigin: '130px 262px' }}>
          <path d="M130,262 V286" stroke={`url(#gilt-${id})`} strokeWidth="1.6" /><circle cx="130" cy="288" r="5" fill={c} />
        </g>
        {/* head: a brass dome */}
        <path d="M86,112 C86,64 108,42 130,42 C152,42 174,64 174,112 C174,140 156,160 130,162 C104,160 86,140 86,112 Z" fill="#3A2C18" stroke={`url(#gilt-${id})`} strokeWidth="2" />
        {[60, 80, 100].map((y) => <path key={y} d={`M${96 - (y - 60) * 0.1},${y + 40} H${164 + (y - 60) * 0.1}`} stroke="#5A4626" strokeWidth="1" />)}
        <rect x="104" y="28" width="52" height="16" rx="3" fill={`url(#gilt-${id})`} />
        <rect x="112" y="6" width="36" height="24" rx="3" fill="#2A1E0E" stroke={`url(#gilt-${id})`} />
        {/* loupe eyes: one big, one small */}
        <g className="fig-eyes">
          <circle cx="112" cy="100" r="18" fill="#03060A" stroke={`url(#gilt-${id})`} strokeWidth="5" />
          <circle cx="112" cy="100" r="12" fill={c} opacity=".4" filter={`url(#glow-${id})`} />
          <circle cx="112" cy="100" r="5" fill="#FFFFFF" />
          <circle cx="152" cy="104" r="11" fill="#03060A" stroke={`url(#gilt-${id})`} strokeWidth="4" />
          <circle cx="152" cy="104" r="6" fill={c} opacity=".5" />
          <circle cx="152" cy="104" r="2.6" fill="#FFFFFF" />
        </g>
        <path d="M94,100 H74 M152,115 C150,140 164,150 170,170" stroke={`url(#gilt-${id})`} strokeWidth="1.4" fill="none" />
        <path d="M112,138 H148" stroke="#5A4626" strokeWidth="3" strokeLinecap="round" />
        {/* a gem held up for appraisal */}
        <g transform="translate(196 168)" filter={`url(#glow-${id})`}>
          <polygon points="0,-12 10,-4 6,10 -6,10 -10,-4" fill={c} opacity=".9" className="fig-twinkle" />
          <path d="M-10,-4 L10,-4 M0,-12 L-6,10 M0,-12 L6,10" stroke="#FFFFFF" strokeOpacity=".7" />
        </g>
        <path d="M172,196 C184,188 188,180 190,176" stroke="#2A2034" strokeWidth="10" strokeLinecap="round" fill="none" />
      </g>
      {[50, 210, 80, 180].map((x, i) => <g key={i} className="fig-mote" style={{ animationDelay: `${i * 0.9}s` }}><circle cx={x} cy={250} r="4" fill="none" stroke={c} strokeWidth="1.6" strokeDasharray="2 2" /></g>)}
      <Scan {...p} />
    </>
  );
}

/** The Moth Sovereign: a velvet-winged moth monarch drawn to light. */
export function MothSovereign(p: P) {
  const { envoy } = p; const c = envoy.color, id = envoy.id;
  const wing = (side: 1 | -1) => (
    <g className="fig-wing" style={{ transformOrigin: '130px 150px', animationDelay: side > 0 ? '0s' : '0s' }}>
      <g transform={side < 0 ? 'translate(260 0) scale(-1 1)' : undefined}>
        <path d="M134,140 C160,70 230,40 250,72 C262,96 240,140 196,160 C176,168 150,160 134,150 Z" fill="#3A2E6A" stroke={c} strokeOpacity=".7" />
        <path d="M134,156 C170,160 220,176 226,214 C230,244 196,256 172,238 C152,222 140,190 134,164 Z" fill="#2C2458" stroke={c} strokeOpacity=".6" />
        <circle cx="206" cy="96" r="16" fill="#B9A3FF" opacity=".7" /><circle cx="206" cy="96" r="9" fill="#1A1440" /><circle cx="206" cy="96" r="3.4" fill="#FFFFFF" className="fig-twinkle" />
        <circle cx="194" cy="210" r="10" fill="#FFD36B" opacity=".6" /><circle cx="194" cy="210" r="4" fill="#1A1440" />
        {[0, 1, 2, 3].map((i) => <path key={i} d={`M140,${148 + i * 2} C${170 + i * 14},${120 - i * 14} ${200 + i * 10},${90 - i * 10} ${230 + i * 4},${80 - i * 2}`} stroke={c} strokeOpacity=".25" fill="none" />)}
        <path d="M134,140 C160,70 230,40 250,72" stroke="#FFFFFF" strokeOpacity=".35" strokeWidth="2" fill="none" />
      </g>
    </g>
  );
  return (
    <>
      <Defs envoy={envoy} />
      <circle cx="130" cy="130" r="125" fill={`url(#halo-${id})`} className="fig-breathe" />
      <g className="fig-bob">
        {wing(1)}{wing(-1)}
        {/* fuzzy body */}
        <ellipse cx="130" cy="196" rx="20" ry="62" fill="#E8E0F4" />
        {[150, 170, 190, 210, 230].map((y) => <path key={y} d={`M${112 + (y - 150) * 0.05},${y} Q130,${y + 6} ${148 - (y - 150) * 0.05},${y}`} stroke="#B9A3FF" strokeWidth="2" fill="none" />)}
        <ellipse cx="130" cy="128" rx="24" ry="22" fill="#F4F0FF" />
        <path d="M108,128 C112,116 122,110 130,110 C138,110 148,116 152,128" fill="#FFFFFF" opacity=".7" />
        {/* feathered antennae */}
        {[-1, 1].map((s) => (
          <g key={s}>
            <path d={`M${130 + s * 8},110 C${130 + s * 20},80 ${130 + s * 40},60 ${130 + s * 58},52`} stroke="#E8E0F4" strokeWidth="2" fill="none" />
            {Array.from({ length: 8 }, (_, i) => { const t = i / 8; const x = 130 + s * (10 + t * 46), y = 106 - t * 52; return <path key={i} d={`M${x},${y} l${s * 6},-8 M${x},${y} l${-s * 3},-9`} stroke="#E8E0F4" strokeOpacity=".8" strokeWidth="1" />; })}
          </g>
        ))}
        {/* crown */}
        <path d="M112,112 L116,96 L124,106 L130,92 L136,106 L144,96 L148,112 Z" fill={`url(#gilt-${id})`} />
        <circle cx="130" cy="98" r="2.4" fill={c} filter={`url(#glow-${id})`} />
        <g className="fig-eyes" filter={`url(#glow-${id})`}>
          <ellipse cx="120" cy="130" rx="7" ry="8" fill="#1A1440" /><ellipse cx="140" cy="130" rx="7" ry="8" fill="#1A1440" />
          <circle cx="118" cy="127" r="2.4" fill={c} /><circle cx="138" cy="127" r="2.4" fill={c} />
        </g>
      </g>
      {/* dust of light */}
      {Array.from({ length: 10 }, (_, i) => <circle key={i} cx={40 + i * 20} cy={250} r={1.4 + (i % 3) * 0.6} fill={i % 2 ? '#FFF1B8' : c} className="fig-mote" style={{ animationDelay: `${i * 0.4}s` }} />)}
      <Scan {...p} />
    </>
  );
}

/** The Broker of Shadows: a smoke silhouette in a tailored suit, with coins orbiting it. */
export function BrokerOfShadows(p: P) {
  const { envoy } = p; const c = envoy.color, id = envoy.id;
  return (
    <>
      <Defs envoy={envoy} />
      <circle cx="130" cy="130" r="125" fill={`url(#halo-${id})`} className="fig-breathe" />
      {/* coins orbiting */}
      <g className="fig-orbit-c">
        {[0, 60, 120, 180, 240, 300].map((a, i) => {
          const x = 130 + 108 * Math.cos((a * Math.PI) / 180), y = 150 + 30 * Math.sin((a * Math.PI) / 180);
          return <g key={a} className="fig-coin" style={{ animationDelay: `${i * 0.3}s`, transformOrigin: `${x}px ${y}px` }}><ellipse cx={x} cy={y} rx="9" ry="9" fill={`url(#gilt-${id})`} /><text x={x} y={y + 3.5} textAnchor="middle" fontSize="10" fill="#5A3A0A" fontWeight={700}>◐</text></g>;
        })}
      </g>
      <g className="fig-bob">
        {/* smoke rising off the shoulders */}
        <g filter={`url(#smoke-${id})`} opacity=".75">
          {[0, 1, 2, 3, 4].map((i) => <circle key={i} cx={96 + i * 17} cy={70 - (i % 2) * 14} r={20 + (i % 3) * 5} fill={i % 2 ? '#3A1A6A' : '#1A0A30'} className="fig-swirl" style={{ animationDelay: `${i * 0.6}s` }} />)}
        </g>
        {/* tailored suit */}
        <path d="M70,290 C70,226 86,180 130,170 C174,180 190,226 190,290 Z" fill="#14101E" stroke={c} strokeOpacity=".5" />
        <path d="M130,170 L104,186 L118,250 L130,200 L142,250 L156,186 Z" fill="#0A0812" />
        <path d="M130,176 L120,194 L130,206 L140,194 Z" fill="#E8E0F4" />
        <path d="M130,200 L124,214 L130,252 L136,214 Z" fill={c} />
        <path d="M104,186 L96,214 L118,250 M156,186 L164,214 L142,250" stroke="#2A2238" strokeWidth="2" fill="none" />
        <path d="M150,212 h14" stroke="#E8E0F4" strokeWidth="3" />
        {[230, 250, 270].map((y) => <circle key={y} cx="130" cy={y + 4} r="2" fill={`url(#gilt-${id})`} />)}
        {/* smoke head with a hat brim */}
        <ellipse cx="130" cy="118" rx="34" ry="44" fill="#0E0A1A" filter={`url(#smoke-${id})`} />
        <ellipse cx="130" cy="120" rx="27" ry="36" fill="#120C22" />
        <path d="M84,86 C100,80 160,80 176,86 C170,90 90,90 84,86 Z" fill="#0A0812" />
        <path d="M104,86 C104,56 112,46 130,46 C148,46 156,56 156,86 Z" fill="#0A0812" />
        <rect x="104" y="74" width="52" height="7" fill={c} opacity=".7" />
        <g className="fig-eyes" filter={`url(#glow-${id})`}>
          <path d="M112,118 l14,3 l-14,2 Z" fill={c} /><path d="M148,118 l-14,3 l14,2 Z" fill={c} />
        </g>
        <path d="M118,142 q12,6 24,0" stroke={c} strokeOpacity=".7" strokeWidth="1.6" fill="none" />
      </g>
      {[60, 200, 100, 160].map((x, i) => <circle key={i} cx={x} cy={250} r={6} fill="#2A1450" opacity=".7" filter={`url(#smoke-${id})`} className="fig-mote" style={{ animationDelay: `${i * 0.9}s` }} />)}
      <Scan {...p} />
    </>
  );
}
