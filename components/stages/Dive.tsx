'use client';
// The full-screen visit. Clicking a place flies the camera down to the globe's surface, then this scene opens:
// a layered, parallax 3D view of the place with a different hands-on process for each kind of supplier.
//   Mine      → a prospecting trip: dig a test sample, talk to locals, check the land, then sign a deal.
//   Refinery  → a guided plant tour (three stops), then choose your contract terms and watch the plant change.
//   Factory   → walk the factory floor, then build here.
//   Ship      → inspect the ship (tracking beacon, crew, fuel), then hire it.
import { useEffect, useMemo, useRef, useState } from 'react';
import { money } from '@/engine/crises';
import { PROCESSOR_BY_ID, refinersFor } from '@/engine/data/processors';
import { MINERAL_LABEL } from '@/engine/data/products';
import { SITE_BY_ID } from '@/engine/data/sites';
import { cloneChain } from '@/engine/game';
import { addRisk, clamp, ethicsOf } from '@/engine/risk';
import { REFINER_TERMS } from '@/engine/scoring';
import type { Chain, Mineral, RefinerTerms, RiskAxis, RiskVector } from '@/engine/types';
import { audio } from '@/lib/audio';
import { useGame, type DiveKind } from '@/lib/store';
import { EnvoyFigure, useAdvice } from '../ui/Companion';
import { RiskSentence, Score, roundPrice } from '../ui/Guide';
import { Vista, vistaFor, type VistaSpec } from '../vista/Vista';
import { Crystal } from './Intro';
import { info } from './info';

function setDraft(mut: (c: Chain) => void) {
  const { draft, set } = useGame.getState();
  const c = cloneChain(draft);
  mut(c);
  set({ draft: c });
}

const KIND_WORD: Record<DiveKind, string> = { mine: 'Mine', refinery: 'Refinery', factory: 'Factory', ship: 'Shipping company' };

const MINE_HOW: Record<string, { how: string; verb: string; sober?: boolean }> = {
  open_pit: { how: 'An open-pit mine: a huge stepped hole dug from the surface. Cheap at scale, hard on the land.', verb: 'Hold to blast a test hole' },
  brine: { how: 'Salty water is pumped from underground into ponds and dried in the sun until lithium is left. It uses a lot of water in a desert.', verb: 'Hold to dry a test pond' },
  underground: { how: 'Tunnels follow the ore deep underground. Less damage on the surface, more danger for miners.', verb: 'Hold to drill a test tunnel' },
  hpal: { how: 'Ore is cooked in acid under heat and pressure, often powered by coal. Fast and cheap, but polluting.', verb: 'Hold to cook a test batch' },
  recycled: { how: 'Old batteries and electronics are taken apart and their metals recovered. No new hole in the ground.', verb: 'Hold to break down old devices' },
  lab: { how: 'The material is grown in a lab, atom by atom. Clean, but it uses a lot of electricity.', verb: 'Hold to grow a test crystal' },
  artisanal: { how: 'Small hand-dug tunnels, often with no safety gear, sometimes dug by children.', verb: '', sober: true },
  isl: { how: 'Chemicals are pumped into the hillside to dissolve the ore. They leak into soil and rivers.', verb: '', sober: true },
};

function riskOf(id: string, revealed: boolean, terms?: RefinerTerms): RiskVector {
  const i = info(id)!;
  let r = revealed ? addRisk(i.risk, i.hidden) : { ...i.risk };
  if (terms) { r = { ...r }; for (const [a, d] of Object.entries(REFINER_TERMS[terms].risk) as [RiskAxis, number][]) r[a] = clamp(r[a] + d); }
  return r;
}

