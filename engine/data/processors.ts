// Spec §9 — fictional brand names representing real-world archetypes and locations.
import { mkRisk } from '../risk';
import type { Mineral, ProcessorOption, ProcessorKind, RiskVector, Route } from '../types';

interface PSpec {
  id: string; kind: ProcessorKind; brand: string; archetype: string; location: string;
  latLng: [number, number]; cost: number; speed: 'fast' | 'medium' | 'slow'; E: number;
  em: Partial<RiskVector>; hidden?: Partial<RiskVector>; notes: string; minerals?: Mineral[]; tags?: string[];
}
const p = (x: PSpec): ProcessorOption => ({
  id: x.id, kind: x.kind, brand: x.brand, archetype: x.archetype, location: x.location, latLng: x.latLng,
  costIndex: x.cost, speed: x.speed, risk: mkRisk(x.E, x.em), hiddenRisk: x.hidden, notes: x.notes,
  minerals: x.minerals, tags: x.tags,
});

export const REFINERS: ProcessorOption[] = [
  p({ id: 'ref_jadeveil', kind: 'refiner', brand: 'Jadeveil Refining', archetype: 'State-linked mega-refiner', location: 'Eastern China', latLng: [31.2, 121.5],
    cost: 55, speed: 'fast', E: 30, em: { SAN: 1, CHK: 1, GOV: 0.65, ENV: 0.6, LAB: 0.4, CON: 0.02 }, hidden: { LAB: 20 }, tags: ['china', 'uflpa_sub'],
    notes: 'The cheapest and fastest option, with processing scale nobody else matches. It is exposed to export controls, its subtier carries forced-labor flags, and it is state-owned.' }),
  p({ id: 'ref_kilnhaven', kind: 'refiner', brand: 'Kilnhaven Metals', archetype: 'In-park HPAL with captive coal', location: 'Sulawesi, Indonesia', latLng: [-2.9, 122.2],
    cost: 60, speed: 'fast', E: 25, em: { ENV: 1, LAB: 0.75, GOV: 0.65, CHK: 0.5, CON: 0.1, SAN: 0.3 }, hidden: { LAB: 15 }, minerals: ['nickel', 'cobalt'], tags: ['indonesia'],
    notes: 'Refines nickel and cobalt inside the park on captive coal power. It has a poor labor-safety record and is linked to deforestation.' }),
  p({ id: 'ref_nordlys', kind: 'refiner', brand: 'Nordlys Chemical', archetype: 'Hydro-powered refinery', location: 'Finland / Norway', latLng: [63.0, 21.0],
    cost: 135, speed: 'medium', E: 90, em: { CHK: 0.6, ENV: 0.35, GOV: 0.1, LAB: 0.05, CON: 0.02, SAN: 0.05 },
    notes: 'Clean hydropower and audited labor. Capacity is limited and the price is high.' }),
  p({ id: 'ref_atlas_gate', kind: 'refiner', brand: 'Atlas Gate Processing', archetype: 'FTA-aligned refinery', location: 'Morocco', latLng: [33.1, -8.6],
    cost: 100, speed: 'medium', E: 70, em: { ENV: 0.7, GOV: 0.65, CHK: 0.45, LAB: 0.2, CON: 0.05, SAN: 0.05 },
    notes: 'Has U.S. FTA access. Water use and emerging governance are the watch items.' }),
  p({ id: 'ref_southern_cross', kind: 'refiner', brand: 'Southern Cross Refinery', archetype: 'Domestic processing', location: 'Western Australia', latLng: [-32.2, 115.8],
    cost: 125, speed: 'medium', E: 85, em: { CHK: 0.55, ENV: 0.5, GOV: 0.2, LAB: 0.05, CON: 0.02, SAN: 0.02 },
    notes: 'Processes ore at the mine’s doorstep. Startup ramp risk is the main concern.' }),
  p({ id: 'ref_lodestar', kind: 'refiner', brand: 'Lodestar Separations', archetype: 'Rare-earth separator', location: 'Kuantan, Malaysia', latLng: [3.97, 103.4],
    cost: 105, speed: 'medium', E: 65, em: { ENV: 1, GOV: 0.5, CHK: 0.45, LAB: 0.15, CON: 0.05, SAN: 0.05 }, minerals: ['rare_earths', 'tantalum', 'tin', 'gallium'],
    notes: 'The largest rare-earth separation outside China. Management of thorium residue draws community opposition.' }),
  p({ id: 'ref_prairie', kind: 'refiner', brand: 'Prairie Forge Chemicals', archetype: 'IRA-qualified refinery', location: 'USA', latLng: [27.8, -97.4],
    cost: 145, speed: 'slow', E: 88, em: { ENV: 0.5, CHK: 0.4, GOV: 0.15, LAB: 0.05, CON: 0.02, SAN: 0.02 },
    notes: 'Qualifies for incentives and has full traceability. It has the highest cost and the longest lead times.' }),
];

