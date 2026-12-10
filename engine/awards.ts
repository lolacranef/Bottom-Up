// Ethics awards, handed out at the end of the game. Each comes with prize money that counts toward the final score,
// so a clean, well-checked supply chain can win even if a riskier rival made more cash.
import type { GameState } from './game';
import { chainComponents, chainRiskOf, type Reckoning } from './scoring';
import type { PlayerState, RiskAxis } from './types';

export interface Award { id: string; name: string; plain: string; prize: number; winnerId: string; why: string }

const MIN_ETHICS = 50; // nobody wins an ethics award with a chain scoring under 50
/** Overall size of the prizes, tuned so awards matter without swamping the business result (see tests/balance). */
export const AWARD_SCALE = 0.25;

interface Row { p: PlayerState; r: Reckoning; risk: Record<RiskAxis, number> }

export function computeAwards(g: GameState, recks: Reckoning[]): Award[] {
  const rows: Row[] = g.players.map((p, i) => ({ p, r: recks[i], risk: chainRiskOf(chainComponents(p.chain, g.product), 'true') }));
  const eligible = rows.filter((x) => x.r.eChain >= MIN_ETHICS);
  const out: Award[] = [];
  const give = (id: string, name: string, plain: string, prize: number, score: (x: Row) => number, why: (x: Row) => string) => {
    // One award per company, so a single clean rival can't sweep every prize.
    const pool = eligible.filter((x) => !out.some((o) => o.winnerId === x.p.id));
    if (!pool.length) return;
    const best = [...pool].sort((a, b) => score(b) - score(a) || b.r.eChain - a.r.eChain)[0];
    out.push({ id, name, plain, prize: Math.round(prize * AWARD_SCALE), winnerId: best.p.id, why: why(best) });
  };
  give('clean', 'Cleanest Supply Chain', 'The company whose whole supply chain is the most ethical.', 120, (x) => x.r.eChain, (x) => `Ethics score of ${Math.round(x.r.eChain)} out of 100.`);
  give('workers', 'Best for Workers', 'The lowest risk of forced labor, child labor or unsafe work.', 60, (x) => -x.risk.LAB, (x) => `Worker-abuse risk of only ${Math.round(x.risk.LAB)} out of 100.`);
  give('planet', 'Greenest Company', 'The least pollution and damage to land and water.', 60, (x) => -x.risk.ENV, (x) => `Pollution risk of only ${Math.round(x.risk.ENV)} out of 100.`);
  give('peace', 'Conflict-Free Award', 'No money flowing to armed groups or sanctioned governments.', 50, (x) => -(x.risk.CON + x.risk.SAN) / 2, (x) => `Conflict and sanctions risk of ${Math.round((x.risk.CON + x.risk.SAN) / 2)} out of 100.`);
  give('open', 'Most Transparent', 'The company that checked its suppliers the most.', 40, (x) => x.p.audits, (x) => `${x.p.audits} supplier check${x.p.audits === 1 ? '' : 's'} during the game.`);
  return out;
}

export const awardTotal = (awards: Award[], playerId: string) => awards.filter((a) => a.winnerId === playerId).reduce((t, a) => t + a.prize, 0);