// ───────── the 3D scene ─────────
function Scene3D({ spec, E }: { spec: VistaSpec; E: number }) {
  const stage = useRef<HTMLDivElement>(null);
  const reduced = useGame((s) => s.settings.reducedMotion);
  useEffect(() => {
    if (reduced) return;
    const onMove = (e: PointerEvent) => {
      const x = e.clientX / window.innerWidth - 0.5, y = e.clientY / window.innerHeight - 0.5;
      if (stage.current) stage.current.style.transform = `rotateY(${x * 6}deg) rotateX(${-y * 4}deg)`;
    };
    window.addEventListener('pointermove', onMove);
    return () => window.removeEventListener('pointermove', onMove);
  }, [reduced]);
  const dust = useMemo(() => Array.from({ length: 26 }, (_, i) => ({ l: (i * 37) % 100, t: 30 + ((i * 53) % 70), d: (i % 7) * 0.9, s: 2 + (i % 4) })), []);
  return (
    <div className="dive-persp">
      <div className="dive-dolly">
        <div className="dive-stage" ref={stage}>
          <div className="dive-layer" style={{ transform: 'translateZ(-260px) scale(1.29)' }}><Vista spec={spec} E={E} fill part="back" label={false} /></div>
          <div className="dive-layer" style={{ transform: 'translateZ(-110px) scale(1.122)' }}><Vista spec={spec} E={E} fill part="mid" label={false} /></div>
          <div className="dive-layer" style={{ transform: 'translateZ(50px) scale(.945)' }}><Vista spec={spec} E={E} fill part="front" label={false} /></div>
          <div className="dive-layer" style={{ transform: 'translateZ(140px) scale(.85)', pointerEvents: 'none' }}>
            {dust.map((p, i) => <span key={i} className="dive-dust" style={{ left: `${p.l}%`, top: `${p.t}%`, width: p.s, height: p.s, animationDelay: `${-p.d}s` }} />)}
          </div>
        </div>
      </div>
      <div className="dive-vignette" />
    </div>
  );
}

// ───────── shared bits ─────────
function Tip({ id }: { id: string }) {
  const envoyId = useGame((s) => s.envoy);
  const envoy = useGame((s) => s.game?.players.find((p) => p.id === 'human'))?.envoy ?? envoyId;
  const adv = useAdvice(id);
  const { ENVOY_BY_ID } = require('@/engine/data/envoys') as typeof import('@/engine/data/envoys'); // eslint-disable-line @typescript-eslint/no-require-imports
  const e = envoy ? ENVOY_BY_ID[envoy] : undefined;
  if (!e || !adv) return null;
  const text = adv.hitSize || adv.tip || adv.price;
  return (
    <div style={{ display: 'flex', gap: 10, alignItems: 'center', padding: '10px 12px', borderRadius: 14, background: 'rgba(7,6,26,.55)', border: `1px solid ${e.color}66`, margin: '12px 0' }}>
      <EnvoyFigure envoy={e} size={58} />
      <div style={{ fontSize: 15.5, lineHeight: 1.4 }}><b style={{ color: e.color }}>{e.name.replace('The ', '')}:</b> {text}</div>
    </div>
  );
}

function Hidden({ id }: { id: string }) {
  const revealed = !!useGame((s) => s.game?.players.find((p) => p.id === 'human'))?.revealed.has(id);
  const i = info(id);
  if (revealed && i?.hidden) return <p className="chip violet" style={{ fontSize: 14 }}>A supplier check found hidden problems further down this supply chain. They are included above.</p>;
  if (revealed) return <p style={{ fontSize: 14, color: 'var(--veyra-teal)' }}>✓ Checked: nothing hidden further down the chain.</p>;
  return <p style={{ fontSize: 14.5, color: 'rgba(255,244,222,.8)' }}>We could not see where this place gets its own supplies. A <b>supplier check</b> (top of the screen, back on the map) can find hidden problems.</p>;
}

function Step({ n, title, done, children }: { n: number; title: string; done?: boolean; children: React.ReactNode }) {
  return (
    <div className="visit-step" style={{ borderColor: done ? 'rgba(60,242,214,.6)' : undefined }}>
      <div style={{ display: 'flex', gap: 10, alignItems: 'center', marginBottom: 6 }}>
        <span className="step-num" style={{ background: done ? 'var(--veyra-teal)' : undefined }}>{done ? '✓' : n}</span>
        <b style={{ fontSize: 19 }}>{title}</b>
      </div>
      {children}
    </div>
  );
}

