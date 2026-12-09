'use client';
// Procedural "vistas": every mine, refiner, forge and strait painted as a luminous alien world,
// with terrain matched to its real region (salt flats, red-earth pits, rainforest, taiga, tower karst, straits…).
// Original art direction: bioluminescent flora, floating rock islands, a ringed gas giant on the horizon.
import { useId, useMemo } from 'react';
import { PROCESSOR_BY_ID, ROUTE_BY_ID } from '@/engine/data/processors';
import { SITE_BY_ID } from '@/engine/data/sites';

export type Biome = 'salt' | 'red_desert' | 'andes' | 'mesa' | 'jungle' | 'savanna' | 'sahel' | 'boreal' | 'karst' | 'steppe' | 'industrial' | 'alpine' | 'tropic_coast' | 'gulf';
export type Structure = 'open_pit' | 'underground' | 'brine' | 'hpal' | 'artisanal' | 'isl' | 'recycled' | 'lab' | 'refiner' | 'forge' | 'sea';
export type Strait = 'desert' | 'jungle' | 'rocky' | 'ice' | 'open' | 'canal' | 'port';
export type EventKind = 'Sanctions' | 'Conflict' | 'Labor' | 'Logistics' | 'Environment' | 'Governance' | 'Market';
export interface VistaSpec { biome: Biome; structure: Structure; place: string; seed: number; strait?: Strait; carrier?: 'shadow' | 'mainstream' | 'green' }

const COUNTRY_BIOME: Record<string, Biome> = {
  COD: 'jungle', GAB: 'jungle', IDN: 'tropic_coast', MMR: 'jungle', GHA: 'jungle', MDG: 'savanna', LKA: 'jungle', RWA: 'jungle',
  TZA: 'savanna', ZMB: 'savanna', MOZ: 'savanna', ZAF: 'savanna', BWA: 'red_desert', NAM: 'red_desert', MLI: 'sahel', BFA: 'sahel',
  AUS: 'red_desert', CHL: 'andes', PER: 'andes', ARG: 'salt', USA: 'mesa', MEX: 'mesa', CAN: 'boreal', FIN: 'boreal', SWE: 'boreal',
  NOR: 'boreal', RUS: 'boreal', CHN: 'industrial', IND: 'industrial', KOR: 'industrial', JPN: 'industrial', BEL: 'industrial',
  DEU: 'industrial', POL: 'industrial', AUT: 'alpine', PRT: 'alpine', CHE: 'alpine', MAR: 'gulf', QAT: 'gulf',
};
const SITE_BIOME: Record<string, Biome> = {
  lithium_atacama: 'salt', mn_kalahari: 'red_desert', ree_bayan_obo: 'steppe', poly_inner_mongolia: 'steppe', al_inner_mongolia: 'steppe',
  poly_xinjiang: 'steppe', al_xinjiang: 'steppe', ga_china: 'steppe', mn_guangxi: 'karst', ba_guizhou: 'karst', w_jiangxi: 'karst',
  mo_henan: 'karst', graphite_heilongjiang: 'boreal', he_kansas: 'steppe', poly_usa: 'boreal', mo_colorado: 'alpine', pt_stillwater: 'alpine',
  sap_montana: 'alpine', graphite_synthetic: 'industrial', dia_lab: 'boreal', he_amur: 'boreal', steel_sweden: 'boreal', ree_kachin: 'jungle',
  copper_zambia: 'savanna', cobalt_kolwezi_mixed: 'savanna', cobalt_kolwezi_cert: 'savanna', pt_bushveld: 'savanna', ga_eu: 'industrial',
};
const PROC_BIOME: Record<string, Biome> = {
  ref_jadeveil: 'industrial', ref_kilnhaven: 'tropic_coast', ref_nordlys: 'boreal', ref_atlas_gate: 'gulf', ref_southern_cross: 'red_desert',
  ref_lodestar: 'tropic_coast', ref_prairie: 'gulf', forge_halcyon: 'karst', forge_seonbi: 'industrial', forge_vltava: 'alpine',
  forge_laredo: 'mesa', forge_arcadia: 'alpine', forge_tamil: 'tropic_coast',
};
const ROUTE_STRAIT: Record<string, Strait> = {
  route_suez: 'desert', route_cape: 'rocky', route_malacca: 'jungle', route_hormuz: 'desert', route_panama: 'canal', route_transpacific: 'open', route_nsr: 'ice',
};
const STRAIT_BIOME: Record<Strait, Biome> = { desert: 'gulf', rocky: 'alpine', jungle: 'tropic_coast', ice: 'boreal', open: 'tropic_coast', canal: 'jungle', port: 'industrial' };

const hash = (s: string) => Math.abs([...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) | 0, 7));

export function vistaFor(id: string): VistaSpec | undefined {
  const s = SITE_BY_ID[id];
  if (s) return { biome: SITE_BIOME[id] ?? COUNTRY_BIOME[s.country] ?? 'steppe', structure: s.method as Structure, place: s.name, seed: hash(id) };
  const p = PROCESSOR_BY_ID[id];
  if (p) {
    if (p.kind === 'carrier') return { biome: 'tropic_coast', structure: 'sea', strait: 'open', place: `${p.brand} on the open ocean`, seed: hash(id), carrier: id.includes('umbra') ? 'shadow' : id.includes('verdant') ? 'green' : 'mainstream' };
    return { biome: PROC_BIOME[id] ?? 'industrial', structure: p.kind === 'refiner' ? 'refiner' : 'forge', place: p.location, seed: hash(id) };
  }
  const r = ROUTE_BY_ID[id];
  if (r) { const st = ROUTE_STRAIT[id] ?? 'open'; return { biome: STRAIT_BIOME[st], structure: 'sea', strait: st, place: r.name, seed: hash(id) }; }
  return undefined;
}

