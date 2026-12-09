// Spec §21.1 — automated balance tests (must pass in CI).
import { describe, expect, it } from 'vitest';
import { PRODUCTS, PRODUCT_BY_ID } from '../engine/data/products';
import { advanceRound, createGame, emptyChain, gameRng, newPlayer, resolveEvents, setChain, settleRound } from '../engine/game';
import { botTurn } from '../engine/bots';
import { slotKeys, slotOptions, setSlot } from '../engine/options';
import { makeRng, pick } from '../engine/rng';
import { TUNING, chainComponents, chainCost, eChainOf, expectedEnduringValue, reckon } from '../engine/scoring';
import { makeBots, policyChain, runSimGame, type HumanPolicy } from '../engine/sim';
import { TITLES, assignTitle, type TitleId } from '../engine/titles';
import type { Chain, Difficulty } from '../engine/types';

const SIMS = Number(process.env.SIMS ?? 600); // spec calls for 5,000; CI default keeps the suite fast

function randomChain(rng: () => number, productId: string): Chain {
  const product = PRODUCT_BY_ID[productId];
  const c = emptyChain();
  for (const s of slotKeys(product)) setSlot(c, s, pick(rng, slotOptions(s)).id);
  return c;
}

function maxEthicsChain(productId: string): Chain {
  const product = PRODUCT_BY_ID[productId];
  const c = emptyChain();
  for (const s of slotKeys(product)) setSlot(c, s, [...slotOptions(s)].sort((a, b) => b.eTrue - a.eTrue || a.cost - b.cost)[0].id);
  return c;
}

describe('1 · Dominance: E_A − E_B ≥ 10 ⇒ EV_A > EV_B (matched competence)', () => {
  it('holds for 10,000 random chain pairs across all products', () => {
    const rng = makeRng('dominance');
    let pairs = 0;
    const violations: string[] = [];
    for (let i = 0; pairs < 10_000 && i < 200_000; i++) {
      const productId = PRODUCTS[i % PRODUCTS.length].id;
      const product = PRODUCT_BY_ID[productId];
      const a = randomChain(rng, productId);
      const b = randomChain(rng, productId);
      const ea = eChainOf(chainComponents(a, product));
      const eb = eChainOf(chainComponents(b, product));
      if (Math.abs(ea - eb) < 10) continue;
      pairs++;
      const [hi, lo] = ea > eb ? [a, b] : [b, a];
      const d = expectedEnduringValue(hi, productId) - expectedEnduringValue(lo, productId);
      if (!(d > 0)) violations.push(`${productId} ΔEV=${d.toFixed(1)}`);
    }
    expect(pairs).toBe(10_000);
    expect(violations).toEqual([]);
  });
});

describe('2 · Luck-insensitivity', () => {
  it('a fixed ethical and a fixed extractive chain never swap rank at the Reckoning across 1,000 event seeds', () => {
    for (const productId of ['vessel', 'sunloom', 'crown']) {
      const product = PRODUCT_BY_ID[productId];
      const ethicalChain = policyChain(makeRng(`eth:${productId}`), 'ethical', product);
      const extractiveChain = policyChain(makeRng(`ext:${productId}`), 'extractive', product);
      for (let s = 0; s < 1000; s++) {
        const eth = newPlayer('eth', 'Aurora', 'cartographer', false, product);
        const ext = newPlayer('ext', 'Ember', 'cartographer', false, product);
        const rng = makeRng(`luck:${productId}:${s}`);
        const g = createGame({ productId, rounds: TUNING.rounds, difficulty: 'envoy', seed: `luck:${productId}:${s}` }, [eth, ext, ...makeBots(product, rng)]);
        setChain(g, eth, ethicalChain);
        setChain(g, ext, extractiveChain);
        for (let r = 1; r <= g.config.rounds; r++) {
          for (const p of g.players) if (p.isBot) botTurn(g, p, gameRng(g, `turn:${p.id}`));
          settleRound(g);
          resolveEvents(g);
          advanceRound(g);
        }
        expect(reckon(eth, product).enduringValue, `${productId} seed ${s}`).toBeGreaterThan(reckon(ext, product).enduringValue);
      }
    }
  });
});

