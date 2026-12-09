'use client';
import { useEffect, useRef, useState } from 'react';
import { CARRIERS, FORGES, PROCESSOR_BY_ID, ROUTES, ROUTE_BY_ID, refinersFor } from '@/engine/data/processors';
import { MINERAL_GLOW, MINERAL_LABEL } from '@/engine/data/products';
import { SITE_BY_ID, sitesFor } from '@/engine/data/sites';
import { cloneChain, diffSlots, peekNextCategory } from '@/engine/game';
import { addRisk, ethicsOf } from '@/engine/risk';
import { TUNING, auditCost, chainComponents, eChainOf, isChainComplete } from '@/engine/scoring';
import { type Chain, type Mineral } from '@/engine/types';
import { audio } from '@/lib/audio';
import { mineFx } from '@/lib/mineFx';
import { useGame } from '@/lib/store';
import { Btn, BudgetBar, Divider, EBadge, RiskBreakdown } from '../ui/kit';
import { Crystal } from './Intro';
import { info, type Info } from './info';
import { Companion, NextCTA } from '../ui/Companion';
import { AuditButton } from '../ui/AuditModal';
import { money } from '@/engine/crises';
import { Vista, vistaFor } from '../vista/Vista';

// ───────── shared ─────────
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
      <span style={{ fontSize: 16.5, fontWeight: 600, color: '#F3F7FA' }}>{i.label}{share !== undefined && share < 1 && <span className="chip gilt" style={{ marginLeft: 6 }}>{Math.round(share * 100)}%</span>}</span>
      <EBadge E={v.E} hidden={v.hiddenShown} />
      <span style={{ fontSize: 14, color: 'rgba(234,248,255,.82)' }}>{i.sub}{i.volatile && ' · ⟳'}</span>
      <span className="num" style={{ fontSize: 14, textAlign: 'right', color: 'rgba(234,248,255,.85)' }}>cost {i.cost}{grade && ` · grade ${grade}`}</span>
    </button>
  );
}

function Dossier({ id }: { id?: string }) {
  const h = useHuman();
  const g = useGame((s) => s.game);
  const carto = useGame((s) => s.cartoUsedRound);
  if (!id) return <p className="muted narr" style={{ fontSize: 18 }}>Select an option to read its dossier.</p>;
  const i = info(id);
  if (!i) return null;
  const revealed = !!h?.revealed.has(id);
  const v = visible(i, revealed);
  const canCarto = h?.envoy === 'cartographer' && !revealed && g && carto !== g.round;
  return (
    <div>
      <div className="hero" style={{ fontSize: 26, fontStyle: 'italic' }}>{i.label}</div>
      {vistaFor(id) && <div style={{ margin: '10px 0 4px' }}><Vista key={id} spec={vistaFor(id)!} E={v.E} /></div>}
      <RiskBreakdown risk={i.risk} hidden={revealed ? i.hidden : undefined} E={v.E} />
      <p className="narr" style={{ fontSize: 18, lineHeight: 1.55, margin: '8px 0', color: '#F3F7FA' }}>{i.text}</p>
      {revealed && i.hidden && <p className="chip violet">Violet smoke: hidden subtier risk revealed</p>}
      {!revealed && <p style={{ fontSize: 14.5, color: 'rgba(234,248,255,.78)' }}>Subtier: unaudited. A Traceability Audit reveals what lies upstream.</p>}
      {canCarto && <p style={{ fontSize: 14.5, color: 'var(--gilt)' }}>✧ Your Cartographer can reveal this option’s hidden risk (left).</p>}
      {i.sources && i.sources.length > 0 && (
        <div style={{ marginTop: 8 }}>
          {i.sources.map((s) => <div key={s.url} style={{ fontSize: 14 }}><a href={s.url} target="_blank" rel="noreferrer">{s.title}</a> <span className="muted">({s.date})</span></div>)}
        </div>
      )}
      {i.verify && !i.text.includes('verify') && <p className="muted" style={{ fontSize: 13.5 }}>Stated from general knowledge; flagged for verification.</p>}
    </div>
  );
}

