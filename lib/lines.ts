// Envoy voice lines (spec §6: Envoys react to events and deliver short contextual lines).
import type { EnvoyId } from '@/engine/types';

type Ctx =
  | 'greet' | 'atlas' | 'pick_clean' | 'pick_ember' | 'audit_found' | 'audit_clean' | 'market_good' | 'market_bad'
  | 'event_hit' | 'event_dodged' | 'event_good' | 'adjust' | 'reckoning';

const VOICE: Record<EnvoyId, string> = {
  cartographer: 'The rings turn.',
  lantern_fox: 'A lantern sways.',
  glass_oracle: 'The sphere clouds.',
  leviathan_pilot: 'A low whale-song.',
  ironbloom: 'Petals stir on steel.',
  assayer: 'Tick. Tick.',
  moth_sovereign: 'Wings unfold.',
  broker_of_shadows: 'Coins circle.',
};

const LINES: Record<Ctx, (x?: string) => string> = {
  greet: () => 'Every chain begins underground. Let us see where yours begins.',
  atlas: () => 'Look past the price. The glow is the risk, rendered visible.',
  pick_clean: () => 'Aurora light. It costs more, and it holds.',
  pick_ember: () => 'Ember light. Cheap now, but embers travel.',
  audit_found: (x) => `The loupe finds violet in ${x ?? 'the subtier'}. Better you than a customs officer.`,
  audit_clean: () => 'The audit comes back clean. Clean is a fact you can sell.',
  market_good: () => 'The comets land. The vault is warmer than it was.',
  market_bad: () => 'Thin margins this round. The market is not sentimental.',
  event_hit: (x) => `${x ?? 'The event'} found us. Exposure is not bad luck; it is a choice coming due.`,
  event_dodged: (x) => `${x ?? 'The storm'} passed over us this time. The tail does not forget what nearly happened.`,
  event_good: (x) => `${x ?? 'Good news'}: the world rewards a chain it can see.`,
  adjust: () => 'Switch, diversify, audit or hold. Every switch has a cost, and so does standing still.',
  reckoning: () => 'Now the scale. Everything you did not pay for arrives at once.',
};

export function envoyLine(e: EnvoyId, ctx: Ctx, extra?: string) {
  return `${VOICE[e]} ${LINES[ctx](extra)}`;
}
