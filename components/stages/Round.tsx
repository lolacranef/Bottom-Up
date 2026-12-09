'use client';
import { useEffect, useState } from 'react';
import { BOT_PROFILES } from '@/engine/bots';
import { ENVOY_BY_ID } from '@/engine/data/envoys';
import { EVENT_BY_ID } from '@/engine/data/events';
import { MINERAL_LABEL } from '@/engine/data/products';
import { allocationEfficiency, chainComponents, eChainOf, reckon, resilienceOf, type Component } from '@/engine/scoring';
import { AXIS_LABELS } from '@/engine/risk';
import { POOLS, RISK_AXES, type MarketAllocation, type PlayerState, type Pool } from '@/engine/types';
import { MARKETS } from '@/lib/geo';
import { useGame } from '@/lib/store';
import { Btn, CountUp, Divider, EBadge, RiskRadar, Sigil, fmt } from '../ui/kit';

const POOL_NAME: Record<Pool, string> = { NA: 'North America', EU: 'European Union', APAC: 'Asia-Pacific' };

// ───────── 10 · Market Open ─────────
export function MarketStage() {
  const g = useGame((s) => s.game);
  const alloc = useGame((s) => s.allocation);
  const set = useGame((s) => s.set);
  const openMarket = useGame((s) => s.openMarket);
  const settlement = useGame((s) => s.settlement);
  const go = useGame((s) => s.go);
  useGame((s) => s.tick);
  const h = g?.players.find((p) => p.id === 'human');
  if (!g || !h) return null;
  const settled = g.phase === 'settled' && settlement;
  const locked = (p: Pool) => (h.marketLocks[p] ?? 0) > 0;

  const setPool = (pool: Pool, v: number) => {
    const others = POOLS.filter((p) => p !== pool);
    const rest = 1 - v;
    const curRest = others.reduce((a, p) => a + alloc[p], 0) || 1;
    const next = { ...alloc, [pool]: v } as MarketAllocation;
    for (const p of others) next[p] = (alloc[p] / curRest) * rest;
    set({ allocation: next });
  };
  const access = Object.fromEntries(POOLS.map((p) => [p, locked(p) ? 0 : 1]));
  const eff = allocationEfficiency(alloc, g.product.demand, access).total;

  if (!settled) {
    return (
      <div className="stage">
        <div className="glass" style={{ position: 'absolute', right: 22, top: 78, width: 460, padding: 24, animation: 'rise .7s ease both' }}>
          <div className="italiana" style={{ fontSize: 12, color: 'var(--gilt)' }}>X · Market Open · Round {g.round}</div>
          <h2 className="hero" style={{ fontSize: 30, margin: '2px 0 10px', fontStyle: 'italic' }}>Send your units to market</h2>
          <p className="muted" style={{ fontSize: 13 }}>Units sent beyond a pool&apos;s demand sell at a discount. A pool closed by compliance flags buys nothing.</p>
          {POOLS.map((p) => (
            <div key={p} style={{ margin: '14px 0' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
                <span>{POOL_NAME[p]} {locked(p) && <span className="chip ember">Closed · {h.marketLocks[p]} rd</span>}</span>
                <span className="num">{Math.round(alloc[p] * 100)}% <span className="muted">/ demand {Math.round(g.product.demand[p] * 100)}%</span></span>
              </div>
              <input type="range" min={0} max={1} step={0.01} value={alloc[p]} onChange={(e) => setPool(p, Number(e.target.value))} aria-label={`${POOL_NAME[p]} allocation`} />
            </div>
          ))}
          <div className="muted" style={{ fontSize: 13 }}>Sell-through efficiency <span className="num" style={{ color: eff > 0.95 ? 'var(--veyra-teal)' : 'var(--gilt)' }}>{Math.round(eff * 100)}%</span></div>
          <div style={{ display: 'flex', gap: 10, marginTop: 16 }}>
            <Btn small onClick={() => {
              const open = POOLS.filter((p) => !locked(p));
              const tot = open.reduce((a, p) => a + g.product.demand[p], 0);
              set({ allocation: Object.fromEntries(POOLS.map((p) => [p, locked(p) ? 0 : g.product.demand[p] / tot])) as MarketAllocation });
            }}>Match demand</Btn>
            <Btn primary onClick={openMarket}>Open the Market</Btn>
          </div>
        </div>
      </div>
    );
  }

  const s = settlement.human;
  return (
    <div className="stage">
      <div style={{ position: 'absolute', top: 96, left: 0, right: 0, display: 'flex', justifyContent: 'center', gap: 18 }}>
        {POOLS.map((p, k) => (
          <div key={p} className="glass" style={{ padding: '14px 22px', textAlign: 'center', animation: `rise .6s ${k * 0.15}s ease both`, minWidth: 180 }}>
            <div className="italiana" style={{ fontSize: 11 }}>{MARKETS[p].name}</div>
            <div className="num" style={{ fontSize: 26, color: 'var(--gilt)' }}><CountUp value={s.revenueByPool[p]} /></div>
            <div style={{ fontSize: 18, letterSpacing: 6, color: 'var(--gilt)' }} aria-hidden>{'☄'.repeat(Math.max(1, Math.round(s.revenueByPool[p] / 25)))}</div>
          </div>
        ))}
      </div>
      <div className="glass" style={{ position: 'absolute', left: '50%', transform: 'translateX(-50%)', bottom: 60, width: 560, padding: 24 }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 10, textAlign: 'center' }}>
          <Metric label="Revenue" v={s.revenue} color="var(--gilt)" />
          <Metric label="Costs" v={-s.costs} color="var(--aurora-white)" />
          <Metric label="Event losses" v={-s.eventLoss} color="var(--ember)" />
          <Metric label="Profit" v={s.profit} color={s.profit >= 0 ? 'var(--veyra-teal)' : 'var(--ember)'} />
        </div>
        <Divider />
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span className="muted">Vault: <span className="num" style={{ color: 'var(--gilt)' }}>{fmt(h.cash)}</span> · Units <span className="num">{s.units.toFixed(2)}</span> · E (visible) <span className="num">{Math.round(s.eVisible)}</span></span>
          <Btn primary small onClick={() => go('reveal')}>The Salon of Mirrors</Btn>
        </div>
      </div>
    </div>
  );
}

const Metric = ({ label, v, color }: { label: string; v: number; color: string }) => (
  <div>
    <div className="italiana muted" style={{ fontSize: 10 }}>{label}</div>
    <div style={{ fontSize: 22, color }}><CountUp value={v} /></div>
  </div>
);

// ───────── 11 · Rival Reveal: Salon of Mirrors ─────────
function whisper(p: PlayerState, comps: Component[]): string {
  const worst = [...comps].sort((a, b) => a.eVisible - b.eVisible)[0];
  const best = [...comps].sort((a, b) => b.eVisible - a.eVisible)[0];
  if (!worst) return '';
  const where = worst.label.split(':')[0].split(',')[0];
  if (worst.eVisible < 20) {
    const axis = RISK_AXES.reduce((a, b) => (worst.riskVisible[a] >= worst.riskVisible[b] ? a : b));
    const watch: Record<string, string> = { CON: 'The front line is watching.', LAB: 'Someone is counting the hands.', ENV: 'The river remembers.', SAN: 'The regulators are watching.', GOV: 'The decree is being drafted.', CHK: 'The strait is narrowing.' };
    return `${p.house} bought ${worst.mineral ? MINERAL_LABEL[worst.mineral].toLowerCase() + ' from ' : ''}${where} at a discount. ${watch[axis]}`;
  }
  if (worst.eVisible >= 70) return `${p.house} paid full price at every gate, ${best.label.split(',')[0]} included. Their ledger is quiet.`;
  return `${p.house} hedges between light and ember. ${where} is the seam to watch.`;
}

export function RevealStage() {
  const g = useGame((s) => s.game);
  const go = useGame((s) => s.go);
  const [sel, setSel] = useState<Component | null>(null);
  if (!g) return null;
  const rows = g.players.map((p) => {
    const comps = chainComponents(p.chain, g.product, { revealed: p.isBot ? undefined : p.revealed });
    const last = p.history[p.history.length - 1];
    return {
      p, comps, eVis: eChainOf(comps, 'visible'), ev: reckon(p, g.product).enduringValue,
      res: resilienceOf(p.chain, g.product, p.audits), events: p.eventsSuffered.length, profit: last?.profit ?? 0,
    };
  });
  const byE = [...rows].sort((a, b) => b.eVis - a.eVis);
  return (
    <div className="stage">
      <div style={{ position: 'absolute', top: 84, left: 0, right: 0, textAlign: 'center' }}>
        <div className="italiana" style={{ fontSize: 12, color: 'var(--gilt)' }}>XI · Rival Reveal · Round {g.round}</div>
        <h2 className="hero" style={{ fontSize: 36, margin: 0, fontStyle: 'italic' }}>The Salon of Mirrors</h2>
      </div>
      <div style={{ position: 'absolute', top: 160, left: 22, right: 22, bottom: 120, display: 'grid', gridTemplateColumns: `repeat(${rows.length}, 1fr)`, gap: 14 }}>
        {rows.map(({ p, comps, eVis, ev, res, events, profit }, k) => {
          const envoy = ENVOY_BY_ID[p.envoy];
          return (
            <div key={p.id} className="glass scroll" style={{ padding: 14, animation: `rise .7s ${k * 0.12}s ease both`, borderColor: p.isBot ? undefined : 'var(--veyra-teal)', display: 'flex', flexDirection: 'column' }}>
              <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                <Sigil name={p.house} size={38} />
                <div>
                  <div className="hero" style={{ fontSize: 17, fontStyle: 'italic' }}>{p.house}</div>
                  <div className="muted" style={{ fontSize: 12 }}>{p.isBot ? BOT_PROFILES[p.botArchetype!].persona : 'You'} · <span style={{ color: envoy.color }}>{envoy.glyph} {envoy.name.replace('The ', '')}</span></div>
                </div>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 3, margin: '10px 0', flex: 1 }}>
                {comps.map((c) => (
                  <button key={c.slot} onClick={() => setSel(c)} title={c.label}
                    style={{ textAlign: 'left', background: 'none', border: 'none', cursor: 'pointer', padding: '2px 0', display: 'flex', gap: 6, alignItems: 'center', fontSize: 12.5 }}>
                    <span style={{ width: 8, height: 8, borderRadius: '50%', flex: 'none', background: c.eVisible >= 60 ? 'var(--veyra-teal)' : c.eVisible >= 40 ? 'var(--gilt)' : 'var(--ember)', boxShadow: `0 0 8px ${c.eVisible >= 60 ? '#3CF2D6' : c.eVisible >= 40 ? '#D9B26B' : '#FF4D3D'}` }} />
                    <span className="muted mono" style={{ fontSize: 11, width: 56, flex: 'none' }}>{c.kind === 'site' || c.kind === 'refiner' ? MINERAL_LABEL[c.mineral!].slice(0, 8) : c.kind}</span>
                    <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{c.label.split(':')[0]}</span>
                  </button>
                ))}
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 4, fontSize: 12.5 }}>
                <span className="muted">Cash</span><span className="num" style={{ textAlign: 'right', color: 'var(--gilt)' }}>{fmt(p.cash)}</span>
                <span className="muted">EV (proj.)</span><span className="num" style={{ textAlign: 'right', color: 'var(--veyra-teal)' }}>{fmt(ev)}</span>
                <span className="muted">Chain ethics</span><span style={{ textAlign: 'right' }}><EBadge E={eVis} /></span>
                <span className="muted">Resilience</span><span className="num" style={{ textAlign: 'right' }}>{res.toFixed(2)}</span>
                <span className="muted">Events suffered</span><span className="num" style={{ textAlign: 'right' }}>{events}</span>
                <span className="muted">Last profit</span><span className="num" style={{ textAlign: 'right' }}>{fmt(profit)}</span>
              </div>
              <p className="narr" style={{ fontSize: 13, fontStyle: 'italic', marginBottom: 0 }}>{whisper(p, comps)}</p>
            </div>
          );
        })}
      </div>
      {sel && (
        <div className="glass" style={{ position: 'absolute', left: '50%', top: '30%', transform: 'translateX(-50%)', padding: 18, zIndex: 3, width: 340 }} role="dialog">
          <div className="hero" style={{ fontSize: 16 }}>{sel.label}</div>
          <RiskRadar risk={sel.riskVisible} size={200} label={sel.label} />
          <div className="muted" style={{ fontSize: 12.5 }}>{RISK_AXES.map((a) => `${AXIS_LABELS[a]} ${Math.round(sel.riskVisible[a])}`).join(' · ')}</div>
          <Btn small onClick={() => setSel(null)}>Close</Btn>
        </div>
      )}
      <div style={{ position: 'absolute', bottom: 50, left: 22, right: 22, display: 'flex', alignItems: 'center', gap: 14 }}>
        <div className="glass" style={{ flex: 1, padding: '10px 16px', display: 'flex', gap: 16, alignItems: 'center', overflow: 'hidden' }}>
          <span className="italiana" style={{ fontSize: 11, color: 'var(--veyra-teal)' }}>Global Ethics Index</span>
          {byE.map((r, i) => <span key={r.p.id} style={{ fontSize: 13, color: r.p.isBot ? undefined : 'var(--veyra-teal)' }}><span className="num">{i + 1}</span> {r.p.house} <span className="num muted">{Math.round(r.eVis)}</span></span>)}
        </div>
        <Btn primary onClick={() => go('event')}>Draw the World Event</Btn>
      </div>
    </div>
  );
}

