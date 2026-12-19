export type GameScreen = 'title' | 'playing' | 'celebrating' | 'gameover' | 'level_complete' | 'victory';

export type GameMode = 'campaign' | 'endless';

export type LevelTheme =
  | 'alley'
  | 'rooftop'
  | 'harbor'
  | 'market'
  | 'subway'
  | 'courtyard'
  | 'construction'
  | 'park'
  | 'volcano'
  | 'amusement_park'
  | 'battlefield'
  | 'ancient_temple'
  | 'ice_cavern';

export type LevelId = string;

export type PlatformKind =
  | 'porch'
  | 'crate'
  | 'trash_can'
  | 'dumpster'
  | 'ac_unit'
  | 'fire_escape'
  | 'fence'
  | 'goal_ledge'
  | 'vent'
  | 'skylight'
  | 'plank'
  | 'water_tower'
  | 'container'
  | 'barrel'
  | 'bollard'
  | 'crane_platform'
  | 'market_stall'
  | 'bench'
  | 'utility_box'
  | 'pillar'
  | 'planter'
  | 'neon_ledge'
  | 'obsidian_block'
  | 'magma_ledge'
  | 'volcano_altar'
  | 'carnival_booth'
  | 'carousel_deck'
  | 'carnival_arch'
  | 'sandbag_wall'
  | 'barricade'
  | 'watchtower'
  | 'temple_block'
  | 'temple_pillar'
  | 'temple_altar'
  | 'ice_block'
  | 'crystal_pillar'
  | 'ice_bridge'
  | 'bounce_pad'
  | 'balance_beam'
  | 'steam_pipe'
  | 'awning'
  | 'stepping_pillar';

export interface MovingPlatformDef {
  axis: 'x' | 'y' | 'z';
  range: number;
  speed: number;
  phase?: number;
}

export interface PlatformDef {
  id: string;
  kind: PlatformKind;
  x: number;
  y: number; // Bottom Y of the platform
  z: number;
  w: number; // Width (X)
  h: number; // Height (Y)
  d: number; // Depth (Z)
  rotY?: number;
  loudness?: number; // Multiplier for landing noise radius
  color?: number; // Optional tint (e.g. shipping container, awning, neon color)
  move?: MovingPlatformDef; // Optional sinusoidal movement
  bouncePower?: number; // Optional jump speed multiplier for bounce_pad (default 1.42)
}

export interface GroundZoneDef {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  y: number;
}

export interface FishBoneDef {
  id: string;
  x: number;
  y: number;
  z: number;
}

export interface DogPatrolDef {
  id: string;
  name: string;
  waypoints: Array<{ x: number; z: number }>;
  patrolSpeed: number;
  chaseSpeed: number;
  visionRange: number;
  hearingRange: number;
  bounds?: { minX: number; maxX: number; minZ: number; maxZ: number };
}

export interface LampDef {
  x: number;
  z: number;
  rotY: number;
  color?: number;
}

export interface LevelDef {
  index: number;
  number: number;
  id: LevelId;
  name: string;
  shortDesc: string;
  theme: LevelTheme;
  skyColor?: number;
  fogColor?: number;
  halfWidth: number;
  startZ: number;
  endZ: number;
  hasSideWalls: boolean;
  fallDeathY: number;
  fallReason: string;
  caughtSurfaceName: string;
  startToast: string;
  completeSubtitle: string;
  playerSpawn: { x: number; y: number; z: number };
  paddedPawsPos: { x: number; y: number; z: number };
  goalBucketPos: { x: number; y: number; z: number };
  groundZones: GroundZoneDef[];
  platforms: PlatformDef[];
  fishBones: FishBoneDef[];
  dogPatrols: DogPatrolDef[];
  lamps: LampDef[];
}

export type CatAccessoryKind =
  | 'none'
  | 'bowtie'
  | 'moon_charm'
  | 'neon_visor'
  | 'lucky_bell';