function Panel({ title, chapter, children }: { title: string; chapter: string; children: React.ReactNode }) {
  return (
    <div className="glass scroll side-panel" style={{ position: 'absolute', right: 22, top: 78, bottom: 48, width: 'min(620px, 44vw)', padding: '24px 26px', animation: 'rise .7s ease both', background: 'linear-gradient(180deg, rgba(22,18,56,.88), rgba(12,10,34,.92))' }}>
      <div className="italiana" style={{ fontSize: 13, color: 'var(--gilt)' }}>{chapter}</div>
      <h2 className="hero" style={{ fontSize: 34, margin: '2px 0 12px', fontStyle: 'italic' }}>{title}</h2>
      {children}
    </div>
  );
}

function Footer({ children }: { children: React.ReactNode }) {
  return (
    <div className="glass" style={{ position: 'absolute', left: 22, top: 82, maxWidth: 'calc(100vw - min(620px, 44vw) - 66px)', padding: '10px 18px', display: 'flex', gap: 14, alignItems: 'center', flexWrap: 'wrap' }}>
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
      <AuditButton />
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
function EthicsKey() {
  return (
    <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', alignItems: 'center', marginTop: 12, padding: '10px 14px', borderRadius: 12, background: 'rgba(7,6,26,.45)', border: '1px solid var(--mist)', fontSize: 14, color: 'rgba(234,248,255,.88)' }}>
      <span><b>Ethics score</b> 0–100: higher is cleaner and worth more long-term.</span>
      <span style={{ color: 'var(--veyra-teal)' }}>✦ 60+ clean</span>
      <span style={{ color: 'var(--gilt)' }}>◇ 40–59 mixed</span>
      <span style={{ color: 'var(--ember)' }}>▲ under 40 risky</span>
    </div>
  );
}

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
    const after = useGame.getState().draft;
    const next = g.product.bom.find((b) => b.mineral !== mineral && !(after.sites[b.mineral]?.length));
    if (next) setTimeout(() => set({ atlasMineral: next.mineral, focus: undefined }), 650);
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
      <EthicsKey />
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, margin: '14px 0 8px' }}>
        <Crystal mineral={mineral} size={16} />
        <span style={{ fontSize: 15, color: 'rgba(234,248,255,.85)' }}>Pick one mine, or split between two so one problem can’t stop all your supply.</span>
      </div>
      <div style={{ display: 'grid', gap: 8 }}>
        {sitesFor(mineral).map((s) => {
          const pick = picks.find((x) => x.siteId === s.id);
          return <OptionRow key={s.id} id={s.id} selected={!!pick} share={pick?.share} onClick={() => set({ focus: s.id })} />;
        })}
      </div>
      <Divider label="About this mine" />
      <Dossier id={focusSite} />
      {focusSite && (
        <div style={{ display: 'flex', gap: 8, marginTop: 10, flexWrap: 'wrap' }}>
          <Btn small primary onClick={() => assign(focusSite)}>{primary === focusSite && picks.length === 1 ? 'Chosen ✓' : 'Buy from this mine'}</Btn>
          {primary && primary !== focusSite && <Btn small onClick={() => blend(focusSite)} title={`Small coordination cost (+${TUNING.blendCoordinationCost}/round)`}>Split 70/30 with your current mine</Btn>}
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
        <span className="muted" style={{ fontSize: 13 }}>Chain ethics <span className="num">{Object.values(draft.sites).some((x) => x?.length) ? Math.round(draftE(draft, h?.revealed)) : '—'}</span></span>
        <Btn primary small disabled={!allSites || draftCost() > TUNING.roundBudget} onClick={() => go('extraction')}>Start mining</Btn>
      </Footer>
      <Companion />
      <NextCTA ready={allSites} label={draftCost() > TUNING.roundBudget ? 'Over budget: pick a cheaper mine' : 'Start mining'} hint={`Every mineral has a mine. Your ethics score so far: ${Math.round(draftE(draft, h?.revealed))}.`} onGo={() => { if (draftCost() <= TUNING.roundBudget) go('extraction'); }} />
      <Panel chapter="Step 1 of 4 · Mines" title="Choose where each mineral is mined">
        <SitePicker />
      </Panel>
    </div>
  );
}