// ───────── Mine: prospecting trip ─────────
function MineVisit({ id }: { id: string }) {
  const site = SITE_BY_ID[id];
  const draft = useGame((s) => s.draft);
  const closeDive = useGame((s) => s.closeDive);
  const set = useGame((s) => s.set);
  const g = useGame((s) => s.game);
  const h = g?.players.find((p) => p.id === 'human');
  const how = MINE_HOW[site.method] ?? MINE_HOW.open_pit;
  const [charge, setCharge] = useState(0);
  const [gems, setGems] = useState(how.sober ? Math.round(site.grade / 10) : 0);
  const [talked, setTalked] = useState(false);
  const [looked, setLooked] = useState(false);
  const [signed, setSigned] = useState(false);
  const hold = useRef(false);
  useEffect(() => {
    if (how.sober) return;
    let raf = 0, c = 0;
    const loop = () => {
      c = hold.current ? Math.min(1, c + 0.02) : Math.max(0, c - 0.04);
      if (c >= 1 && hold.current) {
        hold.current = false; c = 0; audio.thud();
        const n = Math.round(site.grade / 10);
        for (let i = 0; i < n; i++) setTimeout(() => { setGems((x) => Math.max(x, i + 1)); audio.chime(0.7 + i * 0.08); }, 200 + i * 90);
      } else audio.drill(c);
      setCharge(c);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => { cancelAnimationFrame(raf); audio.drill(0); };
  }, [id, how.sober, site.grade]);
  const risk = riskOf(id, !!h?.revealed.has(id));
  const picks = draft.sites[site.mineral] ?? [];
  const current = picks.slice().sort((a, b) => b.share - a.share)[0]?.siteId;
  const assayer = h?.envoy === 'assayer';
  const quality = site.grade >= 85 ? 'High-quality ore' : site.grade >= 70 ? 'Medium-quality ore' : 'Low-quality ore';
  const sign = (blend: boolean) => {
    setDraft((c) => { c.sites[site.mineral] = blend && current && current !== id ? [{ siteId: current, share: 0.7 }, { siteId: id, share: 0.3 }] : [{ siteId: id, share: 1 }]; });
    setSigned(true); audio.chord(ethicsOf(risk) >= 60);
    const after = useGame.getState().draft;
    const next = g?.product.bom.find((b) => !(after.sites[b.mineral]?.length));
    setTimeout(() => { closeDive(); if (next) set({ atlasMineral: next.mineral, focus: undefined }); }, 1300);
  };
  return (
    <>
      <h3 className="hero" style={{ fontSize: 26, margin: '0 0 4px' }}>Your prospecting trip</h3>
      <p style={{ fontSize: 16, margin: '0 0 10px' }}>Do the three checks, then decide. You are buying <b>{MINERAL_LABEL[site.mineral]}</b> here.</p>
      <Step n={1} title="Dig a test sample" done={gems > 0}>
        <p style={{ fontSize: 15.5, margin: '0 0 8px' }}>{how.how}</p>
        {how.sober ? <p style={{ fontSize: 15, color: 'rgba(255,244,222,.75)' }}>No mini-game here. This is real, dangerous work for the people who do it.</p> : gems === 0 && (
          <button className="btn primary" style={{ width: '100%', background: `linear-gradient(90deg, rgba(60,242,214,.55) ${charge * 100}%, rgba(7,7,11,.5) ${charge * 100}%)` }}
            onPointerDown={() => (hold.current = true)} onPointerUp={() => (hold.current = false)} onPointerLeave={() => (hold.current = false)}
            onKeyDown={(e) => { if (e.key === ' ' || e.key === 'Enter') hold.current = true; }} onKeyUp={() => (hold.current = false)}>
            {charge > 0.02 ? `Digging… ${Math.round(charge * 100)}%` : `${how.verb} (press and hold)`}
          </button>
        )}
        {gems > 0 && (
          <div>
            <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>{Array.from({ length: gems }).map((_, i) => <span key={i} style={{ animation: 'rise .4s ease both' }}><Crystal mineral={site.mineral} size={18} /></span>)}</div>
            <p style={{ fontSize: 15.5, margin: '6px 0 0' }}><b>{quality}{assayer ? ` (grade ${site.grade})` : ''}.</b> Better ore means more products from every ton you buy.</p>
          </div>
        )}
      </Step>
      <Step n={2} title="Talk to the people who live and work here" done={talked}>
        {!talked ? <button className="btn" onClick={() => { setTalked(true); audio.chime(0.9); }}>Go and talk to them</button> : <>
          <RiskSentence axis="LAB" risk={risk} /><RiskSentence axis="CON" risk={risk} /><RiskSentence axis="GOV" risk={risk} />
        </>}
      </Step>
      <Step n={3} title="Look at the land and water" done={looked}>
        {!looked ? <button className="btn" onClick={() => { setLooked(true); audio.chime(1); }}>Walk down to the river</button> : <>
          <RiskSentence axis="ENV" risk={risk} /><RiskSentence axis="SAN" risk={risk} /><Hidden id={id} />
        </>}
      </Step>
      <Tip id={id} />
      <div className="visit-decide">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
          <span style={{ fontSize: 16 }}>Price: <b className="num" style={{ color: 'var(--gilt)' }}>{money(roundPrice(id))}</b> a round</span>
          <Score E={ethicsOf(risk)} />
        </div>
        {signed ? <div style={{ fontSize: 22, fontWeight: 800, color: 'var(--veyra-teal)', textAlign: 'center' }}>✓ Deal signed! Heading back…</div> : <>
          <button className="btn primary" style={{ width: '100%' }} onClick={() => sign(false)}>{current === id && picks.length === 1 ? 'Already buying here ✓' : 'Sign a deal with this mine'}</button>
          {current && current !== id && <button className="btn" style={{ width: '100%', marginTop: 8 }} onClick={() => sign(true)}>Split it: 70% from {SITE_BY_ID[current].name}, 30% from here</button>}
          {current && current !== id && <p style={{ fontSize: 13.5, margin: '6px 0 0', color: 'rgba(255,244,222,.75)' }}>Splitting costs a little more, but one problem can’t stop all your {MINERAL_LABEL[site.mineral]}.</p>}
        </>}
      </div>
    </>
  );
}

// ───────── Refinery: guided tour, then contract ─────────
const TOUR: { title: string; say: string; axes: RiskAxis[] }[] = [
  { title: 'The furnace hall', say: 'This is where the raw mineral is melted and purified. Look at what powers it.', axes: ['ENV'] },
  { title: 'The workers’ floor', say: 'Hundreds of people work in shifts here. Watch how they are treated.', axes: ['LAB', 'GOV'] },
  { title: 'The export office', say: 'Finished metal leaves from here. Can the government stop it leaving?', axes: ['SAN', 'CHK'] },
];

function RefineryVisit({ id, onTerms }: { id: string; onTerms: (t: RefinerTerms) => void }) {
  const p = PROCESSOR_BY_ID[id];
  const g = useGame((s) => s.game);
  const draft = useGame((s) => s.draft);
  const mineral = useGame((s) => s.atlasMineral) as Mineral;
  const closeDive = useGame((s) => s.closeDive);
  const set = useGame((s) => s.set);
  const h = g?.players.find((x) => x.id === 'human');
  const [stop, setStop] = useState(0);
  const [terms, setTerms] = useState<RefinerTerms>(draft.refiners[mineral] === id ? draft.terms?.[mineral] ?? 'standard' : 'standard');
  const [also, setAlso] = useState(true);
  const [signed, setSigned] = useState(false);
  useEffect(() => onTerms(terms), [terms, onTerms]);
  const toured = stop >= TOUR.length;
  const base = riskOf(id, !!h?.revealed.has(id));
  const others = g ? g.product.bom.map((b) => b.mineral).filter((m) => m !== mineral && refinersFor(m).some((r) => r.id === id)) : [];
  const power = base.ENV >= 60 ? 'mostly coal' : base.ENV >= 35 ? 'a mix of coal and clean power' : 'mostly clean power (water, wind or sun)';
  const sign = () => {
    setDraft((c) => {
      c.terms = c.terms ?? {};
      for (const m of [mineral, ...(also ? others : [])]) { c.refiners[m] = id; c.terms[m] = terms; }
    });
    setSigned(true); audio.chord(terms !== 'cheap');
    const after = useGame.getState().draft;
    const next = g?.product.bom.find((b) => !after.refiners[b.mineral]);
    setTimeout(() => { closeDive(); if (next) set({ atlasMineral: next.mineral, focus: undefined }); }, 1300);
  };
  return (
    <>
      <h3 className="hero" style={{ fontSize: 26, margin: '0 0 4px' }}>Plant tour</h3>
      <p style={{ fontSize: 16, margin: '0 0 10px' }}>The manager walks you through three stops. Then you agree the contract for refining <b>{MINERAL_LABEL[mineral]}</b>.</p>
      <div className="tour-path">
        {TOUR.map((t, i) => <div key={t.title} className={`tour-stop ${i < stop ? 'done' : i === stop ? 'here' : ''}`}><span>{i < stop ? '✓' : i + 1}</span>{t.title}</div>)}
      </div>
      {!toured && (
        <div className="visit-step">
          <b style={{ fontSize: 20 }}>Stop {stop + 1}: {TOUR[stop].title}</b>
          <p style={{ fontSize: 16, margin: '6px 0' }}>{TOUR[stop].say}</p>
          {stop === 0 && <p style={{ fontSize: 16.5 }}>⚡ It runs on <b>{power}</b>. It works at <b>{p.speed}</b> speed.</p>}
          {TOUR[stop].axes.map((a) => <RiskSentence key={a} axis={a} risk={base} />)}
          <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
            <button className="btn primary" onClick={() => { setStop(stop + 1); audio.chime(0.9 + stop * 0.1); }}>{stop + 1 < TOUR.length ? 'Next stop →' : 'Finish the tour →'}</button>
            <button className="btn" onClick={() => setStop(TOUR.length)}>Skip the tour</button>
          </div>
        </div>
      )}
      {toured && (
        <div className="visit-step">
          <b style={{ fontSize: 20 }}>Choose your contract</b>
          <p style={{ fontSize: 15, margin: '4px 0 8px' }}>Watch the plant behind you change as you pick.</p>
          {(['cheap', 'standard', 'clean'] as RefinerTerms[]).map((t) => {
            const r = riskOf(id, !!h?.revealed.has(id), t);
            return (
              <button key={t} className={`option ${terms === t ? 'selected' : ''}`} style={{ display: 'block', width: '100%', textAlign: 'left', marginBottom: 8, padding: '10px 14px' }} onClick={() => { setTerms(t); audio.chime(t === 'clean' ? 1.3 : t === 'cheap' ? 0.6 : 1); }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <b style={{ fontSize: 18 }}>{REFINER_TERMS[t].name}</b>
                  <span style={{ display: 'flex', gap: 10, alignItems: 'center' }}><span className="num" style={{ color: 'var(--gilt)' }}>{money(roundPrice(id, mineral, t))}</span><Score E={ethicsOf(r)} size="sm" /></span>
                </div>
                <div style={{ fontSize: 14.5, marginTop: 4 }}>{REFINER_TERMS[t].plain}</div>
              </button>
            );
          })}
          <Hidden id={id} />
        </div>
      )}
      <Tip id={id} />
      <div className="visit-decide">
        {signed ? <div style={{ fontSize: 22, fontWeight: 800, color: 'var(--veyra-teal)', textAlign: 'center' }}>✓ Contract signed! Heading back…</div> : <>
          {others.length > 0 && (
            <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 15.5, marginBottom: 10, cursor: 'pointer' }}>
              <input type="checkbox" checked={also} onChange={(e) => setAlso(e.target.checked)} style={{ width: 20, height: 20 }} />
              Also refine {others.map((m) => MINERAL_LABEL[m]).join(' and ')} here (same contract)
            </label>
          )}
          <button className="btn primary" style={{ width: '100%' }} disabled={!toured} onClick={sign}>{toured ? `Sign the ${REFINER_TERMS[terms].name.toLowerCase()}` : 'Finish the tour to sign'}</button>
        </>}
      </div>
    </>
  );
}

