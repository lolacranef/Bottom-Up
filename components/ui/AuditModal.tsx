'use client';
// Audits: pick a supplier in your chain, then pick how deeply to check it.
import { useState } from 'react';
import { createPortal } from 'react-dom';
import { money, type Findings } from '@/engine/crises';
import { TUNING, chainComponents, type Component } from '@/engine/scoring';
import type { RiskAxis } from '@/engine/types';
import { audio } from '@/lib/audio';
import { useGame } from '@/lib/store';
import { Investigation, findingsSummary } from './Investigation';
import { EBadge, RISK_PLAIN } from './kit';
import { info } from '../stages/info';

const TIERS = [
  { id: 'paper', name: 'Paperwork review', cost: 4, lines: ['A consultant reads the supplier’s documents.', 'Cheap, but finds hidden problems only about half the time.'] },
  { id: 'visit', name: 'Visit the site yourself', cost: 10, lines: ['Travel there and choose where to look for evidence.', 'You find what you find: choose your stops well.'] },
  { id: 'surprise', name: 'Surprise independent audit', cost: 18, lines: ['Experts arrive unannounced and check everything.', 'Reveals every hidden risk at this supplier.'] },
] as const;

const short = (l: string) => l.split(':')[0];

export function AuditButton() {
  const [open, setOpen] = useState(false);
  const h = useGame((s) => s.game?.players.find((p) => p.id === 'human'));
  useGame((s) => s.tick);
  return (
    <>
      <button className="btn small" onClick={() => setOpen(true)} title="Check a supplier for hidden problems">🔍 Audit a supplier{h?.audits ? ` (${h.audits} done)` : ''}</button>
      {open && <AuditModal onClose={() => setOpen(false)} />}
    </>
  );
}

