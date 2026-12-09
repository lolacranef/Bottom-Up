// Spec §15.3 — Strategy Titles: a rules engine over behavior metrics.
import { PROCESSOR_BY_ID, ROUTE_BY_ID } from './data/processors';
import { MINERAL_LABEL } from './data/products';
import { SITE_BY_ID } from './data/sites';
import { addRisk } from './risk';
import type { Reckoning } from './scoring';
import type { PlayerState, Product } from './types';

export type TitleId =
  | 'lantern_sovereign' | 'long_game_architect' | 'redeemed_baron' | 'gilded_ghost' | 'midnight_admiral'
  | 'hedged_pragmatist' | 'moth_margin' | 'quiet_assayer' | 'chokepoint_gambler' | 'sanctioned_alchemist'
  | 'steady_hand' | 'unwritten_ledger';

export interface TitleDef { id: TitleId; name: string; rule: string; motif: string; hidden?: boolean }

export const TITLES: TitleDef[] = [
  { id: 'lantern_sovereign', name: 'The Lantern Sovereign', rule: 'E ≥ 85, audits ≥ 2, won', motif: 'A crowned figure holding a lantern over a clean map' },
  { id: 'redeemed_baron', name: 'The Redeemed Baron', rule: 'Started E < 40, finished E ≥ 70', motif: 'Broken chain turning into a vine' },
  { id: 'sanctioned_alchemist', name: 'The Sanctioned Alchemist', rule: 'Used ≥ 2 sanctions-exposed sources', motif: 'Transmutation circle cracked in red' },
  { id: 'midnight_admiral', name: 'Admiral of the Midnight Fleet', rule: 'Used Umbra Line ≥ 2 rounds', motif: 'A shadow ship under a black moon' },
  { id: 'gilded_ghost', name: 'The Gilded Ghost', rule: 'High cash, E < 35', motif: 'Golden mask over smoke' },
  { id: 'long_game_architect', name: 'The Long-Game Architect', rule: 'E ≥ 75, Resilience ≥ 0.7', motif: 'Blueprint constellations, an arch of light' },
  { id: 'moth_margin', name: 'The Moth Who Chased Margin', rule: 'Switched toward cheaper options after events', motif: 'A moth circling a burning ingot' },
  { id: 'quiet_assayer', name: 'The Quiet Assayer', rule: 'Audits ≥ 3, mid-ranked', motif: 'A loupe revealing hidden violet' },
  { id: 'chokepoint_gambler', name: 'The Chokepoint Gambler', rule: 'Single-source in ≥ 3 minerals through a contested chokepoint', motif: 'A narrow strait with one glowing ship' },
  { id: 'hedged_pragmatist', name: 'The Hedged Pragmatist', rule: 'E 40–70, diversified ≥ 2 minerals', motif: 'Balanced scales with twin flames' },
  { id: 'steady_hand', name: 'The Steady Hand', rule: 'E ≥ 60, no other title', motif: 'A still hand over a level ledger', hidden: true },
  { id: 'unwritten_ledger', name: 'The Unwritten Ledger', rule: 'No defining pattern yet', motif: 'An open book with blank, glowing pages', hidden: true },
];

export const TITLE_BY_ID = Object.fromEntries(TITLES.map((t) => [t.id, t])) as Record<TitleId, TitleDef>;

export interface TitleContext {
  player: PlayerState;
  product: Product;
  reckoning: Reckoning;
  rank: number; // 1 = winner
  nPlayers: number;
  cashRank: number;
}

const SANCTION_TAGS = ['russia', 'shadow', 'uflpa', 'kachin'];

/** Sources under sanctions, entity-list or armed-group-sanctions exposure used at any point. */
export function sanctionsExposedSources(p: PlayerState): Set<string> {
  const used = new Set<string>();
  const check = (id: string | undefined, tags: string[] | undefined) => { if (id && tags?.some((t) => SANCTION_TAGS.includes(t))) used.add(id); };
  for (const h of p.history) {
    for (const picks of Object.values(h.chain.sites)) for (const x of picks ?? []) check(x.siteId, SITE_BY_ID[x.siteId]?.tags);
    for (const id of [...Object.values(h.chain.refiners), h.chain.forge, h.chain.carrier]) check(id, id ? PROCESSOR_BY_ID[id]?.tags : undefined);
    check(h.chain.route, ROUTE_BY_ID[h.chain.route]?.tags);
  }
  return used;
}

