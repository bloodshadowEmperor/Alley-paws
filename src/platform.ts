import { sanitizeNickname, trimPlayerEntries } from './leaderboard';
import { LEVELS } from './levelData';
import {
  CAT_HATS,
  CAT_TRAILS,
  DEFAULT_HAT_ID,
  DEFAULT_TRAIL_ID,
  makeDefaultUpgrades,
} from './market';
import { CAT_SKINS, DEFAULT_SKIN_ID } from './skins';
import { EndlessLeaderboardEntry, MarketUpgrades } from './types';

export interface AlleySaveRecord {
  schemaVersion: number;
  bestBones: number;
  bestTimeSec: number | null;
  muted: boolean;
  bestStarsByLevel: number[];
  starCurrency: number;
  fishBoneCurrency: number;
  ownedSkins: string[];
  equippedSkin: string;
  ownedHats: string[];
  equippedHat: string;
  ownedTrails: string[];
  equippedTrail: string;
  upgrades: MarketUpgrades;
  endlessBestScore: number;
  endlessBestDistance: number;
  endlessBestBones: number;
  endlessBestTimeSec: number;
  playerNickname: string;
  endlessLeaderboard: EndlessLeaderboardEntry[];
  completedDailyDates: string[];
}

function makeDefaultRecord(): AlleySaveRecord {
  return {
    schemaVersion: 5,
    bestBones: 0,
    bestTimeSec: null,
    muted: false,
    bestStarsByLevel: LEVELS.map(() => 0),
    starCurrency: 0,
    fishBoneCurrency: 0,
    ownedSkins: [DEFAULT_SKIN_ID],
    equippedSkin: DEFAULT_SKIN_ID,
    ownedHats: [DEFAULT_HAT_ID],
    equippedHat: DEFAULT_HAT_ID,
    ownedTrails: [DEFAULT_TRAIL_ID, 'none'],
    equippedTrail: DEFAULT_TRAIL_ID,
    upgrades: makeDefaultUpgrades(),
    endlessBestScore: 0,
    endlessBestDistance: 0,
    endlessBestBones: 0,
    endlessBestTimeSec: 0,
    playerNickname: '',
    endlessLeaderboard: [],
    completedDailyDates: [],
  };
}

const STORAGE_KEY = 'alley_paws_records_v1';
const memFallback = new Map<string, unknown>();

function readLocalFallback(): AlleySaveRecord | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as AlleySaveRecord;
  } catch {
    const cached = memFallback.get(STORAGE_KEY);
    return (cached as AlleySaveRecord) ?? null;
  }
}

function writeLocalFallback(val: AlleySaveRecord): void {
  memFallback.set(STORAGE_KEY, val);
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(val));
  } catch {
    // Sandboxed iframe — in-memory fallback already updated.
  }
}

function sanitizeLeaderboardEntries(raw: unknown): EndlessLeaderboardEntry[] {
  if (!Array.isArray(raw)) return [];
  const cleaned: EndlessLeaderboardEntry[] = [];
  for (let i = 0; i < raw.length; i++) {
    const item = raw[i];
    if (!item || typeof item !== 'object') continue;
    const obj = item as Record<string, unknown>;
    const survivalTimeSec =
      typeof obj.survivalTimeSec === 'number' && Number.isFinite(obj.survivalTimeSec)
        ? Math.max(0, Math.round(obj.survivalTimeSec * 10) / 10)
        : 0;
    const fishBones =
      typeof obj.fishBones === 'number' && Number.isFinite(obj.fishBones)
        ? Math.max(0, Math.floor(obj.fishBones))
        : 0;
    const distance =
      typeof obj.distance === 'number' && Number.isFinite(obj.distance)
        ? Math.max(0, Math.floor(obj.distance))
        : 0;
    const score =
      typeof obj.score === 'number' && Number.isFinite(obj.score)
        ? Math.max(0, Math.floor(obj.score))
        : distance * 10 + fishBones * 50;
    const createdAt =
      typeof obj.createdAt === 'number' && Number.isFinite(obj.createdAt)
        ? Math.floor(obj.createdAt)
        : Date.now() + i;
    const id =
      typeof obj.id === 'string' && obj.id.trim().length > 0
        ? obj.id.slice(0, 48)
        : `p_${createdAt}_${i}`;
    const nickname = sanitizeNickname(typeof obj.nickname === 'string' ? obj.nickname : '');

    cleaned.push({
      id,
      nickname,
      survivalTimeSec,
      fishBones,
      distance,
      score,
      isPlayer: true,
      createdAt,
    });
  }
  return trimPlayerEntries(cleaned);
}

