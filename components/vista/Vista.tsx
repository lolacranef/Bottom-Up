'use client';
// Procedural "vistas": every mine, refiner, forge and strait painted as a luminous alien world.
// Each real region gets its own theme: sky, celestial body, a landmark loosely drawn from the real place
// (Licancabur over the Atacama salt, a Kimberley-style monolith, Deadvlei clay pans, Guangxi tower karst,
// an Atlas kasbah, aurora over Finnish lakes...) and its own bioluminescent flora. Original art direction.
import { useId, useMemo } from 'react';
import type * as React from 'react';
import { PROCESSOR_BY_ID, ROUTE_BY_ID } from '@/engine/data/processors';
import { SITE_BY_ID } from '@/engine/data/sites';

export type Biome =
  | 'salt' | 'red_desert' | 'namib' | 'andes' | 'mesa' | 'jungle' | 'highland' | 'savanna' | 'sahel' | 'maghreb'
  | 'boreal' | 'tundra' | 'karst' | 'steppe' | 'industrial' | 'harbor' | 'europe' | 'alpine' | 'tropic_coast' | 'gulf';
export type Structure = 'open_pit' | 'underground' | 'brine' | 'hpal' | 'artisanal' | 'isl' | 'recycled' | 'lab' | 'refiner' | 'forge' | 'sea';
export type Strait = 'desert' | 'jungle' | 'rocky' | 'ice' | 'open' | 'canal' | 'port';
export type EventKind = 'Sanctions' | 'Conflict' | 'Labor' | 'Logistics' | 'Environment' | 'Governance' | 'Market';
export interface VistaSpec { biome: Biome; structure: Structure; place: string; seed: number; strait?: Strait; carrier?: 'shadow' | 'mainstream' | 'green' }

const COUNTRY_BIOME: Record<string, Biome> = {
  COD: 'jungle', GAB: 'jungle', IDN: 'tropic_coast', MMR: 'jungle', GHA: 'jungle', MDG: 'savanna', LKA: 'highland', RWA: 'highland',
  TZA: 'savanna', ZMB: 'savanna', MOZ: 'savanna', ZAF: 'savanna', BWA: 'namib', NAM: 'namib', MLI: 'sahel', BFA: 'sahel',
  AUS: 'red_desert', CHL: 'andes', PER: 'andes', ARG: 'salt', USA: 'mesa', MEX: 'mesa', CAN: 'boreal', FIN: 'boreal', SWE: 'boreal',
  NOR: 'boreal', RUS: 'tundra', CHN: 'industrial', IND: 'industrial', KOR: 'harbor', JPN: 'harbor', BEL: 'europe',
  DEU: 'europe', POL: 'europe', AUT: 'alpine', PRT: 'alpine', CHE: 'alpine', MAR: 'maghreb', QAT: 'gulf',
};
const SITE_BIOME: Record<string, Biome> = {
  lithium_atacama: 'salt', mn_kalahari: 'namib', ree_bayan_obo: 'steppe', poly_inner_mongolia: 'steppe', al_inner_mongolia: 'steppe',
  poly_xinjiang: 'steppe', al_xinjiang: 'steppe', ga_china: 'steppe', mn_guangxi: 'karst', ba_guizhou: 'karst', w_jiangxi: 'karst',
  mo_henan: 'karst', graphite_heilongjiang: 'boreal', he_kansas: 'steppe', poly_usa: 'boreal', mo_colorado: 'alpine', pt_stillwater: 'alpine',
  sap_montana: 'alpine', graphite_synthetic: 'industrial', dia_lab: 'boreal', steel_sweden: 'boreal', ree_kachin: 'jungle',
  copper_zambia: 'savanna', cobalt_kolwezi_mixed: 'savanna', cobalt_kolwezi_cert: 'savanna', pt_bushveld: 'savanna', mn_groote: 'tropic_coast',
};
const PROC_BIOME: Record<string, Biome> = {
  ref_jadeveil: 'industrial', ref_kilnhaven: 'tropic_coast', ref_nordlys: 'boreal', ref_atlas_gate: 'maghreb', ref_southern_cross: 'red_desert',
  ref_lodestar: 'tropic_coast', ref_prairie: 'steppe', forge_halcyon: 'karst', forge_seonbi: 'harbor', forge_vltava: 'europe',
  forge_laredo: 'mesa', forge_arcadia: 'highland', forge_tamil: 'tropic_coast',
};
const ROUTE_STRAIT: Record<string, Strait> = {
  route_suez: 'desert', route_cape: 'rocky', route_malacca: 'jungle', route_hormuz: 'desert', route_panama: 'canal', route_transpacific: 'open', route_nsr: 'ice',
};
const ROUTE_BIOME: Record<string, Biome> = {
  route_suez: 'gulf', route_cape: 'namib', route_malacca: 'tropic_coast', route_hormuz: 'gulf', route_panama: 'jungle', route_transpacific: 'harbor', route_nsr: 'tundra',
};

const hash = (s: string) => Math.abs([...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) | 0, 7));

export function vistaFor(id: string): VistaSpec | undefined {
  const s = SITE_BY_ID[id];
  if (s) return { biome: SITE_BIOME[id] ?? COUNTRY_BIOME[s.country] ?? 'steppe', structure: s.method as Structure, place: s.name, seed: hash(id) };
  const p = PROCESSOR_BY_ID[id];
  if (p) {
    if (p.kind === 'carrier') {
      const carrier = id.includes('umbra') ? 'shadow' : id.includes('verdant') ? 'green' : 'mainstream';
      return { biome: carrier === 'shadow' ? 'tundra' : carrier === 'green' ? 'tropic_coast' : 'gulf', structure: 'sea', strait: 'open', place: `${p.brand} on the open ocean`, seed: hash(id), carrier };
    }
    return { biome: PROC_BIOME[id] ?? 'industrial', structure: p.kind === 'refiner' ? 'refiner' : 'forge', place: p.location, seed: hash(id) };
  }
  const r = ROUTE_BY_ID[id];
  if (r) return { biome: ROUTE_BIOME[id] ?? 'tropic_coast', structure: 'sea', strait: ROUTE_STRAIT[id] ?? 'open', place: r.name, seed: hash(id) };
  return undefined;
}

/** Where each world event erupts, with a real-world location. */
export const EVENT_PLACE: Record<string, VistaSpec & { latLng: [number, number] }> = {
  E1: { place: 'Kolwezi, DRC', latLng: [-10.7, 25.5], biome: 'savanna', structure: 'open_pit', seed: 11 },
  E2: { place: 'Bonded warehouses, eastern China', latLng: [31.2, 121.5], biome: 'industrial', structure: 'refiner', seed: 12 },
  E3: { place: 'Port of Long Beach, California', latLng: [33.75, -118.2], biome: 'mesa', structure: 'sea', strait: 'port', seed: 13 },
  E4: { place: 'Bab el-Mandeb strait', latLng: [12.6, 43.4], biome: 'gulf', structure: 'sea', strait: 'desert', seed: 14 },
  E5: { place: 'Pangwa, Kachin State, Myanmar', latLng: [25.9, 98.4], biome: 'jungle', structure: 'isl', seed: 15 },
  E6: { place: 'Rubaya, North Kivu, DRC', latLng: [-1.55, 28.9], biome: 'highland', structure: 'artisanal', seed: 16 },
  E7: { place: 'Morowali, Central Sulawesi', latLng: [-2.8, 121.9], biome: 'tropic_coast', structure: 'hpal', seed: 17 },
  E8: { place: 'Southern Mali', latLng: [11.0, -7.8], biome: 'sahel', structure: 'open_pit', seed: 18 },
  E9: { place: 'A tailings valley, Minas Gerais-type', latLng: [-20.1, -44.1], biome: 'highland', structure: 'open_pit', seed: 19 },
  E10: { place: 'Las Bambas corridor, Peru', latLng: [-14.1, -72.3], biome: 'andes', structure: 'open_pit', seed: 20 },
  E11: { place: 'Norilsk, Russian Arctic', latLng: [69.3, 88.2], biome: 'tundra', structure: 'underground', seed: 21 },
  E12: { place: 'Gulf of Finland', latLng: [60.0, 26.0], biome: 'boreal', structure: 'sea', strait: 'rocky', seed: 22, carrier: 'shadow' },
  E13: { place: 'Brussels, EU', latLng: [50.85, 4.35], biome: 'europe', structure: 'forge', seed: 23 },
  E14: { place: 'Port of Rotterdam', latLng: [51.9, 4.5], biome: 'europe', structure: 'sea', strait: 'port', seed: 24 },
  E15: { place: 'Geneva', latLng: [46.2, 6.15], biome: 'alpine', structure: 'lab', seed: 25 },
  E16: { place: 'Kokkola, Finland', latLng: [63.8, 23.1], biome: 'boreal', structure: 'recycled', seed: 26 },
};

