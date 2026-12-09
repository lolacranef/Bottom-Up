'use client';
import { useEffect, useRef, useState } from 'react';
import { ENVOYS } from '@/engine/data/envoys';
import { MINERAL_GLOW, MINERAL_LABEL, PRODUCTS } from '@/engine/data/products';
import type { EnvoyId, Mineral } from '@/engine/types';
import { audio } from '@/lib/audio';
import { codex } from '@/lib/codex';
import { LogoMark } from '../ui/Logo';
import { EnvoyFigure, PERK_PLAIN } from '../ui/Companion';
import { useGame } from '@/lib/store';
import { Btn, Divider, Sigil } from '../ui/kit';

export function StageHeader({ chapter, title, sub }: { chapter: string; title: string; sub?: string }) {
  return (
    <div style={{ position: 'absolute', top: 86, left: 0, right: 0, textAlign: 'center', pointerEvents: 'none', animation: 'rise .9s ease both' }}>
      <div className="italiana" style={{ fontSize: 12.5, color: 'var(--gilt)' }}>{chapter}</div>
      <h1 className="hero" style={{ fontSize: 46, margin: '4px 0 0', fontStyle: 'italic', textShadow: '0 0 40px rgba(60,242,214,.25)' }}>{title}</h1>
      {sub && <div className="narr muted" style={{ fontSize: 18, marginTop: 4 }}>{sub}</div>}
    </div>
  );
}

// ───────── 00 · Threshold ─────────
export function Threshold() {
  const settings = useGame((s) => s.settings);
  const setSettings = useGame((s) => s.setSettings);
  const go = useGame((s) => s.go);
  const enter = (daily: boolean) => {
    setSettings({ daily });
    audio.startAmbient();
    audio.chime(0.8);
    go('envoy');
  };
  return (
    <div className="stage" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'flex-end', paddingBottom: '9vh' }}>
      <div aria-hidden style={{ position: 'absolute', inset: 0, pointerEvents: 'none', background: 'linear-gradient(to bottom, rgba(11,9,34,0) 30%, rgba(11,9,34,.72) 52%, rgba(11,9,34,.92) 72%, rgba(11,9,34,.96) 100%)' }} />
      <div style={{ position: 'relative', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
      <LogoMark size={74} />
      <h1 className="wordmark molten" style={{ fontSize: 'clamp(52px, 9vw, 128px)', margin: 0, lineHeight: 1, filter: 'drop-shadow(0 0 28px rgba(217,178,107,.35))' }}>Provenance</h1>
      <div aria-hidden style={{ display: 'flex', alignItems: 'center', gap: 14, color: 'var(--gilt)', margin: '6px 0 2px', width: 'min(520px, 70vw)' }}>
        <span style={{ flex: 1, height: 1, background: 'linear-gradient(90deg, transparent, var(--gilt))' }} />
        <span style={{ fontSize: 12 }}>◆</span>
        <span style={{ flex: 1, height: 1, background: 'linear-gradient(90deg, var(--gilt), transparent)' }} />
      </div>
      <div className="narr" style={{ fontSize: 26, fontStyle: 'italic', color: '#F4E6C4', textShadow: '0 2px 14px rgba(0,0,0,.9)' }}>A Game of Luminous Supply</div>
      <p className="narr" style={{ maxWidth: 600, textAlign: 'center', fontSize: 19, lineHeight: 1.6, color: '#F3F7FA', textShadow: '0 1px 2px rgba(0,0,0,.95), 0 0 18px rgba(0,0,0,.85)' }}>
        Build a real product, from the mine to the store. Choose who mines the minerals, who refines them, where it is built and how it ships.
        Then sell it, and deal with the real-world crises that hit supply chains every day. Cheap choices can cost you later.
      </p>
      <div style={{ display: 'flex', gap: 12, marginTop: 10, flexWrap: 'wrap', justifyContent: 'center' }}>
        <Btn primary onClick={() => enter(false)}>Enter Solo</Btn>
        <Btn onClick={() => enter(true)} title="Seeded daily scenario: the same events for everyone">Daily Expedition</Btn>
        <Btn disabled title="Multiplayer server not yet deployed (roadmap phase 6)">Multiplayer · Soon</Btn>
              </div>
      <div className="glass" style={{ marginTop: 22, padding: '12px 18px', display: 'flex', gap: 18, alignItems: 'center', flexWrap: 'wrap', justifyContent: 'center' }}>
        <label className="italiana" style={{ fontSize: 12 }}>Difficulty&nbsp;
          <span className="tabs" style={{ display: 'inline-flex' }}>
            {(['apprentice', 'envoy', 'sovereign'] as const).map((d) => (
              <button key={d} className={`tab ${settings.difficulty === d ? 'active' : ''}`} onClick={() => setSettings({ difficulty: d })}>{d}</button>
            ))}
          </span>
        </label>
        <label className="italiana" style={{ fontSize: 12 }}>Rounds&nbsp;
          <span className="tabs" style={{ display: 'inline-flex' }}>
            <button className={`tab ${settings.rounds === 3 ? 'active' : ''}`} onClick={() => setSettings({ rounds: 3 })}>3 rounds</button>
            <button className={`tab ${settings.rounds === 5 ? 'active' : ''}`} onClick={() => setSettings({ rounds: 5 })}>5 rounds</button>
          </span>
        </label>
        {!process.env.NEXT_PUBLIC_STATIC && <label className="italiana" style={{ fontSize: 12, cursor: 'pointer' }}>
          <input type="checkbox" checked={settings.liveIntel} onChange={(e) => setSettings({ liveIntel: e.target.checked })} /> Live Intelligence
        </label>}
      </div>
      </div>
    </div>
  );
}

