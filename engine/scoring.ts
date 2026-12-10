// Spec §10 & §12 — chain ethics, round economy, Enduring Value.
import { PROCESSOR_BY_ID, ROUTE_BY_ID } from './data/processors';
import { PRODUCT_BY_ID } from './data/products';
import { SITE_BY_ID } from './data/sites';
import { AXIS_WEIGHTS, addRisk, clamp, ethicsOf, zeroRisk } from './risk';
import {
  POOLS, RISK_AXES,
  type Chain, type MarketAllocation, type Mineral, type PlayerState, type Pool, type Product, type RefinerTerms, type RiskAxis, type RiskVector,
} from './types';

// ───────── Tunables (calibrated by scripts/calibrate.ts; guarded by tests/) ─────────
export const TUNING = {
  stageWeights: { mining: 0.4, refining: 0.25, forge: 0.2, carrier: 0.1, route: 0.05 },
  weakestLinkPenalty: 0.25,
  baseRevenue: 205,
  roundBudget: 160,
  startCash: 500, // every company starts with $5M in the bank
  auditCostFraction: 0.06, // of round budget
  switchCost: 6, // per switched slot
  blendCoordinationCost: 2.5, // per blended mineral, per round
  oversupplyRecovery: 0.6, // units sent beyond a pool's demand sell at 60%
  capexMult: 120,
  strandedFraction: 0.6,
  tailK: 22, // expected liability per point of (100 − E)
  tvScale: 0.6,
  rounds: 5,
};

export const auditCost = () => TUNING.roundBudget * TUNING.auditCostFraction;

export type ComponentKind = 'site' | 'refiner' | 'forge' | 'carrier' | 'route';
export interface Component {
  slot: string;
  kind: ComponentKind;
  optionId: string;
  mineral?: Mineral;
  weight: number; // fraction of the whole chain (Σ = 1)
  cost: number;
  riskTrue: RiskVector;
  riskVisible: RiskVector;
  eTrue: number;
  eVisible: number;
  hasHidden: boolean;
  tags: string[];
  country?: string;
  grade?: number;
  label: string;
}

export interface ChainMods {
  revealed?: Set<string>;
  leviathan?: boolean; // −15% shipping risk
}

/** What each refinery contract does to price and risk. */
export const REFINER_TERMS: Record<RefinerTerms, { cost: number; risk: Partial<Record<RiskAxis, number>>; name: string; plain: string }> = {
  cheap: { cost: 0.88, risk: { ENV: 14, LAB: 8 }, name: 'Cheapest deal', plain: '12% cheaper. The plant cuts corners: more pollution and worse conditions for workers.' },
  standard: { cost: 1, risk: {}, name: 'Standard contract', plain: 'The normal price. Nothing changes.' },
  clean: { cost: 1.12, risk: { ENV: -18, LAB: -8 }, name: 'Clean-power contract', plain: '12% more expensive. The plant must use clean electricity, treat its waste and allow inspections.' },
};

export function bomShares(product: Product): Record<string, number> {
  const tot = product.bom.reduce((a, b) => a + b.qty, 0);
  return Object.fromEntries(product.bom.map((b) => [b.mineral, b.qty / tot]));
}

export function chainComponents(chain: Chain, product: Product, mods: ChainMods = {}): Component[] {
  const W = TUNING.stageWeights;
  const shares = bomShares(product);
  const out: Component[] = [];
  const revealed = mods.revealed ?? new Set<string>();
  const mk = (
    slot: string, kind: ComponentKind, optionId: string, weight: number, cost: number,
    risk: RiskVector, hidden: Partial<RiskVector> | undefined, tags: string[] | undefined, label: string,
    extra: Partial<Component> = {}, scale = 1,
  ) => {
    let rv = { ...risk };
    let rt = addRisk(risk, hidden);
    if (scale !== 1) {
      for (const a of RISK_AXES) { rv[a] *= scale; rt[a] *= scale; }
    }
    if (revealed.has(optionId)) rv = { ...rt };
    out.push({
      slot, kind, optionId, weight, cost, riskTrue: rt, riskVisible: rv, eTrue: ethicsOf(rt), eVisible: ethicsOf(rv),
      hasHidden: !!hidden && Object.keys(hidden).length > 0, tags: tags ?? [], label, ...extra,
    });
  };
  for (const { mineral } of product.bom) {
    const ms = shares[mineral];
    const picks = chain.sites[mineral] ?? [];
    for (const pick of picks) {
      const site = SITE_BY_ID[pick.siteId];
      if (!site || pick.share <= 0) continue;
      mk(`site:${mineral}:${site.id}`, 'site', site.id, W.mining * ms * pick.share, site.costIndex, site.risk, site.hiddenRisk, site.tags, site.name,
        { mineral, country: site.country, grade: site.grade });
    }
    const refId = chain.refiners[mineral];
    const ref = refId ? PROCESSOR_BY_ID[refId] : undefined;
    if (ref) {
      const t = REFINER_TERMS[chain.terms?.[mineral] ?? 'standard'];
      const r = { ...ref.risk };
      for (const [a, d] of Object.entries(t.risk) as [RiskAxis, number][]) r[a] = clamp(r[a] + d);
      mk(`refiner:${mineral}`, 'refiner', ref.id, W.refining * ms, ref.costIndex * t.cost, r, ref.hiddenRisk, ref.tags, ref.brand, { mineral });
    }
  }
  const forge = PROCESSOR_BY_ID[chain.forge];
  if (forge) mk('forge', 'forge', forge.id, W.forge, forge.costIndex, forge.risk, forge.hiddenRisk, forge.tags, forge.brand);
  const route = ROUTE_BY_ID[chain.route];
  const carrier = PROCESSOR_BY_ID[chain.carrier];
  const shipScale = mods.leviathan ? 0.85 : 1;
  if (carrier) mk('carrier', 'carrier', carrier.id, W.carrier, carrier.costIndex * (route?.costMod ?? 1), carrier.risk, carrier.hiddenRisk, carrier.tags, carrier.brand, {}, shipScale);
  if (route) mk('route', 'route', route.id, W.route, 100 * route.costMod, route.risk, undefined, route.tags, route.name, {}, shipScale);
  return out;
}