export function assignTitle(ctx: TitleContext): TitleId {
  const { player: p, reckoning: r, product } = ctx;
  const E = r.eChain;
  const startE = p.history[0]?.eChain ?? E;
  const minerals = product.bom.map((b) => b.mineral);
  const blended = minerals.filter((m) => (p.chain.sites[m]?.length ?? 0) > 1).length;
  const singleSource = minerals.length - blended;
  const route = ROUTE_BY_ID[p.chain.route];
  if (E >= 85 && p.audits >= 2 && ctx.rank === 1) return 'lantern_sovereign';
  if (startE < 40 && E >= 70) return 'redeemed_baron';
  if (E < 35 && ctx.cashRank === 1) return 'gilded_ghost';
  const sanctioned = sanctionsExposedSources(p).size;
  if (p.umbraRounds >= 2 && sanctioned <= 2) return 'midnight_admiral';
  if (sanctioned >= 2) return 'sanctioned_alchemist';
  if (E >= 75 && r.resilience >= 0.7) return 'long_game_architect';
  if (p.cheaperSwitchesAfterEvent >= 1) return 'moth_margin';
  if (p.audits >= 3 && ctx.rank > 1 && ctx.rank < ctx.nPlayers) return 'quiet_assayer';
  if (singleSource >= 3 && route && route.risk.CHK >= 80 && E < 75) return 'chokepoint_gambler';
  if (E >= 40 && E <= 70 && blended >= 2) return 'hedged_pragmatist';
  if (E >= 60) return 'steady_hand';
  return 'unwritten_ledger';
}

/** The 3–4 sentence character read, with the player's real decisions slotted in. */
export function characterRead(id: TitleId, ctx: TitleContext): string {
  const p = ctx.player;
  const worst = worstSite(p);
  const place = worst ? worst.name.split(':')[0].split(',')[0] : 'the far side of the map';
  const mineral = worst ? MINERAL_LABEL[worst.mineral] : 'ore';
  const ev = Math.round(ctx.reckoning.enduringValue);
  switch (id) {
    case 'lantern_sovereign':
      return `You paid for light where others bought shadow, and you paid for it twice: once in cost, once in audits. The market called it expensive until the market called it the only thing left standing. Enduring Value ${ev}. Every crystal in your crown can say where it was born.`;
    case 'long_game_architect':
      return `You built a chain with spare arches: second sources, audited seams, a route that does not pass through a single throat. Storms came and the structure flexed instead of breaking. Patience compounded into ${ev}.`;
    case 'redeemed_baron':
      return `You opened the earth at ${place} because it was cheap, and then you saw what cheap meant. Mid-game you broke the chain and replanted it. The scars still show, but so does the vine.`;
    case 'gilded_ghost':
      return `You opened the earth at ${place}, and the margins were beautiful. But margins are not memory. The market remembered ${place} before you did. The gold was real; the value was a mask.`;
    case 'midnight_admiral':
      return `Your ships ran dark, transponders off, flags of convenience snapping in the wind. It was fast and it was cheap until a boarding party asked for the log. A fleet that cannot be insured is not a fleet; it is a wager.`;
    case 'hedged_pragmatist':
      return `You split your bets, two sources where one would do, and the scales never tipped far either way. Not a saint, not a sinner: a steward of the middle. The middle is safer than the edge, and less than the summit.`;
    case 'moth_margin':
      return `When the event hit, you flew toward the cheapest flame. It felt like survival. It was a second exposure stacked on the first, and the liability tail grew in the dark.`;
    case 'quiet_assayer':
      return `You kept lifting the loupe, audit after audit, and saw the violet others never looked for. Knowledge did not crown you, but it kept you out of the fire. The seams you did not buy are the ones that would have cost you most.`;
    case 'chokepoint_gambler':
      return `One mine per mineral, one route through one narrow strait. Efficient, elegant and brittle. Every round you were one drone, one decree or one drought away from silence.`;
    case 'sanctioned_alchemist':
      return `You tried to turn sanctioned ${mineral.toLowerCase()} into gold. The transmutation held for a while, until the banks stopped answering. The circle cracked where the law ran through it.`;
    case 'steady_hand':
      return `No grand gesture, no great sin. You chose reasonable suppliers and kept your nerve. The ledger is level, and level ledgers endure.`;
    default:
      return `Your chain has not yet told its story. Try another run and let the choices speak louder.`;
  }
}

export function worstSite(p: PlayerState) {
  let worst: (typeof SITE_BY_ID)[string] | undefined;
  let wE = 101;
  for (const picks of Object.values(p.chain.sites)) for (const x of picks ?? []) {
    const s = SITE_BY_ID[x.siteId];
    if (!s) continue;
    const r = addRisk(s.risk, s.hiddenRisk);
    const e = 100 - (r.CON * 0.22 + r.LAB * 0.24 + r.ENV * 0.18 + r.SAN * 0.14 + r.GOV * 0.12 + r.CHK * 0.1);
    if (e < wE) { wE = e; worst = s; }
  }
  return worst;
}