export interface CatSkinDef {
  id: string;
  name: string;
  tagline: string;
  cost: number;
  furHex: number;
  stripeHex: number;
  bellyHex: number;
  earInHex: number;
  eyeHex: number;
  eyeEmissiveHex: number;
  noseHex: number;
  collarHex: number;
  metalness: number;
  roughness: number;
  accessory: CatAccessoryKind;
  swatchPrimary: string;
  swatchSecondary: string;
  swatchAccent: string;
  swatchEye: string;
}

export interface StarResult {
  stars: 1 | 2 | 3;
  metTime: boolean;
  metBones: boolean;
  elapsedTime: number;
  timeLimit: number;
  bonesCollected: number;
  totalBones: number;
  starsAdded: number;
  nextUnlocked: boolean;
}

export interface PlayerSnapshot {
  x: number;
  y: number;
  z: number;
  vy: number;
  grounded: boolean;
  paddedPaws: boolean;
  onGroundFloor: boolean;
}

export type EndlessShortcutKind = 'rooftop' | 'basement';

export interface EndlessGroundHole {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export interface EndlessShortcutMeta {
  kind: EndlessShortcutKind;
  entryX: number;
  entryZ: number;
  exitX: number;
  exitZ: number;
  tunnelMinX?: number;
  tunnelMaxX?: number;
  tunnelMinZ?: number;
  tunnelMaxZ?: number;
  floorY?: number;
  holes?: EndlessGroundHole[];
}

export interface EndlessSegmentDef {
  index: number;
  zStart: number;
  zEnd: number;
  platforms: PlatformDef[];
  fishBones: FishBoneDef[];
  dogPatrols: DogPatrolDef[];
  lamps: LampDef[];
  shortcut?: EndlessShortcutMeta;
}

export type DailyModifierId =
  | 'hyper_patrols'
  | 'low_gravity'
  | 'golden_rush'
  | 'silent_night'
  | 'speedy_paws';

export type DailyGoalType = 'bones' | 'distance' | 'time';

export interface DailyChallengeDef {
  dateKey: string;
  seed: number;
  id: DailyModifierId;
  title: string;
  tagline: string;
  description: string;
  goalType: DailyGoalType;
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

export interface DailyChallengeStateSnapshot {
  dateKey: string;
  seed: number;
  id: DailyModifierId;
  title: string;
  tagline: string;
  description: string;
  goalType: DailyGoalType;
  goalTarget: number;
  goalLabel: string;
  bonusBones: number;
  accentColor: string;
  active: boolean;
  claimedToday: boolean;
  goalMetThisRun: boolean;
  bonusAwardedThisRun: boolean;
  progressLabel: string;
}

export type LeaderboardSortBy = 'time' | 'bones';

export interface EndlessLeaderboardEntry {
  id: string;
  nickname: string;
  survivalTimeSec: number;
  fishBones: number;
  distance: number;
  score: number;
  isPlayer: boolean;
  createdAt: number;
}

export interface RankedLeaderboardEntry extends EndlessLeaderboardEntry {
  rank: number;
}

export type MarketUpgradeId =
  | 'spring_paws'
  | 'bone_magnet'
  | 'velvet_stealth'
  | 'alley_sprint'
  | 'golden_luck'
  | 'air_grace';

export interface MarketUpgrades {
  spring_paws: number;
  bone_magnet: number;
  velvet_stealth: number;
  alley_sprint: number;
  golden_luck: number;
  air_grace: number;
}

export interface CatHatDef {
  id: string;
  name: string;
  tagline: string;
  cost: number;
  swatchPrimary: string;
  swatchSecondary: string;
  swatchAccent: string;
}

export interface CatTrailDef {
  id: string;
  name: string;
  tagline: string;
  cost: number;
  colors: string[];
}

export interface MarketUpgradeDef {
  id: MarketUpgradeId;
  name: string;
  tagline: string;
  costs: [number, number, number];
  levelDescriptions: [string, string, string];
  accentColor: string;
}

export interface GameState {
  screen: GameScreen;
  mode: GameMode;
  levelIndex: number;
  levelNumber: number;
  levelName: string;
  totalLevels: number;
  completedLevelsCount: number;
  score: number;
  bonesCollected: number;
  totalBones: number;
  runTotalBones: number;
  runTotalPossibleBones: number;
  lives: number;
  paddedPaws: boolean;
  paddedPawsCost: number;
  elapsedTime: number;
  timeLimit: number;
  bestBones: number;
  starCurrency: number;
  fishBoneCurrency: number;
  bestStarsByLevel: number[];
  unlockedLevels: boolean[];
  ownedSkins: string[];
  equippedSkin: string;
  ownedHats: string[];
  equippedHat: string;
  ownedTrails: string[];
  equippedTrail: string;
  upgrades: MarketUpgrades;
  lastStarResult: StarResult | null;
  alertedDogs: number;
  endlessDistance: number;
  endlessScore: number;
  endlessBestScore: number;
  endlessBestDistance: number;
  endlessBestBones: number;
  endlessBestTimeSec: number;
  endlessNewBest: boolean;
  endlessRunSubmitted: boolean;
  endlessLastSubmittedId: string | null;
  endlessSegmentsActive: number;
  dailyChallenge: DailyChallengeStateSnapshot;
  playerNickname: string;
  endlessLeaderboard: EndlessLeaderboardEntry[];
  player: PlayerSnapshot;
  camera?: {
    yaw: number;
    pitch: number;
    dist: number;
    occluded: boolean;
  };
  performance?: {
    mobileMode: boolean;
    pixelRatio: number;
    shadowMapSize: number;
    avgFps: number;
  };
  crazyGames?: {
    available: boolean;
    initialized: boolean;
    environment: string;
    loadingActive: boolean;
    gameplayActive: boolean;
    muteAudio: boolean;
  };
}

export interface GameHandle {
  state: GameState;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  start(): void;
  startEndless(): void;
  startDailyChallenge?(dateKeyOverride?: string): void;
  retry(): void;
  selectLevel(index: number): void;
  previewLevel?(index: number): void;
  nextLevel(): void;
  teleportTo(x: number, y: number, z: number): void;
  teleportToGoal(): void;
  collectNearestBone(): boolean;
  collectAllBones(): void;
  grantPaddedPaws(): void;
  buySkin(skinId: string): boolean;
  equipSkin(skinId: string): boolean;
  buyHat?(hatId: string): boolean;
  equipHat?(hatId: string): boolean;
  buyTrail?(trailId: string): boolean;
  equipTrail?(trailId: string): boolean;
  buyUpgrade?(upgradeId: MarketUpgradeId): boolean;
  addStars(amount: number): void;
  addFishBones?(amount: number): void;
  setElapsedTime(seconds: number): void;
  setLevelStars?(index: number, stars: number): void;
  setTouchMove?(x: number, y: number): void;
  triggerTouchJump?(): void;
  submitEndlessScore?(nickname?: string): EndlessLeaderboardEntry | null;
  setPlayerNickname?(nickname: string): string;
  triggerEndlessGameOver?(reason?: string): void;
}

declare global {
  interface Window {
    game?: GameHandle;
    pillowfort?: {
      storage?: {
        get<T = unknown>(key: string, defaultValue?: T): Promise<T | null>;
        set<T>(key: string, value: T): Promise<T>;
        delete(key: string): Promise<void>;
        onAutoSave?(
          cb: (reason: string) => Record<string, unknown> | unknown | void,
          options?: { intervalMs?: number; key?: string }
        ): () => void;
      };
      gamepad?: {
        setControls(
          controls: {
            dpad?: true | 'arrows' | 'wasd';
            a?: true | string | { label: string; key: string };
            b?: true | string | { label: string; key: string };
            x?: true | string | { label: string; key: string };
            y?: true | string | { label: string; key: string };
            look?: (dx: number, dy: number) => void;
            zoom?: true;
          } | null
        ): void;
      };
    };
  }
}
