// PROVENANCE engine — core types (spec §20). Pure TypeScript, shared by client and any future server.

export type RiskAxis = 'CON' | 'LAB' | 'ENV' | 'SAN' | 'GOV' | 'CHK';
export const RISK_AXES: RiskAxis[] = ['CON', 'LAB', 'ENV', 'SAN', 'GOV', 'CHK'];
export type RiskVector = Record<RiskAxis, number>; // 0–100

export type Mineral =
  | 'lithium' | 'cobalt' | 'nickel' | 'graphite' | 'manganese'
  | 'rare_earths' | 'copper' | 'tin' | 'tantalum' | 'tungsten' | 'gold'
  | 'gallium' | 'polysilicon' | 'silver' | 'aluminum' | 'steel'
  | 'helium' | 'barium' | 'molybdenum'
  | 'diamonds' | 'sapphire' | 'platinum';

export type MiningMethod = 'open_pit' | 'underground' | 'brine' | 'artisanal' | 'isl' | 'hpal' | 'recycled' | 'lab';

export interface Source { title: string; url: string; date: string }

export interface Site {
  id: string;
  mineral: Mineral;
  name: string;
  country: string; // ISO-3
  latLng: [number, number];
  method: MiningMethod;
  costIndex: number; // 100 = global median
  grade: number; // 0–100 yield
  capacity: number; // share-units per round (shared supply caps)
  risk: RiskVector; // visible risk
  hiddenRisk?: Partial<RiskVector>; // "violet smoke" — always priced, shown only when revealed
  dossier: string;
  sources: Source[];
  volatile?: boolean; // ⟳
  liveQuery?: string;
  verify?: boolean; // stated from general knowledge — verify before release
  tags?: string[]; // e.g. 'uflpa', 'russia', 'drc', 'china', 'kachin', 'north_kivu', 'sahel', 'recycled'
}

export type ProcessorKind = 'refiner' | 'forge' | 'carrier';

export interface ProcessorOption {
  id: string;
  kind: ProcessorKind;
  brand: string; // fictional
  archetype: string;
  location: string;
  latLng: [number, number];
  costIndex: number;
  speed: 'fast' | 'medium' | 'slow';
  risk: RiskVector;
  hiddenRisk?: Partial<RiskVector>;
  notes: string;
  minerals?: Mineral[]; // refiners only: restrict to these streams (undefined = all)
  tags?: string[];
}

export interface Route {
  id: string;
  name: string;
  days: number;
  costMod: number;
  chokepoints: string[];
  risk: RiskVector;
  volatile?: boolean;
  notes: string;
  tags?: string[];
}

export type Pool = 'NA' | 'EU' | 'APAC';
export const POOLS: Pool[] = ['NA', 'EU', 'APAC'];

export interface Product {
  id: string;
  name: string;
  subtitle: string;
  bom: { mineral: Mineral; qty: number }[]; // qty = relative weight
  basePrice: number;
  demand: Record<Pool, number>; // shares summing to 1
  manifestLine: string;
  topProducerShare: Partial<Record<Mineral, { country: string; share: number }>>;
  render: string; // hero render description
}

export type EnvoyId =
  | 'cartographer' | 'lantern_fox' | 'glass_oracle' | 'leviathan_pilot'
  | 'ironbloom' | 'assayer' | 'moth_sovereign' | 'broker_of_shadows';

export interface Envoy {
  id: EnvoyId;
  name: string;
  form: string;
  perk: string;
  trail: string;
  color: string;
  glyph: string; // short symbol for UI
}

// ---------- Chains & players ----------

export interface SiteShare { siteId: string; share: number }

/** Contract terms agreed with a refinery: cheapest deal, standard, or a clean-power clause. */
export type RefinerTerms = 'cheap' | 'standard' | 'clean';

export interface Chain {
  sites: Partial<Record<Mineral, SiteShare[]>>;
  refiners: Partial<Record<Mineral, string>>;
  terms?: Partial<Record<Mineral, RefinerTerms>>;
  forge: string;
  carrier: string;
  route: string;
}

