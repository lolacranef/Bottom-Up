'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { BOT_PROFILES } from '@/engine/bots';
import { ENVOY_BY_ID } from '@/engine/data/envoys';
import { EVENT_BY_ID } from '@/engine/data/events';
import { PROCESSOR_BY_ID, ROUTE_BY_ID } from '@/engine/data/processors';
import { SITE_BY_ID } from '@/engine/data/sites';
import { KIND_LABEL, PLAIN, money, recommend, responsesFor, unitsOf, type Findings, type Outcome, type Response } from '@/engine/crises';
import { TUNING, allocationEfficiency, brandPremium, chainComponents, eChainOf } from '@/engine/scoring';
import { POOLS, type MarketAllocation, type Pool } from '@/engine/types';
import { audio } from '@/lib/audio';
import { useGame } from '@/lib/store';
import { CountUp, Divider, RISK_PLAIN, Sigil, ethicsVerdict } from '../ui/kit';
import { EnvoyFigure, priceVsAverage } from '../ui/Companion';
import { Investigation, findingsSummary } from '../ui/Investigation';
import { EVENT_PLACE, Vista, vistaFor, type EventKind } from '../vista/Vista';

const POOL_NAME: Record<Pool, string> = { NA: 'North America', EU: 'Europe', APAC: 'Asia-Pacific' };
const POOL_COUNTRIES: Record<Pool, string[]> = {
  NA: ['United States of America', 'Canada', 'Mexico'],
  EU: ['Germany', 'France', 'Netherlands', 'Italy', 'Spain', 'Poland', 'Sweden', 'Belgium', 'Austria', 'Czechia', 'Denmark', 'Finland', 'Portugal', 'Ireland'],
  APAC: ['Japan', 'South Korea', 'Australia', 'China', 'India', 'Taiwan', 'Indonesia', 'Vietnam'],
};
const POOL_PORTS: Record<Pool, { latLng: [number, number] }> = {
  NA: { latLng: [36, -100] },
  EU: { latLng: [51.9, 6] },
  APAC: { latLng: [30, 132] },
};
const POOL_COLOR: Record<Pool, string> = { NA: '#FFD36B', EU: '#3CF2D6', APAC: '#FF8AD0' };
const ROUTE_POINT: Record<string, [number, number]> = {
  route_suez: [29, 33], route_cape: [-35, 19], route_malacca: [2.5, 101.5], route_hormuz: [26.5, 56.3],
  route_panama: [9, -79.6], route_transpacific: [32, 178], route_nsr: [76, 100],
};

function MarketSplit() {
  const g = useGame((s) => s.game);
  const alloc = useGame((s) => s.allocation);
  const set = useGame((s) => s.set);
  useGame((s) => s.tick);
  const h = g?.players.find((p) => p.id === 'human');
  if (!g || !h) return null;
  const locked = (p: Pool) => (h.marketLocks[p] ?? 0) > 0;
  const setPool = (pool: Pool, v: number) => {
    const others = POOLS.filter((p) => p !== pool);
    const curRest = others.reduce((a, p) => a + alloc[p], 0) || 1;
    const next = { ...alloc, [pool]: v } as MarketAllocation;
    for (const p of others) next[p] = (alloc[p] / curRest) * (1 - v);
    set({ allocation: next });
  };
  const access = Object.fromEntries(POOLS.map((p) => [p, locked(p) ? 0 : 1]));
  const eff = allocationEfficiency(alloc, g.product.demand, access).total;
  return (
    <div>
      <div className="italiana" style={{ fontSize: 12, color: 'var(--gilt)', marginTop: 14 }}>Where will you sell it?</div>
      <p style={{ fontSize: 13.5, color: 'rgba(234,248,255,.78)', margin: '4px 0 6px' }}>Send more than a market wants and the extra sells at a discount.</p>
      {POOLS.map((p) => (
        <div key={p} style={{ margin: '8px 0' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14 }}>
            <span style={{ color: POOL_COLOR[p] }}>{POOL_NAME[p]} {locked(p) && <span className="chip ember">Closed to you</span>}</span>
            <span className="num">{Math.round(alloc[p] * 100)}% <span className="muted">· wants {Math.round(g.product.demand[p] * 100)}%</span></span>
          </div>
          <input type="range" min={0} max={1} step={0.01} value={alloc[p]} onChange={(e) => setPool(p, Number(e.target.value))} aria-label={`${POOL_NAME[p]} share`} />
        </div>
      ))}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 14 }}>
        <span>Expected sell-through <b className="num" style={{ color: eff > 0.95 ? 'var(--veyra-teal)' : 'var(--gilt)' }}>{Math.round(eff * 100)}%</b></span>
        <button className="btn small" onClick={() => {
          const open = POOLS.filter((p) => !locked(p));
          const tot = open.reduce((a, p) => a + g.product.demand[p], 0);
          set({ allocation: Object.fromEntries(POOLS.map((p) => [p, locked(p) ? 0 : g.product.demand[p] / tot])) as MarketAllocation });
        }}>Match demand</button>
      </div>
    </div>
  );
}