export function isChainComplete(chain: Chain, product: Product): boolean {
  for (const { mineral } of product.bom) {
    const picks = chain.sites[mineral] ?? [];
    const tot = picks.reduce((a, b) => a + b.share, 0);
    if (picks.length === 0 || Math.abs(tot - 1) > 1e-6) return false;
    if (!chain.refiners[mineral]) return false;
  }
  return !!(chain.forge && chain.carrier && chain.route);
}

/** E_chain = mean − 0.25 × (mean − min) */
export function eChainOf(comps: Component[], which: 'true' | 'visible' = 'true'): number {
  if (comps.length === 0) return 0;
  const key = which === 'true' ? 'eTrue' : 'eVisible';
  const totW = comps.reduce((a, c) => a + c.weight, 0);
  const mean = comps.reduce((a, c) => a + c.weight * c[key], 0) / totW;
  const min = Math.min(...comps.map((c) => c[key]));
  return clamp(mean - TUNING.weakestLinkPenalty * (mean - min));
}

/** Chain risk vector consistent with E_chain: weighted mean plus weakest-link pull per axis. */
export function chainRiskOf(comps: Component[], which: 'true' | 'visible' = 'true'): RiskVector {
  const key = which === 'true' ? 'riskTrue' : 'riskVisible';
  const out = zeroRisk();
  const totW = comps.reduce((a, c) => a + c.weight, 0) || 1;
  for (const a of RISK_AXES) {
    const mean = comps.reduce((s, c) => s + c.weight * c[key][a], 0) / totW;
    const max = Math.max(0, ...comps.map((c) => c[key][a]));
    out[a] = clamp(mean + TUNING.weakestLinkPenalty * (max - mean));
  }
  return out;
}

export function chainCost(chain: Chain, product: Product, comps?: Component[]): number {
  const cs = comps ?? chainComponents(chain, product);
  let cost = cs.reduce((a, c) => a + c.weight * c.cost, 0);
  for (const { mineral } of product.bom) if ((chain.sites[mineral]?.length ?? 0) > 1) cost += TUNING.blendCoordinationCost;
  return cost;
}

export function gradeFactor(comps: Component[]): number {
  const sites = comps.filter((c) => c.kind === 'site');
  const w = sites.reduce((a, c) => a + c.weight, 0) || 1;
  const g = sites.reduce((a, c) => a + c.weight * (c.grade ?? 80), 0) / w;
  return 0.88 + 0.12 * (g / 100);
}

export const brandPremium = (E: number) => 0.002 * (E - 50);

export function capexOf(chain: Chain, product: Product, filter?: (siteId: string) => boolean): number {
  const shares = bomShares(product);
  let capex = 0;
  for (const { mineral } of product.bom) {
    for (const pick of chain.sites[mineral] ?? []) {
      const site = SITE_BY_ID[pick.siteId];
      if (!site || (filter && !filter(site.id))) continue;
      capex += TUNING.capexMult * shares[mineral] * pick.share * (site.costIndex / 100);
    }
  }
  return capex;
}

/** Fraction of units actually sold (1 = perfectly matched to demand, all pools open). */
export function allocationEfficiency(
  allocation: MarketAllocation, demand: Record<Pool, number>,
  access: Partial<Record<Pool, number>> = {}, demandMods: Partial<Record<Pool, number>> = {},
): { total: number; byPool: Record<Pool, number> } {
  const byPool = { NA: 0, EU: 0, APAC: 0 } as Record<Pool, number>;
  let total = 0;
  for (const pool of POOLS) {
    const a = allocation[pool] ?? 0;
    const acc = access[pool] ?? 1;
    const d = demand[pool] * (demandMods[pool] ?? 1);
    const sold = (Math.min(a, d) + TUNING.oversupplyRecovery * Math.max(0, a - d)) * acc;
    byPool[pool] = sold;
    total += sold;
  }
  return { total, byPool };
}

// ───────── Enduring Value ─────────