// ---------------------------------------------------------------------------------------------
// Themes
type Ridge = 'peaks' | 'rolling' | 'mesa' | 'dunes' | 'karst' | 'flat';
type Celestial = 'giant' | 'twin_moons' | 'binary' | 'sun' | 'galaxy' | 'crescent' | 'halo' | 'eclipse' | 'shattered' | 'aurora' | 'pale_moon';
type Flora = 'curl' | 'tuft' | 'crystal' | 'fungus' | 'pine' | 'reed' | 'cactus' | 'coral' | 'blossom' | 'palm';
interface Theme {
  sky: [string, string, string]; far: string; mid: string; near: string; flora: string; accent: string; sea?: string;
  ridge: Ridge; celestial: Celestial; body: [string, string]; fg: Flora; isles?: number; snow?: boolean; rays?: boolean; stars?: number;
}
const THEME: Record<Biome, Theme> = {
  salt: { sky: ['#1E0B3E', '#8C3A8C', '#FFB49A'], far: '#5A3A7A', mid: '#F2ECF8', near: '#B9AED6', flora: '#7FF6FF', accent: '#FF7AD9', ridge: 'peaks', celestial: 'twin_moons', body: ['#FFE8F4', '#C9A0E0'], fg: 'crystal', snow: true, stars: 30 },
  red_desert: { sky: ['#160614', '#7A1E36', '#FF7A2E'], far: '#4A1428', mid: '#C04A22', near: '#5E1C10', flora: '#FFD36B', accent: '#FF5A3A', ridge: 'rolling', celestial: 'sun', body: ['#FFE6A8', '#FF5A2A'], fg: 'tuft', stars: 14 },
  namib: { sky: ['#03061E', '#1A1E5A', '#E88A6A'], far: '#5A2238', mid: '#E0703A', near: '#7A2A14', flora: '#9AF0FF', accent: '#FF9AE0', ridge: 'dunes', celestial: 'galaxy', body: ['#E6D8FF', '#7A6AE0'], fg: 'crystal', stars: 80 },
  andes: { sky: ['#060E36', '#2E3A8E', '#F08AB0'], far: '#3A3470', mid: '#6E5070', near: '#3A2838', flora: '#9AF0FF', accent: '#C79AFF', ridge: 'peaks', celestial: 'giant', body: ['#FFE2F0', '#6A4AC0'], fg: 'curl', isles: 4, snow: true, rays: true, stars: 40 },
  mesa: { sky: ['#14062A', '#5A1E5A', '#FF6A3A'], far: '#4A1E46', mid: '#B85A36', near: '#5A2418', flora: '#FFB36B', accent: '#4AF0FF', ridge: 'mesa', celestial: 'binary', body: ['#FFF4D0', '#FF8A4A'], fg: 'cactus', stars: 26 },
  jungle: { sky: ['#01050F', '#04223A', '#0A6A5E'], far: '#0A3A44', mid: '#0A4A3A', near: '#03201A', flora: '#3CF2D6', accent: '#FF4FD8', ridge: 'karst', celestial: 'crescent', body: ['#D8FFF4', '#3CF2D6'], fg: 'fungus', isles: 2, stars: 60 },
  highland: { sky: ['#0A1A3A', '#3A6A8A', '#E8E0B0'], far: '#2A4A5A', mid: '#2E7A4A', near: '#163A22', flora: '#B9FF8A', accent: '#FFB0E0', ridge: 'rolling', celestial: 'halo', body: ['#FFFBE0', '#E8E0B0'], fg: 'curl', isles: 1, rays: true, stars: 10 },
  savanna: { sky: ['#1E0A3A', '#A0405A', '#FFC05A'], far: '#4A2A4A', mid: '#B88A36', near: '#5A4018', flora: '#FFE08A', accent: '#7AFFC8', ridge: 'rolling', celestial: 'giant', body: ['#FFE0B0', '#C0602A'], fg: 'tuft', stars: 20 },
  sahel: { sky: ['#2A0E3A', '#C0607A', '#FFE0A0'], far: '#7A4A6A', mid: '#E0A868', near: '#A07038', flora: '#FFD36B', accent: '#FF8AD0', ridge: 'dunes', celestial: 'halo', body: ['#FFF6E0', '#FFD0A0'], fg: 'reed', stars: 8 },
  maghreb: { sky: ['#0E0A36', '#5A2A7A', '#FF9A6A'], far: '#5A2A4A', mid: '#C8603A', near: '#6A2A1A', flora: '#5AF0D0', accent: '#FFD36B', ridge: 'peaks', celestial: 'crescent', body: ['#FFF0D0', '#FFD36B'], fg: 'palm', snow: true, stars: 40 },
  boreal: { sky: ['#010620', '#06264A', '#1E6A8A'], far: '#1A2E5A', mid: '#D8E4F4', near: '#0E2230', flora: '#7FFFD4', accent: '#B98AFF', ridge: 'peaks', celestial: 'aurora', body: ['#EAF8FF', '#9AD8FF'], fg: 'pine', snow: true, stars: 70 },
  tundra: { sky: ['#06061A', '#22223E', '#6A5A80'], far: '#26263A', mid: '#B8B8CA', near: '#2A2A38', flora: '#9AB8FF', accent: '#FF6A4D', ridge: 'flat', celestial: 'shattered', body: ['#D8D8F0', '#6A6A9A'], fg: 'crystal', snow: true, stars: 60 },
  karst: { sky: ['#06141E', '#1E5A5A', '#C8F0D0'], far: '#1E4A4A', mid: '#1F6A50', near: '#0A3828', flora: '#9CF2B0', accent: '#FFB0D0', ridge: 'karst', celestial: 'pale_moon', body: ['#F4FFF4', '#B0E0C8'], fg: 'reed', rays: true, stars: 12 },
  steppe: { sky: ['#060828', '#2A2A6A', '#E8A06A'], far: '#3A3A5A', mid: '#9A8A4A', near: '#4A4224', flora: '#E8D29A', accent: '#7AD8FF', ridge: 'flat', celestial: 'galaxy', body: ['#FFE8C8', '#7AD8FF'], fg: 'tuft', stars: 90 },
  industrial: { sky: ['#08041A', '#3A0E3A', '#E04A6A'], far: '#2A1E3A', mid: '#3A3048', near: '#1A1424', flora: '#9AF0FF', accent: '#FF4FD8', ridge: 'flat', celestial: 'eclipse', body: ['#FFB0C8', '#1A0A20'], fg: 'reed', stars: 6 },
  harbor: { sky: ['#040A24', '#16306A', '#FF8AA0'], far: '#1E2A5A', mid: '#2A3A5A', near: '#121A30', flora: '#9AF0FF', accent: '#FFB0D8', sea: '#1A8AB0', ridge: 'peaks', celestial: 'crescent', body: ['#FFF0F6', '#FFB0D8'], fg: 'blossom', stars: 30 },
  europe: { sky: ['#0A0E2A', '#2A3A6A', '#B8C8E8'], far: '#2A3A5A', mid: '#3A6A4A', near: '#1A3020', flora: '#B9FFD0', accent: '#FFD36B', ridge: 'rolling', celestial: 'twin_moons', body: ['#F4F8FF', '#B8C8E8'], fg: 'curl', stars: 30 },
  alpine: { sky: ['#041030', '#1E4A9A', '#A8E8F8'], far: '#2A3A7A', mid: '#2F6A4A', near: '#183C2A', flora: '#B9FFD0', accent: '#9AD8FF', ridge: 'peaks', celestial: 'giant', body: ['#F0FAFF', '#5A8AE0'], fg: 'curl', isles: 2, snow: true, rays: true, stars: 30 },
  tropic_coast: { sky: ['#0A0630', '#5A1E7A', '#FF8A9A'], far: '#2A2A6A', mid: '#1F6A5A', near: '#0C3434', flora: '#3CF2D6', accent: '#FF6AD0', sea: '#18B0B8', ridge: 'karst', celestial: 'crescent', body: ['#FFF0F8', '#FF8AC8'], fg: 'coral', isles: 2, stars: 40 },
  gulf: { sky: ['#060A2A', '#2A2A6A', '#FFB07A'], far: '#5A3A5A', mid: '#D8B080', near: '#9E7448', flora: '#FFD36B', accent: '#5AF0FF', sea: '#25B8C8', ridge: 'dunes', celestial: 'twin_moons', body: ['#FFF4E0', '#FFD0A0'], fg: 'palm', stars: 50 },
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

function ridge(r: () => number, y: number, amp: number, style: Ridge) {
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

// ---------------------------------------------------------------------------------------------
// Sky bodies
function CelestialBody({ t, uid, flip }: { t: Theme; uid: string; flip: boolean }) {
  const x = flip ? 130 : 510;
  const [b0, b1] = t.body;
  switch (t.celestial) {
    case 'giant':
      return (
        <g opacity=".85">
          <circle cx={x} cy="82" r="66" fill={`url(#${uid}planet)`} />
          {[0, 1, 2].map((i) => <ellipse key={i} cx={x} cy={64 + i * 18} rx="64" ry="4" fill="#FFFFFF" opacity=".08" />)}
          <ellipse cx={x} cy="84" rx="112" ry="15" fill="none" stroke={b0} strokeOpacity=".5" strokeWidth="3" transform={`rotate(${flip ? 14 : -14} ${x} 84)`} />
          <circle cx={flip ? 240 : 400} cy="38" r="8" fill={b0} opacity=".75" />
        </g>
      );
    case 'twin_moons':
      return (
        <g>
          <circle cx={x} cy="70" r="40" fill={b0} opacity=".16" filter={`url(#${uid}soft)`} />
          <circle cx={x} cy="70" r="30" fill={`url(#${uid}planet)`} />
          <circle cx={x + (flip ? 62 : -62)} cy="42" r="13" fill={b1} opacity=".9" />
          <circle cx={x + (flip ? 66 : -58)} cy="39" r="13" fill={t.sky[0]} opacity=".55" />
        </g>
      );
    case 'binary':
      return (
        <g>
          <circle cx={x} cy="150" r="70" fill={b1} opacity=".35" filter={`url(#${uid}soft)`} />
          <circle cx={x - 26} cy="146" r="22" fill={b0} />
          <circle cx={x + 30} cy="128" r="11" fill={mix(b0, b1, 0.4)} />
          <circle cx={x + 30} cy="128" r="20" fill={b1} opacity=".25" />
        </g>
      );
    case 'sun':
      return (
        <g>
          <circle cx={x - (flip ? -40 : 40)} cy="170" r="120" fill={b1} opacity=".3" filter={`url(#${uid}soft)`} />
          <circle cx={x - (flip ? -40 : 40)} cy="170" r="62" fill={`url(#${uid}planet)`} />
          {[0, 1, 2, 3].map((i) => <rect key={i} x={x - (flip ? -40 : 40) - 70} y={150 + i * 9} width="140" height="2.5" fill={t.sky[1]} opacity=".55" />)}
        </g>
      );
    case 'galaxy':
      return (
        <g>
          <ellipse cx="320" cy="70" rx="380" ry="34" fill={b1} opacity=".22" transform="rotate(-18 320 70)" filter={`url(#${uid}soft)`} />
          <ellipse cx="320" cy="70" rx="300" ry="12" fill={b0} opacity=".2" transform="rotate(-18 320 70)" filter={`url(#${uid}soft)`} />
          {Array.from({ length: 50 }, (_, i) => {
            const u = (i * 0.618) % 1, along = -300 + u * 600, off = ((i * 37) % 30) - 15;
            const a = (-18 * Math.PI) / 180;
            return <circle key={i} cx={320 + along * Math.cos(a) - off * Math.sin(a)} cy={70 + along * Math.sin(a) + off * Math.cos(a)} r={0.5 + (i % 3) * 0.4} fill="#FFFFFF" opacity=".8" />;
          })}
          <circle cx={x} cy="44" r="10" fill={b0} opacity=".85" />
        </g>
      );
    case 'crescent':
      return (
        <g>
          <circle cx={x} cy="72" r="56" fill={b1} opacity=".18" filter={`url(#${uid}soft)`} />
          <circle cx={x} cy="72" r="38" fill={b0} mask={`url(#${uid}cres)`} />
          <circle cx={x + (flip ? 84 : -84)} cy="36" r="5" fill={b0} opacity=".7" />
        </g>
      );
    case 'halo':
      return (
        <g>
          <circle cx={x} cy="96" r="80" fill={b0} opacity=".22" filter={`url(#${uid}soft)`} />
          <circle cx={x} cy="96" r="22" fill={b0} />
          <circle cx={x} cy="96" r="60" fill="none" stroke={b0} strokeOpacity=".35" strokeWidth="3" />
          <circle cx={x} cy="96" r="64" fill="none" stroke={t.accent} strokeOpacity=".18" strokeWidth="2" />
        </g>
      );
    case 'eclipse':
      return (
        <g>
          <circle cx={x} cy="78" r="60" fill={b0} opacity=".3" filter={`url(#${uid}soft)`} />
          <circle cx={x} cy="78" r="36" fill="none" stroke={b0} strokeWidth="3" filter={`url(#${uid}glow)`} className="v-pulse" />
          <circle cx={x} cy="78" r="35" fill={b1} />
        </g>
      );
    case 'shattered':
      return (
        <g>
          <circle cx={x} cy="74" r="44" fill={`url(#${uid}planet)`} opacity=".9" />
          <path d={`M${x - 30},${50} L${x - 6},${72} L${x - 14},${96} M${x - 6},${72} L${x + 24},${66} L${x + 36},${88}`} stroke={t.sky[0]} strokeWidth="2.5" fill="none" />
          {Array.from({ length: 14 }, (_, i) => {
            const a = (i / 14) * Math.PI * 2, rr = 64 + (i % 3) * 10;
            return <polygon key={i} points={`0,-3 3,1 -2,3`} transform={`translate(${x + Math.cos(a) * rr} ${74 + Math.sin(a) * rr * 0.3}) scale(${1 + (i % 4)})`} fill={b0} opacity=".8" />;
          })}
          <ellipse cx={x} cy="74" rx="78" ry="16" fill="none" stroke={b0} strokeOpacity=".2" strokeDasharray="2 6" transform={`rotate(-10 ${x} 74)`} />
        </g>
      );
    case 'aurora':
      return (
        <g>
          <g className="v-aurora" filter={`url(#${uid}blur)`}>
            <path d="M0,60 C120,10 220,100 340,40 C460,-10 540,80 640,30 L640,90 C540,140 460,50 340,100 C220,160 120,70 0,120 Z" fill={t.flora} opacity=".5" />
            <path d="M0,30 C140,70 260,0 380,30 C500,60 560,10 640,20 L640,40 C560,40 500,90 380,60 C260,30 140,100 0,60 Z" fill={t.accent} opacity=".45" />
          </g>
          <g opacity=".22">{Array.from({ length: 22 }, (_, i) => <rect key={i} x={i * 30} y={20 + (i % 4) * 8} width="2" height={50 + (i % 5) * 14} fill={i % 3 ? t.flora : t.accent} className="v-pulse" style={{ animationDelay: `${i * 0.2}s` }} />)}</g>
          <circle cx={x} cy="44" r="12" fill={b0} mask={`url(#${uid}cres)`} />
        </g>
      );
    case 'pale_moon':
      return (
        <g>
          <circle cx={x} cy="96" r="78" fill={b0} opacity=".55" />
          <circle cx={x - 20} cy="80" r="12" fill={b1} opacity=".35" />
          <circle cx={x + 24} cy="110" r="18" fill={b1} opacity=".3" />
          <circle cx={x} cy="96" r="110" fill={b0} opacity=".18" filter={`url(#${uid}soft)`} />
        </g>
      );
  }
}

// ---------------------------------------------------------------------------------------------
// Shared alien pieces
function FloatingIsle({ x, y, s, fill, flora, k }: { x: number; y: number; s: number; fill: string; flora: string; k: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <g className="v-float" style={{ animationDelay: `${k * 1.3}s` }}>
        <path d="M-40,0 C-30,-8 30,-10 42,0 C30,14 14,40 2,64 C-8,40 -28,18 -40,0 Z" fill={fill} />
        <path d="M-42,0 C-28,-12 30,-14 44,0 C30,-4 -20,-4 -42,0 Z" fill={flora} opacity=".55" />
        {[-26, -10, 8, 24].map((vx, i) => <path key={i} d={`M${vx},${4 + i * 2} q${i % 2 ? 4 : -4},18 0,${30 + i * 6}`} stroke={flora} strokeOpacity=".5" strokeWidth="1.2" fill="none" />)}
        {[-26, 8].map((vx, i) => <circle key={i} cx={vx} cy={36 + i * 10} r="1.8" fill={flora} className="v-pulse" />)}
      </g>
    </g>
  );
}

function Palm({ x, y, s, c, glow }: { x: number; y: number; s: number; c: string; glow: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M0,0 C4,-30 -2,-60 8,-90" stroke={c} strokeWidth="5" fill="none" />
      {[-150, -110, -70, -30, 10, 50].map((a, i) => <path key={i} d="M8,-90 q20,-12 46,4 q-24,-2 -46,-4 z" fill={c} transform={`rotate(${a + 60} 8 -90)`} />)}
      {[0, 1, 2].map((i) => <circle key={i} cx={4 + i * 4} cy={-84} r="2.4" fill={glow} className="v-pulse" style={{ animationDelay: `${i * 0.4}s` }} />)}
    </g>
  );
}

function Flier({ x, y, s, c, edge, uid }: { x: number; y: number; s: number; c: string; edge: string; uid: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <g className="v-float">
        <path d="M0,0 C-20,-14 -50,-14 -74,4 C-52,0 -30,4 -12,10 L0,6 L12,10 C30,4 52,0 74,4 C50,-14 20,-14 0,0 Z" fill={c} stroke={edge} strokeWidth="1.4" filter={`url(#${uid}glow)`} />
        <path d="M0,6 q3,22 -6,38" stroke={edge} strokeWidth="1.4" fill="none" />
        <circle cx="0" cy="2" r="2" fill={edge} />
      </g>
    </g>
  );
}

function Jelly({ x, y, s, c, k }: { x: number; y: number; s: number; c: string; k: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <g className="v-float" style={{ animationDelay: `${-k * 1.7}s`, animationDuration: `${6 + k}s` }}>
        <path d="M-12,0 C-12,-16 12,-16 12,0 C8,3 -8,3 -12,0 Z" fill={c} opacity=".55" />
        <path d="M-7,-6 C-6,-12 6,-12 7,-6" stroke="#FFFFFF" strokeOpacity=".7" fill="none" />
        {[-8, -3, 2, 7].map((dx, i) => <path key={i} d={`M${dx},2 q${i % 2 ? 3 : -3},10 0,${18 + i * 3}`} stroke={c} strokeOpacity=".7" strokeWidth="1.2" fill="none" />)}
      </g>
    </g>
  );
}

// ---------------------------------------------------------------------------------------------
// Region landmarks: `back` sits on the far horizon; `front` sits on the near ground (land scenes only).
function Landmark({ biome, t, uid, layer, sea, dirty, r }: { biome: Biome; t: Theme; uid: string; layer: 'back' | 'front'; sea: boolean; dirty: boolean; r: () => number }) {
  const glow = dirty ? '#8A7A80' : t.flora;
  const acc = dirty ? '#8A6A70' : t.accent;
  const dark = mix(t.near, '#05040F', 0.5);
  if (layer === 'back') {
    switch (biome) {
      case 'salt': // Licancabur-style volcano cones over the salar
        return (
          <g>
            {[[70, 158, 290, 92], [380, 452, 560, 120]].map(([a, p, b, py], i) => (
              <g key={i}>
                <path d={`M${a},196 L${p - 8},${py + 2} L${p + 8},${py} L${b},196 Z`} fill={mix(t.far, t.sky[1], 0.25 + i * 0.15)} />
                <path d={`M${p - 22},${py + 18} L${p - 8},${py + 2} L${p + 8},${py} L${p + 24},${py + 16} L${p + 10},${py + 12} L${p},${py + 20} L${p - 10},${py + 12} Z`} fill="#F6F0FF" opacity=".9" />
                <ellipse cx={p} cy={py + 1} rx="9" ry="2.5" fill={acc} className="v-pulse" filter={`url(#${uid}glow)`} />
              </g>
            ))}
          </g>
        );
      case 'red_desert': { // monolith with glowing seams
        const m = mix(t.mid, t.far, 0.25);
        return (
          <g>
            <path d="M80,200 C86,162 116,140 170,138 C236,136 284,146 300,172 C304,182 306,194 308,200 Z" fill={m} />
            {[110, 140, 172, 206, 240, 270].map((x, i) => <path key={i} d={`M${x},${148 + (i % 2) * 4} C${x + 4},170 ${x - 4},186 ${x + 2},200`} stroke={mix(m, '#000000', 0.35)} strokeWidth="2" fill="none" />)}
            <path d="M150,150 l8,14 l-6,10 l10,16 M232,146 l-6,16 l8,8 l-4,20" stroke={glow} strokeWidth="1.6" fill="none" filter={`url(#${uid}glow)`} className="v-pulse" />
          </g>
        );
      }
      case 'namib': // great star dune, crisp lit/shadow faces
        return (
          <g>
            <path d="M170,200 Q330,92 420,104 Q520,136 640,200 Z" fill={mix(t.mid, '#FFD0A0', 0.15)} />
            <path d="M420,104 Q440,160 480,200 L640,200 Q520,136 420,104 Z" fill={mix(t.mid, '#2A0820', 0.55)} />
            <path d="M0,200 Q90,140 160,150 Q200,170 230,200 Z" fill={mix(t.mid, '#2A0820', 0.3)} />
            <path d="M170,200 Q330,92 420,104" stroke="#FFE8D0" strokeOpacity=".6" strokeWidth="1.5" fill="none" />
          </g>
        );
      case 'andes': // smoking snow volcano + great sky-ray
        return (
          <g>
            <path d="M190,200 L322,70 L346,66 L488,200 Z" fill={mix(t.far, '#120A28', 0.25)} />
            <path d="M296,96 L322,70 L346,66 L374,94 L356,88 L344,100 L330,90 L314,102 Z" fill="#F4F0FF" opacity=".92" />
            {[0, 1, 2].map((i) => <circle key={i} cx={334 + i * 6} cy={52 - i * 4} r={14 + i * 4} fill={mix(t.sky[1], '#FFFFFF', 0.3)} opacity=".3" className="v-smoke" filter={`url(#${uid}blur)`} style={{ animationDelay: `${i * 1.2}s` }} />)}
            <Flier x={150} y={64} s={0.9} c="#160E34" edge={acc} uid={uid} />
          </g>
        );
      case 'mesa': // striated butte and a glowing-veined arch
        return (
          <g>
            <path d="M50,200 L72,118 L250,116 L272,200 Z" fill={mix(t.mid, t.far, 0.35)} />
            {[130, 146, 162, 180].map((y, i) => <path key={i} d={`M${68 - i * 2},${y} H${258 + i * 3}`} stroke={i % 2 ? '#FFD0A0' : '#5A1E2A'} strokeOpacity=".35" strokeWidth="3" />)}
            <path d="M396,200 L400,140 C416,116 500,114 518,140 L522,200 L500,200 L498,162 C490,140 432,140 424,162 L422,200 Z" fill={mix(t.mid, t.far, 0.5)} />
            <path d="M404,150 C420,126 496,124 512,148 M408,176 q8,-6 4,-20" stroke={glow} strokeWidth="1.6" fill="none" filter={`url(#${uid}glow)`} className="v-pulse" />
          </g>
        );
      case 'jungle': // canopy wall with hanging luminous vines and a glowing falls
        return (
          <g>
            {Array.from({ length: 12 }, (_, i) => <circle key={i} cx={i * 58 + (i % 2) * 14} cy={168 + (i % 3) * 8} r={40 + (i % 3) * 10} fill={mix(t.far, '#000000', 0.25)} />)}
            <rect x="470" y="120" width="16" height="90" fill={`url(#${uid}fall)`} />
            <path d="M478,122 V210" stroke="#FFFFFF" strokeOpacity=".6" strokeDasharray="4 8" strokeWidth="2" className="v-fall" />
            <ellipse cx="478" cy="210" rx="22" ry="5" fill={glow} opacity=".6" filter={`url(#${uid}glow)`} />
            {Array.from({ length: 14 }, (_, i) => <path key={i} d={`M${20 + i * 46},${150 + (i % 3) * 6} v${20 + (i % 4) * 12}`} stroke={i % 3 ? glow : acc} strokeOpacity=".6" strokeWidth="1.2" className="v-sway" />)}
          </g>
        );
      case 'highland': // misty Virunga-style cone with a cloud cap
        return (
          <g>
            <path d="M330,200 L440,96 L470,94 L580,200 Z" fill={mix(t.far, t.sky[2], 0.25)} />
            <ellipse cx="455" cy="98" rx="60" ry="14" fill="#FFFFFF" opacity=".45" filter={`url(#${uid}soft)`} />
          </g>
        );
      case 'sahel': // adobe towers with protruding beams
        return (
          <g>
            {[[380, 70], [418, 96], [460, 120], [502, 90], [540, 64]].map(([x, h], i) => (
              <g key={i}>
                <path d={`M${x},204 V${204 - h + 10} Q${x + 14},${204 - h - 12} ${x + 28},${204 - h + 10} V204 Z`} fill={mix(t.mid, '#6A3A28', 0.35)} />
                {[0, 1, 2].map((k) => <path key={k} d={`M${x - 3},${204 - h + 24 + k * 18} h4 M${x + 27},${204 - h + 24 + k * 18} h4`} stroke="#3A2018" strokeWidth="2" />)}
                <rect x={x + 11} y={204 - h / 2} width="6" height="8" rx="3" fill={acc} className="v-flicker" style={{ animationDelay: `${i * 0.4}s` }} />
              </g>
            ))}
          </g>
        );
      case 'maghreb': // kasbah with star lanterns
        return (
          <g>
            <path d="M350,206 V150 H560 V206 Z" fill={mix(t.mid, '#3A1418', 0.25)} />
            {[350, 410, 490, 536].map((x, i) => (
              <g key={i}>
                <path d={`M${x - 4},206 L${x},${118 - (i % 2) * 16} H${x + 28} L${x + 32},206 Z`} fill={mix(t.mid, '#3A1418', 0.15 + i * 0.05)} />
                {[0, 1, 2, 3].map((k) => <rect key={k} x={x + k * 8} y={112 - (i % 2) * 16} width="5" height="7" fill={mix(t.mid, '#3A1418', 0.15)} />)}
                <path d={`M${x + 14},${140 - (i % 2) * 10} l3,5 l5,1 l-4,4 l1,5 l-5,-3 l-5,3 l1,-5 l-4,-4 l5,-1 z`} fill={acc} className="v-pulse" filter={`url(#${uid}glow)`} style={{ animationDelay: `${i * 0.5}s` }} />
              </g>
            ))}
            {Array.from({ length: 6 }, (_, i) => <path key={i} d={`M${370 + i * 30},176 v8 a4,4 0 0 1 8,0 v-8`} fill="#1A0A10" />)}
          </g>
        );
      case 'karst': { // Guangxi tower karst: tall pillars, some floating, mist bands and falls
        const cols = [[60, 60, 1], [140, 96, 0], [230, 44, 1], [330, 110, 0], [420, 70, 1], [520, 50, 0], [600, 90, 1]];
        return (
          <g>
            {cols.map(([x, top, floating], i) => {
              const w = 34 + (i % 3) * 10, bot = floating ? 160 + (i % 2) * 20 : 204;
              return (
                <g key={i} className={floating ? 'v-float' : undefined} style={{ animationDelay: `${i * 0.9}s` }}>
                  <path d={`M${x},${bot} C${x - 4},${top + 40} ${x + 2},${top} ${x + w / 2},${top} C${x + w - 2},${top} ${x + w + 4},${top + 40} ${x + w},${bot} ${floating ? `Q${x + w / 2},${bot + 30} ${x},${bot}` : ''} Z`} fill={mix(t.far, t.sky[2], 0.1 + (i % 3) * 0.12)} />
                  <ellipse cx={x + w / 2} cy={top + 4} rx={w / 2 + 2} ry="7" fill={mix(t.mid, t.flora, 0.35)} />
                  {[0, 1, 2].map((k) => <path key={k} d={`M${x + 6 + k * (w / 3)},${top + 8} q${k % 2 ? 3 : -3},14 0,${22 + k * 8}`} stroke={glow} strokeOpacity=".55" strokeWidth="1.1" fill="none" />)}
                  {i === 3 && <path d={`M${x + w / 2},${top + 10} V200`} stroke="#EAFFF4" strokeOpacity=".55" strokeWidth="3" strokeDasharray="5 7" className="v-fall" />}
                </g>
              );
            })}
            {[120, 160].map((y, i) => <rect key={i} x="-40" y={y} width="720" height="18" fill="#EAFFF4" opacity=".16" filter={`url(#${uid}soft)`} className="v-drift" />)}
          </g>
        );
      }
      case 'industrial': { // smog megacity skyline with neon
        const blds = Array.from({ length: 16 }, (_, i) => ({ x: i * 42 - 6 + r() * 10, w: 22 + r() * 22, h: 30 + r() * 80 }));
        return (
          <g>
            {blds.map((b, i) => (
              <g key={i}>
                <rect x={b.x} y={210 - b.h} width={b.w} height={b.h} fill={mix(t.far, '#000000', 0.2 + (i % 3) * 0.1)} />
                {Array.from({ length: Math.floor(b.h / 12) }, (_, k) => <rect key={k} x={b.x + 4 + (k % 2) * (b.w / 2 - 2)} y={214 - b.h + k * 10} width="3" height="3" fill={k % 3 ? glow : acc} opacity=".75" />)}
                {i % 4 === 0 && <rect x={b.x} y={210 - b.h} width={b.w} height="2" fill={acc} filter={`url(#${uid}glow)`} />}
                {i % 5 === 1 && <circle cx={b.x + b.w / 2} cy={204 - b.h} r="2" fill="#FF4D3D" className="v-flicker" />}
              </g>
            ))}
            <rect x="-20" y="150" width="680" height="40" fill={t.accent} opacity=".14" filter={`url(#${uid}soft)`} className="v-drift" />
          </g>
        );
      }
      case 'harbor': // lit cable bridge across the bay
        return (
          <g>
            <rect x="0" y="206" width={W} height="14" fill={t.sea} opacity=".7" />
            {[180, 460].map((x, i) => <path key={i} d={`M${x},208 V136 M${x + 8},208 V136 M${x - 2},150 H${x + 10}`} stroke={mix(t.far, '#FFFFFF', 0.25)} strokeWidth="3" />)}
            <path d="M0,196 Q184,140 184,140 Q320,196 464,140 Q640,196 640,196" stroke={glow} strokeWidth="1.4" fill="none" filter={`url(#${uid}glow)`} />
            <rect x="0" y="194" width={W} height="4" fill={mix(t.far, '#000000', 0.3)} />
            {Array.from({ length: 20 }, (_, i) => <circle key={i} cx={16 + i * 32} cy="195" r="1.4" fill={i % 2 ? glow : acc} className="v-pulse" style={{ animationDelay: `${i * 0.15}s` }} />)}
          </g>
        );
      case 'europe': // old town spires and slow wind turbines on the hills
        return (
          <g>
            {[[60, 150], [120, 164], [560, 158]].map(([x, y], i) => (
              <g key={i}>
                <path d={`M${x},208 V${y}`} stroke="#E8EEF8" strokeWidth="2" />
                <g className="v-spin-slow" style={{ transformOrigin: `${x}px ${y}px`, animationDelay: `${-i * 3}s` }}>
                  {[0, 120, 240].map((a) => <path key={a} d={`M${x},${y} v-22`} stroke="#E8EEF8" strokeWidth="2" transform={`rotate(${a} ${x} ${y})`} />)}
                </g>
                <circle cx={x} cy={y} r="2" fill="#FF4D3D" className="v-flicker" />
              </g>
            ))}
            {[[250, 40, 40], [292, 30, 52], [326, 22, 96], [352, 30, 46], [386, 34, 60], [424, 40, 38]].map(([x, w, h], i) => (
              <g key={i}>
                <path d={`M${x},212 V${212 - h + (i === 2 ? 40 : 14)} L${x + w / 2},${212 - h} L${x + w},${212 - h + (i === 2 ? 40 : 14)} V212 Z`} fill={mix(t.far, '#000000', 0.25)} />
                {[0, 1].map((k) => <rect key={k} x={x + 6 + k * (w / 2 - 4)} y={212 - h / 2 + (i === 2 ? 20 : 0)} width="4" height="6" fill={acc} opacity=".85" className="v-flicker" style={{ animationDelay: `${i * 0.3 + k}s` }} />)}
              </g>
            ))}
            {!sea && <path d="M0,224 C160,214 300,232 460,220 C560,214 600,222 640,218 V228 C600,232 560,224 460,230 C300,242 160,224 0,234 Z" fill={mix(t.sky[2], t.flora, 0.2)} opacity=".55" />}
          </g>
        );
      case 'alpine': // horn peak above a glacial lake and a waterfall
        return (
          <g>
            <path d="M370,200 L462,58 L484,54 L520,104 L610,200 Z" fill={mix(t.far, '#0A1030', 0.25)} />
            <path d="M440,92 L462,58 L484,54 L506,86 L490,80 L476,96 L462,84 Z" fill="#F6FBFF" opacity=".95" />
            <path d="M462,58 L470,200" stroke="#FFFFFF" strokeOpacity=".12" strokeWidth="10" />
            <rect x="96" y="132" width="10" height="70" fill={`url(#${uid}fall)`} />
            <path d="M101,132 V200" stroke="#FFFFFF" strokeOpacity=".6" strokeDasharray="4 8" strokeWidth="2" className="v-fall" />
          </g>
        );
      case 'tropic_coast': // drifting sky-jellies above the lagoon
        return <g>{[[120, 70, 1], [230, 110, 0.7], [420, 60, 0.85], [560, 120, 0.6]].map(([x, y, s], i) => <Jelly key={i} x={x} y={y} s={s} c={i % 2 ? t.accent : t.flora} k={i} />)}</g>;
      case 'gulf': // wind-tower houses on the shore
        return (
          <g>
            {[[40, 40], [86, 54], [134, 36], [500, 46], [552, 60], [598, 38]].map(([x, h], i) => (
              <g key={i}>
                <rect x={x} y={200 - h} width="38" height={h} fill={mix(t.mid, '#5A3A3A', 0.3)} />
                <rect x={x + 12} y={200 - h - 22} width="14" height="22" fill={mix(t.mid, '#5A3A3A', 0.4)} />
                {[0, 1, 2].map((k) => <rect key={k} x={x + 13 + k * 4} y={200 - h - 18} width="2" height="12" fill="#2A1A20" />)}
                <path d={`M${x + 12},${200 - h + 14} a7,7 0 0 1 14,0 v10 h-14 z`} fill={acc} opacity=".85" className="v-flicker" style={{ animationDelay: `${i * 0.5}s` }} />
              </g>
            ))}
          </g>
        );
      case 'boreal':
        return <g opacity=".06">{[0, 1, 2].map((i) => <polygon key={i} points={`${120 + i * 180},0 ${150 + i * 180},0 ${230 + i * 170},${H} ${170 + i * 170},${H}`} fill={t.flora} />)}</g>;
      case 'tundra': // smelter glow and dark stacks on the polar horizon
        return (
          <g>
            {[440, 466, 492].map((x, i) => <rect key={i} x={x} y={120 + i * 8} width="8" height={86 - i * 8} fill="#14141E" />)}
            <ellipse cx="470" cy="206" rx="80" ry="14" fill={acc} opacity=".35" filter={`url(#${uid}soft)`} />
            {[0, 1, 2].map((i) => <circle key={i} cx={444 + i * 26} cy={110 + i * 8} r="12" fill="#3A3A4A" opacity=".6" className="v-smoke" filter={`url(#${uid}blur)`} style={{ animationDelay: `${i * 0.9}s` }} />)}
          </g>
        );
      case 'steppe': // sky-kites riding the wind over the grass sea
        return <g>{[[180, 90, 0.5], [260, 70, 0.35], [470, 110, 0.42]].map(([x, y, s], i) => <Flier key={i} x={x} y={y} s={s} c="#14143A" edge={i % 2 ? t.accent : t.flora} uid={uid} />)}</g>;
      case 'savanna':
        return <ellipse cx="320" cy="210" rx="360" ry="22" fill={t.sky[2]} opacity=".3" filter={`url(#${uid}soft)`} />;
      default:
        return null;
    }
  }

  // front layer
  if (sea) {
    if (biome === 'tropic_coast') return <g>{[0, 1].map((i) => <Palm key={i} x={i ? 600 : 40} y={232} s={i ? 0.9 : 1.1} c={dark} glow={glow} />)}</g>;
    if (biome === 'gulf' || biome === 'maghreb') return <g>{[0, 1].map((i) => <Palm key={i} x={i ? 610 : 34} y={224} s={0.8} c={dark} glow={glow} />)}</g>;
    return null;
  }
  switch (biome) {
    case 'salt': // mirror flat with glowing waders
      return (
        <g>
          <rect x="0" y="228" width={W} height="30" fill={`url(#${uid}refl)`} opacity=".45" />
          {Array.from({ length: 30 }, (_, i) => <path key={i} d={`M${(i * 61) % W},${236 + (i * 13) % 60} l12,-5 l12,5 l-12,5 z`} fill="none" stroke="#FFFFFF" strokeOpacity=".45" />)}
          {[430, 462, 500, 196].map((x, i) => (
            <g key={i} transform={`translate(${x} ${246 + (i % 2) * 6}) scale(${i === 3 ? 0.7 : 1})`}>
              <path d="M0,0 l-2,18 M4,0 l3,18" stroke="#3A2050" strokeWidth="1.4" />
              <ellipse cx="2" cy="-3" rx="8" ry="5" fill={acc} opacity=".9" />
              <path d="M8,-5 q6,-10 0,-18 q-2,-3 4,-4" stroke={acc} strokeWidth="2" fill="none" />
              <circle cx="12" cy="-22" r="2" fill="#FFFFFF" className="v-pulse" style={{ animationDelay: `${i * 0.5}s` }} />
              <ellipse cx="2" cy="22" rx="8" ry="3" fill={acc} opacity=".25" />
            </g>
          ))}
        </g>
      );
    case 'red_desert': // termite spires
      return (
        <g>
          {[70, 140, 470, 540, 590].map((x, i) => (
            <g key={i}>
              <path d={`M${x - 8},${258 + (i % 2) * 8} C${x - 6},${230} ${x - 2},${214 - i * 3} ${x},${208 - i * 3} C${x + 2},${214 - i * 3} ${x + 6},${230} ${x + 9},${258 + (i % 2) * 8} Z`} fill={mix(t.mid, '#3A0E08', 0.35)} />
              <circle cx={x} cy={226} r="1.8" fill={glow} className="v-pulse" style={{ animationDelay: `${i * 0.6}s` }} />
            </g>
          ))}
        </g>
      );
    case 'namib': // white clay pan with dead camelthorn trees, glowing tips
      return (
        <g>
          <ellipse cx="200" cy="262" rx="170" ry="20" fill="#F1E6E4" opacity=".92" />
          <ellipse cx="200" cy="262" rx="170" ry="20" fill={t.sky[1]} opacity=".18" />
          {[110, 168, 236, 292].map((x, i) => (
            <g key={i} transform={`translate(${x} ${262 - (i % 2) * 4}) scale(${0.8 + (i % 3) * 0.2})`}>
              <path d="M0,0 C-2,-12 2,-20 0,-30 M0,-20 C-8,-26 -14,-30 -18,-40 M0,-26 C8,-30 12,-38 18,-44 M-10,-32 l-8,-2 M8,-36 l6,4" stroke="#1A0A0C" strokeWidth="2.2" fill="none" />
              {[[-18, -40], [18, -44], [-18, -34], [14, -32]].map(([cx, cy], k) => <circle key={k} cx={cx} cy={cy} r="1.8" fill={k % 2 ? acc : glow} className="v-pulse" style={{ animationDelay: `${(i + k) * 0.4}s` }} />)}
            </g>
          ))}
          <path d="M380,290 q20,-10 40,-4 t40,-6 t40,2" stroke={glow} strokeDasharray="1 5" strokeWidth="2" fill="none" filter={`url(#${uid}glow)`} />
        </g>
      );
    case 'jungle': { // lantern tree with weeping tendrils
      const x = 118;
      return (
        <g>
          <path d={`M${x - 14},${H} C${x - 10},240 ${x - 4},180 ${x},120 C${x + 4},180 ${x + 10},240 ${x + 16},${H} Z`} fill={mix(t.near, '#000000', 0.3)} />
          <ellipse cx={x} cy="116" rx="96" ry="26" fill={mix(t.near, t.mid, 0.4)} />
          <ellipse cx={x} cy="110" rx="70" ry="12" fill={mix(t.mid, acc, 0.3)} opacity=".6" />
          {Array.from({ length: 16 }, (_, i) => {
            const tx = x - 84 + i * 11.2;
            return <path key={i} d={`M${tx},${122} q${i % 2 ? 4 : -4},${40} 0,${70 + (i % 5) * 18}`} stroke={i % 3 ? acc : glow} strokeOpacity=".8" strokeWidth="1.3" fill="none" filter={`url(#${uid}glow)`} className="v-sway" style={{ animationDelay: `${i * 0.3}s` }} />;
          })}
        </g>
      );
    }
    case 'highland': // tea/hill terraces and drifting mist
      return (
        <g>
          {Array.from({ length: 7 }, (_, i) => <path key={i} d={`M${-20 + i * 10},${222 + i * 7} C160,${212 + i * 8} 320,${232 + i * 6} 660,${216 + i * 8}`} stroke={mix(t.mid, t.flora, 0.4)} strokeOpacity=".5" strokeWidth="2" fill="none" />)}
          {[0, 1].map((i) => <rect key={i} x="-60" y={200 + i * 30} width="760" height="16" fill="#FFFFFF" opacity=".14" filter={`url(#${uid}soft)`} className="v-drift" style={{ animationDelay: `${-i * 4}s` }} />)}
        </g>
      );
    case 'savanna': // baobabs and a herd of six-legged grazers
      return (
        <g>
          {[[86, 1.1], [560, 0.85]].map(([x, s], i) => (
            <g key={i} transform={`translate(${x} 262) scale(${s})`}>
              <path d="M-16,0 C-20,-30 -14,-56 -8,-64 L8,-64 C14,-56 20,-30 16,0 Z" fill={mix(t.near, '#000000', 0.2)} />
              <path d="M-6,-60 C-4,-40 4,-30 2,-6" stroke={glow} strokeOpacity=".6" strokeWidth="1.4" fill="none" filter={`url(#${uid}glow)`} className="v-pulse" />
              {[-34, -18, 0, 18, 34].map((dx, k) => <path key={k} d={`M0,-62 Q${dx * 0.6},-76 ${dx},-82`} stroke={mix(t.near, '#000000', 0.2)} strokeWidth="3" fill="none" />)}
              {[-34, 0, 34].map((dx, k) => <circle key={k} cx={dx} cy={-84} r="2.4" fill={glow} className="v-pulse" style={{ animationDelay: `${k * 0.5}s` }} />)}
            </g>
          ))}
          {[380, 412, 440].map((x, i) => (
            <g key={i} transform={`translate(${x} ${222 + (i % 2) * 3})`}>
              <ellipse cx="0" cy="0" rx="10" ry="4" fill="#2A1A20" />
              <path d="M8,-2 q6,-10 4,-18" stroke="#2A1A20" strokeWidth="2.2" fill="none" />
              {[-7, -3, 1, 5].map((lx, k) => <path key={k} d={`M${lx},2 v9`} stroke="#2A1A20" strokeWidth="1.2" />)}
              <circle cx="-3" cy="-1" r="1" fill={acc} /><circle cx="3" cy="-1" r="1" fill={acc} /><circle cx="12" cy="-20" r="1.2" fill={acc} />
            </g>
          ))}
        </g>
      );
    case 'sahel': // flat-topped acacias and blowing sand
      return (
        <g>
          {[[90, 1], [540, 0.8]].map(([x, s], i) => (
            <g key={i} transform={`translate(${x} 250) scale(${s})`}>
              <path d="M0,0 C-2,-20 2,-34 -4,-46 M0,-24 C8,-34 14,-38 24,-44" stroke="#3A2418" strokeWidth="3" fill="none" />
              <ellipse cx="6" cy="-50" rx="40" ry="7" fill="#4A4A26" />
              <ellipse cx="6" cy="-54" rx="28" ry="3" fill={glow} opacity=".5" />
            </g>
          ))}
          {[0, 1, 2].map((i) => <path key={i} d={`M${-20 + i * 120},${236 + i * 12} q120,-16 260,0`} stroke="#FFF0D0" strokeOpacity=".3" strokeWidth="3" fill="none" filter={`url(#${uid}blur)`} className="v-drift" />)}
        </g>
      );
    case 'maghreb':
      return <g>{[[60, 266, 1], [520, 262, 0.85], [580, 270, 1.05]].map(([x, y, s], i) => <Palm key={i} x={x} y={y} s={s} c={dark} glow={glow} />)}</g>;
    case 'boreal': // frozen lake reflecting the aurora, ringed by snowy pines
      return (
        <g>
          <ellipse cx="320" cy="252" rx="250" ry="22" fill={`url(#${uid}refl)`} />
          <path d="M120,250 C220,244 300,258 420,248 C480,244 520,252 540,250" stroke={t.flora} strokeOpacity=".5" strokeWidth="4" fill="none" filter={`url(#${uid}blur)`} className="v-aurora" />
          {Array.from({ length: 14 }, (_, i) => {
            const x = 30 + i * 46 + (i % 2) * 8, y = 232 - (i % 3) * 4, s = 0.7 + (i % 4) * 0.15;
            return (
              <g key={i} transform={`translate(${x} ${y}) scale(${s})`}>
                <path d="M0,-34 L-10,-12 L-5,-12 L-14,4 L14,4 L5,-12 L10,-12 Z" fill="#0A1E26" />
                <path d="M0,-34 L-6,-20 L6,-20 Z M-10,-8 L-4,-10 L4,-10 L10,-8" fill="#EAF4FF" opacity=".7" />
                <circle cx="0" cy="-35" r="1.6" fill={i % 2 ? glow : acc} className="v-pulse" style={{ animationDelay: `${i * 0.3}s` }} />
              </g>
            );
          })}
        </g>
      );
    case 'tundra': // ice spires and a blizzard
      return (
        <g>
          {[[60, 60], [110, 40], [520, 70], [580, 46]].map(([x, h], i) => <path key={i} d={`M${x - 10},262 L${x - 2},${262 - h} L${x + 4},${262 - h + 8} L${x + 12},262 Z`} fill={mix(t.mid, t.flora, 0.3)} opacity=".75" stroke={glow} strokeOpacity=".7" filter={`url(#${uid}glow)`} />)}
          <g className="v-drift">{Array.from({ length: 40 }, (_, i) => <path key={i} d={`M${(i * 53) % W},${(i * 37) % H} l14,4`} stroke="#FFFFFF" strokeOpacity=".35" />)}</g>
        </g>
      );
    case 'karst': // winding jade river
      return <path d="M640,226 C520,232 440,226 360,236 C260,248 200,240 140,256 C90,268 40,272 0,286 L0,300 C60,288 110,282 170,270 C240,256 300,262 380,250 C460,240 540,244 640,236 Z" fill={`url(#${uid}refl)`} opacity=".85" />;
    case 'steppe': // felt domes and wind-rippled glowing grass
      return (
        <g>
          {Array.from({ length: 6 }, (_, i) => <path key={i} d={`M${-40 + i * 20},${230 + i * 10} C160,${222 + i * 10} 320,${238 + i * 10} 680,${226 + i * 10}`} stroke={glow} strokeOpacity=".28" strokeWidth="2" fill="none" className="v-wave" style={{ animationDelay: `${i * 0.4}s` }} />)}
          {[[440, 1], [490, 0.75], [140, 0.9]].map(([x, s], i) => (
            <g key={i} transform={`translate(${x} 236) scale(${s})`}>
              <path d="M-22,0 V-10 Q0,-30 22,-10 V0 Z" fill="#EEE4D0" />
              <path d="M-22,-10 Q0,-16 22,-10" stroke={t.accent} strokeWidth="2" fill="none" />
              <rect x="-4" y="-8" width="8" height="8" fill={glow} className="v-flicker" />
              <circle cx="0" cy="-24" r="2" fill={glow} className="v-pulse" />
            </g>
          ))}
        </g>
      );
    case 'harbor':
      return <g>{[0, 1, 2].map((i) => <path key={i} d={`M${60 + i * 36},236 V180 H${100 + i * 36} M${60 + i * 36},190 l24,-10`} stroke={mix(t.far, '#FFFFFF', 0.3)} strokeWidth="2.4" fill="none" />)}</g>;
    case 'alpine': // glacial lake mirroring the sky
      return (
        <g>
          <ellipse cx="400" cy="246" rx="200" ry="18" fill={`url(#${uid}refl)`} />
          <path d="M452,232 L466,262 L480,232" fill="#FFFFFF" opacity=".12" />
        </g>
      );
    case 'tropic_coast': // mangroves with glowing roots
      return (
        <g>
          {[70, 140, 520, 580].map((x, i) => (
            <g key={i}>
              {[-14, -6, 2, 10].map((dx, k) => <path key={k} d={`M${x},${232} q${dx},10 ${dx * 1.6},26`} stroke={k % 2 ? glow : acc} strokeOpacity=".75" strokeWidth="1.4" fill="none" filter={`url(#${uid}glow)`} />)}
              <path d={`M${x},232 v-22`} stroke={dark} strokeWidth="4" />
              <ellipse cx={x} cy="206" rx="26" ry="12" fill={mix(t.near, t.mid, 0.4)} />
            </g>
          ))}
        </g>
      );
    case 'gulf':
      return <g>{[[70, 262, 1], [560, 266, 0.9]].map(([x, y, s], i) => <Palm key={i} x={x} y={y} s={s} c={dark} glow={glow} />)}</g>;
    case 'europe':
    case 'industrial':
    case 'andes':
    case 'mesa':
    default:
      return null;
  }
}

// ---------------------------------------------------------------------------------------------
// Foreground flora: a different plant family per region
function FloraSide({ kind, side, c, c2, wilted, r, uid }: { kind: Flora; side: 'l' | 'r'; c: string; c2: string; wilted: boolean; r: () => number; uid: string }) {
  const col = wilted ? '#6E6478' : c, col2 = wilted ? '#5A5060' : c2;
  const base = side === 'l' ? 0 : W;
  const dir = side === 'l' ? 1 : -1;
  const X = (d: number) => base + dir * d;
  const glowF = wilted ? undefined : `url(#${uid}glow)`;
  switch (kind) {
    case 'curl': {
      const items = [0, 1, 2, 3].map((i) => ({ x: X(10 + i * 26 + r() * 10), h: 90 + r() * 80 }));
      return (
        <g opacity={wilted ? 0.7 : 1}>
          {items.map((f, i) => {
            const top = H - f.h, cx = f.x + dir * (wilted ? 26 : 10);
            return (
              <g key={i}>
                <path d={`M${f.x},${H} C${f.x - dir * 8},${H - f.h * 0.5} ${cx},${top + 30} ${cx},${top + (wilted ? 40 : 0)}`} stroke={col} strokeWidth={3 - i * 0.4} fill="none" opacity=".85" />
                {!wilted && <path d={`M${cx},${top} c${dir * 10},-6 ${dir * 16},6 ${dir * 8},12 c${-dir * 6},4 ${-dir * 10},-2 ${-dir * 6},-6`} stroke={col} strokeWidth="2" fill="none" />}
                <circle cx={cx} cy={top + (wilted ? 40 : 0)} r={wilted ? 2 : 3.4} fill={i % 2 ? col2 : col} className={wilted ? undefined : 'v-pulse'} style={{ animationDelay: `${i * 0.5}s` }} />
              </g>
            );
          })}
          {[0, 1].map((i) => <ellipse key={i} cx={X(30 + i * 40)} cy={H - 20 - i * 8} rx={44} ry={12} transform={`rotate(${dir * (-28 - i * 14)} ${X(30 + i * 40)} ${H - 20 - i * 8})`} fill={col} opacity={wilted ? 0.25 : 0.35} />)}
        </g>
      );
    }
    case 'tuft':
      return (
        <g>
          {[0, 1, 2].map((i) => {
            const x = X(24 + i * 44 + r() * 10), y = H - 4;
            return (
              <g key={i} className={wilted ? undefined : 'v-sway'} style={{ animationDelay: `${i * 0.6}s` }}>
                {Array.from({ length: 9 }, (_, k) => {
                  const a = -70 + k * 17.5, len = 34 + r() * 40 - Math.abs(a) * 0.2;
                  const ex = x + Math.sin((a * Math.PI) / 180) * len, ey = y - Math.cos((a * Math.PI) / 180) * len * (wilted ? 0.5 : 1);
                  return <g key={k}><path d={`M${x},${y} Q${x + (ex - x) * 0.3},${y - len * 0.6} ${ex},${ey}`} stroke={col} strokeOpacity=".8" strokeWidth="1.6" fill="none" />{k % 3 === 0 && !wilted && <circle cx={ex} cy={ey} r="2" fill={col2} filter={glowF} className="v-pulse" />}</g>;
                })}
              </g>
            );
          })}
        </g>
      );
    case 'crystal':
      return (
        <g filter={glowF}>
          {[0, 1, 2].map((i) => {
            const x = X(26 + i * 48), y = H - 6 - i * 4;
            return (
              <g key={i}>
                {[-18, -6, 6, 16].map((a, k) => {
                  const h = 30 + ((k * 13 + i * 7) % 34), w = 5 + (k % 2) * 3;
                  return <polygon key={k} points={`${-w},0 ${-w},${-h * 0.75} 0,${-h} ${w},${-h * 0.75} ${w},0`} transform={`translate(${x} ${y}) rotate(${a * dir})`} fill={k % 2 ? col : col2} fillOpacity=".3" stroke={k % 2 ? col : col2} strokeWidth="1.2" />;
                })}
              </g>
            );
          })}
        </g>
      );
    case 'fungus':
      return (
        <g>
          {[0, 1, 2].map((i) => {
            const x = X(30 + i * 46), h = 40 + i * 18 - (wilted ? 10 : 0), w = 30 - i * 6;
            return (
              <g key={i}>
                <path d={`M${x - 3},${H} C${x - 4},${H - h * 0.5} ${x + 2},${H - h * 0.8} ${x},${H - h}`} stroke={mix(col, '#FFFFFF', 0.4)} strokeOpacity=".7" strokeWidth="5" fill="none" />
                <path d={`M${x - w},${H - h + 4} C${x - w},${H - h - w * 0.8} ${x + w},${H - h - w * 0.8} ${x + w},${H - h + 4} Z`} fill={i % 2 ? col2 : col} opacity=".8" filter={glowF} />
                {[-0.5, 0, 0.5].map((f, k) => <circle key={k} cx={x + f * w} cy={H - h - w * 0.25 + Math.abs(f) * 6} r="2" fill="#FFFFFF" opacity=".8" className={wilted ? undefined : 'v-pulse'} style={{ animationDelay: `${k * 0.4}s` }} />)}
              </g>
            );
          })}
        </g>
      );
    case 'pine':
      return (
        <g>
          {[0, 1].map((i) => {
            const x = X(30 + i * 50), h = 150 - i * 40, s = h / 150;
            return (
              <g key={i} transform={`translate(${x} ${H}) scale(${s})`}>
                {[0, 1, 2, 3].map((k) => <path key={k} d={`M0,${-150 + k * 32} L${-20 - k * 8},${-110 + k * 34} L${20 + k * 8},${-110 + k * 34} Z`} fill="#071820" />)}
                {[0, 1, 2, 3].map((k) => <path key={k} d={`M${-18 - k * 8},${-112 + k * 34} L${18 + k * 8},${-112 + k * 34}`} stroke="#EAF4FF" strokeOpacity=".55" strokeWidth="3" />)}
                {[0, 1, 2, 3].map((k) => <circle key={k} cx={(k % 2 ? 1 : -1) * (16 + k * 7)} cy={-112 + k * 34} r="2.4" fill={k % 2 ? col2 : col} filter={glowF} className={wilted ? undefined : 'v-pulse'} style={{ animationDelay: `${k * 0.5}s` }} />)}
              </g>
            );
          })}
        </g>
      );
    case 'reed':
      return (
        <g>
          {Array.from({ length: 6 }, (_, i) => {
            const x = X(12 + i * 16 + r() * 6), h = 110 + r() * 90;
            return (
              <g key={i} className={wilted ? undefined : 'v-sway'} style={{ animationDelay: `${i * 0.4}s` }}>
                <path d={`M${x},${H} Q${x + dir * 6},${H - h * 0.5} ${x + dir * (wilted ? 24 : 10)},${H - h}`} stroke={mix(col, '#0A2A20', 0.45)} strokeWidth="3" fill="none" />
                {[0.3, 0.55, 0.8].map((f, k) => <circle key={k} cx={x + dir * (wilted ? 24 : 10) * f * f} cy={H - h * f} r="2" fill={k % 2 ? col2 : col} filter={glowF} />)}
                <path d={`M${x + dir * 10},${H - h} q${dir * 14},-4 ${dir * 22},8`} stroke={col} strokeOpacity=".7" strokeWidth="1.6" fill="none" />
              </g>
            );
          })}
        </g>
      );
    case 'cactus':
      return (
        <g>
          {[0, 1].map((i) => {
            const x = X(40 + i * 60), h = 120 - i * 30;
            return (
              <g key={i}>
                <path d={`M${x},${H} V${H - h}`} stroke="#1E2A22" strokeWidth="16" strokeLinecap="round" />
                <path d={`M${x},${H - h * 0.5} h${dir * 18} v${-h * 0.3}`} stroke="#1E2A22" strokeWidth="10" strokeLinecap="round" fill="none" />
                <path d={`M${x - 3},${H} V${H - h + 4} M${x + 3},${H} V${H - h + 4}`} stroke={col} strokeOpacity=".7" strokeWidth="1.2" filter={glowF} />
                <circle cx={x} cy={H - h - 6} r="3.4" fill={col2} filter={glowF} className={wilted ? undefined : 'v-pulse'} />
              </g>
            );
          })}
        </g>
      );
    case 'coral': {
      const branch = (x: number, y: number, a: number, len: number, d: number, key: string): React.ReactElement[] => {
        const ex = x + Math.sin(a) * len, ey = y - Math.cos(a) * len * (wilted ? 0.6 : 1);
        const out = [<path key={key} d={`M${x},${y} L${ex},${ey}`} stroke={col} strokeOpacity=".8" strokeWidth={1 + d} />];
        if (d > 0) out.push(...branch(ex, ey, a - 0.45, len * 0.7, d - 1, key + 'a'), ...branch(ex, ey, a + 0.4, len * 0.7, d - 1, key + 'b'));
        else out.push(<circle key={key + 'c'} cx={ex} cy={ey} r="2.2" fill={col2} className={wilted ? undefined : 'v-pulse'} />);
        return out;
      };
      return (
        <g filter={glowF}>
          {[0, 1].map((i) => <g key={i}>{branch(X(34 + i * 56), H, dir * (0.1 + i * 0.15), 44 - i * 8, 3, `c${i}`)}</g>)}
          <ellipse cx={X(80)} cy={H - 16} rx="34" ry="14" fill={col2} opacity=".25" />
        </g>
      );
    }
    case 'blossom':
      return (
        <g>
          <path d={`M${X(-4)},${H - 60} C${X(60)},${H - 90} ${X(100)},${H - 150} ${X(170)},${H - 170}`} stroke="#1A1424" strokeWidth="6" fill="none" />
          <path d={`M${X(80)},${H - 110} q${dir * 30},-4 ${dir * 50},-30`} stroke="#1A1424" strokeWidth="3" fill="none" />
          {Array.from({ length: 22 }, (_, i) => {
            const u = i / 22, px = X(20 + u * 150 + ((i * 17) % 20) - 10), py = H - 70 - u * 100 + ((i * 29) % 24) - 12;
            return <circle key={i} cx={px} cy={py} r={2.4 + (i % 3)} fill={i % 3 ? col2 : col} opacity={wilted ? 0.4 : 0.85} filter={i % 4 === 0 ? glowF : undefined} />;
          })}
        </g>
      );
    case 'palm':
      return <Palm x={X(30)} y={H + 6} s={1.3} c="#120A14" glow={col} />;
  }
}

// ---------------------------------------------------------------------------------------------
// Industrial structures, tinted by region
function Structure({ spec, t, E, uid }: { spec: VistaSpec; t: Theme; E: number; uid: string }) {
  const cx = 320, by = 250;
  const dirty = E < 40;
  const lights = E >= 70 ? t.flora : E >= 40 ? '#FFD36B' : '#FF4D3D';
  const steel = mix(t.near, '#3E3850', 0.55), steelHi = mix(steel, '#FFFFFF', 0.25);
  const n = 3 + (spec.seed % 3);
  switch (spec.structure) {
    case 'open_pit':
      return (
        <g>
          {[0, 1, 2, 3, 4].map((i) => <ellipse key={i} cx={cx} cy={by + i * 3} rx={150 - i * 26} ry={34 - i * 6} fill={mix(t.mid, '#1A0E10', 0.45 + (i % 2) * 0.15)} stroke={t.mid} strokeOpacity=".35" />)}
          <ellipse cx={cx} cy={by + 14} rx={30} ry={7} fill={dirty ? '#6A5A20' : mix(t.sky[1], '#0A1A3A', 0.5)} />
          {[0, 1, 2].map((i) => <path key={i} d={`M${cx - 120 + i * 70},${by - 8 + i * 6} q30,-6 60,4`} stroke={dirty ? '#FF9A6B' : t.flora} strokeWidth="1.6" fill="none" className="v-pulse" style={{ animationDelay: `${i * 0.7}s` }} />)}
          {[0, 1, 2].map((i) => <g key={i} className="v-truck" style={{ animationDelay: `${i * 2.2}s` }}><rect x={cx - 110} y={by - 20 + i * 9} width="9" height="4" fill="#2A2230" /><circle cx={cx - 100} cy={by - 18 + i * 9} r="1.6" fill={lights} /></g>)}
          {E >= 70 && <path d={`M${cx - 170},${by - 6} q20,-14 50,-10 q20,4 40,-2`} stroke={t.flora} strokeWidth="5" fill="none" opacity=".5" />}
        </g>
      );
    case 'underground':
      return (
        <g>
          <path d={`M${cx - 26},${by} L${cx - 8},${by - 90} L${cx + 8},${by - 90} L${cx + 26},${by}`} stroke={steelHi} strokeWidth="3" fill="none" />
          <path d={`M${cx - 18},${by - 30} L${cx + 18},${by - 30} M${cx - 13},${by - 60} L${cx + 13},${by - 60}`} stroke={steelHi} strokeWidth="2" />
          <circle cx={cx} cy={by - 96} r="10" fill="none" stroke={steelHi} strokeWidth="2.4" className="v-spin" />
          <rect x={cx + 34} y={by - 36} width="70" height="36" fill={steel} /><rect x={cx - 110} y={by - 26} width="60" height="26" fill={steel} />
          {[0, 1, 2, 3].map((i) => <rect key={i} x={cx + 40 + i * 16} y={by - 26} width="6" height="5" fill={lights} opacity=".85" className="v-flicker" style={{ animationDelay: `${i * 0.4}s` }} />)}
          <path d={`M${cx - 4},${by} L${cx - 14},${H} L${cx + 14},${H} L${cx + 4},${by} Z`} fill={t.flora} opacity=".35" className="v-pulse" />
        </g>
      );
    case 'brine':
      return (
        <g>
          {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
            const col = ['#2FE0D0', '#36C8C0', '#7FE8B0', '#C8F09A', '#E8F0A0', '#3CF2D6', '#9AF0E0', '#5AD8C8'][i];
            const x = 120 + (i % 4) * 104, y = by - 26 + Math.floor(i / 4) * 34;
            return <rect key={i} x={x} y={y} width="96" height="28" rx="3" fill={col} opacity=".78" stroke="#FFFFFF" strokeOpacity=".5" transform="skewX(-18)" />;
          })}
          {[0, 1, 2, 3, 4].map((i) => <ellipse key={i} cx={180 + i * 80} cy={by - 44} rx="30" ry="8" fill="#EAF8FF" opacity=".2" className="v-smoke" filter={`url(#${uid}blur)`} style={{ animationDelay: `${i * 1.1}s` }} />)}
        </g>
      );
    case 'hpal':
      return (
        <g>
          {[0, 1, 2].map((i) => <ellipse key={i} cx={cx - 90 + i * 70} cy={by - 18} rx="28" ry="24" fill={steel} stroke={steelHi} />)}
          {[0, 1, 2].map((i) => <rect key={i} x={cx + 100 + i * 18} y={by - 110 + i * 10} width="9" height={110 - i * 10} fill={mix(steel, '#000000', 0.3)} />)}
          {[0, 1, 2].map((i) => <circle key={i} cx={cx + 104 + i * 18} cy={by - 120 + i * 10} r="14" fill="#7A7080" opacity=".55" className="v-smoke" filter={`url(#${uid}blur)`} style={{ animationDelay: `${i * 0.8}s` }} />)}
          <rect x={cx - 140} y={by + 2} width="300" height="6" fill={mix(steel, '#000000', 0.3)} />
          {[0, 1, 2, 3, 4, 5].map((i) => <circle key={i} cx={cx - 120 + i * 50} cy={by + 5} r="2" fill="#FF6A4D" className="v-flicker" />)}
        </g>
      );
    case 'artisanal':
      return (
        <g>
          <path d={`M${cx - 200},${by + 20} Q${cx},${by - 90} ${cx + 200},${by + 20} Z`} fill={mix(t.mid, '#2A1A14', 0.55)} />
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
          <path d={`M${cx - 200},${by + 20} Q${cx},${by - 80} ${cx + 200},${by + 20} Z`} fill={mix(t.mid, '#2A2A1A', 0.5)} />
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
            : [0, 1, 2, 3, 4, 5].map((i) => <circle key={i} cx={cx} cy={by - 40} r="3" fill={i % 2 ? t.flora : t.accent} className="v-orbit" style={{ animationDelay: `${-i * 0.5}s`, transformOrigin: `${cx}px ${by - 40}px` }} />)}
          <rect x={cx - 140} y={by - 4} width="280" height="6" fill={steel} />
          {E >= 60 && [0, 1, 2, 3].map((i) => <rect key={i} x={cx - 160 + i * 90} y={by - 22} width="40" height="10" fill="#2A4A8A" stroke="#9AF0FF" strokeOpacity=".6" transform="skewX(-20)" />)}
        </g>
      );
    case 'refiner':
      return (
        <g>
          {Array.from({ length: n }, (_, i) => <rect key={i} x={cx - 130 + i * 40} y={by - 70 - (i % 2) * 24} width="22" height={70 + (i % 2) * 24} rx="6" fill={steel} stroke={steelHi} />)}
          {[0, 1].map((i) => <ellipse key={i} cx={cx + 60 + i * 60} cy={by - 16} rx="26" ry="16" fill={mix(steel, '#FFFFFF', 0.08)} />)}
          <path d={`M${cx - 120},${by - 40} H${cx + 140}`} stroke={steelHi} strokeWidth="2" />
          {[0, 1].map((i) => <rect key={i} x={cx + 150 + i * 16} y={by - 100} width="8" height="100" fill={mix(steel, '#000000', 0.3)} />)}
          {[0, 1].map((i) => <circle key={i} cx={cx + 154 + i * 16} cy={by - 110} r={dirty ? 16 : 9} fill={dirty ? '#6A6070' : '#EAF8FF'} opacity={dirty ? 0.6 : 0.25} className="v-smoke" filter={`url(#${uid}blur)`} style={{ animationDelay: `${i}s` }} />)}
          {[0, 1, 2, 3, 4, 5, 6].map((i) => <circle key={i} cx={cx - 120 + i * 40} cy={by - 40} r="2" fill={lights} className="v-flicker" style={{ animationDelay: `${i * 0.3}s` }} />)}
          <ellipse cx={cx + 60} cy={by - 20} rx="16" ry="5" fill={t.accent} opacity=".6" className="v-pulse" />
        </g>
      );
    case 'forge':
      return (
        <g>
          <path d={`M${cx - 170},${by} V${by - 40} ${Array.from({ length: 10 }, (_, i) => `L${cx - 170 + i * 34 + 17},${by - 60} L${cx - 170 + (i + 1) * 34},${by - 40}`).join(' ')} V${by} Z`} fill={steel} stroke={steelHi} strokeOpacity=".6" />
          {Array.from({ length: 10 }, (_, i) => <circle key={i} cx={cx - 153 + i * 34} cy={by - 22} r="6" fill="none" stroke={i % 2 ? lights : t.accent} strokeWidth="2" className="v-pulse" style={{ animationDelay: `${i * 0.2}s` }} />)}
          {E >= 60 && Array.from({ length: 6 }, (_, i) => <rect key={i} x={cx - 160 + i * 52} y={by - 66} width="36" height="6" fill="#2A4A8A" stroke="#9AF0FF" strokeOpacity=".6" />)}
          {dirty && [0, 1].map((i) => <circle key={i} cx={cx + 150 + i * 14} cy={by - 80} r="16" fill="#6A6070" opacity=".55" className="v-smoke" filter={`url(#${uid}blur)`} />)}
        </g>
      );
    default:
      return null;
  }
}

