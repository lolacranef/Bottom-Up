'use client';
// Spec §18.2 — The Intel Lens: look up a REAL company in Sayari's graph. Educational, separate from the
// fictional in-game suppliers. Flags are presented as Sayari's reported data, never the game's accusation.
import { useState } from 'react';
import { useGame } from '@/lib/store';
import { Btn } from './kit';

interface Candidate { id: string; label: string; country?: string; identifiers?: string[]; type?: string }
interface Flag { id: string; axis: string; label: string; definition?: string }
interface Summary { label: string; country?: string; flags: Flag[]; retrieved: string; url?: string }

export function IntelLens() {
  const open = useGame((s) => s.intelOpen);
  const set = useGame((s) => s.set);
  const [q, setQ] = useState('');
  const [cands, setCands] = useState<Candidate[] | null>(null);
  const [sum, setSum] = useState<Summary | null>(null);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  if (!open) return null;

  const search = async () => {
    setBusy(true); setErr(''); setSum(null);
    try {
      const r = await fetch(`/api/intel/lens?q=${encodeURIComponent(q)}`);
      const d = await r.json();
      if (!r.ok) throw new Error(d.error ?? 'Lookup failed');
      setCands(d.candidates);
    } catch (e) { setErr((e as Error).message); } finally { setBusy(false); }
  };
  const pick = async (id: string) => {
    setBusy(true); setErr('');
    try {
      const r = await fetch(`/api/intel/lens?id=${encodeURIComponent(id)}`);
      const d = await r.json();
      if (!r.ok) throw new Error(d.error ?? 'Lookup failed');
      setSum(d);
    } catch (e) { setErr((e as Error).message); } finally { setBusy(false); }
  };

  return (
    <div className="glass scroll" role="dialog" aria-label="Intel Lens" style={{ position: 'fixed', right: 22, top: 78, bottom: 50, width: 420, padding: 20, zIndex: 20 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div className="hero" style={{ fontSize: 24, fontStyle: 'italic' }}>The Intel Lens</div>
        <button className="tab" onClick={() => set({ intelOpen: false })}>Close</button>
      </div>
      <p className="muted" style={{ fontSize: 13 }}>
        Look up a <b>real</b> company in Sayari&apos;s knowledge graph. In-game suppliers are fictional. Everything shown here is
        Sayari&apos;s reported data, with definitions, and is not an accusation by this game.
      </p>
      <div style={{ display: 'flex', gap: 8 }}>
        <input type="text" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Company name" style={{ fontSize: 15, padding: 10 }} onKeyDown={(e) => e.key === 'Enter' && q && search()} />
        <Btn small onClick={search} disabled={!q || busy}>Search</Btn>
      </div>
      {err && <p style={{ color: 'var(--ember)' }}>{err}</p>}
      {cands && !sum && (
        <div style={{ marginTop: 12 }}>
          <div className="italiana" style={{ fontSize: 11 }}>Choose the right legal entity. Matches are never auto-merged.</div>
          {cands.length === 0 && <p className="muted">No matches.</p>}
          {cands.map((c) => (
            <button key={c.id} className="option" style={{ marginTop: 8 }} onClick={() => pick(c.id)}>
              <span>{c.label}<br /><span className="muted mono" style={{ fontSize: 12 }}>{[c.type, c.country, ...(c.identifiers ?? [])].filter(Boolean).join(' · ')}</span></span>
            </button>
          ))}
        </div>
      )}
      {sum && (
        <div style={{ marginTop: 14 }}>
          <div className="hero" style={{ fontSize: 18 }}>{sum.label}</div>
          <div className="muted mono" style={{ fontSize: 12 }}>{sum.country} · retrieved {sum.retrieved} · source: Sayari</div>
          {sum.flags.length === 0 && <p className="muted">Sayari reports no mapped risk flags for this entity.</p>}
          {sum.flags.map((f) => (
            <div key={f.id} style={{ marginTop: 10, borderLeft: '2px solid var(--violet-smoke)', paddingLeft: 10 }}>
              <div className="mono" style={{ fontSize: 12.5 }}><span className="chip violet">{f.axis}</span> {f.id}</div>
              <div style={{ fontSize: 13 }}>{f.label}</div>
              {f.definition && <div className="muted" style={{ fontSize: 12.5 }}>{f.definition}</div>}
              {f.id.includes('subtier') && <div className="muted" style={{ fontSize: 12.5 }}>“Subtier” means exposure somewhere upstream in the entity&apos;s supply network, not necessarily its own operations.</div>}
            </div>
          ))}
          {sum.url && <p><a href={sum.url} target="_blank" rel="noreferrer">View in Sayari Graph ↗</a></p>}
          <Btn small onClick={() => setSum(null)}>Back to matches</Btn>
        </div>
      )}
    </div>
  );
}