/** Where each world event erupts, with a real-world location. */
export const EVENT_PLACE: Record<string, VistaSpec & { latLng: [number, number] }> = {
  E1: { place: 'Kolwezi, DRC', latLng: [-10.7, 25.5], biome: 'savanna', structure: 'open_pit', seed: 11 },
  E2: { place: 'Bonded warehouses, eastern China', latLng: [31.2, 121.5], biome: 'industrial', structure: 'refiner', seed: 12 },
  E3: { place: 'Port of Long Beach, California', latLng: [33.75, -118.2], biome: 'mesa', structure: 'sea', strait: 'port', seed: 13 },
  E4: { place: 'Bab el-Mandeb strait', latLng: [12.6, 43.4], biome: 'gulf', structure: 'sea', strait: 'desert', seed: 14 },
  E5: { place: 'Pangwa, Kachin State, Myanmar', latLng: [25.9, 98.4], biome: 'jungle', structure: 'isl', seed: 15 },
  E6: { place: 'Rubaya, North Kivu, DRC', latLng: [-1.55, 28.9], biome: 'jungle', structure: 'artisanal', seed: 16 },
  E7: { place: 'Morowali, Central Sulawesi', latLng: [-2.8, 121.9], biome: 'tropic_coast', structure: 'hpal', seed: 17 },
  E8: { place: 'Southern Mali', latLng: [11.0, -7.8], biome: 'sahel', structure: 'open_pit', seed: 18 },
  E9: { place: 'A tailings valley, Minas Gerais-type', latLng: [-20.1, -44.1], biome: 'savanna', structure: 'open_pit', seed: 19 },
  E10: { place: 'Las Bambas corridor, Peru', latLng: [-14.1, -72.3], biome: 'andes', structure: 'open_pit', seed: 20 },
  E11: { place: 'Norilsk, Russian Arctic', latLng: [69.3, 88.2], biome: 'boreal', structure: 'underground', seed: 21 },
  E12: { place: 'Gulf of Finland', latLng: [60.0, 26.0], biome: 'boreal', structure: 'sea', strait: 'rocky', seed: 22, carrier: 'shadow' },
  E13: { place: 'Brussels, EU', latLng: [50.85, 4.35], biome: 'industrial', structure: 'forge', seed: 23 },
  E14: { place: 'Port of Rotterdam', latLng: [51.9, 4.5], biome: 'industrial', structure: 'sea', strait: 'port', seed: 24 },
  E15: { place: 'Geneva', latLng: [46.2, 6.15], biome: 'alpine', structure: 'lab', seed: 25 },
  E16: { place: 'Kokkola, Finland', latLng: [63.8, 23.1], biome: 'boreal', structure: 'recycled', seed: 26 },
};

interface Pal { sky: [string, string]; far: string; mid: string; near: string; flora: string; sea?: string; ridge: 'peaks' | 'rolling' | 'mesa' | 'dunes' | 'karst' | 'flat' }
const PAL: Record<Biome, Pal> = {
  salt: { sky: ['#1B1446', '#F3A77A'], far: '#5A4A7A', mid: '#E9E4F2', near: '#C9C2DD', flora: '#5FF2E0', ridge: 'peaks' },
  red_desert: { sky: ['#1A1238', '#FF9A6B'], far: '#6B3A5A', mid: '#B8502E', near: '#7E3420', flora: '#FFD36B', ridge: 'rolling' },
  andes: { sky: ['#141640', '#E78C8C'], far: '#4B3F6E', mid: '#7A5A4A', near: '#4E3A2E', flora: '#9AF0FF', ridge: 'peaks' },
  mesa: { sky: ['#1A1440', '#FF8F5E'], far: '#5A3A5A', mid: '#C0683E', near: '#80422A', flora: '#FFB36B', ridge: 'mesa' },
  jungle: { sky: ['#0B1C38', '#3CD6B0'], far: '#1C4A5A', mid: '#0F5A48', near: '#06302A', flora: '#3CF2D6', ridge: 'karst' },
  savanna: { sky: ['#1A1540', '#FFB36B'], far: '#5A4A6A', mid: '#B8923E', near: '#6E5424', flora: '#FFE08A', ridge: 'rolling' },
  sahel: { sky: ['#20163E', '#FFC98A'], far: '#6A5070', mid: '#D8A868', near: '#A87C42', flora: '#FFD36B', ridge: 'dunes' },
  boreal: { sky: ['#06102A', '#4A6AA8'], far: '#2A3A6A', mid: '#DCE6F4', near: '#16283A', flora: '#7FFFD4', ridge: 'peaks' },
  karst: { sky: ['#0F1A36', '#7FD6C0'], far: '#2A5A5A', mid: '#1F6A50', near: '#0C4030', flora: '#9CF2B0', ridge: 'karst' },
  steppe: { sky: ['#18163C', '#E8B07A'], far: '#4A4A6A', mid: '#A08A5A', near: '#5E4E32', flora: '#E8D29A', ridge: 'flat' },
  industrial: { sky: ['#15142E', '#C27A6A'], far: '#3A3550', mid: '#4A4458', near: '#24202F', flora: '#9AF0FF', ridge: 'flat' },
  alpine: { sky: ['#0E1838', '#8AB6E8'], far: '#3A4A7A', mid: '#2F6A4A', near: '#183C2A', flora: '#B9FFD0', ridge: 'peaks' },
  tropic_coast: { sky: ['#0E1A3A', '#FF9A8A'], far: '#2A4A6A', mid: '#1F6A5A', near: '#0C3434', flora: '#3CF2D6', sea: '#17A3B0', ridge: 'karst' },
  gulf: { sky: ['#1A1438', '#FFB08A'], far: '#5A4060', mid: '#D8B080', near: '#9E7448', flora: '#FFD36B', sea: '#25AFC0', ridge: 'rolling' },
};

function rng(seed: number) {
  let a = seed >>> 0 || 1;
  return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

const W = 640, H = 320;
function mix(a: string, b: string, t: number) {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16)), pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  return '#' + pa.map((v, i) => Math.round(v + (pb[i] - v) * t).toString(16).padStart(2, '0')).join('');
}