// ───────── 01 · Envoy ─────────
const LOCKS: Partial<Record<EnvoyId, { by: string[]; hint: string }>> = {
  glass_oracle: { by: ['quiet_assayer', 'hedged_pragmatist', 'long_game_architect'], hint: 'Earn The Quiet Assayer, The Hedged Pragmatist or The Long-Game Architect' },
  moth_sovereign: { by: ['lantern_sovereign', 'long_game_architect'], hint: 'Earn The Lantern Sovereign or The Long-Game Architect' },
};

export function EnvoyStage() {
  const [i, setI] = useState(0);
  const set = useGame((s) => s.set);
  const go = useGame((s) => s.go);
  const [earned, setEarned] = useState<string[]>([]);
  useEffect(() => setEarned(codex.titles()), []);
  const e = ENVOYS[i];
  const lock = LOCKS[e.id];
  const locked = !!lock && !lock.by.some((t) => earned.includes(t)) && !codex.unlockedAll();
  const nav = (d: number) => { audio.click(); setI((i + d + ENVOYS.length) % ENVOYS.length); };
  return (
    <div className="stage" onKeyDown={(ev) => { if (ev.key === 'ArrowRight') nav(1); if (ev.key === 'ArrowLeft') nav(-1); }}>
      <StageHeader chapter="Step 1 · Your guide" title="Choose your guide" sub="Your guide walks you through the game, explains every choice in plain words, and has a special ability." />
      <div style={{ position: 'absolute', top: '30%', left: 0, right: 0, display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 28 }}>
        <button className="btn small" style={{ fontFamily: 'var(--font-manrope)', fontSize: 18, letterSpacing: 0 }} onClick={() => nav(-1)} aria-label="Previous envoy">←</button>
        <div className="glass" style={{ width: 460, padding: 28, textAlign: 'center', position: 'relative', overflow: 'hidden', animation: 'rise .6s ease both' }} key={e.id}>
          <div style={{ display: 'flex', justifyContent: 'center', margin: '-6px 0 4px' }}><EnvoyFigure envoy={e} size={200} /></div>
          <div className="hero" style={{ fontSize: 32, fontStyle: 'italic' }}>{e.name}</div>
          <p className="narr" style={{ fontSize: 17, lineHeight: 1.4 }}>{e.form}</p>
          <Divider label="Special ability" />
          <p style={{ color: e.color, fontSize: 16 }}>{PERK_PLAIN[e.id]}</p>
          <div className="muted italiana" style={{ fontSize: 11 }}>Trail · {e.trail}</div>
          {locked && <p className="chip violet" style={{ marginTop: 12 }}>Locked: {lock!.hint}</p>}
          <div style={{ marginTop: 18 }}>
            <Btn primary disabled={locked} onClick={() => { set({ envoy: e.id }); useGame.getState().say('greet'); go('house'); }}>Walk with {e.name.replace('The ', '')}</Btn>
          </div>
        </div>
        <button className="btn small" style={{ fontFamily: 'var(--font-manrope)', fontSize: 18, letterSpacing: 0 }} onClick={() => nav(1)} aria-label="Next envoy">→</button>
      </div>
      <div style={{ position: 'absolute', bottom: 60, left: 0, right: 0, display: 'flex', justifyContent: 'center', gap: 10 }}>
        {ENVOYS.map((x, k) => (
          <button key={x.id} onClick={() => setI(k)} aria-label={x.name} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 22, color: k === i ? x.color : 'rgba(234,248,255,.3)', textShadow: k === i ? `0 0 14px ${x.color}` : 'none' }}>{x.glyph}</button>
        ))}
      </div>
    </div>
  );
}

