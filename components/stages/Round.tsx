'use client';
import { useEffect, useState } from 'react';
import { BOT_PROFILES } from '@/engine/bots';
import { ENVOY_BY_ID } from '@/engine/data/envoys';
import { EVENT_BY_ID } from '@/engine/data/events';
import { MINERAL_LABEL } from '@/engine/data/products';
import { allocationEfficiency, chainComponents, eChainOf, reckon, resilienceOf, type Component } from '@/engine/scoring';
import { POOLS, RISK_AXES, type MarketAllocation, type PlayerState, type Pool } from '@/engine/types';
import { MARKETS } from '@/lib/geo';
import { useGame } from '@/lib/store';
import { Btn, CountUp, Divider, EBadge, RiskBreakdown, Sigil, ethicsVerdict, fmt } from '../ui/kit';
import { EVENT_PLACE, Vista, vistaFor, type EventKind } from '../vista/Vista';
import { TUNING } from '@/engine/scoring';
import { SITE_BY_ID } from '@/engine/data/sites';
import { audio } from '@/lib/audio';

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
        <div className="glass scroll" style={{ position: 'absolute', left: '50%', top: 90, bottom: 60, transform: 'translateX(-50%)', padding: 18, zIndex: 3, width: 460, background: 'linear-gradient(180deg, rgba(22,18,56,.95), rgba(12,10,34,.97))' }} role="dialog">
          <div className="hero" style={{ fontSize: 22, fontStyle: 'italic' }}>{sel.label}</div>
          {vistaFor(sel.optionId) && <div style={{ margin: '8px 0' }}><Vista spec={vistaFor(sel.optionId)!} E={sel.eVisible} /></div>}
          <RiskBreakdown risk={sel.riskVisible} E={sel.eVisible} />
          <Btn small onClick={() => setSel(null)}>Close</Btn>
        </div>
      )}
      <div style={{ position: 'absolute', bottom: 50, left: 22, right: 22, display: 'flex', alignItems: 'center', gap: 14 }}>
        <div className="glass" style={{ flex: 1, padding: '10px 16px', display: 'flex', gap: 16, alignItems: 'center', overflow: 'hidden' }}>
          <span className="italiana" style={{ fontSize: 11, color: 'var(--veyra-teal)' }}>Global Ethics Index</span>
          {byE.map((r, i) => <span key={r.p.id} style={{ fontSize: 13, color: r.p.isBot ? undefined : 'var(--veyra-teal)' }}><span className="num">{i + 1}</span> {r.p.house} <span className="num muted">{Math.round(r.eVis)}</span></span>)}
        </div>
        <Btn primary onClick={() => go('event')}>Let the world turn →</Btn>
      </div>
    </div>
  );
}

