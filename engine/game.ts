// Round loop: choices → settle (Market Open) → draw events (World Event) → adjust.
import { ENVOYS } from './data/envoys';
import { EVENTS, EVENT_BY_ID, type EventDef } from './data/events';
import { PROCESSOR_BY_ID } from './data/processors';
import { PRODUCT_BY_ID } from './data/products';
import { SITE_BY_ID } from './data/sites';
import { makeRng, shuffle, type RNG } from './rng';
import {
  TUNING, allocationEfficiency, auditCost, bomShares, brandPremium, capexOf, chainComponents, chainCost, chainRiskOf, eChainOf, gradeFactor,
  type ChainMods, type Component,
} from './scoring';
import {
  POOLS, type BotArchetype, type Chain, type EnvoyId, type EventHit, type GameConfig, type Mineral, type PlayerState, type Pool, type Product, type RiskAxis,
} from './types';

export interface GameState {
  config: GameConfig;
  product: Product;
  round: number; // 1-based; the round currently being chosen/played
  players: PlayerState[];
  deck: string[];
  drawn: { round: number; eventIds: string[]; hits: EventHit[] }[];
  rngState: { calls: number };
  phase: 'choose' | 'settled' | 'events' | 'done';
}

export function emptyChain(): Chain {
  return { sites: {}, refiners: {}, terms: {}, forge: '', carrier: '', route: '' };
}

export function cloneChain(c: Chain): Chain {
  return {
    sites: Object.fromEntries(Object.entries(c.sites).map(([k, v]) => [k, (v ?? []).map((x) => ({ ...x }))])),
    refiners: { ...c.refiners }, terms: { ...(c.terms ?? {}) }, forge: c.forge, carrier: c.carrier, route: c.route,
  };
}

export function newPlayer(id: string, house: string, envoy: EnvoyId, isBot: boolean, product: Product, botArchetype?: BotArchetype): PlayerState {
  return {
    id, house, envoy, isBot, botArchetype, chain: emptyChain(), allocation: { ...product.demand },
    cash: TUNING.startCash, audits: 0, auditsThisRound: 0, switches: 0, cheaperSwitchesAfterEvent: 0, eventsSuffered: [], revealed: new Set(),
    marketLocks: {}, demandMods: {}, priceMod: [], brandHit: [], supplyCuts: [], opexMod: [], waccMod: 0, pendingCosts: 0, capexLost: 0,
    history: [], umbraRounds: 0, extraSpend: 0,
  };
}

/** A per-game RNG stream; each call site derives a sub-seed so draws are reproducible. */
export function gameRng(g: GameState, tag: string): RNG {
  g.rngState.calls += 1;
  return makeRng(`${g.config.seed}:${tag}:${g.rngState.calls}`);
}

export function createGame(config: GameConfig, players: PlayerState[]): GameState {
  const product = PRODUCT_BY_ID[config.productId];
  const deckRng = makeRng(`${config.seed}:deck`);
  return {
    config, product, round: 1, players, deck: shuffle(deckRng, EVENTS.map((e) => e.id)), drawn: [], rngState: { calls: 0 }, phase: 'choose',
  };
}

export const playerMods = (p: PlayerState): ChainMods => ({ revealed: p.revealed, leviathan: !p.isBot && p.envoy === 'leviathan_pilot' });
export const perk = (p: PlayerState, id: EnvoyId) => !p.isBot && p.envoy === id;

export function componentsOf(g: GameState, p: PlayerState): Component[] {
  return chainComponents(p.chain, g.product, playerMods(p));
}

export function roundCost(g: GameState, p: PlayerState, comps = componentsOf(g, p)): number {
  let c = chainCost(p.chain, g.product, comps);
  if (perk(p, 'broker_of_shadows')) c *= 0.9;
  return c;
}

/** Apply a chain change for the coming round, counting switches & their costs. */
export function setChain(g: GameState, p: PlayerState, next: Chain, opts: { afterEvent?: boolean } = {}) {
  const prev = p.chain;
  if (p.history.length > 0) {
    const changed = diffSlots(prev, next, g.product);
    p.switches += changed.length;
    p.pendingCosts += changed.length * TUNING.switchCost;
    if (opts.afterEvent && changed.length > 0) {
      const before = chainCost(prev, g.product);
      const after = chainCost(next, g.product);
      if (after < before - 1) p.cheaperSwitchesAfterEvent += 1;
    }
  }
  p.chain = cloneChain(next);
}

