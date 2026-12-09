import { RISK_AXES, type RiskAxis, type RiskVector } from './types';

// Spec §10.2 weights.
export const AXIS_WEIGHTS: RiskVector = { CON: 0.22, LAB: 0.24, ENV: 0.18, SAN: 0.14, GOV: 0.12, CHK: 0.1 };

export const AXIS_LABELS: Record<RiskAxis, string> = {
  CON: 'Conflict',
  LAB: 'Forced & Child Labor',
  ENV: 'Environment',
  SAN: 'Sanctions & Export Controls',
  GOV: 'Governance & Corruption',
  CHK: 'Chokepoint & Logistics',
};

export const zeroRisk = (): RiskVector => ({ CON: 0, LAB: 0, ENV: 0, SAN: 0, GOV: 0, CHK: 0 });

export const clamp = (v: number, lo = 0, hi = 100) => Math.max(lo, Math.min(hi, v));

/** E = 100 − Σ w·risk */
export function ethicsOf(risk: RiskVector): number {
  let s = 0;
  for (const a of RISK_AXES) s += AXIS_WEIGHTS[a] * risk[a];
  return clamp(100 - s);
}

export function addRisk(base: RiskVector, extra?: Partial<RiskVector>, scale = 1): RiskVector {
  const out = { ...base };
  if (extra) for (const a of RISK_AXES) out[a] = clamp(out[a] + (extra[a] ?? 0) * scale);
  return out;
}

/**
 * Author a risk vector whose ethics score equals `targetE`, distributing exposure according to
 * `emphasis` (relative 0–1 per axis; unlisted axes default to `floor`). Solved by bisection so
 * the published E in the spec tables is reproduced exactly from a plausible radar shape.
 */
export function mkRisk(targetE: number, emphasis: Partial<RiskVector>, floor = 0.15): RiskVector {
  const em: RiskVector = { CON: floor, LAB: floor, ENV: floor, SAN: floor, GOV: floor, CHK: floor };
  for (const a of RISK_AXES) if (emphasis[a] !== undefined) em[a] = emphasis[a]!;
  const need = 100 - targetE;
  const build = (k: number): RiskVector => {
    const r = zeroRisk();
    for (const a of RISK_AXES) r[a] = clamp(k * em[a]);
    return r;
  };
  let lo = 0;
  let hi = 2000;
  for (let i = 0; i < 60; i++) {
    const mid = (lo + hi) / 2;
    if (100 - ethicsOf(build(mid)) < need) lo = mid;
    else hi = mid;
  }
  const r = build((lo + hi) / 2);
  for (const a of RISK_AXES) r[a] = Math.round(r[a] * 10) / 10;
  return r;
}

export function riskBand(v: number): 'low' | 'medium' | 'high' | 'severe' {
  if (v < 25) return 'low';
  if (v < 50) return 'medium';
  if (v < 75) return 'high';
  return 'severe';
}
