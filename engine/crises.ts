// Crises: after each round's sales, three real-world problems arise. Each one is explained in plain
// language, shows exactly which of your suppliers it touches, and offers real choices with trade-offs
// (including sending a team to investigate on the ground).
import { EVENTS, EVENT_BY_ID, type EventDef } from './data/events';
import { CARRIERS, FORGES, PROCESSOR_BY_ID, ROUTES, ROUTE_BY_ID, refinersFor } from './data/processors';
import { SITE_BY_ID, sitesFor } from './data/sites';
import { addRisk, ethicsOf } from './risk';
import { TUNING, chainComponents, eChainOf, type Component } from './scoring';
import { applyEffects, componentsOf, exposureOf, gameRng, perk, playerMods, resolveEvents, rippleFor, severityDetail, type GameState } from './game';
import { POOLS, type EventHit, type Mineral, type PlayerState, type Pool, type RiskAxis } from './types';

/** Game money is shown as dollars: 1 point = $10k. */
export function money(n: number): string {
  const k = Math.abs(n) * 10;
  const s = k >= 1000 ? `$${(k / 1000).toFixed(k >= 10000 ? 0 : 1)}M` : `$${Math.round(k)}k`;
  return n < 0 ? `−${s}` : s;
}
/** Units: a settlement's unit fraction × 10,000 devices. */
export const unitsOf = (u: number) => Math.round(u * 10000);

export type CrisisKind = 'conflict' | 'trade' | 'labor' | 'shipping' | 'disaster' | 'government' | 'law' | 'good';
export const CRISIS_KIND: Record<string, CrisisKind> = {
  E1: 'trade', E2: 'trade', E3: 'labor', E4: 'shipping', E5: 'conflict', E6: 'conflict', E7: 'labor', E8: 'government',
  E9: 'disaster', E10: 'government', E11: 'trade', E12: 'trade', E13: 'law', E14: 'good', E15: 'good', E16: 'good',
};
export const KIND_LABEL: Record<CrisisKind, string> = {
  conflict: 'Armed conflict', trade: 'Trade restrictions', labor: 'Worker abuse', shipping: 'Shipping disruption',
  disaster: 'Environmental disaster', government: 'Government action', law: 'New law', good: 'Good news',
};

/** Plain-language write-up of every real-world event. */
export const PLAIN: Record<string, { title: string; what: string; real: string }> = {
  E1: { title: 'Congo limits cobalt exports', what: 'The Democratic Republic of Congo mines about 70% of the world’s cobalt. Its government has capped how much cobalt companies may export, so export permits are now scarce and expensive.', real: 'Congo replaced a cobalt export ban with yearly export quotas in 2025–26.' },
  E2: { title: 'China stops approving mineral exports', what: 'China refines most of the world’s rare earths, graphite and gallium. It has stopped approving export licenses, so shipments from Chinese suppliers are stuck in warehouses.', real: 'China requires licenses to export several critical minerals and has frozen approvals before.' },
  E3: { title: 'US blocks goods linked to forced labor', what: 'US customs added more companies to its forced-labor list. Any product containing parts from those companies can be seized at the US border.', real: 'The Uyghur Forced Labor Prevention Act (UFLPA) list grew to 187 companies in 2026.' },
  E4: { title: 'Attacks on cargo ships in the Red Sea', what: 'Drones and missiles are hitting cargo ships near Yemen, on the route to the Suez Canal. Insurance prices have jumped and some cargo is being lost.', real: 'Houthi attacks since late 2023 forced many shipping lines to sail around Africa instead.' },
  E5: { title: 'Fighting closes the Myanmar–China border', what: 'Fighting in Myanmar’s Kachin State closed the border with China. Rare earths mined there, many in mines run by armed groups, can’t get out.', real: 'The China–Myanmar border at Pangwa closed in June 2026.' },
  E6: { title: 'Rebels seize mines in eastern Congo', what: 'The M23 armed group has taken over mining towns in North Kivu. Money from minerals mined there now helps pay for the war.', real: 'UN experts report M23 has controlled the Rubaya coltan mines since 2024.' },
  E7: { title: 'Journalists expose abuse at a supplier', what: 'A news investigation with drone footage shows dangerous working conditions and pollution at one of the suppliers in the industry. Companies buying from them are named.', real: 'NGO reports on Indonesian nickel parks and Congolese cobalt mines (2026).' },
  E8: { title: 'Government seizes foreign-owned mines', what: 'A military government declared foreign-owned mines national property. Investments there are lost and output stops.', real: 'Mali’s government seized gold stocks and detained mining staff in 2024–25.' },
  E9: { title: 'Mine waste dam collapses', what: 'A dam holding toxic mine waste burst and flooded the valley below. People were hurt and rivers are poisoned.', real: 'The Brumadinho dam collapse in Brazil (2019) killed 270 people.' },
  E10: { title: 'Local communities block mine roads', what: 'Communities near a mine blocked the roads over water shortages and pollution. Nothing can leave the mine until there is a deal.', real: 'Peru’s Las Bambas copper mine has been blockaded for hundreds of days.' },
  E11: { title: 'New sanctions on Russia', what: 'New sanctions mean banks won’t process payments for Russian metals and shipping companies won’t carry them.', real: 'Western sanctions since 2022 target Russian metals, banks and shipping.' },
  E12: { title: 'Navy seizes a “shadow fleet” ship', what: 'Authorities boarded a cargo ship that had switched off its tracking to hide where it had been. Its cargo is seized.', real: 'European navies have detained “shadow fleet” ships in the Baltic Sea.' },
  E13: { title: 'Europe’s supply-chain law takes effect', what: 'A new EU law makes companies prove their supply chains are free of abuse and pollution. Companies with weak chains must pay to fix them or face fines.', real: 'EU Battery Regulation and the Corporate Sustainability Due Diligence Directive.' },
  E14: { title: 'Buyers start paying more for clean products', what: 'Big buyers in North America and Europe now pay extra for products whose supply chains are clean and traceable.', real: 'Governments and companies increasingly require certified responsible sourcing.' },
  E15: { title: 'Investors reward companies that audit', what: 'A major investment index added companies that regularly audit their suppliers. Being on it makes borrowing cheaper.', real: 'ESG ratings affect companies’ cost of borrowing.' },
  E16: { title: 'Recycling gets cheaper', what: 'A new recycling process makes recovered metals cheaper. Companies that use recycled materials save money.', real: 'Battery recycling capacity is scaling up quickly worldwide.' },
};