export const waccOf = (E: number, mod = 0) => Math.max(0.03, 0.06 + 0.09 * (1 - E / 100) + mod);
export const longevityOf = (E: number, resilience: number) => 4 + 8 * Math.pow(E / 100, 1.4) + 2 * resilience;

export function resilienceOf(chain: Chain, product: Product, audits: number): number {
  const minerals = product.bom.map((b) => b.mineral);
  const blended = minerals.filter((m) => (chain.sites[m]?.length ?? 0) > 1).length;
  const diversification = Math.min(1, blended / Math.max(1, Math.ceil(minerals.length / 2)));
  const auditCov = Math.min(1, audits / 3);
  const route = ROUTE_BY_ID[chain.route];
  const routeRed = route ? clamp((100 - route.risk.CHK) / 60, 0, 1) : 0;
  return clamp(0.4 * diversification + 0.4 * auditCov + 0.2 * routeRed, 0, 1);
}

/** Steady-state, event-free profit of a chain (used for terminal value and previews). */
export function steadyProfit(chain: Chain, product: Product, allocation: MarketAllocation, mods: ChainMods = {}): number {
  const comps = chainComponents(chain, product, mods);
  const E = eChainOf(comps, 'true');
  const eff = allocationEfficiency(allocation, product.demand).total;
  const rev = TUNING.baseRevenue * gradeFactor(comps) * eff * (1 + brandPremium(E));
  return rev - chainCost(chain, product, comps);
}

export interface Reckoning {
  playerId: string;
  eChain: number;
  wacc: number;
  discounted: number;
  realizedCash: number;
  terminalValue: number;
  longevity: number;
  resilience: number;
  tail: number;
  tailByAxis: Record<RiskAxis, number>;
  stranded: number;
  enduringValue: number;
  steadyProfit: number;
}

export function reckon(
  player: Pick<PlayerState, 'id' | 'chain' | 'allocation' | 'audits' | 'waccMod' | 'history' | 'envoy' | 'isBot'>,
  product: Product,
): Reckoning {
  const mods: ChainMods = { leviathan: !player.isBot && player.envoy === 'leviathan_pilot' };
  const comps = chainComponents(player.chain, product, mods);
  const E = eChainOf(comps, 'true');
  const wacc = waccOf(E, player.waccMod);
  let discounted = 0;
  let realizedCash = 0;
  player.history.forEach((h, i) => {
    discounted += h.profit / Math.pow(1 + wacc, i + 1);
    realizedCash += h.profit;
  });
  const resilience = resilienceOf(player.chain, product, player.audits);
  const L = longevityOf(E, resilience);
  const pss = steadyProfit(player.chain, product, player.allocation, mods);
  const terminalValue = Math.max(0, pss) * L * TUNING.tvScale;
  // Expected liability tail: K × (100 − E_chain), apportioned across axes by weighted chain risk.
  const cr = chainRiskOf(comps, 'true');
  const tail = TUNING.tailK * (100 - E);
  const wsum = RISK_AXES.reduce((s, a) => s + AXIS_WEIGHTS[a] * cr[a], 0) || 1;
  const tailByAxis = Object.fromEntries(RISK_AXES.map((a) => [a, (tail * AXIS_WEIGHTS[a] * cr[a]) / wsum])) as Record<RiskAxis, number>;
  const stranded = TUNING.strandedFraction * capexOf(player.chain, product, (id) => {
    const s = SITE_BY_ID[id];
    const r = addRisk(s.risk, s.hiddenRisk);
    return r.SAN >= 70 || r.CON >= 70;
  });
  const enduringValue = discounted + terminalValue - tail - stranded;
  return { playerId: player.id, eChain: E, wacc, discounted, realizedCash, terminalValue, longevity: L, resilience, tail, tailByAxis, stranded, enduringValue, steadyProfit: pss };
}

/** Pure expected-value scoring of a held chain over N rounds (no event luck). Used by tests & counterfactuals. */
export function expectedEnduringValue(chain: Chain, productId: string, opts: { allocation?: MarketAllocation; audits?: number; rounds?: number } = {}): number {
  const product = PRODUCT_BY_ID[productId];
  const allocation = opts.allocation ?? { ...product.demand };
  const audits = opts.audits ?? 0;
  const rounds = opts.rounds ?? TUNING.rounds;
  const comps = chainComponents(chain, product);
  const E = eChainOf(comps, 'true');
  const pss = steadyProfit(chain, product, allocation);
  const expLoss = expectedEventLossPerRound(comps);
  const auditSpend = audits > 0 ? (audits * auditCost()) / rounds : 0;
  const history = Array.from({ length: rounds }, (_, i) => ({ round: i + 1, profit: pss - expLoss - auditSpend })) as PlayerState['history'];
  return reckon({ id: 'x', chain, allocation, audits, waccMod: 0, history, envoy: 'cartographer', isBot: true }, product).enduringValue;
}

/** Rough per-round expected realized event loss, proportional to chain risk (used for previews). */
export function expectedEventLossPerRound(comps: Component[]): number {
  return 0.35 * (100 - eChainOf(comps, 'true'));
}