// ───────── Inspect before shipping ─────────
export function PreviewStage() {
  useGame((s) => s.tick);
  const g = useGame((s) => s.game);
  const draft = useGame((s) => s.draft);
  const go = useGame((s) => s.go);
  const ship = useGame((s) => s.ship);
  const draftCost = useGame((s) => s.draftCost);
  if (!g) return null;
  const h = g.players.find((p) => p.id === 'human');
  const comps = chainComponents(draft, g.product, { revealed: h?.revealed });
  const E = comps.length ? eChainOf(comps, 'visible') : 0;
  const v = ethicsVerdict(E);
  const siteIds = Array.from(new Set(Object.values(draft.sites).flatMap((x) => (x ?? []).map((y) => y.siteId))));
  const grade = siteIds.length ? Math.round(siteIds.reduce((a, id) => a + (SITE_BY_ID[id]?.grade ?? 0), 0) / siteIds.length) : 0;
  const links = [...siteIds, ...Array.from(new Set(Object.values(draft.refiners).filter(Boolean) as string[])), draft.forge, draft.route].filter(Boolean) as string[];
  const look = E >= 70 ? 'Clean all the way down. Buyers who check will find nothing to worry about, and they will pay more for that.'
    : E >= 40 ? 'Mostly fine, with some weak links. Careful buyers and journalists may ask questions.'
    : 'Built cheaply on risky suppliers. It sells for less, and it is exposed if anything goes wrong.';
  const back = g.round === 1 ? 'passage' : 'adjust';
  return (
    <div className="stage">
      <div style={{ position: 'absolute', top: 86, left: 0, right: 0, textAlign: 'center', pointerEvents: 'none' }}>
        <div className="italiana" style={{ fontSize: 12.5, color: 'var(--gilt)' }}>Before it ships · Round {g.round} of {g.config.rounds}</div>
        <h2 className="hero" style={{ fontSize: 40, fontStyle: 'italic', margin: '4px 0 0' }}>{g.product.name}</h2>
        <div className="narr" style={{ fontSize: 18, color: 'rgba(234,248,255,.85)' }}>{g.product.subtitle}</div>
      </div>
      <div className="glass scroll" style={{ position: 'absolute', left: 22, top: 96, bottom: 52, width: 'min(330px, 24vw)', padding: 14, animation: 'rise .7s ease both' }}>
        <div className="italiana" style={{ fontSize: 12, color: 'var(--gilt)', marginBottom: 10 }}>Where it came from</div>
        <div style={{ display: 'grid', gap: 10 }}>
          {links.map((id) => {
            const spec = vistaFor(id);
            const c = comps.find((x) => x.optionId === id);
            return spec ? <Vista key={id} spec={spec} E={c?.eVisible ?? 60} height={92} compact /> : null;
          })}
        </div>
      </div>
      <div className="glass scroll" style={{ position: 'absolute', right: 22, top: 96, bottom: 52, width: 'min(380px, 28vw)', padding: 18, animation: 'rise .7s ease both' }}>
        <div className="italiana" style={{ fontSize: 12, color: 'var(--gilt)' }}>Inspection</div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, margin: '10px 0' }}>
          <div className="num" style={{ fontSize: 44, color: v.color, lineHeight: 1 }}>{Math.round(E)}</div>
          <div><div style={{ fontWeight: 700, fontSize: 18, color: v.color }}>{v.word}</div><div style={{ fontSize: 13, color: 'rgba(234,248,255,.7)' }}>Ethics score out of 100</div></div>
        </div>
        <p style={{ fontSize: 15.5, lineHeight: 1.5 }}>{look}</p>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: 6, fontSize: 15, marginTop: 8 }}>
          <span className="muted">Cost this round</span><span className="num" style={{ color: 'var(--gilt)' }}>{money(draftCost())} of {money(TUNING.roundBudget)}</span>
          <span className="muted">Average ore quality</span><span className="num">{grade}/100</span>
          <span className="muted">Suppliers in your chain</span><span className="num">{links.length}</span>
        </div>
        <MarketSplit />
      </div>
      <div style={{ position: 'absolute', bottom: 58, left: 0, right: 0, display: 'flex', justifyContent: 'center', gap: 14, alignItems: 'center' }}>
        <button className="btn" style={{ pointerEvents: 'auto' }} onClick={() => go(back)}>← Change something</button>
        <button className="btn primary next-cta" style={{ pointerEvents: 'auto' }} onClick={() => { audio.chord(E >= 50); ship(); }}>Ship it →</button>
      </div>
    </div>
  );
}

// ───────── The voyage: a sealed chest crosses the world to your markets ─────────
type Geo = { name: string; d: string }[];
function unwrapRing(ring: number[][]): number[][] {
  let prev = ring[0][0], shift = 0;
  return ring.map(([x, y]) => { const d = x + shift - prev; if (d > 180) shift -= 360; else if (d < -180) shift += 360; prev = x + shift; return [x + shift, y]; });
}
let geoCache: Promise<Geo> | null = null;
function loadCountries(): Promise<Geo> {
  if (!geoCache) {
    geoCache = Promise.all([import('topojson-client'), import('world-atlas/countries-110m.json')]).then(([{ feature }, topo]) => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const world = (topo as any).default ?? topo;
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const fc = feature(world, world.objects.countries) as any;
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      return fc.features.map((f: any) => {
        const polys: number[][][][] = f.geometry?.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry?.type === 'MultiPolygon' ? f.geometry.coordinates : [];
        const d = polys.flatMap((poly) => poly.map((ring) => (ring[0][1] < -58 ? '' : 'M' + unwrapRing(ring).map(([x, y]) => `${x.toFixed(1)},${(-y).toFixed(1)}`).join('L') + 'Z'))).join('');
        return { name: f.properties?.name ?? '', d };
      });
    });
  }
  return geoCache;
}

const unwrap = (lng: number, ref: number) => { let l = lng; while (l - ref > 180) l -= 360; while (ref - l > 180) l += 360; return l; };
type Pt = [number, number]; // [x = lng, y = −lat]
const bez = (a: Pt, c: Pt, b: Pt, t: number): Pt => [(1 - t) ** 2 * a[0] + 2 * (1 - t) * t * c[0] + t * t * b[0], (1 - t) ** 2 * a[1] + 2 * (1 - t) * t * c[1] + t * t * b[1]];
const ctrl = (a: Pt, b: Pt): Pt => { const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, dx = b[0] - a[0]; return [mx, my - Math.abs(dx) * 0.18]; };

