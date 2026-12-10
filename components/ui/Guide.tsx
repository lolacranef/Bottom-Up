'use client';
// Shared "what do I do now?" pieces for every build step: a big step bar, a money readout, plain-English risk sentences,
// per-round prices, and an automatic next step once a step is finished.
import { useEffect, useRef, useState } from 'react';
import { money } from '@/engine/crises';
import { PROCESSOR_BY_ID, ROUTE_BY_ID } from '@/engine/data/processors';
import { SITE_BY_ID } from '@/engine/data/sites';
import { REFINER_TERMS, TUNING, bomShares } from '@/engine/scoring';
import type { Mineral, RefinerTerms, RiskAxis, RiskVector } from '@/engine/types';
import { audio } from '@/lib/audio';
import { useGame } from '@/lib/store';
import { AuditButton } from './AuditModal';

/** What one option adds to the bill each round, in game points (use money() to show it). */
export function roundPrice(id: string, mineral?: Mineral, terms: RefinerTerms = 'standard'): number {
  const g = useGame.getState().game;
  if (!g) return 0;
  const W = TUNING.stageWeights;
  const sh = bomShares(g.product);
  const s = SITE_BY_ID[id];
  if (s) return W.mining * (sh[s.mineral] ?? 0) * s.costIndex;
  const p = PROCESSOR_BY_ID[id];
  if (p?.kind === 'refiner') {
    const ms = mineral ? [mineral] : g.product.bom.map((b) => b.mineral).filter((m) => !p.minerals || p.minerals.includes(m));
    return ms.reduce((t, m) => t + W.refining * (sh[m] ?? 0) * p.costIndex * REFINER_TERMS[terms].cost, 0);
  }
  if (p?.kind === 'forge') return W.forge * p.costIndex;
  if (p?.kind === 'carrier') return W.carrier * p.costIndex * (ROUTE_BY_ID[useGame.getState().draft.route]?.costMod ?? 1);
  const r = ROUTE_BY_ID[id];
  if (r) return W.route * 100 * r.costMod;
  return 0;
}

const LINES: Record<RiskAxis, [string, string, string]> = {
  LAB: ['Workers have proper contracts, safety gear and a union.', 'Pay is low and safety rules are often ignored.', 'There are reports of forced labor or children working here.'],
  CON: ['The area is peaceful.', 'There is tension in the region and occasional violence.', 'Armed groups control the roads nearby and take a cut of the money.'],
  GOV: ['The laws are clear and officials are honest.', 'Paperwork is slow and some officials expect favors.', 'Bribes are common and the government can change the rules overnight.'],
  ENV: ['The land is being restored and the water is tested regularly.', 'There is some damage to land and water, only partly cleaned up.', 'The river below is polluted and the land is badly scarred.'],
  SAN: ['Trade from here is free and legal.', 'Export rules here can change with politics.', 'This country is under, or close to, sanctions. Buying from here could become illegal.'],
  CHK: ['Goods leave by safe, open sea lanes.', 'Shipments sometimes get delayed.', 'Goods must pass a dangerous narrow sea passage that can be blocked.'],
};
/** One plain sentence about a risk type at a given level. */
export function riskLine(axis: RiskAxis, v: number): { text: string; level: 0 | 1 | 2 } {
  const level = v >= 60 ? 2 : v >= 35 ? 1 : 0;
  return { text: LINES[axis][level], level };
}
export const LEVEL_COLOR = ['var(--veyra-teal)', 'var(--gilt)', 'var(--ember)'] as const;
export const LEVEL_ICON = ['✓', '!', '✕'] as const;

export function RiskSentence({ axis, risk }: { axis: RiskAxis; risk: RiskVector }) {
  const { text, level } = riskLine(axis, risk[axis]);
  return (
    <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start', margin: '8px 0', fontSize: 17, lineHeight: 1.4 }}>
      <span style={{ flex: '0 0 26px', height: 26, borderRadius: 13, display: 'grid', placeItems: 'center', background: LEVEL_COLOR[level], color: '#140C1E', fontWeight: 900 }}>{LEVEL_ICON[level]}</span>
      <span>{text}</span>
    </div>
  );
}

