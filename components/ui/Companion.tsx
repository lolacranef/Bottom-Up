'use client';
// The Envoy companion: an animated character on the left that springs up whenever you inspect an option,
// speaks, and (for the Cartographer) wields its reveal as a centre-stage ability.
import { useEffect, useState } from 'react';
import { ENVOY_BY_ID } from '@/engine/data/envoys';
import { AXIS_LABELS } from '@/engine/risk';
import { RISK_PLAIN } from './kit';
import type { Envoy, RiskAxis } from '@/engine/types';
import { audio } from '@/lib/audio';
import { useGame } from '@/lib/store';
import { info } from '../stages/info';

const COMPANION_W = 330;

export function EnvoyFigure({ envoy, charging = false, size = 230 }: { envoy: Envoy; charging?: boolean; size?: number }) {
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

export function Companion() {
  useGame((s) => s.tick);
  const envoyId = useGame((s) => s.envoy);
  const line = useGame((s) => s.line);
  const focus = useGame((s) => s.focus);
  const g = useGame((s) => s.game);
  const used = useGame((s) => s.cartoUsedRound);
  const reveal = useGame((s) => s.cartographerReveal);
  const reduced = useGame((s) => s.settings.reducedMotion);
  const [scanning, setScanning] = useState(false);
  const [justRevealed, setJustRevealed] = useState<string | undefined>();
  useEffect(() => { setScanning(false); }, [focus]);
  if (!envoyId || !g) return null;
  const envoy = ENVOY_BY_ID[envoyId];
  const h = g.players.find((p) => p.id === 'human');
  const i = focus ? info(focus) : undefined;
  const isCarto = envoyId === 'cartographer';
  const revealed = !!(focus && h?.revealed.has(focus));
  const canUse = isCarto && g && used !== g.round;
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
      if (hid && Object.values(hid).some(Boolean)) audio.swell(false); else audio.swell(true);
    }, reduced ? 50 : 1400);
  };

  return (
    <div key={focus ?? 'idle'} className="glass companion" style={{ position: 'fixed', left: 22, bottom: 52, width: COMPANION_W, padding: '0 18px 16px', zIndex: 6, overflow: 'visible', animation: reduced ? undefined : 'companionPop .55s cubic-bezier(.2,1.4,.4,1) both', borderColor: `${envoy.color}66` }} aria-live="polite">
      <div style={{ display: 'flex', justifyContent: 'center', marginTop: -175, pointerEvents: 'none' }}>
        <EnvoyFigure envoy={envoy} charging={scanning} size={265} />
      </div>
      <div className="italiana" style={{ fontSize: 12, color: envoy.color, textAlign: 'center', marginTop: 2 }}>{envoy.name}</div>
      <div className="narr" style={{ fontSize: 18, lineHeight: 1.4, textAlign: 'center', margin: '6px 0 10px', color: '#F3F7FA' }}>
        {scanning ? 'The rings turn. Upstream ledgers rise like stars…' : i ? (line || `Let me read ${i.label} for you.`) : (line || envoy.perk)}
      </div>

      {isCarto && i && (
        <div style={{ borderTop: '1px solid var(--hair)', paddingTop: 12 }}>
          {!revealed && canUse && (
            <button className="btn carto-btn" onClick={doReveal} disabled={scanning} style={{ width: '100%', '--c': envoy.color } as React.CSSProperties}>
              ✧ {scanning ? 'Charting the upstream…' : 'Reveal hidden risk'}
            </button>
          )}
          {!revealed && canUse && <div className="muted" style={{ fontSize: 13, textAlign: 'center', marginTop: 6 }}>One reading per round · {i.label}</div>}
          {!revealed && !canUse && <div className="muted" style={{ fontSize: 14, textAlign: 'center' }}>✧ The astrolabe recharges next round.</div>}
          {revealed && (
            <div style={{ textAlign: 'center', animation: justRevealed === focus && !reduced ? 'companionPop .5s ease both' : undefined }}>
              {hiddenEntries.length ? (
                <>
                  <div style={{ fontSize: 15, fontWeight: 700, color: 'var(--lilac-core)', letterSpacing: '.04em' }}>HIDDEN RISK UNCOVERED</div>
                  <div style={{ display: 'flex', gap: 6, justifyContent: 'center', flexWrap: 'wrap', marginTop: 8 }}>
                    {hiddenEntries.map(([a, v]) => <span key={a} className="chip violet" style={{ fontSize: 14 }} title={AXIS_LABELS[a]}>{RISK_PLAIN[a].name} +{v}</span>)}
                  </div>
                </>
              ) : (
                <div style={{ fontSize: 15, fontWeight: 700, color: 'var(--veyra-teal)', letterSpacing: '.04em' }}>✦ CLEAN UPSTREAM: NOTHING HIDDEN</div>
              )}
            </div>
          )}
        </div>
      )}
      {!isCarto && i && <div className="muted" style={{ fontSize: 13.5, textAlign: 'center', borderTop: '1px solid var(--hair)', paddingTop: 10 }}>{envoy.perk}</div>}
    </div>
  );
}

/** A big, unmissable "next step" call to action once a stage is complete. */
export function NextCTA({ ready, label, hint, onGo }: { ready: boolean; label: string; hint: string; onGo: () => void }) {
  if (!ready) return null;
  return (
    <div style={{ position: 'fixed', bottom: 58, left: `calc(${COMPANION_W + 22}px + (100vw - ${COMPANION_W + 22}px - min(620px, 44vw) - 22px) / 2)`, transform: 'translateX(-50%)', zIndex: 7, textAlign: 'center' }}>
      <div style={{ animation: 'companionPop .6s cubic-bezier(.2,1.4,.4,1) both' }}>
      <div className="narr" style={{ fontSize: 17, fontStyle: 'italic', color: '#F4E6C4', marginBottom: 10, textShadow: '0 2px 12px rgba(0,0,0,.9)' }}>{hint}</div>
      <button className="btn primary next-cta" onClick={() => { audio.chime(1.1); onGo(); }}>{label} →</button>
      </div>
    </div>
  );
}