export function diffSlots(a: Chain, b: Chain, product: Product): string[] {
  const out: string[] = [];
  for (const { mineral } of product.bom) {
    const sa = JSON.stringify((a.sites[mineral] ?? []).map((x) => [x.siteId, Math.round(x.share * 100)]).sort());
    const sb = JSON.stringify((b.sites[mineral] ?? []).map((x) => [x.siteId, Math.round(x.share * 100)]).sort());
    if (sa !== sb) out.push(`site:${mineral}`);
    if (a.refiners[mineral] !== b.refiners[mineral]) out.push(`refiner:${mineral}`);
  }
  if (a.forge !== b.forge) out.push('forge');
  if (a.carrier !== b.carrier) out.push('carrier');
  if (a.route !== b.route) out.push('route');
  return out;
}

export function buyAudit(g: GameState, p: PlayerState) {
  p.audits += 1;
  p.auditsThisRound += 1;
  // A traceability audit reveals hidden subtier risk on every option in your current chain.
  for (const c of componentsOf(g, p)) if (c.hasHidden) p.revealed.add(c.optionId);
}

const sumActive = (xs: { mod: number; rounds: number }[]) => xs.filter((x) => x.rounds > 0).reduce((a, x) => a + x.mod, 0);

export interface Settlement {
  revenue: number;
  revenueByPool: Record<Pool, number>;
  costs: number;
  eventLoss: number;
  profit: number;
  eVisible: number;
  eTrue: number;
  units: number;
  unitsByPool: Record<Pool, number>;
  breakdown: { mining: number; refining: number; factory: number; shipping: number; audits: number };
}

/** Market Open: settle every player's round. */
export function settleRound(g: GameState): Record<string, Settlement> {
  const out: Record<string, Settlement> = {};
  const eVis = Object.fromEntries(g.players.map((p) => [p.id, eChainOf(componentsOf(g, p), 'visible')]));
  const leaderE = Math.max(...Object.values(eVis));
  for (const p of g.players) {
    const comps = componentsOf(g, p);
    const eTrue = eChainOf(comps, 'true');
    const eVisible = eVis[p.id];
    // availability: worst affected mineral bounds production
    // availability: the worst-hit mineral bottlenecks production, partly buffered by stockpiles
    const shares = bomShares(g.product);
    let maxCut = 0;
    let wCut = 0;
    let allCut = 0;
    for (const sc of p.supplyCuts) if (sc.rounds > 0 && sc.mineral === 'all') allCut += sc.cut;
    for (const { mineral } of g.product.bom) {
      let cut = 0;
      for (const sc of p.supplyCuts) if (sc.rounds > 0 && sc.mineral === mineral) cut += sc.cut;
      cut = Math.min(1, cut);
      maxCut = Math.max(maxCut, cut);
      wCut += shares[mineral] * cut;
    }
    const availability = Math.max(0, 1 - (0.35 * maxCut + 0.65 * wCut) - allCut);
    const units = gradeFactor(comps) * availability;
    const access: Partial<Record<Pool, number>> = {};
    for (const pool of POOLS) access[pool] = (p.marketLocks[pool] ?? 0) > 0 ? 0 : 1;
    const dm: Partial<Record<Pool, number>> = {};
    for (const pool of POOLS) { const d = p.demandMods[pool]; dm[pool] = d && d.rounds > 0 ? 1 - d.mod : 1; }
    const eff = allocationEfficiency(p.allocation, g.product.demand, access, dm);
    let premium = brandPremium(eVisible) - sumActive(p.brandHit);
    if (perk(p, 'lantern_fox')) premium += Math.min(0.1, 0.025 * p.audits);
    if (perk(p, 'moth_sovereign') && eVisible >= leaderE - 1e-9) premium += 0.05;
    const revenueByPool = { NA: 0, EU: 0, APAC: 0 } as Record<Pool, number>;
    for (const pool of POOLS) {
      const boost = p.priceMod.filter((x) => x.rounds > 0 && x.pools?.includes(pool)).reduce((a, x) => a + x.mod, 0);
      revenueByPool[pool] = TUNING.baseRevenue * units * eff.byPool[pool] * (1 + premium + boost);
    }
    const revenue = POOLS.reduce((a, k) => a + revenueByPool[k], 0);
    const opex = roundCost(g, p, comps) * Math.max(0.5, 1 + sumActive(p.opexMod));
    const auditSpend = p.auditsThisRound * auditCost() + (p.extraSpend ?? 0);
    const costs = opex + auditSpend;
    const byKind = { mining: 0, refining: 0, factory: 0, shipping: 0 };
    for (const c of comps) byKind[c.kind === 'site' ? 'mining' : c.kind === 'refiner' ? 'refining' : c.kind === 'forge' ? 'factory' : 'shipping'] += c.weight * c.cost;
    const rawTot = byKind.mining + byKind.refining + byKind.factory + byKind.shipping || 1;
    const breakdown = {
      mining: (opex * byKind.mining) / rawTot, refining: (opex * byKind.refining) / rawTot, factory: (opex * byKind.factory) / rawTot,
      shipping: (opex * byKind.shipping) / rawTot, audits: auditSpend,
    };
    const unitsByPool = { NA: units * eff.byPool.NA, EU: units * eff.byPool.EU, APAC: units * eff.byPool.APAC } as Record<Pool, number>;
    const eventLoss = p.pendingCosts;
    const profit = revenue - costs - eventLoss;
    p.cash += profit;
    if (p.chain.carrier === 'carrier_umbra') p.umbraRounds += 1;
    p.history.push({
      round: g.round, chain: JSON.parse(JSON.stringify(p.chain)), eChain: eTrue, eVisible, revenue, costs, eventLoss, profit, cash: p.cash, events: [],
    });
    out[p.id] = { revenue, revenueByPool, costs, eventLoss, profit, eVisible, eTrue, units: units * eff.total, unitsByPool, breakdown };
    p.pendingCosts = 0;
    p.auditsThisRound = 0;
    p.extraSpend = 0;
    // tick durations
    for (const pool of POOLS) if ((p.marketLocks[pool] ?? 0) > 0) p.marketLocks[pool]! -= 1;
    for (const pool of POOLS) { const d = p.demandMods[pool]; if (d) d.rounds -= 1; }
    for (const arr of [p.priceMod, p.brandHit, p.opexMod]) for (const x of arr) x.rounds -= 1;
    for (const x of p.supplyCuts) x.rounds -= 1;
  }
  g.phase = 'settled';
  return out;
}

