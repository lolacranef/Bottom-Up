'use client';
import { useEffect, useRef, useState } from 'react';
import { CARRIERS, FORGES, PROCESSOR_BY_ID, ROUTES, ROUTE_BY_ID, refinersFor } from '@/engine/data/processors';
import { MINERAL_GLOW, MINERAL_LABEL } from '@/engine/data/products';
import { SITE_BY_ID, sitesFor } from '@/engine/data/sites';
import { cloneChain, diffSlots, peekNextCategory } from '@/engine/game';
import { addRisk, ethicsOf, AXIS_LABELS } from '@/engine/risk';
import { TUNING, auditCost, chainComponents, eChainOf, isChainComplete } from '@/engine/scoring';
import { RISK_AXES, type Chain, type Mineral, type RiskVector, type Source } from '@/engine/types';
import { audio } from '@/lib/audio';
import { useGame } from '@/lib/store';
import { Btn, BudgetBar, Divider, EBadge, RiskRadar } from '../ui/kit';
import { Crystal } from './Intro';

// ───────── shared ─────────
interface Info {
  id: string; label: string; sub: string; cost: number; risk: RiskVector; hidden?: Partial<RiskVector>; text: string;
  sources?: Source[]; verify?: boolean; volatile?: boolean; grade?: number; method?: string;
}

function info(id: string): Info | undefined {
  const s = SITE_BY_ID[id];
  if (s) return { id, label: s.name, sub: `${s.method.replace('_', ' ')} · ${s.country}`, cost: s.costIndex, risk: s.risk, hidden: s.hiddenRisk, text: s.dossier, sources: s.sources, verify: s.verify, volatile: s.volatile, grade: s.grade, method: s.method };
  const p = PROCESSOR_BY_ID[id];
  if (p) return { id, label: p.brand, sub: `${p.archetype} · ${p.location} · ${p.speed}`, cost: p.costIndex, risk: p.risk, hidden: p.hiddenRisk, text: p.notes };
  const r = ROUTE_BY_ID[id];
  if (r) return { id, label: r.name, sub: `${r.days} days · cost ×${r.costMod}`, cost: 100 * r.costMod, risk: r.risk, text: r.notes, volatile: r.volatile };
  return undefined;
}

function useHuman() {
  useGame((s) => s.tick);
  const h = useGame((s) => s.game?.players.find((p) => p.id === 'human'));
  return h;
}

function visible(i: Info, revealed: boolean) {
  const risk = revealed ? addRisk(i.risk, i.hidden) : i.risk;
  return { risk, E: ethicsOf(risk), hiddenShown: revealed && !!i.hidden };
}

function OptionRow({ id, selected, onClick, share }: { id: string; selected: boolean; onClick: () => void; share?: number }) {
  const h = useHuman();
  const i = info(id)!;
  const v = visible(i, !!h?.revealed.has(id));
  const assayer = h?.envoy === 'assayer';
  const grade = i.grade === undefined ? null : assayer ? `${i.grade}` : i.grade >= 85 ? 'High' : i.grade >= 70 ? 'Medium' : 'Low';
  return (
    <button className={`option ${selected ? 'selected' : ''} ${v.E < 40 ? 'ember' : ''}`} onClick={() => { onClick(); audio.chime(v.E >= 60 ? 1.3 : 0.6); }} onFocus={onClick} aria-pressed={selected}
      aria-label={`${i.label}, cost ${i.cost}, ethics ${Math.round(v.E)}`}>
      <span style={{ fontSize: 13 }}>{i.label}{share !== undefined && share < 1 && <span className="chip gilt" style={{ marginLeft: 6 }}>{Math.round(share * 100)}%</span>}</span>
      <EBadge E={v.E} hidden={v.hiddenShown} />
      <span className="muted" style={{ fontSize: 12.5 }}>{i.sub}{i.volatile && ' · ⟳'}</span>
      <span className="num muted" style={{ fontSize: 12.5, textAlign: 'right' }}>cost {i.cost}{grade && ` · grade ${grade}`}</span>
    </button>
  );
}