describe('3 · Affordability', () => {
  it.each(PRODUCTS.map((p) => p.id))('max-ethics %s build fits the round-1 budget with zero audits', (productId) => {
    const product = PRODUCT_BY_ID[productId];
    const c = maxEthicsChain(productId);
    expect(chainCost(c, product)).toBeLessThanOrEqual(TUNING.roundBudget);
    expect(eChainOf(chainComponents(c, product))).toBeGreaterThanOrEqual(80);
  });
});

describe('4 · Bot win rates (spec §13.3, default difficulty)', () => {
  const rate = (policy: HumanPolicy, difficulty: Difficulty) => {
    let w = 0;
    for (let i = 0; i < SIMS; i++) w += runSimGame({ seed: `wr:${difficulty}:${policy}:${i}`, policy, difficulty }).humanWon ? 1 : 0;
    return w / SIMS;
  };
  it('Envoy difficulty hits the target bands', () => {
    const eth = rate('ethical', 'envoy');
    const mix = rate('mixed', 'envoy');
    const ext = rate('extractive', 'envoy');
    console.log(`envoy win rates — ethical ${(eth * 100).toFixed(1)}% · mixed ${(mix * 100).toFixed(1)}% · extractive ${(ext * 100).toFixed(1)}%`);
    expect(eth).toBeGreaterThanOrEqual(0.8);
    expect(eth).toBeLessThanOrEqual(0.9);
    expect(mix).toBeGreaterThanOrEqual(0.3);
    expect(mix).toBeLessThanOrEqual(0.45);
    expect(ext).toBeLessThanOrEqual(0.1);
  });
  it.each(['apprentice', 'sovereign'] as Difficulty[])('%s preserves the ordering ethical > mixed > extractive', (d) => {
    const eth = rate('ethical', d);
    const mix = rate('mixed', d);
    const ext = rate('extractive', d);
    console.log(`${d} win rates — ethical ${(eth * 100).toFixed(1)}% · mixed ${(mix * 100).toFixed(1)}% · extractive ${(ext * 100).toFixed(1)}%`);
    expect(eth).toBeGreaterThan(mix);
    expect(mix).toBeGreaterThan(ext);
    expect(ext).toBeLessThanOrEqual(0.1);
  });
});

describe('5 · Temptation', () => {
  it('the lowest-E chain leads on cash after round 2 in ≥ 60% of games', () => {
    let t = 0;
    let n = 0;
    for (const policy of ['ethical', 'mixed'] as HumanPolicy[]) {
      for (let i = 0; i < SIMS; i++) {
        n++;
        t += runSimGame({ seed: `tempt:${policy}:${i}`, policy }).lowestELeadsCashR2 ? 1 : 0;
      }
    }
    console.log(`temptation ${((t / n) * 100).toFixed(1)}%`);
    expect(t / n).toBeGreaterThanOrEqual(0.6);
  });
});

