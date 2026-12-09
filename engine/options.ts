// Option catalog per chain slot.
import { CARRIERS, FORGES, ROUTES, refinersFor } from './data/processors';
import { sitesFor } from './data/sites';
import { addRisk, ethicsOf } from './risk';
import type { Chain, Mineral, Product } from './types';

export type SlotKey = `site:${Mineral}` | `refiner:${Mineral}` | 'forge' | 'carrier' | 'route';

export interface SlotOption { id: string; cost: number; eTrue: number; eVisible: number; label: string }

export function slotKeys(product: Product): SlotKey[] {
  const keys: SlotKey[] = [];
  for (const { mineral } of product.bom) keys.push(`site:${mineral}`);
  for (const { mineral } of product.bom) keys.push(`refiner:${mineral}`);
  keys.push('forge', 'carrier', 'route');
  return keys;
}

export function slotOptions(slot: SlotKey): SlotOption[] {
  if (slot.startsWith('site:')) {
    return sitesFor(slot.slice(5) as Mineral).map((s) => ({ id: s.id, cost: s.costIndex, eTrue: ethicsOf(addRisk(s.risk, s.hiddenRisk)), eVisible: ethicsOf(s.risk), label: s.name }));
  }
  if (slot.startsWith('refiner:')) {
    return refinersFor(slot.slice(8) as Mineral).map((r) => ({ id: r.id, cost: r.costIndex, eTrue: ethicsOf(addRisk(r.risk, r.hiddenRisk)), eVisible: ethicsOf(r.risk), label: r.brand }));
  }
  if (slot === 'forge') return FORGES.map((r) => ({ id: r.id, cost: r.costIndex, eTrue: ethicsOf(addRisk(r.risk, r.hiddenRisk)), eVisible: ethicsOf(r.risk), label: r.brand }));
  if (slot === 'carrier') return CARRIERS.map((r) => ({ id: r.id, cost: r.costIndex, eTrue: ethicsOf(addRisk(r.risk, r.hiddenRisk)), eVisible: ethicsOf(r.risk), label: r.brand }));
  return ROUTES.map((r) => ({ id: r.id, cost: 100 * r.costMod, eTrue: ethicsOf(r.risk), eVisible: ethicsOf(r.risk), label: r.name }));
}

export function getSlot(chain: Chain, slot: SlotKey): string | undefined {
  if (slot.startsWith('site:')) {
    const picks = chain.sites[slot.slice(5) as Mineral] ?? [];
    return [...picks].sort((a, b) => b.share - a.share)[0]?.siteId;
  }
  if (slot.startsWith('refiner:')) return chain.refiners[slot.slice(8) as Mineral];
  return chain[slot as 'forge' | 'carrier' | 'route'] || undefined;
}

export function setSlot(chain: Chain, slot: SlotKey, id: string) {
  if (slot.startsWith('site:')) chain.sites[slot.slice(5) as Mineral] = [{ siteId: id, share: 1 }];
  else if (slot.startsWith('refiner:')) chain.refiners[slot.slice(8) as Mineral] = id;
  else chain[slot as 'forge' | 'carrier' | 'route'] = id;
}