export interface Severity { sev: number; worst?: Component; axis?: RiskAxis; risk: number }
export interface Crisis { eventId: string; kind: CrisisKind; exposed: boolean; matched: Component[]; botHits: EventHit[]; severity: Severity; ripple?: { cost: number; k: number; risk: number } }

function humanHit(ev: EventDef, comps: Component[], p: PlayerState): { exposed: boolean; matched: Component[] } {
  if (ev.deterministic) {
    const ok = ev.eligible ? ev.eligible({ eTrue: eChainOf(comps, 'true'), eVisible: eChainOf(comps, 'visible'), audits: p.audits, comps }) : true;
    return { exposed: ok, matched: comps };
  }
  const ex = exposureOf(ev, comps);
  return { exposed: ex.exposure > 0, matched: ex.matched };
}

/** Choose this round's three crises (favouring ones that touch the player) and resolve them for the AI houses. */
export function planCrises(g: GameState, n = 3): Crisis[] {
  const h = g.players.find((p) => !p.isBot)!;
  const rng = gameRng(g, `crises:${g.round}`);
  const seen = new Set(g.drawn.flatMap((d) => d.eventIds));
  let pool = EVENTS.filter((e) => !seen.has(e.id));
  if (pool.length < n) pool = [...EVENTS];
  const comps = componentsOf(g, h);
  const scored = pool.map((ev) => ({ ev, hit: humanHit(ev, comps, h), r: rng() }));
  const exposed = scored.filter((s) => s.hit.exposed).sort((a, b) => a.r - b.r);
  const other = scored.filter((s) => !s.hit.exposed).sort((a, b) => a.r - b.r);
  const chosen = [...exposed.slice(0, 2), ...other.slice(0, n - Math.min(2, exposed.length))];
  if (chosen.length < n) chosen.push(...exposed.slice(2, 2 + n - chosen.length));
  chosen.sort((a, b) => a.r - b.r);
  const res = resolveEvents(g, chosen.map((c) => c.ev.id), (p) => p.isBot);
  // Every bad event costs the player something: if none of their suppliers is directly involved, they pay the knock-on cost now.
  const ripples = new Map<string, { cost: number; k: number; risk: number }>();
  for (const c of chosen) if (!c.hit.exposed && !c.ev.positive) { const rp = rippleFor(g, h, c.ev); h.pendingCosts += rp.cost; ripples.set(c.ev.id, rp); }
  return chosen.map((c) => ({ ripple: ripples.get(c.ev.id), eventId: c.ev.id, kind: CRISIS_KIND[c.ev.id] ?? 'government', exposed: c.hit.exposed, matched: c.hit.matched, botHits: res.hits.filter((x) => x.eventId === c.ev.id), severity: c.hit.exposed ? severityDetail(c.ev, c.hit.matched) : { sev: 1, risk: 0 } }));
}

