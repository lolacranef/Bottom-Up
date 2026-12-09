'use client';
// The Envoy companion: your chosen character pops up on the left whenever you look at an option.
// It explains the option in plain language, points out the real risk, suggests better alternatives
// and offers its own special ability.
import { useEffect, useState } from 'react';
import { ENVOY_BY_ID } from '@/engine/data/envoys';
import { EVENTS } from '@/engine/data/events';
import { CARRIERS, FORGES, PROCESSOR_BY_ID, ROUTES, ROUTE_BY_ID, refinersFor } from '@/engine/data/processors';
import { SITE_BY_ID, sitesFor } from '@/engine/data/sites';
import { PLAIN } from '@/engine/crises';
import { addRisk, ethicsOf } from '@/engine/risk';
import { chainComponents, type Component } from '@/engine/scoring';
import { RISK_AXES, type Envoy, type RiskAxis } from '@/engine/types';
import { audio } from '@/lib/audio';
import { useGame } from '@/lib/store';
import { RISK_PLAIN } from './kit';
import { AuditButton } from './AuditModal';
import { Cartographer, Assayer, BrokerOfShadows, GlassOracle, Ironbloom, LanternFox, LeviathanPilot, MothSovereign } from './EnvoyArt';
import { info } from '../stages/info';

const COMPANION_W = 340;

const ART: Partial<Record<Envoy['id'], (p: { envoy: Envoy; charging: boolean }) => React.ReactElement>> = {
  cartographer: Cartographer, lantern_fox: LanternFox, glass_oracle: GlassOracle, leviathan_pilot: LeviathanPilot, ironbloom: Ironbloom,
  assayer: Assayer, moth_sovereign: MothSovereign, broker_of_shadows: BrokerOfShadows,
};

export function EnvoyFigure({ envoy, charging = false, size = 230 }: { envoy: Envoy; charging?: boolean; size?: number }) {
  const Art = ART[envoy.id];
  if (!Art) return <CartographerFigure envoy={envoy} charging={charging} size={size} />;
  return (
    <svg viewBox="0 0 260 290" width={size} height={size * (290 / 260)} className={`envoy-fig ${charging ? 'charging' : ''}`} aria-hidden>
      <Art envoy={envoy} charging={charging} />
    </svg>
  );
}

const WORRY: Record<RiskAxis, string> = {
  CON: 'Armed groups operate here. If fighting flares, supply can stop overnight, and your money may end up funding the conflict.',
  LAB: 'There are reports of forced or child labor. Customs can seize your goods and buyers may walk away.',
  ENV: 'It pollutes water and land. A disaster here means cleanup bills, lawsuits and angry customers.',
  SAN: 'It is exposed to export bans and sanctions. Shipments can get stuck, or become illegal to buy.',
  GOV: 'Corruption and sudden government decisions are common. Permits, and even ownership, can change overnight.',
  CHK: 'It relies on a narrow, contested shipping lane. One attack or blockade and your cargo is late or lost.',
};

/** Same-slot alternatives for an option. */
function alternatives(id: string): string[] {
  const s = SITE_BY_ID[id];
  if (s) return sitesFor(s.mineral).map((x) => x.id);
  const p = PROCESSOR_BY_ID[id];
  if (p?.kind === 'refiner') return Array.from(new Set((p.minerals ?? []).flatMap((m) => refinersFor(m).map((r) => r.id)).concat(PROCESSOR_BY_ID[id] ? [id] : [])));
  if (p?.kind === 'forge') return FORGES.map((x) => x.id);
  if (p?.kind === 'carrier') return CARRIERS.map((x) => x.id);
  if (ROUTE_BY_ID[id]) return ROUTES.map((x) => x.id);
  return [id];
}

/** How an option's price compares with the average for the same step (−0.2 = 20% cheaper). */
export function priceVsAverage(id: string): number {
  const i = info(id);
  if (!i) return 0;
  const alts = alternatives(id).filter((x) => info(x));
  const avg = alts.reduce((t, x) => t + info(x)!.cost, 0) / (alts.length || 1);
  return avg ? i.cost / avg - 1 : 0;
}

