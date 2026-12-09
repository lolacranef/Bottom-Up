// Balance report: dominance, win rates, temptation, title coverage. `npm run calibrate`
import { PRODUCTS } from '../engine/data/products';
import { emptyChain } from '../engine/game';
import { slotKeys, slotOptions, setSlot } from '../engine/options';
import { makeRng, pick } from '../engine/rng';
import { chainComponents, chainCost, eChainOf, expectedEnduringValue, TUNING } from '../engine/scoring';
import { runSimGame, type HumanPolicy } from '../engine/sim';
import type { Difficulty } from '../engine/types';

const N = Number(process.env.N ?? 400);

function randomChain(rng: () => number, productId: string) {
  const product = PRODUCTS.find((p) => p.id === productId)!;
  const c = emptyChain();
  for (const s of slotKeys(product)) setSlot(c, s, pick(rng, slotOptions(s)).id);
  return c;
}

// 1. Dominance
for (const product of PRODUCTS) {
  const rng = makeRng('dom:' + product.id);
  let pairs = 0, viol = 0, worst = 0;
  for (let i = 0; i < 4000; i++) {
    const a = randomChain(rng, product.id), b = randomChain(rng, product.id);
    const ea = eChainOf(chainComponents(a, product)), eb = eChainOf(chainComponents(b, product));
    if (Math.abs(ea - eb) < 10) continue;
    pairs++;
    const [hi, lo] = ea > eb ? [a, b] : [b, a];
    const d = expectedEnduringValue(hi, product.id) - expectedEnduringValue(lo, product.id);
    if (d <= 0) { viol++; worst = Math.min(worst, d); }
  }
  console.log(`dominance ${product.id}: pairs=${pairs} violations=${viol} worst=${worst.toFixed(1)}`);
}

// EV range sanity
for (const product of PRODUCTS) {
  const rng = makeRng('range:' + product.id);
  const rows: [number, number, number][] = [];
  for (let i = 0; i < 2000; i++) { const c = randomChain(rng, product.id); const comps = chainComponents(c, product); rows.push([eChainOf(comps), chainCost(c, product), expectedEnduringValue(c, product.id)]); }
  rows.sort((a, b) => a[0] - b[0]);
  const q = (f: number) => rows[Math.floor(f * (rows.length - 1))];
  console.log(`range ${product.id}: E/cost/EV  min=${q(0).map((x) => x.toFixed(0))}  med=${q(0.5).map((x) => x.toFixed(0))}  max=${q(1).map((x) => x.toFixed(0))}`);
}

// 2. Win rates & temptation
for (const d of ['apprentice', 'envoy', 'sovereign'] as Difficulty[]) {
  for (const policy of ['ethical', 'mixed', 'extractive'] as HumanPolicy[]) {
    let wins = 0, tempt = 0;
    const titles: Record<string, number> = {};
    for (let i = 0; i < N; i++) {
      const o = runSimGame({ seed: `wr:${d}:${policy}:${i}`, difficulty: d, policy });
      wins += o.humanWon ? 1 : 0;
      tempt += o.lowestELeadsCashR2 ? 1 : 0;
      for (const r of o.results) titles[r.title] = (titles[r.title] ?? 0) + 1;
    }
    console.log(`${d.padEnd(10)} ${policy.padEnd(10)} win=${((wins / N) * 100).toFixed(1)}%  temptation=${((tempt / N) * 100).toFixed(1)}%`);
    if (policy === 'mixed') console.log('   titles', Object.entries(titles).map(([k, v]) => `${k}:${((v / (N * 4)) * 100).toFixed(0)}%`).join(' '));
  }
}
console.log('budget', TUNING.roundBudget);