// ───────── investigation findings ─────────
export interface Findings { optionId: string; serious: RiskAxis[]; warnings: RiskAxis[]; clean: RiskAxis[]; hiddenFound: boolean }

// ───────── responses ─────────
export type Tone = 'safe' | 'costly' | 'risky' | 'shady' | 'neutral';
export interface Outcome { headline: string; lines: string[]; good: boolean }
export interface Response {
  id: string; label: string; lines: string[]; tone: Tone; cost: number; investigate?: boolean;
  run?: (g: GameState, p: PlayerState) => Outcome;
}

const short = (label: string) => label.split(':')[0].split(' (')[0];
const mineralsOf = (cs: Component[]) => Array.from(new Set(cs.map((c) => c.mineral).filter(Boolean))) as Mineral[];
const pct = (x: number) => `${Math.round(x * 100)}%`;

function cutSupply(g: GameState, p: PlayerState, cs: Component[], frac: number) {
  const mins = mineralsOf(cs);
  if (mins.length === 0) { p.supplyCuts.push({ mineral: 'all', cut: frac, rounds: 1 }); return; }
  for (const m of mins) {
    const all = componentsOf(g, p).filter((c) => c.mineral === m && c.kind === 'site');
    const tot = all.reduce((a, c) => a + c.weight, 0) || 1;
    const ms = cs.filter((c) => c.mineral === m);
    const share = ms.some((c) => c.kind === 'refiner') ? 1 : ms.reduce((a, c) => a + c.weight, 0) / tot;
    p.supplyCuts.push({ mineral: m, cut: frac * share, rounds: 1 });
  }
}
const brand = (p: PlayerState, mod: number, rounds = 2) => p.brandHit.push({ mod, rounds });
const trueE = (id: string) => {
  const s = SITE_BY_ID[id]; if (s) return ethicsOf(addRisk(s.risk, s.hiddenRisk));
  const q = PROCESSOR_BY_ID[id]; if (q) return ethicsOf(addRisk(q.risk, q.hiddenRisk));
  const r = ROUTE_BY_ID[id]; return r ? ethicsOf(r.risk) : 0;
};
const costOf = (id: string) => SITE_BY_ID[id]?.costIndex ?? PROCESSOR_BY_ID[id]?.costIndex ?? (ROUTE_BY_ID[id] ? 100 * ROUTE_BY_ID[id].costMod : 100);
const best = (ids: string[], exclude: Set<string>) => ids.filter((id) => !exclude.has(id)).sort((a, b) => trueE(b) - costOf(b) * 0.15 - (trueE(a) - costOf(a) * 0.15))[0];
const nameOf = (id: string) => SITE_BY_ID[id]?.name ?? PROCESSOR_BY_ID[id]?.brand ?? ROUTE_BY_ID[id]?.name ?? id;

/** Replace the affected suppliers with the cleanest sensible alternative. Returns plain-language swaps. */
function switchAway(g: GameState, p: PlayerState, cs: Component[]): string[] {
  const out: string[] = [];
  const bad = new Set(cs.map((c) => c.optionId));
  for (const c of cs) {
    let alt: string | undefined;
    if (c.kind === 'site' && c.mineral) {
      alt = best(sitesFor(c.mineral).map((s) => s.id), bad);
      if (alt) p.chain.sites[c.mineral] = (p.chain.sites[c.mineral] ?? []).map((x) => (x.siteId === c.optionId ? { ...x, siteId: alt! } : x));
    } else if (c.kind === 'refiner' && c.mineral) {
      alt = best(refinersFor(c.mineral).map((r) => r.id), bad);
      if (alt) p.chain.refiners[c.mineral] = alt;
    } else if (c.kind === 'forge') { alt = best(FORGES.map((f) => f.id), bad); if (alt) p.chain.forge = alt; }
    else if (c.kind === 'carrier') { alt = best(CARRIERS.map((f) => f.id), bad); if (alt) p.chain.carrier = alt; }
    else if (c.kind === 'route') { alt = best(ROUTES.map((f) => f.id), bad); if (alt) p.chain.route = alt; }
    if (alt) { out.push(`${short(c.label)} → ${short(nameOf(alt))}`); p.switches += 1; p.pendingCosts += TUNING.switchCost; }
  }
  return out;
}

const suffer = (p: PlayerState, id: string) => { p.eventsSuffered.push(id); p.history[p.history.length - 1]?.events.push(id); };

