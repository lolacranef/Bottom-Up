'use client';
// Field investigation: travel to a mine, refinery, factory or ship, choose where to look, and find evidence.
// What you find depends on the supplier's real risk profile, including hidden risks.
import { useState } from 'react';
import { createPortal } from 'react-dom';
import { PROCESSOR_BY_ID, ROUTE_BY_ID } from '@/engine/data/processors';
import { SITE_BY_ID } from '@/engine/data/sites';
import { ENVOY_BY_ID } from '@/engine/data/envoys';
import type { Findings } from '@/engine/crises';
import { addRisk, zeroRisk } from '@/engine/risk';
import type { RiskAxis, RiskVector } from '@/engine/types';
import { audio } from '@/lib/audio';
import { useGame } from '@/lib/store';
import { Vista, vistaFor } from '../vista/Vista';
import { RISK_PLAIN, hashStr } from './kit';

type Place = 'site' | 'plant' | 'sea';
const SPOTS: Record<Place, { axis: RiskAxis; name: string; x: number; y: number }[]> = {
  site: [
    { axis: 'CON', name: 'Road checkpoint', x: 10, y: 52 }, { axis: 'GOV', name: 'Permit office', x: 34, y: 44 },
    { axis: 'LAB', name: 'Workers’ housing', x: 20, y: 74 }, { axis: 'CHK', name: 'Truck yard', x: 50, y: 70 },
    { axis: 'SAN', name: 'Export paperwork', x: 66, y: 50 }, { axis: 'ENV', name: 'River below the mine', x: 82, y: 80 },
  ],
  plant: [
    { axis: 'CON', name: 'Ore intake records', x: 12, y: 54 }, { axis: 'GOV', name: 'Manager’s office', x: 34, y: 42 },
    { axis: 'LAB', name: 'Factory floor', x: 48, y: 66 }, { axis: 'CHK', name: 'Loading dock', x: 70, y: 74 },
    { axis: 'SAN', name: 'Customs papers', x: 62, y: 44 }, { axis: 'ENV', name: 'Waste-water pipe', x: 86, y: 80 },
  ],
  sea: [
    { axis: 'CON', name: 'Armed escort logs', x: 14, y: 50 }, { axis: 'GOV', name: 'Port inspectors', x: 30, y: 72 },
    { axis: 'LAB', name: 'Crew quarters', x: 46, y: 70 }, { axis: 'SAN', name: 'Ship tracking log', x: 58, y: 56 },
    { axis: 'CHK', name: 'Route charts', x: 74, y: 44 }, { axis: 'ENV', name: 'Fuel and bilge', x: 86, y: 80 },
  ],
};

const CLUES: Record<RiskAxis, { serious: string[]; warning: string[]; clean: string[] }> = {
  LAB: {
    serious: ['You find ID cards showing workers aged 14 and 15.', 'Workers say their passports were taken and wages held back for months.', 'No helmets or gloves. A worker shows you chemical burns on his hands.'],
    warning: ['Shifts run 12 hours, six days a week. Overtime isn’t always paid.', 'Safety gear exists but is locked in a storeroom.'],
    clean: ['Signed contracts, fair wages and an elected worker committee.'],
  },
  ENV: {
    serious: ['The river runs orange downstream. Dead fish line the banks.', 'Toxic waste is dumped into an unlined pit next to farmland.'],
    warning: ['Dust coats the nearby crops. Water tests are months overdue.'],
    clean: ['Water is tested weekly and the results are posted publicly.'],
  },
  CON: {
    serious: ['Armed men at the checkpoint take a “tax” from every truck.', 'Receipts show payments to a militia commander.'],
    warning: ['Ore from many small mines is mixed together, so its origin is hard to trace.'],
    clean: ['Every bag of ore is tagged and traced back to its mine.'],
  },
  SAN: {
    serious: ['Export papers list a different country of origin than the real one.', 'Payments go through a front company that is on a sanctions list.'],
    warning: ['Some shipments are routed through a third country for no clear reason.'],
    clean: ['Origin documents match the shipments.'],
  },
  GOV: {
    serious: ['A ledger shows regular cash payments to officials for permits.', 'The license was granted without the local community’s required consent.'],
    warning: ['Permit dates don’t line up, and officials won’t explain why.'],
    clean: ['Licenses are public and properly dated.'],
  },
  CHK: {
    serious: ['Ships here switch off their tracking for days at a time.', 'Every route depends on one contested strait.'],
    warning: ['Insurance costs have doubled since last year.'],
    clean: ['Routes are tracked and there are backup routes.'],
  },
};

