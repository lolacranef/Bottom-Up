'use client';
// The four build steps (mines → refineries → factory → shipping) and the between-rounds review.
// Every step has a big "what to do now" bar, money in plain sight, cards you can fly into, and an automatic next step.
import { useEffect, useMemo, useState } from 'react';
import { CARRIERS, FORGES, PROCESSOR_BY_ID, ROUTES, ROUTE_BY_ID, refinersFor } from '@/engine/data/processors';
import { MINERAL_LABEL } from '@/engine/data/products';
import { SITE_BY_ID, sitesFor } from '@/engine/data/sites';
import { cloneChain, diffSlots, peekNextCategory } from '@/engine/game';
import { addRisk, ethicsOf } from '@/engine/risk';
import { REFINER_TERMS, TUNING, chainComponents, eChainOf, isChainComplete } from '@/engine/scoring';
import { type Chain, type Mineral, type RiskAxis, type RiskVector } from '@/engine/types';
import { audio } from '@/lib/audio';
import { useGame, type DiveKind, type Stage } from '@/lib/store';
import { ROUTE_POINT, POOL_PORTS, ctrl, loadCountries, unwrap, type Geo, type Pt } from '@/lib/worldmap';
import { Crystal } from './Intro';
import { info } from './info';
import { Companion } from '../ui/Companion';
import { AutoNext, GuideBar, LEVEL_COLOR, LEVEL_ICON, Score, riskLine, roundPrice } from '../ui/Guide';
import { money } from '@/engine/crises';

// ───────── shared ─────────
function useHuman() {
  useGame((s) => s.tick);
  return useGame((s) => s.game?.players.find((p) => p.id === 'human'));
}

function visibleRisk(id: string, revealed: boolean): RiskVector {
  const i = info(id)!;
  return revealed ? addRisk(i.risk, i.hidden) : i.risk;
}

const draftE = (draft: Chain, revealed?: Set<string>) => {
  const g = useGame.getState().game;
  if (!g) return 0;
  const comps = chainComponents(draft, g.product, { revealed });
  return comps.length ? eChainOf(comps, 'visible') : 0;
};

function setDraft(mut: (c: Chain) => void) {
  const { draft, set } = useGame.getState();
  const c = cloneChain(draft);
  mut(c);
  set({ draft: c });
}

/** After a step: go on to the next one, or straight back to the review if the player came here to change one thing. */
function useNext(next: Stage) {
  const go = useGame((s) => s.go);
  const editing = useGame((s) => s.editing);
  const set = useGame((s) => s.set);
  return {
    label: editing ? 'Back to your review' : NEXT_LABEL[next] ?? 'Next',
    go: () => { if (editing) { set({ editing: false }); go('adjust'); } else go(next); },
  };
}
const NEXT_LABEL: Partial<Record<Stage, string>> = { refinery: 'Next: refineries', forge: 'Next: the factory', passage: 'Next: shipping', preview: 'Next: look at your product' };

function useBlocked() {
  useGame((s) => s.draft);
  useGame((s) => s.tick);
  const cost = useGame((s) => s.draftCost)();
  const limit = useGame((s) => s.spendLimit)();
  return cost > limit ? `Too expensive by ${money(cost - limit)}. Swap something for a cheaper option.` : undefined;
}

const METHOD_WORD: Record<string, string> = {
  open_pit: 'Open-pit mine', brine: 'Salt-water ponds', underground: 'Underground mine', hpal: 'Acid-cooking plant',
  recycled: 'Recycling plant', lab: 'Grown in a lab', artisanal: 'Hand-dug mine', isl: 'Chemical leaching',
};