export const FORGES: ProcessorOption[] = [
  p({ id: 'forge_halcyon', kind: 'forge', brand: 'Halcyon Cellworks', archetype: 'Scale leader', location: 'China', latLng: [26.66, 119.5],
    cost: 60, speed: 'fast', E: 35, em: { SAN: 1, CHK: 0.9, GOV: 0.55, LAB: 0.4, ENV: 0.5, CON: 0.02 }, hidden: { LAB: 12 }, tags: ['china', 'feoc'],
    notes: 'The world’s scale leader. Foreign-entity-of-concern rules cost it eligibility for U.S. incentives.' }),
  p({ id: 'forge_seonbi', kind: 'forge', brand: 'Seonbi Energy Atelier', archetype: 'Precision manufacturer', location: 'South Korea', latLng: [36.6, 127.4],
    cost: 95, speed: 'medium', E: 72, em: { CHK: 0.6, ENV: 0.5, GOV: 0.3, LAB: 0.2, CON: 0.1, SAN: 0.1 },
    notes: 'Strong quality and U.S. FTA access.' }),
  p({ id: 'forge_vltava', kind: 'forge', brand: 'Vltava Gigaforge', archetype: 'EU-regulated gigafactory', location: 'Czechia / EU', latLng: [50.1, 14.4],
    cost: 115, speed: 'medium', E: 82, em: { CHK: 0.55, ENV: 0.45, GOV: 0.25, LAB: 0.1, CON: 0.02, SAN: 0.05 },
    notes: 'Ready for the EU Battery Regulation, with a battery passport built in.' }),
  p({ id: 'forge_laredo', kind: 'forge', brand: 'Laredo Assembly', archetype: 'Nearshoring hub', location: 'Mexico', latLng: [27.5, -99.5],
    cost: 85, speed: 'fast', E: 60, em: { CON: 0.6, GOV: 0.65, LAB: 0.35, CHK: 0.4, ENV: 0.35, SAN: 0.05 },
    notes: 'Gets USMCA treatment, but cartel extortion is a logistics risk.' }),
  p({ id: 'forge_arcadia', kind: 'forge', brand: 'Arcadia Fab', archetype: 'Domestic fab', location: 'USA', latLng: [35.9, -84.0],
    cost: 140, speed: 'slow', E: 88, em: { ENV: 0.45, CHK: 0.4, GOV: 0.15, LAB: 0.05, CON: 0.02, SAN: 0.02 },
    notes: 'The highest-cost option. It is eligible for U.S. incentives.' }),
  p({ id: 'forge_tamil', kind: 'forge', brand: 'Tamil Coast Works', archetype: 'Rising capacity', location: 'India', latLng: [12.9, 80.1],
    cost: 75, speed: 'medium', E: 58, em: { LAB: 0.6, ENV: 0.55, GOV: 0.5, CHK: 0.4, CON: 0.1, SAN: 0.05 },
    notes: 'Capacity is growing fast. Labor enforcement is uneven.' }),
];

export const CARRIERS: ProcessorOption[] = [
  p({ id: 'carrier_umbra', kind: 'carrier', brand: 'Umbra Line', archetype: 'Shadow-fleet operator', location: 'Flag of convenience', latLng: [0, 0],
    cost: 40, speed: 'fast', E: 5, em: { SAN: 1, GOV: 1, CHK: 0.9, CON: 0.75, LAB: 0.8, ENV: 0.85 }, tags: ['shadow'],
    notes: 'A shadow-fleet operator that runs with AIS gaps. It carries sanctions-evasion exposure, has no valid insurance and risks seizure.' }),
  p({ id: 'carrier_meridian', kind: 'carrier', brand: 'Meridian Trident', archetype: 'Mainstream global carrier', location: 'Global', latLng: [0, 0],
    cost: 100, speed: 'medium', E: 65, em: { CHK: 0.8, ENV: 0.6, LAB: 0.3, GOV: 0.25, CON: 0.15, SAN: 0.1 },
    notes: 'A mainstream global carrier whose risk depends on the route.' }),
  p({ id: 'carrier_verdant', kind: 'carrier', brand: 'Verdant Wake', archetype: 'Green-methanol fleet', location: 'Global', latLng: [0, 0],
    cost: 125, speed: 'medium', E: 90, em: { CHK: 0.55, ENV: 0.25, GOV: 0.1, LAB: 0.05, CON: 0.05, SAN: 0.02 },
    notes: 'Runs on green methanol, with audited crew welfare. Capacity is lower.' }),
];