function ridge(r: () => number, y: number, amp: number, style: Pal['ridge']) {
  const pts: string[] = [`M0,${H}`, `L0,${y}`];
  if (style === 'mesa') {
    let x = 0, h = y - r() * amp;
    while (x < W) { const w = 40 + r() * 90; pts.push(`L${x},${h}`, `L${x + w},${h}`); x += w; const nh = y - r() * amp; pts.push(`L${x + 6},${nh}`); h = nh; }
  } else if (style === 'karst') {
    let x = -20;
    while (x < W + 20) { const w = 30 + r() * 50, h = y - amp * (0.4 + r() * 0.9); pts.push(`L${x},${y}`, `C${x + w * 0.05},${h} ${x + w * 0.95},${h} ${x + w},${y}`); x += w * (0.75 + r() * 0.3); }
  } else if (style === 'dunes') {
    for (let x = 0; x <= W; x += 80) { const h = y - r() * amp; pts.push(`Q${x + 40},${h - amp * 0.5} ${x + 80},${y - r() * amp * 0.3}`); }
  } else {
    const step = style === 'peaks' ? 22 : 40;
    const a = style === 'flat' ? amp * 0.25 : amp;
    let h = y;
    for (let x = 0; x <= W + step; x += step) { h = style === 'peaks' ? y - r() * a : y - a * (0.5 + 0.5 * Math.sin(x / 90 + r() * 0.6)); pts.push(`L${x},${h}`); }
  }
  pts.push(`L${W},${H}`, 'Z');
  return pts.join(' ');
}

function FloatingIsle({ x, y, s, fill, flora, k }: { x: number; y: number; s: number; fill: string; flora: string; k: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} className="v-float" style={{ animationDelay: `${k * 1.3}s` }}>
      <path d="M-40,0 C-30,-8 30,-10 42,0 C30,14 14,40 2,64 C-8,40 -28,18 -40,0 Z" fill={fill} />
      <path d="M-42,0 C-28,-12 30,-14 44,0 C30,-4 -20,-4 -42,0 Z" fill={flora} opacity=".55" />
      {[-26, -10, 8, 24].map((vx, i) => <path key={i} d={`M${vx},${4 + i * 2} q${i % 2 ? 4 : -4},18 0,${30 + i * 6}`} stroke={flora} strokeOpacity=".5" strokeWidth="1.2" fill="none" />)}
      {[-26, 8].map((vx, i) => <circle key={i} cx={vx} cy={36 + i * 10} r="1.8" fill={flora} className="v-pulse" />)}
    </g>
  );
}

function Fronds({ side, flora, wilted, r }: { side: 'l' | 'r'; flora: string; wilted: boolean; r: () => number }) {
  const c = wilted ? '#6E6478' : flora;
  const base = side === 'l' ? 0 : W;
  const dir = side === 'l' ? 1 : -1;
  const items = [0, 1, 2, 3].map((i) => ({ x: base + dir * (10 + i * 26 + r() * 10), h: 90 + r() * 80, curl: r() }));
  return (
    <g opacity={wilted ? 0.7 : 1}>
      {items.map((f, i) => {
        const top = H - f.h;
        const cx = f.x + dir * (wilted ? 26 : 10);
        return (
          <g key={i}>
            <path d={`M${f.x},${H} C${f.x - dir * 8},${H - f.h * 0.5} ${cx},${top + 30} ${cx},${top + (wilted ? 40 : 0)}`} stroke={c} strokeWidth={3 - i * 0.4} fill="none" opacity=".85" />
            {!wilted && <path d={`M${cx},${top} c${dir * 10},-6 ${dir * 16},6 ${dir * 8},12 c${-dir * 6},4 ${-dir * 10},-2 ${-dir * 6},-6`} stroke={c} strokeWidth="2" fill="none" />}
            <circle cx={cx} cy={top + (wilted ? 40 : 0)} r={wilted ? 2 : 3.4} fill={c} className={wilted ? undefined : 'v-pulse'} style={{ animationDelay: `${i * 0.5}s` }} />
          </g>
        );
      })}
      {/* broad luminous leaves */}
      {[0, 1].map((i) => (
        <ellipse key={i} cx={base + dir * (30 + i * 40)} cy={H - 20 - i * 8} rx={44} ry={12} transform={`rotate(${dir * (-28 - i * 14)} ${base + dir * (30 + i * 40)} ${H - 20 - i * 8})`}
          fill={c} opacity={wilted ? 0.25 : 0.35} />
      ))}
    </g>
  );
}