function base(g: GameState, p: PlayerState, c: Crisis): string[] {
  const ev = EVENT_BY_ID[c.eventId];
  const notes = applyEffects(g, p, ev, c.matched, eChainOf(componentsOf(g, p), 'true'), c.severity?.sev ?? 1);
  if (!ev.positive) suffer(p, c.eventId);
  return notes;
}

const INVESTIGATE: Response = { id: 'investigate', label: 'Send your own team to investigate', lines: [`Trip costs ${money(6)}`, 'Go to the site, look for evidence yourself, then decide'], tone: 'neutral', cost: 6, investigate: true };

export function responsesFor(g: GameState, p: PlayerState, c: Crisis, findings?: Findings): Response[] {
  const ev = EVENT_BY_ID[c.eventId];
  const where = Array.from(new Set(c.matched.map((m) => short(m.label)))).slice(0, 3).join(', ') || 'your supplier';
  const mins = mineralsOf(c.matched);
  const rng = () => gameRng(g, `resp:${g.round}:${c.eventId}`)();
  const evidence = findings ? findings.serious.length > 0 : undefined;
  const swCost = c.matched.length * TUNING.switchCost;
  const canInvestigate = !findings && c.matched.some((m) => m.kind !== 'route');
  // Damage scales with the true risk of the suppliers you chose: cheap, risky sources get hit harder.
  const k = c.severity?.sev ?? 1;
  const cut = (f: number) => Math.min(1, f * k);
  const dmg = (x: number) => x * k;
  const inv = canInvestigate ? [INVESTIGATE] : [];

  const switchResp = (label: string, extra: string[] = [], penalty = 0): Response => ({
    id: 'switch', label, tone: 'safe', cost: swCost + penalty,
    lines: [`Move away from ${where}`, `Switching costs ${money(swCost + penalty)}`, 'Your next round is protected and your ethics score improves', ...extra],
    run: (gg, pp) => {
      const before = eChainOf(componentsOf(gg, pp), 'true');
      const swaps = switchAway(gg, pp, c.matched);
      pp.pendingCosts += penalty;
      const after = eChainOf(chainComponents(pp.chain, gg.product, playerMods(pp)), 'true');
      if (evidence) brand(pp, -0.03);
      return { headline: 'You switched suppliers', good: true, lines: [...swaps.map((s) => `Switched: ${s}`), `Chain ethics ${Math.round(before)} → ${Math.round(after)}`, ...(evidence ? ['You acted on hard evidence: buyers trust you more (+3% price for two rounds)'] : [])] };
    },
  });

  if (!c.exposed) {
    if (ev.positive) {
      const need = c.eventId === 'E14' ? 'an ethics score of 75 or more' : c.eventId === 'E15' ? 'at least two audits' : 'recycled materials in your chain';
      const winners = c.botHits.map((x) => g.players.find((q) => q.id === x.playerId)?.house).filter(Boolean);
      return [{ id: 'ok', label: 'Understood', tone: 'neutral', cost: 0, lines: [`You don’t qualify: this needs ${need}.`, winners.length ? `${winners.join(' and ')} qualified and benefit.` : 'None of your competitors qualified either.'],
        run: () => ({ headline: 'Nothing changes for you this time', good: false, lines: [`To benefit next time, you need ${need}.`] }) }];
    }
    const hitRivals = c.botHits.filter((x) => !EVENT_BY_ID[x.eventId].positive && !x.ripple).length;
    const axes = ev.axis;
    const comps = componentsOf(g, p);
    const lurking = comps.filter((x) => x.hasHidden && !p.revealed.has(x.optionId));
    return [
      { id: 'hold', label: 'Carry on as planned', tone: 'neutral', cost: 0, lines: ['None of your suppliers are involved', 'No cost'], run: () => ({ headline: 'You stayed the course', good: true, lines: ['Your chain was not touched by this problem.'] }) },
      { id: 'opportunity', label: hitRivals ? 'Win over customers from competitors who were hit' : 'Market your reliability', tone: 'costly', cost: 6,
        lines: [`Marketing costs ${money(6)}`, hitRivals ? `${hitRivals} competitor${hitRivals > 1 ? 's were' : ' was'} hit: +6% price for you next round` : '+2% price next round'],
        run: (gg, pp) => { pp.pendingCosts += 6; pp.priceMod.push({ mod: hitRivals ? 0.06 : 0.02, rounds: 1, pools: [...POOLS] as Pool[] }); return { headline: 'Your sales team moves in', good: true, lines: [`Prices +${hitRivals ? 6 : 2}% in every market next round.`] }; } },
      { id: 'check', label: 'Double-check your own suppliers for this kind of risk', tone: 'safe', cost: 5,
        lines: [`Desk review costs ${money(5)}`, 'Reveals any hidden risk of this type in your chain'],
        run: (gg, pp) => {
          pp.pendingCosts += 5; pp.audits += 1;
          const found = lurking.filter((x) => axes.some((a) => x.riskTrue[a] > x.riskVisible[a] + 1));
          for (const x of found) pp.revealed.add(x.optionId);
          return found.length
            ? { headline: 'You found something', good: false, lines: found.map((x) => `Hidden ${KIND_LABEL[c.kind].toLowerCase()} risk at ${short(x.label)}. Consider switching next round.`) }
            : { headline: 'All clear', good: true, lines: ['None of your suppliers carry hidden risk of this kind.'] };
        } },
    ];
  }

  switch (c.kind) {
    case 'conflict': return [
      switchResp('Stop buying from the conflict zone'),
      { id: 'traders', label: 'Keep buying through local middlemen', tone: 'shady', cost: 0,
        lines: ['No cost today', `Supply drops about ${pct(cut(0.3))} instead of stopping`, 'Your money may end up funding armed groups. If that comes out, buyers will punish you'],
        run: (gg, pp) => {
          cutSupply(gg, pp, c.matched, cut(0.3)); suffer(pp, c.eventId);
          if (rng() < (evidence === false ? 0.3 : evidence ? 0.8 : 0.55)) { brand(pp, dmg(0.07)); for (const m of c.matched) pp.revealed.add(m.optionId); return { headline: 'A UN report traced your minerals to the rebels', good: false, lines: [`Buyers pay ${pct(dmg(0.07))} less for two rounds.`, `Supply down ${pct(cut(0.3))} next round.`] }; }
          return { headline: 'Nobody noticed, this time', good: false, lines: [`Supply down ${pct(cut(0.3))} next round.`, 'The risk is still in your chain.'] };
        } },
      { id: 'escort', label: 'Pay for armed guards on the trucks', tone: 'costly', cost: 12,
        lines: [`Costs ${money(12)}`, 'Supply keeps flowing', 'Guards are often linked to the same armed groups: small reputation hit'],
        run: (gg, pp) => { pp.pendingCosts += 12; brand(pp, 0.02, 1); return { headline: 'The trucks keep moving', good: true, lines: [`${money(12)} spent on security.`, 'Prices −2% next round: the press asks who the guards work for.'] }; } },
      ...inv,
    ];
    case 'trade': return [
      { id: 'license', label: 'Apply for official export permits', tone: 'safe', cost: 8,
        lines: [`Fees ${money(8)}`, `Slow paperwork: about ${pct(cut(0.25))} less supply next round`, 'Fully legal'],
        run: (gg, pp) => { pp.pendingCosts += 8; cutSupply(gg, pp, c.matched, cut(0.25)); suffer(pp, c.eventId); return { headline: 'Permits are in the queue', good: true, lines: [`${money(8)} in fees.`, `${mins.join(', ') || 'Supply'} down about ${pct(cut(0.25))} next round.`] }; } },
      switchResp(c.eventId === 'E12' ? 'Switch to a legitimate shipping company' : 'Switch to a supplier outside the restricted country'),
      { id: 'evade', label: 'Relabel the cargo and route it through a third country', tone: 'shady', cost: 0,
        lines: ['No cost today', 'This is sanctions evasion and is illegal', `If customs catch it: a ${money(dmg(30))} fine and a US market ban`],
        run: (gg, pp) => {
          if (rng() < Math.min(0.9, 0.45 * k)) { pp.pendingCosts += dmg(30); pp.marketLocks.NA = Math.max(pp.marketLocks.NA ?? 0, 1); brand(pp, dmg(0.05)); suffer(pp, c.eventId); return { headline: 'Customs caught the relabelled cargo', good: false, lines: [`Fine: ${money(dmg(30))}.`, 'You are banned from the North American market next round.', `Buyers pay ${pct(dmg(0.05))} less for two rounds.`] }; }
          return { headline: 'The cargo got through, this time', good: false, lines: ['No cost today, but the risk stays in your chain.'] };
        } },
      { id: 'stockpile', label: 'Use your emergency stockpile', tone: 'costly', cost: 10,
        lines: [`Buying ahead and storage cost ${money(10)}`, 'No supply loss next round', 'The restriction is still there afterwards'],
        run: (gg, pp) => { pp.pendingCosts += 10; return { headline: 'The stockpile covers the gap', good: true, lines: [`${money(10)} spent.`, 'No supply loss next round.'] }; } },
    ];
    case 'labor': return [
      ...inv,
      { id: 'fix', label: 'Pay to fix it: back wages, safety and an independent monitor', tone: 'safe', cost: Math.round(dmg(15)),
        lines: [`Costs ${money(dmg(15))}${k > 1.15 ? ' (the abuse here runs deep)' : ''}`, 'Keep the supplier; workers are protected', 'Buyers notice: +3% price for two rounds'],
        run: (gg, pp) => { pp.pendingCosts += dmg(15); brand(pp, -0.03); for (const m of c.matched) pp.revealed.add(m.optionId); return { headline: 'You paid to put it right', good: true, lines: [`${money(dmg(15))} spent on wages, safety and monitoring.`, 'Prices +3% for two rounds.'] }; } },
      switchResp('Cut ties with the supplier', ['Workers there may lose income; a responsible exit matters']),
      { id: 'deny', label: 'Deny it and say nothing', tone: 'shady', cost: 0,
        lines: ['No cost today', 'If the evidence holds up: seized shipments and lost buyers'],
        run: (gg, pp) => {
          if (rng() < (evidence ? 0.85 : evidence === false ? 0.3 : 0.6)) { const notes = base(gg, pp, c); return { headline: 'The evidence held up', good: false, lines: notes }; }
          return { headline: 'The story faded, for now', good: false, lines: ['No damage this time. The problem is still in your chain.'] };
        } },
    ];
    case 'shipping': {
      const s = perk(p, 'leviathan_pilot') ? 0.5 : 1;
      return [
        { id: 'cape', label: 'Sail around Africa instead', tone: 'safe', cost: 10,
          lines: [`Extra fuel ${money(10)}`, '12 more days at sea: about 10% fewer sales next round', 'Safe'],
          run: (gg, pp) => { pp.pendingCosts += 10; pp.supplyCuts.push({ mineral: 'all', cut: 0.1, rounds: 1 }); pp.chain.route = 'route_cape'; return { headline: 'Your ships take the long way round', good: true, lines: [`${money(10)} extra fuel.`, 'Route switched to the Cape of Good Hope.', 'About 10% fewer sales next round.'] }; } },
        { id: 'insure', label: 'Pay war-risk insurance and sail through', tone: 'risky', cost: 14,
          lines: [`Insurance ${money(14)}`, `${Math.round(Math.min(0.9, 0.15 * s * k) * 100)}% chance a ship is hit and you lose ${pct(cut(0.35))} of your cargo`],
          run: (gg, pp) => { pp.pendingCosts += 14; if (rng() < Math.min(0.9, 0.15 * s * k)) { pp.supplyCuts.push({ mineral: 'all', cut: cut(0.35), rounds: 1 }); suffer(pp, c.eventId); return { headline: 'One of your ships was hit', good: false, lines: [`${money(14)} insurance.`, `${pct(cut(0.35))} of your cargo is lost next round.`] }; } return { headline: 'Your ships made it through', good: true, lines: [`${money(14)} insurance.`, 'No cargo lost.'] }; } },
        { id: 'air', label: 'Fly the most important parts', tone: 'costly', cost: 22,
          lines: [`Air freight ${money(22)}`, 'No delays, no losses', 'Much higher carbon emissions'],
          run: (gg, pp) => { pp.pendingCosts += 22; return { headline: 'Critical parts go by air', good: true, lines: [`${money(22)} in air freight.`, 'No sales lost.'] }; } },
        { id: 'wait', label: 'Wait in port until it calms down', tone: 'neutral', cost: 0,
          lines: ['No extra cost', `About ${pct(cut(0.3))} fewer sales next round`],
          run: (gg, pp) => { pp.supplyCuts.push({ mineral: 'all', cut: cut(0.3), rounds: 1 }); suffer(pp, c.eventId); return { headline: 'Your cargo waits', good: false, lines: [`About ${pct(cut(0.3))} fewer sales next round.`] }; } },
      ];
    }
    case 'disaster': {
      const s = (perk(p, 'ironbloom') ? 0.8 : 1) * k;
      return [
        { id: 'cleanup', label: 'Pay for the cleanup and compensate families', tone: 'safe', cost: Math.round(30 * s),
          lines: [`Costs ${money(30 * s)}${perk(p, 'ironbloom') ? ' (Ironbloom discount)' : ''}`, 'The mine reopens at half output next round', 'The right thing to do, and buyers notice'],
          run: (gg, pp) => { pp.pendingCosts += 30 * s; cutSupply(gg, pp, c.matched, 0.5); brand(pp, -0.02); suffer(pp, c.eventId); return { headline: 'You paid for the cleanup', good: true, lines: [`${money(30 * s)} for cleanup and compensation.`, 'Output at half for that mineral next round.', 'Prices +2% for two rounds.'] }; } },
        ...inv,
        switchResp('Leave and switch to another mine', ['Includes a contract penalty'], 10),
        { id: 'blame', label: 'Blame the local contractor', tone: 'shady', cost: 0,
          lines: ['No cost today', 'The mine is shut: no output of that mineral next round', `${pct(Math.min(0.9, 0.5 * k))} chance of a ${money(dmg(25))} lawsuit later`],
          run: (gg, pp) => { cutSupply(gg, pp, c.matched, 1); brand(pp, dmg(0.06)); suffer(pp, c.eventId); const sued = rng() < Math.min(0.9, 0.5 * k); if (sued) pp.pendingCosts += dmg(25); return { headline: sued ? 'The families sued, and won' : 'The press isn’t buying it', good: false, lines: ['No output of that mineral next round.', `Prices −${pct(dmg(0.06))} for two rounds.`, ...(sued ? [`Court damages: ${money(dmg(25))}.`] : [])] }; } },
      ];
    }
    case 'government': return [
      { id: 'negotiate', label: c.eventId === 'E8' ? 'Agree to give the government a bigger share' : 'Sit down with the community and agree terms', tone: 'costly', cost: 0,
        lines: [`Your costs rise ${pct(dmg(0.08))} for two rounds`, 'The mine keeps running'],
        run: (gg, pp) => { pp.opexMod.push({ mod: dmg(0.08), rounds: 2 }); return { headline: 'A deal is signed', good: true, lines: [`Costs +${pct(dmg(0.08))} for two rounds.`, 'Output keeps flowing.'] }; } },
      { id: 'invest', label: 'Pay for local water, schools and jobs', tone: 'safe', cost: 14,
        lines: [`Costs ${money(14)}`, `Output back to ${pct(1 - cut(0.3))} next round`, 'Builds long-term trust'],
        run: (gg, pp) => { pp.pendingCosts += 14; cutSupply(gg, pp, c.matched, cut(0.3)); brand(pp, -0.02); return { headline: 'The community sees real benefits', good: true, lines: [`${money(14)} invested locally.`, `Output at ${pct(1 - cut(0.3))} next round, then back to normal.`, 'Prices +2% for two rounds.'] }; } },
      switchResp('Walk away and switch mines', ['You lose what you invested there'], 15),
      { id: 'court', label: 'Take them to international court', tone: 'risky', cost: 6,
        lines: [`Legal fees ${money(6)}`, '35% chance you win and keep everything', 'If you lose: the full hit, and output stops'],
        run: (gg, pp) => { pp.pendingCosts += 6; if (rng() < 0.35) return { headline: 'You won in court', good: true, lines: [`${money(6)} in legal fees.`, 'Nothing else changes.'] }; const notes = base(gg, pp, c); return { headline: 'You lost in court', good: false, lines: [`${money(6)} in legal fees.`, ...notes] }; } },
    ];
    case 'law': {
      const eT = eChainOf(componentsOf(g, p), 'true');
      const retro = Math.max(0, 70 - eT) * 1.1 * (perk(p, 'ironbloom') ? 0.8 : 1);
      return [
        { id: 'map', label: 'Map and audit your whole supply chain now', tone: 'safe', cost: Math.round(12 + retro / 2),
          lines: [`Costs ${money(12)} plus half the fixes (${money(retro / 2)})`, 'Reveals every hidden risk in your chain', 'You are compliant'],
          run: (gg, pp) => { pp.pendingCosts += 12 + retro / 2; pp.audits += 1; for (const x of componentsOf(gg, pp)) if (x.hasHidden) pp.revealed.add(x.optionId); return { headline: 'Your chain is mapped', good: true, lines: [`${money(12 + retro / 2)} spent.`, 'All hidden risks are now visible to you.'] }; } },
        { id: 'pay', label: 'Pay the compliance costs and fines', tone: 'costly', cost: Math.round(retro),
          lines: [`About ${money(retro)}`, 'Nothing else changes'],
          run: (gg, pp) => { pp.pendingCosts += retro; suffer(pp, c.eventId); return { headline: 'You paid up', good: false, lines: [`${money(retro)} in compliance costs.`] }; } },
        { id: 'exit', label: 'Stop selling in Europe for a round', tone: 'risky', cost: 0,
          lines: ['No compliance cost', 'You can’t sell in Europe next round'],
          run: (gg, pp) => { pp.marketLocks.EU = Math.max(pp.marketLocks.EU ?? 0, 1); return { headline: 'You pulled out of Europe', good: false, lines: ['European market closed to you next round. Move your sales elsewhere.'] }; } },
      ];
    }
    case 'good': {
      if (c.eventId === 'E14') return [
        { id: 'advertise', label: 'Advertise your clean supply chain', tone: 'costly', cost: 8, lines: [`Marketing ${money(8)}`, '+20% price in North America and Europe next round'],
          run: (gg, pp) => { pp.pendingCosts += 8; pp.priceMod.push({ mod: 0.2, rounds: 1, pools: ['NA', 'EU'] }); return { headline: 'Your campaign lands', good: true, lines: ['+20% price in North America and Europe next round.'] }; } },
        { id: 'raise', label: 'Quietly raise your prices', tone: 'neutral', cost: 0, lines: ['No cost', '+15% price in North America and Europe next round'],
          run: (gg, pp) => { pp.priceMod.push({ mod: 0.15, rounds: 1, pools: ['NA', 'EU'] }); return { headline: 'Prices up', good: true, lines: ['+15% price in North America and Europe next round.'] }; } },
      ];
      if (c.eventId === 'E15') return [
        { id: 'invest', label: 'Use the cheaper loans to strengthen suppliers', tone: 'costly', cost: 5, lines: [`Costs ${money(5)}`, 'Borrowing 1.5% cheaper for the rest of the game'],
          run: (gg, pp) => { pp.pendingCosts += 5; pp.waccMod -= 0.015; return { headline: 'Cheaper money, well spent', good: true, lines: ['Borrowing 1.5% cheaper from now on.'] }; } },
        { id: 'bank', label: 'Take the lower interest rate', tone: 'neutral', cost: 0, lines: ['No cost', 'Borrowing 1% cheaper for the rest of the game'],
          run: (gg, pp) => { pp.waccMod -= 0.01; return { headline: 'Lower interest rate', good: true, lines: ['Borrowing 1% cheaper from now on.'] }; } },
      ];
      return [
        { id: 'scale', label: 'Shift more of your chain to recycled materials', tone: 'costly', cost: 6, lines: [`Retooling ${money(6)}`, 'Costs −15% for two rounds'],
          run: (gg, pp) => { pp.pendingCosts += 6; pp.opexMod.push({ mod: -0.15, rounds: 2 }); return { headline: 'Recycling scales up', good: true, lines: ['Costs −15% for two rounds.'] }; } },
        { id: 'pocket', label: 'Keep the savings', tone: 'neutral', cost: 0, lines: ['No cost', 'Costs −10% for two rounds'],
          run: (gg, pp) => { pp.opexMod.push({ mod: -0.1, rounds: 2 }); return { headline: 'Savings banked', good: true, lines: ['Costs −10% for two rounds.'] }; } },
      ];
    }
  }
}