export type MarketAllocation = Record<Pool, number>; // shares summing to 1

export interface RoundSnapshot {
  round: number;
  chain: Chain;
  eChain: number; // true chain ethics
  eVisible: number; // ethics as visible to the player
  revenue: number;
  costs: number;
  eventLoss: number;
  profit: number;
  cash: number;
  events: string[];
}

export interface PlayerState {
  id: string;
  house: string;
  envoy: EnvoyId;
  isBot: boolean;
  botArchetype?: BotArchetype;
  botMood?: 'devout' | 'wavering'; // the Steward's conviction this game
  chain: Chain;
  allocation: MarketAllocation;
  cash: number;
  audits: number; // cumulative audits purchased
  auditsThisRound: number;
  switches: number;
  cheaperSwitchesAfterEvent: number;
  eventsSuffered: string[];
  revealed: Set<string>; // option ids whose hidden risk is revealed (to this player)
  // active effects
  marketLocks: Partial<Record<Pool, number>>; // rounds remaining
  demandMods: Partial<Record<Pool, { mod: number; rounds: number }>>;
  priceMod: { mod: number; rounds: number; pools?: Pool[] }[];
  brandHit: { mod: number; rounds: number }[];
  supplyCuts: { mineral: Mineral | 'all'; cut: number; rounds: number }[];
  opexMod: { mod: number; rounds: number }[];
  waccMod: number; // permanent additive WACC change
  pendingCosts: number; // one-off costs due next settlement
  capexLost: number;
  history: RoundSnapshot[];
  umbraRounds: number;
  extraSpend: number; // audits & investigations bought this round (added to costs at settlement)
}

export type BotArchetype = 'vanta' | 'orrin' | 'calder' | 'verity';
export type Difficulty = 'apprentice' | 'envoy' | 'sovereign';

export interface GameConfig {
  productId: string;
  rounds: number;
  difficulty: Difficulty;
  seed: string;
}

// ---------- Events ----------

export type Effect =
  | { kind: 'supplyCut'; mineral: Mineral | 'all' | 'matched'; cut: number; rounds: number }
  | { kind: 'priceShock'; mod: number; rounds: number } // cost-side spot price increase (fraction of costs)
  | { kind: 'marketLock'; pool: Pool; rounds: number }
  | { kind: 'demandCut'; pool: Pool; mod: number; rounds: number }
  | { kind: 'brandHit'; mod: number; rounds: number }
  | { kind: 'oneOffCost'; amount: number; label: string } // absolute
  | { kind: 'costFraction'; fraction: number; label: string } // fraction of round costs
  | { kind: 'cargoLoss'; chance: number; fraction: number }
  | { kind: 'capexSeized'; fraction: number } // fraction of capex in matched sites
  | { kind: 'retrofit'; perPointBelow: number; threshold: number }
  | { kind: 'priceBoost'; pools: Pool[]; mod: number; rounds: number }
  | { kind: 'waccCut'; amount: number }
  | { kind: 'opexCut'; mod: number; rounds: number }
  | { kind: 'reveal' }; // exposes hidden risk on the triggering options

export interface EventCard {
  id: string;
  title: string;
  flavor: string;
  axis: RiskAxis[];
  baseP: number;
  effects: Effect[];
  positive?: boolean;
  anchor: string;
  volatile?: boolean;
  liveQuery?: string;
  category: 'Sanctions' | 'Conflict' | 'Labor' | 'Logistics' | 'Environment' | 'Governance' | 'Market';
  sources: Source[];
}

export interface EventHit {
  eventId: string;
  playerId: string;
  exposure: number;
  /** Damage multiplier from the true risk of the suppliers involved (1 = normal). */
  severity?: number;
  /** True when the company wasn't directly involved and only paid the industry-wide knock-on cost. */
  ripple?: boolean;
  loss: number;
  notes: string[];
}