function Dossier({ id }: { id?: string }) {
  const h = useHuman();
  const g = useGame((s) => s.game);
  const carto = useGame((s) => s.cartoUsedRound);
  const reveal = useGame((s) => s.cartographerReveal);
  if (!id) return <p className="muted narr" style={{ fontSize: 16 }}>Select an option to read its dossier.</p>;
  const i = info(id);
  if (!i) return null;
  const revealed = !!h?.revealed.has(id);
  const v = visible(i, revealed);
  const canCarto = h?.envoy === 'cartographer' && !revealed && g && carto !== g.round;
  return (
    <div>
      <div className="hero" style={{ fontSize: 20, fontStyle: 'italic' }}>{i.label}</div>
      <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
        <RiskRadar risk={v.risk} hidden={revealed && i.hidden ? addRisk(i.risk, i.hidden) : undefined} size={170} label={i.label} />
        <div style={{ fontSize: 12.5, lineHeight: 1.7 }}>
          {RISK_AXES.map((a) => (
            <div key={a} title={AXIS_LABELS[a]}>
              <span className="mono muted">{a}</span>{' '}
              <span className="num" style={{ color: v.risk[a] >= 70 ? 'var(--ember)' : v.risk[a] >= 40 ? 'var(--gilt)' : 'var(--veyra-teal)' }}>{Math.round(v.risk[a])}</span>
              {revealed && i.hidden?.[a] ? <span style={{ color: 'var(--lilac-core)' }}> +{i.hidden[a]}</span> : null}
            </div>
          ))}
        </div>
      </div>
      <p className="narr" style={{ fontSize: 15, lineHeight: 1.45, margin: '6px 0' }}>{i.text}</p>
      {revealed && i.hidden && <p className="chip violet">Violet smoke: hidden subtier risk revealed</p>}
      {!revealed && <p className="muted" style={{ fontSize: 12.5 }}>Subtier: unaudited. A Traceability Audit reveals what lies upstream.</p>}
      {canCarto && <Btn small onClick={() => reveal(id)}>Cartographer: reveal hidden risk</Btn>}
      {i.sources && i.sources.length > 0 && (
        <div style={{ marginTop: 8 }}>
          {i.sources.map((s) => <div key={s.url} style={{ fontSize: 12 }}><a href={s.url} target="_blank" rel="noreferrer">{s.title}</a> <span className="muted">({s.date})</span></div>)}
        </div>
      )}
      {i.verify && !i.text.includes('verify') && <p className="muted" style={{ fontSize: 12 }}>Stated from general knowledge; flagged for verification.</p>}
    </div>
  );
}

function Panel({ title, chapter, children, width = 500 }: { title: string; chapter: string; children: React.ReactNode; width?: number }) {
  return (
    <div className="glass scroll" style={{ position: 'absolute', right: 22, top: 78, bottom: 48, width, padding: 22, animation: 'rise .7s ease both' }}>
      <div className="italiana" style={{ fontSize: 12, color: 'var(--gilt)' }}>{chapter}</div>
      <h2 className="hero" style={{ fontSize: 30, margin: '2px 0 10px', fontStyle: 'italic' }}>{title}</h2>
      {children}
    </div>
  );
}

function Footer({ children }: { children: React.ReactNode }) {
  return (
    <div className="glass" style={{ position: 'absolute', left: '50%', transform: 'translateX(-50%)', top: 82, padding: '10px 18px', display: 'flex', gap: 16, alignItems: 'center', marginLeft: -240 }}>
      {children}
    </div>
  );
}

