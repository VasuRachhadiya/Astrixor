import { BiomeDefinition } from '../types/game';

export const BIOMES: BiomeDefinition[] = [
  {
    id: 'city',
    name: 'ASTRIXOR METROPOLIS',
    subtitle: 'Grand Multi-Block Downtown & Bayfront',
    description:
      'Expansive metropolitan grid with towering glass skyscrapers, wide multi-lane avenues, bayfront boulevards, and illuminated intersections.',
    spawnLoopIndex: 0,
    accentHex: '#168BFF',
    roadFocus: 'Multi-block city grid, high-speed boulevards & 90° drift corners',
  },
  {
    id: 'forest',
    name: 'SILVERPINE RIDGE',
    subtitle: 'Alpine Timberland Highway',
    description:
      'Long sweeping S-curves carved through towering evergreens with fast elevation dips.',
    spawnLoopIndex: 40,
    accentHex: '#22C55E',
    roadFocus: 'Flowing rhythm bends & high-speed forest sweeps',
  },
  {
    id: 'coast',
    name: 'AZURITE COASTWAY',
    subtitle: 'Oceanfront Palm Highway & Viaducts',
    description:
      'Sunlit coastal expressways flanked by tropical palms overlooking shimmering blue waters.',
    spawnLoopIndex: 76,
    accentHex: '#38BDF8',
    roadFocus: 'Top-speed oceanfront sweepers & coastal straightaways',
  },
  {
    id: 'desert',
    name: 'REDROCK CANYON',
    subtitle: 'Arid Mesa & Sandstone Corridor',
    description:
      'Massive desert flats, towering red sandstone spires, and long top-gear straightaways.',
    spawnLoopIndex: 118,
    accentHex: '#F59E0B',
    roadFocus: 'Maximum-velocity desert corridors',
  },
  {
    id: 'mountain',
    name: 'TITAN PASS',
    subtitle: 'High-Altitude Mountain Switchbacks',
    description:
      'Relentless 180-degree hairpins climbing rugged granite peaks with cliffside guardrails.',
    spawnLoopIndex: 184,
    accentHex: '#93A4BE',
    roadFocus: 'Technical hairpins & prolonged drift zones',
  },
];
