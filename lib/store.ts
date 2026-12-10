'use client';
import { create } from 'zustand';
import { botTurn } from '@/engine/bots';
import { ENVOY_BY_ID } from '@/engine/data/envoys';
import { EVENT_BY_ID } from '@/engine/data/events';
import { PRODUCT_BY_ID } from '@/engine/data/products';
import {
  advanceRound, cloneChain, createGame, emptyChain, gameRng, newPlayer, resolveEvents, setChain, settleRound,
  type GameState, type Settlement,
} from '@/engine/game';
import { dailySeed, makeRng } from '@/engine/rng';
import { TUNING, auditCost, chainComponents, chainCost, eChainOf, isChainComplete } from '@/engine/scoring';
import { finalize, makeBots, type FinalResult } from '@/engine/sim';
import { planCrises, type Crisis } from '@/engine/crises';
import type { Chain, Difficulty, EnvoyId, EventHit, MarketAllocation, Mineral, PlayerState } from '@/engine/types';
import { audio } from './audio';
import { envoyLine } from './lines';

export type Stage =
  | 'threshold' | 'envoy' | 'house' | 'draw' | 'manifest' | 'atlas' | 'extraction' | 'refinery' | 'forge' | 'passage'
  | 'preview' | 'voyage' | 'market' | 'reveal' | 'event' | 'adjust' | 'reckoning' | 'unveiling';

export type DiveKind = 'mine' | 'refinery' | 'factory' | 'ship';
export interface Dive { id: string; kind: DiveKind; phase: 'zoom' | 'in' }

export interface WireItem { title: string; url?: string; source?: string; topic: string }

interface Settings { difficulty: Difficulty; rounds: number; liveIntel: boolean; reducedMotion: boolean; muted: boolean; daily: boolean }

interface Store {
  stage: Stage;
  settings: Settings;
  envoy?: EnvoyId;
  house: string;
  productId?: string;
  game?: GameState;
  tick: number;
  draft: Chain;
  allocation: MarketAllocation;
  atlasMineral?: Mineral;
  focus?: string; // option id the camera / dossier focuses on
  settlement?: Record<string, Settlement>;
  lastEvents?: { eventIds: string[]; hits: EventHit[] };
  results?: FinalResult[];
  line: string;
  wire: WireItem[];
  cartoUsedRound: number;
  intelOpen: boolean;
  crises: Crisis[];
  crisisRound: number;
  crisisIdx: number;
  /** The place the player has flown down into (full-screen visit). */
  dive?: Dive;
  /** True when the player came into a build step from the round summary to change one thing. */
  editing: boolean;

  go: (s: Stage) => void;
  set: (p: Partial<Store>) => void;
  setSettings: (p: Partial<Settings>) => void;
  say: (ctx: Parameters<typeof envoyLine>[1], extra?: string) => void;
  bump: () => void;
  startGame: () => void;
  human: () => PlayerState | undefined;
  draftCost: () => number;
  /** How much the player can spend this round: everything in the bank. */
  spendLimit: () => number;
  openDive: (id: string, kind: DiveKind) => void;
  closeDive: () => void;
  audit: () => void;
  spend: (amount: number) => void;
  ship: () => void;
  startCrises: () => void;
  showCrisis: (i: number) => void;
  cartographerReveal: (id: string) => void;
  openMarket: () => void;
  drawEvents: () => void;
  afterEvents: () => void;
  reset: () => void;
}

const defaultSettings: Settings = { difficulty: 'envoy', rounds: 3, liveIntel: false, reducedMotion: false, muted: false, daily: false };