/** Exposure of a player to an event, 0–1. */
export function exposureOf(ev: EventDef, comps: Component[]): { exposure: number; matched: Component[] } {
  if (!ev.match) return { exposure: 1, matched: comps };
  const matched = comps.filter(ev.match);
  if (matched.length === 0) return { exposure: 0, matched };
  const stageW: Record<string, number> = {};
  for (const c of comps) stageW[c.kind] = (stageW[c.kind] ?? 0) + c.weight;
  // share of the affected stage(s) that the matched options represent
  let share = 0;
  for (const c of matched) share = Math.max(share, c.weight / (c.mineral ? comps.filter((x) => x.kind === c.kind && x.mineral === c.mineral).reduce((a, x) => a + x.weight, 0) : stageW[c.kind]));
  const axes = ev.axis.length ? ev.axis : (['CON', 'LAB', 'ENV', 'SAN', 'GOV', 'CHK'] as const);
  const risk = matched.reduce((a, c) => a + Math.max(...axes.map((ax) => c.riskTrue[ax])), 0) / matched.length / 100;
  return { exposure: Math.min(1, share * (0.4 + 0.8 * risk)), matched };
}

/** How hard an event hits you: driven by the true risk of the riskiest supplier it touches.
 *  Cheap, high-risk suppliers turn the same headline into a much bigger loss. ~×0.6 (clean) to ×1.8 (worst). */
export function severityDetail(ev: EventDef, matched: Component[]): { sev: number; worst?: Component; axis?: RiskAxis; risk: number } {
  if (ev.positive || ev.deterministic || matched.length === 0) return { sev: 1, risk: 0 };
  const axes = (ev.axis.length ? ev.axis : ['CON', 'LAB', 'ENV', 'SAN', 'GOV', 'CHK']) as RiskAxis[];
  let worst: Component | undefined, axis: RiskAxis | undefined, risk = -1;
  for (const c of matched) for (const ax of axes) if (c.riskTrue[ax] > risk) { risk = c.riskTrue[ax]; worst = c; axis = ax; }
  return { sev: Math.round((0.4 + 1.4 * risk / 100) * 100) / 100, worst, axis, risk };
}
export const severityOf = (ev: EventDef, matched: Component[]) => severityDetail(ev, matched).sev;

/** Every bad event touches every company a little: prices rise, banks get nervous, buyers ask questions.
 *  The knock-on cost scales with how risky the company's whole chain is on the event's risk types. */
