import { PROCESSOR_BY_ID, ROUTE_BY_ID } from '@/engine/data/processors';
import { SITE_BY_ID } from '@/engine/data/sites';
import type { RiskVector, Source } from '@/engine/types';

export interface Info {
  id: string; label: string; sub: string; cost: number; risk: RiskVector; hidden?: Partial<RiskVector>; text: string;
  sources?: Source[]; verify?: boolean; volatile?: boolean; grade?: number; method?: string;
}

export function info(id: string): Info | undefined {
  const s = SITE_BY_ID[id];
  if (s) return { id, label: s.name, sub: `${s.method.replace('_', ' ')} · ${s.country}`, cost: s.costIndex, risk: s.risk, hidden: s.hiddenRisk, text: s.dossier, sources: s.sources, verify: s.verify, volatile: s.volatile, grade: s.grade, method: s.method };
  const p = PROCESSOR_BY_ID[id];
  if (p) return { id, label: p.brand, sub: `${p.archetype} · ${p.location} · ${p.speed}`, cost: p.costIndex, risk: p.risk, hidden: p.hiddenRisk, text: p.notes };
  const r = ROUTE_BY_ID[id];
  if (r) return { id, label: r.name, sub: `${r.days} days · cost ×${r.costMod}`, cost: 100 * r.costMod, risk: r.risk, text: r.notes, volatile: r.volatile };
  return undefined;
}