function Chest({ x, y, s, open, glow }: { x: number; y: number; s: number; open: boolean; glow: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <ellipse cx="0" cy="12" rx="22" ry="5" fill={glow} opacity=".35" />
      {open && [0, 1, 2, 3, 4].map((i) => <polygon key={i} points={`0,-6 ${-26 + i * 13},-60 ${-20 + i * 13},-60`} fill={glow} opacity=".35" style={{ animation: 'pulse 1.4s ease-in-out infinite', animationDelay: `${i * 0.12}s` }} />)}
      <rect x="-16" y="-6" width="32" height="18" rx="3" fill="#2A1E4A" stroke="#D9B26B" strokeWidth="1.6" />
      <rect x="-16" y="-1" width="32" height="2.4" fill={glow} opacity=".9" />
      {[-9, 9].map((bx) => <rect key={bx} x={bx - 1.6} y="-6" width="3.2" height="18" fill="#D9B26B" />)}
      <g transform={open ? 'rotate(-62 -16 -6)' : undefined}>
        <path d="M-16,-6 Q-16,-18 0,-19 Q16,-18 16,-6 Z" fill="#33245A" stroke="#D9B26B" strokeWidth="1.6" />
        <path d="M-9,-6 Q-9,-16 -8,-16 M9,-6 Q9,-16 8,-16" stroke="#D9B26B" strokeWidth="3" fill="none" />
      </g>
      <circle cx="0" cy="4" r="3.2" fill={glow} />
    </g>
  );
}

