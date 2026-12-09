import { describe, expect, it } from 'vitest';
import { EVENTS } from '@/engine/data/events';
import { severityOf } from '@/engine/game';
import type { Component } from '@/engine/scoring';

const comp = (r: number) => ({ riskTrue: { CON: r, LAB: r, ENV: r, SAN: r, GOV: r, CHK: r } }) as unknown as Component;

describe('event severity', () => {
  const ev = EVENTS.find((e) => !e.positive && !e.deterministic)!;
  it('hits risky suppliers harder than clean ones', () => {
    expect(severityOf(ev, [comp(85)])).toBeGreaterThan(1.4);
    expect(severityOf(ev, [comp(15)])).toBeLessThan(0.7);
    expect(severityOf(ev, [comp(15), comp(85)])).toBe(severityOf(ev, [comp(85)]));
  });
  it('leaves good news unscaled', () => {
    const good = EVENTS.find((e) => e.positive)!;
    expect(severityOf(good, [comp(90)])).toBe(1);
  });
});