function BudgetAndAudit() {
  const draftCost = useGame((s) => s.draftCost);
  const audit = useGame((s) => s.audit);
  const h = useHuman();
  useGame((s) => s.draft);
  const cost = draftCost();
  const canAudit = cost + auditCost() <= TUNING.roundBudget;
  return (
    <>
      <BudgetBar cost={cost} budget={TUNING.roundBudget} />
      <Btn small onClick={audit} disabled={!canAudit} title="Reveal hidden subtier risk on your current choices (6% of round budget)">
        Traceability Audit · {Math.round(auditCost())}{h?.auditsThisRound ? ` (${h.auditsThisRound})` : ''}
      </Btn>
    </>
  );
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

// ───────── 05 · Site Atlas ─────────
function SitePicker() {
  const g = useGame((s) => s.game);
  const draft = useGame((s) => s.draft);
  const mineral = useGame((s) => s.atlasMineral);
  const focus = useGame((s) => s.focus);
  const set = useGame((s) => s.set);
  const say = useGame((s) => s.say);
  const h = useHuman();
  if (!g || !mineral) return null;
  const picks = draft.sites[mineral] ?? [];
  const primary = picks.slice().sort((a, b) => b.share - a.share)[0]?.siteId;
  const focusSite = focus && SITE_BY_ID[focus]?.mineral === mineral ? focus : primary;
  const assign = (id: string) => {
    setDraft((c) => { c.sites[mineral] = [{ siteId: id, share: 1 }]; });
    const E = ethicsOf(h?.revealed.has(id) ? addRisk(SITE_BY_ID[id].risk, SITE_BY_ID[id].hiddenRisk) : SITE_BY_ID[id].risk);
    say(E >= 60 ? 'pick_clean' : 'pick_ember');
  };
  const blend = (id: string) => setDraft((c) => { c.sites[mineral] = [{ siteId: primary!, share: 0.7 }, { siteId: id, share: 0.3 }]; });
  return (
    <>
      <div className="tabs" role="tablist">
        {g.product.bom.map(({ mineral: m }) => {
          const p = draft.sites[m];
          const e = p?.length ? Math.min(...p.map((x) => ethicsOf(SITE_BY_ID[x.siteId].risk))) : null;
          return (
            <button key={m} role="tab" aria-selected={m === mineral} className={`tab ${m === mineral ? 'active' : ''}`} onClick={() => set({ atlasMineral: m, focus: draft.sites[m]?.[0]?.siteId })}>
              <span className="dot" style={{ background: e === null ? 'rgba(234,248,255,.2)' : e >= 60 ? 'var(--veyra-teal)' : e >= 40 ? 'var(--gilt)' : 'var(--ember)' }} />
              {MINERAL_LABEL[m]}
            </button>
          );
        })}
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, margin: '14px 0 8px' }}>
        <Crystal mineral={mineral} size={16} />
        <span className="muted" style={{ fontSize: 13 }}>{MINERAL_GLOW[mineral].form}. Choose a site, or blend two for diversification.</span>
      </div>
      <div style={{ display: 'grid', gap: 8 }}>
        {sitesFor(mineral).map((s) => {
          const pick = picks.find((x) => x.siteId === s.id);
          return <OptionRow key={s.id} id={s.id} selected={!!pick} share={pick?.share} onClick={() => set({ focus: s.id })} />;
        })}
      </div>
      <Divider label="Field dossier" />
      <Dossier id={focusSite} />
      {focusSite && (
        <div style={{ display: 'flex', gap: 8, marginTop: 10, flexWrap: 'wrap' }}>
          <Btn small primary onClick={() => assign(focusSite)}>{primary === focusSite && picks.length === 1 ? 'Assigned ✓' : 'Assign as sole source'}</Btn>
          {primary && primary !== focusSite && <Btn small onClick={() => blend(focusSite)} title={`Small coordination cost (+${TUNING.blendCoordinationCost}/round)`}>Blend 70/30 with primary</Btn>}
        </div>
      )}
    </>
  );
}

export function AtlasStage() {
  const g = useGame((s) => s.game);
  const draft = useGame((s) => s.draft);
  const go = useGame((s) => s.go);
  const draftCost = useGame((s) => s.draftCost);
  const h = useHuman();
  if (!g) return null;
  const allSites = g.product.bom.every((b) => (draft.sites[b.mineral]?.length ?? 0) > 0);
  return (
    <div className="stage">
      <Footer>
        <BudgetAndAudit />
        <span className="muted" style={{ fontSize: 12.5 }}>Chain E <span className="num">{Math.round(draftE(draft, h?.revealed))}</span></span>
        <Btn primary small disabled={!allSites || draftCost() > TUNING.roundBudget} onClick={() => go('extraction')}>Strike the veins</Btn>
      </Footer>
      <Panel chapter="V · The Site Atlas" title="Where will you open the earth?">
        <SitePicker />
      </Panel>
    </div>
  );
}