// ───────── Factory: walk the floor ─────────
function FactoryVisit({ id }: { id: string }) {
  const p = PROCESSOR_BY_ID[id];
  const draft = useGame((s) => s.draft);
  const closeDive = useGame((s) => s.closeDive);
  const h = useGame((s) => s.game?.players.find((x) => x.id === 'human'));
  const [signed, setSigned] = useState(false);
  const risk = riskOf(id, !!h?.revealed.has(id));
  return (
    <>
      <h3 className="hero" style={{ fontSize: 26, margin: '0 0 4px' }}>Walk the factory floor</h3>
      <p style={{ fontSize: 16, margin: '0 0 10px' }}>This is where your product is put together. {p.archetype} in {p.location}. Builds at <b>{p.speed}</b> speed.</p>
      <div className="visit-step">
        <RiskSentence axis="LAB" risk={risk} /><RiskSentence axis="ENV" risk={risk} /><RiskSentence axis="GOV" risk={risk} /><RiskSentence axis="SAN" risk={risk} />
        <Hidden id={id} />
      </div>
      <Tip id={id} />
      <div className="visit-decide">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
          <span style={{ fontSize: 16 }}>Price: <b className="num" style={{ color: 'var(--gilt)' }}>{money(roundPrice(id))}</b> a round</span>
          <Score E={ethicsOf(risk)} />
        </div>
        {signed ? <div style={{ fontSize: 22, fontWeight: 800, color: 'var(--veyra-teal)', textAlign: 'center' }}>✓ Factory booked! Heading back…</div>
          : <button className="btn primary" style={{ width: '100%' }} onClick={() => { setDraft((c) => { c.forge = id; }); setSigned(true); audio.chord(ethicsOf(risk) >= 60); setTimeout(closeDive, 1300); }}>{draft.forge === id ? 'Already building here ✓' : 'Build my product here'}</button>}
      </div>
    </>
  );
}

