import { DailyChallengeDef, DailyModifierId } from './types';

interface DailyModifierTemplate {
  id: DailyModifierId;
  title: string;
  tagline: string;
  description: string;
  goalType: 'bones' | 'distance' | 'time';
  goalTarget: number;
  goalLabel: string;
  bonusBones: number;
  accentColor: string;
  dogSpeedMult: number;
  boneValueMult: number;
  gravityMult: number;
  bounceMult: number;
  jumpSpeedMult: number;
  moveSpeedMult: number;
  movingPlatformSpeedMult: number;
  fogDensityMult: number;
  extraBonesPerSegment: number;
  extraDogsPerSegment: number;
  startWithPaddedPaws: boolean;
}

const DAILY_MODIFIER_TEMPLATES: DailyModifierTemplate[] = [
  {
    id: 'hyper_patrols',
    title: 'Hyper Patrols',
    tagline: 'Faster guard dogs • 2x fish bones',
    description:
      'Guard dogs patrol 35% faster across the alley, but every fish bone you grab counts double!',
    goalType: 'bones',
    goalTarget: 30,
    goalLabel: 'Collect 30 Fish Bones',
    bonusBones: 45,
    accentColor: '#ff7066',
    dogSpeedMult: 1.35,
    boneValueMult: 2,
    gravityMult: 1.0,
    bounceMult: 1.0,
    jumpSpeedMult: 1.0,
    moveSpeedMult: 1.0,
    movingPlatformSpeedMult: 1.0,
    fogDensityMult: 1.0,
    extraBonesPerSegment: 0,
    extraDogsPerSegment: 0,
    startWithPaddedPaws: false,
  },
  {
    id: 'low_gravity',
    title: 'Low Gravity',
    tagline: 'Floatier jumps • Super bounce pads',
    description:
      'Moonlit low gravity gives floatier leaps and supercharged bounce pads for soaring over patrols!',
    goalType: 'distance',
    goalTarget: 140,
    goalLabel: 'Reach 140m Distance',
    bonusBones: 40,
    accentColor: '#78d8ff',
    dogSpeedMult: 1.0,
    boneValueMult: 1,
    gravityMult: 0.68,
    bounceMult: 1.22,
    jumpSpeedMult: 1.05,
    moveSpeedMult: 1.0,
    movingPlatformSpeedMult: 1.0,
    fogDensityMult: 0.92,
    extraBonesPerSegment: 0,
    extraDogsPerSegment: 0,
    startWithPaddedPaws: false,
  },
  {
    id: 'golden_rush',
    title: 'Golden Rush',
    tagline: 'Extra fish bones • Thicker midnight fog',
    description:
      'Bonus fish bones shimmer everywhere along the route, hidden inside a thicker midnight street fog!',
    goalType: 'bones',
    goalTarget: 32,
    goalLabel: 'Collect 32 Fish Bones',
    bonusBones: 50,
    accentColor: '#ffd85c',
    dogSpeedMult: 1.05,
    boneValueMult: 1,
    gravityMult: 1.0,
    bounceMult: 1.0,
    jumpSpeedMult: 1.0,
    moveSpeedMult: 1.0,
    movingPlatformSpeedMult: 1.0,
    fogDensityMult: 1.55,
    extraBonesPerSegment: 4,
    extraDogsPerSegment: 0,
    startWithPaddedPaws: false,
  },
  {
    id: 'silent_night',
    title: 'Silent Night',
    tagline: 'Silent paws active • Denser patrols',
    description:
      'Padded Paws are active from the start for silent landings, but extra guard dogs prowl every block!',
    goalType: 'time',
    goalTarget: 45,
    goalLabel: 'Survive 0:45',
    bonusBones: 45,
    accentColor: '#66f5cc',
    dogSpeedMult: 1.08,
    boneValueMult: 1,
    gravityMult: 1.0,
    bounceMult: 1.0,
    jumpSpeedMult: 1.0,
    moveSpeedMult: 1.0,
    movingPlatformSpeedMult: 1.0,
    fogDensityMult: 1.08,
    extraBonesPerSegment: 1,
    extraDogsPerSegment: 1,
    startWithPaddedPaws: true,
  },
  {
    id: 'speedy_paws',
    title: 'Speedy Paws',
    tagline: 'Turbo cat sprint • Faster moving platforms',
    description:
      'Your cat sprints 25% faster while moving vents and lifts zip along for nimble, high-tempo platforming!',
    goalType: 'distance',
    goalTarget: 160,
    goalLabel: 'Reach 160m Distance',
    bonusBones: 40,
    accentColor: '#ffb35c',
    dogSpeedMult: 1.12,
    boneValueMult: 1,
    gravityMult: 1.0,
    bounceMult: 1.05,
    jumpSpeedMult: 1.03,
    moveSpeedMult: 1.25,
    movingPlatformSpeedMult: 1.38,
    fogDensityMult: 1.0,
    extraBonesPerSegment: 1,
    extraDogsPerSegment: 0,
    startWithPaddedPaws: false,
  },
];