// ───────── 06 · Extraction ─────────
const METHOD_COPY: Record<string, { verb: string; scene: string; sober?: boolean }> = {
  open_pit: { verb: 'Hold to charge a seismic pulse', scene: 'The island peels open in terraced rings; ore veins glow beneath.' },
  brine: { verb: 'Hold to draw the sun across the sky', scene: 'Turquoise ponds mirror the sky. As the water drops, lithium blooms into light-mist. The water does not come back.' },
  underground: { verb: 'Hold to descend and tap the vein', scene: 'A light-elevator sinks into caverns lined with geodes.' },
  hpal: { verb: 'Hold the pressure gauge steady', scene: 'Pressure vessels hiss under red skies, and coal plumes drift across the bay.' },
  recycled: { verb: 'Hold to deconstruct', scene: 'Old devices dissolve into light and re-crystallize.' },
  lab: { verb: 'Hold to grow the crystal', scene: 'Carbon settles atom by atom into a perfect lattice.' },
  artisanal: { verb: '', scene: 'Small, dim tunnels lit by flickering hand lamps. There is no mini-game here; this is not a game for the people who work it.', sober: true },
  isl: { verb: '', scene: 'Chemical-green seepage spreads through the soil. The hillside’s plants wilt into ash.', sober: true },
};

