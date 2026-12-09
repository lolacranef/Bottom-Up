// Envoy voice lines (spec §6: Envoys react to events and deliver short contextual lines).
import type { EnvoyId } from '@/engine/types';

type Ctx =
  | 'greet' | 'atlas' | 'pick_clean' | 'pick_ember' | 'audit_found' | 'audit_clean' | 'market_good' | 'market_bad'
  | 'event_hit' | 'event_dodged' | 'event_good' | 'adjust' | 'reckoning';

const LINES: Record<Ctx, (x?: string) => string> = {
  greet: () => 'Every product starts in a mine somewhere. Let’s choose yours carefully.',
  atlas: () => 'Look past the price. A cheap mine can cost you far more later.',
  pick_clean: () => 'Good pick. It costs a bit more, but it’s much less likely to blow up on you.',
  pick_ember: () => 'Cheap, but risky. If something goes wrong here, it will cost you.',
  audit_found: (x) => `The audit found hidden problems at ${x ?? 'a supplier'}. Better we find them than a journalist.`,
  audit_clean: () => 'The audit came back clean. That’s something you can tell your buyers.',
  market_good: () => 'A profitable round. Let’s see what the world throws at us next.',
  market_bad: () => 'We lost money this round. Let’s look at why.',
  event_hit: (x) => `${x ?? 'That problem'} hit us. Risky suppliers make this more likely.`,
  event_dodged: (x) => `${x ?? 'That problem'} missed us this time.`,
  event_good: (x) => `${x ?? 'Good news'}: clean supply chains pay off.`,
  adjust: () => 'You can switch suppliers, audit them, or keep everything as it is. Switching costs a little.',
  reckoning: () => 'Final results: your profits, minus the risks you are still carrying.',
};

export function envoyLine(e: EnvoyId, ctx: Ctx, extra?: string) {
  void e;
  return LINES[ctx](extra);
}