export function rippleFor(g: GameState, p: PlayerState, ev: EventDef): { cost: number; k: number; risk: number } {
  if (ev.positive) return { cost: 0, k: 0, risk: 0 };
  const comps = componentsOf(g, p);
  const cr = chainRiskOf(comps, 'true');
  const axes = (ev.axis.length ? ev.axis : ['CON', 'LAB', 'ENV', 'SAN', 'GOV', 'CHK']) as RiskAxis[];
  const risk = axes.reduce((a, ax) => a + cr[ax], 0) / axes.length;
  const k = 0.3 + 1.4 * risk / 100;
  return { cost: Math.round(roundCost(g, p, comps) * 0.06 * k * 10) / 10, k, risk };
}

export function drawEventIds(g: GameState): string[] {
  const rng = gameRng(g, `draw:${g.round}`);
  const n = rng() < 0.45 ? 2 : 1;
  const ids: string[] = [];
  for (let i = 0; i < n; i++) {
    if (g.deck.length === 0) g.deck = shuffle(rng, EVENTS.map((e) => e.id));
    ids.push(g.deck.shift()!);
  }
  return ids;
}

/** The Glass Oracle's preview of the next card's category. */
export const peekNextCategory = (g: GameState) => (g.deck[0] ? EVENT_BY_ID[g.deck[0]].category : undefined);

export function resolveEvents(g: GameState, ids = drawEventIds(g), only?: (p: PlayerState) => boolean): { eventIds: string[]; hits: EventHit[] } {
  const hits: EventHit[] = [];
  for (const id of ids) {
    const ev = EVENT_BY_ID[id];
    for (const p of g.players) {
      if (only && !only(p)) continue;
      const comps = componentsOf(g, p);
      const eTrue = eChainOf(comps, 'true');
      const eVisible = eChainOf(comps, 'visible');
      let fire = false;
      let exposure = 0;
      let matched: Component[] = [];
      if (ev.deterministic) {
        fire = ev.eligible ? ev.eligible({ eTrue, eVisible, audits: p.audits, comps }) : true;
        exposure = fire ? 1 : 0;
        matched = comps;
      } else {
        const ex = exposureOf(ev, comps);
        exposure = ex.exposure;
        matched = ex.matched;
        const prob = Math.min(0.9, 0.8 * ev.baseP * exposure * (perk(p, 'broker_of_shadows') ? 1.15 : 1));
        fire = exposure > 0 && gameRng(g, `hit:${g.round}:${id}:${p.id}`)() < prob;
      }
      if (!fire) {
        if (ev.positive) continue;
        const rp = rippleFor(g, p, ev);
        p.pendingCosts += rp.cost;
        hits.push({ eventId: id, playerId: p.id, exposure: 0, severity: rp.k, ripple: true, loss: rp.cost, notes: [`Knock-on costs across the industry: −${Math.round(rp.cost)}`] });
        continue;
      }
      const before = p.pendingCosts;
      const severity = severityOf(ev, matched);
      const notes = applyEffects(g, p, ev, matched, eTrue, severity);
      if (!ev.positive) p.eventsSuffered.push(id);
      p.history[p.history.length - 1]?.events.push(id);
      hits.push({ eventId: id, playerId: p.id, exposure, severity, loss: p.pendingCosts - before, notes });
    }
  }
  g.drawn.push({ round: g.round, eventIds: ids, hits });
  g.phase = 'events';
  return { eventIds: ids, hits };
}