export function getLocalDateKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function hashDateKeyToSeed(dateKey: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < dateKey.length; i++) {
    h ^= dateKey.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  // Extra avalanche mix for well-distributed PRNG seeds across consecutive dates
  h ^= h >>> 16;
  h = Math.imul(h, 0x7feb352d) >>> 0;
  h ^= h >>> 15;
  h = Math.imul(h, 0x846ca68b) >>> 0;
  h ^= h >>> 16;
  return (h >>> 0) || 1337;
}

function getDaySerialFromDateKey(dateKey: string): number {
  const parts = dateKey.split('-').map((p) => Number.parseInt(p, 10));
  if (parts.length !== 3 || parts.some((n) => !Number.isFinite(n))) {
    return 0;
  }
  const utcMs = Date.UTC(parts[0], parts[1] - 1, parts[2]);
  return Math.floor(utcMs / 86400000);
}

export function getDailyChallengeForDate(date = new Date()): DailyChallengeDef {
  const dateKey = getLocalDateKey(date);
  return getDailyChallengeForDateKey(dateKey);
}

export function getDailyChallengeForDateKey(dateKey: string): DailyChallengeDef {
  const seed = hashDateKeyToSeed(dateKey);
  const serial = Math.abs(getDaySerialFromDateKey(dateKey));
  const template = DAILY_MODIFIER_TEMPLATES[serial % DAILY_MODIFIER_TEMPLATES.length];
  return {
    dateKey,
    seed,
    ...template,
  };
}

export function formatDailyProgress(
  challenge: DailyChallengeDef,
  bonesCollected: number,
  distance: number,
  elapsedTimeSec: number
): { current: number; target: number; completed: boolean; label: string } {
  if (challenge.goalType === 'bones') {
    const cur = Math.floor(bonesCollected);
    return {
      current: cur,
      target: challenge.goalTarget,
      completed: cur >= challenge.goalTarget,
      label: `${Math.min(cur, challenge.goalTarget)}/${challenge.goalTarget} Bones`,
    };
  }
  if (challenge.goalType === 'distance') {
    const cur = Math.floor(distance);
    return {
      current: cur,
      target: challenge.goalTarget,
      completed: cur >= challenge.goalTarget,
      label: `${Math.min(cur, challenge.goalTarget)}/${challenge.goalTarget}m`,
    };
  }
  const cur = Math.floor(elapsedTimeSec);
  const m = Math.floor(Math.min(cur, challenge.goalTarget) / 60);
  const s = Math.min(cur, challenge.goalTarget) % 60;
  const tm = Math.floor(challenge.goalTarget / 60);
  const ts = challenge.goalTarget % 60;
  return {
    current: cur,
    target: challenge.goalTarget,
    completed: cur >= challenge.goalTarget,
    label: `${m}:${String(s).padStart(2, '0')} / ${tm}:${String(ts).padStart(2, '0')}`,
  };
}