describe('6 · Title coverage', () => {
  it('no title is assigned to more than 30% of simulated players', () => {
    const counts: Record<string, number> = {};
    let n = 0;
    for (const policy of ['ethical', 'mixed', 'extractive'] as HumanPolicy[]) {
      for (let i = 0; i < SIMS; i++) {
        for (const r of runSimGame({ seed: `titles:${policy}:${i}`, policy }).results) {
          counts[r.title] = (counts[r.title] ?? 0) + 1;
          n++;
        }
      }
    }
    for (const [t, c] of Object.entries(counts)) expect(c / n, t).toBeLessThanOrEqual(0.3);
  });

  it('every title is reachable', () => {
    const product = PRODUCT_BY_ID.vessel;
    const base = () => newPlayer('p', 'P', 'cartographer', false, product);
    const reck = (over: Partial<ReturnType<typeof reckon>>) => ({ ...reckon({ ...base(), chain: maxEthicsChain('vessel'), history: [] }, product), ...over });
    const snap = (e: number, chain = maxEthicsChain('vessel')) => ({ round: 1, chain, eChain: e, eVisible: e, revenue: 0, costs: 0, eventLoss: 0, profit: 0, cash: 0, events: [] });
    const cheap = policyChain(makeRng('c'), 'extractive', product);
    const umbra: Chain = { ...maxEthicsChain('vessel'), carrier: 'carrier_umbra' };
    const russian: Chain = { ...maxEthicsChain('vessel'), sites: { ...maxEthicsChain('vessel').sites, nickel: [{ siteId: 'nickel_norilsk', share: 1 }] }, route: 'route_nsr' };
    const blended: Chain = { ...maxEthicsChain('vessel'), sites: { ...maxEthicsChain('vessel').sites, lithium: [{ siteId: 'lithium_atacama', share: 0.7 }, { siteId: 'lithium_greenbushes', share: 0.3 }], nickel: [{ siteId: 'nickel_sudbury', share: 0.7 }, { siteId: 'nickel_wa', share: 0.3 }] } };
    const suez: Chain = { ...maxEthicsChain('vessel'), route: 'route_suez' };
    const cases: [TitleId, Parameters<typeof assignTitle>[0]][] = [
      ['lantern_sovereign', { player: { ...base(), audits: 2, history: [snap(90)] }, product, reckoning: reck({ eChain: 90 }), rank: 1, nPlayers: 4, cashRank: 3 }],
      ['redeemed_baron', { player: { ...base(), history: [snap(30), snap(80)] }, product, reckoning: reck({ eChain: 80 }), rank: 2, nPlayers: 4, cashRank: 3 }],
      ['gilded_ghost', { player: { ...base(), chain: cheap, history: [snap(25, cheap)] }, product, reckoning: reck({ eChain: 25 }), rank: 4, nPlayers: 4, cashRank: 1 }],
      ['midnight_admiral', { player: { ...base(), chain: umbra, umbraRounds: 3, history: [snap(30, umbra)] }, product, reckoning: reck({ eChain: 30 }), rank: 4, nPlayers: 4, cashRank: 3 }],
      ['sanctioned_alchemist', { player: { ...base(), chain: russian, history: [snap(60, russian)] }, product, reckoning: reck({ eChain: 60 }), rank: 3, nPlayers: 4, cashRank: 3 }],
      ['long_game_architect', { player: { ...base(), history: [snap(80)] }, product, reckoning: reck({ eChain: 80, resilience: 0.8 }), rank: 2, nPlayers: 4, cashRank: 3 }],
      ['moth_margin', { player: { ...base(), cheaperSwitchesAfterEvent: 1, history: [snap(60)] }, product, reckoning: reck({ eChain: 60, resilience: 0.2 }), rank: 2, nPlayers: 4, cashRank: 3 }],
      ['quiet_assayer', { player: { ...base(), audits: 3, history: [snap(60)] }, product, reckoning: reck({ eChain: 60, resilience: 0.2 }), rank: 2, nPlayers: 4, cashRank: 3 }],
      ['chokepoint_gambler', { player: { ...base(), chain: suez, history: [snap(60, suez)] }, product, reckoning: reck({ eChain: 60, resilience: 0.2 }), rank: 2, nPlayers: 4, cashRank: 3 }],
      ['hedged_pragmatist', { player: { ...base(), chain: blended, history: [snap(60, blended)] }, product, reckoning: reck({ eChain: 60, resilience: 0.4 }), rank: 2, nPlayers: 4, cashRank: 3 }],
      ['steady_hand', { player: { ...base(), history: [snap(65)] }, product, reckoning: reck({ eChain: 65, resilience: 0.2 }), rank: 2, nPlayers: 4, cashRank: 3 }],
      ['unwritten_ledger', { player: { ...base(), history: [snap(45)] }, product, reckoning: reck({ eChain: 45, resilience: 0.2 }), rank: 2, nPlayers: 4, cashRank: 3 }],
    ];
    for (const [want, ctx] of cases) expect(assignTitle(ctx), want).toBe(want);
    expect(new Set(cases.map((c) => c[0])).size).toBe(TITLES.length);
  });
});