/** The one thing a beginner most needs to know: the worst risk here, in a sentence. */
function WorstLine({ risk, axes }: { risk: RiskVector; axes?: RiskAxis[] }) {
  const list = (axes ?? (['LAB', 'CON', 'GOV', 'ENV', 'SAN', 'CHK'] as RiskAxis[]));
  const worst = list.slice().sort((a, b) => risk[b] - risk[a])[0];
  const { text, level } = riskLine(worst, risk[worst]);
  return (
    <div style={{ display: 'flex', gap: 8, alignItems: 'flex-start', fontSize: 15.5, lineHeight: 1.35, marginTop: 6 }}>
      <span style={{ flex: '0 0 22px', height: 22, borderRadius: 11, display: 'grid', placeItems: 'center', background: LEVEL_COLOR[level], color: '#140C1E', fontWeight: 900, fontSize: 13 }}>{LEVEL_ICON[level]}</span>
      <span>{level === 0 ? 'Good news: ' : 'Watch out: '}{text}</span>
    </div>
  );
}

function OptionCard({ id, kind, chosen, share, extra, price, quick, visitLabel }: {
  id: string; kind: DiveKind; chosen: boolean; share?: number; extra?: React.ReactNode; price: number; quick?: () => void; visitLabel: string;
}) {
  const h = useHuman();
  const openDive = useGame((s) => s.openDive);
  const set = useGame((s) => s.set);
  const i = info(id)!;
  const risk = visibleRisk(id, !!h?.revealed.has(id));
  const E = ethicsOf(risk);
  const site = SITE_BY_ID[id];
  const proc = PROCESSOR_BY_ID[id];
  const sub = site ? `${METHOD_WORD[site.method] ?? 'Mine'} · ${site.country}` : proc ? `${proc.location}` : i.sub;
  return (
    <div className={`qcard ${chosen ? 'chosen' : ''}`} onMouseEnter={() => set({ focus: id })}>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, alignItems: 'flex-start' }}>
        <div>
          <div style={{ fontSize: 20, fontWeight: 800, lineHeight: 1.15 }}>
            {chosen && <span style={{ color: 'var(--veyra-teal)' }}>✓ </span>}{i.label}
            {share !== undefined && share < 1 && <span className="chip gilt" style={{ marginLeft: 8, fontSize: 12 }}>{Math.round(share * 100)}%</span>}
          </div>
          <div style={{ fontSize: 15, color: 'rgba(255,244,222,.82)', marginTop: 2 }}>📍 {sub}</div>
        </div>
        <Score E={E} size="sm" />
      </div>
      <div style={{ display: 'flex', gap: 16, alignItems: 'baseline', marginTop: 6, fontSize: 15.5 }}>
        <span>Costs <b className="num" style={{ color: 'var(--gilt)', fontSize: 18 }}>{money(price)}</b> a round</span>
        {extra}
      </div>
      <WorstLine risk={risk} />
      <div style={{ display: 'flex', gap: 8, marginTop: 10, flexWrap: 'wrap' }}>
        <button className="btn primary" onClick={() => { audio.whoosh(); openDive(id, kind); }}>{visitLabel} →</button>
        {quick && !chosen && <button className="btn small" onClick={() => { quick(); audio.chime(E >= 60 ? 1.3 : 0.7); }}>Pick without visiting</button>}
      </div>
    </div>
  );
}

function Panel({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="glass scroll side-panel" style={{ position: 'absolute', right: 22, top: 78, bottom: 48, width: 'min(620px, 44vw)', padding: '20px 22px', animation: 'rise .7s ease both', background: 'linear-gradient(180deg, rgba(22,18,56,.9), rgba(12,10,34,.94))' }}>
      <h3 className="hero" style={{ fontSize: 26, margin: '0 0 12px' }}>{title}</h3>
      {children}
    </div>
  );
}

function MineralChips({ done, current, onPick }: { done: (m: Mineral) => boolean; current?: Mineral; onPick: (m: Mineral) => void }) {
  const g = useGame((s) => s.game);
  if (!g) return null;
  return (
    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', margin: '4px 0 10px' }}>
      {g.product.bom.map(({ mineral: m }) => (
        <button key={m} className={`min-chip ${m === current ? 'on' : ''} ${done(m) ? 'done' : ''}`} onClick={() => onPick(m)}>
          <Crystal mineral={m} size={14} /> {MINERAL_LABEL[m]} {done(m) ? '✓' : ''}
        </button>
      ))}
    </div>
  );
}