export function ExtractionStage() {
  const g = useGame((s) => s.game);
  const draft = useGame((s) => s.draft);
  const go = useGame((s) => s.go);
  const set = useGame((s) => s.set);
  const reduced = useGame((s) => s.settings.reducedMotion);
  const sites = Object.values(draft.sites).flatMap((x) => x ?? []).map((x) => SITE_BY_ID[x.siteId]);
  const [k, setK] = useState(0);
  const [charge, setCharge] = useState(0);
  const [gems, setGems] = useState(0);
  const holding = useRef(false);
  const site = sites[k];
  const copy = site ? METHOD_COPY[site.method] : undefined;
  useEffect(() => { if (site) set({ focus: site.id }); setCharge(0); setGems(0); }, [k]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (copy?.sober) { const t = setTimeout(() => setGems(Math.round(site!.grade / 10)), reduced ? 0 : 1800); return () => clearTimeout(t); }
    let raf = 0;
    const loop = () => {
      setCharge((c) => {
        const n = holding.current ? Math.min(1, c + 0.02) : Math.max(0, c - 0.03);
        if (n >= 1 && holding.current) {
          holding.current = false;
          const count = Math.round(site!.grade / 10);
          for (let i = 0; i < count; i++) setTimeout(() => { setGems((x) => x + 1); audio.chime(0.7 + i * 0.08); }, i * 90);
          return 0;
        }
        return n;
      });
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [k, copy?.sober]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!g || !site || !copy) return null;
  const E = ethicsOf(site.risk);
  const done = gems > 0;
  return (
    <div className="stage">
      <div className="glass" style={{ position: 'absolute', left: '50%', bottom: 60, transform: 'translateX(-50%)', width: 640, padding: 24, textAlign: 'center' }}>
        <div className="italiana" style={{ fontSize: 12, color: 'var(--gilt)' }}>VI · Extraction · {k + 1} / {sites.length}</div>
        <div className="hero" style={{ fontSize: 26, fontStyle: 'italic' }}>{site.name}</div>
        <p className="narr" style={{ fontSize: 17, color: copy.sober ? 'var(--muted)' : undefined }}>{copy.scene}</p>
        {E >= 70 && !copy.sober && <p className="muted" style={{ fontSize: 13 }}>Restored green terraces, worker safety lights and a community water monitor stand at the edge of the pit.</p>}
        {E < 40 && !copy.sober && <p style={{ fontSize: 13, color: 'var(--ember)' }}>Smoke hangs low. The safety lights are off.</p>}
        {!copy.sober && !done && (
          <button
            className="btn primary"
            onPointerDown={() => (holding.current = true)} onPointerUp={() => (holding.current = false)} onPointerLeave={() => (holding.current = false)}
            onKeyDown={(e) => { if (e.key === ' ' || e.key === 'Enter') holding.current = true; }} onKeyUp={() => (holding.current = false)}
            style={{ width: 320, background: `linear-gradient(90deg, rgba(60,242,214,.35) ${charge * 100}%, rgba(7,7,11,.5) ${charge * 100}%)` }}
          >
            {copy.verb}
          </button>
        )}
        <div style={{ display: 'flex', justifyContent: 'center', gap: 6, minHeight: 40, marginTop: 14, flexWrap: 'wrap' }} aria-live="polite">
          {Array.from({ length: gems }).map((_, i) => (
            <span key={i} style={{ animation: 'rise .4s ease both' }}><Crystal mineral={site.mineral} size={18} /></span>
          ))}
        </div>
        {done && <div className="num" style={{ color: 'var(--gilt)' }}>Yield · {gems} / 10</div>}
        <div style={{ display: 'flex', gap: 10, justifyContent: 'center', marginTop: 12 }}>
          <Btn small onClick={() => go('refinery')}>Skip scenes</Btn>
          <Btn small primary disabled={!done} onClick={() => (k + 1 < sites.length ? setK(k + 1) : go('refinery'))}>{k + 1 < sites.length ? 'Next site' : 'To the Refinery'}</Btn>
        </div>
      </div>
    </div>
  );
}

// ───────── 07 · Refinery ─────────
function RefinerPicker() {
  const g = useGame((s) => s.game);
  const draft = useGame((s) => s.draft);
  const focus = useGame((s) => s.focus);
  const set = useGame((s) => s.set);
  const [m, setM] = useState<Mineral | undefined>(g?.product.bom[0].mineral);
  if (!g || !m) return null;
  const chosen = draft.refiners[m];
  const f = focus && PROCESSOR_BY_ID[focus]?.kind === 'refiner' ? focus : chosen;
  return (
    <>
      <div className="tabs">
        {g.product.bom.map(({ mineral }) => (
          <button key={mineral} className={`tab ${mineral === m ? 'active' : ''}`} onClick={() => { setM(mineral); set({ focus: draft.refiners[mineral] }); }}>
            <span className="dot" style={{ background: draft.refiners[mineral] ? 'var(--veyra-teal)' : 'rgba(234,248,255,.2)' }} />{MINERAL_LABEL[mineral]}
          </button>
        ))}
      </div>
      <p className="muted" style={{ fontSize: 13 }}>China dominates processing for most critical minerals. That makes it the cheap, fast choice, and it carries export-control exposure.</p>
      <div style={{ display: 'grid', gap: 8 }}>
        {refinersFor(m).map((r) => <OptionRow key={r.id} id={r.id} selected={chosen === r.id} onClick={() => set({ focus: r.id })} />)}
      </div>
      <Divider label="Refiner dossier" />
      <Dossier id={f} />
      {f && PROCESSOR_BY_ID[f] && (
        <div style={{ display: 'flex', gap: 8, marginTop: 10, flexWrap: 'wrap' }}>
          <Btn small primary onClick={() => setDraft((c) => { c.refiners[m] = f; })}>Refine {MINERAL_LABEL[m]} here</Btn>
          <Btn small onClick={() => setDraft((c) => { for (const b of g.product.bom) if (refinersFor(b.mineral).some((x) => x.id === f)) c.refiners[b.mineral] = f; })}>Use for every eligible stream</Btn>
        </div>
      )}
    </>
  );
}

export function RefineryStage() {
  const g = useGame((s) => s.game);
  const draft = useGame((s) => s.draft);
  const go = useGame((s) => s.go);
  const draftCost = useGame((s) => s.draftCost);
  if (!g) return null;
  const ok = g.product.bom.every((b) => draft.refiners[b.mineral]);
  return (
    <div className="stage">
      <Footer><BudgetAndAudit /><Btn primary small disabled={!ok || draftCost() > TUNING.roundBudget} onClick={() => go('forge')}>To the Forge</Btn></Footer>
      <Panel chapter="VII · The Refinery" title="Who purifies the ore?"><RefinerPicker /></Panel>
    </div>
  );
}

// ───────── 08 · Forge ─────────
function ForgePicker() {
  const draft = useGame((s) => s.draft);
  const focus = useGame((s) => s.focus);
  const set = useGame((s) => s.set);
  const f = focus && PROCESSOR_BY_ID[focus]?.kind === 'forge' ? focus : draft.forge || undefined;
  return (
    <>
      <div style={{ display: 'grid', gap: 8 }}>
        {FORGES.map((r) => <OptionRow key={r.id} id={r.id} selected={draft.forge === r.id} onClick={() => { set({ focus: r.id }); setDraft((c) => { c.forge = r.id; }); }} />)}
      </div>
      <Divider label="Forge dossier" />
      <Dossier id={f} />
    </>
  );
}

export function ForgeStage() {
  const draft = useGame((s) => s.draft);
  const go = useGame((s) => s.go);
  const draftCost = useGame((s) => s.draftCost);
  return (
    <div className="stage">
      <Footer><BudgetAndAudit /><Btn primary small disabled={!draft.forge || draftCost() > TUNING.roundBudget} onClick={() => go('passage')}>To the Passage</Btn></Footer>
      <Panel chapter="VIII · The Forge" title="Where are the halos lit?"><ForgePicker /></Panel>
    </div>
  );
}

// ───────── 09 · Passage ─────────
function PassagePicker() {
  const draft = useGame((s) => s.draft);
  const focus = useGame((s) => s.focus);
  const set = useGame((s) => s.set);
  const h = useHuman();
  return (
    <>
      <div className="italiana" style={{ fontSize: 12 }}>Carrier</div>
      <div style={{ display: 'grid', gap: 8, margin: '8px 0 14px' }}>
        {CARRIERS.map((r) => <OptionRow key={r.id} id={r.id} selected={draft.carrier === r.id} onClick={() => { set({ focus: r.id }); setDraft((c) => { c.carrier = r.id; }); }} />)}
      </div>
      <div className="italiana" style={{ fontSize: 12 }}>Route</div>
      <div style={{ display: 'grid', gap: 8, margin: '8px 0' }}>
        {ROUTES.map((r) => <OptionRow key={r.id} id={r.id} selected={draft.route === r.id} onClick={() => { set({ focus: r.id }); setDraft((c) => { c.route = r.id; }); }} />)}
      </div>
      {h?.envoy === 'leviathan_pilot' && <p className="chip aurora">Leviathan Pilot: −15% shipping risk on every route</p>}
      <Divider label="Passage dossier" />
      <Dossier id={focus && (PROCESSOR_BY_ID[focus]?.kind === 'carrier' || ROUTE_BY_ID[focus]) ? focus : draft.route || undefined} />
    </>
  );
}

export function PassageStage() {
  const draft = useGame((s) => s.draft);
  const go = useGame((s) => s.go);
  const draftCost = useGame((s) => s.draftCost);
  return (
    <div className="stage">
      <Footer><BudgetAndAudit /><Btn primary small disabled={!draft.carrier || !draft.route || draftCost() > TUNING.roundBudget} onClick={() => go('market')}>Set sail for market</Btn></Footer>
      <Panel chapter="IX · The Passage" title="Which seas carry it?"><PassagePicker /></Panel>
    </div>
  );
}

// ───────── Rounds 2–5 · Adjust ─────────
export function AdjustStage() {
  const g = useGame((s) => s.game);
  const draft = useGame((s) => s.draft);
  const go = useGame((s) => s.go);
  const draftCost = useGame((s) => s.draftCost);
  const set = useGame((s) => s.set);
  const h = useHuman();
  const [tab, setTab] = useState<'sites' | 'refiners' | 'forge' | 'passage'>('sites');
  useEffect(() => { useGame.getState().say('adjust'); }, []);
  if (!g || !h) return null;
  const changed = diffSlots(h.chain, draft, g.product);
  const oracle = h.envoy === 'glass_oracle' ? peekNextCategory(g) : undefined;
  const complete = isChainComplete(draft, g.product);
  return (
    <div className="stage">
      <Footer>
        <BudgetAndAudit />
        <span className="muted" style={{ fontSize: 12.5 }}>{changed.length} switch{changed.length === 1 ? '' : 'es'} · <span className="num">−{changed.length * TUNING.switchCost}</span></span>
        <Btn small onClick={() => set({ draft: cloneChain(h.chain) })} disabled={!changed.length}>Hold</Btn>
        <Btn primary small disabled={!complete || draftCost() > TUNING.roundBudget} onClick={() => go('market')}>Commit round {g.round}</Btn>
      </Footer>
      <Panel chapter={`Round ${g.round} of ${g.config.rounds} · Adjust`} title="Switch, diversify, audit or hold">
        {oracle && <p className="chip violet" style={{ marginBottom: 10 }}>Glass Oracle: the next card is a {oracle} event</p>}
        <div className="tabs" style={{ marginBottom: 12 }}>
          {(['sites', 'refiners', 'forge', 'passage'] as const).map((t) => <button key={t} className={`tab ${tab === t ? 'active' : ''}`} onClick={() => setTab(t)}>{t}</button>)}
        </div>
        {tab === 'sites' && <SitePicker />}
        {tab === 'refiners' && <RefinerPicker />}
        {tab === 'forge' && <ForgePicker />}
        {tab === 'passage' && <PassagePicker />}
      </Panel>
    </div>
  );
}