// ───────── Ship: inspect, then hire ─────────
const CHECKS: { q: string; axis: RiskAxis; good: string; bad: string }[] = [
  { q: 'Is the ship’s tracking beacon switched on?', axis: 'SAN', good: 'Yes. Anyone can see where this ship goes.', bad: 'No. The ship switches off its tracking to hide where it has been. Navies seize ships like this.' },
  { q: 'How is the crew treated?', axis: 'LAB', good: 'Fair pay, proper rest and contracts.', bad: 'Crews are stuck on board for months with unpaid wages.' },
  { q: 'What fuel does it burn?', axis: 'ENV', good: 'Cleaner fuel: much less pollution.', bad: 'Cheap heavy oil that pollutes the sea and air.' },
];
function ShipVisit({ id }: { id: string }) {
  const p = PROCESSOR_BY_ID[id];
  const draft = useGame((s) => s.draft);
  const closeDive = useGame((s) => s.closeDive);
  const h = useGame((s) => s.game?.players.find((x) => x.id === 'human'));
  const [seen, setSeen] = useState<number[]>([]);
  const [signed, setSigned] = useState(false);
  const risk = riskOf(id, !!h?.revealed.has(id));
  return (
    <>
      <h3 className="hero" style={{ fontSize: 26, margin: '0 0 4px' }}>Inspect the ship</h3>
      <p style={{ fontSize: 16, margin: '0 0 10px' }}>{p.brand} is a {p.archetype.toLowerCase()}. Climb aboard and ask three questions.</p>
      {CHECKS.map((c, i) => {
        const open = seen.includes(i);
        const bad = risk[c.axis] >= 45;
        return (
          <div key={c.q} className="visit-step" style={{ borderColor: open ? (bad ? 'rgba(255,106,85,.6)' : 'rgba(60,242,214,.6)') : undefined }}>
            <b style={{ fontSize: 17.5 }}>{c.q}</b>
            {open ? <p style={{ fontSize: 16, margin: '6px 0 0', color: bad ? '#FFB3A6' : '#B8FFF2' }}>{bad ? '✕ ' + c.bad : '✓ ' + c.good}</p>
              : <div><button className="btn" style={{ marginTop: 6 }} onClick={() => { setSeen([...seen, i]); audio.chime(0.8 + i * 0.15); }}>Check</button></div>}
          </div>
        );
      })}
      <Tip id={id} />
      <div className="visit-decide">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
          <span style={{ fontSize: 16 }}>Price: <b className="num" style={{ color: 'var(--gilt)' }}>{money(roundPrice(id))}</b> a round</span>
          <Score E={ethicsOf(risk)} />
        </div>
        {signed ? <div style={{ fontSize: 22, fontWeight: 800, color: 'var(--veyra-teal)', textAlign: 'center' }}>✓ Ship hired! Now pick a sea route…</div>
          : <button className="btn primary" style={{ width: '100%' }} onClick={() => { setDraft((c) => { c.carrier = id; }); setSigned(true); audio.chord(ethicsOf(risk) >= 60); setTimeout(closeDive, 1300); }}>{draft.carrier === id ? 'Already hired ✓' : 'Hire this shipping company'}</button>}
      </div>
    </>
  );
}