/** Ethics score as a big friendly badge. */
export function Score({ E, size = 'md' }: { E: number; size?: 'sm' | 'md' | 'lg' }) {
  const col = E >= 60 ? 'var(--veyra-teal)' : E >= 40 ? 'var(--gilt)' : 'var(--ember)';
  const word = E >= 60 ? 'Clean' : E >= 40 ? 'Mixed' : 'Risky';
  const fs = size === 'lg' ? 34 : size === 'sm' ? 16 : 22;
  return (
    <span style={{ display: 'inline-flex', alignItems: 'baseline', gap: 6, padding: size === 'sm' ? '2px 10px' : '4px 14px', borderRadius: 999, background: 'rgba(7,6,26,.6)', border: `2px solid ${col}` }} title="Ethics score: 0 to 100. Higher is cleaner.">
      <span className="num" style={{ fontSize: fs, color: col, fontWeight: 800 }}>{Math.round(E)}</span>
      <span style={{ fontSize: fs * 0.6, color: col, fontWeight: 800 }}>{word}</span>
    </span>
  );
}

/** Bank balance and this round's bill. */
export function MoneyPill() {
  useGame((s) => s.tick);
  useGame((s) => s.draft);
  const cost = useGame((s) => s.draftCost)();
  const limit = useGame((s) => s.spendLimit)();
  const left = limit - cost;
  const over = left < 0;
  return (
    <div style={{ display: 'flex', gap: 18, alignItems: 'center', flexWrap: 'wrap' }} aria-live="polite">
      <span style={{ fontSize: 15 }}>In the bank <b className="num" style={{ color: 'var(--gilt)', fontSize: 18 }}>{money(limit)}</b></span>
      <span style={{ fontSize: 15 }}>This round costs <b className="num" style={{ fontSize: 18 }}>{money(cost)}</b></span>
      <span style={{ fontSize: 15, color: over ? 'var(--ember)' : 'var(--veyra-teal)' }}>{over ? <>Too expensive by <b className="num">{money(-left)}</b>: pick something cheaper</> : <>Left over <b className="num">{money(left)}</b></>}</span>
    </div>
  );
}

/** The big bar at the top of every build step: where you are, what to do, and your money. */
export function GuideBar({ step, title, doNow, extra, audit = true }: { step: string; title: string; doNow: React.ReactNode; extra?: React.ReactNode; audit?: boolean }) {
  return (
    <div className="glass guide-bar" style={{ position: 'absolute', left: 22, top: 82, width: 'calc(100vw - min(620px, 44vw) - 66px)', padding: '14px 20px', zIndex: 8, animation: 'rise .5s ease both' }}>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 14, flexWrap: 'wrap' }}>
        <span className="step-chip">{step}</span>
        <h2 className="hero" style={{ fontSize: 30, margin: 0 }}>{title}</h2>
      </div>
      <div style={{ fontSize: 18, margin: '6px 0 10px', color: '#FFF4DE' }}>👉 {doNow}</div>
      {extra}
      <div style={{ display: 'flex', gap: 16, alignItems: 'center', flexWrap: 'wrap', borderTop: '1px solid var(--hair)', paddingTop: 10 }}>
        <MoneyPill />
        {audit && <AuditButton />}
      </div>
    </div>
  );
}

/** When a step is done, count down and move on by itself (the player can stay instead). */
export function AutoNext({ ready, label, onGo, blocked, seconds = 4 }: { ready: boolean; label: string; onGo: () => void; blocked?: string; seconds?: number }) {
  const reduced = useGame((s) => s.settings.reducedMotion);
  const dive = useGame((s) => s.dive);
  const [n, setN] = useState(seconds);
  const [stay, setStay] = useState(false);
  const fired = useRef(false);
  const active = ready && !blocked && !stay && !dive;
  useEffect(() => { if (!ready) { setStay(false); setN(seconds); fired.current = false; } }, [ready, seconds]);
  useEffect(() => {
    if (!active) return;
    setN(seconds);
    const t = setInterval(() => setN((x) => x - 1), reduced ? 400 : 1000);
    return () => clearInterval(t);
  }, [active, seconds, reduced]);
  useEffect(() => { if (active && n <= 0 && !fired.current) { fired.current = true; audio.chime(1.1); onGo(); } }, [active, n, onGo]);
  if (!ready || dive) return null;
  return (
    <div className="auto-next" role="status">
      {blocked ? (
        <div style={{ fontSize: 19, color: 'var(--ember)', fontWeight: 800 }}>{blocked}</div>
      ) : (
        <>
          <div style={{ fontSize: 22, fontWeight: 800 }}>✓ Step done!</div>
          {!stay && <div style={{ fontSize: 17, margin: '4px 0 10px' }}>{label} in <b className="num">{Math.max(0, n)}</b>…</div>}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, alignItems: 'stretch', marginTop: stay ? 8 : 0 }}>
            <button className="btn primary" onClick={() => { fired.current = true; audio.chime(1.1); onGo(); }}>{label} →</button>
            {!stay && <button className="btn" onClick={() => setStay(true)}>Wait, let me change something</button>}
          </div>
        </>
      )}
    </div>
  );
}
