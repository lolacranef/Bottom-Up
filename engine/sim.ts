// Headless simulation: human policies for balancing, full-game runner, finalize (Reckoning + titles).
import { awardTotal, computeAwards, type Award } from './awards';
import { BOT_PROFILES, botTurn, enforceConstraints } from './bots';
import { ENVOYS } from './data/envoys';
import { PRODUCT_BY_ID } from './data/products';
import {
  advanceRound, buyAudit, cloneChain, createGame, emptyChain, gameRng, newPlayer, resolveEvents, setChain, settleRound,
  type GameState,
} from './game';
import { slotKeys, slotOptions, setSlot } from './options';
import { makeRng, pick, softmaxPick, type RNG } from './rng';
import { TUNING, chainComponents, eChainOf, reckon, type Reckoning } from './scoring';
import { assignTitle, characterRead, type TitleId } from './titles';
import { POOLS, type BotArchetype, type Chain, type Difficulty, type EnvoyId, type PlayerState, type Product } from './types';

export type HumanPolicy = 'ethical' | 'mixed' | 'extractive';

export function policyChain(rng: RNG, policy: HumanPolicy, product: Product): Chain {
  for (let attempt = 0; attempt < 40; attempt++) {
    const chain = emptyChain();
    for (const slot of slotKeys(product)) {
      const opts = slotOptions(slot);
      let o;
      if (policy === 'ethical') {
        const pool = opts.filter((x) => x.eVisible >= 70);
        o = softmaxPick(rng, pool.length ? pool : opts, (x) => (1.0 * x.eVisible - 0.5 * x.cost) / 10, 0.7);
      } else if (policy === 'mixed') {
        const pool = opts.filter((x) => x.eVisible >= 38 && x.eVisible <= 80);
        o = softmaxPick(rng, pool.length ? pool : opts, (x) => (0.5 * x.eVisible - 0.6 * x.cost) / 10, 1.0);
      } else {
        o = softmaxPick(rng, opts, (x) => -x.cost / 10, 0.4);
      }
      setSlot(chain, slot, o.id);
    }
    enforceConstraints(chain, product, null, TUNING.roundBudget);
    const E = eChainOf(chainComponents(chain, product), 'true');
    if (policy === 'ethical' && E >= 80) return chain;
    if (policy === 'mixed' && E >= 50 && E <= 65) return chain;
    if (policy === 'extractive' && E <= 35) return chain;
  }
  // deterministic fallback
  const chain = emptyChain();
  for (const slot of slotKeys(product)) {
    const opts = slotOptions(slot);
    const sorted = [...opts].sort((a, b) => (policy === 'extractive' ? a.cost - b.cost : b.eVisible - a.eVisible));
    setSlot(chain, slot, policy === 'mixed' ? sorted[Math.floor(sorted.length / 2)].id : sorted[0].id);
  }
  return chain;
}

export function humanTurn(g: GameState, p: PlayerState, policy: HumanPolicy, rng: RNG) {
  if (g.round === 1) setChain(g, p, policyChain(rng, policy, g.product));
  else setChain(g, p, cloneChain(p.chain));
  // competent allocation: route around locked pools
  const alloc = { ...g.product.demand };
  const closed = POOLS.filter((k) => (p.marketLocks[k] ?? 0) > 0);
  if (closed.length) {
    const open = POOLS.filter((k) => !closed.includes(k));
    const tot = open.reduce((a, k) => a + alloc[k], 0);
    for (const k of closed) alloc[k] = 0;
    for (const k of open) alloc[k] /= tot || 1;
  }
  p.allocation = alloc;
  if (policy === 'ethical' && g.round <= 2) buyAudit(g, p);
}

export interface FinalResult {
  playerId: string;
  reckoning: Reckoning;
  /** Final score: company value plus any ethics-award prize money. This decides the winner. */
  score: number;
  awards: Award[];
  rank: number;
  cashRank: number;
  title: TitleId;
  read: string;
}

export function finalize(g: GameState): FinalResult[] {
  const recks = g.players.map((p) => reckon(p, g.product));
  const awards = computeAwards(g, recks);
  const score = (id: string) => recks.find((r) => r.playerId === id)!.enduringValue + awardTotal(awards, id);
  const byEV = [...recks].sort((a, b) => score(b.playerId) - score(a.playerId)).map((r) => r.playerId);
  const byCash = [...g.players].sort((a, b) => b.cash - a.cash).map((p) => p.id);
  return g.players.map((p, i) => {
    const ctx = { player: p, product: g.product, reckoning: recks[i], rank: byEV.indexOf(p.id) + 1, nPlayers: g.players.length, cashRank: byCash.indexOf(p.id) + 1 };
    const title = assignTitle(ctx);
    return { playerId: p.id, reckoning: recks[i], score: score(p.id), awards: awards.filter((x) => x.winnerId === p.id), rank: ctx.rank, cashRank: ctx.cashRank, title, read: characterRead(title, ctx) };
  });
}

export const BOT_ROSTER: BotArchetype[] = ['vanta', 'orrin', 'calder', 'verity'];

export function makeBots(product: Product, rng: RNG, n = 3): PlayerState[] {
  // Solo default: Arbitrageur + (Hedger | Opportunist) + Steward; all four fill larger salons.
  const roster: BotArchetype[] = n === 3 ? ['vanta', rng() < 0.5 ? 'orrin' : 'calder', 'verity'] : BOT_ROSTER.slice(0, n);
  return roster.map((a) => newPlayer(`bot_${a}`, BOT_PROFILES[a].house, pick(rng, ENVOYS).id, true, product, a));
}

export interface SimOutcome {
  game: GameState;
  results: FinalResult[];
  humanWon: boolean;
  lowestEId: string;
  lowestELeadsCashR2: boolean;
}

export function runSimGame(opts: { seed: string; productId?: string; difficulty?: Difficulty; policy: HumanPolicy; rounds?: number; envoy?: EnvoyId; bots?: number }): SimOutcome {
  const productId = opts.productId ?? 'vessel';
  const product = PRODUCT_BY_ID[productId];
  const rng = makeRng(`${opts.seed}:setup`);
  const human = newPlayer('human', 'Test House', opts.envoy ?? 'cartographer', false, product);
  const g = createGame({ productId, rounds: opts.rounds ?? TUNING.rounds, difficulty: opts.difficulty ?? 'envoy', seed: opts.seed }, [human, ...makeBots(product, rng, opts.bots ?? 3)]);
  let lowestELeadsCashR2 = false;
  let lowestEId = '';
  for (let r = 1; r <= g.config.rounds; r++) {
    for (const p of g.players) {
      const prng = gameRng(g, `turn:${p.id}`);
      if (p.isBot) botTurn(g, p, prng);
      else humanTurn(g, p, opts.policy, prng);
    }
    settleRound(g);
    if (r === 2) {
      const es = g.players.map((p) => ({ id: p.id, e: eChainOf(chainComponents(p.chain, g.product), 'true'), cash: p.cash }));
      const low = es.sort((a, b) => a.e - b.e)[0];
      lowestEId = low.id;
      lowestELeadsCashR2 = g.players.every((p) => p.id === low.id || p.cash <= low.cash);
    }
    resolveEvents(g);
    advanceRound(g);
  }
  const results = finalize(g);
  return { game: g, results, humanWon: results.find((x) => x.playerId === 'human')!.rank === 1, lowestEId, lowestELeadsCashR2 };
}