export function VoyageStage() {
  useGame((s) => s.tick);
  const g = useGame((s) => s.game);
  const settlement = useGame((s) => s.settlement);
  const go = useGame((s) => s.go);
  const reduced = useGame((s) => s.settings.reducedMotion);
  const [geo, setGeo] = useState<Geo | null>(null);
  const [t, setT] = useState(reduced ? 1 : 0);
  const raf = useRef(0);
  useEffect(() => { loadCountries().then(setGeo); }, []);
  useEffect(() => {
    if (!geo || reduced) return;
    const start = performance.now();
    const dur = 6200;
    let arrived = false;
    const loop = (now: number) => {
      const k = Math.min(1, (now - start) / dur);
      setT(k);
      if (k >= 1 && !arrived) { arrived = true; audio.chord(true); }
      if (k < 1) raf.current = requestAnimationFrame(loop);
    };
    audio.whoosh();
    raf.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf.current);
  }, [geo, reduced]);
  const h = g?.players.find((p) => p.id === 'human');
  const s = settlement?.human;
  const plan = useMemo(() => {
    if (!h) return null;
    const forge = PROCESSOR_BY_ID[h.chain.forge];
    const o: Pt = [forge?.latLng[1] ?? 120, -(forge?.latLng[0] ?? 30)];
    const wp0 = ROUTE_POINT[h.chain.route] ?? [10, 60];
    const w: Pt = [unwrap(wp0[1], o[0]), -wp0[0]];
    const ports = POOLS.map((p) => { const ll = POOL_PORTS[p].latLng; return { pool: p, pt: [unwrap(ll[1], w[0]), -ll[0]] as Pt }; });
    const xs = [o[0], w[0], ...ports.map((p) => p.pt[0])];
    return { o, w, ports, minX: Math.min(...xs) - 30, maxX: Math.max(...xs) + 30 };
  }, [h]);
  if (!g || !h || !s || !plan) return null;
  const E = s.eVisible;
  const glow = E >= 60 ? '#3CF2D6' : E >= 40 ? '#FFD36B' : '#FF6A55';
  const leg1 = Math.min(1, t / 0.45), leg2 = Math.max(0, (t - 0.45) / 0.55);
  const easeIO = (x: number) => (x < 0.5 ? 2 * x * x : 1 - (-2 * x + 2) ** 2 / 2);
  const pos1 = bez(plan.o, ctrl(plan.o, plan.w), plan.w, easeIO(leg1));
  const arrived = t >= 1;
  const width = plan.maxX - plan.minX;
  const vb = `${plan.minX} -80 ${width} 142`;
  const sc = width / 420;
  const locked = (p: Pool) => s.unitsByPool[p] <= 0;
  const routeName = ROUTE_BY_ID[h.chain.route]?.name ?? 'the open sea';
  const forgeLoc = PROCESSOR_BY_ID[h.chain.forge]?.location ?? 'your factory';
  return (
    <div className="stage">
      <div style={{ position: 'absolute', top: 84, left: 0, right: 0, textAlign: 'center', pointerEvents: 'none' }}>
        <div className="italiana" style={{ fontSize: 12.5, color: 'var(--gilt)' }}>Round {g.round} · Shipping</div>
        <h2 className="hero" style={{ fontSize: 36, fontStyle: 'italic', margin: '2px 0 0' }}>{arrived ? 'Your shipment has arrived' : 'Your shipment is on its way'}</h2>
        <div style={{ fontSize: 16, color: 'rgba(234,248,255,.85)' }}>From {forgeLoc}, via {routeName}, to buyers in {POOLS.filter((p) => !locked(p)).map((p) => POOL_NAME[p]).join(', ')}</div>
      </div>
      <div className="glass" style={{ position: 'absolute', left: 22, right: 22, top: 186, bottom: 168, padding: 8, overflow: 'hidden', background: 'rgba(6,8,30,.9)' }}>
        {!geo && <div className="muted" style={{ textAlign: 'center', marginTop: 80 }}>Charting the route…</div>}
        {geo && (
          <svg viewBox={vb} width="100%" height="100%" preserveAspectRatio="xMidYMid meet" aria-label="Shipping map">
            {[-360, 0, 360].map((off) => (
              <g key={off} transform={`translate(${off} 0)`}>
                {geo.map((c, i) => {
                  const pool = POOLS.find((p) => POOL_COUNTRIES[p].includes(c.name));
                  const lit = pool && arrived && !locked(pool);
                  return <path key={i} d={c.d} fill={lit ? POOL_COLOR[pool] : '#1C2650'} fillOpacity={lit ? 0.55 : 1} stroke={lit ? POOL_COLOR[pool] : '#3A4A8A'} strokeWidth={0.25 * sc} style={{ transition: 'fill .8s ease, fill-opacity .8s ease' }} />;
                })}
              </g>
            ))}
            <path d={`M${plan.o[0]},${plan.o[1]} Q${ctrl(plan.o, plan.w).join(',')} ${plan.w[0]},${plan.w[1]}`} fill="none" stroke={glow} strokeOpacity=".6" strokeWidth={0.6 * sc} strokeDasharray={`${2 * sc} ${2 * sc}`} />
            {plan.ports.map(({ pool, pt }) => !locked(pool) && <path key={pool} d={`M${plan.w[0]},${plan.w[1]} Q${ctrl(plan.w, pt).join(',')} ${pt[0]},${pt[1]}`} fill="none" stroke={POOL_COLOR[pool]} strokeOpacity={leg2 > 0 ? 0.7 : 0.25} strokeWidth={0.6 * sc} strokeDasharray={`${2 * sc} ${2 * sc}`} />)}
            <circle cx={plan.o[0]} cy={plan.o[1]} r={2.2 * sc} fill="#FFF1B8" />
            <text x={plan.o[0]} y={plan.o[1] + 7 * sc} fill="#FFF1B8" fontSize={4.4 * sc} textAnchor="middle" fontWeight={700}>Your factory</text>
            <circle cx={plan.w[0]} cy={plan.w[1]} r={1.8 * sc} fill={glow} />
            <text x={plan.w[0]} y={plan.w[1] - 5 * sc} fill="#EAF8FF" fontSize={4 * sc} textAnchor="middle">{routeName.split(' (')[0]}</text>
            {plan.ports.map(({ pool, pt }) => (
              <g key={pool}>
                <circle cx={pt[0]} cy={pt[1]} r={2 * sc} fill={locked(pool) ? '#FF6A55' : POOL_COLOR[pool]} />
                <text x={pt[0]} y={pt[1] + 8 * sc} fill={locked(pool) ? '#FF6A55' : POOL_COLOR[pool]} fontSize={4.6 * sc} textAnchor="middle" fontWeight={700} stroke="#060820" strokeWidth={0.8 * sc} paintOrder="stroke">{POOL_NAME[pool]}{locked(pool) ? ' (closed)' : ''}</text>
              </g>
            ))}
            {leg2 <= 0
              ? <Chest x={pos1[0]} y={pos1[1]} s={0.34 * sc} open={false} glow={glow} />
              : plan.ports.filter((p) => !locked(p.pool)).map(({ pool, pt }) => { const q = bez(plan.w, ctrl(plan.w, pt), pt, easeIO(leg2)); return <Chest key={pool} x={q[0]} y={q[1]} s={0.28 * sc} open={arrived} glow={POOL_COLOR[pool]} />; })}
          </svg>
        )}
      </div>
      <div style={{ position: 'absolute', left: 22, right: 22, bottom: 50, display: 'flex', gap: 14, alignItems: 'stretch' }}>
        {POOLS.map((p) => (
          <div key={p} className="glass" style={{ flex: 1, padding: '12px 16px', borderColor: arrived ? POOL_COLOR[p] : undefined, transition: 'border-color .6s' }}>
            <div style={{ fontWeight: 700, fontSize: 16, color: POOL_COLOR[p] }}>{POOL_NAME[p]}</div>
            <div className="muted" style={{ fontSize: 12.5, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{POOL_COUNTRIES[p].slice(0, 5).map((n) => n.replace('United States of America', 'United States')).join(' · ')}</div>
            {locked(p) ? <div style={{ color: 'var(--ember)', fontSize: 15, marginTop: 6 }}>Nothing sold here this round</div>
              : arrived ? <div style={{ fontSize: 15, marginTop: 6 }}><b className="num" style={{ fontSize: 22 }}><CountUp value={unitsOf(s.unitsByPool[p])} /></b> units delivered</div>
              : <div className="muted" style={{ fontSize: 15, marginTop: 6 }}>In transit…</div>}
          </div>
        ))}
        <div style={{ display: 'flex', alignItems: 'center' }}>
          <button className="btn primary next-cta" style={{ pointerEvents: 'auto', opacity: arrived ? 1 : 0.4 }} disabled={!arrived} onClick={() => go('market')}>See your sales →</button>
        </div>
      </div>
    </div>
  );
}

// ───────── Sales report ─────────
function Tile({ label, value, sub, color }: { label: string; value: React.ReactNode; sub?: string; color?: string }) {
  return (
    <div className="glass" style={{ padding: '14px 16px', flex: 1, minWidth: 150 }}>
      <div className="italiana" style={{ fontSize: 11.5, color: 'rgba(234,248,255,.75)' }}>{label}</div>
      <div className="num" style={{ fontSize: 28, color: color ?? '#F3F7FA', lineHeight: 1.15 }}>{value}</div>
      {sub && <div style={{ fontSize: 13, color: 'rgba(234,248,255,.75)' }}>{sub}</div>}
    </div>
  );
}

function Bar({ label, v, max, color, right }: { label: string; v: number; max: number; color: string; right: string }) {
  return (
    <div style={{ display: 'grid', gridTemplateColumns: '150px 1fr 130px', gap: 10, alignItems: 'center', fontSize: 14.5, margin: '5px 0' }}>
      <span>{label}</span>
      <div style={{ height: 12, background: 'rgba(234,248,255,.08)', borderRadius: 6, overflow: 'hidden' }}><div style={{ width: `${Math.max(1, (v / (max || 1)) * 100)}%`, height: '100%', background: color, borderRadius: 6, transition: 'width 1s ease' }} /></div>
      <span className="num" style={{ textAlign: 'right' }}>{right}</span>
    </div>
  );
}

export function MarketStage() {
  useGame((s) => s.tick);
  const g = useGame((s) => s.game);
  const settlement = useGame((s) => s.settlement);
  const go = useGame((s) => s.go);
  const h = g?.players.find((p) => p.id === 'human');
  if (!g || !h || !settlement) return null;
  const s = settlement.human;
  const units = unitsOf(s.units);
  const spent = s.costs + s.eventLoss;
  const ret = spent > 0 ? s.revenue / spent : 0;
  const premium = brandPremium(s.eVisible);
  const why: string[] = [];
  why.push(premium >= 0 ? `Buyers paid ${Math.round(premium * 100)}% more per unit because of your ethics score (${Math.round(s.eVisible)}).` : `Buyers paid ${Math.round(-premium * 100)}% less per unit because of your low ethics score (${Math.round(s.eVisible)}).`);
  if (s.eventLoss > 0) why.push(`Last round’s problems cost you ${money(s.eventLoss)}.`);
  for (const p of POOLS) if (s.unitsByPool[p] <= 0) why.push(`You sold nothing in ${POOL_NAME[p]}.`);
  if (units < 9000) why.push('Supply problems or sending too much to one market meant you sold fewer units than you could have.');
  const rows = g.players.map((p) => ({ p, st: settlement[p.id] })).filter((r) => r.st).sort((a, b) => b.st.profit - a.st.profit);
  const maxRev = Math.max(...POOLS.map((p) => s.revenueByPool[p]));
  const b = s.breakdown;
  const costRows: [string, number][] = [['Mining', b.mining], ['Refining', b.refining], ['Factory', b.factory], ['Shipping', b.shipping], ['Audits & checks', b.audits], ['Last round’s problems', s.eventLoss]];
  const maxCost = Math.max(...costRows.map((r) => r[1]));
  return (
    <div className="stage">
      <div className="scroll" style={{ position: 'absolute', top: 78, bottom: 40, left: 22, right: 22, pointerEvents: 'auto', paddingRight: 6 }}>
        <div style={{ textAlign: 'center', marginBottom: 12 }}>
          <div className="italiana" style={{ fontSize: 12.5, color: 'var(--gilt)' }}>Round {g.round} of {g.config.rounds} · Sales report</div>
          <h2 className="hero" style={{ fontSize: 36, fontStyle: 'italic', margin: '2px 0 0' }}>{s.profit >= 0 ? 'You made a profit' : 'You lost money this round'}</h2>
        </div>
        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', animation: 'rise .6s ease both' }}>
          <Tile label="Units sold" value={<CountUp value={units} />} sub={`${money(units ? (s.revenue / units) * 1000 : 0)} per 1,000 units`} />
          <Tile label="Revenue" value={money(s.revenue)} color="var(--gilt)" />
          <Tile label="Total costs" value={money(spent)} />
          <Tile label="Profit" value={money(s.profit)} color={s.profit >= 0 ? 'var(--veyra-teal)' : 'var(--ember)'} />
          <Tile label="Return on costs" value={`$${ret.toFixed(2)}`} sub="earned for every $1 spent" color={ret >= 1 ? 'var(--veyra-teal)' : 'var(--ember)'} />
          <Tile label="Bank balance" value={money(h.cash)} color="var(--gilt)" />
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, marginTop: 14 }}>
          <div className="glass" style={{ padding: 18 }}>
            <div className="italiana" style={{ fontSize: 12, color: 'var(--gilt)', marginBottom: 6 }}>Where you sold</div>
            {POOLS.map((p) => <Bar key={p} label={POOL_NAME[p]} v={s.revenueByPool[p]} max={maxRev} color={POOL_COLOR[p]} right={`${unitsOf(s.unitsByPool[p]).toLocaleString()} · ${money(s.revenueByPool[p])}`} />)}
            <Divider label="Why" />
            {why.map((w) => <div key={w} style={{ fontSize: 14.5, margin: '4px 0' }}>• {w}</div>)}
          </div>
          <div className="glass" style={{ padding: 18 }}>
            <div className="italiana" style={{ fontSize: 12, color: 'var(--gilt)', marginBottom: 6 }}>Where the money went</div>
            {costRows.map(([l, v]) => <Bar key={l} label={l} v={v} max={maxCost} color={l.startsWith('Last') ? '#FF6A55' : '#B9A3FF'} right={money(v)} />)}
            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 8, fontSize: 15, fontWeight: 700 }}><span>Total</span><span className="num">{money(spent)}</span></div>
          </div>
        </div>
        <div className="glass" style={{ padding: 18, marginTop: 14 }}>
          <div className="italiana" style={{ fontSize: 12, color: 'var(--gilt)', marginBottom: 8 }}>How you compare</div>
          <div style={{ display: 'grid', gridTemplateColumns: '2.4fr repeat(6, 1fr)', gap: '8px 10px', fontSize: 14.5, alignItems: 'center' }}>
            {['Company', 'Units sold', 'Revenue', 'Costs', 'Profit', 'Return per $1', 'Ethics'].map((x) => <span key={x} className="muted" style={{ fontSize: 12.5, fontWeight: 700 }}>{x}</span>)}
            {rows.map(({ p, st }) => {
              const sp = st.costs + st.eventLoss;
              const mine = !p.isBot;
              const style = { color: mine ? 'var(--veyra-teal)' : undefined, fontWeight: mine ? 700 : 500 };
              return [
                <span key={p.id + 'n'} style={{ display: 'flex', gap: 8, alignItems: 'center', ...style }}><Sigil name={p.house} size={26} /><span>{p.house}{mine ? ' (you)' : ''}{!mine && <span className="muted" style={{ display: 'block', fontSize: 12, fontWeight: 500 }}>{BOT_PROFILES[p.botArchetype!].persona}</span>}</span></span>,
                <span key={p.id + 'u'} className="num" style={style}>{unitsOf(st.units).toLocaleString()}</span>,
                <span key={p.id + 'r'} className="num" style={style}>{money(st.revenue)}</span>,
                <span key={p.id + 'c'} className="num" style={style}>{money(sp)}</span>,
                <span key={p.id + 'p'} className="num" style={{ ...style, color: st.profit >= 0 ? style.color : 'var(--ember)' }}>{money(st.profit)}</span>,
                <span key={p.id + 'x'} className="num" style={style}>${(sp > 0 ? st.revenue / sp : 0).toFixed(2)}</span>,
                <span key={p.id + 'e'} className="num" style={{ color: ethicsVerdict(st.eVisible).color, fontWeight: 700 }}>{Math.round(st.eVisible)}</span>,
              ];
            })}
          </div>
        </div>
        <div style={{ display: 'flex', justifyContent: 'center', margin: '18px 0 10px' }}>
          <button className="btn primary next-cta" onClick={() => go('event')}>Next: problems arise around the world →</button>
        </div>
      </div>
    </div>
  );
}