function Structure({ spec, pal, E, uid }: { spec: VistaSpec; pal: Pal; E: number; uid: string }) {
  const cx = 320, by = 250;
  const dirty = E < 40;
  const lights = E >= 70 ? '#3CF2D6' : E >= 40 ? '#FFD36B' : '#FF4D3D';
  switch (spec.structure) {
    case 'open_pit':
      return (
        <g>
          {[0, 1, 2, 3, 4].map((i) => (
            <ellipse key={i} cx={cx} cy={by + i * 3} rx={150 - i * 26} ry={34 - i * 6} fill={i % 2 ? '#3A2A2A' : '#4E3632'} stroke={pal.mid} strokeOpacity=".35" />
          ))}
          <ellipse cx={cx} cy={by + 14} rx={30} ry={7} fill={dirty ? '#6A5A20' : '#1A2A4A'} />
          {[0, 1, 2].map((i) => <path key={i} d={`M${cx - 120 + i * 70},${by - 8 + i * 6} q30,-6 60,4`} stroke={dirty ? '#FF9A6B' : pal.flora} strokeWidth="1.6" fill="none" className="v-pulse" style={{ animationDelay: `${i * 0.7}s` }} />)}
          {[0, 1, 2].map((i) => <g key={i} className="v-truck" style={{ animationDelay: `${i * 2.2}s` }}><rect x={cx - 110} y={by - 20 + i * 9} width="9" height="4" fill="#2A2230" /><circle cx={cx - 100} cy={by - 18 + i * 9} r="1.6" fill={lights} /></g>)}
          {E >= 70 && <path d={`M${cx - 170},${by - 6} q20,-14 50,-10 q20,4 40,-2`} stroke="#8BE38B" strokeWidth="5" fill="none" opacity=".7" />}
        </g>
      );
    case 'underground':
      return (
        <g>
          <path d={`M${cx - 26},${by} L${cx - 8},${by - 90} L${cx + 8},${by - 90} L${cx + 26},${by}`} stroke="#9A8A9A" strokeWidth="3" fill="none" />
          <path d={`M${cx - 18},${by - 30} L${cx + 18},${by - 30} M${cx - 13},${by - 60} L${cx + 13},${by - 60}`} stroke="#9A8A9A" strokeWidth="2" />
          <circle cx={cx} cy={by - 96} r="10" fill="none" stroke="#C9B9C9" strokeWidth="2.4" className="v-spin" />
          <rect x={cx + 34} y={by - 36} width="70" height="36" fill="#2A2438" /><rect x={cx - 110} y={by - 26} width="60" height="26" fill="#2A2438" />
          {[0, 1, 2, 3].map((i) => <rect key={i} x={cx + 40 + i * 16} y={by - 26} width="6" height="5" fill={lights} opacity=".85" className="v-flicker" style={{ animationDelay: `${i * 0.4}s` }} />)}
          <path d={`M${cx - 4},${by} L${cx - 14},${H} L${cx + 14},${H} L${cx + 4},${by} Z`} fill={pal.flora} opacity=".35" className="v-pulse" />
        </g>
      );
    case 'brine':
      return (
        <g>
          {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
            const col = ['#2FE0D0', '#36C8C0', '#7FE8B0', '#C8F09A', '#E8F0A0', '#3CF2D6', '#9AF0E0', '#5AD8C8'][i];
            const x = 120 + (i % 4) * 104, y = by - 26 + Math.floor(i / 4) * 34;
            return <rect key={i} x={x} y={y} width="96" height="28" rx="3" fill={col} opacity=".78" stroke="#FFFFFF" strokeOpacity=".5" transform={`skewX(-18)`} />;
          })}
          {[0, 1, 2, 3, 4].map((i) => <ellipse key={i} cx={180 + i * 80} cy={by - 44} rx="30" ry="8" fill="#EAF8FF" opacity=".2" className="v-smoke" filter={`url(#${uid}blur)`} style={{ animationDelay: `${i * 1.1}s` }} />)}
        </g>
      );
    case 'hpal':
      return (
        <g>
          {[0, 1, 2].map((i) => <ellipse key={i} cx={cx - 90 + i * 70} cy={by - 18} rx="28" ry="24" fill="#5A5466" stroke="#8A8296" />)}
          {[0, 1, 2].map((i) => <rect key={i} x={cx + 100 + i * 18} y={by - 110 + i * 10} width="9" height={110 - i * 10} fill="#3A3444" />)}
          {[0, 1, 2].map((i) => <circle key={i} cx={cx + 104 + i * 18} cy={by - 120 + i * 10} r="14" fill="#7A7080" opacity=".55" className="v-smoke" filter={`url(#${uid}blur)`} style={{ animationDelay: `${i * 0.8}s` }} />)}
          <rect x={cx - 140} y={by + 2} width="300" height="6" fill="#2A2430" />
          {[0, 1, 2, 3, 4, 5].map((i) => <circle key={i} cx={cx - 120 + i * 50} cy={by + 5} r="2" fill="#FF6A4D" className="v-flicker" />)}
        </g>
      );
    case 'artisanal':
      return (
        <g>
          <path d={`M${cx - 200},${by + 20} Q${cx},${by - 90} ${cx + 200},${by + 20} Z`} fill="#4A3A30" />
          {[0, 1, 2, 3, 4, 5, 6].map((i) => {
            const x = cx - 140 + i * 46, y = by - 10 - Math.sin((i / 6) * Math.PI) * 50;
            return <g key={i}><ellipse cx={x} cy={y} rx="7" ry="5" fill="#120C0A" /><circle cx={x + 3} cy={y - 2} r="1.6" fill="#FFB067" className="v-flicker" style={{ animationDelay: `${i * 0.3}s` }} /></g>;
          })}
          {[0, 1, 2].map((i) => <path key={i} d={`M${cx - 150 + i * 120},${by + 4} l18,-12 l18,12 z`} fill="#3A6A8A" opacity=".7" />)}
        </g>
      );
    case 'isl':
      return (
        <g>
          <path d={`M${cx - 200},${by + 20} Q${cx},${by - 80} ${cx + 200},${by + 20} Z`} fill="#3A3A2A" />
          {[0, 1, 2, 3].map((i) => <ellipse key={i} cx={cx - 90 + i * 60} cy={by - 4 + (i % 2) * 8} rx="26" ry="7" fill="#7AFF6A" opacity=".55" className="v-pulse" style={{ animationDelay: `${i * 0.6}s` }} />)}
          {[0, 1, 2, 3, 4].map((i) => <path key={i} d={`M${cx - 120 + i * 60},${by - 20} l0,-26 m0,10 l-8,-8 m8,4 l7,-9`} stroke="#5A5048" strokeWidth="2" fill="none" />)}
        </g>
      );
    case 'recycled':
    case 'lab':
      return (
        <g>
          <path d={`M${cx - 90},${by} A90,90 0 0 1 ${cx + 90},${by} Z`} fill={`url(#${uid}dome)`} stroke="#EAF8FF" strokeOpacity=".7" />
          {[30, 55, 75].map((rr, i) => <path key={i} d={`M${cx - rr},${by} A${rr},${rr} 0 0 1 ${cx + rr},${by}`} fill="none" stroke="#EAF8FF" strokeOpacity=".25" />)}
          {spec.structure === 'lab'
            ? <polygon points={`${cx},${by - 72} ${cx + 16},${by - 30} ${cx},${by - 6} ${cx - 16},${by - 30}`} fill="#EAF8FF" opacity=".9" className="v-pulse" />
            : [0, 1, 2, 3, 4, 5].map((i) => <circle key={i} cx={cx} cy={by - 40} r="3" fill={i % 2 ? '#3CF2D6' : '#B9A3FF'} className="v-orbit" style={{ animationDelay: `${-i * 0.5}s`, transformOrigin: `${cx}px ${by - 40}px` }} />)}
          <rect x={cx - 140} y={by - 4} width="280" height="6" fill="#2A3048" />
          {E >= 60 && [0, 1, 2, 3].map((i) => <rect key={i} x={cx - 160 + i * 90} y={by - 22} width="40" height="10" fill="#2A4A8A" stroke="#9AF0FF" strokeOpacity=".6" transform={`skewX(-20)`} />)}
        </g>
      );
    case 'refiner':
      return (
        <g>
          {[0, 1, 2, 3].map((i) => <rect key={i} x={cx - 130 + i * 40} y={by - 70 - (i % 2) * 24} width="22" height={70 + (i % 2) * 24} rx="6" fill="#3E3850" stroke="#7A7290" />)}
          {[0, 1].map((i) => <ellipse key={i} cx={cx + 60 + i * 60} cy={by - 16} rx="26" ry="16" fill="#463E58" />)}
          <path d={`M${cx - 120},${by - 40} H${cx + 140}`} stroke="#8A82A0" strokeWidth="2" />
          {[0, 1].map((i) => <rect key={i} x={cx + 150 + i * 16} y={by - 100} width="8" height="100" fill="#2E2840" />)}
          {[0, 1].map((i) => <circle key={i} cx={cx + 154 + i * 16} cy={by - 110} r={dirty ? 16 : 9} fill={dirty ? '#6A6070' : '#EAF8FF'} opacity={dirty ? 0.6 : 0.25} className="v-smoke" filter={`url(#${uid}blur)`} style={{ animationDelay: `${i}s` }} />)}
          {[0, 1, 2, 3, 4, 5, 6].map((i) => <circle key={i} cx={cx - 120 + i * 40} cy={by - 40} r="2" fill={lights} className="v-flicker" style={{ animationDelay: `${i * 0.3}s` }} />)}
          <ellipse cx={cx + 60} cy={by - 20} rx="16" ry="5" fill={pal.flora} opacity=".6" className="v-pulse" />
        </g>
      );
    case 'forge':
      return (
        <g>
          <path d={`M${cx - 170},${by} V${by - 40} ${Array.from({ length: 10 }, (_, i) => `L${cx - 170 + i * 34 + 17},${by - 60} L${cx - 170 + (i + 1) * 34},${by - 40}`).join(' ')} V${by} Z`} fill="#3A3450" stroke="#8A82A0" strokeOpacity=".6" />
          {Array.from({ length: 10 }, (_, i) => <circle key={i} cx={cx - 153 + i * 34} cy={by - 22} r="6" fill="none" stroke={lights} strokeWidth="2" className="v-pulse" style={{ animationDelay: `${i * 0.2}s` }} />)}
          {E >= 60 && Array.from({ length: 6 }, (_, i) => <rect key={i} x={cx - 160 + i * 52} y={by - 66} width="36" height="6" fill="#2A4A8A" stroke="#9AF0FF" strokeOpacity=".6" />)}
          {dirty && [0, 1].map((i) => <circle key={i} cx={cx + 150 + i * 14} cy={by - 80} r="16" fill="#6A6070" opacity=".55" className="v-smoke" filter={`url(#${uid}blur)`} />)}
        </g>
      );
    default:
      return null;
  }
}