function Diorama({ color, glyph }: { color: string; glyph: string }) {
  return (
    <div style={{ height: 150, position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center' }} aria-hidden>
      {[0, 1, 2].map((k) => (
        <div key={k} style={{
          position: 'absolute', width: 70 + k * 36, height: 70 + k * 36, borderRadius: '50%', border: `1px solid ${color}`, opacity: 0.5 - k * 0.12,
          transform: `rotateX(${60 + k * 8}deg) rotateZ(${k * 30}deg)`, animation: `spin${k} ${8 + k * 4}s linear infinite`,
        }} />
      ))}
      <div style={{ fontSize: 72, color, textShadow: `0 0 30px ${color}, 0 0 60px ${color}` }}>{glyph}</div>
      <style>{`@keyframes spin0{to{transform:rotateX(60deg) rotateZ(360deg)}}@keyframes spin1{to{transform:rotateX(68deg) rotateZ(390deg)}}@keyframes spin2{to{transform:rotateX(76deg) rotateZ(420deg)}}`}</style>
    </div>
  );
}

// ───────── 02 · House (Spin the Loom) ─────────
const PREFIX = ['Aurel', 'Noct', 'Vael', 'Solenne', 'Obsid', 'Lumen', 'Cerul', 'Halcyon', 'Ferro', 'Ithra'];
const CORE = ['mere', 'crest', 'vane', 'lith', 'spire', 'hollow', 'bloom', 'wright'];
const SUFFIX = ['& Co.', 'Holdings', 'Consortium', 'Atelier', 'Foundry', 'Collective'];
const REELS = [PREFIX, CORE, SUFFIX];
const BANNED = ['fuck', 'shit', 'cunt', 'nigg', 'fag', 'bitch', 'rape', 'nazi', 'whore', 'slut', 'retard', 'kike', 'spic', 'chink'];
export const isClean = (s: string) => !BANNED.some((b) => s.toLowerCase().replace(/[^a-z]/g, '').includes(b));

export function HouseStage() {
  const [idx, setIdx] = useState([0, 0, 0]);
  const [locks, setLocks] = useState([false, false, false]);
  const [spinning, setSpinning] = useState(false);
  const [typed, setTyped] = useState('');
  const [mode, setMode] = useState<'loom' | 'type'>('loom');
  const set = useGame((s) => s.set);
  const go = useGame((s) => s.go);
  const loomName = `${PREFIX[idx[0]]}${CORE[idx[1]]} ${SUFFIX[idx[2]]}`;
  const name = mode === 'type' ? typed.trim() : loomName;
  const valid = name.length >= 2 && name.length <= 40 && isClean(name);

  const spin = () => {
    if (spinning) return;
    setSpinning(true);
    const targets = idx.map((v, r) => (locks[r] ? v : Math.floor(Math.random() * REELS[r].length)));
    const steps = [18, 26, 34];
    REELS.forEach((reel, r) => {
      if (locks[r]) return;
      let n = 0;
      const total = steps[r] + ((targets[r] - idx[r] + reel.length) % reel.length);
      const tick = () => {
        n++;
        setIdx((cur) => { const c = [...cur]; c[r] = (c[r] + 1) % reel.length; return c; });
        audio.click();
        if (n < total) setTimeout(tick, 30 + Math.pow(n / total, 3) * 260); // weighted deceleration
        else { audio.chime(0.5 + r * 0.2); if (r === 2 || locks.slice(r + 1).every(Boolean)) setSpinning(false); }
      };
      setTimeout(tick, r * 120);
    });
    if (locks.every(Boolean)) setSpinning(false);
  };

  return (
    <div className="stage">
      <StageHeader chapter="Step 2 · Your company" title="Name your company" sub="Type a name, or spin for a random one." />
      <div className="glass" style={{ position: 'absolute', top: '29%', left: '50%', transform: 'translateX(-50%)', width: 640, padding: 28 }}>
        <div className="tabs" style={{ justifyContent: 'center', marginBottom: 16 }}>
          <button className={`tab ${mode === 'loom' ? 'active' : ''}`} onClick={() => setMode('loom')}>Spin the Loom</button>
          <button className={`tab ${mode === 'type' ? 'active' : ''}`} onClick={() => setMode('type')}>Type a name</button>
        </div>
        {mode === 'loom' ? (
          <>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12 }}>
              {REELS.map((reel, r) => (
                <div key={r} style={{ textAlign: 'center' }}>
                  <div style={{ height: 120, borderRadius: 14, border: '1px solid var(--hair)', background: 'linear-gradient(180deg,#07070b 0%,#141831 50%,#07070b 100%)', overflow: 'hidden', display: 'flex', flexDirection: 'column', justifyContent: 'center', boxShadow: 'inset 0 0 30px rgba(217,178,107,.15)' }}>
                    <div className="muted hero" style={{ fontSize: 16, opacity: 0.35 }}>{reel[(idx[r] - 1 + reel.length) % reel.length]}</div>
                    <div className="hero" style={{ fontSize: 28, color: locks[r] ? 'var(--gilt)' : 'var(--aurora-white)', textShadow: '0 0 18px rgba(234,248,255,.4)' }}>{r === 1 ? `-${reel[idx[r]]}` : reel[idx[r]]}</div>
                    <div className="muted hero" style={{ fontSize: 16, opacity: 0.35 }}>{reel[(idx[r] + 1) % reel.length]}</div>
                  </div>
                  <button className={`tab ${locks[r] ? 'active' : ''}`} style={{ marginTop: 8 }} onClick={() => setLocks(locks.map((l, k) => (k === r ? !l : l)))} aria-pressed={locks[r]}>
                    {locks[r] ? '🔒 Locked' : 'Lock reel'}
                  </button>
                </div>
              ))}
            </div>
            <div style={{ textAlign: 'center', marginTop: 16 }}><Btn onClick={spin} disabled={spinning}>Spin the Loom</Btn></div>
          </>
        ) : (
          <input type="text" value={typed} onChange={(e) => setTyped(e.target.value)} placeholder="House of…" maxLength={40} autoFocus aria-label="Company name" />
        )}
        <Divider label="Your seal" />
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 16 }}>
          <Sigil name={name || 'House'} size={72} />
          <div className="hero" style={{ fontSize: 30, fontStyle: 'italic' }}>{name || '…'}</div>
        </div>
        {!valid && name.length > 0 && <p style={{ color: 'var(--ember)', textAlign: 'center' }}>That name cannot be embossed. Try another.</p>}
        <div style={{ textAlign: 'center', marginTop: 16 }}>
          <Btn primary disabled={!valid || spinning} onClick={() => { set({ house: name }); audio.chime(0.6); go('draw'); }}>Emboss the Seal</Btn>
        </div>
      </div>
    </div>
  );
}

