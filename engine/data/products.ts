// Spec §7 — Product cards. Top-producer shares: cobalt is sourced (§8.1). The others are approximate
// mine-production shares from general knowledge (USGS-style) and are flagged for verification in the UI.
import type { Mineral, Product } from '../types';

export const MINERAL_LABEL: Record<Mineral, string> = {
  lithium: 'Lithium', cobalt: 'Cobalt', nickel: 'Nickel', graphite: 'Graphite', manganese: 'Manganese',
  rare_earths: 'Rare Earths', copper: 'Copper', tin: 'Tin', tantalum: 'Tantalum', tungsten: 'Tungsten',
  gold: 'Gold', gallium: 'Gallium', polysilicon: 'Polysilicon', silver: 'Silver', aluminum: 'Aluminum',
  steel: 'Steel', helium: 'Helium', barium: 'Barium', molybdenum: 'Molybdenum',
  diamonds: 'Diamonds', sapphire: 'Sapphire', platinum: 'Platinum',
};

// §3.3 signature glows
export const MINERAL_GLOW: Record<Mineral, { color: string; core: string; form: string }> = {
  lithium: { color: '#DDE6F5', core: '#B9A3FF', form: 'Fractured hexagonal plates' },
  cobalt: { color: '#2340FF', core: '#6E86FF', form: 'Cubic clusters' },
  nickel: { color: '#9FD6B0', core: '#D8EEE0', form: 'Botryoidal “bubble” ore' },
  graphite: { color: '#2A2A33', core: '#9AF0FF', form: 'Layered sheets that peel' },
  manganese: { color: '#F08AB4', core: '#FFD1E3', form: 'Banded spheres' },
  rare_earths: { color: '#B6F0E8', core: '#FFB3F0', form: 'Needle bursts' },
  copper: { color: '#FF7F50', core: '#FFC4A0', form: 'Dendritic branches' },
  tin: { color: '#6B6F80', core: '#B48CFF', form: 'Heavy prisms' },
  tantalum: { color: '#545869', core: '#A070FF', form: 'Heavy prisms' },
  tungsten: { color: '#7A7D8C', core: '#C9B0FF', form: 'Heavy prisms' },
  gold: { color: '#FFC94A', core: '#FFF1B8', form: 'Nuggets with caustic reflections' },
  gallium: { color: '#C8D0DA', core: '#FFFFFF', form: 'Morphing droplet' },
  polysilicon: { color: '#7D93B0', core: '#C9DAF0', form: 'Faceted ingots' },
  silver: { color: '#D9E4F2', core: '#FFFFFF', form: 'Wire crystals' },
  aluminum: { color: '#B8C4CF', core: '#EEF4FA', form: 'Rolled ingots' },
  steel: { color: '#8C95A3', core: '#D0D8E2', form: 'Forged billets' },
  helium: { color: '#F2FBFF', core: '#BFEFFF', form: 'Contained orb' },
  barium: { color: '#C4F2A0', core: '#EFFFD8', form: 'Tabular crystals' },
  molybdenum: { color: '#8FA2C8', core: '#D4DEF5', form: 'Hexagonal flakes' },
  diamonds: { color: '#F4FBFF', core: '#B6F4FF', form: 'Octahedra' },
  sapphire: { color: '#2E5BFF', core: '#9FB8FF', form: 'Barrel prisms' },
  platinum: { color: '#E4E6EA', core: '#FFFFFF', form: 'Grains' },
};