// ───────── 12 · World Event: the world stirs, and something arises ─────────
export function EventStage() {
  const g = useGame((s) => s.game);
  const lastEvents = useGame((s) => s.lastEvents);
  const drawEvents = useGame((s) => s.drawEvents);
  const afterEvents = useGame((s) => s.afterEvents);
  const reduced = useGame((s) => s.settings.reducedMotion);
  const [phase, setPhase] = useState<'stir' | 'rise' | 'detail'>(reduced ? 'detail' : 'stir');
  useEffect(() => {
    drawEvents();
    if (reduced) return;
    audio.whoosh();
    const t1 = setTimeout(() => { setPhase('rise'); audio.thud(); }, 1700);
    const t2 = setTimeout(() => setPhase('detail'), 2900);
    return () => { clearTimeout(t1); clearTimeout(t2); };
  }, [drawEvents, reduced]);
  if (!g || !lastEvents) return null;
  const final = g.round >= g.config.rounds;
  const first = EVENT_PLACE[lastEvents.eventIds[0]];
  return (
    <div className="stage">
      <div style={{ position: 'absolute', top: 84, left: 0, right: 0, textAlign: 'center', pointerEvents: 'none' }}>
        <div className="italiana" style={{ fontSize: 12, color: 'var(--gilt)' }}>XII · The World Stirs · Round {g.round}</div>
      </div>
      {phase === 'stir' && (
        <div style={{ position: 'absolute', top: '40%', left: 0, right: 0, textAlign: 'center', animation: 'rise .8s ease both', pointerEvents: 'none' }}>
          <div className="narr" style={{ fontSize: 34, fontStyle: 'italic', textShadow: '0 2px 20px rgba(0,0,0,.9)' }}>Something stirs{first ? ` near ${first.place}` : ''}…</div>
        </div>
      )}
      {phase !== 'stir' && (
        <div className="scroll" style={{ position: 'absolute', top: 116, bottom: 120, left: 0, right: 0, display: 'flex', justifyContent: 'center', gap: 24, flexWrap: 'wrap', alignItems: 'flex-start', padding: '0 20px' }}>
          {lastEvents.eventIds.map((id, k) => {
            const ev = EVENT_BY_ID[id];
            const place = EVENT_PLACE[id];
            const hits = lastEvents.hits.filter((h) => h.eventId === id);
            return (
              <div key={id} className="glass" style={{ width: 'min(500px, 44vw)', padding: 14, background: 'linear-gradient(160deg, rgba(22,18,56,.94), rgba(8,7,26,.96))', borderColor: ev.positive ? 'var(--veyra-teal)' : 'var(--ember)', animation: `eventRise 1.1s cubic-bezier(.2,1,.3,1) ${k * 0.25}s both` }}>
                {place && <Vista spec={place} E={ev.positive ? 80 : 30} event={{ kind: ev.category as EventKind, positive: ev.positive }} />}
                <div style={{ padding: '12px 8px 4px', opacity: phase === 'detail' ? 1 : 0, transition: 'opacity .8s ease' }}>
                  <div className="italiana" style={{ fontSize: 12, color: ev.positive ? 'var(--veyra-teal)' : 'var(--ember)' }}>{ev.category}{ev.volatile ? ' · ⟳ live' : ''}</div>
                  <div className="hero" style={{ fontSize: 32, fontStyle: 'italic', lineHeight: 1.05, margin: '4px 0 6px' }}>{ev.title}</div>
                  <p className="narr" style={{ fontSize: 18, margin: '0 0 6px' }}>{ev.flavor}</p>
                  <p style={{ fontSize: 13.5, color: 'rgba(234,248,255,.7)', margin: '0 0 4px' }}>Real anchor: {ev.anchor}</p>
                  {ev.sources.slice(0, 2).map((s) => <div key={s.url} style={{ fontSize: 13 }}><a href={s.url} target="_blank" rel="noreferrer">{s.title}</a></div>)}
                  <Divider label="Who it struck" />
                  {hits.length === 0 && <p className="muted" style={{ fontSize: 14 }}>No house was exposed enough to be struck this time.</p>}
                  {hits.map((h) => {
                    const p = g.players.find((x) => x.id === h.playerId)!;
                    return (
                      <div key={h.playerId} style={{ fontSize: 14.5, margin: '5px 0', color: p.isBot ? undefined : ev.positive ? 'var(--veyra-teal)' : 'var(--ember)' }}>
                        <b>{p.house}</b>{!ev.deterministic && <span className="muted"> · exposure {Math.round(h.exposure * 100)}%</span>}: {h.notes.join('; ')}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}
      <div style={{ position: 'absolute', bottom: 60, left: 0, right: 0, display: 'flex', justifyContent: 'center', opacity: phase === 'detail' ? 1 : 0, transition: 'opacity .6s' }}>
        <Btn primary onClick={afterEvents}>{final ? 'Face the Reckoning' : `Adjust for round ${g.round + 1}`}</Btn>
      </div>
    </div>
  );
}

// ───────── 09b · The Vitrine: inspect the finished product before it ships ─────────
export function PreviewStage() {
  useGame((s) => s.tick);
  const g = useGame((s) => s.game);
  const draft = useGame((s) => s.draft);
  const go = useGame((s) => s.go);
  const draftCost = useGame((s) => s.draftCost);
  if (!g) return null;
  const h = g.players.find((p) => p.id === 'human');
  const comps = chainComponents(draft, g.product, { revealed: h?.revealed });
  const E = comps.length ? eChainOf(comps, 'visible') : 0;
  const v = ethicsVerdict(E);
  const siteIds = Array.from(new Set(Object.values(draft.sites).flatMap((x) => (x ?? []).map((y) => y.siteId))));
  const grade = siteIds.length ? Math.round(siteIds.reduce((a, id) => a + (SITE_BY_ID[id]?.grade ?? 0), 0) / siteIds.length) : 0;
  const links = [...siteIds, ...Array.from(new Set(Object.values(draft.refiners).filter(Boolean) as string[])), draft.forge, draft.route].filter(Boolean) as string[];
  const look = E >= 70 ? 'The glass is flawless and the glow is steady. Buyers will see nothing to question.'
    : E >= 40 ? 'A faint haze drifts inside the case. Most buyers will not notice. Some will.'
    : 'Hairline cracks run through the case and smoke curls inside it. The price is low; the story is not.';
  const back = g.round === 1 ? 'passage' : 'adjust';
  return (
    <div className="stage">
      <div style={{ position: 'absolute', top: 86, left: 0, right: 0, textAlign: 'center', pointerEvents: 'none' }}>
        <div className="italiana" style={{ fontSize: 12.5, color: 'var(--gilt)' }}>The Vitrine · Before it ships · Round {g.round}</div>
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
      <div className="glass" style={{ position: 'absolute', right: 22, top: 96, width: 'min(360px, 26vw)', padding: 18, animation: 'rise .7s ease both' }}>
        <div className="italiana" style={{ fontSize: 12, color: 'var(--gilt)' }}>Inspection</div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, margin: '10px 0' }}>
          <div className="num" style={{ fontSize: 44, color: v.color, lineHeight: 1 }}>{Math.round(E)}</div>
          <div><div style={{ fontWeight: 700, fontSize: 18, color: v.color }}>{v.word}</div><div style={{ fontSize: 13, color: 'rgba(234,248,255,.7)' }}>Chain ethics / 100</div></div>
        </div>
        <p className="narr" style={{ fontSize: 17, lineHeight: 1.5 }}>{look}</p>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: 6, fontSize: 15, marginTop: 8 }}>
          <span className="muted">Round cost</span><span className="num" style={{ color: 'var(--gilt)' }}>{Math.round(draftCost())} / {TUNING.roundBudget}</span>
          <span className="muted">Average ore grade</span><span className="num">{grade}</span>
          <span className="muted">Links in the chain</span><span className="num">{links.length}</span>
        </div>
      </div>
      <div style={{ position: 'absolute', bottom: 58, left: 0, right: 0, display: 'flex', justifyContent: 'center', gap: 14, alignItems: 'center' }}>
        <Btn onClick={() => go(back)}>← Change something</Btn>
        <button className="btn primary next-cta" onClick={() => { audio.chord(E >= 50); go('market'); }}>Ship it →</button>
      </div>
    </div>
  );
}