export const useGame = create<Store>((set, get) => ({
  stage: 'threshold',
  settings: defaultSettings,
  house: '',
  tick: 0,
  draft: emptyChain(),
  allocation: { NA: 1 / 3, EU: 1 / 3, APAC: 1 / 3 },
  line: '',
  wire: [],
  cartoUsedRound: 0,
  intelOpen: false,
  crises: [],
  crisisRound: 0,
  crisisIdx: 0,
  editing: false,

  go: (stage) => { audio.whoosh(); set({ stage, dive: undefined }); },
  set: (p) => set(p),
  setSettings: (p) => set({ settings: { ...get().settings, ...p } }),
  say: (ctx, extra) => { const e = get().envoy; if (e) set({ line: envoyLine(e, ctx, extra) }); },
  bump: () => set({ tick: get().tick + 1 }),
  human: () => get().game?.players.find((p) => p.id === 'human'),

  startGame: () => {
    const { productId, envoy, house, settings } = get();
    if (!productId || !envoy) return;
    const product = PRODUCT_BY_ID[productId];
    const seed = settings.daily ? dailySeed() : `run-${Date.now()}-${Math.floor(Math.random() * 1e6)}`;
    const rng = makeRng(`${seed}:setup`);
    const human = newPlayer('human', house || 'Unnamed House', envoy, false, product);
    const game = createGame({ productId, rounds: settings.rounds, difficulty: settings.difficulty, seed }, [human, ...makeBots(product, rng)]);
    set({ game, draft: emptyChain(), allocation: { ...product.demand }, atlasMineral: product.bom[0].mineral, settlement: undefined, lastEvents: undefined, results: undefined, cartoUsedRound: 0, crises: [], crisisRound: 0, crisisIdx: 0 });
  },

  draftCost: () => {
    const { game, draft } = get();
    const h = get().human();
    if (!game || !h) return 0;
    let c = chainCost(draft, game.product, chainComponents(draft, game.product));
    if (h.envoy === 'broker_of_shadows') c *= 0.9;
    return c + h.auditsThisRound * auditCost() + (h.extraSpend ?? 0);
  },

  spendLimit: () => Math.max(0, get().human()?.cash ?? TUNING.startCash),

  openDive: (id, kind) => {
    audio.whoosh();
    set({ focus: id, dive: { id, kind, phase: 'zoom' } });
    const reduced = get().settings.reducedMotion;
    setTimeout(() => { const d = get().dive; if (d && d.id === id) set({ dive: { ...d, phase: 'in' } }); }, reduced ? 0 : 1300);
  },
  closeDive: () => { audio.whoosh(); set({ dive: undefined }); },

  audit: () => {
    const { game, draft } = get();
    const h = get().human();
    if (!game || !h) return;
    h.audits += 1;
    h.auditsThisRound += 1;
    const revealed: string[] = [];
    for (const c of chainComponents(draft, game.product)) if (c.hasHidden && !h.revealed.has(c.optionId)) { h.revealed.add(c.optionId); revealed.push(c.label); }
    audio.chime(0.7);
    get().say(revealed.length ? 'audit_found' : 'audit_clean', revealed[0]);
    get().bump();
  },

  spend: (amount) => {
    const h = get().human();
    if (!h) return;
    h.extraSpend = (h.extraSpend ?? 0) + amount;
    h.audits += 1;
    get().bump();
  },

  ship: () => {
    get().openMarket();
    if (get().game?.phase === 'settled') get().go('voyage');
  },

  startCrises: () => {
    const { game } = get();
    if (!game || get().crisisRound === game.round || game.phase !== 'settled') return;
    const crises = planCrises(game, 3);
    set({ crises, crisisRound: game.round, crisisIdx: 0, lastEvents: { eventIds: [crises[0].eventId], hits: crises[0].botHits } });
    get().bump();
  },

  showCrisis: (i) => {
    const c = get().crises[i];
    if (!c) return;
    audio.thud();
    set({ crisisIdx: i, lastEvents: { eventIds: [c.eventId], hits: c.botHits } });
  },

  cartographerReveal: (id) => {
    const h = get().human();
    const g = get().game;
    if (!h || !g || get().cartoUsedRound === g.round) return;
    h.revealed.add(id);
    set({ cartoUsedRound: g.round });
    audio.chime(1.2);
    get().bump();
  },

  openMarket: () => {
    const { game, draft, allocation } = get();
    const h = get().human();
    if (!game || !h || !isChainComplete(draft, game.product)) return;
    const hadEvents = h.eventsSuffered.length > 0;
    const audits = h.auditsThisRound;
    setChain(game, h, draft, { afterEvent: hadEvents });
    h.auditsThisRound = audits;
    h.allocation = { ...allocation };
    for (const p of game.players) if (p.isBot) botTurn(game, p, gameRng(game, `turn:${p.id}`));
    const settlement = settleRound(game);
    const e = eChainOf(chainComponents(h.chain, game.product, { revealed: h.revealed }), 'visible');
    audio.swell(e >= 60);
    set({ settlement });
    get().say(settlement.human.profit > 0 ? 'market_good' : 'market_bad');
    get().bump();
  },

  drawEvents: () => {
    const { game } = get();
    if (!game || game.phase !== 'settled') return;
    const res = resolveEvents(game);
    const hitMe = res.hits.filter((x) => x.playerId === 'human');
    audio.thud();
    const bad = hitMe.find((x) => !EVENT_BY_ID[x.eventId].positive);
    get().say(bad ? 'event_hit' : hitMe.length ? 'event_good' : 'event_dodged', EVENT_BY_ID[(bad ?? hitMe[0])?.eventId ?? res.eventIds[0]].title);
    set({ lastEvents: res });
    get().bump();
  },

  afterEvents: () => {
    const { game } = get();
    const h = get().human();
    if (!game || !h) return;
    const final = game.round >= game.config.rounds;
    advanceRound(game);
    if (final) {
      set({ results: finalize(game) });
      get().go('reckoning');
    } else {
      // re-route around closed markets by default; the player can still change it
      set({ draft: cloneChain(h.chain), allocation: { ...h.allocation } });
      get().go('adjust');
    }
    get().bump();
  },

  reset: () => set({
    stage: 'threshold', game: undefined, productId: undefined, envoy: undefined, house: '', draft: emptyChain(),
    settlement: undefined, lastEvents: undefined, results: undefined, line: '', cartoUsedRound: 0, crises: [], crisisRound: 0, crisisIdx: 0, dive: undefined, editing: false,
  }),
}));

export const productOf = (g?: GameState) => (g ? g.product : undefined);
export const envoyOf = (id?: EnvoyId) => (id ? ENVOY_BY_ID[id] : undefined);
export const budget = () => useGame.getState().spendLimit();
