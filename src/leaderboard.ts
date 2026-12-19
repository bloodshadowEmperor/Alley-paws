import { EndlessLeaderboardEntry, LeaderboardSortBy, RankedLeaderboardEntry } from './types';

export const MAX_NICKNAME_LENGTH = 12;
export const DEFAULT_NICKNAME = 'ALLEY CAT';
export const MAX_PLAYER_LEADERBOARD_ENTRIES = 25;

export const SEEDED_RIVAL_ENTRIES: ReadonlyArray<EndlessLeaderboardEntry> = [
  {
    id: 'rival_1',
    nickname: 'WHISKERS',
    survivalTimeSec: 252,
    fishBones: 64,
    distance: 490,
    score: 8100,
    isPlayer: false,
    createdAt: 1,
  },
  {
    id: 'rival_2',
    nickname: 'ROOFTOP_REX',
    survivalTimeSec: 218,
    fishBones: 53,
    distance: 420,
    score: 6850,
    isPlayer: false,
    createdAt: 2,
  },
  {
    id: 'rival_3',
    nickname: 'MIDNIGHT',
    survivalTimeSec: 176,
    fishBones: 44,
    distance: 345,
    score: 5650,
    isPlayer: false,
    createdAt: 3,
  },
  {
    id: 'rival_4',
    nickname: 'GINGER_PAW',
    survivalTimeSec: 144,
    fishBones: 36,
    distance: 285,
    score: 4650,
    isPlayer: false,
    createdAt: 4,
  },
  {
    id: 'rival_5',
    nickname: 'TIN_CAN_TOM',
    survivalTimeSec: 115,
    fishBones: 29,
    distance: 230,
    score: 3750,
    isPlayer: false,
    createdAt: 5,
  },
  {
    id: 'rival_6',
    nickname: 'MOCHI',
    survivalTimeSec: 92,
    fishBones: 24,
    distance: 185,
    score: 3050,
    isPlayer: false,
    createdAt: 6,
  },
  {
    id: 'rival_7',
    nickname: 'SCRATCHY',
    survivalTimeSec: 70,
    fishBones: 18,
    distance: 142,
    score: 2320,
    isPlayer: false,
    createdAt: 7,
  },
  {
    id: 'rival_8',
    nickname: 'SOCKS',
    survivalTimeSec: 52,
    fishBones: 13,
    distance: 104,
    score: 1690,
    isPlayer: false,
    createdAt: 8,
  },
  {
    id: 'rival_9',
    nickname: 'PEBBLES',
    survivalTimeSec: 36,
    fishBones: 9,
    distance: 72,
    score: 1170,
    isPlayer: false,
    createdAt: 9,
  },
  {
    id: 'rival_10',
    nickname: 'KIBBLE_KID',
    survivalTimeSec: 22,
    fishBones: 5,
    distance: 45,
    score: 700,
    isPlayer: false,
    createdAt: 10,
  },
];

export function sanitizeNickname(raw: string, allowEmpty = false): string {
  const cleaned = raw
    .replace(/[^A-Za-z0-9 _-]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, MAX_NICKNAME_LENGTH);
  if (!cleaned) {
    return allowEmpty ? '' : DEFAULT_NICKNAME;
  }
  return cleaned;
}

export function formatSurvivalTime(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${rem.toString().padStart(2, '0')}`;
}

export function compareLeaderboardEntries(
  a: EndlessLeaderboardEntry,
  b: EndlessLeaderboardEntry,
  sortBy: LeaderboardSortBy
): number {
  if (sortBy === 'bones') {
    if (b.fishBones !== a.fishBones) return b.fishBones - a.fishBones;
    if (b.survivalTimeSec !== a.survivalTimeSec) return b.survivalTimeSec - a.survivalTimeSec;
    if (b.score !== a.score) return b.score - a.score;
    return a.createdAt - b.createdAt;
  }
  if (b.survivalTimeSec !== a.survivalTimeSec) return b.survivalTimeSec - a.survivalTimeSec;
  if (b.fishBones !== a.fishBones) return b.fishBones - a.fishBones;
  if (b.score !== a.score) return b.score - a.score;
  return a.createdAt - b.createdAt;
}

export function buildRankedLeaderboard(
  playerEntries: ReadonlyArray<EndlessLeaderboardEntry>,
  sortBy: LeaderboardSortBy = 'time'
): RankedLeaderboardEntry[] {
  const combined: EndlessLeaderboardEntry[] = [
    ...SEEDED_RIVAL_ENTRIES,
    ...playerEntries,
  ];
  combined.sort((a, b) => compareLeaderboardEntries(a, b, sortBy));
  return combined.map((entry, idx) => ({
    ...entry,
    rank: idx + 1,
  }));
}

export function trimPlayerEntries(
  entries: ReadonlyArray<EndlessLeaderboardEntry>
): EndlessLeaderboardEntry[] {
  if (entries.length <= MAX_PLAYER_LEADERBOARD_ENTRIES) {
    return [...entries];
  }
  const sorted = [...entries].sort((a, b) => compareLeaderboardEntries(a, b, 'time'));
  return sorted.slice(0, MAX_PLAYER_LEADERBOARD_ENTRIES);
}
