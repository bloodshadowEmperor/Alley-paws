import * as THREE from 'three';
import { AudioManager } from './audio';
import { crazyGames } from './crazygames';
import {
  formatDailyProgress,
  getDailyChallengeForDate,
  getDailyChallengeForDateKey,
} from './daily';
import {
  createSeededRng,
  ENDLESS_AHEAD_SEGMENTS,
  ENDLESS_HALF_WIDTH,
  ENDLESS_RECYCLE_BEHIND,
  ENDLESS_SEGMENT_LENGTH,
  ENDLESS_SPAWN,
  ENDLESS_START_Z,
  generateEndlessSegment,
} from './endless';
import { buildRankedLeaderboard, sanitizeNickname, trimPlayerEntries } from './leaderboard';
import { LEVELS, PADDED_PAWS_COST, THREE_STAR_TIME_LIMIT, TOTAL_ALL_BONES } from './levelData';
import {
  CAT_HATS,
  CAT_TRAILS,
  DEFAULT_HAT_ID,
  DEFAULT_TRAIL_ID,
  getAirControlMultiplier,
  getBonusBoneChance,
  getBounceMultiplier,
  getHatById,
  getJumpMultiplier,
  getMagnetRadius,
  getNoiseMultiplier,
  getPaddedPawsUnlockCost,
  getSpeedMultiplier,
  getTrailById,
  getUpgradeById,
  makeDefaultUpgrades,
} from './market';
import { AlleySaveRecord, loadRecords, saveRecords } from './platform';
import { CAT_SKINS, DEFAULT_SKIN_ID, getSkinById } from './skins';
import {
  DailyChallengeDef,
  EndlessLeaderboardEntry,
  GameHandle,
  GameMode,
  GameScreen,
  GameState,
  LevelDef,
  MarketUpgradeId,
  StarResult,
} from './types';
import { AlleyWorld, DogEntity, RuntimePlatform } from './world';

const FIXED_DT = 1 / 60;
const GRAVITY = 24.0;
const JUMP_SPEED = 10.6;
const MOVE_SPEED = 6.6;
const CAT_RADIUS = 0.32;
const CAT_HEIGHT = 0.72;
const COYOTE_TIME = 0.15;
const JUMP_BUFFER_TIME = 0.15;
const DEFAULT_CAM_DIST = 6.2;
const MIN_CAM_DIST = 1.65;
const DEFAULT_CAM_PITCH = 0.34;
const CAM_WALL_PAD = 0.55;
const CAM_PLATFORM_PAD = 0.28;