function profile(id: string): { place: Place; name: string; risk: RiskVector; hidden: Partial<RiskVector> } {
  const s = SITE_BY_ID[id];
  if (s) return { place: 'site', name: s.name, risk: addRisk(s.risk, s.hiddenRisk), hidden: s.hiddenRisk ?? {} };
  const p = PROCESSOR_BY_ID[id];
  if (p) return { place: p.kind === 'carrier' ? 'sea' : 'plant', name: `${p.brand}, ${p.location}`, risk: addRisk(p.risk, p.hiddenRisk), hidden: p.hiddenRisk ?? {} };
  const r = ROUTE_BY_ID[id];
  return { place: 'sea', name: r?.name ?? id, risk: r?.risk ?? zeroRisk(), hidden: {} };
}

const sev = (v: number) => (v >= 55 ? 'serious' : v >= 30 ? 'warning' : 'clean') as 'serious' | 'warning' | 'clean';
const SEV_STYLE = { serious: { c: '#FF6A55', w: 'Evidence of harm' }, warning: { c: '#E8C27A', w: 'Warning signs' }, clean: { c: '#3CF2D6', w: 'Nothing concerning' } };

export function Investigation({ optionId, visits = 3, onDone, onCancel }: { optionId: string; visits?: number; onDone: (f: Findings) => void; onCancel?: () => void }) {
  const envoyId = useGame((s) => s.envoy);
  const reduced = useGame((s) => s.settings.reducedMotion);
  const pr = profile(optionId);
  const spots = SPOTS[pr.place];
  const [log, setLog] = useState<{ axis: RiskAxis; spot: string; text: string; level: 'serious' | 'warning' | 'clean' }[]>([]);
  const [searching, setSearching] = useState<RiskAxis | null>(null);
  const left = visits - log.length;
  const envoy = envoyId ? ENVOY_BY_ID[envoyId] : undefined;
  const carto = envoyId === 'cartographer';
  const spec = vistaFor(optionId);

  const visit = (axis: RiskAxis, spot: string) => {
    if (searching || left <= 0 || log.some((l) => l.axis === axis)) return;
    setSearching(axis);
    audio.whoosh();
    setTimeout(() => {
      const level = sev(pr.risk[axis]);
      const pool = CLUES[axis][level];
      const text = pool[hashStr(optionId + axis) % pool.length];
      setLog((l) => [...l, { axis, spot, text, level }]);
      setSearching(null);
      if (level === 'serious') audio.thud(); else audio.chime(level === 'clean' ? 1.2 : 0.8);
    }, reduced ? 80 : 1100);
  };

  const finish = () => {
    const findings: Findings = {
      optionId,
      serious: log.filter((l) => l.level === 'serious').map((l) => l.axis),
      warnings: log.filter((l) => l.level === 'warning').map((l) => l.axis),
      clean: log.filter((l) => l.level === 'clean').map((l) => l.axis),
      hiddenFound: log.some((l) => (pr.hidden[l.axis] ?? 0) > 0),
    };
    onDone(findings);
  };

  return createPortal(
    <div style={{ position: 'fixed', inset: 0, zIndex: 30, background: 'rgba(4,3,16,.82)', backdropFilter: 'blur(6px)', display: 'flex', alignItems: 'center', justifyContent: 'center', pointerEvents: 'auto' }} role="dialog" aria-label="Field investigation">
      <div className="glass" style={{ width: 'min(1180px, 94vw)', maxHeight: '92vh', overflow: 'auto', padding: 22, display: 'grid', gridTemplateColumns: 'minmax(0, 1.7fr) minmax(280px, 1fr)', gap: 20, background: 'linear-gradient(180deg, rgba(22,18,56,.97), rgba(10,8,30,.98))', animation: 'rise .5s ease both' }}>
        <div>
          <div className="italiana" style={{ fontSize: 13, color: 'var(--gilt)' }}>Field investigation</div>
          <div className="hero" style={{ fontSize: 30, fontStyle: 'italic', lineHeight: 1.1 }}>{pr.name}</div>
          <p style={{ fontSize: 16, margin: '6px 0 12px', color: 'rgba(234,248,255,.88)' }}>You have time to check <b>{visits} places</b>. Click a spot to search it. Each place tells you about a different kind of risk.</p>
          <div style={{ position: 'relative' }}>
            {spec && <Vista spec={spec} E={60} label={false} />}
            {spots.map((s) => {
              const done = log.find((l) => l.axis === s.axis);
              const hint = carto && (pr.hidden[s.axis] ?? 0) > 0 && !done;
              const col = done ? SEV_STYLE[done.level].c : hint ? '#B9A3FF' : '#FFF1B8';
              return (
                <button key={s.axis} onClick={() => visit(s.axis, s.name)} disabled={!!done || left <= 0 || !!searching}
                  style={{ position: 'absolute', left: `${s.x}%`, top: `${s.y}%`, transform: 'translate(-50%,-50%)', background: 'rgba(8,7,26,.78)', border: `2px solid ${col}`, color: '#F3F7FA', borderRadius: 999, padding: '6px 12px 6px 8px', fontSize: 13.5, fontWeight: 700, cursor: done || left <= 0 ? 'default' : 'pointer', display: 'flex', gap: 7, alignItems: 'center', boxShadow: `0 0 18px ${col}66`, opacity: !done && left <= 0 ? 0.45 : 1 }}>
                  <span style={{ width: 12, height: 12, borderRadius: '50%', background: col, boxShadow: `0 0 10px ${col}`, animation: !done && left > 0 ? 'pulse 1.6s ease-in-out infinite' : undefined }} />
                  {searching === s.axis ? 'Searching…' : s.name}
                </button>
              );
            })}
          </div>
          {carto && <p style={{ fontSize: 14, color: '#B9A3FF', marginTop: 10 }}>✧ Your Cartographer marks spots where something is being hidden in violet.</p>}
        </div>
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
            <div className="italiana" style={{ fontSize: 13, color: 'var(--gilt)' }}>Your notebook</div>
            <div className="num" style={{ fontSize: 15 }}>{left} visit{left === 1 ? '' : 's'} left</div>
          </div>
          <div style={{ flex: 1, display: 'grid', gap: 10, alignContent: 'start', marginTop: 10 }}>
            {log.length === 0 && <p className="muted" style={{ fontSize: 15 }}>Nothing yet. Pick where to look first.{envoy ? ` ${envoy.name.replace('The ', '')} suggests starting with the people: workers’ conditions are the most common hidden problem.` : ''}</p>}
            {log.map((l, i) => (
              <div key={i} style={{ borderLeft: `4px solid ${SEV_STYLE[l.level].c}`, padding: '8px 12px', background: 'rgba(7,6,26,.5)', borderRadius: 8, animation: 'rise .4s ease both' }}>
                <div style={{ fontSize: 12.5, color: SEV_STYLE[l.level].c, fontWeight: 700, letterSpacing: '.04em' }}>{l.spot.toUpperCase()} · {SEV_STYLE[l.level].w}</div>
                <div style={{ fontSize: 15.5, marginTop: 3, color: '#F3F7FA' }}>{l.text}</div>
                <div className="muted" style={{ fontSize: 12.5, marginTop: 2 }}>Risk type: {RISK_PLAIN[l.axis].name}</div>
              </div>
            ))}
          </div>
          <div style={{ display: 'flex', gap: 10, marginTop: 14 }}>
            {onCancel && log.length === 0 && <button className="btn small" onClick={onCancel}>Cancel</button>}
            <button className="btn primary" style={{ flex: 1 }} disabled={log.length === 0 || !!searching} onClick={finish}>{left > 0 ? 'Leave with what you found' : 'Write up your findings →'}</button>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}

/** Plain summary of findings. */
export function findingsSummary(f: Findings): { headline: string; color: string } {
  if (f.serious.length) return { headline: `You found evidence of ${f.serious.map((a) => RISK_PLAIN[a].name.toLowerCase()).join(' and ')}.`, color: '#FF6A55' };
  if (f.warnings.length) return { headline: `Warning signs (${f.warnings.map((a) => RISK_PLAIN[a].name.toLowerCase()).join(', ')}), but no hard evidence of harm.`, color: '#E8C27A' };
  return { headline: 'Everything you checked looked clean.', color: '#3CF2D6' };
}
