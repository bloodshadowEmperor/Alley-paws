import { CatHatDef, CatTrailDef, MarketUpgradeDef, MarketUpgradeId, MarketUpgrades } from './types';

export const DEFAULT_HAT_ID = 'none';
export const DEFAULT_TRAIL_ID = 'glowing_paws';

export const CAT_HATS: CatHatDef[] = [
  {
    id: 'none',
    name: 'Bare Ears',
    tagline: 'Natural stray cat silhouette with no hat',
    cost: 0,
    swatchPrimary: '#6d728a',
    swatchSecondary: '#3b3e52',
    swatchAccent: '#f4b74d',
  },
  {
    id: 'sailor_cap',
    name: 'Harbor Cap',
    tagline: 'Crisp white & navy sailor cap with golden emblem',
    cost: 35,
    swatchPrimary: '#f7f9fc',
    swatchSecondary: '#1c3b6e',
    swatchAccent: '#ffd447',
  },
  {
    id: 'fish_beanie',
    name: 'Fish Beanie',
    tagline: 'Cozy knitted coral beanie with a golden pom-pom',
    cost: 55,
    swatchPrimary: '#eb6344',
    swatchSecondary: '#ffe08a',
    swatchAccent: '#4be8be',
  },
  {
    id: 'chef_toque',
    name: 'Sushi Chef',
    tagline: 'Tall pleated chef toque for true fish connoisseurs',
    cost: 75,
    swatchPrimary: '#ffffff',
    swatchSecondary: '#d93838',
    swatchAccent: '#ffd447',
  },
  {
    id: 'pirate_tricorn',
    name: 'Alley Corsair',
    tagline: 'Swashbuckling navy tricorne hat with a crimson feather plume',
    cost: 95,
    swatchPrimary: '#232c4d',
    swatchSecondary: '#ffcf40',
    swatchAccent: '#ff425e',
  },
  {
    id: 'wizard_hat',
    name: 'Alley Wizard',
    tagline: 'Enchanted indigo pointed hat with starry gold band',
    cost: 110,
    swatchPrimary: '#35266e',
    swatchSecondary: '#ffcf40',
    swatchAccent: '#66f2ff',
  },
  {
    id: 'cyber_headphones',
    name: 'Neon Beats',
    tagline: 'Glowing cyan & magenta synthwave cat-ear headphones',
    cost: 135,
    swatchPrimary: '#1d243b',
    swatchSecondary: '#00f0ff',
    swatchAccent: '#ff3ea5',
  },
  {
    id: 'golden_crown',
    name: 'Alley King',
    tagline: 'Jeweled golden crown fit for the ruler of the alleys',
    cost: 160,
    swatchPrimary: '#ffd23f',
    swatchSecondary: '#ff3b4e',
    swatchAccent: '#3ef0b8',
  },
  {
    id: 'samurai_kabuto',
    name: 'Shogun Helm',
    tagline: 'Crimson & gold crescent-crest samurai helmet',
    cost: 195,
    swatchPrimary: '#b82534',
    swatchSecondary: '#ffd240',
    swatchAccent: '#222638',
  },
  {
    id: 'celestial_halo',
    name: 'Starlight Halo',
    tagline: 'Floating luminous golden-cyan halo ringed by tiny stars',
    cost: 240,
    swatchPrimary: '#ffe36e',
    swatchSecondary: '#66f2ff',
    swatchAccent: '#ffffff',
  },
];

export const CAT_TRAILS: CatTrailDef[] = [
  {
    id: 'glowing_paws',
    name: 'Luminous Paws',
    tagline: 'Glowing golden-mint paw prints & twinkling alley sparkles',
    cost: 0,
    colors: ['#ffe36e', '#56ffd4', '#fff5c2'],
  },
  {
    id: 'none',
    name: 'No Trail',
    tagline: 'Quiet footsteps with no paw prints or sparkles',
    cost: 0,
    colors: ['#7c839e'],
  },
  {
    id: 'golden_sparkles',
    name: 'Gold Sparkles',
    tagline: 'Bright golden paw prints & shimmering star motes on every leap',
    cost: 45,
    colors: ['#ffe36e', '#ffaa2b', '#fff7cc'],
  },
  {
    id: 'mint_ribbon',
    name: 'Mint Breeze',
    tagline: 'Cool glowing turquoise paw prints & swirling seafoam wisps',
    cost: 75,
    colors: ['#4be8be', '#9effe4', '#38c7ff'],
  },
  {
    id: 'starlight_paws',
    name: 'Starlight Paws',
    tagline: 'Radiant sapphire & silver glowing paw prints with stardust',
    cost: 90,
    colors: ['#6bb8ff', '#d6f0ff', '#a285ff'],
  },
  {
    id: 'ember_blaze',
    name: 'Alley Ember',
    tagline: 'Fiery amber paw prints & glowing flame sparks as you sprint',
    cost: 115,
    colors: ['#ff6b2b', '#ffba38', '#ff3b3b'],
  },
  {
    id: 'sakura_bloom',
    name: 'Sakura Sparkle',
    tagline: 'Luminous rose-pink paw prints & drifting blossom sparkles',
    cost: 130,
    colors: ['#ff7eb8', '#ffd1e6', '#ff4f94'],
  },
  {
    id: 'rainbow_paw',
    name: 'Rainbow Comet',
    tagline: 'Vibrant rainbow paw prints & stardust streaking through the night',
    cost: 150,
    colors: ['#ff5978', '#ffd447', '#4be8be', '#5cb8ff', '#c97aff'],
  },
  {
    id: 'aurora_frost',
    name: 'Aurora Frost',
    tagline: 'Arctic cyan & violet glowing paw prints with glacial sparkles',
    cost: 180,
    colors: ['#5ef2ff', '#7cffcb', '#b088ff'],
  },
  {
    id: 'celestial_comet',
    name: 'Celestial Nova',
    tagline: 'Prismatic gold-magenta-cyan paw prints & dazzling star bursts',
    cost: 230,
    colors: ['#ffe466', '#ff52b8', '#4beeff', '#ffffff'],
  },
];