function Sea({ spec, pal, E }: { spec: VistaSpec; pal: Pal; E: number }) {
  const st = spec.strait ?? 'open';
  const sea = st === 'ice' ? '#2A5A7A' : pal.sea ?? '#1E8FA6';
  const shore = st === 'desert' ? '#C8A070' : st === 'jungle' || st === 'canal' ? '#0F5A48' : st === 'ice' ? '#DCE6F4' : st === 'port' ? '#3A3550' : '#4A4A5A';
  const narrow = st !== 'open';
  const ship = spec.carrier ?? (E < 40 ? 'shadow' : E >= 70 ? 'green' : 'mainstream');
  return (
    <g>
      <rect x="0" y="196" width={W} height={H - 196} fill={sea} />
      <rect x="0" y="196" width={W} height={H - 196} fill="url(#seaShade)" />
      {Array.from({ length: 14 }, (_, i) => <path key={i} d={`M${(i * 53) % W},${210 + (i * 37) % 100} q10,-3 20,0`} stroke="#EAF8FF" strokeOpacity=".35" fill="none" className="v-wave" style={{ animationDelay: `${i * 0.3}s` }} />)}
      {narrow && <path d={`M0,190 L0,${H} L150,${H} C120,280 160,240 110,215 C80,200 40,196 0,190 Z`} fill={shore} />}
      {narrow && <path d={`M${W},186 L${W},${H} L${W - 140},${H} C${W - 110},270 ${W - 150},236 ${W - 100},212 C${W - 70},198 ${W - 30},192 ${W},186 Z`} fill={shore} />}
      {st === 'ice' && Array.from({ length: 8 }, (_, i) => <polygon key={i} points={`${60 + i * 70},${236 + (i % 3) * 18} ${90 + i * 70},${230 + (i % 3) * 18} ${100 + i * 70},${242 + (i % 3) * 18} ${70 + i * 70},${248 + (i % 3) * 18}`} fill="#EAF8FF" opacity=".85" />)}
      {st === 'canal' && <g><rect x="250" y="196" width="140" height="16" fill="#3A3A4A" /><rect x="262" y="188" width="10" height="8" fill="#FFD36B" /><rect x="368" y="188" width="10" height="8" fill="#FFD36B" /></g>}
      {st === 'port' && [0, 1, 2].map((i) => <path key={i} d={`M${60 + i * 40},200 V140 H${100 + i * 40} M${60 + i * 40},150 l26,-10`} stroke="#9A8AAA" strokeWidth="3" fill="none" />)}
      {st === 'port' && <g>{Array.from({ length: 12 }, (_, i) => <rect key={i} x={30 + (i % 6) * 16} y={180 - Math.floor(i / 6) * 10} width="14" height="9" fill={['#FF6A4D', '#3CF2D6', '#FFD36B', '#B9A3FF'][i % 4]} opacity=".85" />)}</g>}
      <g className="v-bob">
        <g transform="translate(260 238)">
          <path d="M0,0 L130,0 L118,18 L10,18 Z" fill={ship === 'shadow' ? '#141020' : '#2A2C44'} />
          {ship !== 'shadow' && Array.from({ length: 6 }, (_, i) => <rect key={i} x={14 + i * 16} y={-12} width="14" height="12" fill={['#FF6A4D', '#3CF2D6', '#FFD36B', '#B9A3FF', '#EAF8FF', '#8BE38B'][i]} opacity=".9" />)}
          {ship === 'green' && [0, 1].map((i) => <rect key={i} x={30 + i * 50} y={-46} width="10" height="34" rx="5" fill="#EAF8FF" opacity=".9" />)}
          <rect x="104" y="-20" width="16" height="20" fill={ship === 'shadow' ? '#1A1626' : '#EAF8FF'} />
          {ship === 'shadow' ? <circle cx="112" cy="-14" r="1.6" fill="#7A2BD6" /> : <><circle cx="0" cy="2" r="2" fill="#FF4D3D" className="v-flicker" /><circle cx="130" cy="2" r="2" fill="#3CF2D6" className="v-flicker" /></>}
        </g>
        <path d="M250,258 q20,4 40,0 q20,-4 40,0 q20,4 40,0 q20,-4 40,0" stroke="#EAF8FF" strokeOpacity=".5" fill="none" />
      </g>
    </g>
  );
}

