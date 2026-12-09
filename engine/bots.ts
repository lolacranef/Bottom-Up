// Spec §13 — bot archetypes with softmax choice, information handicap and ethics ceilings.
import { cloneChain, componentsOf, emptyChain, roundCost, setChain, buyAudit, type GameState } from './game';
import { slotKeys, slotOptions, getSlot, setSlot, type SlotKey } from './options';
import { softmaxPick, type RNG } from './rng';
import { TUNING, chainComponents, chainCost, eChainOf } from './scoring';
import { POOLS, type BotArchetype, type Chain, type Difficulty, type MarketAllocation, type Mineral, type PlayerState, type Product } from './types';

export const BOT_PROFILES: Record<BotArchetype, { house: string; persona: string; policy: string; alpha: number; beta: number; ceiling: number }> = {
  vanta: { house: 'Vanta Capital', persona: 'The Arbitrageur', policy: 'Minimizes cost; ignores hidden risk', alpha: 1, beta: 0.05, ceiling: 35 },
  orrin: { house: 'Orrin & Sable', persona: 'The Hedger', policy: 'Mid-cost, diversifies, reacts to events late', alpha: 0.7, beta: 0.55, ceiling: 65 },
  calder: { house: 'House Calder', persona: 'The Opportunist', policy: 'Switches to whatever won last round', alpha: 0.8, beta: 0.4, ceiling: 60 },
  verity: { house: 'The Verity Trust', persona: 'The Steward', policy: 'Leans ethical, over-pays on audits, under-optimizes markets', alpha: 0.45, beta: 0.9, ceiling: 85 },
};

export const DIFFICULTY: Record<Difficulty, { tau: number; stewardCeiling: number; botsAudit: boolean }> = {
  apprentice: { tau: 1.2, stewardCeiling: 75, botsAudit: false },
  envoy: { tau: 0.9, stewardCeiling: 85, botsAudit: false },
  sovereign: { tau: 0.6, stewardCeiling: 90, botsAudit: true },
};

export function ceilingFor(arch: BotArchetype, d: Difficulty) {
  return arch === 'verity' ? DIFFICULTY[d].stewardCeiling : BOT_PROFILES[arch].ceiling;
}

/** Bots see only visible risk (information handicap). */
function pickSlot(rng: RNG, slot: SlotKey, alpha: number, beta: number, tau: number): string {
  const opts = slotOptions(slot);
  return softmaxPick(rng, opts, (o) => (beta * o.eVisible - alpha * o.cost) / 10, tau).id;
}

/** Enforce ethics ceiling (true E) and the round budget by stepping slots down/up the frontier. */
export function enforceConstraints(chain: Chain, product: Product, ceiling: number | null, budget: number) {
  for (let guard = 0; guard < 60; guard++) {
    const comps = chainComponents(chain, product);
    const E = eChainOf(comps, 'true');
    const cost = chainCost(chain, product, comps);
    if (ceiling !== null && E > ceiling) {
      // step down gently: the cheaper, dirtier swap that lowers chain E the least
      let best: { slot: SlotKey; id: string; e: number } | null = null;
      for (const slot of slotKeys(product)) {
        const curId = getSlot(chain, slot);
        const cur = slotOptions(slot).find((o) => o.id === curId);
        if (!cur || !curId) continue;
        for (const o of slotOptions(slot)) {
          if (!(o.eTrue < cur.eTrue && o.cost < cur.cost)) continue;
          setSlot(chain, slot, o.id);
          const e = eChainOf(chainComponents(chain, product), 'true');
          setSlot(chain, slot, curId);
          if (!best || e > best.e) best = { slot, id: o.id, e };
        }
      }
      if (!best) break;
      setSlot(chain, best.slot, best.id);
      continue;
    }
    if (cost > budget) {
      let best: { slot: SlotKey; id: string; save: number } | null = null;
      for (const slot of slotKeys(product)) {
        const cur = slotOptions(slot).find((o) => o.id === getSlot(chain, slot));
        if (!cur) continue;
        for (const o of slotOptions(slot)) if (o.cost < cur.cost && (!best || cur.cost - o.cost > best.save)) best = { slot, id: o.id, save: cur.cost - o.cost };
      }
      if (!best) break;
      setSlot(chain, best.slot, best.id);
      continue;
    }
    break;
  }
}

export const STEWARD_DEVOUT_P = 0.32;

export function botInitialChain(rng: RNG, arch: BotArchetype, product: Product, d: Difficulty, mood?: 'devout' | 'wavering'): Chain {
  const prof = BOT_PROFILES[arch];
  const devout = arch === 'verity' && mood === 'devout';
  const tau = DIFFICULTY[d].tau * (arch === 'verity' ? (devout ? 0.5 : 1.7) : 1);
  const alpha = devout ? 0.2 : prof.alpha;
  const beta = devout ? 1.3 : prof.beta;
  const chain = emptyChain();
  for (const slot of slotKeys(product)) setSlot(chain, slot, pickSlot(rng, slot, alpha, beta, tau));
  enforceConstraints(chain, product, ceilingFor(arch, d), TUNING.roundBudget);
  if (arch === 'orrin') blendTwo(rng, chain, product, prof.alpha, prof.beta, tau);
  return chain;
}