// ───────── 03 · Product Draw ─────────
export function Crystal({ mineral, size = 28 }: { mineral: Mineral; size?: number }) {
  const g = MINERAL_GLOW[mineral];
  return (
    <span aria-hidden style={{
      display: 'inline-block', width: size, height: size * 1.4, clipPath: 'polygon(50% 0, 100% 38%, 80% 100%, 20% 100%, 0 38%)',
      background: `linear-gradient(150deg, ${g.core}, ${g.color} 55%, #07070b)`, filter: `drop-shadow(0 0 ${size / 3}px ${g.color})`, boxShadow: `0 0 20px ${g.color}`,
    }} />
  );
}

export function DrawStage() {
  const [hover, setHover] = useState<number | null>(null);
  const [picked, setPicked] = useState<number | null>(null);
  const [orbit, setOrbit] = useState<number | null>(null);
  const [mouse, setMouse] = useState({ x: 50, y: 50 });
  const set = useGame((s) => s.set);
  const go = useGame((s) => s.go);
  const spinning = useRef(false);

  const spinOrrery = () => {
    if (spinning.current) return;
    spinning.current = true;
    setPicked(null);
    const target = Math.floor(Math.random() * PRODUCTS.length);
    const total = 18 + target;
    let n = 0;
    const tick = () => {
      n++;
      setOrbit(n % PRODUCTS.length);
      audio.click();
      if (n < total) setTimeout(tick, 50 + Math.pow(n / total, 2.6) * 320);
      else { spinning.current = false; setPicked(n % PRODUCTS.length); audio.chime(1); }
    };
    tick();
  };

  const active = picked ?? orbit ?? hover;
  return (
    <div className="stage" onMouseMove={(e) => setMouse({ x: (e.clientX / window.innerWidth) * 100, y: (e.clientY / window.innerHeight) * 100 })}>
      <StageHeader chapter="Step 3 · Your product" title="Choose what you will make" sub="Pick a product, or spin for a random one." />
      <div style={{ position: 'absolute', top: '27%', left: 0, right: 0, display: 'flex', justifyContent: 'center', perspective: 1400 }}>
        {PRODUCTS.map((p, k) => {
          const mid = (PRODUCTS.length - 1) / 2;
          const flipped = picked === k;
          const lift = active === k;
          return (
            <button
              key={p.id}
              onMouseEnter={() => { setHover(k); audio.click(); }}
              onMouseLeave={() => setHover(null)}
              onClick={() => { setPicked(k); setOrbit(null); audio.chime(0.9); }}
              aria-label={`${p.name}: ${p.subtitle}`}
              style={{
                width: 175, height: 300, margin: '0 -14px', border: 'none', padding: 0, background: 'none', cursor: 'pointer',
                transform: `rotateZ(${(k - mid) * 6}deg) translateY(${Math.abs(k - mid) * 10 - (lift ? 36 : 0)}px) rotateY(${flipped ? 180 : lift ? (mouse.x - 50) / 5 : 0}deg) rotateX(${lift ? (50 - mouse.y) / 8 : 0}deg)`,
                transition: 'transform .6s cubic-bezier(.2,.8,.2,1)', transformStyle: 'preserve-3d', position: 'relative', zIndex: lift ? 3 : 1,
              }}
            >
              <div style={{ ...cardFace, backfaceVisibility: 'hidden', background: `radial-gradient(circle at ${mouse.x}% ${mouse.y}%, rgba(255,241,184,.35), transparent 40%), linear-gradient(160deg,#151a36,#07070b)` }}>
                <div style={{ border: '1px solid var(--gilt)', borderRadius: 10, position: 'absolute', inset: 8 }} />
                <div className="italiana" style={{ fontSize: 11, color: 'var(--gilt)', marginTop: 18 }}>{['I', 'II', 'III', 'IV', 'V', 'VI'][k]}</div>
                <Constellation seed={k} />
                <div className="hero" style={{ fontSize: 19, fontStyle: 'italic', padding: '0 14px' }}>{p.name}</div>
                <div className="muted" style={{ fontSize: 12.5, marginTop: 4 }}>{p.subtitle}</div>
              </div>
              <div style={{ ...cardFace, transform: 'rotateY(180deg)', backfaceVisibility: 'hidden', background: 'linear-gradient(160deg,#0e1020,#07070b)', justifyContent: 'center', gap: 10 }}>
                <div className="italiana" style={{ fontSize: 11, color: 'var(--gilt)' }}>Bill of Materials</div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, justifyContent: 'center', padding: 10 }}>
                  {p.bom.map((b) => (
                    <div key={b.mineral} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4, width: 60 }}>
                      <Crystal mineral={b.mineral} size={18} />
                      <span style={{ fontSize: 12 }}>{MINERAL_LABEL[b.mineral]}</span>
                    </div>
                  ))}
                </div>
              </div>
            </button>
          );
        })}
      </div>
      <div style={{ position: 'absolute', bottom: 70, left: 0, right: 0, display: 'flex', justifyContent: 'center', gap: 12 }}>
        <Btn onClick={spinOrrery}>Spin the Orrery</Btn>
        <Btn primary disabled={picked === null} onClick={() => { set({ productId: PRODUCTS[picked!].id }); go('manifest'); }}>
          {picked !== null ? `Take ${PRODUCTS[picked].name}` : 'Choose a card'}
        </Btn>
      </div>
    </div>
  );
}