export const PRODUCTS: Product[] = [
  {
    id: 'vessel', name: 'The Vessel of Current', subtitle: 'EV battery pack',
    bom: [{ mineral: 'lithium', qty: 3 }, { mineral: 'cobalt', qty: 2 }, { mineral: 'nickel', qty: 3 }, { mineral: 'graphite', qty: 3 }, { mineral: 'manganese', qty: 1 }],
    basePrice: 12000, demand: { NA: 0.32, EU: 0.33, APAC: 0.35 },
    manifestLine: 'Your battery needs cobalt. More than seventy percent of the world’s supply comes from one country.',
    topProducerShare: { cobalt: { country: 'DRC', share: 0.7 }, nickel: { country: 'Indonesia', share: 0.55 }, graphite: { country: 'China', share: 0.75 }, lithium: { country: 'Australia', share: 0.37 }, manganese: { country: 'South Africa', share: 0.36 } },
    render: 'Battery pack with translucent cells, each glowing in its mineral color',
  },
  {
    id: 'glass', name: 'The Whispering Glass', subtitle: 'Flagship smartphone',
    bom: [{ mineral: 'cobalt', qty: 2 }, { mineral: 'tin', qty: 2 }, { mineral: 'tantalum', qty: 2 }, { mineral: 'tungsten', qty: 1 }, { mineral: 'gold', qty: 1 }, { mineral: 'gallium', qty: 1 }, { mineral: 'rare_earths', qty: 1 }],
    basePrice: 1100, demand: { NA: 0.3, EU: 0.28, APAC: 0.42 },
    manifestLine: 'Your phone hums with tantalum. In North Kivu, the hills that hold it are held by an army.',
    topProducerShare: { cobalt: { country: 'DRC', share: 0.7 }, tantalum: { country: 'DRC', share: 0.4 }, tungsten: { country: 'China', share: 0.8 }, gallium: { country: 'China', share: 0.98 }, rare_earths: { country: 'China', share: 0.7 } },
    render: 'Phone of layered glass, internals visible as constellations',
  },
  {
    id: 'turbine', name: 'The Sky Turbine', subtitle: 'Offshore wind turbine',
    bom: [{ mineral: 'rare_earths', qty: 3 }, { mineral: 'copper', qty: 3 }, { mineral: 'steel', qty: 4 }],
    basePrice: 9_000_000, demand: { NA: 0.25, EU: 0.45, APAC: 0.3 },
    manifestLine: 'Your turbine spins on a magnet. Its heaviest elements come from a war zone in Kachin.',
    topProducerShare: { rare_earths: { country: 'China', share: 0.7 }, copper: { country: 'Chile', share: 0.24 }, steel: { country: 'China', share: 0.54 } },
    render: 'Turbine on a floating island; blades of light, magnet core glowing prismatic',
  },
  {
    id: 'sunloom', name: 'The Sun Loom', subtitle: 'Solar module array',
    bom: [{ mineral: 'polysilicon', qty: 4 }, { mineral: 'silver', qty: 2 }, { mineral: 'aluminum', qty: 3 }, { mineral: 'copper', qty: 2 }],
    basePrice: 250_000, demand: { NA: 0.35, EU: 0.35, APAC: 0.3 },
    manifestLine: 'Your array drinks sunlight through silicon. Much of the world’s silicon is refined where people are not free to leave.',
    topProducerShare: { polysilicon: { country: 'China', share: 0.93 }, silver: { country: 'Mexico', share: 0.24 }, aluminum: { country: 'China', share: 0.58 }, copper: { country: 'Chile', share: 0.24 } },
    render: 'Solar array as woven light-fabric unfurling over a dune',
  },
  {
    id: 'starcage', name: 'The Star Cage', subtitle: 'Fusion superconducting magnet (REBCO tape)',
    bom: [{ mineral: 'rare_earths', qty: 2 }, { mineral: 'barium', qty: 1 }, { mineral: 'copper', qty: 3 }, { mineral: 'helium', qty: 1 }, { mineral: 'nickel', qty: 2 }, { mineral: 'molybdenum', qty: 1 }],
    basePrice: 4_000_000, demand: { NA: 0.4, EU: 0.3, APAC: 0.3 },
    manifestLine: 'Your magnet will hold a star. Its traceability rules are thinner than the tape itself.',
    topProducerShare: { rare_earths: { country: 'China', share: 0.7 }, helium: { country: 'USA', share: 0.4 }, nickel: { country: 'Indonesia', share: 0.55 }, molybdenum: { country: 'China', share: 0.42 } },
    render: 'Superconducting coil with a contained plasma star at its heart',
  },
  {
    id: 'crown', name: 'The Crown of Dawn', subtitle: 'High jewelry piece',
    bom: [{ mineral: 'gold', qty: 3 }, { mineral: 'diamonds', qty: 3 }, { mineral: 'sapphire', qty: 2 }, { mineral: 'platinum', qty: 2 }],
    basePrice: 450_000, demand: { NA: 0.38, EU: 0.32, APAC: 0.3 },
    manifestLine: 'Your crown wants gold. In the Sahel, the cheapest gold is taxed by men with rifles.',
    topProducerShare: { gold: { country: 'China', share: 0.1 }, diamonds: { country: 'Russia', share: 0.3 }, platinum: { country: 'South Africa', share: 0.7 } },
    render: 'Jewelry piece rotating on velvet void, with caustic sparkles',
  },
];

export const PRODUCT_BY_ID: Record<string, Product> = Object.fromEntries(PRODUCTS.map((x) => [x.id, x]));