interface RSpec { id: string; name: string; days: number; costMod: number; chokepoints: string[]; E: number; em: Partial<RiskVector>; notes: string; volatile?: boolean; tags?: string[] }
const r = (x: RSpec): Route => ({ id: x.id, name: x.name, days: x.days, costMod: x.costMod, chokepoints: x.chokepoints, risk: mkRisk(x.E, x.em), notes: x.notes, volatile: x.volatile, tags: x.tags });

export const ROUTES: Route[] = [
  r({ id: 'route_suez', name: 'Red Sea / Suez', days: 22, costMod: 1.0, chokepoints: ['bab_el_mandeb', 'suez'], E: 52, em: { CHK: 1, CON: 0.75, SAN: 0.3, GOV: 0.3, ENV: 0.1, LAB: 0.05 }, volatile: true, tags: ['red_sea'],
    notes: 'Shipping returned to the Red Sea in 2026, but the Houthis declared a blockade on Saudi shipping on July 20. Suez transits ran about 39% below pre-crisis levels in August, and war-risk premiums are elevated.' }),
  r({ id: 'route_cape', name: 'Cape of Good Hope', days: 34, costMod: 1.25, chokepoints: ['cape'], E: 84, em: { CHK: 0.6, ENV: 0.4, CON: 0.05, GOV: 0.05, LAB: 0.02, SAN: 0.02 },
    notes: 'The long way round. Weather, fuel cost and delay penalties apply, but the lane is calm.' }),
  r({ id: 'route_malacca', name: 'Strait of Malacca', days: 26, costMod: 1.0, chokepoints: ['malacca'], E: 74, em: { CHK: 0.9, CON: 0.2, GOV: 0.2, ENV: 0.2, LAB: 0.05, SAN: 0.05 },
    notes: 'Congestion and low-level piracy.' }),
  r({ id: 'route_hormuz', name: 'Strait of Hormuz (Gulf origins)', days: 24, costMod: 1.1, chokepoints: ['hormuz'], E: 48, em: { CHK: 1, CON: 0.85, SAN: 0.55, GOV: 0.3, ENV: 0.1, LAB: 0.05 }, volatile: true,
    notes: 'Exposed to the U.S.–Iran conflict.' }),
  r({ id: 'route_panama', name: 'Panama Canal', days: 20, costMod: 1.05, chokepoints: ['panama'], E: 72, em: { CHK: 1, ENV: 0.5, GOV: 0.15, CON: 0.05, LAB: 0.02, SAN: 0.02 }, volatile: true,
    notes: 'Drought limits vessel draft.' }),
  r({ id: 'route_transpacific', name: 'Trans-Pacific direct', days: 18, costMod: 0.95, chokepoints: [], E: 78, em: { CHK: 0.7, GOV: 0.4, SAN: 0.35, CON: 0.05, ENV: 0.15, LAB: 0.02 },
    notes: 'Exposed to tariff shocks.' }),
  r({ id: 'route_nsr', name: 'Arctic Northern Sea Route', days: 15, costMod: 0.8, chokepoints: ['nsr'], E: 15, em: { SAN: 1, ENV: 1, GOV: 0.9, CHK: 0.8, CON: 0.6, LAB: 0.4 }, tags: ['russia'],
    notes: 'The fastest and cheapest route, but it runs under Russian control and carries sanctions exposure and ice risk.' }),
];

export const CHOKEPOINTS: Record<string, { name: string; latLng: [number, number] }> = {
  bab_el_mandeb: { name: 'Bab el-Mandeb', latLng: [12.6, 43.4] },
  suez: { name: 'Suez Canal', latLng: [30.5, 32.35] },
  hormuz: { name: 'Strait of Hormuz', latLng: [26.6, 56.3] },
  malacca: { name: 'Strait of Malacca', latLng: [2.5, 101.5] },
  panama: { name: 'Panama Canal', latLng: [9.1, -79.7] },
  cape: { name: 'Cape of Good Hope', latLng: [-34.4, 18.5] },
  nsr: { name: 'Northern Sea Route', latLng: [76.0, 100.0] },
};

export const PROCESSOR_BY_ID: Record<string, ProcessorOption> = Object.fromEntries(
  [...REFINERS, ...FORGES, ...CARRIERS].map((x) => [x.id, x]),
);
export const ROUTE_BY_ID: Record<string, Route> = Object.fromEntries(ROUTES.map((x) => [x.id, x]));
export const refinersFor = (m: Mineral) => REFINERS.filter((x) => !x.minerals || x.minerals.includes(m));