// ───────── Step 1 · Mines ─────────
export function AtlasStage() {
  const g = useGame((s) => s.game);
  const draft = useGame((s) => s.draft);
  const mineral = useGame((s) => s.atlasMineral);
  const set = useGame((s) => s.set);
  const say = useGame((s) => s.say);
  const h = useHuman();
  const next = useNext('refinery');
  const blocked = useBlocked();
  if (!g || !mineral) return null;
  const picks = draft.sites[mineral] ?? [];
  const allSites = g.product.bom.every((b) => (draft.sites[b.mineral]?.length ?? 0) > 0);
  const n = g.product.bom.length;
  const doneN = g.product.bom.filter((b) => draft.sites[b.mineral]?.length).length;
  const quick = (id: string) => {
    setDraft((c) => { c.sites[mineral] = [{ siteId: id, share: 1 }]; });
    const after = useGame.getState().draft;
    const nx = g.product.bom.find((b) => !(after.sites[b.mineral]?.length));
    if (nx) setTimeout(() => set({ atlasMineral: nx.mineral, focus: undefined }), 500);
    say(ethicsOf(visibleRisk(id, !!h?.revealed.has(id))) >= 60 ? 'pick_clean' : 'pick_ember');
  };
  return (
    <div className="stage">
      <GuideBar step={`Step 1 of 4 · Mines · ${doneN} of ${n} done`} title={`Where will your ${MINERAL_LABEL[mineral]} come from?`}
        doNow={<>Your product needs {n} raw materials. Pick a mine for each one. Press <b>Visit</b> on a mine (right) to fly there and look around first.</>}
        extra={<MineralChips current={mineral} done={(m) => !!draft.sites[m]?.length} onPick={(m) => set({ atlasMineral: m, focus: undefined })} />} />
      <Companion />
      <AutoNext ready={allSites} blocked={blocked} label={next.label} onGo={next.go} />
      <Panel title={`Mines for ${MINERAL_LABEL[mineral]}`}>
        <p style={{ fontSize: 15.5, margin: '0 0 12px' }}>Cheaper mines usually come with bigger risks. When world events hit, risky suppliers cost you much more.</p>
        <div style={{ display: 'grid', gap: 10 }}>
          {sitesFor(mineral).map((s) => {
            const pick = picks.find((x) => x.siteId === s.id);
            const grade = s.grade >= 85 ? 'High' : s.grade >= 70 ? 'Medium' : 'Low';
            return <OptionCard key={s.id} id={s.id} kind="mine" chosen={!!pick} share={pick?.share} price={roundPrice(s.id)}
              extra={<span>Ore quality <b>{h?.envoy === 'assayer' ? s.grade : grade}</b></span>} quick={() => quick(s.id)} visitLabel="Visit this mine" />;
          })}
        </div>
      </Panel>
    </div>
  );
}

/** Kept so old links into "extraction" still land somewhere sensible: digging now happens inside each mine visit. */
export function ExtractionStage() {
  const go = useGame((s) => s.go);
  useEffect(() => { go('refinery'); }, [go]);
  return null;
}