function EventLayer({ kind, positive }: { kind: EventKind; positive?: boolean }) {
  if (positive || kind === 'Market') {
    return (
      <g>
        {Array.from({ length: 7 }, (_, i) => <polygon key={i} points={`${320},${-20} ${260 + i * 22},${H} ${276 + i * 22},${H}`} fill="#FFF1B8" opacity=".12" className="v-pulse" style={{ animationDelay: `${i * 0.3}s` }} />)}
        {Array.from({ length: 24 }, (_, i) => <circle key={i} cx={(i * 97) % W} cy={(i * 53) % H} r="2.2" fill="#FFF1B8" className="v-spore" style={{ animationDelay: `${i * 0.25}s` }} />)}
      </g>
    );
  }
  switch (kind) {
    case 'Conflict':
      return (
        <g>
          <rect width={W} height={H} fill="#FF4D3D" opacity=".14" />
          {[0, 1, 2, 3].map((i) => <circle key={i} cx={200 + i * 80} cy={200 - (i % 2) * 20} r={30 + i * 6} fill="#3A2A30" opacity=".6" className="v-smoke" style={{ animationDelay: `${i * 0.6}s` }} />)}
          {[0, 1, 2].map((i) => <ellipse key={i} cx={240 + i * 80} cy={238} rx="18" ry="8" fill="#FF8A3D" className="v-flicker" />)}
        </g>
      );
    case 'Logistics':
      return (
        <g>
          <rect width={W} height={H} fill="#0A0C20" opacity=".35" />
          {[0, 1, 2, 3].map((i) => <ellipse key={i} cx={100 + i * 150} cy={50 + (i % 2) * 20} rx="120" ry="34" fill="#2A2840" opacity=".85" />)}
          <path d="M330,70 l-20,50 l18,0 l-22,56" stroke="#EAF8FF" strokeWidth="3" fill="none" className="v-flash" />
          {[0, 1, 2].map((i) => <g key={i} className="v-drone" style={{ animationDelay: `${i * 0.9}s` }}><circle cx={160 + i * 120} cy={120 + i * 8} r="3" fill="#FF4D3D" /><path d={`M${152 + i * 120},${120 + i * 8} h16`} stroke="#1A1626" strokeWidth="2" /></g>)}
        </g>
      );
    case 'Sanctions':
      return (
        <g>
          <rect width={W} height={H} fill="#7A2BD6" opacity=".16" />
          <circle cx="320" cy="150" r="70" fill="none" stroke="#B9A3FF" strokeWidth="3" strokeDasharray="10 8" className="v-spin-slow" style={{ transformOrigin: '320px 150px' }} />
          <circle cx="320" cy="150" r="48" fill="#1A0F3A" opacity=".7" stroke="#B9A3FF" />
          <path d="M296,150 h48 M320,126 v48" stroke="#B9A3FF" strokeWidth="5" transform="rotate(45 320 150)" />
          <rect x="0" y="232" width={W} height="6" fill="#B9A3FF" opacity=".7" />
        </g>
      );
    case 'Labor':
      return (
        <g>
          {[0, 1].map((i) => <polygon key={i} points={`${i ? 600 : 40},0 ${i ? 380 : 260},${H} ${i ? 460 : 180},${H}`} fill="#EAF8FF" opacity=".14" className="v-sweep" style={{ transformOrigin: `${i ? 600 : 40}px 0px`, animationDelay: `${i}s` }} />)}
          {Array.from({ length: 6 }, (_, i) => <circle key={i} cx={120 + i * 80} cy={280 - (i % 2) * 14} r="5" fill="#FFFFFF" className="v-flash" style={{ animationDelay: `${i * 0.4}s` }} />)}
        </g>
      );
    case 'Environment':
      return (
        <g>
          <path d={`M0,250 C120,236 200,270 320,256 C440,242 520,270 ${W},252 L${W},${H} L0,${H} Z`} fill="#6A6A2A" opacity=".85" className="v-wave" />
          <path d={`M0,268 C140,258 240,286 360,272 C480,258 560,282 ${W},270 L${W},${H} L0,${H} Z`} fill="#4A4A1A" opacity=".9" />
          <rect width={W} height={H} fill="#7AFF6A" opacity=".06" />
        </g>
      );
    case 'Governance':
      return (
        <g>
          {Array.from({ length: 9 }, (_, i) => <ellipse key={i} cx={140 + i * 45} cy={262 + (i % 2) * 4} rx="16" ry="9" fill="#5A5060" />)}
          {[0, 1, 2, 3].map((i) => <g key={i}><path d={`M${170 + i * 90},262 V214`} stroke="#C9B9C9" strokeWidth="2" /><path d={`M${170 + i * 90},214 l26,6 l-26,8 z`} fill={['#FF4D3D', '#FFD36B', '#3CF2D6', '#FF4D3D'][i]} className="v-flag" /></g>)}
        </g>
      );
    default:
      return null;
  }
}

