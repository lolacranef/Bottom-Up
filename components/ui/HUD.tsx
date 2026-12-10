'use client';
import { useEffect, useMemo, useState } from 'react';
import { ENVOY_BY_ID } from '@/engine/data/envoys';
import { LogoMark } from './Logo';
import { EVENTS } from '@/engine/data/events';
import { chainComponents, eChainOf, reckon } from '@/engine/scoring';
import { audio } from '@/lib/audio';
import { useGame, type WireItem } from '@/lib/store';
import { Sigil } from './kit';
import { money } from '@/engine/crises';

export function HUD() {
  const stage = useGame((s) => s.stage);
  const game = useGame((s) => s.game);
  const house = useGame((s) => s.house);
  const envoyId = useGame((s) => s.envoy);
  const line = useGame((s) => s.line);
  const settings = useGame((s) => s.settings);
  const setSettings = useGame((s) => s.setSettings);
  const set = useGame((s) => s.set);
  useGame((s) => s.tick);
  const [board, setBoard] = useState(false);
  const envoy = envoyId ? ENVOY_BY_ID[envoyId] : undefined;
  const inGame = !!game && !['threshold', 'envoy', 'house', 'draw', 'unveiling'].includes(stage);

  const rows = useMemo(() => {
    if (!game) return [];
    return game.players.map((p) => {
      const comps = chainComponents(p.chain, game.product, { revealed: p.isBot ? undefined : p.revealed });
      const ev = p.history.length ? reckon(p, game.product).enduringValue : 0;
      return { id: p.id, house: p.house, cash: p.cash, ev, e: p.history.length ? eChainOf(comps, 'visible') : 0, human: !p.isBot };
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [game, game?.round, game?.phase, stage]);

  return (
    <>
      {/* top bar */}
      <div style={{ position: 'fixed', top: 18, left: 22, right: 22, display: 'flex', alignItems: 'center', justifyContent: 'space-between', zIndex: 5, pointerEvents: 'none' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, pointerEvents: 'auto' }}>
          {house && <Sigil name={house} size={40} />}
          <div>
            {house ? <div className="hero" style={{ fontSize: 19, fontStyle: 'italic' }}>{house}</div> : <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}><LogoMark size={34} /><div className="wordmark" style={{ fontSize: 18, color: 'var(--gilt)' }}>Provenance</div></div>}
            {game && <div className="italiana muted" style={{ fontSize: 11 }}>{game.product.name}</div>}
          </div>
        </div>
        {inGame && game && (
          <div className="glass" style={{ padding: '8px 18px', display: 'flex', gap: 22, alignItems: 'center', pointerEvents: 'auto' }}>
            <span className="italiana" style={{ fontSize: 12 }}>Round <span className="num">{Math.min(game.round, game.config.rounds)}</span> / {game.config.rounds}</span>
            {rows.find((r) => r.human) && (
              <>
                <Stat label="Money in the bank" v={money(rows.find((r) => r.human)!.cash)} color="var(--gilt)" />
                <Stat label="Company value" v={money(rows.find((r) => r.human)!.ev)} color={rows.find((r) => r.human)!.ev < 0 ? 'var(--ember)' : 'var(--veyra-teal)'} />
              </>
            )}
            <button className="tab" onClick={() => setBoard(!board)} aria-expanded={board}>Scoreboard</button>
          </div>
        )}
        <div style={{ display: 'flex', gap: 8, pointerEvents: 'auto' }}>
          {settings.liveIntel && <button className="tab" onClick={() => set({ intelOpen: true })}>Live news</button>}
          <button className="tab" onClick={() => { setSettings({ reducedMotion: !settings.reducedMotion }); }} aria-pressed={settings.reducedMotion} title="Reduced motion">
            {settings.reducedMotion ? 'Animations: less' : 'Animations: on'}
          </button>
          <button className="tab" onClick={() => { const m = !settings.muted; setSettings({ muted: m }); audio.setMuted(m); }} aria-pressed={settings.muted}>
            {settings.muted ? 'Sound: off' : 'Sound: on'}
          </button>
        </div>
      </div>

      {board && game && (
        <div className="glass" style={{ position: 'fixed', top: 78, left: '50%', transform: 'translateX(-50%)', padding: 16, zIndex: 6, minWidth: 460 }}>
          <div className="italiana" style={{ fontSize: 12, marginBottom: 8 }}>Scoreboard: who is winning right now</div>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
            <thead><tr className="muted"><th align="left">Company</th><th align="right">Money</th><th align="right">Company value</th><th align="right">Ethics</th></tr></thead>
            <tbody>
              {[...rows].sort((a, b) => b.ev - a.ev).map((r) => (
                <tr key={r.id} style={{ color: r.human ? 'var(--veyra-teal)' : undefined }}>
                  <td style={{ padding: '4px 0' }}>{r.house}</td>
                  <td align="right" className="num">{money(r.cash)}</td>
                  <td align="right" className="num">{money(r.ev)}</td>
                  <td align="right" className="num">{Math.round(r.e)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* envoy corner */}
      {envoy && !['threshold', 'reveal', 'atlas', 'refinery', 'forge', 'passage', 'adjust', 'preview', 'event', 'voyage', 'market'].includes(stage) && (
        <div className="glass" style={{ position: 'fixed', left: 22, bottom: 56, maxWidth: 360, padding: '12px 16px', display: 'flex', gap: 12, zIndex: 5, alignItems: 'flex-start' }} aria-live="polite">
          <div style={{ fontSize: 28, color: envoy.color, textShadow: `0 0 18px ${envoy.color}`, animation: 'pulse 3s infinite' }} aria-hidden>{envoy.glyph}</div>
          <div>
            <div className="italiana" style={{ fontSize: 11, color: envoy.color }}>{envoy.name}</div>
            <div className="narr" style={{ fontSize: 15, lineHeight: 1.3 }}>{line || envoy.perk}</div>
          </div>
        </div>
      )}

      <Ticker />
    </>
  );
}

const Stat = ({ label, v, color }: { label: string; v: string; color: string }) => (
  <span style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end' }}>
    <span className="italiana muted" style={{ fontSize: 10 }}>{label}</span>
    <span className="num" style={{ color, fontSize: 15 }}>{v}</span>
  </span>
);

/** "The Wire" ticker (spec §18.1). Live headlines when Live Intelligence is on; sourced anchors otherwise. */
function Ticker() {
  const live = useGame((s) => s.settings.liveIntel);
  const wire = useGame((s) => s.wire);
  const set = useGame((s) => s.set);
  const stage = useGame((s) => s.stage);
  useEffect(() => {
    if (!live || wire.length) return;
    fetch('/api/intel/wire').then((r) => r.json()).then((d: { items: WireItem[] }) => set({ wire: d.items ?? [] })).catch(() => {});
  }, [live, wire.length, set]);
  const items: WireItem[] = live && wire.length ? wire : EVENTS.filter((e) => e.anchor).map((e) => ({ title: `${e.title}: ${e.anchor}`, topic: e.category }));
  if (stage === 'threshold') return null;
  const text = items.map((i) => `${i.topic.toUpperCase()} · ${i.title}`).join('     ◆     ');
  return (
    <div style={{ position: 'fixed', bottom: 0, left: 0, right: 0, height: 34, borderTop: '1px solid var(--hair)', background: 'rgba(7,7,11,.75)', overflow: 'hidden', zIndex: 4, display: 'flex', alignItems: 'center' }}>
      <span className="italiana" style={{ fontSize: 11, padding: '0 14px', color: live && wire.length ? 'var(--veyra-teal)' : 'var(--gilt)', whiteSpace: 'nowrap', position: 'relative', zIndex: 1, background: '#0E0C28', alignSelf: 'stretch', display: 'flex', alignItems: 'center', borderRight: '1px solid var(--hair)' }}>{live && wire.length ? '● World news: live' : 'World news'}</span>
      <div className="mono" style={{ whiteSpace: 'nowrap', fontSize: 12.5, animation: 'ticker 120s linear infinite', color: 'var(--muted)' }}>{text}     ◆     {text}</div>
      <style>{`@keyframes ticker { from { transform: translateX(0) } to { transform: translateX(-50%) } }`}</style>
    </div>
  );
}