/** The Hedger diversifies its two riskiest minerals 70/30. */
function blendTwo(rng: RNG, chain: Chain, product: Product, alpha: number, beta: number, tau: number) {
  const comps = chainComponents(chain, product).filter((c) => c.kind === 'site').sort((a, b) => a.eVisible - b.eVisible);
  for (const c of comps.slice(0, 2)) {
    const m = c.mineral as Mineral;
    const others = slotOptions(`site:${m}`).filter((o) => o.id !== c.optionId);
    if (!others.length) continue;
    const alt = softmaxPick(rng, others, (o) => (beta * o.eVisible - alpha * o.cost) / 10, tau);
    chain.sites[m] = [{ siteId: c.optionId, share: 0.7 }, { siteId: alt.id, share: 0.3 }];
  }
}

export function botAllocation(arch: BotArchetype, p: PlayerState, product: Product, reactNow: boolean): MarketAllocation {
  // The Steward favors the markets that reward virtue, not the ones that buy the most.
  if (arch === 'verity') return { NA: 0.25, EU: 0.5, APAC: 0.25 };
  const alloc = { ...product.demand };
  if (reactNow) {
    const open = POOLS.filter((k) => !((p.marketLocks[k] ?? 0) > 0));
    const closed = POOLS.filter((k) => (p.marketLocks[k] ?? 0) > 0);
    const tot = open.reduce((a, k) => a + alloc[k], 0);
    for (const k of closed) alloc[k] = 0;
    for (const k of open) alloc[k] = alloc[k] / (tot || 1);
  }
  return alloc;
}

/** Choices for the coming round. */
export function botTurn(g: GameState, p: PlayerState, rng: RNG) {
  const arch = p.botArchetype!;
  const d = g.config.difficulty;
  const prof = BOT_PROFILES[arch];
  const tau = DIFFICULTY[d].tau;
  const ceiling = ceilingFor(arch, d);
  if (g.round === 1) {
    if (arch === 'verity') p.botMood = rng() < STEWARD_DEVOUT_P ? 'devout' : 'wavering';
    setChain(g, p, botInitialChain(rng, arch, g.product, d, p.botMood));
  } else {
    const next = cloneChain(p.chain);
    if (arch === 'calder') {
      const leader = [...g.players].filter((x) => x.id !== p.id).sort((a, b) => b.cash - a.cash)[0];
      if (leader && leader.cash > p.cash) {
        for (const slot of slotKeys(g.product)) {
          const id = getSlot(leader.chain, slot);
          if (id && rng() < 0.6) setSlot(next, slot, id);
        }
      }
      enforceConstraints(next, g.product, ceiling, TUNING.roundBudget);
    } else if (arch === 'orrin') {
      // reacts late: to events suffered two rounds ago
      const old = g.drawn.find((x) => x.round === g.round - 2);
      const hitIds = old?.hits.filter((h) => h.playerId === p.id).map((h) => h.eventId) ?? [];
      if (hitIds.length) {
        const comps = componentsOf(g, p).sort((a, b) => a.eVisible - b.eVisible);
        const worst = comps[0];
        if (worst) {
          const slot = (worst.kind === 'site' ? `site:${worst.mineral}` : worst.kind === 'refiner' ? `refiner:${worst.mineral}` : worst.kind) as SlotKey;
          const better = slotOptions(slot).filter((o) => o.eVisible > worst.eVisible);
          if (better.length) setSlot(next, slot, softmaxPick(rng, better, (o) => (prof.beta * o.eVisible - prof.alpha * o.cost) / 10, tau).id);
        }
        enforceConstraints(next, g.product, ceiling, TUNING.roundBudget);
      }
    }
    setChain(g, p, next, { afterEvent: (p.eventsSuffered.length ?? 0) > 0 });
  }
  const reactNow = arch === 'orrin' ? g.round >= 3 : true;
  p.allocation = p.botMood === 'devout' ? { NA: 1 / 3, EU: 1 / 3, APAC: 1 / 3 } : botAllocation(arch, p, g.product, reactNow);
  // audits: the Steward over-pays (every round); Sovereign bots also audit
  const audits = arch === 'verity' ? (p.botMood === 'devout' ? 1 : 2) : DIFFICULTY[d].botsAudit ? 1 : 0;
  for (let i = 0; i < audits; i++) if (roundCost(g, p) + (p.auditsThisRound + 1) * TUNING.roundBudget * TUNING.auditCostFraction <= TUNING.roundBudget * 1.15) buyAudit(g, p);
}
