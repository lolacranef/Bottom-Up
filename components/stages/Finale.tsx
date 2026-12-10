'use client';
import { useEffect, useMemo, useState } from 'react';
import { ENVOYS, ENVOY_BY_ID } from '@/engine/data/envoys';
import { MINERAL_LABEL } from '@/engine/data/products';
import { cloneChain } from '@/engine/game';
import { getSlot, setSlot, slotKeys, slotOptions } from '@/engine/options';
import { AXIS_LABELS } from '@/engine/risk';
import { money } from '@/engine/crises';
import { chainComponents, expectedEnduringValue } from '@/engine/scoring';
import { TITLE_BY_ID, worstSite } from '@/engine/titles';
import { RISK_AXES } from '@/engine/types';
import { audio } from '@/lib/audio';
import { codex } from '@/lib/codex';
import { useGame } from '@/lib/store';
import { Btn, Divider, Sigil, fmt, hashStr } from '../ui/kit';

// ───────── 13 · The Reckoning ─────────
export function ReckoningStage() {
  const g = useGame((s) => s.game);
  const results = useGame((s) => s.results);
  const go = useGame((s) => s.go);
  const say = useGame((s) => s.say);
  const [phase, setPhase] = useState(0);
  const [tab, setTab] = useState<'cost' | 'counter' | 'world'>('cost');
  const reduced = useGame((s) => s.settings.reducedMotion);
  const me = results?.find((r) => r.playerId === 'human');
  const h = g?.players.find((p) => p.id === 'human');

  useEffect(() => {
    say('reckoning');
    const steps = reduced ? [0, 0, 0, 0, 0] : [600, 2200, 3800, 5200, 6800];
    const ts = steps.map((ms, i) => setTimeout(() => {
      setPhase(i + 1);
      if (i === 1) audio.chime(0.5);
      if (i === 2) audio.thud();
      if (i === 4 && me) audio.chord(me.reckoning.eChain >= 60);
    }, ms));
    return () => ts.forEach(clearTimeout);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { if (me) codex.earn(me.title); }, [me]);

  // Counterfactual: the single swap that would have moved Enduring Value the most (spec §15.2).
  const counter = useMemo(() => {
    if (!g || !h) return null;
    const base = expectedEnduringValue(h.chain, g.product.id, { allocation: h.allocation, audits: h.audits, rounds: g.config.rounds });
    let best: { from: string; to: string; delta: number } | null = null;
    for (const slot of slotKeys(g.product)) {
      const cur = getSlot(h.chain, slot);
      for (const o of slotOptions(slot)) {
        if (o.id === cur) continue;
        const c = cloneChain(h.chain);
        setSlot(c, slot, o.id);
        const d = expectedEnduringValue(c, g.product.id, { allocation: h.allocation, audits: h.audits, rounds: g.config.rounds }) - base;
        if (!best || d > best.delta) best = { from: slotOptions(slot).find((x) => x.id === cur)?.label ?? '—', to: o.label, delta: d };
      }
    }
    return best;
  }, [g, h]);

  if (!g || !h || !results || !me) return null;
  const r = me.reckoning;
  const cashW = Math.max(0, r.realizedCash);
  const tilt = Math.max(-14, Math.min(14, (r.tail + r.stranded - cashW - r.terminalValue) / 60));
  const ranked = [...results].sort((a, b) => a.rank - b.rank);
  const awardList = results.flatMap((x) => x.awards);

  // per-choice "what it really cost"
  const comps = chainComponents(h.chain, g.product, { revealed: h.revealed });
  const totRisk = comps.reduce((a, c) => a + c.weight * (100 - c.eTrue), 0) || 1;
  const rows = comps.map((c) => {
    const slot = (c.kind === 'site' ? `site:${c.mineral}` : c.kind === 'refiner' ? `refiner:${c.mineral}` : c.kind) as Parameters<typeof slotOptions>[0];
    const cleanest = [...slotOptions(slot)].sort((a, b) => b.eTrue - a.eTrue)[0];
    const saving = (cleanest.cost - c.cost) * c.weight * g.config.rounds;
    const liability = (c.weight * (100 - c.eTrue) / totRisk) * r.tail;
    return { label: c.label.split(':')[0], mineral: c.mineral, saving, liability };
  }).sort((a, b) => b.liability - a.liability);
  const maxBar = Math.max(1, ...rows.map((x) => Math.max(Math.abs(x.saving), x.liability)));
  const worst = worstSite(h);

  return (
    <div className="stage">
      <div style={{ position: 'absolute', top: 84, left: 22, right: 540, textAlign: 'center' }}>
        <div className="italiana" style={{ fontSize: 12, color: 'var(--gilt)' }}>The final results</div>
        <h2 className="hero" style={{ fontSize: 40, margin: 0, fontStyle: 'italic' }}>Who won?</h2><div style={{ fontSize: 17, marginTop: 4 }}>Your final score = what your company is worth (money made, minus the risks still hanging over it) + prize money from ethics awards.</div>
      </div>

      {/* the balance scale of light */}
      <div style={{ position: 'absolute', left: 22, top: 170, width: 'calc(100% - 560px)', height: 360 }}>
        <svg viewBox="0 0 600 360" width="100%" height="100%" role="img" aria-label={`Balance: realized cash ${Math.round(r.realizedCash)} against liability tail ${Math.round(r.tail)}`}>
          <defs>
            <linearGradient id="beam" x1="0" x2="1"><stop offset="0" stopColor="#D9B26B" /><stop offset=".5" stopColor="#FFF1B8" /><stop offset="1" stopColor="#7A2BD6" /></linearGradient>
          </defs>
          <line x1="300" y1="70" x2="300" y2="320" stroke="#D9B26B" strokeWidth="2" />
          <polygon points="270,330 330,330 300,310" fill="#D9B26B" />
          <g style={{ transform: `rotate(${phase >= 3 ? tilt : 0}deg)`, transformOrigin: '300px 70px', transition: 'transform 1.8s cubic-bezier(.3,1.4,.5,1)' }}>
            <line x1="90" y1="70" x2="510" y2="70" stroke="url(#beam)" strokeWidth="3" />
            <g>
              <line x1="90" y1="70" x2="60" y2="170" stroke="#D9B26B" /><line x1="90" y1="70" x2="120" y2="170" stroke="#D9B26B" />
              <ellipse cx="90" cy="172" rx="48" ry="9" fill="rgba(217,178,107,.25)" stroke="#D9B26B" />
              {phase >= 2 && Array.from({ length: Math.min(40, Math.round(cashW / 15)) }).map((_, i) => (
                <circle key={i} cx={60 + (i * 13) % 60} cy={165 - Math.floor(i / 5) * 5} r={2.6} fill="#FFC94A" style={{ animation: `rise .5s ${i * 0.03}s ease both`, filter: 'drop-shadow(0 0 3px #FFC94A)' }} />
              ))}
              <text x="90" y="200" textAnchor="middle" fill="#D9B26B" fontSize="13" fontWeight="800">Money made {money(r.realizedCash)}</text>
            </g>
            <g>
              <line x1="510" y1="70" x2="480" y2="170" stroke="#7A2BD6" /><line x1="510" y1="70" x2="540" y2="170" stroke="#7A2BD6" />
              <ellipse cx="510" cy="172" rx="48" ry="9" fill="rgba(122,43,214,.25)" stroke="#7A2BD6" />
              {phase >= 3 && RISK_AXES.filter((a) => r.tailByAxis[a] >= 1).map((a, i) => (
                <text key={a} x="510" y={160 - i * 15} textAnchor="middle" fill="#B9A3FF" fontSize="11" className="mono" style={{ animation: `rise .5s ${i * 0.15}s ease both` }}>
                  {AXIS_LABELS[a].split(' ')[0]}: {Math.round(r.tailByAxis[a])}
                </text>
              ))}
              <text x="510" y="200" textAnchor="middle" fill="#B9A3FF" fontSize="13" fontWeight="800">Future risk costs {money(r.tail)}</text>
            </g>
          </g>
          {/* tree of longevity */}
          {phase >= 4 && (
            <g style={{ animation: 'rise 1s ease both' }}>
              <line x1="300" y1="320" x2="300" y2={320 - r.longevity * 14} stroke="#3CF2D6" strokeWidth="3" style={{ filter: 'drop-shadow(0 0 6px #3CF2D6)' }} />
              {Array.from({ length: Math.round(r.longevity) }).map((_, i) => (
                <line key={i} x1="300" y1={310 - i * 14} x2={300 + (i % 2 ? 1 : -1) * (14 + i * 2)} y2={300 - i * 14} stroke="#3CF2D6" strokeWidth="1.5" opacity=".8" />
              ))}
              <text x="300" y={308 - r.longevity * 14} textAnchor="middle" fill="#3CF2D6" fontSize="11" className="num">How long it lasts ×{r.longevity.toFixed(1)}</text>
            </g>
          )}
        </svg>
        {phase >= 5 && (
          <div style={{ textAlign: 'center', animation: 'rise .8s ease both' }}>
            <div className="italiana" style={{ fontSize: 12 }}>Your final score</div>
            <div className="num" style={{ fontSize: 54, color: me.score >= 0 ? 'var(--veyra-teal)' : 'var(--ember)', textShadow: '0 0 30px currentColor' }}>{money(me.score)}</div>
            <div style={{ fontSize: 16 }}>Company value {money(r.enduringValue)}{me.awards.length ? <> + ethics prizes {money(me.awards.reduce((t, a) => t + a.prize, 0))}</> : ' (no ethics awards won)'}</div>
            <div className="muted mono" style={{ fontSize: 12.5 }}>
              profit {money(r.discounted)} + future worth {money(r.terminalValue)} − risk costs {money(r.tail)} − stuck investments {money(r.stranded)} · ethics {Math.round(r.eChain)}
            </div>
          </div>
        )}
      </div>

      {/* ranking + breakdown */}
      <div className="glass scroll" style={{ position: 'absolute', right: 22, top: 78, bottom: 48, width: 500, padding: 20 }}>
        <div className="italiana" style={{ fontSize: 13, color: 'var(--gilt)' }}>🏆 Ethics awards</div>
        <p style={{ fontSize: 14.5, margin: '4px 0 8px' }}>Only companies with an ethics score of 50 or more can win. Prize money is added to the final score.</p>
        {awardList.length === 0 && <p style={{ fontSize: 15 }}>Nobody was clean enough to win an award this time.</p>}
        {awardList.map((a) => {
          const w = g.players.find((y) => y.id === a.winnerId)!;
          return (
            <div key={a.id} style={{ display: 'flex', gap: 10, alignItems: 'center', padding: '8px 10px', margin: '6px 0', borderRadius: 12, border: `2px solid ${w.isBot ? 'var(--mist)' : 'var(--veyra-teal)'}`, background: w.isBot ? 'rgba(7,6,26,.4)' : 'rgba(16,44,54,.6)', opacity: phase >= 4 ? 1 : 0.3, transition: 'opacity 1s' }}>
              <span style={{ fontSize: 26 }}>🏅</span>
              <span style={{ flex: 1 }}><b style={{ fontSize: 16 }}>{a.name}</b><br /><span style={{ fontSize: 13.5 }}>{w.isBot ? w.house : 'You!'} · {a.why}</span></span>
              <span className="num" style={{ color: 'var(--gilt)' }}>+{money(a.prize)}</span>
            </div>
          );
        })}
        <Divider label="Final ranking" />
        {ranked.map((x) => {
          const p = g.players.find((y) => y.id === x.playerId)!;
          return (
            <div key={x.playerId} style={{ display: 'flex', alignItems: 'center', gap: 10, margin: '8px 0', opacity: phase >= 5 ? (x.rank === 1 ? 1 : 0.6) : 0.3, transform: phase >= 5 && x.rank === 1 ? 'translateY(-2px) scale(1.02)' : undefined, transition: 'all 1s' }}>
              <span className="num" style={{ width: 18 }}>{x.rank}</span>
              <Sigil name={p.house} size={30} />
              <span style={{ flex: 1, color: p.isBot ? undefined : 'var(--veyra-teal)' }}>{p.house}<br /><span className="muted" style={{ fontSize: 12 }}>{TITLE_BY_ID[x.title].name}</span></span>
              <span style={{ textAlign: 'right', fontSize: 13.5 }}><span className="num" style={{ color: 'var(--veyra-teal)', fontSize: 16 }}>{money(x.score)}</span><br /><span className="muted">value {money(x.reckoning.enduringValue)}{x.awards.length ? ` + ${x.awards.length} award${x.awards.length > 1 ? 's' : ''}` : ''} · ethics {Math.round(x.reckoning.eChain)}</span></span>
            </div>
          );
        })}
        <Divider label="Breakdown" />
        <div className="tabs" style={{ marginBottom: 10 }}>
          <button className={`tab ${tab === 'cost' ? 'active' : ''}`} onClick={() => setTab('cost')}>What it really cost</button>
          <button className={`tab ${tab === 'counter' ? 'active' : ''}`} onClick={() => setTab('counter')}>What if?</button>
          <button className={`tab ${tab === 'world' ? 'active' : ''}`} onClick={() => setTab('world')}>Real world</button>
        </div>
        {tab === 'cost' && (
          <div>
            <p className="muted" style={{ fontSize: 12.5 }}>Gold: money each choice saved over {g.config.rounds} rounds compared with the cleanest option. Purple: how much future risk cost it carries.</p>
            {rows.map((x, i) => (
              <div key={i} style={{ margin: '6px 0' }}>
                <div style={{ fontSize: 12.5 }}>{x.mineral ? `${MINERAL_LABEL[x.mineral]} · ` : ''}{x.label}</div>
                <div style={{ display: 'flex', gap: 2, height: 8 }}>
                  <div style={{ width: `${(Math.max(0, x.saving) / maxBar) * 50}%`, background: 'var(--gilt)', borderRadius: 4 }} title={`saved ${Math.round(x.saving)}`} />
                  <div style={{ width: `${(x.liability / maxBar) * 50}%`, background: 'repeating-linear-gradient(45deg,#7A2BD6 0 4px,#B9A3FF 4px 6px)', borderRadius: 4 }} title={`liability ${Math.round(x.liability)}`} />
                </div>
              </div>
            ))}
          </div>
        )}
        {tab === 'counter' && counter && (
          <p className="narr" style={{ fontSize: 18 }}>
            {counter.delta > 1
              ? <>Had you chosen <b>{counter.to}</b> instead of <b>{counter.from}</b>, your company value would be <span className="num" style={{ color: 'var(--veyra-teal)' }}>+{Math.round(counter.delta)}</span>.</>
              : <>No single swap would have made your company worth more. Nicely done.</>}
          </p>
        )}
        {tab === 'world' && worst && (
          <div>
            <div className="italiana" style={{ fontSize: 11 }}>Your biggest exposure: {MINERAL_LABEL[worst.mineral]} from {worst.name}</div>
            <p className="narr" style={{ fontSize: 16 }}>{worst.dossier}</p>
            {worst.sources.map((s) => <div key={s.url} style={{ fontSize: 12 }}><a href={s.url} target="_blank" rel="noreferrer">{s.title}</a> ({s.date})</div>)}
          </div>
        )}
        <div style={{ display: 'flex', gap: 10, marginTop: 16 }}>
          <Btn primary onClick={() => go('unveiling')} disabled={phase < 5}>See your title →</Btn>
        </div>
      </div>
    </div>
  );
}

// ───────── 14 · The Unveiling ─────────
export function UnveilingStage() {
  const g = useGame((s) => s.game);
  const results = useGame((s) => s.results);
  const house = useGame((s) => s.house);
  const envoy = useGame((s) => s.envoy);
  const reset = useGame((s) => s.reset);
  const set = useGame((s) => s.set);
  const go = useGame((s) => s.go);
  const me = results?.find((r) => r.playerId === 'human');
  if (!g || !me) return null;
  const t = TITLE_BY_ID[me.title];
  const alt = ENVOYS.find((e) => e.id !== envoy && e.id !== 'broker_of_shadows' && (me.reckoning.eChain < 60 ? e.id === 'ironbloom' || e.id === 'cartographer' : true))!;
  const again = (sameProduct: boolean) => {
    const productId = g.product.id;
    reset();
    if (sameProduct) { set({ envoy: alt.id, house, productId }); go('manifest'); } else go('envoy');
  };
  return (
    <div className="stage">
      <div style={{ position: 'absolute', top: 90, left: 0, right: 0, textAlign: 'center' }}>
        <div className="italiana" style={{ fontSize: 12, color: 'var(--gilt)' }}>Your title · {g.product.name}</div>
        <h1 className="hero molten" style={{ fontSize: 60, margin: '4px 0', fontStyle: 'italic' }}>{t.name}</h1>
        <div className="muted narr" style={{ fontSize: 16 }}>{t.motif}</div>
      </div>
      <div className="glass" style={{ position: 'absolute', left: '50%', transform: 'translateX(-50%)', bottom: 50, width: 760, padding: 22, textAlign: 'center' }}>
        <p className="narr" style={{ fontSize: 20, lineHeight: 1.45, fontStyle: 'italic', margin: '0 0 10px' }}>“{me.read}”</p>
        <div className="muted" style={{ fontSize: 13 }}>
          {house} · Final score <span className="num" style={{ color: 'var(--veyra-teal)' }}>{money(me.score)}</span> · Place {me.rank} of {results!.length} · Ethics {Math.round(me.reckoning.eChain)}{me.awards.length ? ` · 🏅 ${me.awards.map((a) => a.name).join(', ')}` : ''}
          {me.reckoning.eChain < 60 ? ' · Look closely: hairline cracks and smoky inclusions.' : ' · Flawless and clear.'}
        </div>
        <div style={{ display: 'flex', gap: 10, justifyContent: 'center', marginTop: 14, flexWrap: 'wrap' }}>
          <Btn small onClick={() => shareCard(house, g.product.name, t.name, me.reckoning.enduringValue, me.reckoning.eChain, me.read)}>Download title card</Btn>
          <Btn small onClick={() => again(true)}>Try again with {ENVOY_BY_ID[alt.id].name.replace('The ', '')}?</Btn>
          <Btn primary small onClick={() => again(false)}>Play again</Btn>
        </div>
      </div>
    </div>
  );
}

/** 1080×1350 shareable card (spec §15.2). */
function shareCard(house: string, product: string, title: string, ev: number, E: number, read: string) {
  const c = document.createElement('canvas');
  c.width = 1080;
  c.height = 1350;
  const x = c.getContext('2d')!;
  const bg = x.createRadialGradient(540, 520, 50, 540, 600, 900);
  bg.addColorStop(0, E >= 60 ? '#123a3a' : '#3a1420');
  bg.addColorStop(1, '#0B0A24');
  x.fillStyle = bg;
  x.fillRect(0, 0, 1080, 1350);
  x.strokeStyle = '#D9B26B';
  x.lineWidth = 2;
  x.strokeRect(40, 40, 1000, 1270);
  x.strokeRect(52, 52, 976, 1246);
  const h = hashStr(house);
  const n = 5 + (h % 5);
  x.beginPath();
  for (let i = 0; i < n * 2; i++) {
    const a = (Math.PI * i) / n - Math.PI / 2;
    const r = i % 2 ? 70 : 105;
    x.lineTo(540 + Math.cos(a) * r, 300 + Math.sin(a) * r);
  }
  x.closePath();
  x.fillStyle = `hsl(${h % 360} 55% 40%)`;
  x.fill();
  x.stroke();
  x.textAlign = 'center';
  x.fillStyle = '#D9B26B';
  x.font = '28px serif';
  x.fillText('P R O V E N A N C E', 540, 140);
  x.fillStyle = '#EAF8FF';
  x.font = 'italic 76px "Bodoni Moda", serif';
  x.fillText(title, 540, 520, 960);
  x.font = '36px serif';
  x.fillText(house, 540, 590);
  x.fillStyle = 'rgba(234,248,255,.7)';
  x.font = '28px serif';
  x.fillText(product, 540, 640);
  x.fillStyle = E >= 60 ? '#3CF2D6' : '#FF4D3D';
  x.font = '120px sans-serif';
  x.fillText(Math.round(ev).toString(), 540, 820);
  x.fillStyle = '#D9B26B';
  x.font = '26px serif';
  x.fillText(`ENDURING VALUE  ·  ETHICS ${Math.round(E)}`, 540, 870);
  x.fillStyle = 'rgba(234,248,255,.85)';
  x.font = 'italic 30px serif';
  const words = read.split(' ');
  let line = '';
  let y = 980;
  for (const w of words) {
    if (x.measureText(line + w).width > 880) { x.fillText(line, 540, y); line = ''; y += 42; }
    line += w + ' ';
  }
  x.fillText(line, 540, y);
  const a = document.createElement('a');
  a.download = `provenance-${title.toLowerCase().replace(/\s+/g, '-')}.png`;
  a.href = c.toDataURL('image/png');
  a.click();
}