/** The response your envoy recommends, and why, in plain words. */
export function recommend(c: Crisis, rs: Response[], findings?: Findings): { id: string; why: string } | undefined {
  const has = (id: string) => rs.some((r) => r.id === id);
  if (!c.exposed) {
    if (has('check')) return { id: 'check', why: 'It isn’t your problem today, but a quick check tells you whether it could be tomorrow.' };
    return rs[0] ? { id: rs[0].id, why: '' } : undefined;
  }
  if (has('investigate') && (c.kind === 'labor' || c.kind === 'conflict' || c.kind === 'disaster')) return { id: 'investigate', why: 'Before you spend money or cut anyone off, find out what is really happening. Evidence makes every next step stronger.' };
  if (findings && findings.serious.length && has('switch')) return { id: 'switch', why: 'You found real evidence of harm. Moving away now protects your buyers and your name.' };
  if (findings && !findings.serious.length && has('fix')) return { id: 'fix', why: 'The worst claims didn’t hold up, but fixing what you saw keeps the supplier and earns trust.' };
  const pick: Record<CrisisKind, string> = { conflict: 'switch', trade: 'license', labor: 'fix', shipping: 'cape', disaster: 'cleanup', government: 'invest', law: 'map', good: rs[0]?.id ?? '' };
  const why: Record<CrisisKind, string> = {
    conflict: 'Buying from a war zone keeps the fighting funded. Switching costs a little now and removes the risk for good.',
    trade: 'Legal permits are slow but safe. Shortcuts around sanctions can get you banned from whole markets.',
    labor: 'Paying to fix it protects workers and keeps your supply.',
    shipping: 'The long way round is slower but nobody gets hurt and nothing is lost.',
    disaster: 'Paying for the cleanup is expensive, but walking away from the people harmed costs far more in the end.',
    government: 'Sharing real benefits with the community is usually the cheapest way to keep a mine open long-term.',
    law: 'Mapping your chain now is cheaper than paying fines every year.',
    good: 'Make the most of it.',
  };
  return has(pick[c.kind]) ? { id: pick[c.kind], why: why[c.kind] } : undefined;
}