function pseudoComponent(id: string): Component | undefined {
  const i = info(id);
  if (!i) return undefined;
  const s = SITE_BY_ID[id], p = PROCESSOR_BY_ID[id], r = ROUTE_BY_ID[id];
  const rt = addRisk(i.risk, i.hidden);
  return {
    slot: id, kind: s ? 'site' : p ? (p.kind === 'carrier' ? 'carrier' : p.kind) : 'route', optionId: id, mineral: s?.mineral, weight: 1, cost: i.cost,
    riskTrue: rt, riskVisible: i.risk, eTrue: ethicsOf(rt), eVisible: ethicsOf(i.risk), hasHidden: !!i.hidden, tags: s?.tags ?? p?.tags ?? r?.tags ?? [], country: s?.country, label: i.label,
  } as Component;
}

export function useAdvice(id?: string) {
  const h = useGame((s) => s.game?.players.find((p) => p.id === 'human'));
  if (!id) return null;
  const i = info(id);
  if (!i) return null;
  const known = h?.revealed.has(id);
  const vis = (x: string) => { const k = info(x)!; return ethicsOf(h?.revealed.has(x) ? addRisk(k.risk, k.hidden) : k.risk); };
  const E = vis(id);
  const alts = alternatives(id).filter((x) => info(x));
  const avg = alts.reduce((a, x) => a + info(x)!.cost, 0) / (alts.length || 1);
  const rel = i.cost / avg - 1;
  const price = Math.abs(rel) < 0.08 ? 'About average price for this step.' : rel < 0 ? `About ${Math.round(-rel * 100)}% cheaper than the average option here.` : `About ${Math.round(rel * 100)}% more expensive than the average option here.`;
  const risk = known ? addRisk(i.risk, i.hidden) : i.risk;
  const worst = RISK_AXES.reduce((a, b) => (risk[a] >= risk[b] ? a : b));
  const worry = risk[worst] >= 40 ? { title: `Main worry: ${RISK_PLAIN[worst].name.toLowerCase()}`, text: WORRY[worst] } : { title: 'Low risk', text: 'Nothing major to worry about here. This is a solid, steady choice.' };
  const pc = pseudoComponent(id);
  const threats = pc ? EVENTS.filter((e) => !e.positive && !e.deterministic && e.match?.(pc)).map((e) => PLAIN[e.id]?.title ?? e.title).slice(0, 2) : [];
  const cleaner = alts.filter((x) => x !== id && vis(x) >= E + 12).sort((a, b) => info(a)!.cost - info(b)!.cost)[0];
  const cheaper = alts.filter((x) => x !== id && info(x)!.cost < i.cost * 0.85 && vis(x) >= 40).sort((a, b) => vis(b) - vis(a))[0];
  let tip = '';
  if (cleaner) { const c = info(cleaner)!; const d = Math.round((c.cost / i.cost - 1) * 100); tip = `Cleaner choice: ${c.label.split(':')[0]} scores ${Math.round(vis(cleaner))} (vs ${Math.round(E)}) and costs ${d > 0 ? `${d}% more` : d < 0 ? `${-d}% less` : 'about the same'}.`; }
  else if (cheaper && E >= 60) { const c = info(cheaper)!; tip = `This is one of the cleanest picks. If money is tight, ${c.label.split(':')[0]} is ${Math.round((1 - c.cost / i.cost) * 100)}% cheaper and still scores ${Math.round(vis(cheaper))}.`; }
  else if (E >= 60) tip = 'This is one of the cleanest choices for this step.';
  const unchecked = !known;
  const hit = Math.round((0.4 + 1.4 * risk[worst] / 100) * 10) / 10;
  const hitSize = hit >= 1.3 ? `If something goes wrong here, your losses are about ×${hit.toFixed(1)} the normal size. The low price comes with that risk.` : hit >= 0.95 ? '' : `If something goes wrong here, your losses are smaller than usual (×${hit.toFixed(1)}).`;
  return { i, E, price, worry, threats, tip, unchecked, hitSize, hit };
}
function CartographerFigure({ envoy, charging = false, size = 230 }: { envoy: Envoy; charging?: boolean; size?: number }) {
  const c = envoy.color;
  const id = envoy.id;
  const stars: [number, number][] = [[96, 170], [112, 206], [86, 232], [150, 214], [170, 180], [160, 250], [120, 256], [186, 236]];
  return (
    <svg viewBox="0 0 260 290" width={size} height={size * (290 / 260)} className={`envoy-fig ${charging ? 'charging' : ''}`} aria-hidden>
      <defs>
        <radialGradient id={`halo-${id}`} cx="50%" cy="42%" r="50%">
          <stop offset="0" stopColor={c} stopOpacity=".55" /><stop offset=".55" stopColor={c} stopOpacity=".12" /><stop offset="1" stopColor={c} stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`cloak-${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#231C52" /><stop offset=".6" stopColor="#120E30" /><stop offset="1" stopColor="#07061A" />
        </linearGradient>
        <linearGradient id={`hood-${id}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#2C2464" /><stop offset="1" stopColor="#100C2A" />
        </linearGradient>
        <radialGradient id={`orb-${id}`} cx="40%" cy="35%" r="65%">
          <stop offset="0" stopColor="#FFFFFF" /><stop offset=".35" stopColor={c} /><stop offset="1" stopColor="#0B0930" />
        </radialGradient>
        <linearGradient id={`gilt-${id}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#FFF1B8" /><stop offset=".5" stopColor="#D9B26B" /><stop offset="1" stopColor="#8A6A2E" />
        </linearGradient>
        <filter id={`glow-${id}`} x="-60%" y="-60%" width="220%" height="220%">
          <feGaussianBlur stdDeviation="3" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
        </filter>
        <clipPath id={`orbclip-${id}`}><circle cx="130" cy="196" r="23" /></clipPath>
      </defs>

      <circle cx="130" cy="120" r="125" fill={`url(#halo-${id})`} className="fig-breathe" />

      <g className="fig-bob">
        {/* back astrolabe ring */}
        <g className="fig-orbit-a">
          <ellipse cx="130" cy="96" rx="96" ry="24" fill="none" stroke={`url(#gilt-${id})`} strokeWidth="1.6" opacity=".75" />
          {[0, 72, 144, 216, 288].map((a) => <circle key={a} cx={130 + 96 * Math.cos((a * Math.PI) / 180)} cy={96 + 24 * Math.sin((a * Math.PI) / 180)} r="2.4" fill="#FFF1B8" />)}
        </g>

        {/* cloak */}
        <path d="M130 112 C 92 116 70 152 58 200 C 48 240 46 264 42 290 L 218 290 C 214 264 212 240 202 200 C 190 152 168 116 130 112 Z" fill={`url(#cloak-${id})`} stroke={c} strokeOpacity=".35" />
        {/* star-map embroidered into the cloak */}
        <polyline points={stars.map((p) => p.join(',')).join(' ')} fill="none" stroke={c} strokeOpacity=".45" strokeWidth="1" />
        {stars.map(([x, y], i) => <circle key={i} cx={x} cy={y} r={i % 3 === 0 ? 2.2 : 1.4} fill="#EAF8FF" className="fig-twinkle" style={{ animationDelay: `${i * 0.37}s` }} />)}
        {/* gilt collar */}
        <path d="M92 150 C 108 170 152 170 168 150" fill="none" stroke={`url(#gilt-${id})`} strokeWidth="2.4" />

        {/* hood */}
        <path d="M130 26 C 93 26 74 60 77 100 C 79 128 99 146 130 152 C 161 146 181 128 183 100 C 186 60 167 26 130 26 Z" fill={`url(#hood-${id})`} stroke={c} strokeOpacity=".55" strokeWidth="1.2" />
        <path d="M130 26 C 122 14 120 6 130 0 C 140 6 138 14 130 26 Z" fill={`url(#gilt-${id})`} />
        {/* face void */}
        <ellipse cx="130" cy="100" rx="31" ry="38" fill="#03020A" />
        <path d="M104 86 C 116 70 144 70 156 86" fill="none" stroke={`url(#gilt-${id})`} strokeWidth="1.6" opacity=".9" />
        <polygon points="130,72 134,79 130,86 126,79" fill={c} filter={`url(#glow-${id})`} className="fig-twinkle" />
        {/* eyes */}
        <g filter={`url(#glow-${id})`} className="fig-eyes">
          <ellipse cx="117" cy="101" rx="6" ry="2.6" fill={c} />
          <ellipse cx="143" cy="101" rx="6" ry="2.6" fill={c} />
          <ellipse cx="117" cy="101" rx="2.2" ry="1.2" fill="#FFFFFF" />
          <ellipse cx="143" cy="101" rx="2.2" ry="1.2" fill="#FFFFFF" />
        </g>

        {/* hands cradling the orb */}
        <path d="M96 214 C 104 226 120 228 130 224 C 140 228 156 226 164 214 C 156 236 104 236 96 214 Z" fill="#191440" stroke={`url(#gilt-${id})`} strokeWidth="1.2" />
        {/* the orb: a tiny turning world */}
        <circle cx="130" cy="196" r="23" fill={`url(#orb-${id})`} filter={`url(#glow-${id})`} />
        <g clipPath={`url(#orbclip-${id})`} opacity=".7">
          <g className="fig-meridians">
            {[-16, -6, 4, 14].map((x) => <ellipse key={x} cx={130 + x} cy="196" rx="6" ry="23" fill="none" stroke="#FFFFFF" strokeOpacity=".5" strokeWidth=".8" />)}
          </g>
          <line x1="104" y1="196" x2="156" y2="196" stroke="#FFFFFF" strokeOpacity=".5" strokeWidth=".8" />
        </g>
        <text x="130" y="203" textAnchor="middle" fontSize="18" fill="#FFFFFF" style={{ filter: `drop-shadow(0 0 6px ${c})` }}>{envoy.glyph}</text>

        {/* front astrolabe rings */}
        <g className="fig-orbit-b">
          <ellipse cx="130" cy="196" rx="44" ry="11" fill="none" stroke={c} strokeWidth="1.4" strokeDasharray="4 5" opacity=".9" />
        </g>
        <g className="fig-orbit-c">
          <ellipse cx="130" cy="104" rx="112" ry="30" fill="none" stroke={c} strokeOpacity=".55" strokeWidth="1" strokeDasharray="2 6" />
        </g>
      </g>

      {/* rising motes */}
      {[40, 70, 190, 215, 100, 165].map((x, i) => (
        <circle key={i} cx={x} cy={250} r={i % 2 ? 1.6 : 2.4} fill={c} className="fig-mote" style={{ animationDelay: `${i * 0.6}s`, animationDuration: `${3.2 + (i % 3) * 0.8}s` }} />
      ))}

      {/* reveal scan beam */}
      {charging && <rect x="20" y="0" width="220" height="6" fill={c} opacity=".8" className="fig-scan" filter={`url(#glow-${id})`} />}
    </svg>
  );
}


export const PERK_PLAIN: Record<Envoy['id'], string> = {
  cartographer: 'Once per round I can reveal what a supplier is hiding.',
  lantern_fox: 'Every audit you run makes buyers trust you more: +2.5% on your price per audit, up to +10%.',
  glass_oracle: 'I can glimpse which real-world problems are likely to hit the chain you are building.',
  leviathan_pilot: 'With me, every shipping route is 15% safer, and risky sea crossings are half as likely to go wrong.',
  ironbloom: 'With me, environmental cleanups and fines cost you 20% less.',
  assayer: 'I can see the exact ore quality of every mine, so you know what you are really buying.',
  moth_sovereign: 'If your ethics score is the highest of all companies, you earn 5% more every round.',
  broker_of_shadows: 'With me everything costs 10% less, but problems hit you 15% more often.',
};

export function Companion() {
  useGame((s) => s.tick);
  const envoyId = useGame((s) => s.envoy);
  const line = useGame((s) => s.line);
  const focus = useGame((s) => s.focus);
  const draft = useGame((s) => s.draft);
  const g = useGame((s) => s.game);
  const used = useGame((s) => s.cartoUsedRound);
  const reveal = useGame((s) => s.cartographerReveal);
  const reduced = useGame((s) => s.settings.reducedMotion);
  const [scanning, setScanning] = useState(false);
  const [justRevealed, setJustRevealed] = useState<string | undefined>();
  const [forecast, setForecast] = useState<string[] | null>(null);
  const [open, setOpen] = useState(true);
  useEffect(() => { setScanning(false); setForecast(null); }, [focus]);
  const adv = useAdvice(focus);
  if (!envoyId || !g) return null;
  const envoy = ENVOY_BY_ID[envoyId];
  const h = g.players.find((p) => p.id === 'human');
  const i = focus ? info(focus) : undefined;
  const isCarto = envoyId === 'cartographer';
  const revealed = !!(focus && h?.revealed.has(focus));
  const canUse = isCarto && used !== g.round;
  const hiddenEntries = i?.hidden ? (Object.entries(i.hidden) as [RiskAxis, number][]).filter(([, v]) => v) : [];

  const doReveal = () => {
    if (!focus || !canUse || revealed) return;
    setScanning(true);
    audio.whoosh();
    setTimeout(() => {
      reveal(focus);
      setScanning(false);
      setJustRevealed(focus);
      const hid = info(focus)?.hidden;
      audio.swell(!(hid && Object.values(hid).some(Boolean)));
    }, reduced ? 50 : 1400);
  };

  const glimpse = () => {
    const comps = chainComponents(draft, g.product, { revealed: h?.revealed });
    const hits = EVENTS.filter((e) => !e.positive && !e.deterministic && comps.some((c) => e.match?.(c))).map((e) => PLAIN[e.id]?.title ?? e.title);
    setForecast(hits.length ? hits.slice(0, 4) : []);
    audio.chime(1.1);
  };

  const assayGrade = envoyId === 'assayer' && focus && SITE_BY_ID[focus] ? SITE_BY_ID[focus].grade : undefined;
  const assayBest = assayGrade !== undefined ? Math.max(...sitesFor(SITE_BY_ID[focus!].mineral).map((s) => s.grade)) : 0;

  return (
    <div key={focus ?? 'idle'} className="glass companion" style={{ position: 'fixed', left: 22, bottom: 48, width: COMPANION_W, padding: '0 16px 14px', zIndex: 6, overflow: 'visible', animation: reduced ? undefined : 'companionPop .55s cubic-bezier(.2,1.4,.4,1) both', borderColor: `${envoy.color}66`, pointerEvents: 'auto' }} aria-live="polite">
      <div style={{ display: 'flex', justifyContent: 'center', marginTop: open ? -150 : -110, pointerEvents: 'none' }}>
        <EnvoyFigure envoy={envoy} charging={scanning} size={open ? 220 : 160} />
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div className="italiana" style={{ fontSize: 12, color: envoy.color }}>{envoy.name}</div>
        <button className="btn small" style={{ padding: '2px 10px', fontSize: 12 }} onClick={() => setOpen(!open)}>{open ? 'Hide tips' : 'Show tips'}</button>
      </div>
      {open && (
        <div className="scroll" style={{ maxHeight: 'calc(100vh - 430px)', minHeight: 60, overflowY: 'auto', marginTop: 6 }}>
          {scanning ? <div style={{ fontSize: 16, textAlign: 'center', margin: '8px 0' }}>Checking who supplies this supplier…</div>
            : adv ? (
              <div style={{ fontSize: 14.5, lineHeight: 1.45, color: '#F3F7FA' }}>
                {line && <div style={{ fontSize: 15, fontWeight: 600, marginBottom: 6, color: envoy.color }}>{line}</div>}
                <div style={{ fontWeight: 700, fontSize: 15.5 }}>{adv.i.label.split(':')[0]}</div>
                <div style={{ marginTop: 2 }}>{adv.price}</div>
                <div style={{ marginTop: 6 }}><b style={{ color: adv.worry.title === 'Low risk' ? 'var(--veyra-teal)' : 'var(--ember)' }}>{adv.worry.title}.</b> {adv.worry.text}</div>
                {adv.hitSize && <div style={{ marginTop: 6, color: adv.hit >= 1.3 ? '#FF9A85' : 'var(--veyra-teal)' }}>{adv.hitSize}</div>}
                {adv.threats.length > 0 && <div style={{ marginTop: 6 }}><b>Could be hit by:</b> {adv.threats.join('; ')}.</div>}
                {adv.tip && <div style={{ marginTop: 6, color: '#BFF8EC' }}>💡 {adv.tip}</div>}
                {adv.unchecked && !isCarto && <div className="muted" style={{ marginTop: 6, fontSize: 13.5 }}>Not checked yet: suppliers sometimes hide problems. An audit will tell you.</div>}
                {assayGrade !== undefined && <div style={{ marginTop: 6, color: envoy.color }}>⊙ True ore quality: <b>{assayGrade}/100</b>{assayGrade >= assayBest ? ' (the best here)' : ` (best here: ${assayBest})`}. Higher quality means more units from the same ore.</div>}
              </div>
            ) : (
              <div style={{ fontSize: 15, lineHeight: 1.45 }}>{line || 'Click any option and I’ll tell you what it really means.'}<div className="muted" style={{ fontSize: 13.5, marginTop: 6 }}>{PERK_PLAIN[envoyId]}</div></div>
            )}

          {isCarto && i && (
            <div style={{ borderTop: '1px solid var(--hair)', paddingTop: 10, marginTop: 10 }}>
              {!revealed && canUse && (
                <button className="btn carto-btn" onClick={doReveal} disabled={scanning} style={{ width: '100%', '--c': envoy.color } as React.CSSProperties}>
                  ✧ {scanning ? 'Checking…' : 'Reveal what this supplier hides'}
                </button>
              )}
              {!revealed && canUse && <div className="muted" style={{ fontSize: 13, textAlign: 'center', marginTop: 6 }}>Once per round</div>}
              {!revealed && !canUse && <div className="muted" style={{ fontSize: 14, textAlign: 'center' }}>✧ I can reveal again next round. You can still audit.</div>}
              {revealed && (
                <div style={{ textAlign: 'center', animation: justRevealed === focus && !reduced ? 'companionPop .5s ease both' : undefined }}>
                  {hiddenEntries.length ? (
                    <>
                      <div style={{ fontSize: 15, fontWeight: 700, color: 'var(--lilac-core)' }}>HIDDEN PROBLEMS FOUND</div>
                      <div style={{ display: 'flex', gap: 6, justifyContent: 'center', flexWrap: 'wrap', marginTop: 6 }}>
                        {hiddenEntries.map(([a, v]) => <span key={a} className="chip violet" style={{ fontSize: 13.5 }} title={RISK_PLAIN[a].hint}>{RISK_PLAIN[a].name} +{v}</span>)}
                      </div>
                    </>
                  ) : <div style={{ fontSize: 15, fontWeight: 700, color: 'var(--veyra-teal)' }}>✦ NOTHING HIDDEN: what you see is real</div>}
                </div>
              )}
            </div>
          )}
          {envoyId === 'glass_oracle' && (
            <div style={{ borderTop: '1px solid var(--hair)', paddingTop: 10, marginTop: 10 }}>
              {!forecast && <button className="btn carto-btn" style={{ width: '100%', '--c': envoy.color } as React.CSSProperties} onClick={glimpse}>◈ Glimpse what could go wrong</button>}
              {forecast && (forecast.length
                ? <div style={{ fontSize: 14 }}><b style={{ color: envoy.color }}>Problems your chain is exposed to:</b>{forecast.map((f) => <div key={f}>• {f}</div>)}</div>
                : <div style={{ fontSize: 14, color: 'var(--veyra-teal)' }}>◈ I see no known crisis that can reach the chain you have chosen so far.</div>)}
            </div>
          )}
          {envoyId === 'lantern_fox' && (
            <div style={{ borderTop: '1px solid var(--hair)', paddingTop: 10, marginTop: 10, display: 'grid', gap: 6, justifyItems: 'center' }}>
              <div style={{ fontSize: 13.5 }}>Audits so far: <b>{h?.audits ?? 0}</b> · price bonus <b style={{ color: envoy.color }}>+{Math.min(10, 2.5 * (h?.audits ?? 0))}%</b></div>
              <AuditButton />
            </div>
          )}
          {!['cartographer', 'glass_oracle', 'lantern_fox'].includes(envoyId) && i && <div className="muted" style={{ fontSize: 13, borderTop: '1px solid var(--hair)', paddingTop: 8, marginTop: 10 }}>{envoy.glyph} {PERK_PLAIN[envoyId]}</div>}
        </div>
      )}
    </div>
  );
}

/** A big, unmissable "next step" call to action once a stage is complete. */
export function NextCTA({ ready, label, hint, onGo }: { ready: boolean; label: string; hint: string; onGo: () => void }) {
  if (!ready) return null;
  return (
    <div style={{ position: 'fixed', bottom: 58, left: `calc(${COMPANION_W + 22}px + (100vw - ${COMPANION_W + 22}px - min(620px, 44vw) - 22px) / 2)`, transform: 'translateX(-50%)', zIndex: 7, textAlign: 'center', pointerEvents: 'auto' }}>
      <div style={{ animation: 'companionPop .6s cubic-bezier(.2,1.4,.4,1) both' }}>
      <div style={{ fontSize: 17, fontWeight: 600, color: '#F4E6C4', marginBottom: 10, textShadow: '0 2px 12px rgba(0,0,0,.9)' }}>{hint}</div>
      <button className="btn primary next-cta" onClick={() => { audio.chime(1.1); onGo(); }}>{label} →</button>
      </div>
    </div>
  );
}
