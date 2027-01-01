import type { Level } from './accessScope.ts';
import type { HierarchyChildItem } from './hierarchyCatalog.ts';

export const VOID_SEED: HierarchyChildItem[] = [
  { id: 'v1', key: 'scope:L2:v1', label: 'Void 01', subtitle: 'our universe', icon: '◍', active: true },
  { id: 'v2', key: 'scope:L2:v2', label: 'Void 02', subtitle: 'coming soon', icon: '○', disabled: true },
  { id: 'v3', key: 'scope:L2:v3', label: 'Void 03', subtitle: 'coming soon', icon: '○', disabled: true },
];

export const GALAXY_SEED: HierarchyChildItem[] = [
  { id: 'milky-way', key: 'scope:L3:milky-way', label: 'Milky Way', icon: '🌌', active: true },
  { id: 'andromeda', key: 'scope:L3:andromeda', label: 'Andromeda Galaxy (M31)', icon: '🌀' },
  { id: 'triangulum', key: 'scope:L3:triangulum', label: 'Triangulum Galaxy (M33)', icon: '🔺' },
  { id: 'whirlpool', key: 'scope:L3:whirlpool', label: 'Whirlpool Galaxy (M51)', icon: '🌪' },
  { id: 'pinwheel', key: 'scope:L3:pinwheel', label: 'Pinwheel Galaxy (M101)', icon: '🎡' },
];

export const SPIRAL_ARM_SEED: HierarchyChildItem[] = [
  { id: 'scutum', key: 'scope:L4:scutum', label: 'Scutum-Centaurus Arm', icon: '🛡' },
  { id: 'perseus', key: 'scope:L4:perseus', label: 'Perseus Arm', icon: '⚔' },
  { id: 'sagittarius', key: 'scope:L4:sagittarius', label: 'Sagittarius Arm', icon: '🏹' },
  { id: 'norma', key: 'scope:L4:norma', label: 'Norma Arm', icon: '📐' },
  { id: 'outer', key: 'scope:L4:outer', label: 'Outer Arm', icon: '⭕' },
  { id: 'orion', key: 'scope:L4:orion', label: 'Orion Spur (Orion Arm)', icon: '🌠', active: true },
];

export const STAR_SYSTEM_SEED: HierarchyChildItem[] = [
  { id: 'solar', key: 'scope:L5:solar', label: 'Solar System', icon: '☀', active: true },
  { id: 'alpha-centauri', key: 'scope:L5:alpha-centauri', label: 'Alpha Centauri', subtitle: 'Rigil Kentaurus (Alpha Centauri …', icon: '✨' },
  { id: 'barnard', key: 'scope:L5:barnard', label: "Barnard's Star", subtitle: "Barnard's Star", icon: '🔴' },
  { id: 'sirius', key: 'scope:L5:sirius', label: 'Sirius System', subtitle: 'Sirius A, Sirius B', icon: '💫' },
  { id: 'epsilon', key: 'scope:L5:epsilon', label: 'Epsilon Eridani', subtitle: 'Epsilon Eridani', icon: '🟠' },
];

export const CELESTIAL_BODY_SEED: HierarchyChildItem[] = [
  { id: 'mercury', key: 'scope:L6:mercury', label: 'Mercury', icon: '🌑' },
  { id: 'venus', key: 'scope:L6:venus', label: 'Venus', icon: '🌕' },
  { id: 'earth', key: 'scope:L6:earth', label: 'Earth', icon: '🌍', active: true },
  { id: 'mars', key: 'scope:L6:mars', label: 'Mars / Mangal', icon: '🔴' },
  { id: 'jupiter', key: 'scope:L6:jupiter', label: 'Jupiter', icon: '🟠' },
  { id: 'saturn', key: 'scope:L6:saturn', label: 'Saturn', icon: '🪐' },
  { id: 'uranus', key: 'scope:L6:uranus', label: 'Uranus', icon: '🔵' },
  { id: 'neptune', key: 'scope:L6:neptune', label: 'Neptune', icon: '💠' },
  { id: 'sun', key: 'scope:L6:sun', label: 'Sun', icon: '☀' },
  { id: 'moon', key: 'scope:L6:moon', label: 'Moon', icon: '🌙' },
];

export const PLACE_SEED: HierarchyChildItem[] = [
  { id: 'earthly-being', key: 'person:owner', label: 'Earthly Being', icon: '👥', active: true },
  { id: 'voids-plans', key: 'scope:L7:voids-plans', label: 'Voids Plans', icon: '◌' },
  { id: 'world-scrapers', key: 'scope:L7:world-scrapers', label: 'WorldEScrapers', icon: '🛰' },
  { id: 'observer-system', key: 'scope:L7:observer-system', label: 'Observer System', icon: '🤖' },
  { id: 'earthly-business', key: 'scope:L7:earthly-business', label: 'EarthlyBusiness', icon: '💼' },
  { id: 'star-business', key: 'scope:L7:star-business', label: 'Star System Business', icon: '⭐' },
  { id: 'plans-63', key: 'scope:L7:plans-63', label: '63 Years Plans', icon: '📅' },
];

export const ALL_HIERARCHY_LEVELS: readonly Level[] = [
  'Absolute', 'L1', 'L2', 'L3', 'L4', 'L5', 'L6', 'L7', 'L8', 'L9', 'L10',
];