const cardFace: React.CSSProperties = {
  position: 'absolute', inset: 0, borderRadius: 14, border: '1px solid var(--hair)', display: 'flex', flexDirection: 'column', alignItems: 'center',
  boxShadow: '0 30px 60px rgba(0,0,0,.6), inset 0 0 40px rgba(217,178,107,.08)', color: 'var(--aurora-white)', textAlign: 'center',
};

function Constellation({ seed }: { seed: number }) {
  let s = seed * 9301 + 49297;
  const r = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  const pts = Array.from({ length: 7 }, () => [20 + r() * 100, 20 + r() * 110]);
  return (
    <svg width={140} height={150} aria-hidden>
      <polyline points={pts.map((p) => p.join(',')).join(' ')} fill="none" stroke="rgba(217,178,107,.5)" strokeWidth={0.8} />
      {pts.map(([x, y], i) => <circle key={i} cx={x} cy={y} r={i % 3 ? 1.6 : 2.6} fill="#EAF8FF" style={{ filter: 'drop-shadow(0 0 4px #3CF2D6)' }} />)}
    </svg>
  );
}

// ───────── 04 · Manifest ─────────
export function ManifestStage() {
  const productId = useGame((s) => s.productId);
  const startGame = useGame((s) => s.startGame);
  const go = useGame((s) => s.go);
  const say = useGame((s) => s.say);
  const p = PRODUCTS.find((x) => x.id === productId);
  if (!p) return null;
  const tot = p.bom.reduce((a, b) => a + b.qty, 0);
  return (
    <div className="stage">
      <StageHeader chapter="IV · The Manifest" title={p.name} sub={p.subtitle} />
      <div className="glass" style={{ position: 'absolute', top: '27%', left: '50%', transform: 'translateX(-50%)', width: 760, padding: 28 }}>
        <p className="narr" style={{ fontSize: 24, textAlign: 'center', fontStyle: 'italic', margin: '0 0 18px' }}>“{p.manifestLine}”</p>
        <div style={{ display: 'grid', gridTemplateColumns: `repeat(${Math.min(p.bom.length, 4)}, 1fr)`, gap: 18 }}>
          {p.bom.map((b, k) => {
            const top = p.topProducerShare[b.mineral];
            return (
              <div key={b.mineral} style={{ textAlign: 'center', animation: `rise .7s ${k * 0.12}s ease both` }}>
                <Crystal mineral={b.mineral} size={34} />
                <div className="hero" style={{ fontSize: 20, marginTop: 8 }}>{MINERAL_LABEL[b.mineral]}</div>
                <div className="num" style={{ color: 'var(--gilt)' }}>{Math.round((b.qty / tot) * 100)}% <span className="muted" style={{ fontSize: 12 }}>of BOM</span></div>
                <div className="muted" style={{ fontSize: 12.5 }}>{MINERAL_GLOW[b.mineral].form}</div>
                {top && (
                  <div style={{ fontSize: 12.5, marginTop: 4 }}>
                    <span className="num" style={{ color: top.share >= 0.6 ? 'var(--ember)' : 'var(--aurora-white)' }}>{Math.round(top.share * 100)}%</span> from {top.country}
                    {b.mineral !== 'cobalt' && <span className="muted" title="Approximate; verify before release"> ≈</span>}
                  </div>
                )}
              </div>
            );
          })}
        </div>
        <p className="muted" style={{ fontSize: 12, textAlign: 'center', marginTop: 16 }}>Top-producer shares: cobalt is sourced (Appendix A). The figures marked ≈ are approximate mine-production shares and should be verified before release.</p>
        <div style={{ textAlign: 'center', marginTop: 8 }}>
          <Btn primary onClick={() => { startGame(); say('atlas'); go('atlas'); }}>Open the Site Atlas</Btn>
        </div>
      </div>
    </div>
  );
}
