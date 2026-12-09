// Spec §6 — the Envoys. Original characters; mythic archetypes of the supply chain.
import type { Envoy, EnvoyId } from '../types';

export const ENVOYS: Envoy[] = [
  { id: 'cartographer', name: 'The Cartographer', form: 'A living astrolabe of brass rings and starlight that redraws maps as it moves',
    perk: 'Reveals one hidden risk per round on any option', trail: 'Gold constellation lines', color: '#D9B26B', glyph: '✧' },
  { id: 'lantern_fox', name: 'The Lantern Fox', form: 'A nine-tailed fox spirit made of paper-lantern light',
    perk: 'Brand premium +2.5% per audit (up to +10%) from transparency', trail: 'Floating lanterns', color: '#FFB067', glyph: '❂' },
  { id: 'glass_oracle', name: 'The Glass Oracle', form: 'A faceless figure of liquid glass holding a smoke-filled sphere',
    perk: 'Previews the next event card’s category one round early', trail: 'Prismatic refractions', color: '#B9A3FF', glyph: '◈' },
  { id: 'leviathan_pilot', name: 'The Leviathan Pilot', form: 'A deep-sea entity in a bioluminescent diving suit, with whale-song aura',
    perk: '−15% shipping risk on all routes', trail: 'Bioluminescent wake', color: '#3CF2D6', glyph: '≋' },
  { id: 'ironbloom', name: 'The Ironbloom', form: 'A mech-botanist: armor overgrown with glowing flora',
    perk: '−20% cost on environmental remediation and liabilities', trail: 'Petals and sparks', color: '#8BE38B', glyph: '❦' },
  { id: 'assayer', name: 'The Assayer', form: 'A clockwork appraiser with jeweler’s loupes for eyes',
    perk: 'Sees true yield before buying', trail: 'Ticking gear particles', color: '#E8D29A', glyph: '⊙' },
  { id: 'moth_sovereign', name: 'The Moth Sovereign', form: 'Velvet-winged moth monarch drawn to light',
    perk: '+5% revenue in every round you lead the Ethics index', trail: 'Dust of light', color: '#EAF8FF', glyph: '❈' },
  { id: 'broker_of_shadows', name: 'The Broker of Shadows', form: 'A smoke-silhouette in a tailored suit, with coins orbiting it',
    perk: '−10% on all costs, but +15% risk event probability', trail: 'Violet smoke', color: '#7A2BD6', glyph: '◐' },
];

export const ENVOY_BY_ID = Object.fromEntries(ENVOYS.map((e) => [e.id, e])) as Record<EnvoyId, Envoy>;