// ───────── the overlay ─────────
export function DiveOverlay() {
  const dive = useGame((s) => s.dive);
  const closeDive = useGame((s) => s.closeDive);
  const h = useGame((s) => s.game?.players.find((x) => x.id === 'human'));
  useGame((s) => s.tick);
  const [terms, setTerms] = useState<RefinerTerms>('standard');
  useEffect(() => {
    if (!dive) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') closeDive(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [dive, closeDive]);
  if (!dive) return null;
  const i = info(dive.id);
  const spec = vistaFor(dive.id);
  if (!i || !spec) return null;
  const site = SITE_BY_ID[dive.id];
  const proc = PROCESSOR_BY_ID[dive.id];
  const where = site ? `${site.country}` : proc?.location ?? '';
  const E = ethicsOf(riskOf(dive.id, !!h?.revealed.has(dive.id), dive.kind === 'refinery' ? terms : undefined));
  if (dive.phase === 'zoom') {
    return (
      <div className="dive-zoom" role="status">
        <div className="dive-zoom-label"><span className="step-chip">Flying down to</span><div className="hero" style={{ fontSize: 40 }}>{i.label}</div><div style={{ fontSize: 18 }}>{where}</div></div>
      </div>
    );
  }
  return (
    <div className="dive-wrap" role="dialog" aria-label={`Visiting ${i.label}`}>
      <Scene3D spec={spec} E={E} />
      <div className="glass dive-place">
        <span className="step-chip">{KIND_WORD[dive.kind]}{site ? ` · ${MINERAL_LABEL[site.mineral]}` : ''}</span>
        <div className="hero" style={{ fontSize: 34, margin: '6px 0 2px' }}>{i.label}</div>
        <div style={{ fontSize: 17 }}>📍 {spec.place || where}</div>
      </div>
      <div className="glass scroll dive-panel">
        {dive.kind === 'mine' && <MineVisit key={dive.id} id={dive.id} />}
        {dive.kind === 'refinery' && <RefineryVisit key={dive.id} id={dive.id} onTerms={setTerms} />}
        {dive.kind === 'factory' && <FactoryVisit key={dive.id} id={dive.id} />}
        {dive.kind === 'ship' && <ShipVisit key={dive.id} id={dive.id} />}
      </div>
      <button className="btn dive-back" onClick={closeDive}>← Back to the map</button>
    </div>
  );
}