export const MARKET_UPGRADES: MarketUpgradeDef[] = [
  {
    id: 'spring_paws',
    name: 'Springy Paws',
    tagline: 'Boosts jump height across all levels & Endless Mode',
    costs: [40, 85, 150],
    levelDescriptions: ['+7% Jump Height', '+14% Jump Height', '+22% Jump Height'],
    accentColor: '#4be8be',
  },
  {
    id: 'bone_magnet',
    name: 'Fish Magnet',
    tagline: 'Pulls nearby fish bones right into your paws',
    costs: [50, 100, 175],
    levelDescriptions: ['2.8m Pull Radius', '4.4m Pull Radius', '6.2m Pull Radius'],
    accentColor: '#ffcf4d',
  },
  {
    id: 'velvet_stealth',
    name: 'Velvet Stealth',
    tagline: 'Quieter landings & faster/permanent Padded Paws',
    costs: [45, 95, 165],
    levelDescriptions: [
      '-25% Noise • Paws at 4 Bones',
      '-50% Noise • Paws at 3 Bones',
      'Always Start with Silent Paws!',
    ],
    accentColor: '#79b8ff',
  },
  {
    id: 'alley_sprint',
    name: 'Alley Dash',
    tagline: 'Increases cat running speed to outpace guard dogs',
    costs: [50, 100, 175],
    levelDescriptions: ['+6% Run Speed', '+12% Run Speed', '+18% Run Speed'],
    accentColor: '#ff8a5c',
  },
  {
    id: 'air_grace',
    name: 'Sky Pounce',
    tagline: 'Boosts bounce-pad height & crisp mid-air steering',
    costs: [65, 130, 215],
    levelDescriptions: [
      '+10% Bounce & Air Control',
      '+20% Bounce & Air Control',
      '+32% Bounce & Air Control',
    ],
    accentColor: '#c97aff',
  },
  {
    id: 'golden_luck',
    name: 'Golden Whiskers',
    tagline: 'Chance to earn a bonus Fish Bone on every pickup',
    costs: [75, 145, 240],
    levelDescriptions: [
      '20% Bonus Fish Bone Chance',
      '40% Bonus Fish Bone Chance',
      '65% Bonus Fish Bone Chance',
    ],
    accentColor: '#ffe04d',
  },
];

export function makeDefaultUpgrades(): MarketUpgrades {
  return {
    spring_paws: 0,
    bone_magnet: 0,
    velvet_stealth: 0,
    alley_sprint: 0,
    golden_luck: 0,
    air_grace: 0,
  };
}

export function getHatById(id: string): CatHatDef {
  return CAT_HATS.find((h) => h.id === id) ?? CAT_HATS[0];
}

export function getTrailById(id: string): CatTrailDef {
  return CAT_TRAILS.find((t) => t.id === id) ?? CAT_TRAILS[0];
}

export function getUpgradeById(id: MarketUpgradeId): MarketUpgradeDef | undefined {
  return MARKET_UPGRADES.find((u) => u.id === id);
}

export function getJumpMultiplier(level: number): number {
  const lv = Math.max(0, Math.min(3, Math.floor(level)));
  return lv === 1 ? 1.07 : lv === 2 ? 1.14 : lv === 3 ? 1.22 : 1.0;
}

export function getSpeedMultiplier(level: number): number {
  const lv = Math.max(0, Math.min(3, Math.floor(level)));
  return lv === 1 ? 1.06 : lv === 2 ? 1.12 : lv === 3 ? 1.18 : 1.0;
}

export function getMagnetRadius(level: number): number {
  const lv = Math.max(0, Math.min(3, Math.floor(level)));
  return lv === 1 ? 2.8 : lv === 2 ? 4.4 : lv === 3 ? 6.2 : 0;
}

export function getNoiseMultiplier(level: number): number {
  const lv = Math.max(0, Math.min(3, Math.floor(level)));
  return lv === 1 ? 0.75 : lv === 2 ? 0.5 : lv === 3 ? 0 : 1.0;
}

export function getPaddedPawsUnlockCost(level: number, baseCost: number): number {
  const lv = Math.max(0, Math.min(3, Math.floor(level)));
  if (lv >= 3) return 0;
  if (lv === 2) return Math.max(1, baseCost - 2);
  if (lv === 1) return Math.max(1, baseCost - 1);
  return baseCost;
}

export function getBounceMultiplier(level: number): number {
  const lv = Math.max(0, Math.min(3, Math.floor(level)));
  return lv === 1 ? 1.1 : lv === 2 ? 1.2 : lv === 3 ? 1.32 : 1.0;
}

export function getAirControlMultiplier(level: number): number {
  const lv = Math.max(0, Math.min(3, Math.floor(level)));
  return lv === 1 ? 1.12 : lv === 2 ? 1.24 : lv === 3 ? 1.38 : 1.0;
}

export function getBonusBoneChance(level: number): number {
  const lv = Math.max(0, Math.min(3, Math.floor(level)));
  return lv === 1 ? 0.2 : lv === 2 ? 0.4 : lv === 3 ? 0.65 : 0;
}