// ───────── Crises: three real-world problems, one at a time ─────────
const sevColor = (k: number) => (k >= 1.3 ? '#FF6A55' : k >= 0.95 ? '#FFD36B' : '#3CF2D6');

/** Shows how hard this problem hits you, and why: the risk you signed on to when you picked cheaper suppliers. */
function SeverityMeter({ c }: { c: { severity: { sev: number; worst?: { optionId: string; label: string }; axis?: keyof typeof RISK_PLAIN; risk: number } } }) {
  const { sev, worst, axis, risk } = c.severity;
  if (!worst || !axis) return null;
  const name = worst.label.split(':')[0].split(' (')[0];
  const rel = priceVsAverage(worst.optionId);
  const price = Math.abs(rel) < 0.06 ? 'about average price' : rel < 0 ? `${Math.round(-rel * 100)}% cheaper than average` : `${Math.round(rel * 100)}% pricier than average`;
  const col = sevColor(sev);
  const fill = Math.min(1, (sev - 0.4) / 1.4);
  const verdict = sev >= 1.3 ? 'You took on a lot of risk here, so this hits you hard.' : sev >= 0.95 ? 'A normal-sized hit.' : 'You chose a careful supplier, so the damage is smaller.';
  return (
    <div style={{ marginTop: 10, paddingTop: 10, borderTop: '1px solid rgba(234,248,255,.12)' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <span style={{ fontSize: 14, fontWeight: 700 }}>How hard it hits you</span>
        <div style={{ flex: 1, height: 10, borderRadius: 6, background: 'linear-gradient(90deg, rgba(60,242,214,.25), rgba(255,211,107,.25), rgba(255,106,85,.25))', position: 'relative' }}>
          <div style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: `${fill * 100}%`, borderRadius: 6, background: col, transition: 'width .8s ease' }} />
        </div>
        <span className="num" style={{ color: col, fontWeight: 800, fontSize: 18 }}>×{sev.toFixed(1)}</span>
      </div>
      <div style={{ fontSize: 14.5, marginTop: 6, lineHeight: 1.45 }}>
        <b>{name}</b> was {price}, and its real {RISK_PLAIN[axis].name.toLowerCase()} risk is <b style={{ color: col }}>{Math.round(risk)}/100</b>. {verdict}
      </div>
    </div>
  );
}