export function Vista({ spec, E, event, height, label = true, compact = false }: {
  spec: VistaSpec; E: number; event?: { kind: EventKind; positive?: boolean }; height?: number; label?: boolean; compact?: boolean;
}) {
  const rawId = useId();
  const uid = `v${rawId.replace(/[^a-zA-Z0-9]/g, '')}`;
  const pal = PAL[spec.biome];
  const dirty = E < 40;
  const art = useMemo(() => {
    const r = rng(spec.seed);
    const isles = Array.from({ length: ['jungle', 'karst', 'alpine', 'andes', 'tropic_coast'].includes(spec.biome) ? 3 : 2 }, (_, i) => ({ x: 70 + i * 220 + r() * 80, y: 60 + r() * 70, s: 0.55 + r() * 0.6 }));
    const stars = Array.from({ length: 40 }, () => ({ x: r() * W, y: r() * 120, r: r() * 1.1 + 0.3 }));
    const far = ridge(r, 176, 70, pal.ridge);
    const far2 = ridge(r, 196, 46, pal.ridge === 'karst' ? 'karst' : pal.ridge === 'dunes' ? 'dunes' : pal.ridge === 'mesa' ? 'mesa' : 'peaks');
    const moss = Array.from({ length: 46 }, () => ({ x: r() * W, y: 222 + r() * 96, r: 0.6 + r() * 1.6, p: r() < 0.3 }));
    const giants = Array.from({ length: 3 }, (_, i) => ({ x: i === 0 ? 40 + r() * 80 : i === 1 ? 520 + r() * 80 : 200 + r() * 240, h: 90 + r() * 70, s: 0.8 + r() * 0.5 }));
    const mid = ridge(r, 212, 30, pal.ridge === 'karst' ? 'karst' : pal.ridge === 'mesa' ? 'mesa' : 'rolling');
    const trees = Array.from({ length: 18 }, () => ({ x: r() * W, y: 214 + r() * 30, s: 0.6 + r() * 0.8 }));
    const spores = Array.from({ length: compact ? 10 : 22 }, () => ({ x: r() * W, y: 120 + r() * 200, d: r() * 6, s: 1 + r() * 1.8 }));
    const fronds = { l: rng(spec.seed + 1), r: rng(spec.seed + 2) };
    return { isles, stars, far, far2, mid, trees, spores, fronds, moss, giants };
  }, [spec.seed, spec.biome, pal.ridge, compact]);

  const showSea = spec.structure === 'sea';
  return (
    <div className="vista" style={{ position: 'relative', width: '100%', aspectRatio: height ? undefined : `${W} / ${H}`, height, borderRadius: compact ? 10 : 14, overflow: 'hidden', border: '1px solid var(--hair)' }}>
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid slice" width="100%" height="100%" style={{ display: 'block' }} aria-hidden>
        <defs>
          <linearGradient id={`${uid}sky`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={pal.sky[0]} /><stop offset=".75" stopColor={pal.sky[1]} /></linearGradient>
          <radialGradient id={`${uid}planet`} cx="35%" cy="35%" r="70%"><stop offset="0" stopColor="#FFE2F0" /><stop offset=".5" stopColor="#B9A3FF" /><stop offset="1" stopColor="#3A2A7A" /></radialGradient>
          <linearGradient id={`${uid}haze`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={pal.sky[1]} stopOpacity="0" /><stop offset="1" stopColor={pal.sky[1]} stopOpacity=".55" /></linearGradient>
          <radialGradient id={`${uid}dome`} cx="50%" cy="80%" r="80%"><stop offset="0" stopColor="#9AF0FF" stopOpacity=".55" /><stop offset="1" stopColor="#B9A3FF" stopOpacity=".1" /></radialGradient>
          <linearGradient id="seaShade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#FFFFFF" stopOpacity=".18" /><stop offset="1" stopColor="#020418" stopOpacity=".55" /></linearGradient>
          <filter id={`${uid}blur`}><feGaussianBlur stdDeviation="2" /></filter>
          <filter id={`${uid}soft`} x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="7" /></filter>
          <filter id={`${uid}glow`} x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="2.4" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge></filter>
          <radialGradient id={`${uid}sun`} cx="30%" cy="62%" r="45%"><stop offset="0" stopColor={mix(pal.sky[1], '#FFFFFF', 0.55)} stopOpacity=".9" /><stop offset=".35" stopColor={pal.sky[1]} stopOpacity=".45" /><stop offset="1" stopColor={pal.sky[1]} stopOpacity="0" /></radialGradient>
          <linearGradient id={`${uid}farG`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={mix(pal.far, pal.sky[1], 0.35)} /><stop offset="1" stopColor={pal.far} /></linearGradient>
          <linearGradient id={`${uid}far2G`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={mix(pal.far, pal.mid, 0.45)} /><stop offset="1" stopColor={mix(pal.far, pal.near, 0.5)} /></linearGradient>
          <linearGradient id={`${uid}midG`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={mix(pal.mid, '#FFFFFF', 0.12)} /><stop offset="1" stopColor={mix(pal.mid, pal.near, 0.55)} /></linearGradient>
          <linearGradient id={`${uid}nearG`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={pal.near} /><stop offset="1" stopColor={mix(pal.near, '#05040F', 0.6)} /></linearGradient>
          <radialGradient id={`${uid}smoke`}><stop offset="0" stopColor="#5A5060" stopOpacity=".9" /><stop offset="1" stopColor="#5A5060" stopOpacity="0" /></radialGradient>
          <linearGradient id={`${uid}ray`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#FFFFFF" stopOpacity=".22" /><stop offset="1" stopColor="#FFFFFF" stopOpacity="0" /></linearGradient>
        </defs>
        <rect width={W} height={H} fill={`url(#${uid}sky)`} />
        {art.stars.map((s, i) => <circle key={i} cx={s.x} cy={s.y} r={s.r} fill="#FFFFFF" opacity=".7" className={i % 5 === 0 ? 'v-pulse' : undefined} />)}
        <rect width={W} height={H} fill={`url(#${uid}sun)`} />
        {/* ringed gas giant and a small moon */}
        <g opacity=".75">
          <circle cx="520" cy="78" r="70" fill={`url(#${uid}planet)`} />
          {[0, 1, 2].map((i) => <ellipse key={i} cx="520" cy={62 + i * 18} rx="68" ry="4" fill="#FFFFFF" opacity=".08" />)}
          <ellipse cx="520" cy="80" rx="118" ry="16" fill="none" stroke="#FFE2F0" strokeOpacity=".45" strokeWidth="3" transform="rotate(-14 520 80)" />
          <circle cx="410" cy="40" r="9" fill="#EAF8FF" opacity=".7" />
        </g>
        {spec.biome === 'boreal' && <path d="M0,70 C120,20 220,110 340,50 C460,0 540,90 640,40 L640,90 C540,140 460,50 340,100 C220,160 120,70 0,120 Z" fill="#3CF2D6" opacity=".22" className="v-aurora" filter={`url(#${uid}blur)`} />}
        {art.isles.map((s, i) => <FloatingIsle key={i} x={s.x} y={s.y} s={s.s} fill={pal.far} flora={pal.flora} k={i} />)}
        {/* winged creatures */}
        {[0, 1, 2].map((i) => <g key={i} transform={`translate(0 ${70 + i * 22})`}><path d="M0,0 q6,-7 12,0 q6,-7 12,0" stroke="#140F2A" strokeWidth="2" fill="none" className="v-glide" style={{ animationDelay: `${-i * 6}s` }} /></g>)}
        <path d={art.far} fill={`url(#${uid}farG)`} />
        {spec.biome === 'boreal' || spec.biome === 'andes' || spec.biome === 'alpine' ? <path d={art.far} fill="#FFFFFF" opacity=".14" /> : null}
        <rect y="140" width={W} height="80" fill={`url(#${uid}haze)`} />
        {!showSea && <path d={art.far2} fill={`url(#${uid}far2G)`} />}
        {['jungle', 'karst', 'alpine', 'tropic_coast', 'boreal'].includes(spec.biome) && [0, 1, 2].map((i) => (
          <polygon key={i} points={`${150 + i * 120},0 ${190 + i * 120},0 ${300 + i * 150},${H} ${200 + i * 150},${H}`} fill={`url(#${uid}ray)`} opacity=".7" className="v-pulse" style={{ animationDelay: `${i * 0.9}s`, animationDuration: '5s' }} />
        ))}
        {!showSea && <path d={art.mid} fill={`url(#${uid}midG)`} />}
        {!showSea && !dirty && art.moss.map((m, i) => <circle key={i} cx={m.x} cy={m.y} r={m.r} fill={pal.flora} opacity={m.p ? 0.9 : 0.4} className={m.p ? 'v-pulse' : undefined} style={m.p ? { animationDelay: `${i * 0.17}s` } : undefined} />)}
        {!showSea && ['jungle', 'karst', 'tropic_coast', 'savanna', 'alpine'].includes(spec.biome) && art.giants.map((t, i) => (
          <g key={i} opacity={dirty ? 0.55 : 1}>
            <path d={`M${t.x},${H} C${t.x - 6},${H - t.h * 0.5} ${t.x + 8},${H - t.h * 0.8} ${t.x},${H - t.h}`} stroke={mix(pal.near, '#000000', 0.3)} strokeWidth={7 * t.s} fill="none" />
            <ellipse cx={t.x} cy={H - t.h} rx={46 * t.s} ry={14 * t.s} fill={mix(pal.near, pal.mid, 0.3)} />
            <ellipse cx={t.x} cy={H - t.h - 5 * t.s} rx={34 * t.s} ry={8 * t.s} fill={mix(pal.mid, pal.flora, 0.25)} opacity=".8" />
            {!dirty && [-30, -14, 4, 20, 34].map((dx, k) => <path key={k} d={`M${t.x + dx * t.s},${H - t.h + 6} q${k % 2 ? 3 : -3},${16 + k * 4} 0,${26 + k * 6}`} stroke={pal.flora} strokeOpacity=".6" strokeWidth="1.2" fill="none" filter={`url(#${uid}glow)`} />)}
          </g>
        ))}
        {!showSea && spec.biome === 'salt' && Array.from({ length: 30 }, (_, i) => <path key={i} d={`M${(i * 61) % W},${225 + (i * 13) % 90} l12,-5 l12,5 l-12,5 z`} fill="none" stroke="#FFFFFF" strokeOpacity=".5" />)}
        {!showSea && (spec.biome === 'boreal') && art.trees.map((t, i) => <path key={i} d={`M${t.x},${t.y} l${-7 * t.s},${16 * t.s} h${14 * t.s} z M${t.x},${t.y - 8 * t.s} l${-5 * t.s},${12 * t.s} h${10 * t.s} z`} fill="#0E2A30" />)}
        {!showSea && (spec.biome === 'jungle' || spec.biome === 'karst' || spec.biome === 'tropic_coast') && art.trees.map((t, i) => <circle key={i} cx={t.x} cy={t.y} r={12 * t.s} fill={pal.near} opacity=".9" />)}
        {!showSea && (spec.biome === 'savanna' || spec.biome === 'sahel') && art.trees.slice(0, 7).map((t, i) => <g key={i}><path d={`M${t.x},${t.y + 10} v-16`} stroke="#3A2A1A" strokeWidth="2" /><ellipse cx={t.x} cy={t.y - 8} rx={16 * t.s} ry={4 * t.s} fill="#3A4A2A" /></g>)}
        {!showSea && spec.biome === 'red_desert' && art.trees.slice(0, 10).map((t, i) => <circle key={i} cx={t.x} cy={t.y + 6} r={4 * t.s} fill="#8A7A3A" opacity=".8" />)}
        {showSea ? <Sea spec={spec} pal={pal} E={E} /> : (pal.sea && <rect x="0" y="292" width={W} height="28" fill={pal.sea} opacity=".7" />)}
        {!showSea && <Structure spec={spec} pal={pal} E={E} uid={uid} />}
        {/* foreground ground band */}
        {!showSea && <path d={`M0,${H} L0,292 C160,282 300,300 460,288 C540,284 600,290 ${W},286 L${W},${H} Z`} fill={`url(#${uid}nearG)`} />}
        <Fronds side="l" flora={pal.flora} wilted={dirty} r={art.fronds.l} />
        <Fronds side="r" flora={pal.flora} wilted={dirty} r={art.fronds.r} />
        <g filter={compact ? undefined : `url(#${uid}glow)`}>
          {art.spores.map((s, i) => <circle key={i} cx={s.x} cy={s.y} r={s.s} fill={dirty ? '#C9B9A0' : pal.flora} opacity=".9" className="v-spore" style={{ animationDelay: `${-s.d}s` }} />)}
        </g>
        {dirty && !event && <rect width={W} height={H} fill="#FF4D3D" opacity=".08" />}
        {dirty && !event && [0, 1, 2].map((i) => <ellipse key={i} cx={200 + i * 140} cy={140 + (i % 2) * 20} rx="150" ry="46" fill={`url(#${uid}smoke)`} opacity=".55" className="v-drift" filter={`url(#${uid}soft)`} />)}
        {event && <EventLayer kind={event.kind} positive={event.positive} />}
        <rect width={W} height={H} fill="none" stroke="#000" strokeOpacity=".0" />
      </svg>
      {label && (
        <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, padding: compact ? '14px 8px 5px' : '22px 12px 8px', background: 'linear-gradient(transparent, rgba(7,6,26,.85))', fontSize: compact ? 11 : 12.5, color: 'rgba(234,248,255,.9)', letterSpacing: '.04em' }}>
          {spec.place}
        </div>
      )}
    </div>
  );
}