function AuditModal({ onClose }: { onClose: () => void }) {
  useGame((s) => s.tick);
  const g = useGame((s) => s.game);
  const draft = useGame((s) => s.draft);
  const spend = useGame((s) => s.spend);
  const draftCost = useGame((s) => s.draftCost);
  const bump = useGame((s) => s.bump);
  const h = g?.players.find((p) => p.id === 'human');
  const [sel, setSel] = useState<Component | null>(null);
  const [visiting, setVisiting] = useState(false);
  const [result, setResult] = useState<{ title: string; lines: string[]; color: string } | null>(null);
  if (!g || !h) return null;
  const comps = chainComponents(draft, g.product, { revealed: h.revealed }).filter((c, i, a) => a.findIndex((x) => x.optionId === c.optionId) === i);
  const room = TUNING.roundBudget - draftCost();

  const hiddenLines = (id: string) => {
    const hid = info(id)?.hidden;
    const e = hid ? (Object.entries(hid) as [RiskAxis, number][]).filter(([, v]) => v) : [];
    return e.length ? e.map(([a, v]) => `Hidden ${RISK_PLAIN[a].name.toLowerCase()} risk (+${v}): ${RISK_PLAIN[a].hint.toLowerCase()}`) : [];
  };

  const run = (tier: (typeof TIERS)[number]) => {
    if (!sel) return;
    spend(tier.cost);
    audio.chime(0.9);
    if (tier.id === 'visit') { setVisiting(true); return; }
    const hid = hiddenLines(sel.optionId);
    const found = tier.id === 'surprise' || Math.random() < 0.5;
    if (hid.length && found) {
      h.revealed.add(sel.optionId); bump();
      setResult({ title: `Problems found at ${short(sel.label)}`, lines: [...hid, 'This is now shown in your ethics score. Consider switching or fixing it.'], color: '#FF6A55' });
    } else if (hid.length) {
      setResult({ title: 'The paperwork looked fine', lines: ['But paperwork can be faked. A site visit or surprise audit would be more certain.'], color: '#E8C27A' });
    } else {
      h.revealed.add(sel.optionId); bump();
      setResult({ title: `${short(sel.label)} is clean`, lines: ['Nothing is hidden here. What you see in the ethics score is the full picture.'], color: '#3CF2D6' });
    }
  };

  const onFindings = (f: Findings) => {
    setVisiting(false);
    if (f.hiddenFound || f.serious.length) h.revealed.add(f.optionId);
    bump();
    const s = findingsSummary(f);
    setResult({ title: s.headline, lines: f.hiddenFound ? ['You uncovered something the supplier was hiding. Your ethics score now reflects it.'] : f.serious.length ? ['These problems were already known, but now you have seen them yourself.'] : ['Nothing you checked was hidden. You could have missed something in the places you didn’t visit.'], color: s.color });
  };

  if (visiting && sel) return <Investigation optionId={sel.optionId} onDone={onFindings} />;

  return createPortal(
    <div style={{ position: 'fixed', inset: 0, zIndex: 30, background: 'rgba(4,3,16,.78)', backdropFilter: 'blur(5px)', display: 'flex', alignItems: 'center', justifyContent: 'center', pointerEvents: 'auto' }} role="dialog" aria-label="Audit a supplier">
      <div className="glass" style={{ width: 'min(860px, 92vw)', maxHeight: '88vh', overflow: 'auto', padding: 24, background: 'linear-gradient(180deg, rgba(22,18,56,.97), rgba(10,8,30,.98))', animation: 'rise .4s ease both' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
          <div>
            <div className="italiana" style={{ fontSize: 13, color: 'var(--gilt)' }}>Audit a supplier</div>
            <h2 className="hero" style={{ fontSize: 30, margin: '2px 0 4px', fontStyle: 'italic' }}>What is really going on upstream?</h2>
          </div>
          <button className="btn small" onClick={onClose}>Close</button>
        </div>
        <p style={{ fontSize: 15.5, color: 'rgba(234,248,255,.85)', margin: '0 0 14px' }}>Suppliers don’t always tell you everything. An audit can uncover hidden problems before a journalist or a customs officer does. Budget left this round: <b className="num">{money(room)}</b>.</p>
        {result ? (
          <div style={{ borderLeft: `4px solid ${result.color}`, padding: '12px 16px', background: 'rgba(7,6,26,.5)', borderRadius: 10 }}>
            <div style={{ fontSize: 19, fontWeight: 700, color: result.color }}>{result.title}</div>
            {result.lines.map((l, i) => <div key={i} style={{ fontSize: 15.5, marginTop: 6 }}>{l}</div>)}
            <div style={{ display: 'flex', gap: 10, marginTop: 14 }}>
              <button className="btn small" onClick={() => { setResult(null); setSel(null); }}>Audit another supplier</button>
              <button className="btn small primary" onClick={onClose}>Done</button>
            </div>
          </div>
        ) : !sel ? (
          <div style={{ display: 'grid', gap: 8 }}>
            <div className="italiana" style={{ fontSize: 12 }}>1 · Choose a supplier</div>
            {comps.length === 0 && <p className="muted">Pick some suppliers first.</p>}
            {comps.map((c) => {
              const checked = h.revealed.has(c.optionId);
              return (
                <button key={c.optionId} className="option" onClick={() => setSel(c)} style={{ gridTemplateColumns: '1fr auto' }}>
                  <span style={{ fontSize: 16, fontWeight: 600 }}>{short(c.label)} <span className="muted" style={{ fontSize: 13, fontWeight: 500 }}>· {c.kind === 'site' ? 'mine' : c.kind === 'forge' ? 'factory' : c.kind}</span></span>
                  <span style={{ display: 'flex', gap: 8, alignItems: 'center' }}>{checked ? <span className="chip aurora">Checked</span> : <span className="chip">Not checked</span>}<EBadge E={c.eVisible} /></span>
                </button>
              );
            })}
          </div>
        ) : (
          <div>
            <div className="italiana" style={{ fontSize: 12 }}>2 · How deeply do you want to check {short(sel.label)}?</div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12, marginTop: 10 }}>
              {TIERS.map((t) => {
                const ok = t.cost <= room;
                return (
                  <button key={t.id} className="option" disabled={!ok} onClick={() => run(t)} style={{ display: 'block', textAlign: 'left', padding: 16, opacity: ok ? 1 : 0.5 }}>
                    <div style={{ fontSize: 17, fontWeight: 700 }}>{t.name}</div>
                    <div className="num" style={{ color: 'var(--gilt)', fontSize: 18, margin: '4px 0 8px' }}>{money(t.cost)}</div>
                    {t.lines.map((l) => <div key={l} style={{ fontSize: 14, color: 'rgba(234,248,255,.85)', marginTop: 3 }}>{l}</div>)}
                    {!ok && <div style={{ fontSize: 13, color: 'var(--ember)', marginTop: 6 }}>Not enough budget</div>}
                  </button>
                );
              })}
            </div>
            <button className="btn small" style={{ marginTop: 12 }} onClick={() => setSel(null)}>← Pick a different supplier</button>
          </div>
        )}
      </div>
    </div>,
    document.body,
  );
}