function wrapAngle(rad: number): number {
  let a = rad;
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

function raySegmentAABBHit(
  ox: number,
  oy: number,
  oz: number,
  dx: number,
  dy: number,
  dz: number,
  minX: number,
  minY: number,
  minZ: number,
  maxX: number,
  maxY: number,
  maxZ: number
): number | null {
  let tMin = 0;
  let tMax = 1;

  if (Math.abs(dx) < 1e-6) {
    if (ox < minX || ox > maxX) return null;
  } else {
    const inv = 1 / dx;
    let t1 = (minX - ox) * inv;
    let t2 = (maxX - ox) * inv;
    if (t1 > t2) {
      const tmp = t1;
      t1 = t2;
      t2 = tmp;
    }
    tMin = Math.max(tMin, t1);
    tMax = Math.min(tMax, t2);
    if (tMin > tMax) return null;
  }

  if (Math.abs(dy) < 1e-6) {
    if (oy < minY || oy > maxY) return null;
  } else {
    const inv = 1 / dy;
    let t1 = (minY - oy) * inv;
    let t2 = (maxY - oy) * inv;
    if (t1 > t2) {
      const tmp = t1;
      t1 = t2;
      t2 = tmp;
    }
    tMin = Math.max(tMin, t1);
    tMax = Math.min(tMax, t2);
    if (tMin > tMax) return null;
  }

  if (Math.abs(dz) < 1e-6) {
    if (oz < minZ || oz > maxZ) return null;
  } else {
    const inv = 1 / dz;
    let t1 = (minZ - oz) * inv;
    let t2 = (maxZ - oz) * inv;
    if (t1 > t2) {
      const tmp = t1;
      t1 = t2;
      t2 = tmp;
    }
    tMin = Math.max(tMin, t1);
    tMax = Math.min(tMax, t2);
    if (tMin > tMax) return null;
  }

  return tMin > 0.001 ? tMin : null;
}

function detectMobileDevice(): boolean {
  if (typeof window === 'undefined') return false;
  const coarse = window.matchMedia?.('(pointer: coarse)').matches ?? false;
  const touchPoints = typeof navigator !== 'undefined' && (navigator.maxTouchPoints ?? 0) > 0;
  const uaMobile =
    typeof navigator !== 'undefined' &&
    /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
  const smallViewport = Math.min(window.innerWidth, window.innerHeight) <= 768 && touchPoints;
  return coarse || uaMobile || smallViewport;
}

export interface UICallbacks {
  onStateChange(state: GameState): void;
  onToast(text: string, variant?: 'gold' | 'alert' | 'mint'): void;
  onCaught(reason: string): void;
  onLevelComplete(level: LevelDef, result: StarResult): void;
  onVictory(result: StarResult): void;
  onMuteChange?(muted: boolean): void;
}

export class AlleyPawsGame {
  private canvas: HTMLCanvasElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private world: AlleyWorld;
  private audio: AudioManager;
  private ui: UICallbacks;

  private timer = new THREE.Timer();
  private accumulator = 0;
  private rafId = 0;
  private paused = false;
  private ready = false;
  private disposed = false;

  // Mobile & adaptive performance state
  private mobileMode = false;
  private pixelRatioCap = 2;
  private fpsAccumTime = 0;
  private fpsFrameCount = 0;
  private avgFps = 60;
  private lowFpsStrikes = 0;
  private unsubCrazyGamesSettings: (() => void) | null = null;

  // Level & progression state
  private currentLevelIndex = 0;
  private currentLevel: LevelDef = LEVELS[0];
  private levelBonesRecord: number[] = LEVELS.map(() => 0);
  private lastStarResult: StarResult | null = null;
  private lastHudSecond = -1;

  // Game state
  private screen: GameScreen = 'title';
  private mode: GameMode = 'campaign';
  private bonesCollected = 0;
  private paddedPaws = false;
  private elapsedTime = 0;
  private totalAnimTime = 0;
  private records: AlleySaveRecord = {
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
  private trailSpawnAccum = 0;
  private pawPrintAccum = 0;
  private pawSide: -1 | 1 = 1;

  // Endless mode & Daily Challenge state
  private endlessRng: () => number = createSeededRng(1337);
  private endlessNextSegIndex = 0;
  private endlessActiveSegments: Array<{
    index: number;
    zStart: number;
    zEnd: number;
    shortcutKind?: 'rooftop' | 'basement';
  }> = [];
  private endlessLastArchetype = -1;
  private endlessMinZ = ENDLESS_SPAWN.z;
  private endlessDistance = 0;
  private endlessScore = 0;
  private endlessNewBest = false;
  private endlessRunSubmitted = false;
  private endlessLastSubmittedId: string | null = null;
  private endlessBackLimitZ = ENDLESS_START_Z;
  private todayDailyChallenge: DailyChallengeDef = getDailyChallengeForDate();
  private activeDailyChallenge: DailyChallengeDef | null = null;
  private dailyGoalMetThisRun = false;
  private dailyBonusAwardedThisRun = false;
  private announcedShortcutSegments = new Set<number>();

  // Player physics state
  private px = LEVELS[0].playerSpawn.x;
  private py = LEVELS[0].playerSpawn.y;
  private pz = LEVELS[0].playerSpawn.z;
  private vx = 0;
  private vy = 0;
  private vz = 0;
  private catYaw = 0;
  private grounded = true;
  private coyoteTimer = 0;
  private jumpBufferTimer = 0;
  private squashTimer = 0;
  private runCycle = 0;
  private prevGrounded = true;
  private fallStartY = LEVELS[0].playerSpawn.y;
  private standingPlatform: RuntimePlatform | null = null;
  private celebrationTimer = 0;
  private celebrationBurstStage = 0;
  private pendingWinScreen: 'level_complete' | 'victory' = 'level_complete';

  // Third-person camera orbit & spring-arm state
  private camYaw = 0;
  private camPitch = DEFAULT_CAM_PITCH;
  private camDist = DEFAULT_CAM_DIST;
  private camOccluded = false;
  private manualCameraCooldown = 0;
  private recenterActive = false;
  private camPos = new THREE.Vector3(0, 4.2, 8.0);
  private camTarget = new THREE.Vector3(0, 1.3, 0);
  private tmpCamGoal = new THREE.Vector3();
  private tmpTargetGoal = new THREE.Vector3();
  private isDragging = false;
  private activeCameraPointerId: number | null = null;
  private lastPointerX = 0;
  private lastPointerY = 0;

  // Input state (PC keyboard + mobile virtual joystick & jump)
  private keys = new Set<string>();
  private jumpPressedThisFrame = false;
  private touchMoveX = 0;
  private touchMoveZ = 0;

  constructor(canvas: HTMLCanvasElement, ui: UICallbacks) {
    this.canvas = canvas;
    this.ui = ui;

    this.mobileMode = detectMobileDevice();
    this.pixelRatioCap = this.mobileMode ? 1.5 : 2;
    const dpr = window.devicePixelRatio || 1;

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: !this.mobileMode || dpr < 1.5,
      powerPreference: 'high-performance',
    });
    this.applyPixelRatio();
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(56, 16 / 9, 0.15, 220);
    this.world = new AlleyWorld(this.scene, this.mobileMode);
    this.audio = new AudioManager(false);

    this.handleResize();
    this.bindEvents();
    this.registerWindowHandle();
  }

  private applyPixelRatio(): void {
    const dpr = window.devicePixelRatio || 1;
    this.renderer.setPixelRatio(Math.min(dpr, this.pixelRatioCap));
  }

  public async init(): Promise<void> {
    crazyGames.loadingStart();

    void loadRecords().then((rec) => {
      this.records = rec;
      this.audio.setMuted(rec.muted);
      this.ui.onMuteChange?.(this.audio.isMuted());
      if (this.world.cat) {
        this.world.applyCatSkin(this.records.equippedSkin);
        this.world.applyCatHat(this.records.equippedHat);
      }
      if (this.ready) this.emitState();
    });

    await Promise.all([this.world.loadAssets(), crazyGames.init()]);

    this.audio.setSdkMuted(crazyGames.isAudioMuted());
    this.unsubCrazyGamesSettings = crazyGames.onSettingsChange((settings) => {
      if (typeof settings.muteAudio === 'boolean') {
        this.audio.setSdkMuted(settings.muteAudio);
        this.ui.onMuteChange?.(this.audio.isMuted());
        if (this.ready) this.emitState();
      }
    });
    this.ui.onMuteChange?.(this.audio.isMuted());

    this.world.applyCatSkin(this.records.equippedSkin);
    this.world.applyCatHat(this.records.equippedHat);
    this.world.loadLevel(this.currentLevel);
    this.resetRunState();
    this.ready = true;
    crazyGames.loadingStop();
    this.emitState();

    this.timer.connect(document);
    this.timer.reset();
    this.loop(performance.now());
  }

  public isReady(): boolean {
    return this.ready;
  }

  public isMuted(): boolean {
    return this.audio.isMuted();
  }

  public toggleMute(): boolean {
    this.audio.unlock();
    const next = !this.audio.isMuted();
    this.audio.setMuted(next);
    this.records.muted = next;
    void saveRecords(this.records);
    if (!this.audio.isMuted()) this.audio.play('ui_click', 0.55);
    return this.audio.isMuted();
  }

  public isLevelUnlocked(index: number): boolean {
    if (index <= 0) return true;
    return (this.records.bestStarsByLevel[index - 1] ?? 0) >= 3;
  }

  public getCompletedLevelsCount(): number {
    let count = 0;
    for (let i = 0; i < LEVELS.length; i++) {
      if ((this.records.bestStarsByLevel[i] ?? 0) >= 1) count++;
    }
    return count;
  }

  public hasCompletedAllLevels(): boolean {
    return this.getCompletedLevelsCount() >= LEVELS.length;
  }

  public setPaused(paused: boolean): void {
    this.paused = paused;
    if (!paused) {
      this.timer.reset();
      if (this.screen === 'playing' && !document.hidden) {
        crazyGames.gameplayStart();
      }
    } else {
      this.touchMoveX = 0;
      this.touchMoveZ = 0;
      if (this.screen === 'playing') {
        crazyGames.gameplayStop();
      }
    }
  }

  public setTouchMove(x: number, z: number): void {
    this.touchMoveX = THREE.MathUtils.clamp(x, -1, 1);
    this.touchMoveZ = THREE.MathUtils.clamp(z, -1, 1);
  }

  public triggerTouchJump(): void {
    this.audio.unlock();
    if (this.screen === 'playing' && !this.paused) {
      this.jumpPressedThisFrame = true;
    }
  }

  public buySkin(skinId: string): boolean {
    const skin = CAT_SKINS.find((s) => s.id === skinId);
    if (!skin) return false;
    if (this.records.ownedSkins.includes(skin.id)) {
      return this.equipSkin(skin.id);
    }
    if (this.records.starCurrency < skin.cost) {
      this.audio.play('ui_click', 0.4);
      this.ui.onToast(`Requires ${skin.cost}★ total to unlock ${skin.name}!`, 'alert');
      return false;
    }
    this.audio.unlock();
    this.records.ownedSkins = [...this.records.ownedSkins, skin.id];
    this.records.equippedSkin = skin.id;
    this.world.applyCatSkin(skin.id);
    this.world.spawnGoldenSparkles(this.px, this.py + 0.5, this.pz, 24);
    this.audio.play('upgrade_paws', 0.8, 0.0);
    void saveRecords(this.records);
    this.emitState();
    this.ui.onToast(`Unlocked & equipped ${skin.name}! (Stars kept!)`, 'mint');
    return true;
  }

  public equipSkin(skinId: string): boolean {
    if (!this.records.ownedSkins.includes(skinId)) return false;
    const skin = getSkinById(skinId);
    this.audio.unlock();
    this.records.equippedSkin = skin.id;
    this.world.applyCatSkin(skin.id);
    this.audio.play('ui_click', 0.6);
    void saveRecords(this.records);
    this.emitState();
    this.ui.onToast(`Equipped ${skin.name}!`, 'gold');
    return true;
  }

  public buyHat(hatId: string): boolean {
    const hat = CAT_HATS.find((h) => h.id === hatId);
    if (!hat) return false;
    if (this.records.ownedHats.includes(hat.id)) {
      return this.equipHat(hat.id);
    }
    if (this.records.fishBoneCurrency < hat.cost) {
      this.audio.play('ui_click', 0.4);
      this.ui.onToast(`Need ${hat.cost} Fish Bones to buy ${hat.name}!`, 'alert');
      return false;
    }
    this.audio.unlock();
    this.records.fishBoneCurrency -= hat.cost;
    this.records.ownedHats = [...this.records.ownedHats, hat.id];
    this.records.equippedHat = hat.id;
    this.world.applyCatHat(hat.id);
    this.world.spawnGoldenSparkles(this.px, this.py + 0.6, this.pz, 18);
    this.audio.play('upgrade_paws', 0.78, 0.05);
    void saveRecords(this.records);
    this.emitState();
    this.ui.onToast(`Bought & equipped ${hat.name}!`, 'mint');
    return true;
  }

  public equipHat(hatId: string): boolean {
    if (!this.records.ownedHats.includes(hatId)) return false;
    const hat = getHatById(hatId);
    this.audio.unlock();
    this.records.equippedHat = hat.id;
    this.world.applyCatHat(hat.id);
    this.audio.play('ui_click', 0.55);
    void saveRecords(this.records);
    this.emitState();
    this.ui.onToast(hat.id === DEFAULT_HAT_ID ? 'Removed hat!' : `Equipped ${hat.name}!`, 'gold');
    return true;
  }

  public buyTrail(trailId: string): boolean {
    const trail = CAT_TRAILS.find((t) => t.id === trailId);
    if (!trail) return false;
    if (this.records.ownedTrails.includes(trail.id)) {
      return this.equipTrail(trail.id);
    }
    if (this.records.fishBoneCurrency < trail.cost) {
      this.audio.play('ui_click', 0.4);
      this.ui.onToast(`Need ${trail.cost} Fish Bones to buy ${trail.name}!`, 'alert');
      return false;
    }
    this.audio.unlock();
    this.records.fishBoneCurrency -= trail.cost;
    this.records.ownedTrails = [...this.records.ownedTrails, trail.id];
    this.records.equippedTrail = trail.id;
    this.world.spawnGoldenSparkles(this.px, this.py + 0.4, this.pz, 18);
    this.audio.play('upgrade_paws', 0.78, 0.05);
    void saveRecords(this.records);
    this.emitState();
    this.ui.onToast(`Unlocked & equipped ${trail.name} trail!`, 'mint');
    return true;
  }

  public equipTrail(trailId: string): boolean {
    if (!this.records.ownedTrails.includes(trailId)) return false;
    const trail = getTrailById(trailId);
    this.audio.unlock();
    this.records.equippedTrail = trail.id;
    this.audio.play('ui_click', 0.55);
    void saveRecords(this.records);
    this.emitState();
    this.ui.onToast(
      trail.id === 'none' ? 'Trail turned off!' : `Equipped ${trail.name} trail!`,
      'gold'
    );
    return true;
  }

  public buyUpgrade(upgradeId: MarketUpgradeId): boolean {
    const def = getUpgradeById(upgradeId);
    if (!def) return false;
    const curLevel = this.records.upgrades[upgradeId] ?? 0;
    if (curLevel >= 3) {
      this.audio.play('ui_click', 0.4);
      this.ui.onToast(`${def.name} is already MAX level!`, 'gold');
      return false;
    }
    const cost = def.costs[curLevel];
    if (this.records.fishBoneCurrency < cost) {
      this.audio.play('ui_click', 0.4);
      this.ui.onToast(`Need ${cost} Fish Bones for ${def.name} Lv ${curLevel + 1}!`, 'alert');
      return false;
    }
    this.audio.unlock();
    this.records.fishBoneCurrency -= cost;
    this.records.upgrades = {
      ...this.records.upgrades,
      [upgradeId]: curLevel + 1,
    };
    if (upgradeId === 'velvet_stealth' && curLevel + 1 >= 3 && !this.paddedPaws) {
      this.paddedPaws = true;
      if (this.world.cat) {
        this.world.cat.pawsAura.visible = true;
      }
    }
    this.world.spawnGoldenSparkles(this.px, this.py + 0.5, this.pz, 22);
    this.audio.play('upgrade_paws', 0.82, 0.08);
    void saveRecords(this.records);
    this.emitState();
    this.ui.onToast(
      `${def.name} upgraded to Lv ${curLevel + 1}! (${def.levelDescriptions[curLevel]})`,
      'mint'
    );
    return true;
  }

  public selectLevel(index: number, startImmediately = false): void {
    if (!this.ready) return;
    const clamped = Math.max(0, Math.min(LEVELS.length - 1, Math.floor(index)));
    if (!this.isLevelUnlocked(clamped)) {
      this.audio.play('ui_click', 0.4);
      const prevLvl = LEVELS[clamped - 1];
      this.ui.onToast(
        `Locked! Get 3★ on Level ${prevLvl.number} (${prevLvl.name}) to unlock.`,
        'alert'
      );
      return;
    }

    this.mode = 'campaign';
    this.activeDailyChallenge = null;
    this.currentLevelIndex = clamped;
    this.currentLevel = LEVELS[clamped];
    this.world.loadLevel(this.currentLevel);
    this.resetRunState();

    if (startImmediately) {
      this.audio.unlock();
      this.audio.play('ui_click', 0.6);
      this.screen = 'playing';
      this.paused = false;
      this.canvas.focus();
      crazyGames.gameplayStart();
      this.emitState();
      this.ui.onToast(this.currentLevel.startToast, 'gold');
    } else {
      this.audio.play('ui_click', 0.5);
      this.emitState();
    }
  }

  public startGame(): void {
    if (!this.ready) return;
    const wasEndless = this.mode === 'endless';
    this.mode = 'campaign';
    this.activeDailyChallenge = null;
    if (!this.isLevelUnlocked(this.currentLevelIndex)) {
      this.currentLevelIndex = 0;
      this.currentLevel = LEVELS[0];
      this.world.loadLevel(this.currentLevel);
    } else if (wasEndless) {
      this.world.loadLevel(this.currentLevel);
    }
    this.audio.unlock();
    this.audio.play('ui_click', 0.6);
    if (this.currentLevelIndex === 0) {
      this.levelBonesRecord = LEVELS.map(() => 0);
    }
    this.resetRunState();
    this.screen = 'playing';
    this.paused = false;
    this.canvas.focus();
    crazyGames.gameplayStart();
    this.emitState();
    this.ui.onToast(this.currentLevel.startToast, 'gold');
  }

  public startEndlessMode(): void {
    if (!this.ready) return;
    this.audio.unlock();
    this.audio.play('ui_click', 0.6);
    this.activeDailyChallenge = null;
    this.dailyGoalMetThisRun = false;
    this.dailyBonusAwardedThisRun = false;
    this.announcedShortcutSegments.clear();
    const seed = (Date.now() ^ Math.floor(Math.random() * 0x7fffffff)) >>> 0;
    this.beginEndlessRun(seed, null);
    this.ui.onToast('Endless Alley! Watch for glowing rooftop & basement shortcuts!', 'mint');
  }

  public startDailyChallenge(dateKeyOverride?: string): void {
    if (!this.ready) return;
    this.audio.unlock();
    this.audio.play('ui_click', 0.6);
    const daily = dateKeyOverride
      ? getDailyChallengeForDateKey(dateKeyOverride)
      : getDailyChallengeForDate();
    this.todayDailyChallenge = daily;
    this.activeDailyChallenge = daily;
    this.dailyGoalMetThisRun = false;
    this.dailyBonusAwardedThisRun = false;
    this.announcedShortcutSegments.clear();
    this.beginEndlessRun(daily.seed, daily);
    this.ui.onToast(`Daily Challenge: ${daily.title} — ${daily.goalLabel}!`, 'gold');
  }

  private beginEndlessRun(seed: number, daily: DailyChallengeDef | null): void {
    this.mode = 'endless';
    this.endlessRng = createSeededRng(seed);
    this.endlessNextSegIndex = 0;
    this.endlessActiveSegments = [];
    this.endlessLastArchetype = -1;
    this.endlessMinZ = ENDLESS_SPAWN.z;
    this.endlessDistance = 0;
    this.endlessScore = 0;
    this.endlessNewBest = false;
    this.endlessRunSubmitted = false;
    this.endlessLastSubmittedId = null;
    this.endlessBackLimitZ = ENDLESS_START_Z;

    this.world.initEndlessMode(ENDLESS_HALF_WIDTH, ENDLESS_START_Z, daily?.fogDensityMult ?? 1.0);
    for (let i = 0; i <= ENDLESS_AHEAD_SEGMENTS; i++) {
      this.spawnNextEndlessSegment();
    }
    this.world.updateEndlessEnvironment(ENDLESS_SPAWN.z, 0, this.totalAnimTime);

    this.resetRunState();
    this.screen = 'playing';
    this.paused = false;
    this.canvas.focus();
    crazyGames.gameplayStart();
    this.emitState();
  }

  public setPlayerNickname(rawNickname: string): string {
    const clean = sanitizeNickname(rawNickname);
    this.records.playerNickname = clean;
    this.audio.play('ui_click', 0.5);
    void saveRecords(this.records);
    this.emitState();
    this.ui.onToast(`Arcade tag saved as ${clean}!`, 'mint');
    return clean;
  }

  public submitEndlessScore(rawNickname?: string): EndlessLeaderboardEntry | null {
    if (this.mode !== 'endless' || this.screen !== 'gameover' || this.endlessRunSubmitted) {
      return null;
    }
    const cleanName = sanitizeNickname(
      rawNickname !== undefined ? rawNickname : this.records.playerNickname
    );
    this.records.playerNickname = cleanName;

    const survivalTimeSec = Math.max(0, Math.round(this.elapsedTime * 10) / 10);
    const fishBones = Math.max(0, Math.floor(this.bonesCollected));
    const distance = Math.max(0, Math.floor(this.endlessDistance));
    const score = Math.max(0, Math.floor(this.endlessScore));
    const now = Date.now();

    const entry: EndlessLeaderboardEntry = {
      id: `p_${now}_${Math.floor(Math.random() * 10000)}`,
      nickname: cleanName,
      survivalTimeSec,
      fishBones,
      distance,
      score,
      isPlayer: true,
      createdAt: now,
    };

    this.records.endlessLeaderboard = trimPlayerEntries([
      ...this.records.endlessLeaderboard,
      entry,
    ]);
    this.endlessRunSubmitted = true;
    this.endlessLastSubmittedId = entry.id;

    this.audio.unlock();
    this.audio.play('upgrade_paws', 0.72, 0.05);
    void saveRecords(this.records);

    const ranked = buildRankedLeaderboard(this.records.endlessLeaderboard, 'time');
    const match = ranked.find((r) => r.id === entry.id);
    const rankStr = match ? `#${match.rank}` : 'on the board';
    this.ui.onToast(`Score submitted! ${cleanName} ranked ${rankStr}!`, 'mint');
    this.emitState();
    return entry;
  }

  private spawnNextEndlessSegment(): void {
    const { segment, archetype } = generateEndlessSegment(
      this.endlessNextSegIndex,
      this.endlessRng,
      this.endlessLastArchetype,
      { dailyChallenge: this.activeDailyChallenge }
    );
    this.endlessLastArchetype = archetype;
    this.world.appendEndlessSegment(segment);
    this.endlessActiveSegments.push({
      index: segment.index,
      zStart: segment.zStart,
      zEnd: segment.zEnd,
      shortcutKind: segment.shortcut?.kind,
    });
    this.endlessNextSegIndex++;
  }

  private updateEndlessStreaming(): void {
    // Generate segments ahead so the alley stretches smoothly into the twilight fog
    const targetFrontZ = this.pz - ENDLESS_AHEAD_SEGMENTS * ENDLESS_SEGMENT_LENGTH;
    while (
      this.endlessActiveSegments.length === 0 ||
      this.endlessActiveSegments[this.endlessActiveSegments.length - 1].zEnd > targetFrontZ
    ) {
      this.spawnNextEndlessSegment();
    }

    // Recycle segments far behind the player to keep performance smooth
    while (
      this.endlessActiveSegments.length > 2 &&
      this.endlessActiveSegments[0].zEnd > this.pz + ENDLESS_RECYCLE_BEHIND
    ) {
      const oldest = this.endlessActiveSegments.shift()!;
      this.world.removeEndlessSegment(oldest.index);
    }

    if (this.endlessActiveSegments.length > 0) {
      this.endlessBackLimitZ = this.endlessActiveSegments[0].zStart;
    }
  }

  public retryGame(): void {
    if (this.mode === 'endless') {
      if (this.activeDailyChallenge) {
        this.startDailyChallenge(this.activeDailyChallenge.dateKey);
      } else {
        this.startEndlessMode();
      }
      return;
    }
    this.startGame();
  }

  public playAgainFromStart(): void {
    this.levelBonesRecord = LEVELS.map(() => 0);
    this.selectLevel(0, true);
  }

  public nextLevel(): void {
    if (!this.ready) return;
    if (this.currentLevelIndex < LEVELS.length - 1) {
      const nextIdx = this.currentLevelIndex + 1;
      if (!this.isLevelUnlocked(nextIdx)) {
        this.audio.play('ui_click', 0.4);
        this.ui.onToast(
          `Get 3★ on ${this.currentLevel.name} (all bones in 1:30) to unlock Level ${nextIdx + 1}!`,
          'alert'
        );
        return;
      }
      this.selectLevel(nextIdx, true);
    } else {
      this.playAgainFromStart();
    }
  }

  public returnToMenu(): void {
    if (!this.ready) return;
    crazyGames.gameplayStop();
    this.audio.stopRunAudio();
    this.audio.play('ui_click', 0.5);
    const wasEndless = this.mode === 'endless';
    this.mode = 'campaign';
    this.activeDailyChallenge = null;
    this.todayDailyChallenge = getDailyChallengeForDate();
    this.dailyGoalMetThisRun = false;
    this.dailyBonusAwardedThisRun = false;
    this.announcedShortcutSegments.clear();
    this.endlessDistance = 0;
    this.endlessScore = 0;
    this.endlessNewBest = false;
    this.endlessRunSubmitted = false;
    this.endlessLastSubmittedId = null;
    this.lastStarResult = null;
    this.screen = 'title';
    this.paused = false;
    this.accumulator = 0;
    this.timer.reset();
    this.keys.clear();
    this.jumpPressedThisFrame = false;
    this.touchMoveX = 0;
    this.touchMoveZ = 0;
    if (wasEndless) {
      this.world.loadLevel(this.currentLevel);
    }
    this.resetRunState();
    this.emitState();
  }

  public tryUnlockPaddedPawsWithBones(): boolean {
    if (this.screen !== 'playing' || this.paddedPaws) return false;
    const cost = getPaddedPawsUnlockCost(this.records.upgrades.velvet_stealth, PADDED_PAWS_COST);
    if (this.bonesCollected < cost) return false;
    this.grantPaddedPaws('Padded Paws unlocked! Landings are now silent.');
    return true;
  }

  public grantPaddedPaws(toastMsg = 'Padded Paws! Silent landings unlocked!'): void {
    if (this.paddedPaws) return;
    this.paddedPaws = true;
    if (this.world.paddedPawsPickup) {
      this.world.paddedPawsPickup.visible = false;
    }
    if (this.world.cat) {
      this.world.cat.pawsAura.visible = true;
    }
    this.audio.play('upgrade_paws', 0.78, 0.0);
    this.world.spawnVelvetPuff(this.px, this.py + 0.3, this.pz);
    this.ui.onToast(toastMsg, 'mint');
    this.emitState();
  }

  private resetRunState(): void {
    const spawn = this.mode === 'endless' ? ENDLESS_SPAWN : this.currentLevel.playerSpawn;
    this.bonesCollected = 0;
    this.paddedPaws =
      this.records.upgrades.velvet_stealth >= 3 ||
      Boolean(this.activeDailyChallenge?.startWithPaddedPaws);
    this.elapsedTime = 0;
    this.lastHudSecond = 0;
    this.trailSpawnAccum = 0;
    this.touchMoveX = 0;
    this.touchMoveZ = 0;
    this.isDragging = false;
    this.activeCameraPointerId = null;

    this.px = spawn.x;
    this.py = spawn.y;
    this.pz = spawn.z;
    this.vx = 0;
    this.vy = 0;
    this.vz = 0;
    this.catYaw = 0;
    this.grounded = true;
    this.prevGrounded = true;
    this.fallStartY = this.py;
    this.standingPlatform = null;
    this.coyoteTimer = COYOTE_TIME;
    this.jumpBufferTimer = 0;
    this.squashTimer = 0;
    this.runCycle = 0;
    this.celebrationTimer = 0;
    this.celebrationBurstStage = 0;

    this.camYaw = 0;
    this.camPitch = DEFAULT_CAM_PITCH;
    this.camDist = DEFAULT_CAM_DIST;
    this.camOccluded = false;
    this.manualCameraCooldown = 0;
    this.recenterActive = false;
    this.camPos.set(spawn.x, spawn.y + 3.0, spawn.z + 5.6);
    this.camTarget.set(spawn.x, spawn.y + 0.75, spawn.z - 3.5);

    if (this.world.cat) {
      this.world.cat.root.position.set(this.px, this.py, this.pz);
      this.world.cat.root.rotation.y = this.catYaw;
      this.world.cat.visual.rotation.set(0, 0, 0);
      this.world.cat.visual.position.set(0, 0, 0);
      this.world.cat.visual.scale.set(1, 1, 1);
      this.world.cat.pawsAura.visible = this.paddedPaws;
    }

    for (const b of this.world.bones) {
      b.collected = false;
      b.x = b.origX;
      b.baseY = b.origY;
      b.z = b.origZ;
      b.mesh.position.set(b.origX, b.origY, b.origZ);
      b.mesh.visible = true;
    }

    if (this.world.paddedPawsPickup) {
      this.world.paddedPawsPickup.visible = !this.paddedPaws;
    }

    for (const d of this.world.dogs) {
      const start = d.def.waypoints[0];
      d.x = start.x;
      d.z = start.z;
      d.waypointIndex = 1 % d.def.waypoints.length;
      d.state = 'patrol';
      d.alertTimer = 0;
      d.chaseGiveUpTimer = 0;
      d.alertSprite.visible = false;
      d.root.position.set(d.x, 0, d.z);
    }

    this.updateCatVisual(0);
    this.updateCamera(1, true);
  }

  private preventContextMenu = (e: Event): void => {
    e.preventDefault();
  };

  private handleVisibilityChange = (): void => {
    const hidden = document.hidden;
    this.audio.setTabHidden(hidden);
    if (hidden) {
      this.touchMoveX = 0;
      this.touchMoveZ = 0;
      this.keys.clear();
      if (this.screen === 'playing' && !this.paused) {
        crazyGames.gameplayStop();
      }
    } else {
      this.timer.reset();
      if (this.screen === 'playing' && !this.paused) {
        crazyGames.gameplayStart();
      }
    }
  };

  private bindEvents(): void {
    window.addEventListener('resize', this.handleResize);
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    document.addEventListener('visibilitychange', this.handleVisibilityChange);

    this.canvas.addEventListener('pointerdown', this.handlePointerDown);
    this.canvas.addEventListener('contextmenu', this.preventContextMenu);
    window.addEventListener('pointermove', this.handlePointerMove);
    window.addEventListener('pointerup', this.handlePointerUp);
    window.addEventListener('pointercancel', this.handlePointerUp);
    this.canvas.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      this.paused = true;
      crazyGames.gameplayStop();
    });
    this.canvas.addEventListener('webglcontextrestored', () => {
      this.paused = false;
      this.timer.reset();
      if (this.screen === 'playing' && !document.hidden) {
        crazyGames.gameplayStart();
      }
    });
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.rafId);
    crazyGames.gameplayStop();
    this.unsubCrazyGamesSettings?.();
    this.unsubCrazyGamesSettings = null;
    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    document.removeEventListener('visibilitychange', this.handleVisibilityChange);
    this.canvas.removeEventListener('pointerdown', this.handlePointerDown);
    this.canvas.removeEventListener('contextmenu', this.preventContextMenu);
    window.removeEventListener('pointermove', this.handlePointerMove);
    window.removeEventListener('pointerup', this.handlePointerUp);
    window.removeEventListener('pointercancel', this.handlePointerUp);
    this.renderer.dispose();
  }

  private handleResize = (): void => {
    const parent = this.canvas.parentElement;
    const w = Math.max(1, parent ? parent.clientWidth : window.innerWidth);
    const h = Math.max(1, parent ? parent.clientHeight : window.innerHeight);
    this.applyPixelRatio();
    this.camera.aspect = w / h;
    this.camera.fov = w < h ? 66 : 56;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
  };

  private handleKeyDown = (e: KeyboardEvent): void => {
    const target = e.target as HTMLElement | null;
    if (
      target &&
      (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)
    ) {
      return;
    }
    this.audio.unlock();
    const code = e.code;
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(code)) {
      e.preventDefault();
    }
    if (!this.keys.has(code)) {
      if (code === 'Space') {
        this.jumpPressedThisFrame = true;
      }
      if (code === 'KeyR' && (this.screen === 'playing' || this.screen === 'gameover')) {
        this.retryGame();
      }
      if (code === 'KeyP' && this.screen === 'playing') {
        this.tryUnlockPaddedPawsWithBones();
      }
      if (code === 'KeyC' && this.screen === 'playing') {
        this.recenterActive = true;
        this.manualCameraCooldown = 0;
      }
    }
    this.keys.add(code);
  };

  private handleKeyUp = (e: KeyboardEvent): void => {
    const target = e.target as HTMLElement | null;
    if (
      target &&
      (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)
    ) {
      return;
    }
    this.keys.delete(e.code);
  };

  private handlePointerDown = (e: PointerEvent): void => {
    this.audio.unlock();
    if (this.screen !== 'playing' || this.paused) return;
    if (this.activeCameraPointerId !== null) return;
    this.isDragging = true;
    this.activeCameraPointerId = e.pointerId;
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;
  };

  private handlePointerMove = (e: PointerEvent): void => {
    if (!this.isDragging || e.pointerId !== this.activeCameraPointerId || this.screen !== 'playing') {
      return;
    }
    const dx = e.clientX - this.lastPointerX;
    const dy = e.clientY - this.lastPointerY;
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;
    this.applyLookDelta(dx, dy);
  };

  private handlePointerUp = (e: PointerEvent): void => {
    if (e.pointerId === this.activeCameraPointerId) {
      this.isDragging = false;
      this.activeCameraPointerId = null;
    }
  };

  private applyLookDelta(dx: number, dy: number): void {
    if (Math.abs(dx) < 0.01 && Math.abs(dy) < 0.01) return;
    this.camYaw = wrapAngle(this.camYaw - dx * 0.0055);
    this.camPitch = THREE.MathUtils.clamp(this.camPitch + dy * 0.004, 0.14, 0.82);
    this.manualCameraCooldown = 1.6;
    this.recenterActive = false;
  }

  private readGamepad(): { mx: number; mz: number; jump: boolean; lookX: number; lookY: number } {
    let mx = 0;
    let mz = 0;
    let jump = false;
    let lookX = 0;
    let lookY = 0;
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    for (const gp of pads) {
      if (!gp) continue;
      if (Math.abs(gp.axes[0] ?? 0) > 0.18) mx += gp.axes[0];
      if (Math.abs(gp.axes[1] ?? 0) > 0.18) mz += gp.axes[1];
      if (Math.abs(gp.axes[2] ?? 0) > 0.2) lookX += gp.axes[2];
      if (Math.abs(gp.axes[3] ?? 0) > 0.2) lookY += gp.axes[3];
      if (gp.buttons[0]?.pressed) jump = true;
    }
    return { mx, mz, jump, lookX, lookY };
  }

  private updateAdaptiveQuality(rawDt: number): void {
    if (document.hidden || this.paused || this.screen !== 'playing' || rawDt <= 0 || rawDt > 0.25) {
      return;
    }
    this.fpsAccumTime += rawDt;
    this.fpsFrameCount++;
    if (this.fpsAccumTime < 2.0) return;

    this.avgFps = this.fpsFrameCount / this.fpsAccumTime;
    this.fpsAccumTime = 0;
    this.fpsFrameCount = 0;

    if (this.avgFps < 40) {
      this.lowFpsStrikes++;
      if (this.lowFpsStrikes >= 2) {
        this.lowFpsStrikes = 0;
        if (!this.mobileMode) {
          this.mobileMode = true;
          this.world.setMobileMode(true);
        }
        if (this.pixelRatioCap > 1.25) {
          this.pixelRatioCap = 1.25;
          this.applyPixelRatio();
        } else if (this.pixelRatioCap > 1.0 && this.avgFps < 34) {
          this.pixelRatioCap = 1.0;
          this.applyPixelRatio();
        }
      }
    } else if (this.avgFps > 52) {
      this.lowFpsStrikes = 0;
    }
  }

  private loop = (now: number): void => {
    if (this.disposed) return;
    this.rafId = requestAnimationFrame(this.loop);

    this.timer.update(now);
    const rawDt = this.timer.getDelta();
    this.updateAdaptiveQuality(rawDt);
    const dt = Math.min(Math.max(rawDt, 0), 0.05);

    if (!this.paused && !document.hidden) {
      this.accumulator += dt;
      while (this.accumulator >= FIXED_DT) {
        this.stepSimulation(FIXED_DT);
        this.accumulator -= FIXED_DT;
      }
    }

    if (!document.hidden) {
      this.renderer.render(this.scene, this.camera);
    }
  };

  private stepSimulation(dt: number): void {
    this.totalAnimTime += dt;
    this.world.updateMovingPlatforms(this.totalAnimTime);
    this.world.updateEffects(dt, this.totalAnimTime);
    if (this.mode === 'endless') {
      this.world.updateEndlessEnvironment(this.pz, dt, this.totalAnimTime);
    }

    if (this.screen === 'title') {
      const sway = Math.sin(this.totalAnimTime * 0.45) * 1.25;
      const camH =
        this.currentLevel.theme === 'rooftop' ||
        this.currentLevel.theme === 'harbor' ||
        this.currentLevel.theme === 'construction' ||
        this.currentLevel.theme === 'volcano' ||
        this.currentLevel.theme === 'amusement_park' ||
        this.currentLevel.theme === 'battlefield' ||
        this.currentLevel.theme === 'ancient_temple' ||
        this.currentLevel.theme === 'ice_cavern'
          ? 4.1
          : 3.3;
      this.camera.position.set(sway, camH, 7.2);
      this.camera.lookAt(0, 1.55, -16.0);
      this.updateCatVisual(dt);
      this.stepDogs(dt, false);
      this.syncHandleState();
      return;
    }

    if (this.screen === 'celebrating') {
      this.celebrationTimer += dt;
      const goal = this.currentLevel.goalBucketPos;
      if (this.celebrationBurstStage === 1 && this.celebrationTimer >= 0.55) {
        this.celebrationBurstStage = 2;
        this.world.spawnVictoryCelebration(goal.x - 0.55, goal.y + 0.7, goal.z + 0.35, 0.75);
      } else if (this.celebrationBurstStage === 2 && this.celebrationTimer >= 1.12) {
        this.celebrationBurstStage = 3;
        this.world.spawnVictoryCelebration(goal.x + 0.55, goal.y + 0.7, goal.z + 0.35, 0.85);
      }

      this.updateCatVisual(dt);
      this.updateCamera(dt);

      if (this.celebrationTimer >= 1.85) {
        this.screen = this.pendingWinScreen;
        this.emitState();
        if (this.lastStarResult) {
          if (this.pendingWinScreen === 'level_complete') {
            this.ui.onLevelComplete(this.currentLevel, this.lastStarResult);
          } else {
            this.ui.onVictory(this.lastStarResult);
          }
        }
      } else {
        this.syncHandleState();
      }
      return;
    }

    if (this.screen !== 'playing') {
      if (this.screen === 'level_complete' || this.screen === 'victory') {
        this.celebrationTimer += dt;
      }
      this.updateCatVisual(dt);
      this.updateCamera(dt);
      this.syncHandleState();
      return;
    }

    this.elapsedTime += dt;
    const wholeSec = Math.floor(this.elapsedTime);
    let needHudEmit = wholeSec !== this.lastHudSecond;
    if (needHudEmit) {
      this.lastHudSecond = wholeSec;
    }

    this.stepPlayer(dt);
    this.stepCollectibles(dt);

    if (this.mode === 'endless' && this.screen === 'playing') {
      if (this.pz < this.endlessMinZ) {
        this.endlessMinZ = this.pz;
        const nextDist = Math.max(0, Math.floor(ENDLESS_SPAWN.z - this.endlessMinZ));
        if (nextDist !== this.endlessDistance) {
          this.endlessDistance = nextDist;
          needHudEmit = true;
        }
      }
      this.endlessScore = this.endlessDistance * 10 + this.bonesCollected * 50;
      this.updateEndlessStreaming();
      this.checkShortcutDiscovery();
      if (this.checkDailyChallengeGoal()) {
        needHudEmit = true;
      }
    }

    this.stepDogs(dt, true);
    if (this.mode === 'campaign') {
      this.checkGoal();
    }
    this.updateCatVisual(dt);
    this.updateCamera(dt);

    if (needHudEmit && this.screen === 'playing') {
      this.emitState();
    }

    this.world.sunLight.position.set(this.px + 12, this.py + 22, this.pz + 12);
    this.world.sunLight.target.position.set(this.px, this.py, this.pz - 4);
    this.world.sunLight.target.updateMatrixWorld();

    this.syncHandleState();
  }

  private checkShortcutDiscovery(): void {
    if (this.py <= 4.15 && this.py >= -1.1) return;
    for (const seg of this.endlessActiveSegments) {
      if (!seg.shortcutKind || this.announcedShortcutSegments.has(seg.index)) continue;
      if (this.pz <= seg.zStart && this.pz >= seg.zEnd) {
        if (seg.shortcutKind === 'rooftop' && this.py > 4.15) {
          this.announcedShortcutSegments.add(seg.index);
          this.audio.playCatJumpMeow(true, 0.28);
          this.ui.onToast('Secret Rooftop Shortcut! Bypassing patrol below!', 'gold');
        } else if (seg.shortcutKind === 'basement' && this.py < -1.1) {
          this.announcedShortcutSegments.add(seg.index);
          this.audio.playCatLandPurr(true, 0.26);
          this.ui.onToast('Secret Basement Tunnel! Sneaking under the dogs!', 'mint');
        }
      }
    }
  }

  private checkDailyChallengeGoal(): boolean {
    const daily = this.activeDailyChallenge;
    if (!daily || this.dailyGoalMetThisRun) return false;
    const progress = formatDailyProgress(
      daily,
      this.bonesCollected,
      this.endlessDistance,
      this.elapsedTime
    );
    if (!progress.completed) return false;

    this.dailyGoalMetThisRun = true;
    const alreadyClaimed = this.records.completedDailyDates.includes(daily.dateKey);
    if (!alreadyClaimed) {
      this.records.completedDailyDates = [...this.records.completedDailyDates, daily.dateKey];
      this.records.fishBoneCurrency += daily.bonusBones;
      this.dailyBonusAwardedThisRun = true;
      void saveRecords(this.records);
      crazyGames.happytime();
      this.audio.playDailyGoalChime();
      this.audio.playCatBoneMeow(0.34);
      this.world.spawnGoldenSparkles(this.px, this.py + 0.65, this.pz, 30);
      this.ui.onToast(
        `DAILY GOAL COMPLETE! +${daily.bonusBones} Bonus Fish Bones!`,
        'mint'
      );
    } else {
      crazyGames.happytime();
      this.audio.playDailyGoalChime();
      this.ui.onToast('Daily Goal Reached! (Bonus already claimed today)', 'gold');
    }
    return true;
  }

  private stepPlayer(dt: number): void {
    const gp = this.readGamepad();
    const isEndless = this.mode === 'endless';
    const halfWidth = isEndless ? ENDLESS_HALF_WIDTH : this.currentLevel.halfWidth;
    const fallDeathY = isEndless ? -5.0 : this.currentLevel.fallDeathY;
    const fallReason = isEndless ? 'You tumbled out of the alley!' : this.currentLevel.fallReason;

    let manualOrbiting = this.isDragging;
    if (this.keys.has('KeyQ')) {
      this.camYaw = wrapAngle(this.camYaw + 2.0 * dt);
      manualOrbiting = true;
    }
    if (this.keys.has('KeyE')) {
      this.camYaw = wrapAngle(this.camYaw - 2.0 * dt);
      manualOrbiting = true;
    }
    if (gp.lookX !== 0 || gp.lookY !== 0) {
      this.camYaw = wrapAngle(this.camYaw - gp.lookX * 2.2 * dt);
      this.camPitch = THREE.MathUtils.clamp(this.camPitch + gp.lookY * 1.5 * dt, 0.14, 0.82);
      manualOrbiting = true;
    }
    if (manualOrbiting) {
      this.manualCameraCooldown = 1.6;
      this.recenterActive = false;
    } else if (this.manualCameraCooldown > 0) {
      this.manualCameraCooldown = Math.max(0, this.manualCameraCooldown - dt);
    }

    let inputX = gp.mx + this.touchMoveX;
    let inputZ = gp.mz + this.touchMoveZ;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) inputZ -= 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) inputZ += 1;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) inputX -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) inputX += 1;

    const inputLen = Math.hypot(inputX, inputZ);
    if (inputLen > 1) {
      inputX /= inputLen;
      inputZ /= inputLen;
    }

    const sinY = Math.sin(this.camYaw);
    const cosY = Math.cos(this.camYaw);
    const moveWorldX = inputX * cosY + inputZ * sinY;
    const moveWorldZ = -inputX * sinY + inputZ * cosY;

    const dailyMoveMult = this.activeDailyChallenge?.moveSpeedMult ?? 1.0;
    const moveSpeed = MOVE_SPEED * getSpeedMultiplier(this.records.upgrades.alley_sprint) * dailyMoveMult;
    const targetVx = moveWorldX * moveSpeed;
    const targetVz = moveWorldZ * moveSpeed;
    const airCtrlMult = getAirControlMultiplier(this.records.upgrades.air_grace);
    const accel = this.grounded ? 18.0 : 10.5 * airCtrlMult;
    this.vx = THREE.MathUtils.lerp(this.vx, targetVx, Math.min(1, accel * dt));
    this.vz = THREE.MathUtils.lerp(this.vz, targetVz, Math.min(1, accel * dt));

    const horizSpeed = Math.hypot(this.vx, this.vz);
    if (horizSpeed > 0.35) {
      const desiredYaw = Math.atan2(-this.vx, -this.vz);
      const diff = wrapAngle(desiredYaw - this.catYaw);
      this.catYaw = wrapAngle(this.catYaw + diff * Math.min(1, 13.0 * dt));
    }

    if (this.recenterActive) {
      const yawDiff = wrapAngle(this.catYaw - this.camYaw);
      this.camYaw = wrapAngle(this.camYaw + yawDiff * Math.min(1, 7.5 * dt));
      this.camPitch = THREE.MathUtils.lerp(this.camPitch, DEFAULT_CAM_PITCH, Math.min(1, 6.0 * dt));
      if (Math.abs(yawDiff) < 0.02 && Math.abs(this.camPitch - DEFAULT_CAM_PITCH) < 0.015) {
        this.recenterActive = false;
      }
    } else if (!manualOrbiting && this.manualCameraCooldown <= 0 && horizSpeed > 0.45) {
      const movingStraightBack = inputZ > 0.35 && Math.abs(inputX) < 0.25;
      if (!movingStraightBack) {
        const yawDiff = wrapAngle(this.catYaw - this.camYaw);
        const speedFactor = Math.min(1, horizSpeed / moveSpeed);
        const followRate = inputZ <= 0.35 ? 2.6 : 1.6;
        this.camYaw = wrapAngle(this.camYaw + yawDiff * Math.min(1, followRate * speedFactor * dt));
      }
    }

    if (this.grounded) {
      this.coyoteTimer = COYOTE_TIME;
    } else {
      this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
    }

    if (this.jumpPressedThisFrame || gp.jump) {
      this.jumpBufferTimer = JUMP_BUFFER_TIME;
    } else {
      this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - dt);
    }
    this.jumpPressedThisFrame = false;

    const activeTrail = this.records.equippedTrail;
    const dailyJumpMult = this.activeDailyChallenge?.jumpSpeedMult ?? 1.0;
    const jumpSpeed = JUMP_SPEED * getJumpMultiplier(this.records.upgrades.spring_paws) * dailyJumpMult;
    if (this.jumpBufferTimer > 0 && this.coyoteTimer > 0) {
      this.vy = jumpSpeed;
      this.grounded = false;
      this.coyoteTimer = 0;
      this.jumpBufferTimer = 0;
      this.fallStartY = this.py;
      this.audio.play('jump', 0.56);
      this.audio.playCatJumpMeow(false, 0.28);
      if (activeTrail !== 'none') {
        this.world.spawnLeapSparkles(this.px, this.py, this.pz, activeTrail, this.totalAnimTime, 7);
      }
    }

    // Spawn glowing paw prints on surfaces while running, and sparkle particles while running or leaping
    if (activeTrail !== 'none') {
      const mobileIntervalMult = this.mobileMode ? 1.65 : 1.0;
      if (this.grounded && horizSpeed > 0.75) {
        const pawInterval = Math.max(0.11, 0.21 - (horizSpeed / moveSpeed) * 0.07) * mobileIntervalMult;
        this.pawPrintAccum += dt;
        if (this.pawPrintAccum >= pawInterval) {
          this.pawPrintAccum = 0;
          this.pawSide = this.pawSide === 1 ? -1 : 1;
          const backX = Math.sin(this.catYaw) * 0.16;
          const backZ = Math.cos(this.catYaw) * 0.16;
          this.world.spawnPawPrint(
            this.px + backX,
            this.py,
            this.pz + backZ,
            this.catYaw,
            activeTrail,
            this.pawSide,
            this.totalAnimTime,
            1.0
          );
        }
      } else {
        this.pawPrintAccum = Math.min(this.pawPrintAccum, 0.12);
      }

      if (horizSpeed > 0.65 || !this.grounded) {
        const interval = (!this.grounded ? 0.038 : 0.062) * mobileIntervalMult;
        this.trailSpawnAccum += dt;
        if (this.trailSpawnAccum >= interval) {
          this.trailSpawnAccum = 0;
          const backX = Math.sin(this.catYaw) * 0.28;
          const backZ = Math.cos(this.catYaw) * 0.28;
          this.world.spawnTrailParticle(
            this.px + backX,
            this.py,
            this.pz + backZ,
            activeTrail,
            !this.grounded,
            this.totalAnimTime
          );
        }
      }
    }

    const dailyGravMult = this.activeDailyChallenge?.gravityMult ?? 1.0;
    this.vy -= GRAVITY * dailyGravMult * dt;
    if (this.vy < -22) this.vy = -22;

    this.prevGrounded = this.grounded;
    if (!this.grounded && this.py > this.fallStartY) {
      this.fallStartY = this.py;
    }

    // Carry cat along with moving platform if standing on one
    if (this.grounded && this.standingPlatform) {
      this.px += this.standingPlatform.dx;
      this.py += this.standingPlatform.dy;
      this.pz += this.standingPlatform.dz;
    }

    const nextX = THREE.MathUtils.clamp(
      this.px + this.vx * dt,
      -halfWidth + CAT_RADIUS,
      halfWidth - CAT_RADIUS
    );
    const minZLimit = isEndless ? -1_000_000 : this.currentLevel.endZ + CAT_RADIUS + 0.3;
    const maxZLimit = isEndless
      ? this.endlessBackLimitZ - CAT_RADIUS
      : this.currentLevel.startZ - CAT_RADIUS;
    const nextZ = THREE.MathUtils.clamp(this.pz + this.vz * dt, minZLimit, maxZLimit);

    this.px = nextX;
    this.pz = nextZ;
    this.resolveHorizontalPlatforms();

    const prevY = this.py;
    this.py += this.vy * dt;
    this.grounded = false;
    this.standingPlatform = null;

    // Ground zones (cobblestones, rooftops, or wooden pier)
    const groundY = this.world.getGroundHeightAt(this.px, this.pz, CAT_RADIUS * 0.72);
    if (groundY !== null && this.vy <= 0 && prevY >= groundY - 0.24 && this.py <= groundY + 0.04) {
      this.py = groundY;
      this.vy = 0;
      this.grounded = true;
      this.standingPlatform = null;
    }

    // Platform tops & undersides (supports moving platforms)
    let bouncedPad: RuntimePlatform | null = null;
    for (const p of this.world.runtimePlatforms) {
      const halfW = p.w * 0.5 + CAT_RADIUS * 0.85;
      const halfD = p.d * 0.5 + CAT_RADIUS * 0.85;
      if (Math.abs(this.px - p.x) <= halfW && Math.abs(this.pz - p.z) <= halfD) {
        const top = p.y + p.h;
        if (this.vy <= 0 && prevY >= top - 0.28 && this.py <= top + 0.06) {
          this.py = top;
          if (p.kind === 'bounce_pad') {
            bouncedPad = p;
          } else {
            this.vy = 0;
            this.grounded = true;
            this.standingPlatform = p;
          }
        } else if (this.vy > 0 && prevY + CAT_HEIGHT <= p.y + 0.12 && this.py + CAT_HEIGHT >= p.y) {
          this.py = p.y - CAT_HEIGHT;
          this.vy = 0;
        }
      }
    }

    if (bouncedPad) {
      const top = bouncedPad.y + bouncedPad.h;
      const bounceUpgradeMult = getBounceMultiplier(this.records.upgrades.air_grace);
      this.py = top + 0.04;
      this.vy = jumpSpeed * (bouncedPad.bouncePower ?? 1.42) * bounceUpgradeMult;
      this.grounded = false;
      this.standingPlatform = null;
      this.coyoteTimer = 0;
      this.jumpBufferTimer = 0;
      this.fallStartY = this.py;
      this.squashTimer = 0.14;
      bouncedPad.bounceAnim = 1.0;
      this.audio.play('bounce', 0.72, 0.04);
      this.audio.playCatJumpMeow(true, 0.3);
      this.world.spawnBounceBurst(bouncedPad.x, top, bouncedPad.z, bouncedPad.color);
      if (activeTrail !== 'none') {
        this.world.spawnLeapSparkles(this.px, top, this.pz, activeTrail, this.totalAnimTime, 12);
      }
      if (navigator.vibrate) {
        try {
          navigator.vibrate(20);
        } catch {
          // ignore
        }
      }
      return;
    }

    // Fall hazard check (rooftop chasms or harbor water)
    if (this.py < fallDeathY) {
      this.triggerCaught(fallReason);
      return;
    }

    if (this.grounded && !this.prevGrounded) {
      const dropHeight = Math.max(0, this.fallStartY - this.py);
      this.squashTimer = 0.16;
      if (activeTrail !== 'none') {
        this.world.spawnPawPrint(this.px, this.py, this.pz, this.catYaw, activeTrail, -1, this.totalAnimTime, 1.12);
        this.world.spawnPawPrint(this.px, this.py, this.pz, this.catYaw, activeTrail, 1, this.totalAnimTime, 1.12);
        this.world.spawnLeapSparkles(this.px, this.py, this.pz, activeTrail, this.totalAnimTime, 6);
      }
      const softAwning = this.standingPlatform?.kind === 'awning';
      const noiseMult = getNoiseMultiplier(this.records.upgrades.velvet_stealth);
      if (this.paddedPaws || softAwning || noiseMult <= 0) {
        this.audio.play('land_soft', 0.42);
        this.audio.playCatLandPurr(true, 0.25);
        this.world.spawnVelvetPuff(this.px, this.py, this.pz);
      } else {
        const loudness = this.world.getPlatformLoudnessAt(this.px, this.py, this.pz);
        const noiseRadius = (3.8 + Math.min(dropHeight * 1.4, 3.2)) * loudness * noiseMult;
        this.audio.play('land_loud', 0.48);
        this.audio.playCatLandPurr(false, 0.21);
        if (dropHeight > 0.25) {
          this.world.spawnNoiseRing(this.px, this.py, this.pz, noiseRadius);
          this.alertDogsByNoise(this.px, this.pz, noiseRadius);
        }
      }
    }
  }

  private resolveHorizontalPlatforms(): void {
    for (const p of this.world.runtimePlatforms) {
      const top = p.y + p.h;
      if (this.py >= top - 0.22 || this.py + CAT_HEIGHT <= p.y + 0.05) continue;

      const halfW = p.w * 0.5 + CAT_RADIUS;
      const halfD = p.d * 0.5 + CAT_RADIUS;
      const dx = this.px - p.x;
      const dz = this.pz - p.z;

      if (Math.abs(dx) < halfW && Math.abs(dz) < halfD) {
        const penX = halfW - Math.abs(dx);
        const penZ = halfD - Math.abs(dz);
        if (penX < penZ) {
          this.px += dx >= 0 ? penX : -penX;
          this.vx = 0;
        } else {
          this.pz += dz >= 0 ? penZ : -penZ;
          this.vz = 0;
        }
      }
    }
  }

  private stepCollectibles(dt = 0): void {
    const magnetLevel = this.records.upgrades.bone_magnet;
    const magnetRadius = getMagnetRadius(magnetLevel);
    const catTargetY = this.py + 0.4;
    const boneValue = this.mode === 'endless' ? (this.activeDailyChallenge?.boneValueMult ?? 1) : 1;
    const bonusChance = getBonusBoneChance(this.records.upgrades.golden_luck);

    for (const b of this.world.bones) {
      if (b.collected) continue;
      let dx = this.px - b.x;
      let dy = catTargetY - b.baseY;
      let dz = this.pz - b.z;
      let dist = Math.hypot(dx, dy, dz);

      // Fish Magnet smoothly pulls nearby fish bones right into the cat's paws
      if (magnetRadius > 0 && dt > 0 && dist < magnetRadius && dist > 0.05) {
        const pullSpeed = 9.5 + magnetLevel * 2.5;
        const step = Math.min(dist, pullSpeed * dt);
        b.x += (dx / dist) * step;
        b.baseY += (dy / dist) * step;
        b.z += (dz / dist) * step;
        b.mesh.position.set(b.x, b.baseY, b.z);
        dx = this.px - b.x;
        dy = catTargetY - b.baseY;
        dz = this.pz - b.z;
        dist = Math.hypot(dx, dy, dz);
      }

      if (dist < 1.15) {
        b.collected = true;
        b.mesh.visible = false;
        const bonusBone = bonusChance > 0 && Math.random() < bonusChance ? 1 : 0;
        this.bonesCollected += boneValue;
        this.records.fishBoneCurrency += boneValue + bonusBone;
        this.audio.play('nibble_sparkle', 0.76);
        this.audio.playCatBoneMeow(0.29);
        this.world.spawnGoldenSparkles(b.x, b.baseY + 0.15, b.z, bonusBone > 0 ? 30 : 22);
        if (navigator.vibrate) {
          try {
            navigator.vibrate(15);
          } catch {
            // ignore
          }
        }
        if (this.mode === 'endless') {
          this.endlessScore = this.endlessDistance * 10 + this.bonesCollected * 50;
          this.checkDailyChallengeGoal();
        } else {
          this.levelBonesRecord[this.currentLevelIndex] = Math.max(
            this.levelBonesRecord[this.currentLevelIndex],
            this.bonesCollected
          );
          const runTotal = this.getRunTotalBones();
          if (runTotal > this.records.bestBones) {
            this.records.bestBones = runTotal;
          }
        }
        void saveRecords(this.records);
        this.emitState();
      }
    }

    if (this.mode === 'campaign') {
      const pawsPos = this.currentLevel.paddedPawsPos;
      if (!this.paddedPaws && this.world.paddedPawsPickup && this.world.paddedPawsPickup.visible) {
        const d = Math.hypot(this.px - pawsPos.x, this.py + 0.4 - pawsPos.y, this.pz - pawsPos.z);
        if (d < 1.25) {
          this.grantPaddedPaws('Padded Paws collected! Silent landings active!');
        }
      }
    }
  }

  private alertDogsByNoise(nx: number, nz: number, radius: number): void {
    // Street-level dogs can't hear landings deep inside basement tunnels or high up on rooftop bridges
    if (this.py < -1.0 || this.py > 3.8) return;
    for (const dog of this.world.dogs) {
      const d = Math.hypot(dog.x - nx, dog.z - nz);
      if (d <= Math.max(radius, dog.def.hearingRange * 0.85)) {
        this.triggerDogAlert(dog, nx, nz);
      }
    }
  }

  private triggerDogAlert(dog: DogEntity, targetX: number, targetZ: number): void {
    dog.lastKnownX = targetX;
    dog.lastKnownZ = targetZ;
    dog.chaseGiveUpTimer = 3.2;
    if (dog.state === 'patrol') {
      dog.state = 'alert';
      dog.alertTimer = 0.48;
      dog.alertSprite.visible = true;
      this.audio.play('dog_alert', 0.72);
      this.ui.onToast(`${dog.def.name} heard you! Get up high!`, 'alert');
    }
  }

  private stepDogs(dt: number, canDetectPlayer: boolean): void {
    const lvl = this.currentLevel;

    for (const dog of this.world.dogs) {
      const distToCat = Math.hypot(this.px - dog.x, this.pz - dog.z);
      const catIsLow = this.py < 0.78 && this.py > -0.4;

      if (canDetectPlayer) {
        const dirToCatX = (this.px - dog.x) / Math.max(distToCat, 0.001);
        const dirToCatZ = (this.pz - dog.z) / Math.max(distToCat, 0.001);
        const fwdX = -Math.sin(dog.yaw);
        const fwdZ = -Math.cos(dog.yaw);
        const dot = dirToCatX * fwdX + dirToCatZ * fwdZ;

        const seesCat =
          catIsLow &&
          ((distToCat < dog.def.visionRange && dot > 0.35) || distToCat < 2.6);

        if (seesCat) {
          this.triggerDogAlert(dog, this.px, this.pz);
        }
      }

      let moveSpeed = 0;
      let goalX = dog.x;
      let goalZ = dog.z;

      if (dog.state === 'patrol') {
        const wp = dog.def.waypoints[dog.waypointIndex];
        goalX = wp.x;
        goalZ = wp.z;
        moveSpeed = dog.def.patrolSpeed;
        if (Math.hypot(goalX - dog.x, goalZ - dog.z) < 0.45) {
          dog.waypointIndex = (dog.waypointIndex + 1) % dog.def.waypoints.length;
        }
        dog.alertSprite.visible = false;
        (dog.senseRing.material as THREE.MeshBasicMaterial).color.setHex(0xffa64d);
        (dog.senseRing.material as THREE.MeshBasicMaterial).opacity = 0.3;
      } else if (dog.state === 'alert') {
        dog.alertTimer -= dt;
        goalX = dog.lastKnownX;
        goalZ = dog.lastKnownZ;
        moveSpeed = 0.4;
        dog.alertSprite.visible = true;
        const bounce = 1.0 + Math.sin(this.totalAnimTime * 28) * 0.16;
        dog.alertSprite.scale.set(1.05 * bounce, 1.05 * bounce, 1);
        (dog.senseRing.material as THREE.MeshBasicMaterial).color.setHex(0xff3838);
        (dog.senseRing.material as THREE.MeshBasicMaterial).opacity = 0.65;
        if (dog.alertTimer <= 0) {
          dog.state = 'chase';
        }
      } else if (dog.state === 'chase') {
        if (catIsLow && distToCat < dog.def.visionRange * 1.25) {
          dog.lastKnownX = this.px;
          dog.lastKnownZ = this.pz;
          dog.chaseGiveUpTimer = 2.6;
        } else {
          dog.chaseGiveUpTimer -= dt;
        }
        goalX = dog.lastKnownX;
        goalZ = dog.lastKnownZ;
        moveSpeed = dog.def.chaseSpeed;
        dog.alertSprite.visible = true;
        const pulse = 0.95 + Math.sin(this.totalAnimTime * 18) * 0.12;
        dog.alertSprite.scale.set(pulse, pulse, 1);
        (dog.senseRing.material as THREE.MeshBasicMaterial).color.setHex(0xff3838);
        (dog.senseRing.material as THREE.MeshBasicMaterial).opacity = 0.55;

        if (dog.chaseGiveUpTimer <= 0) {
          dog.state = 'patrol';
          dog.alertSprite.visible = false;
        }
      }

      const prevX = dog.x;
      const prevZ = dog.z;
      const dx = goalX - dog.x;
      const dz = goalZ - dog.z;
      const dLen = Math.hypot(dx, dz);
      if (dLen > 0.15) {
        const step = Math.min(dLen, moveSpeed * dt);
        const nx = dog.x + (dx / dLen) * step;
        const nz = dog.z + (dz / dLen) * step;
        const b = dog.def.bounds;
        if (b) {
          dog.x = THREE.MathUtils.clamp(nx, b.minX, b.maxX);
          dog.z = THREE.MathUtils.clamp(nz, b.minZ, b.maxZ);
        } else {
          dog.x = THREE.MathUtils.clamp(nx, -lvl.halfWidth + 0.8, lvl.halfWidth - 0.8);
          dog.z = THREE.MathUtils.clamp(nz, lvl.endZ + 2, lvl.startZ - 4);
        }
        this.pushDogOutOfObstacles(dog);

        const moveDx = dog.x - prevX;
        const moveDz = dog.z - prevZ;
        const faceDx = Math.hypot(moveDx, moveDz) > 0.005 ? moveDx : dx;
        const faceDz = Math.hypot(moveDx, moveDz) > 0.005 ? moveDz : dz;
        const targetYaw = Math.atan2(-faceDx, -faceDz);
        let diff = targetYaw - dog.yaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        dog.yaw += diff * Math.min(1, 9.5 * dt);
      }

      dog.animPhase += dt * (moveSpeed > 3 ? 13 : 7);
      const stride = Math.sin(dog.animPhase) * (moveSpeed > 0.6 ? 0.55 : 0.05);
      if (dog.legFL) dog.legFL.rotation.x = stride;
      if (dog.legBR) dog.legBR.rotation.x = stride;
      if (dog.legFR) dog.legFR.rotation.x = -stride;
      if (dog.legBL) dog.legBL.rotation.x = -stride;
      if (dog.tail) {
        dog.tail.rotation.x = 0;
        dog.tail.rotation.z = Math.sin(this.totalAnimTime * 10) * 0.25;
      }
      if (dog.head) {
        dog.head.rotation.x = dog.state !== 'patrol' ? -0.18 : Math.sin(dog.animPhase * 0.5) * 0.08;
        dog.head.rotation.z = 0;
      }

      dog.root.position.set(dog.x, 0, dog.z);
      dog.root.rotation.y = dog.yaw;

      if (canDetectPlayer && this.py < 0.82 && this.py > -0.35 && distToCat < 1.05) {
        const surface = this.mode === 'endless' ? 'cobblestones' : lvl.caughtSurfaceName;
        this.triggerCaught(
          `${dog.def.name} caught you on the ${surface}! Stay up high on obstacles.`
        );
        return;
      }
    }
  }

  private pushDogOutOfObstacles(dog: DogEntity): void {
    const dogRad = 0.55;
    for (const p of this.world.runtimePlatforms) {
      if (p.y > 0.5) continue;
      const halfW = p.w * 0.5 + dogRad;
      const halfD = p.d * 0.5 + dogRad;
      const dx = dog.x - p.x;
      const dz = dog.z - p.z;
      if (Math.abs(dx) < halfW && Math.abs(dz) < halfD) {
        const penX = halfW - Math.abs(dx);
        const penZ = halfD - Math.abs(dz);
        if (penX < penZ) {
          dog.x += dx >= 0 ? penX : -penX;
        } else {
          dog.z += dz >= 0 ? penZ : -penZ;
        }
      }
    }
  }

  private checkGoal(): void {
    const goal = this.currentLevel.goalBucketPos;
    const dist = Math.hypot(this.px - goal.x, this.py - goal.y, this.pz - goal.z);
    if (dist < 1.9) {
      this.audio.playVictoryFanfare();
      this.world.triggerGoalBucketPulse();
      this.world.spawnVictoryCelebration(goal.x, goal.y + 0.55, goal.z, 1.2);
      if (navigator.vibrate) {
        try {
          navigator.vibrate([25, 45, 35, 45, 60]);
        } catch {
          // ignore
        }
      }

      const totalBones = this.currentLevel.fishBones.length;
      const metTime = this.elapsedTime <= THREE_STAR_TIME_LIMIT;
      const metBones = this.bonesCollected >= totalBones;
      const stars: 1 | 2 | 3 = metTime && metBones ? 3 : metTime || metBones ? 2 : 1;

      this.levelBonesRecord[this.currentLevelIndex] = Math.max(
        this.levelBonesRecord[this.currentLevelIndex],
        this.bonesCollected
      );
      const runTotal = this.getRunTotalBones();
      if (runTotal > this.records.bestBones) {
        this.records.bestBones = runTotal;
      }
      if (this.records.bestTimeSec === null || this.elapsedTime < this.records.bestTimeSec) {
        this.records.bestTimeSec = Math.round(this.elapsedTime * 10) / 10;
      }

      // Award earned stars to spendable currency & update best stars for level unlock gate
      this.records.starCurrency += stars;
      const prevBest = this.records.bestStarsByLevel[this.currentLevelIndex] ?? 0;
      this.records.bestStarsByLevel[this.currentLevelIndex] = Math.max(prevBest, stars);

      const nextUnlocked =
        this.currentLevelIndex < LEVELS.length - 1
          ? this.isLevelUnlocked(this.currentLevelIndex + 1)
          : true;

      this.lastStarResult = {
        stars,
        metTime,
        metBones,
        elapsedTime: Math.round(this.elapsedTime * 10) / 10,
        timeLimit: THREE_STAR_TIME_LIMIT,
        bonesCollected: this.bonesCollected,
        totalBones,
        starsAdded: stars,
        nextUnlocked,
      };

      void saveRecords(this.records);

      // Calm patrolling dogs so alerts clear cleanly during victory celebration
      for (const dog of this.world.dogs) {
        dog.state = 'patrol';
        dog.alertSprite.visible = false;
      }

      // Position cat cleanly beside the golden fish bucket for the celebration dance
      this.px = goal.x - 0.88;
      this.py = goal.y;
      this.pz = goal.z + 1.25;
      this.vx = 0;
      this.vy = 0;
      this.vz = 0;
      this.grounded = true;
      this.catYaw = Math.PI - 0.35; // Three-quarter pose facing celebration camera & bucket

      this.celebrationTimer = 0;
      this.celebrationBurstStage = 1;
      this.pendingWinScreen =
        this.currentLevelIndex < LEVELS.length - 1 ? 'level_complete' : 'victory';
      this.screen = 'celebrating';
      crazyGames.gameplayStop();
      crazyGames.happytime();
      this.emitState();
      this.ui.onToast(
        this.pendingWinScreen === 'victory'
          ? '★ GRAND VICTORY! FISH BUCKET FEAST! ★'
          : `★ LEVEL ${this.currentLevel.number} CLEAR! ★`,
        'mint'
      );
    }
  }

  private triggerCaught(reason: string): void {
    this.screen = 'gameover';
    crazyGames.gameplayStop();
    this.touchMoveX = 0;
    this.touchMoveZ = 0;
    this.isDragging = false;
    this.activeCameraPointerId = null;

    if (this.mode === 'endless') {
      this.endlessScore = this.endlessDistance * 10 + this.bonesCollected * 50;
      const survivalTimeSec = Math.max(0, Math.round(this.elapsedTime * 10) / 10);
      let dirty = false;
      if (this.endlessScore > this.records.endlessBestScore) {
        this.records.endlessBestScore = this.endlessScore;
        this.endlessNewBest = this.endlessScore > 0;
        dirty = true;
      }
      if (survivalTimeSec > this.records.endlessBestTimeSec) {
        this.records.endlessBestTimeSec = survivalTimeSec;
        if (survivalTimeSec > 0) {
          this.endlessNewBest = true;
        }
        dirty = true;
      }
      if (this.endlessDistance > this.records.endlessBestDistance) {
        this.records.endlessBestDistance = this.endlessDistance;
        dirty = true;
      }
      if (this.bonesCollected > this.records.endlessBestBones) {
        this.records.endlessBestBones = this.bonesCollected;
        dirty = true;
      }
      if (dirty) {
        void saveRecords(this.records);
      }
      if (this.endlessNewBest) {
        crazyGames.happytime();
      }
    }

    this.audio.play('dog_caught', 0.8, 0.0);
    if (navigator.vibrate) {
      try {
        navigator.vibrate([40, 30, 60]);
      } catch {
        // ignore
      }
    }
    this.emitState();
    this.ui.onCaught(reason);
  }

  private updateCatVisual(dt: number): void {
    const cat = this.world.cat;
    if (!cat) return;

    cat.root.position.set(this.px, this.py, this.pz);
    cat.root.rotation.y = this.catYaw;

    // Joyful celebratory dance when reaching the fish bucket!
    if (
      this.screen === 'celebrating' ||
      this.screen === 'level_complete' ||
      this.screen === 'victory'
    ) {
      const t = this.celebrationTimer;
      const hopPhase = t * Math.PI * 2.3;
      const hop = Math.abs(Math.sin(hopPhase));
      const heightBoost = this.screen === 'celebrating' ? 0.64 : 0.34;
      cat.visual.position.y = hop * heightBoost;

      // Joyful double 360° celebratory spin during the initial showcase, then happy sway
      const spinDur = 1.55;
      if (t < spinDur) {
        const u = t / spinDur;
        const ease = 1 - Math.pow(1 - u, 3);
        cat.visual.rotation.y = ease * Math.PI * 4;
      } else {
        cat.visual.rotation.y = Math.sin((t - spinDur) * 3.2) * 0.24;
      }
      cat.visual.rotation.x = -0.14 * hop;
      cat.visual.rotation.z = Math.sin(t * 7.5) * 0.1;

      // Squash & stretch on each happy bounce
      const stretch = hop > 0.25 ? 1 + (hop - 0.25) * 0.18 : 1 - (0.25 - hop) * 0.55;
      const widen = 1 / Math.sqrt(Math.max(0.7, stretch));
      cat.visual.scale.set(widen, stretch, widen);

      // Excited front paw celebration waves & back leg hop kicks
      const pawWave = Math.sin(t * 15.0) * 0.65;
      if (cat.legFL) cat.legFL.rotation.x = -0.75 + pawWave * 0.45;
      if (cat.legFR) cat.legFR.rotation.x = -0.75 - pawWave * 0.45;
      if (cat.legBL) cat.legBL.rotation.x = 0.45 * hop;
      if (cat.legBR) cat.legBR.rotation.x = 0.45 * hop;

      // Rapid happy tail wag & joyful head bob
      if (cat.tail) {
        cat.tail.rotation.z = Math.sin(t * 18.0) * 0.52;
        cat.tail.rotation.x = 0.22;
      }
      if (cat.head) {
        cat.head.rotation.y = Math.sin(t * 6.5) * 0.18;
        cat.head.rotation.z = Math.sin(t * 8.0) * 0.14;
      }

      cat.landingShadow.visible = true;
      cat.landingShadow.position.set(this.px, this.py + 0.025, this.pz);
      const shadowScale = THREE.MathUtils.clamp(1.0 - hop * 0.32, 0.5, 1.0);
      cat.landingShadow.scale.setScalar(shadowScale);
      return;
    }

    cat.visual.rotation.y = 0;
    cat.visual.rotation.z = 0;

    const speed = Math.hypot(this.vx, this.vz);
    if (this.grounded && speed > 0.35) {
      this.runCycle += dt * (8 + speed * 1.4);
      const swing = Math.sin(this.runCycle) * 0.65;
      if (cat.legFL) cat.legFL.rotation.x = swing;
      if (cat.legBR) cat.legBR.rotation.x = swing;
      if (cat.legFR) cat.legFR.rotation.x = -swing;
      if (cat.legBL) cat.legBL.rotation.x = -swing;
      cat.visual.position.y = Math.abs(Math.sin(this.runCycle)) * 0.06;
    } else if (!this.grounded) {
      const pitch = THREE.MathUtils.clamp(this.vy * 0.035, -0.35, 0.35);
      if (cat.legFL) cat.legFL.rotation.x = -0.55;
      if (cat.legFR) cat.legFR.rotation.x = -0.55;
      if (cat.legBL) cat.legBL.rotation.x = 0.55;
      if (cat.legBR) cat.legBR.rotation.x = 0.55;
      cat.visual.rotation.x = pitch;
    } else {
      if (cat.legFL) cat.legFL.rotation.x = THREE.MathUtils.lerp(cat.legFL.rotation.x, 0, dt * 10);
      if (cat.legFR) cat.legFR.rotation.x = THREE.MathUtils.lerp(cat.legFR.rotation.x, 0, dt * 10);
      if (cat.legBL) cat.legBL.rotation.x = THREE.MathUtils.lerp(cat.legBL.rotation.x, 0, dt * 10);
      if (cat.legBR) cat.legBR.rotation.x = THREE.MathUtils.lerp(cat.legBR.rotation.x, 0, dt * 10);
      cat.visual.position.y = 0;
    }

    if (this.grounded) {
      cat.visual.rotation.x = THREE.MathUtils.lerp(cat.visual.rotation.x, 0, dt * 12);
    }

    if (this.squashTimer > 0) {
      this.squashTimer = Math.max(0, this.squashTimer - dt);
      const t = this.squashTimer / 0.16;
      cat.visual.scale.set(1 + t * 0.18, 1 - t * 0.22, 1 + t * 0.18);
    } else {
      cat.visual.scale.set(1, 1, 1);
    }

    if (cat.tail) {
      cat.tail.rotation.z = Math.sin(this.totalAnimTime * 4.5) * 0.24;
      cat.tail.rotation.x = 0;
    }
    if (cat.head) {
      cat.head.rotation.y = Math.sin(this.totalAnimTime * 1.8) * 0.08;
      cat.head.rotation.z = 0;
    }

    const shadowY = this.world.getSurfaceHeightBelow(this.px, this.pz, this.py, 0.28);
    if (shadowY === null) {
      cat.landingShadow.visible = false;
    } else {
      cat.landingShadow.visible = true;
      const heightAbove = Math.max(0, this.py - shadowY);
      cat.landingShadow.position.set(this.px, shadowY + 0.025, this.pz);
      const shadowScale = THREE.MathUtils.clamp(1.0 - heightAbove * 0.14, 0.38, 1.0);
      cat.landingShadow.scale.setScalar(shadowScale);
    }
  }

  private updateCamera(dt: number, snap = false): void {
    const lvl = this.currentLevel;

    // Festive hero camera sweep around the celebrating cat and golden fish bucket
    if (
      this.screen === 'celebrating' ||
      this.screen === 'level_complete' ||
      this.screen === 'victory'
    ) {
      const goal = lvl.goalBucketPos;
      const orbitAngle = Math.sin(this.celebrationTimer * 0.85) * 0.42;
      const dist = 4.35;
      const goalX = THREE.MathUtils.clamp(
        goal.x + Math.sin(orbitAngle) * dist,
        -lvl.halfWidth + 0.8,
        lvl.halfWidth - 0.8
      );
      const goalY = goal.y + 2.15;
      const goalZ = goal.z + Math.cos(orbitAngle) * dist + 0.7;
      this.tmpCamGoal.set(goalX, goalY, goalZ);
      this.tmpTargetGoal.set(goal.x, goal.y + 0.88, goal.z + 0.42);
      const smooth = Math.min(1, dt * 5.2);
      this.camPos.lerp(this.tmpCamGoal, smooth);
      this.camTarget.lerp(this.tmpTargetGoal, smooth);
      this.camera.position.copy(this.camPos);
      this.camera.lookAt(this.camTarget);
      return;
    }

    const isEndless = this.mode === 'endless';
    const inBasement = isEndless && this.py < -0.6;
    const effectivePitch = inBasement ? Math.min(this.camPitch, 0.2) : this.camPitch;
    const baseCamDist = inBasement ? 4.35 : DEFAULT_CAM_DIST;

    const anchorX = this.px;
    const anchorY = this.py + (inBasement ? 0.78 : 0.98);
    const anchorZ = this.pz;

    const cosPitch = Math.cos(effectivePitch);
    const dirX = Math.sin(this.camYaw) * cosPitch;
    const dirY = Math.sin(effectivePitch);
    const dirZ = Math.cos(this.camYaw) * cosPitch;

    const rayDx = dirX * baseCamDist;
    const rayDy = dirY * baseCamDist;
    const rayDz = dirZ * baseCamDist;

    // Open-air levels (Rooftop Skyline, Harbor Docks) allow camera past side edges for scenic framing
    const hasSideWalls = isEndless ? true : lvl.hasSideWalls;
    const halfWidth = isEndless ? ENDLESS_HALF_WIDTH : lvl.halfWidth;
    const minWallX = inBasement
      ? -1.85
      : hasSideWalls
        ? -halfWidth + CAM_WALL_PAD
        : -halfWidth - 7.5;
    const maxWallX = inBasement
      ? 1.85
      : hasSideWalls
        ? halfWidth - CAM_WALL_PAD
        : halfWidth + 7.5;
    const minWallY = inBasement ? -2.05 : 0.65;
    const maxWallY = inBasement ? -0.35 : !isEndless && lvl.theme === 'subway' ? 8.1 : 18.0;
    const minWallZ = isEndless
      ? -1_000_000
      : hasSideWalls
        ? lvl.endZ + CAM_WALL_PAD
        : lvl.endZ - 8.5;
    const maxWallZ = isEndless
      ? this.endlessBackLimitZ + 0.95 - CAM_WALL_PAD
      : hasSideWalls
        ? lvl.startZ + 0.95 - CAM_WALL_PAD
        : lvl.startZ + 8.5;

    let tBest = 1.0;
    if (rayDx > 1e-6) {
      tBest = Math.min(tBest, (maxWallX - anchorX) / rayDx);
    } else if (rayDx < -1e-6) {
      tBest = Math.min(tBest, (minWallX - anchorX) / rayDx);
    }
    if (rayDy > 1e-6) {
      tBest = Math.min(tBest, (maxWallY - anchorY) / rayDy);
    } else if (rayDy < -1e-6) {
      tBest = Math.min(tBest, (minWallY - anchorY) / rayDy);
    }
    if (rayDz > 1e-6) {
      tBest = Math.min(tBest, (maxWallZ - anchorZ) / rayDz);
    } else if (rayDz < -1e-6) {
      tBest = Math.min(tBest, (minWallZ - anchorZ) / rayDz);
    }
    tBest = Math.max(0, tBest);

    for (const p of this.world.runtimePlatforms) {
      const hitT = raySegmentAABBHit(
        anchorX,
        anchorY,
        anchorZ,
        rayDx,
        rayDy,
        rayDz,
        p.x - p.w * 0.5 - CAM_PLATFORM_PAD,
        p.y - CAM_PLATFORM_PAD,
        p.z - p.d * 0.5 - CAM_PLATFORM_PAD,
        p.x + p.w * 0.5 + CAM_PLATFORM_PAD,
        p.y + p.h + CAM_PLATFORM_PAD,
        p.z + p.d * 0.5 + CAM_PLATFORM_PAD
      );
      if (hitT !== null && hitT < tBest) {
        tBest = hitT;
      }
    }

    const targetDist = Math.max(MIN_CAM_DIST, tBest * baseCamDist);
    this.camOccluded = targetDist < baseCamDist - 0.15;

    if (snap) {
      this.camDist = targetDist;
    } else if (targetDist < this.camDist) {
      this.camDist = THREE.MathUtils.lerp(this.camDist, targetDist, Math.min(1, dt * 18.0));
    } else {
      this.camDist = THREE.MathUtils.lerp(this.camDist, targetDist, Math.min(1, dt * 5.5));
    }

    const goalX = THREE.MathUtils.clamp(anchorX + dirX * this.camDist, minWallX, maxWallX);
    const goalY = THREE.MathUtils.clamp(anchorY + dirY * this.camDist, minWallY, maxWallY);
    const goalZ = THREE.MathUtils.clamp(anchorZ + dirZ * this.camDist, minWallZ, maxWallZ);
    this.tmpCamGoal.set(goalX, goalY, goalZ);

    const lookAhead = 1.15 * (this.camDist / baseCamDist);
    this.tmpTargetGoal.set(
      this.px - Math.sin(this.camYaw) * lookAhead,
      this.py + (inBasement ? 0.78 : 1.02),
      this.pz - Math.cos(this.camYaw) * lookAhead
    );

    if (snap) {
      this.camPos.copy(this.tmpCamGoal);
      this.camTarget.copy(this.tmpTargetGoal);
    } else {
      const posSmooth = Math.min(1, dt * (this.camOccluded ? 15.0 : 10.0));
      const tgtSmooth = Math.min(1, dt * 11.0);
      this.camPos.lerp(this.tmpCamGoal, posSmooth);
      this.camTarget.lerp(this.tmpTargetGoal, tgtSmooth);
    }

    this.camera.position.copy(this.camPos);
    this.camera.lookAt(this.camTarget);
  }

  private getRunTotalBones(): number {
    return this.levelBonesRecord.reduce((sum, n) => sum + n, 0);
  }

  public getState(): GameState {
    const alertedDogs = this.world.dogs.filter(
      (d) => d.state === 'alert' || d.state === 'chase'
    ).length;
    const runTotal = this.getRunTotalBones();
    const isEndless = this.mode === 'endless';
    const campaignScore =
      runTotal * 100 +
      (this.screen === 'level_complete' ? 300 : 0) +
      (this.screen === 'victory' ? 500 : 0);

    const dailyDef = this.activeDailyChallenge ?? this.todayDailyChallenge;
    const dailyProg = formatDailyProgress(
      dailyDef,
      this.activeDailyChallenge ? this.bonesCollected : 0,
      this.activeDailyChallenge ? this.endlessDistance : 0,
      this.activeDailyChallenge ? this.elapsedTime : 0
    );
    const claimedToday = this.records.completedDailyDates.includes(dailyDef.dateKey);

    return {
      screen: this.screen,
      mode: this.mode,
      levelIndex: this.currentLevelIndex,
      levelNumber: isEndless ? 0 : this.currentLevel.number,
      levelName: isEndless
        ? this.activeDailyChallenge
          ? `Daily: ${this.activeDailyChallenge.title}`
          : 'Endless Alley'
        : this.currentLevel.name,
      totalLevels: LEVELS.length,
      completedLevelsCount: this.getCompletedLevelsCount(),
      score: isEndless ? this.endlessScore : campaignScore,
      bonesCollected: this.bonesCollected,
      totalBones: isEndless ? 0 : this.currentLevel.fishBones.length,
      runTotalBones: runTotal,
      runTotalPossibleBones: TOTAL_ALL_BONES,
      lives: this.screen === 'gameover' ? 0 : 1,
      paddedPaws: this.paddedPaws,
      paddedPawsCost: getPaddedPawsUnlockCost(
        this.records.upgrades.velvet_stealth,
        PADDED_PAWS_COST
      ),
      elapsedTime: Math.round(this.elapsedTime * 10) / 10,
      timeLimit: THREE_STAR_TIME_LIMIT,
      bestBones: this.records.bestBones,
      starCurrency: this.records.starCurrency,
      fishBoneCurrency: this.records.fishBoneCurrency,
      bestStarsByLevel: [...this.records.bestStarsByLevel],
      unlockedLevels: LEVELS.map((_, idx) => this.isLevelUnlocked(idx)),
      ownedSkins: [...this.records.ownedSkins],
      equippedSkin: this.records.equippedSkin,
      ownedHats: [...this.records.ownedHats],
      equippedHat: this.records.equippedHat,
      ownedTrails: [...this.records.ownedTrails],
      equippedTrail: this.records.equippedTrail,
      upgrades: { ...this.records.upgrades },
      lastStarResult: this.lastStarResult,
      alertedDogs,
      endlessDistance: this.endlessDistance,
      endlessScore: this.endlessScore,
      endlessBestScore: this.records.endlessBestScore,
      endlessBestDistance: this.records.endlessBestDistance,
      endlessBestBones: this.records.endlessBestBones,
      endlessBestTimeSec: this.records.endlessBestTimeSec,
      endlessNewBest: this.endlessNewBest,
      endlessRunSubmitted: this.endlessRunSubmitted,
      endlessLastSubmittedId: this.endlessLastSubmittedId,
      endlessSegmentsActive: this.endlessActiveSegments.length,
      dailyChallenge: {
        dateKey: dailyDef.dateKey,
        seed: dailyDef.seed,
        id: dailyDef.id,
        title: dailyDef.title,
        tagline: dailyDef.tagline,
        description: dailyDef.description,
        goalType: dailyDef.goalType,
        goalTarget: dailyDef.goalTarget,
        goalLabel: dailyDef.goalLabel,
        bonusBones: dailyDef.bonusBones,
        accentColor: dailyDef.accentColor,
        active: Boolean(this.activeDailyChallenge),
        claimedToday,
        goalMetThisRun: this.dailyGoalMetThisRun,
        bonusAwardedThisRun: this.dailyBonusAwardedThisRun,
        progressLabel: dailyProg.label,
      },
      playerNickname: this.records.playerNickname,
      endlessLeaderboard: [...this.records.endlessLeaderboard],
      player: {
        x: Math.round(this.px * 100) / 100,
        y: Math.round(this.py * 100) / 100,
        z: Math.round(this.pz * 100) / 100,
        vy: Math.round(this.vy * 100) / 100,
        grounded: this.grounded,
        paddedPaws: this.paddedPaws,
        onGroundFloor: this.py < 0.15,
      },
      camera: {
        yaw: Math.round(this.camYaw * 1000) / 1000,
        pitch: Math.round(this.camPitch * 1000) / 1000,
        dist: Math.round(this.camDist * 100) / 100,
        occluded: this.camOccluded,
      },
      performance: {
        mobileMode: this.mobileMode,
        pixelRatio: Math.round(this.renderer.getPixelRatio() * 100) / 100,
        shadowMapSize: this.world.getShadowMapSize(),
        avgFps: Math.round(this.avgFps),
      },
      crazyGames: (() => {
        const snap = crazyGames.getSnapshot();
        return {
          available: snap.available,
          initialized: snap.initialized,
          environment: snap.environment,
          loadingActive: snap.loadingActive,
          gameplayActive: snap.gameplayActive,
          muteAudio: snap.muteAudio,
        };
      })(),
    };
  }

  private emitState(): void {
    const st = this.getState();
    if (window.game) {
      window.game.state = st;
    }
    this.ui.onStateChange(st);
  }

  private syncHandleState(): void {
    if (window.game) {
      window.game.state = this.getState();
    }
  }

  private registerWindowHandle(): void {
    const handle: GameHandle = {
      state: this.getState(),
      sim: (seconds: number) => {
        const steps = Math.max(1, Math.round(seconds / FIXED_DT));
        for (let i = 0; i < steps; i++) {
          this.stepSimulation(FIXED_DT);
        }
        this.renderer.render(this.scene, this.camera);
        this.emitState();
      },
      pause: () => {
        this.setPaused(true);
      },
      resume: () => {
        this.setPaused(false);
      },
      start: () => this.startGame(),
      startEndless: () => this.startEndlessMode(),
      startDailyChallenge: (dateKeyOverride?: string) => this.startDailyChallenge(dateKeyOverride),
      retry: () => this.retryGame(),
      selectLevel: (index: number) => this.selectLevel(index, this.screen === 'playing'),
      previewLevel: (index: number) => {
        if (!this.ready) return;
        this.mode = 'campaign';
        const clamped = Math.max(0, Math.min(LEVELS.length - 1, Math.floor(index)));
        this.currentLevelIndex = clamped;
        this.currentLevel = LEVELS[clamped];
        this.world.loadLevel(this.currentLevel);
        this.resetRunState();
        this.screen = 'playing';
        this.paused = false;
        this.emitState();
      },
      nextLevel: () => this.nextLevel(),
      teleportTo: (x: number, y: number, z: number) => {
        this.px = x;
        this.py = y;
        this.pz = z;
        this.vx = 0;
        this.vy = 0;
        this.vz = 0;
        this.grounded = true;
        if (this.mode === 'endless') {
          this.endlessMinZ = Math.min(this.endlessMinZ, this.pz);
          this.endlessDistance = Math.max(0, Math.floor(ENDLESS_SPAWN.z - this.endlessMinZ));
          this.endlessScore = this.endlessDistance * 10 + this.bonesCollected * 50;
          this.updateEndlessStreaming();
        }
        this.updateCatVisual(0);
        this.updateCamera(1, true);
        this.emitState();
      },
      teleportToGoal: () => {
        const goal = this.currentLevel.goalBucketPos;
        this.px = goal.x;
        this.py = goal.y;
        this.pz = goal.z + 1.2;
        this.checkGoal();
      },
      collectNearestBone: () => {
        const next = this.world.bones.find((b) => !b.collected);
        if (!next) return false;
        this.px = next.x;
        this.py = next.baseY - 0.3;
        this.pz = next.z;
        this.stepCollectibles();
        return true;
      },
      collectAllBones: () => {
        for (const b of this.world.bones) {
          if (!b.collected) {
            b.collected = true;
            b.mesh.visible = false;
            this.bonesCollected++;
          }
        }
        if (this.mode === 'campaign') {
          this.levelBonesRecord[this.currentLevelIndex] = Math.max(
            this.levelBonesRecord[this.currentLevelIndex],
            this.bonesCollected
          );
        }
        this.emitState();
      },
      grantPaddedPaws: () => this.grantPaddedPaws(),
      buySkin: (skinId: string) => this.buySkin(skinId),
      equipSkin: (skinId: string) => this.equipSkin(skinId),
      buyHat: (hatId: string) => this.buyHat(hatId),
      equipHat: (hatId: string) => this.equipHat(hatId),
      buyTrail: (trailId: string) => this.buyTrail(trailId),
      equipTrail: (trailId: string) => this.equipTrail(trailId),
      buyUpgrade: (upgradeId: MarketUpgradeId) => this.buyUpgrade(upgradeId),
      addStars: (amount: number) => {
        this.records.starCurrency = Math.max(0, this.records.starCurrency + Math.floor(amount));
        void saveRecords(this.records);
        this.emitState();
      },
      addFishBones: (amount: number) => {
        this.records.fishBoneCurrency = Math.max(
          0,
          this.records.fishBoneCurrency + Math.floor(amount)
        );
        void saveRecords(this.records);
        this.emitState();
      },
      setElapsedTime: (seconds: number) => {
        this.elapsedTime = Math.max(0, seconds);
        this.lastHudSecond = Math.floor(this.elapsedTime);
        this.emitState();
      },
      setLevelStars: (index: number, stars: number) => {
        const idx = Math.floor(index);
        if (idx < 0 || idx >= LEVELS.length) return;
        this.records.bestStarsByLevel[idx] = Math.max(0, Math.min(3, Math.floor(stars)));
        void saveRecords(this.records);
        this.emitState();
      },
      setTouchMove: (x: number, y: number) => this.setTouchMove(x, y),
      triggerTouchJump: () => this.triggerTouchJump(),
      submitEndlessScore: (nickname?: string) => this.submitEndlessScore(nickname),
      setPlayerNickname: (nickname: string) => this.setPlayerNickname(nickname),
      triggerEndlessGameOver: (reason = 'Buster caught you on the cobblestones!') => {
        if (this.mode === 'endless' && this.screen === 'playing') {
          this.triggerCaught(reason);
        }
      },
    };
    window.game = handle;
  }
}