function sanitizeRecord(raw: unknown): AlleySaveRecord {
  const def = makeDefaultRecord();
  if (!raw || typeof raw !== 'object') {
    return def;
  }
  const obj = raw as Record<string, unknown>;
  const bestBones =
    typeof obj.bestBones === 'number' && Number.isFinite(obj.bestBones)
      ? Math.max(0, Math.floor(obj.bestBones))
      : 0;
  const bestTimeSec =
    typeof obj.bestTimeSec === 'number' && Number.isFinite(obj.bestTimeSec) && obj.bestTimeSec > 0
      ? obj.bestTimeSec
      : null;
  const muted = typeof obj.muted === 'boolean' ? obj.muted : false;

  const rawStars = Array.isArray(obj.bestStarsByLevel) ? obj.bestStarsByLevel : [];
  const bestStarsByLevel = LEVELS.map((_, idx) => {
    const v = rawStars[idx];
    return typeof v === 'number' && Number.isFinite(v)
      ? Math.max(0, Math.min(3, Math.floor(v)))
      : 0;
  });

  const starCurrency =
    typeof obj.starCurrency === 'number' && Number.isFinite(obj.starCurrency)
      ? Math.max(0, Math.floor(obj.starCurrency))
      : 0;

  const fishBoneCurrency =
    typeof obj.fishBoneCurrency === 'number' && Number.isFinite(obj.fishBoneCurrency)
      ? Math.max(0, Math.floor(obj.fishBoneCurrency))
      : 0;

  const validSkinIds = new Set(CAT_SKINS.map((s) => s.id));
  const rawOwned = Array.isArray(obj.ownedSkins) ? obj.ownedSkins : [];
  const ownedSet = new Set<string>([DEFAULT_SKIN_ID]);
  for (const id of rawOwned) {
    if (typeof id === 'string' && validSkinIds.has(id)) {
      ownedSet.add(id);
    }
  }
  const ownedSkins = Array.from(ownedSet);

  const rawEquipped = typeof obj.equippedSkin === 'string' ? obj.equippedSkin : DEFAULT_SKIN_ID;
  const equippedSkin = ownedSet.has(rawEquipped) ? rawEquipped : DEFAULT_SKIN_ID;

  const validHatIds = new Set(CAT_HATS.map((h) => h.id));
  const rawOwnedHats = Array.isArray(obj.ownedHats) ? obj.ownedHats : [];
  const ownedHatSet = new Set<string>([DEFAULT_HAT_ID]);
  for (const id of rawOwnedHats) {
    if (typeof id === 'string' && validHatIds.has(id)) {
      ownedHatSet.add(id);
    }
  }
  const ownedHats = Array.from(ownedHatSet);
  const rawEquippedHat = typeof obj.equippedHat === 'string' ? obj.equippedHat : DEFAULT_HAT_ID;
  const equippedHat = ownedHatSet.has(rawEquippedHat) ? rawEquippedHat : DEFAULT_HAT_ID;

  const validTrailIds = new Set(CAT_TRAILS.map((t) => t.id));
  const rawOwnedTrails = Array.isArray(obj.ownedTrails) ? obj.ownedTrails : [];
  const ownedTrailSet = new Set<string>([DEFAULT_TRAIL_ID, 'none']);
  for (const id of rawOwnedTrails) {
    if (typeof id === 'string' && validTrailIds.has(id)) {
      ownedTrailSet.add(id);
    }
  }
  const ownedTrails = Array.from(ownedTrailSet);
  const rawSchema =
    typeof obj.schemaVersion === 'number' && Number.isFinite(obj.schemaVersion)
      ? obj.schemaVersion
      : 1;
  const rawEquippedTrail =
    typeof obj.equippedTrail === 'string' ? obj.equippedTrail : DEFAULT_TRAIL_ID;
  const equippedTrail =
    rawSchema < 5 && rawEquippedTrail === 'none'
      ? DEFAULT_TRAIL_ID
      : ownedTrailSet.has(rawEquippedTrail)
        ? rawEquippedTrail
        : DEFAULT_TRAIL_ID;

  const rawUpgrades =
    obj.upgrades && typeof obj.upgrades === 'object'
      ? (obj.upgrades as Record<string, unknown>)
      : {};
  const clampUp = (v: unknown): number =>
    typeof v === 'number' && Number.isFinite(v) ? Math.max(0, Math.min(3, Math.floor(v))) : 0;
  const upgrades: MarketUpgrades = {
    spring_paws: clampUp(rawUpgrades.spring_paws),
    bone_magnet: clampUp(rawUpgrades.bone_magnet),
    velvet_stealth: clampUp(rawUpgrades.velvet_stealth),
    alley_sprint: clampUp(rawUpgrades.alley_sprint),
    golden_luck: clampUp(rawUpgrades.golden_luck),
    air_grace: clampUp(rawUpgrades.air_grace),
  };

  const endlessBestScore =
    typeof obj.endlessBestScore === 'number' && Number.isFinite(obj.endlessBestScore)
      ? Math.max(0, Math.floor(obj.endlessBestScore))
      : 0;
  const endlessBestDistance =
    typeof obj.endlessBestDistance === 'number' && Number.isFinite(obj.endlessBestDistance)
      ? Math.max(0, Math.floor(obj.endlessBestDistance))
      : 0;
  const endlessBestBones =
    typeof obj.endlessBestBones === 'number' && Number.isFinite(obj.endlessBestBones)
      ? Math.max(0, Math.floor(obj.endlessBestBones))
      : 0;
  const endlessBestTimeSec =
    typeof obj.endlessBestTimeSec === 'number' && Number.isFinite(obj.endlessBestTimeSec)
      ? Math.max(0, Math.round(obj.endlessBestTimeSec * 10) / 10)
      : 0;
  const playerNickname = sanitizeNickname(
    typeof obj.playerNickname === 'string' ? obj.playerNickname : '',
    true
  );
  const endlessLeaderboard = sanitizeLeaderboardEntries(obj.endlessLeaderboard);
  const rawDailyDates = Array.isArray(obj.completedDailyDates) ? obj.completedDailyDates : [];
  const dailyDateSet = new Set<string>();
  for (const d of rawDailyDates) {
    if (typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d)) {
      dailyDateSet.add(d);
    }
  }
  const completedDailyDates = Array.from(dailyDateSet).sort().slice(-30);

  return {
    schemaVersion: 5,
    bestBones,
    bestTimeSec,
    muted,
    bestStarsByLevel,
    starCurrency,
    fishBoneCurrency,
    ownedSkins,
    equippedSkin,
    ownedHats,
    equippedHat,
    ownedTrails,
    equippedTrail,
    upgrades,
    endlessBestScore,
    endlessBestDistance,
    endlessBestBones,
    endlessBestTimeSec,
    playerNickname,
    endlessLeaderboard,
    completedDailyDates,
  };
}

export async function loadRecords(): Promise<AlleySaveRecord> {
  const storage = window.pillowfort?.storage;
  if (!storage) {
    return sanitizeRecord(readLocalFallback());
  }
  try {
    const result = await Promise.race([
      storage.get<AlleySaveRecord>(STORAGE_KEY, makeDefaultRecord()),
      new Promise<null>((resolve) => setTimeout(() => resolve(null), 900)),
    ]);
    return sanitizeRecord(result ?? readLocalFallback());
  } catch {
    return sanitizeRecord(readLocalFallback());
  }
}

export async function saveRecords(rec: AlleySaveRecord): Promise<void> {
  const clean = sanitizeRecord(rec);
  writeLocalFallback(clean);
  const storage = window.pillowfort?.storage;
  if (!storage) {
    return;
  }
  try {
    await storage.set(STORAGE_KEY, clean);
  } catch {
    // Fallback already written
  }
}