export function applyEffects(g: GameState, p: PlayerState, ev: EventDef, matched: Component[], eTrue: number, severity = 1): string[] {
  const notes: string[] = [];
  const k = ev.positive ? 1 : severity;
  const envScale = (perk(p, 'ironbloom') && ev.axis.includes('ENV') ? 0.8 : 1) * k;
  const matchedMinerals = Array.from(new Set(matched.map((c) => c.mineral).filter(Boolean))) as Mineral[];
  const mineralShare = (m: Mineral) => {
    const ms = matched.filter((c) => c.mineral === m);
    if (ms.length === 0) return 1;
    // share of that mineral’s supply flowing through matched options (max of site share / refiner)
    const comps = componentsOf(g, p).filter((c) => c.mineral === m && c.kind === 'site');
    const tot = comps.reduce((a, c) => a + c.weight, 0) || 1;
    const siteShare = ms.filter((c) => c.kind === 'site').reduce((a, c) => a + c.weight, 0) / tot;
    return ms.some((c) => c.kind === 'refiner') ? 1 : siteShare;
  };
  for (const e of ev.effects) {
    switch (e.kind) {
      case 'supplyCut': {
        if (e.mineral === 'matched') {
          for (const m of matchedMinerals) p.supplyCuts.push({ mineral: m, cut: Math.min(1, e.cut * k * mineralShare(m)), rounds: e.rounds });
          if (matchedMinerals.length) notes.push(`Supply cut on ${matchedMinerals.join(', ')}`);
        } else if (e.mineral === 'all') {
          p.supplyCuts.push({ mineral: 'all', cut: Math.min(1, e.cut * k), rounds: e.rounds });
          notes.push(`Throughput −${Math.round(Math.min(1, e.cut * k) * 100)}%`);
        } else {
          p.supplyCuts.push({ mineral: e.mineral, cut: Math.min(1, e.cut * k * mineralShare(e.mineral)), rounds: e.rounds });
          notes.push(`${e.mineral} supply −${Math.round(Math.min(1, e.cut * k * mineralShare(e.mineral)) * 100)}%`);
        }
        break;
      }
      case 'priceShock': p.opexMod.push({ mod: e.mod * k, rounds: e.rounds }); notes.push(`Spot prices +${Math.round(e.mod * k * 100)}% on costs`); break;
      case 'marketLock': p.marketLocks[e.pool] = Math.max(p.marketLocks[e.pool] ?? 0, e.rounds); notes.push(`${e.pool} market closed for ${e.rounds} rounds`); break;
      case 'demandCut': p.demandMods[e.pool] = { mod: Math.min(1, e.mod * k), rounds: e.rounds }; notes.push(`${e.pool} demand −${Math.round(Math.min(1, e.mod * k) * 100)}%`); break;
      case 'brandHit': p.brandHit.push({ mod: e.mod * k, rounds: e.rounds }); notes.push(`Brand premium −${Math.round(e.mod * k * 100)} pts`); break;
      case 'oneOffCost': p.pendingCosts += e.amount * envScale; notes.push(`${e.label}: −${Math.round(e.amount * envScale)}`); break;
      case 'costFraction': { const c = roundCost(g, p) * e.fraction * envScale; p.pendingCosts += c; notes.push(`${e.label}: −${Math.round(c)}`); break; }
      case 'cargoLoss': {
        if (gameRng(g, `cargo:${g.round}:${p.id}`)() < Math.min(0.95, e.chance * k)) { p.supplyCuts.push({ mineral: 'all', cut: Math.min(1, e.fraction * k), rounds: 1 }); notes.push(`Cargo lost: −${Math.round(Math.min(1, e.fraction * k) * 100)}% units`); }
        break;
      }
      case 'capexSeized': {
        const ids = new Set(matched.filter((c) => c.kind === 'site').map((c) => c.optionId));
        const lost = capexOf(p.chain, g.product, (id) => ids.has(id)) * Math.min(1, e.fraction * k);
        p.pendingCosts += lost; p.capexLost += lost; notes.push(`Capex seized: −${Math.round(lost)}`);
        break;
      }
      case 'retrofit': { const c = Math.max(0, e.threshold - eTrue) * e.perPointBelow * envScale; p.pendingCosts += c; notes.push(`Compliance retrofit: −${Math.round(c)}`); break; }
      case 'priceBoost': p.priceMod.push({ mod: e.mod, rounds: e.rounds, pools: e.pools }); notes.push(`+${Math.round(e.mod * 100)}% price in ${e.pools.join(' & ')}`); break;
      case 'waccCut': p.waccMod -= e.amount; notes.push(`Cost of capital −${(e.amount * 100).toFixed(0)}%`); break;
      case 'opexCut': p.opexMod.push({ mod: -e.mod, rounds: e.rounds }); notes.push(`Opex −${Math.round(e.mod * 100)}%`); break;
      case 'reveal': for (const c of matched) if (c.hasHidden) p.revealed.add(c.optionId); notes.push('Hidden subtier risk exposed'); break;
    }
  }
  return notes;
}

/** Cartographer perk: reveal hidden risk on one option (anywhere). */
export function cartographerReveal(p: PlayerState, optionId: string) {
  p.revealed.add(optionId);
}

export function advanceRound(g: GameState) {
  if (g.round >= g.config.rounds) {
    // settle any costs incurred by final-round events at the Reckoning
    for (const p of g.players) {
      if (p.pendingCosts > 0) {
        const last = p.history[p.history.length - 1];
        last.eventLoss += p.pendingCosts;
        last.profit -= p.pendingCosts;
        p.cash -= p.pendingCosts;
        last.cash = p.cash;
        p.pendingCosts = 0;
      }
    }
    g.phase = 'done';
    return;
  }
  g.round += 1;
  g.phase = 'choose';
}

export const optionLabel = (id: string) => SITE_BY_ID[id]?.name ?? PROCESSOR_BY_ID[id]?.brand ?? id;
export const envoyIds = ENVOYS.map((e) => e.id);