function Sea({ spec, t, E }: { spec: VistaSpec; t: Theme; E: number }) {
  const st = spec.strait ?? 'open';
  const sea = st === 'ice' ? '#2A5A7A' : t.sea ?? mix(t.sky[1], '#18A0B0', 0.6);
  const shore = st === 'desert' ? t.mid : st === 'jungle' || st === 'canal' ? '#0F5A48' : st === 'ice' ? '#DCE6F4' : st === 'port' ? mix(t.far, '#000000', 0.3) : mix(t.far, t.near, 0.5);
  const narrow = st !== 'open';
  const ship = spec.carrier ?? (E < 40 ? 'shadow' : E >= 70 ? 'green' : 'mainstream');
  return (
    <g>
      <rect x="0" y="196" width={W} height={H - 196} fill={sea} />
      <rect x="0" y="196" width={W} height={H - 196} fill="url(#seaShade)" />
      <rect x="0" y="196" width={W} height="40" fill={t.sky[2]} opacity=".22" />
      {Array.from({ length: 14 }, (_, i) => <path key={i} d={`M${(i * 53) % W},${210 + (i * 37) % 100} q10,-3 20,0`} stroke="#EAF8FF" strokeOpacity=".35" fill="none" className="v-wave" style={{ animationDelay: `${i * 0.3}s` }} />)}
      {Array.from({ length: 10 }, (_, i) => <circle key={i} cx={(i * 71 + 30) % W} cy={230 + (i * 29) % 80} r="1.4" fill={t.flora} opacity=".7" className="v-pulse" style={{ animationDelay: `${i * 0.4}s` }} />)}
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

export type VistaPart = 'all' | 'back' | 'mid' | 'front';

export function Vista({ spec, E, event, height, label = true, compact = false, part = 'all', fill = false }: {
  spec: VistaSpec; E: number; event?: { kind: EventKind; positive?: boolean }; height?: number; label?: boolean; compact?: boolean;
  /** Render only one depth layer, for stacking into a 3D parallax scene. */
  part?: VistaPart;
  /** Fill the parent completely (full-screen views). */
  fill?: boolean;
}) {
  const on = (layer: Exclude<VistaPart, 'all'>) => part === 'all' || part === layer;
  const rawId = useId();
  const uid = `v${rawId.replace(/[^a-zA-Z0-9]/g, '')}`;
  const t = THEME[spec.biome] ?? THEME.steppe;
  const dirty = E < 40;
  const flip = spec.seed % 2 === 1;
  const art = useMemo(() => {
    const r = rng(spec.seed);
    const nIsles = t.isles ?? 0;
    const isles = Array.from({ length: nIsles }, (_, i) => ({ x: 60 + (i * 540) / Math.max(1, nIsles) + r() * 60, y: 50 + r() * 70, s: 0.5 + r() * 0.5 }));
    const stars = Array.from({ length: t.stars ?? 30 }, () => ({ x: r() * W, y: r() * 130, r: r() * 1.1 + 0.3 }));
    const far = ridge(r, 176, 70, t.ridge);
    const far2 = ridge(r, 196, 46, t.ridge === 'rolling' ? 'rolling' : t.ridge);
    const mid = ridge(r, 214, 28, t.ridge === 'peaks' ? 'rolling' : t.ridge);
    const moss = Array.from({ length: 46 }, () => ({ x: r() * W, y: 224 + r() * 94, r: 0.6 + r() * 1.6, p: r() < 0.3 }));
    const spores = Array.from({ length: compact ? 10 : 22 }, () => ({ x: r() * W, y: 120 + r() * 200, d: r() * 6, s: 1 + r() * 1.8 }));
    return { isles, stars, far, far2, mid, moss, spores, land: rng(spec.seed + 7), fl: rng(spec.seed + 1), fr: rng(spec.seed + 2) };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [spec.seed, spec.biome, compact]);

  const showSea = spec.structure === 'sea';
  const midFill = showSea ? undefined : `url(#${uid}midG)`;
  return (
    <div className="vista" style={fill ? { position: 'absolute', inset: 0 } : { position: 'relative', width: '100%', aspectRatio: height ? undefined : `${W} / ${H}`, height, borderRadius: compact ? 10 : 14, overflow: 'hidden', border: '1px solid var(--hair)' }}>
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid slice" width="100%" height="100%" style={{ display: 'block' }} aria-hidden>
        <defs>
          <linearGradient id={`${uid}sky`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={t.sky[0]} /><stop offset=".5" stopColor={t.sky[1]} /><stop offset=".72" stopColor={t.sky[2]} /></linearGradient>
          <linearGradient id={`${uid}refl`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={t.sky[2]} /><stop offset=".6" stopColor={t.sky[1]} /><stop offset="1" stopColor={t.sky[0]} /></linearGradient>
          <linearGradient id={`${uid}fall`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#FFFFFF" stopOpacity=".2" /><stop offset="1" stopColor={t.flora} stopOpacity=".75" /></linearGradient>
          <radialGradient id={`${uid}planet`} cx="35%" cy="35%" r="70%"><stop offset="0" stopColor={mix(t.body[0], '#FFFFFF', 0.4)} /><stop offset=".5" stopColor={t.body[0]} /><stop offset="1" stopColor={t.body[1]} /></radialGradient>
          <mask id={`${uid}cres`}><rect width={W} height={H} fill="#fff" /><circle cx={flip ? 146 : 526} cy="62" r="34" fill="#000" /><circle cx={flip ? 138 : 518} cy="38" r="11" fill="#000" /></mask>
          <linearGradient id={`${uid}haze`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={t.sky[2]} stopOpacity="0" /><stop offset="1" stopColor={t.sky[2]} stopOpacity=".5" /></linearGradient>
          <radialGradient id={`${uid}dome`} cx="50%" cy="80%" r="80%"><stop offset="0" stopColor={t.flora} stopOpacity=".55" /><stop offset="1" stopColor={t.accent} stopOpacity=".1" /></radialGradient>
          <linearGradient id="seaShade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#FFFFFF" stopOpacity=".18" /><stop offset="1" stopColor="#020418" stopOpacity=".55" /></linearGradient>
          <filter id={`${uid}blur`}><feGaussianBlur stdDeviation="2" /></filter>
          <filter id={`${uid}soft`} x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="7" /></filter>
          <filter id={`${uid}glow`} x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="2.4" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge></filter>
          <radialGradient id={`${uid}sun`} cx={flip ? '25%' : '75%'} cy="66%" r="50%"><stop offset="0" stopColor={mix(t.sky[2], '#FFFFFF', 0.5)} stopOpacity=".7" /><stop offset=".4" stopColor={t.sky[2]} stopOpacity=".3" /><stop offset="1" stopColor={t.sky[2]} stopOpacity="0" /></radialGradient>
          <linearGradient id={`${uid}farG`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={mix(t.far, t.sky[2], 0.3)} /><stop offset="1" stopColor={t.far} /></linearGradient>
          <linearGradient id={`${uid}far2G`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={mix(t.far, t.mid, 0.45)} /><stop offset="1" stopColor={mix(t.far, t.near, 0.5)} /></linearGradient>
          <linearGradient id={`${uid}midG`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={mix(t.mid, '#FFFFFF', 0.12)} /><stop offset="1" stopColor={mix(t.mid, t.near, 0.55)} /></linearGradient>
          <linearGradient id={`${uid}nearG`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={t.near} /><stop offset="1" stopColor={mix(t.near, '#05040F', 0.6)} /></linearGradient>
          <radialGradient id={`${uid}smoke`}><stop offset="0" stopColor="#5A5060" stopOpacity=".9" /><stop offset="1" stopColor="#5A5060" stopOpacity="0" /></radialGradient>
          <linearGradient id={`${uid}ray`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#FFFFFF" stopOpacity=".22" /><stop offset="1" stopColor="#FFFFFF" stopOpacity="0" /></linearGradient>
        </defs>
        {on('back') && <>
        <rect width={W} height={H} fill={`url(#${uid}sky)`} />
        {art.stars.map((s, i) => <circle key={i} cx={s.x} cy={s.y} r={s.r} fill="#FFFFFF" opacity=".75" className={i % 5 === 0 ? 'v-pulse' : undefined} />)}
        <rect width={W} height={H} fill={`url(#${uid}sun)`} />
        <CelestialBody t={t} uid={uid} flip={flip} />
        {art.isles.map((s, i) => <FloatingIsle key={i} x={s.x} y={s.y} s={s.s} fill={t.far} flora={t.flora} k={i} />)}
        {[0, 1, 2].map((i) => <g key={i} transform={`translate(0 ${70 + i * 22})`}><path d="M0,0 q6,-7 12,0 q6,-7 12,0" stroke={mix(t.sky[0], '#000000', 0.4)} strokeWidth="2" fill="none" className="v-glide" style={{ animationDelay: `${-i * 6 - (spec.seed % 9)}s` }} /></g>)}
        <path d={art.far} fill={`url(#${uid}farG)`} />
        {t.snow && <path d={art.far} fill="#FFFFFF" opacity=".16" />}
        <Landmark biome={spec.biome} t={t} uid={uid} layer="back" sea={showSea} dirty={dirty} r={art.land} />
        <rect y="140" width={W} height="80" fill={`url(#${uid}haze)`} />
        </>}
        {on('mid') && <>
        {!showSea && <path d={art.far2} fill={`url(#${uid}far2G)`} />}
        {t.rays && [0, 1, 2].map((i) => (
          <polygon key={i} points={`${150 + i * 120},0 ${190 + i * 120},0 ${300 + i * 150},${H} ${200 + i * 150},${H}`} fill={`url(#${uid}ray)`} opacity=".7" className="v-pulse" style={{ animationDelay: `${i * 0.9}s`, animationDuration: '5s' }} />
        ))}
        {midFill && <path d={art.mid} fill={midFill} />}
        {!showSea && !dirty && art.moss.map((m, i) => <circle key={i} cx={m.x} cy={m.y} r={m.r} fill={i % 4 ? t.flora : t.accent} opacity={m.p ? 0.9 : 0.4} className={m.p ? 'v-pulse' : undefined} style={m.p ? { animationDelay: `${i * 0.17}s` } : undefined} />)}
        {showSea ? <Sea spec={spec} t={t} E={E} /> : (t.sea && <rect x="0" y="292" width={W} height="28" fill={t.sea} opacity=".7" />)}
        <Landmark biome={spec.biome} t={t} uid={uid} layer="front" sea={showSea} dirty={dirty} r={art.land} />
        {!showSea && <Structure spec={spec} t={t} E={E} uid={uid} />}
        </>}
        {on('front') && <>
        {!showSea && <path d={`M0,${H} L0,292 C160,282 300,300 460,288 C540,284 600,290 ${W},286 L${W},${H} Z`} fill={`url(#${uid}nearG)`} />}
        <FloraSide kind={t.fg} side="l" c={t.flora} c2={t.accent} wilted={dirty} r={art.fl} uid={uid} />
        <FloraSide kind={t.fg} side="r" c={t.flora} c2={t.accent} wilted={dirty} r={art.fr} uid={uid} />
        <g filter={compact ? undefined : `url(#${uid}glow)`}>
          {art.spores.map((s, i) => <circle key={i} cx={s.x} cy={s.y} r={s.s} fill={dirty ? '#C9B9A0' : i % 3 ? t.flora : t.accent} opacity=".9" className="v-spore" style={{ animationDelay: `${-s.d}s` }} />)}
        </g>
        {dirty && !event && <rect width={W} height={H} fill="#FF4D3D" opacity=".08" />}
        {dirty && !event && [0, 1, 2].map((i) => <ellipse key={i} cx={200 + i * 140} cy={140 + (i % 2) * 20} rx="150" ry="46" fill={`url(#${uid}smoke)`} opacity=".55" className="v-drift" filter={`url(#${uid}soft)`} />)}
        {event && <EventLayer kind={event.kind} positive={event.positive} />}
        </>}
      </svg>
      {label && part === 'all' && (
        <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, padding: compact ? '14px 8px 5px' : '22px 12px 8px', background: 'linear-gradient(transparent, rgba(7,6,26,.85))', fontSize: compact ? 11 : 12.5, color: 'rgba(234,248,255,.9)', letterSpacing: '.04em' }}>
          {spec.place}
        </div>
      )}
    </div>
  );
}