// ───────── 12 · World Event ─────────
export function EventStage() {
  const g = useGame((s) => s.game);
  const lastEvents = useGame((s) => s.lastEvents);
  const drawEvents = useGame((s) => s.drawEvents);
  const afterEvents = useGame((s) => s.afterEvents);
  const [open, setOpen] = useState(false);
  useEffect(() => { drawEvents(); const t = setTimeout(() => setOpen(true), 700); return () => clearTimeout(t); }, [drawEvents]);
  if (!g || !lastEvents) return null;
  const final = g.round >= g.config.rounds;
  return (
    <div className="stage">
      <div style={{ position: 'absolute', top: 84, left: 0, right: 0, textAlign: 'center' }}>
        <div className="italiana" style={{ fontSize: 12, color: 'var(--gilt)' }}>XII · World Event · Round {g.round}</div>
      </div>
      <div style={{ position: 'absolute', top: 130, left: 0, right: 0, display: 'flex', justifyContent: 'center', gap: 24, flexWrap: 'wrap' }}>
        {lastEvents.eventIds.map((id) => {
          const ev = EVENT_BY_ID[id];
          const hits = lastEvents.hits.filter((h) => h.eventId === id);
          return (
            <div key={id} style={{ width: 460, position: 'relative' }}>
              <div className="glass" style={{ padding: 24, minHeight: 330, background: 'linear-gradient(160deg, rgba(20,18,30,.92), rgba(7,7,11,.92))', borderColor: ev.positive ? 'var(--veyra-teal)' : 'var(--hair)' }}>
                <div className="italiana" style={{ fontSize: 11, color: ev.positive ? 'var(--veyra-teal)' : 'var(--ember)' }}>{ev.category}{ev.volatile ? ' · ⟳ live' : ''}</div>
                <div className="hero" style={{ fontSize: 34, fontStyle: 'italic', lineHeight: 1.05, margin: '6px 0' }}>{ev.title}</div>
                <p className="narr" style={{ fontSize: 17 }}>{ev.flavor}</p>
                <p className="muted" style={{ fontSize: 12.5 }}>Real anchor: {ev.anchor}</p>
                {ev.sources.slice(0, 2).map((s) => <div key={s.url} style={{ fontSize: 12 }}><a href={s.url} target="_blank" rel="noreferrer">{s.title}</a></div>)}
                <Divider label="Who it struck" />
                {hits.length === 0 && <p className="muted" style={{ fontSize: 13 }}>No house was exposed enough to be struck this time.</p>}
                {hits.map((h) => {
                  const p = g.players.find((x) => x.id === h.playerId)!;
                  return (
                    <div key={h.playerId} style={{ fontSize: 13, margin: '4px 0', color: p.isBot ? undefined : ev.positive ? 'var(--veyra-teal)' : 'var(--ember)' }}>
                      <b>{p.house}</b>{!ev.deterministic && <span className="muted"> · exposure {Math.round(h.exposure * 100)}%</span>}: {h.notes.join('; ')}
                    </div>
                  );
                })}
              </div>
              {/* the cracked obsidian tablet that splits open */}
              {!open && <div aria-hidden style={tabletHalf('left')} />}
              {!open && <div aria-hidden style={tabletHalf('right')} />}
              {open && <div aria-hidden style={{ ...tabletHalf('left'), animation: 'splitL 1s ease forwards' }} />}
              {open && <div aria-hidden style={{ ...tabletHalf('right'), animation: 'splitR 1s ease forwards' }} />}
            </div>
          );
        })}
      </div>
      <style>{`@keyframes splitL{to{transform:translateX(-60%) rotate(-8deg);opacity:0}}@keyframes splitR{to{transform:translateX(60%) rotate(8deg);opacity:0}}`}</style>
      <div style={{ position: 'absolute', bottom: 60, left: 0, right: 0, display: 'flex', justifyContent: 'center' }}>
        <Btn primary onClick={afterEvents}>{final ? 'Face the Reckoning' : `Adjust for round ${g.round + 1}`}</Btn>
      </div>
    </div>
  );
}

const tabletHalf = (side: 'left' | 'right'): React.CSSProperties => ({
  position: 'absolute', top: 0, bottom: 0, [side]: 0, width: '50%', pointerEvents: 'none',
  background: 'linear-gradient(160deg,#16141f,#050507)', border: '1px solid rgba(217,178,107,.3)',
  clipPath: side === 'left' ? 'polygon(0 0,100% 0,92% 30%,100% 55%,90% 80%,100% 100%,0 100%)' : 'polygon(8% 0,100% 0,100% 100%,0 100%,10% 80%,0 55%,8% 30%)',
  borderRadius: side === 'left' ? '18px 0 0 18px' : '0 18px 18px 0',
});