// ───────── Step 2 · Refineries ─────────
export function RefineryStage() {
  const g = useGame((s) => s.game);
  const draft = useGame((s) => s.draft);
  const mineral = useGame((s) => s.atlasMineral);
  const set = useGame((s) => s.set);
  const h = useHuman();
  const next = useNext('forge');
  const blocked = useBlocked();
  useEffect(() => {
    const d = useGame.getState().draft;
    const first = g?.product.bom.find((b) => !d.refiners[b.mineral]) ?? g?.product.bom[0];
    if (first) set({ atlasMineral: first.mineral, focus: undefined });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  if (!g || !mineral) return null;
  const ok = g.product.bom.every((b) => draft.refiners[b.mineral]);
  const doneN = g.product.bom.filter((b) => draft.refiners[b.mineral]).length;
  const quick = (id: string) => {
    setDraft((c) => { c.refiners[mineral] = id; c.terms = { ...(c.terms ?? {}), [mineral]: 'standard' }; });
    const after = useGame.getState().draft;
    const nx = g.product.bom.find((b) => !after.refiners[b.mineral]);
    if (nx) setTimeout(() => set({ atlasMineral: nx.mineral, focus: undefined }), 500);
  };
  return (
    <div className="stage">
      <GuideBar step={`Step 2 of 4 · Refineries · ${doneN} of ${g.product.bom.length} done`} title={`Who will clean up your ${MINERAL_LABEL[mineral]}?`}
        doNow={<>Raw ore must be melted and purified before it can be used. These are price quotes from refineries. Press <b>Tour the plant</b> to visit one and agree a contract.</>}
        extra={<MineralChips current={mineral} done={(m) => !!draft.refiners[m]} onPick={(m) => set({ atlasMineral: m, focus: undefined })} />} />
      <Companion />
      <AutoNext ready={ok} blocked={blocked} label={next.label} onGo={next.go} />
      <Panel title={`Price quotes for refining ${MINERAL_LABEL[mineral]}`}>
        <p style={{ fontSize: 15.5, margin: '0 0 12px' }}>China refines most of the world’s critical minerals: cheap and fast, but China can stop exports at any time.</p>
        <div style={{ display: 'grid', gap: 10 }}>
          {refinersFor(mineral).map((r) => {
            const risk = visibleRisk(r.id, !!h?.revealed.has(r.id));
            const power = risk.ENV >= 60 ? 'Coal power' : risk.ENV >= 35 ? 'Mixed power' : 'Clean power';
            const t = draft.refiners[mineral] === r.id ? draft.terms?.[mineral] : undefined;
            return <OptionCard key={r.id} id={r.id} kind="refinery" chosen={draft.refiners[mineral] === r.id} price={roundPrice(r.id, mineral, t ?? 'standard')}
              extra={<span>⚡ {power} · {r.speed} {t && t !== 'standard' && <span className="chip gilt" style={{ fontSize: 12 }}>{REFINER_TERMS[t].name}</span>}</span>}
              quick={() => quick(r.id)} visitLabel="Tour the plant" />;
          })}
        </div>
      </Panel>
    </div>
  );
}

// ───────── Step 3 · Factory ─────────
export function ForgeStage() {
  const draft = useGame((s) => s.draft);
  const next = useNext('passage');
  const blocked = useBlocked();
  return (
    <div className="stage">
      <GuideBar step="Step 3 of 4 · Factory" title="Where will your product be built?"
        doNow={<>Pick one factory to put everything together. Press <b>Visit</b> to walk the factory floor first.</>} />
      <Companion />
      <AutoNext ready={!!draft.forge} blocked={blocked} label={next.label} onGo={next.go} />
      <Panel title="Factories that can build it">
        <div style={{ display: 'grid', gap: 10 }}>
          {FORGES.map((f) => <OptionCard key={f.id} id={f.id} kind="factory" chosen={draft.forge === f.id} price={roundPrice(f.id)}
            extra={<span>Builds at <b>{f.speed}</b> speed</span>} quick={() => setDraft((c) => { c.forge = f.id; })} visitLabel="Visit the factory" />)}
        </div>
      </Panel>
    </div>
  );
}

// ───────── Step 4 · Shipping ─────────
function RoutePlanner() {
  const draft = useGame((s) => s.draft);
  const h = useHuman();
  const [geo, setGeo] = useState<Geo | null>(null);
  const [hover, setHover] = useState<string>();
  useEffect(() => { loadCountries().then(setGeo); }, []);
  const plan = useMemo(() => {
    const forge = PROCESSOR_BY_ID[draft.forge];
    const o: Pt = [forge?.latLng[1] ?? 120, -(forge?.latLng[0] ?? 30)];
    const eu = POOL_PORTS.EU.latLng;
    const routes = ROUTES.map((r) => {
      const wp = ROUTE_POINT[r.id] ?? [10, 60];
      const w: Pt = [unwrap(wp[1], o[0]), -wp[0]];
      const d: Pt = [unwrap(eu[1], w[0]), -eu[0]];
      return { r, w, d };
    });
    const xs = [o[0], ...routes.flatMap((x) => [x.w[0], x.d[0]])];
    return { o, routes, minX: Math.min(...xs) - 34, maxX: Math.max(...xs) + 34 };
  }, [draft.forge]);
  const width = plan.maxX - plan.minX;
  const sc = width / 300;
  const pilot = h?.envoy === 'leviathan_pilot';
  const choose = (id: string) => { setDraft((c) => { c.route = id; }); audio.chime(ethicsOf(ROUTE_BY_ID[id].risk) >= 60 ? 1.3 : 0.6); };
  const shown = hover ?? draft.route;
  const sr = shown ? ROUTE_BY_ID[shown] : undefined;
  return (
    <div>
      <div style={{ borderRadius: 14, overflow: 'hidden', background: 'rgba(6,8,30,.9)', border: '1px solid var(--mist)' }}>
        {!geo ? <div style={{ padding: 40, textAlign: 'center' }}>Drawing the map…</div> : (
          <svg viewBox={`${plan.minX} -82 ${width} 140`} width="100%" style={{ display: 'block', aspectRatio: `${width} / 140` }} aria-label="Sea routes map">
            {[-360, 0, 360].map((off) => <g key={off} transform={`translate(${off} 0)`}>{geo.map((c, i) => <path key={i} d={c.d} fill="#1C2650" stroke="#3A4A8A" strokeWidth={0.25 * sc} />)}</g>)}
            {plan.routes.map(({ r, w, d }) => {
              const E = ethicsOf(r.risk);
              const col = E >= 60 ? '#3CF2D6' : E >= 40 ? '#FFD36B' : '#FF6A55';
              const on = draft.route === r.id, hv = hover === r.id;
              const path = `M${plan.o[0]},${plan.o[1]} Q${ctrl(plan.o, w).join(',')} ${w[0]},${w[1]} Q${ctrl(w, d).join(',')} ${d[0]},${d[1]}`;
              return (
                <g key={r.id} style={{ cursor: 'pointer' }} onClick={() => choose(r.id)} onMouseEnter={() => setHover(r.id)} onMouseLeave={() => setHover(undefined)}>
                  <path d={path} fill="none" stroke="transparent" strokeWidth={6 * sc} />
                  <path d={path} fill="none" stroke={col} strokeOpacity={on || hv ? 1 : 0.45} strokeWidth={(on ? 1.6 : hv ? 1.2 : 0.6) * sc} strokeDasharray={on ? undefined : `${2 * sc} ${1.5 * sc}`} />
                  <circle cx={w[0]} cy={w[1]} r={(on ? 2.4 : 1.6) * sc} fill={col} />
                  {(on || hv) && <text x={w[0]} y={w[1] - 4 * sc} fill="#FFF4DE" fontSize={4.6 * sc} fontWeight={800} textAnchor="middle" stroke="#07061A" strokeWidth={0.8 * sc} paintOrder="stroke">{r.name.split(' (')[0]} · {r.days} days</text>}
                </g>
              );
            })}
            <circle cx={plan.o[0]} cy={plan.o[1]} r={2.4 * sc} fill="#FFF1B8" />
            <text x={plan.o[0]} y={plan.o[1] + 7 * sc} fill="#FFF1B8" fontSize={4.4 * sc} textAnchor="middle" fontWeight={800}>Your factory</text>
          </svg>
        )}
      </div>
      <p style={{ fontSize: 14.5, margin: '6px 0 10px', color: 'rgba(255,244,222,.8)' }}>Click a line on the map or a route below. Green lines are safe, yellow is mixed, red is dangerous.</p>
      {sr && (
        <div className="visit-step" style={{ marginBottom: 10 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}><b style={{ fontSize: 19 }}>{sr.name}</b><Score E={ethicsOf(sr.risk)} size="sm" /></div>
          <div style={{ fontSize: 15.5, margin: '4px 0' }}>⏱ {sr.days} days at sea · price ×{sr.costMod.toFixed(2)}</div>
          <div style={{ fontSize: 15.5 }}>{sr.notes}</div>
          <WorstLine risk={sr.risk} axes={['CHK', 'CON', 'SAN', 'ENV']} />
        </div>
      )}
      <div style={{ display: 'grid', gap: 6 }}>
        {ROUTES.map((r) => {
          const E = ethicsOf(r.risk);
          const col = E >= 60 ? 'var(--veyra-teal)' : E >= 40 ? 'var(--gilt)' : 'var(--ember)';
          return (
            <button key={r.id} className={`route-row ${draft.route === r.id ? 'on' : ''}`} onClick={() => choose(r.id)} onMouseEnter={() => setHover(r.id)} onMouseLeave={() => setHover(undefined)}>
              <span style={{ width: 12, height: 12, borderRadius: 6, background: col, flex: '0 0 12px' }} />
              <b style={{ flex: 1, textAlign: 'left' }}>{draft.route === r.id ? '✓ ' : ''}{r.name}</b>
              <span className="num">{r.days} days</span>
              <span style={{ color: col, fontWeight: 800, width: 74, textAlign: 'right' }}>{E >= 60 ? 'Safe' : E >= 40 ? 'Some risk' : 'Dangerous'}</span>
            </button>
          );
        })}
      </div>
      {pilot && <p className="chip aurora" style={{ marginTop: 10 }}>Your Leviathan Pilot makes every route 15% safer.</p>}
    </div>
  );
}

export function PassageStage() {
  const draft = useGame((s) => s.draft);
  const next = useNext('preview');
  const blocked = useBlocked();
  const shipStep = !draft.carrier;
  return (
    <div className="stage">
      <GuideBar step={`Step 4 of 4 · Shipping · part ${shipStep ? 1 : 2} of 2`} title={shipStep ? 'Who will carry your product?' : 'Which way should the ship sail?'}
        doNow={shipStep ? <>Hire a shipping company. Press <b>Inspect the ship</b> to climb aboard and check it.</> : <>Now pick a sea route on the map (right). Short routes are cheaper but some pass through danger zones.</>} />
      <Companion />
      <AutoNext ready={!!draft.carrier && !!draft.route} blocked={blocked} label={next.label} onGo={next.go} />
      <Panel title={shipStep ? 'Shipping companies' : 'Plan the voyage'}>
        {!shipStep && (
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, padding: '8px 12px', borderRadius: 12, background: 'rgba(60,242,214,.08)', border: '1px solid rgba(60,242,214,.4)' }}>
            <span style={{ fontSize: 16 }}>✓ Ship: <b>{PROCESSOR_BY_ID[draft.carrier].brand}</b></span>
            <button className="btn small" onClick={() => setDraft((c) => { c.carrier = ''; })}>Change ship</button>
          </div>
        )}
        {shipStep ? (
          <div style={{ display: 'grid', gap: 10 }}>
            {CARRIERS.map((c) => <OptionCard key={c.id} id={c.id} kind="ship" chosen={draft.carrier === c.id} price={roundPrice(c.id)}
              extra={<span>{c.archetype}</span>} quick={() => setDraft((x) => { x.carrier = c.id; })} visitLabel="Inspect the ship" />)}
          </div>
        ) : <RoutePlanner />}
      </Panel>
    </div>
  );
}

// ───────── Rounds 2+ · Review ─────────
export function AdjustStage() {
  const g = useGame((s) => s.game);
  const draft = useGame((s) => s.draft);
  const go = useGame((s) => s.go);
  const set = useGame((s) => s.set);
  const h = useHuman();
  const blocked = useBlocked();
  useEffect(() => { useGame.getState().say('adjust'); set({ editing: false }); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  if (!g || !h) return null;
  const changed = diffSlots(h.chain, draft, g.product);
  const oracle = h.envoy === 'glass_oracle' ? peekNextCategory(g) : undefined;
  const complete = isChainComplete(draft, g.product);
  const edit = (stage: Stage, mineral?: Mineral) => { set({ editing: true, ...(mineral ? { atlasMineral: mineral } : {}) }); go(stage); };
  const Row = ({ what, id, onChange, note }: { what: string; id?: string; onChange: () => void; note?: string }) => {
    const i = id ? info(id) : undefined;
    const E = id && i ? ethicsOf(visibleRisk(id, h.revealed.has(id))) : 0;
    return (
      <div className="qcard" style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 14px' }}>
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: 13.5, color: 'rgba(255,244,222,.75)', textTransform: 'uppercase', letterSpacing: '.06em' }}>{what}</div>
          <div style={{ fontSize: 18, fontWeight: 800 }}>{i?.label ?? '—'}{note && <span className="chip gilt" style={{ marginLeft: 8, fontSize: 12 }}>{note}</span>}</div>
        </div>
        {i && <Score E={E} size="sm" />}
        <button className="btn small" onClick={onChange}>Change</button>
      </div>
    );
  };
  return (
    <div className="stage">
      <GuideBar step={`Round ${g.round} of ${g.config.rounds} · Review`} title="Keep your suppliers, or change some?"
        doNow={<>Here is everything you are using. Press <b>Change</b> next to anything to swap it (each swap costs {money(TUNING.switchCost)}). Or just press <b>Keep it and ship</b>.</>}
        extra={oracle && <p style={{ fontSize: 15.5, margin: '0 0 8px' }}>🔮 Your Glass Oracle senses the next world event will be about <b>{oracle}</b>.</p>} />
      <Companion />
      <Panel title="Your supply chain right now">
        <div style={{ display: 'grid', gap: 8 }}>
          {g.product.bom.map(({ mineral: m }) => {
            const p = (draft.sites[m] ?? []).slice().sort((a, b) => b.share - a.share);
            return <Row key={`s-${m}`} what={`${MINERAL_LABEL[m]} mine`} id={p[0]?.siteId} note={p.length > 1 ? `+${p.length - 1} more` : undefined} onChange={() => edit('atlas', m)} />;
          })}
          {g.product.bom.map(({ mineral: m }) => {
            const t = draft.terms?.[m];
            return <Row key={`r-${m}`} what={`${MINERAL_LABEL[m]} refinery`} id={draft.refiners[m]} note={t && t !== 'standard' ? REFINER_TERMS[t].name : undefined} onChange={() => edit('refinery', m)} />;
          })}
          <Row what="Factory" id={draft.forge} onChange={() => edit('forge')} />
          <Row what="Shipping company" id={draft.carrier} onChange={() => { setDraft((c) => { c.carrier = ''; }); edit('passage'); }} />
          <Row what="Sea route" id={draft.route} onChange={() => edit('passage')} />
        </div>
        <div style={{ marginTop: 14, padding: '12px 14px', borderRadius: 12, background: 'rgba(7,6,26,.5)', border: '1px solid var(--mist)', fontSize: 16 }}>
          Ethics score of your whole chain: <Score E={draftE(draft, h.revealed)} size="sm" /><br />
          {changed.length ? <>You changed {changed.length} thing{changed.length === 1 ? '' : 's'}: switching costs <b className="num">{money(changed.length * TUNING.switchCost)}</b>.</> : 'No changes yet.'}
        </div>
        <div style={{ display: 'flex', gap: 10, marginTop: 14, flexWrap: 'wrap' }}>
          <button className="btn primary" style={{ flex: 1 }} disabled={!complete || !!blocked} onClick={() => go('preview')}>{changed.length ? 'Ship with these changes →' : 'Keep it and ship →'}</button>
          {changed.length > 0 && <button className="btn" onClick={() => set({ draft: cloneChain(h.chain) })}>Undo my changes</button>}
        </div>
        {blocked && <p style={{ color: 'var(--ember)', fontWeight: 800, fontSize: 16 }}>{blocked}</p>}
        {!complete && <p style={{ color: 'var(--ember)', fontWeight: 800, fontSize: 16 }}>Something is missing. Press Change on the empty line.</p>}
      </Panel>
    </div>
  );
}