function plainNote(n: string): string {
  return n
    .replace(/^Supply cut on (.*)$/, 'Lost supply of $1')
    .replace(/^Spot prices \+(\d+)% on costs$/, 'Costs up $1%')
    .replace(/^(NA|EU|APAC) market closed for (\d+) rounds?$/, (_, p, r) => `Banned from ${POOL_NAME[p as Pool]} for ${r} round${r === '1' ? '' : 's'}`)
    .replace(/^(NA|EU|APAC) demand −(\d+)%$/, (_, p, x) => `${x}% fewer buyers in ${POOL_NAME[p as Pool]}`)
    .replace(/^Brand premium −(\d+) pts$/, 'Prices down $1% (damaged reputation)')
    .replace(/^([A-Za-z][^:]*): −(\d+)$/, (_, l, v) => `${l}: ${money(Number(v))}`)
    .replace(/^Throughput −(\d+)%$/, 'Output down $1%')
    .replace(/^Cargo lost: −(\d+)% units$/, 'Lost $1% of cargo')
    .replace(/^Hidden subtier risk exposed$/, 'Hidden problems made public')
    .replace(/^\+(\d+)% price in (.*)$/, 'Prices +$1% in $2')
    .replace(/^Cost of capital −(\d+)%$/, 'Borrowing $1% cheaper')
    .replace(/^Opex −(\d+)%$/, 'Costs down $1%')
    .replace(/\bNA\b/g, 'North America').replace(/\bAPAC\b/g, 'Asia-Pacific');
}

const TONE: Record<Response['tone'], { word: string; color: string }> = {
  safe: { word: 'Responsible', color: '#3CF2D6' }, costly: { word: 'Costs money', color: '#FFD36B' }, risky: { word: 'A gamble', color: '#FF9A6B' },
  shady: { word: 'Cutting corners', color: '#FF6A55' }, neutral: { word: 'Low effort', color: '#B9C4E0' },
};