// ───────── 06 · Extraction ─────────
const METHOD_COPY: Record<string, { verb: string; scene: string; sober?: boolean }> = {
  open_pit: { verb: 'Hold to blast the rock', scene: 'An open-pit mine: huge terraced holes dug from the surface. Cheap at scale, hard on the land around it.' },
  brine: { verb: 'Hold to evaporate the brine', scene: 'Salty underground water is pumped into ponds and left to dry in the sun until lithium is left behind. It uses huge amounts of water in a desert.' },
  underground: { verb: 'Hold to drill the tunnel', scene: 'An underground mine: tunnels follow the ore deep below. Less surface damage, more danger for miners.' },
  hpal: { verb: 'Hold to build pressure', scene: 'Ore is cooked in acid under high heat and pressure, often powered by coal. Fast and cheap, but polluting.' },
  recycled: { verb: 'Hold to break down old devices', scene: 'Old batteries and electronics are taken apart and their metals recovered. No new mine needed.' },
  lab: { verb: 'Hold to grow the crystal', scene: 'The material is grown in a lab from raw carbon, atom by atom. Clean, but energy-hungry.' },
  artisanal: { verb: '', scene: 'Small hand-dug tunnels, often without safety gear, sometimes worked by children. There is no mini-game here: this is not a game for the people who do this work.', sober: true },
  isl: { verb: '', scene: 'Chemicals are pumped into the hillside to dissolve the ore. They leak into soil and rivers, and the plants die.', sober: true },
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
  const chargeRef = useRef(0);
  useEffect(() => {
    if (copy?.sober) { const t = setTimeout(() => setGems(Math.round(site!.grade / 10)), reduced ? 0 : 1800); return () => clearTimeout(t); }
    let raf = 0;
    chargeRef.current = 0;
    const loop = () => {
      let n = holding.current ? Math.min(1, chargeRef.current + 0.014) : Math.max(0, chargeRef.current - 0.03);
      if (n >= 1 && holding.current) {
        holding.current = false;
        n = 0;
        mineFx.burst++;
        audio.drill(0);
        audio.thud();
        const count = Math.round(site!.grade / 10);
        for (let i = 0; i < count; i++) setTimeout(() => { setGems((x) => x + 1); audio.chime(0.7 + i * 0.08); }, 250 + i * 90);
      } else audio.drill(n);
      chargeRef.current = n;
      mineFx.charge = n;
      setCharge(n);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => { cancelAnimationFrame(raf); mineFx.charge = 0; audio.drill(0); };
  }, [k, copy?.sober]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!g || !site || !copy) return null;
  const E = ethicsOf(site.risk);
  const done = gems > 0;
  return (
    <div className="stage">
      {vistaFor(site.id) && (
        <div className="glass" style={{ position: 'absolute', left: 22, top: 96, width: 'min(400px, 28vw)', padding: 10, animation: 'rise .6s ease both' }}>
          <div className="italiana" style={{ fontSize: 11.5, color: 'var(--gilt)', margin: '2px 4px 8px' }}>On the ground</div>
          <Vista key={site.id} spec={vistaFor(site.id)!} E={E} />
        </div>
      )}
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
            {charge > 0.02 ? `${copy.verb.replace(/^Hold (to )?/, '').replace(/^./, (c) => c.toUpperCase())} · ${Math.round(charge * 100)}%` : copy.verb}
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
          <Btn small primary disabled={!done} onClick={() => (k + 1 < sites.length ? setK(k + 1) : go('refinery'))}>{k + 1 < sites.length ? 'Next mine' : 'Next: refiners'}</Btn>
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
      <p style={{ fontSize: 15, color: 'rgba(234,248,255,.85)' }}>China refines most of the world’s critical minerals. That makes Chinese refiners cheap and fast, but China can block exports at any time.</p>
      <div style={{ display: 'grid', gap: 8 }}>
        {refinersFor(m).map((r) => <OptionRow key={r.id} id={r.id} selected={chosen === r.id} onClick={() => set({ focus: r.id })} />)}
      </div>
      <Divider label="About this refiner" />
      <Dossier id={f} />
      {f && PROCESSOR_BY_ID[f] && (
        <div style={{ display: 'flex', gap: 8, marginTop: 10, flexWrap: 'wrap' }}>
          <Btn small primary onClick={() => {
            setDraft((c) => { c.refiners[m] = f; });
            const after = useGame.getState().draft;
            const next = g.product.bom.find((b) => !after.refiners[b.mineral]);
            if (next) setTimeout(() => { setM(next.mineral); set({ focus: undefined }); }, 650);
          }}>{chosen === f ? 'Refining here ✓' : `Refine ${MINERAL_LABEL[m]} here`}</Btn>
          <Btn small onClick={() => setDraft((c) => { for (const b of g.product.bom) if (refinersFor(b.mineral).some((x) => x.id === f)) c.refiners[b.mineral] = f; })}>Use it for every mineral it can refine</Btn>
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
      <Footer><BudgetAndAudit /><Btn primary small disabled={!ok || draftCost() > TUNING.roundBudget} onClick={() => go('forge')}>Next: factory</Btn></Footer>
      <Companion />
      <NextCTA ready={ok} label={draftCost() > TUNING.roundBudget ? 'Over budget: pick cheaper' : 'Next: choose a factory'} hint="Every mineral has a refiner." onGo={() => { if (draftCost() <= TUNING.roundBudget) go('forge'); }} />
      <Panel chapter="Step 2 of 4 · Refiners" title="Choose who cleans and processes each mineral"><RefinerPicker /></Panel>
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
      <Divider label="About this factory" />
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
      <Footer><BudgetAndAudit /><Btn primary small disabled={!draft.forge || draftCost() > TUNING.roundBudget} onClick={() => go('passage')}>Next: shipping</Btn></Footer>
      <Companion />
      <NextCTA ready={!!draft.forge} label={draftCost() > TUNING.roundBudget ? 'Over budget: pick cheaper' : 'Next: choose shipping'} hint="Your factory is chosen." onGo={() => { if (draftCost() <= TUNING.roundBudget) go('passage'); }} />
      <Panel chapter="Step 3 of 4 · Factory" title="Choose where your product is built"><ForgePicker /></Panel>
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
      <div className="italiana" style={{ fontSize: 12 }}>Shipping company</div>
      <div style={{ display: 'grid', gap: 8, margin: '8px 0 14px' }}>
        {CARRIERS.map((r) => <OptionRow key={r.id} id={r.id} selected={draft.carrier === r.id} onClick={() => { set({ focus: r.id }); setDraft((c) => { c.carrier = r.id; }); }} />)}
      </div>
      <div className="italiana" style={{ fontSize: 12 }}>Sea route</div>
      <div style={{ display: 'grid', gap: 8, margin: '8px 0' }}>
        {ROUTES.map((r) => <OptionRow key={r.id} id={r.id} selected={draft.route === r.id} onClick={() => { set({ focus: r.id }); setDraft((c) => { c.route = r.id; }); }} />)}
      </div>
      {h?.envoy === 'leviathan_pilot' && <p className="chip aurora">Leviathan Pilot: −15% shipping risk on every route</p>}
      <Divider label="About this choice" />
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
      <Footer><BudgetAndAudit /><Btn primary small disabled={!draft.carrier || !draft.route || draftCost() > TUNING.roundBudget} onClick={() => go('preview')}>Inspect &amp; ship</Btn></Footer>
      <Companion />
      <NextCTA ready={!!draft.carrier && !!draft.route} label={draftCost() > TUNING.roundBudget ? 'Over budget: pick cheaper' : 'Inspect your product'} hint="Shipping is set. Take a look at what you built before it ships." onGo={() => { if (draftCost() <= TUNING.roundBudget) go('preview'); }} />
      <Panel chapter="Step 4 of 4 · Shipping" title="Choose a shipping company and a sea route"><PassagePicker /></Panel>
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
        <span className="muted" style={{ fontSize: 12.5 }}>{changed.length} change{changed.length === 1 ? '' : 's'} · switching costs <span className="num">{money(changed.length * TUNING.switchCost)}</span></span>
        <Btn small onClick={() => set({ draft: cloneChain(h.chain) })} disabled={!changed.length}>Undo changes</Btn>
        <Btn primary small disabled={!complete || draftCost() > TUNING.roundBudget} onClick={() => go('preview')}>Inspect & ship round {g.round}</Btn>
      </Footer>
      <Companion />
      <Panel chapter={`Round ${g.round} of ${g.config.rounds} · Adjust`} title="Change suppliers, audit them, or keep what works">
        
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