export function EventStage() {
  useGame((s) => s.tick);
  const g = useGame((s) => s.game);
  const crises = useGame((s) => s.crises);
  const crisisRound = useGame((s) => s.crisisRound);
  const idx = useGame((s) => s.crisisIdx);
  const startCrises = useGame((s) => s.startCrises);
  const showCrisis = useGame((s) => s.showCrisis);
  const afterEvents = useGame((s) => s.afterEvents);
  const envoyId = useGame((s) => s.envoy);
  const reduced = useGame((s) => s.settings.reducedMotion);
  const [phase, setPhase] = useState<'stir' | 'show'>(reduced ? 'show' : 'stir');
  const [findings, setFindings] = useState<Findings | undefined>();
  const [investigating, setInvestigating] = useState(false);
  const [outcome, setOutcome] = useState<{ choice: string; o: Outcome } | null>(null);
  useEffect(() => { startCrises(); }, [startCrises]);
  useEffect(() => {
    setFindings(undefined); setOutcome(null); setInvestigating(false);
    if (reduced) { setPhase('show'); return; }
    setPhase('stir'); audio.whoosh();
    const t = setTimeout(() => { setPhase('show'); audio.thud(); }, 1600);
    return () => clearTimeout(t);
  }, [idx, crisisRound, reduced]);
  const h = g?.players.find((p) => p.id === 'human');
  if (!g || !h || !crises.length || crisisRound !== g.round) return null;
  const c = crises[idx];
  const ev = EVENT_BY_ID[c.eventId];
  const plain = PLAIN[c.eventId];
  const place = EVENT_PLACE[c.eventId];
  const envoy = envoyId ? ENVOY_BY_ID[envoyId] : undefined;
  const rs = responsesFor(g, h, c, findings);
  const rec = recommend(c, rs, findings);
  const last = idx >= crises.length - 1;
  const final = g.round >= g.config.rounds;
  const kindWord = (k: string) => (k === 'site' ? 'mine' : k === 'forge' ? 'factory' : k === 'route' ? 'shipping route' : k === 'carrier' ? 'shipping company' : k);
  const yourStuff = Array.from(new Set(c.matched.map((m) => `${m.label.split(':')[0]} (${kindWord(m.kind)})`)));
  const color = ev.positive ? 'var(--veyra-teal)' : 'var(--ember)';
  const target = c.matched.find((m) => m.kind !== 'route')?.optionId;

  const choose = (r: Response) => {
    if (r.investigate) { h.pendingCosts += r.cost; setInvestigating(true); return; }
    if (!r.run) return;
    const o = r.run(g, h);
    audio.chime(o.good ? 1.2 : 0.6);
    setOutcome({ choice: r.label, o });
    useGame.getState().bump();
  };

  return (
    <div className="stage">
      <div style={{ position: 'absolute', top: 80, left: 0, right: 0, display: 'flex', justifyContent: 'center', gap: 8, pointerEvents: 'none' }}>
        {crises.map((x, i) => <span key={i} className="chip" style={{ background: i === idx ? 'rgba(217,178,107,.25)' : undefined, borderColor: i === idx ? 'var(--gilt)' : undefined, fontSize: 13 }}>Problem {i + 1}{i < idx ? ' ✓' : ''}</span>)}
        <span className="chip" style={{ fontSize: 13 }}>Round {g.round} of {g.config.rounds}</span>
      </div>
      {phase === 'stir' && (
        <div style={{ position: 'absolute', top: '40%', left: 0, right: 0, textAlign: 'center', animation: 'rise .8s ease both', pointerEvents: 'none' }}>
          <div className="narr" style={{ fontSize: 34, fontStyle: 'italic', textShadow: '0 2px 20px rgba(0,0,0,.9)' }}>Something is happening{place ? ` near ${place.place}` : ''}…</div>
        </div>
      )}
      {phase === 'show' && (
        <div className="scroll" style={{ position: 'absolute', top: 116, bottom: 40, left: 22, right: 22, display: 'grid', gridTemplateColumns: 'minmax(0, 0.9fr) minmax(0, 1.1fr)', gap: 18, pointerEvents: 'auto', alignItems: 'start' }}>
          <div className="glass" style={{ padding: 14, borderColor: color, animation: 'eventRise 1.1s cubic-bezier(.2,1,.3,1) both' }}>
            {place && <Vista spec={place} E={ev.positive ? 80 : 30} event={{ kind: ev.category as EventKind, positive: ev.positive }} />}
            <div style={{ padding: '12px 6px 2px' }}>
              <div style={{ fontSize: 13, fontWeight: 700, color, letterSpacing: '.06em' }}>{KIND_LABEL[c.kind].toUpperCase()}{place ? ` · ${place.place}` : ''}</div>
              <div className="hero" style={{ fontSize: 30, fontStyle: 'italic', lineHeight: 1.1, margin: '4px 0 8px' }}>{plain?.title ?? ev.title}</div>
              <p style={{ fontSize: 16.5, lineHeight: 1.5, margin: '0 0 10px' }}>{plain?.what ?? ev.flavor}</p>
              <div style={{ fontSize: 14, color: 'rgba(234,248,255,.8)', padding: '8px 12px', borderRadius: 8, background: 'rgba(7,6,26,.5)' }}>
                <b>This really happens:</b> {plain?.real ?? ev.anchor}
                {ev.sources.slice(0, 2).map((s) => <div key={s.url} style={{ marginTop: 4 }}><a href={s.url} target="_blank" rel="noreferrer">{s.title}</a></div>)}
              </div>
            </div>
          </div>
          <div className="glass" style={{ padding: 20, animation: 'rise .7s .2s ease both' }}>
            <div style={{ padding: '10px 14px', borderRadius: 10, background: c.exposed && !ev.positive ? 'rgba(255,77,61,.12)' : 'rgba(60,242,214,.08)', border: `1px solid ${c.exposed && !ev.positive ? 'rgba(255,106,85,.5)' : 'rgba(60,242,214,.4)'}` }}>
              <div style={{ fontWeight: 700, fontSize: 17 }}>{ev.positive ? (c.exposed ? 'Good news: you qualify.' : 'You don’t qualify this time.') : c.exposed ? 'This affects you.' : 'This doesn’t touch your supply chain.'}</div>
              {c.exposed && !ev.positive && !ev.deterministic && <div style={{ fontSize: 15, marginTop: 4 }}>Your suppliers involved: <b>{yourStuff.join(', ')}</b></div>}
              {c.exposed && !ev.positive && !ev.deterministic && <SeverityMeter c={c} />}
              {c.exposed && ev.deterministic && !ev.positive && <div style={{ fontSize: 15, marginTop: 4 }}>Your chain’s real ethics score is below the new legal standard of 70.</div>}
              {c.botHits.length > 0 && (
                <div style={{ fontSize: 14, marginTop: 6, color: 'rgba(234,248,255,.85)' }}>
                  {c.botHits.map((x) => <div key={x.playerId}>{ev.positive ? '✦' : '▲'} <b>{g.players.find((p) => p.id === x.playerId)?.house}</b> {ev.positive ? 'benefits' : 'was hit'}{!ev.positive && x.severity && x.severity !== 1 ? <span style={{ color: sevColor(x.severity) }}> (damage ×{x.severity.toFixed(1)})</span> : null}: {x.notes.map(plainNote).join('; ') || 'affected'}</div>)}
                </div>
              )}
              {c.botHits.length === 0 && <div className="muted" style={{ fontSize: 14, marginTop: 4 }}>No competitor was {ev.positive ? 'eligible' : 'hit'}.</div>}
            </div>

            {findings && (() => { const fs = findingsSummary(findings); return (
              <div style={{ marginTop: 12, padding: '10px 14px', borderLeft: `4px solid ${fs.color}`, background: 'rgba(7,6,26,.5)', borderRadius: 8 }}>
                <div className="italiana" style={{ fontSize: 11.5, color: 'var(--gilt)' }}>Your investigation</div>
                <div style={{ fontSize: 15.5, fontWeight: 700, color: fs.color }}>{fs.headline}</div>
                <div style={{ fontSize: 14, marginTop: 2 }}>Now decide what to do.</div>
              </div>
            ); })()}

            {!outcome && (
              <>
                {envoy && rec && rec.why && (
                  <div style={{ display: 'flex', gap: 10, alignItems: 'center', marginTop: 14, padding: '8px 12px', borderRadius: 12, background: 'rgba(7,6,26,.45)', border: `1px solid ${envoy.color}55` }}>
                    <div style={{ flex: 'none', width: 64, height: 70, overflow: 'hidden' }}><EnvoyFigure envoy={envoy} size={64} /></div>
                    <div style={{ fontSize: 15 }}><b style={{ color: envoy.color }}>{envoy.name.replace('The ', '')}:</b> “{rec.why}”</div>
                  </div>
                )}
                <div className="italiana" style={{ fontSize: 12, color: 'var(--gilt)', margin: '14px 0 8px' }}>What will you do?</div>
                <div style={{ display: 'grid', gridTemplateColumns: rs.length > 2 ? '1fr 1fr' : '1fr', gap: 10 }}>
                  {rs.map((r) => {
                    const isRec = rec?.id === r.id;
                    return (
                      <button key={r.id} className="option" onClick={() => choose(r)} disabled={r.investigate && !target}
                        style={{ display: 'block', textAlign: 'left', padding: '12px 14px', borderColor: isRec ? envoy?.color : undefined, boxShadow: isRec ? `0 0 18px ${envoy?.color}44` : undefined }}>
                        <div style={{ fontSize: 16, fontWeight: 700 }}>{r.investigate ? '🔍 ' : ''}{r.label}</div>
                        <div style={{ display: 'flex', gap: 6, margin: '6px 0', flexWrap: 'wrap' }}>
                          <span className="chip" style={{ color: TONE[r.tone].color, borderColor: TONE[r.tone].color + '88' }}>{TONE[r.tone].word}</span>
                          {r.cost > 0 && <span className="chip gilt">{money(r.cost)}</span>}
                          {isRec && envoy && <span className="chip" style={{ color: envoy.color, borderColor: envoy.color }}>{envoy.glyph} Recommended</span>}
                        </div>
                        {r.lines.map((l) => <div key={l} style={{ fontSize: 14, color: 'rgba(234,248,255,.86)', marginTop: 2 }}>• {l}</div>)}
                      </button>
                    );
                  })}
                </div>
              </>
            )}

            {outcome && (
              <div style={{ marginTop: 14, padding: '14px 16px', borderRadius: 12, background: 'rgba(7,6,26,.55)', borderLeft: `4px solid ${outcome.o.good ? '#3CF2D6' : '#FF6A55'}`, animation: 'rise .5s ease both' }}>
                <div className="muted" style={{ fontSize: 13 }}>You chose: {outcome.choice}</div>
                <div style={{ fontSize: 20, fontWeight: 700, color: outcome.o.good ? 'var(--veyra-teal)' : 'var(--ember)', margin: '4px 0 6px' }}>{outcome.o.headline}</div>
                {outcome.o.lines.map((l) => <div key={l} style={{ fontSize: 15, margin: '3px 0' }}>• {plainNote(l)}</div>)}
                <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 14 }}>
                  <button className="btn primary next-cta" onClick={() => (last ? afterEvents() : showCrisis(idx + 1))}>
                    {!last ? `Next problem (${idx + 2} of ${crises.length}) →` : final ? 'See the final results →' : `Plan round ${g.round + 1} →`}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
      {investigating && target && (
        <Investigation optionId={target} onDone={(f) => { if (f.hiddenFound || f.serious.length) h.revealed.add(f.optionId); setFindings(f); setInvestigating(false); useGame.getState().bump(); }} />
      )}
    </div>
  );
}

/** The old rival screen is folded into the sales report. */
export const RevealStage = MarketStage;
