import {
  DogPatrolDef,
  FishBoneDef,
  GroundZoneDef,
  LampDef,
  LevelDef,
  LevelTheme,
  PlatformDef,
  PlatformKind,
} from './types';

interface LevelBlueprint {
  number: number;
  id: string;
  name: string;
  shortDesc: string;
  theme: LevelTheme;
  skyColor?: number;
  fogColor?: number;
  seed: number;
  difficulty: number; // 0.25 .. 1.0
  movingCount: number;
  dogCount: number;
  boneCount: number;
  hasChasms: boolean;
  pattern: 'zigzag' | 'dual' | 'bridge' | 'gauntlet';
  dogNames: string[];
  completeSubtitle: string;
}

function makeRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

interface ThemePreset {
  halfWidth: number;
  hasSideWalls: boolean;
  fallDeathY: number;
  fallReason: string;
  caughtSurfaceName: string;
  groundKinds: PlatformKind[];
  highKind: PlatformKind;
  movingKind: PlatformKind;
  goalKind: PlatformKind;
  accentColors: number[];
  lampColors: number[];
}

const THEME_PRESETS: Record<LevelTheme, ThemePreset> = {
  alley: {
    halfWidth: 6.4,
    hasSideWalls: true,
    fallDeathY: -6.0,
    fallReason: 'You tumbled out of the alley!',
    caughtSurfaceName: 'cobblestones',
    groundKinds: ['awning', 'steam_pipe', 'stepping_pillar', 'dumpster', 'balance_beam', 'trash_can'],
    highKind: 'fire_escape',
    movingKind: 'fire_escape',
    goalKind: 'goal_ledge',
    accentColors: [0xffbe63, 0xffd27a],
    lampColors: [0xffbe63, 0xffcf78],
  },
  rooftop: {
    halfWidth: 7.4,
    hasSideWalls: false,
    fallDeathY: -3.5,
    fallReason: 'You slipped off the moonlit rooftops! Stick to vents, skylights, and catwalks.',
    caughtSurfaceName: 'rooftop',
    groundKinds: ['vent', 'skylight', 'steam_pipe', 'ac_unit', 'balance_beam'],
    highKind: 'fire_escape',
    movingKind: 'plank',
    goalKind: 'water_tower',
    accentColors: [0x8cb4f5, 0xffdc85],
    lampColors: [0xffcf80, 0x9fd0ff],
  },
  harbor: {
    halfWidth: 8.2,
    hasSideWalls: false,
    fallDeathY: -1.15,
    fallReason: 'Splash! You fell into the harbor water! Stay on the pier and containers.',
    caughtSurfaceName: 'wooden pier',
    groundKinds: ['barrel', 'container', 'stepping_pillar', 'balance_beam', 'crate'],
    highKind: 'plank',
    movingKind: 'plank',
    goalKind: 'crane_platform',
    accentColors: [0xb84638, 0x2e648c, 0x2a7b6f, 0xc98a2c],
    lampColors: [0xffb85c, 0xffcf80],
  },
  market: {
    halfWidth: 6.8,
    hasSideWalls: true,
    fallDeathY: -5.0,
    fallReason: 'You tumbled out of the night market!',
    caughtSurfaceName: 'market stones',
    groundKinds: ['market_stall', 'awning', 'barrel', 'balance_beam'],
    highKind: 'fire_escape',
    movingKind: 'plank',
    goalKind: 'goal_ledge',
    accentColors: [0xd6453a, 0x2a8c82, 0xe38c2b, 0xb83758],
    lampColors: [0xff9d47, 0xff704d, 0xffb84d],
  },
  subway: {
    halfWidth: 7.0,
    hasSideWalls: true,
    fallDeathY: -4.5,
    fallReason: 'You dropped into the subway track pit!',
    caughtSurfaceName: 'station tiles',
    groundKinds: ['bench', 'utility_box', 'steam_pipe', 'pillar'],
    highKind: 'fire_escape',
    movingKind: 'neon_ledge',
    goalKind: 'goal_ledge',
    accentColors: [0x4be8be, 0x6fd9ff],
    lampColors: [0xc4f4ff, 0xffd28a],
  },
  courtyard: {
    halfWidth: 7.2,
    hasSideWalls: true,
    fallDeathY: -5.0,
    fallReason: 'You tumbled out of the neon courtyard!',
    caughtSurfaceName: 'courtyard pavers',
    groundKinds: ['planter', 'awning', 'ac_unit', 'stepping_pillar', 'dumpster'],
    highKind: 'neon_ledge',
    movingKind: 'neon_ledge',
    goalKind: 'neon_ledge',
    accentColors: [0x00e5ff, 0xff3b9a, 0xffcf40, 0x4bffb8],
    lampColors: [0xff52b8, 0x38e8ff, 0xffb84d],
  },
  construction: {
    halfWidth: 7.6,
    hasSideWalls: false,
    fallDeathY: -3.8,
    fallReason: 'You fell off the steel scaffolding! Watch your footing on moving girders.',
    caughtSurfaceName: 'concrete deck',
    groundKinds: ['balance_beam', 'container', 'steam_pipe', 'utility_box', 'barrel'],
    highKind: 'fire_escape',
    movingKind: 'plank',
    goalKind: 'crane_platform',
    accentColors: [0xe6a825, 0xd96b27, 0x3e6f8c, 0xc98a2c],
    lampColors: [0xffd27a, 0xffa84d],
  },
  park: {
    halfWidth: 7.4,
    hasSideWalls: false,
    fallDeathY: -3.2,
    fallReason: 'You tumbled off the terraced park walkway!',
    caughtSurfaceName: 'park path',
    groundKinds: ['planter', 'bench', 'stepping_pillar', 'balance_beam', 'awning'],
    highKind: 'plank',
    movingKind: 'plank',
    goalKind: 'goal_ledge',
    accentColors: [0x4be8be, 0xffd27a, 0x80e0a7],
    lampColors: [0xffe09c, 0x9effc8],
  },
  volcano: {
    halfWidth: 7.6,
    hasSideWalls: false,
    fallDeathY: -1.15,
    fallReason: 'Hot paws! You fell into the bubbling magma! Stick to basalt rocks and ledges.',
    caughtSurfaceName: 'volcanic basalt',
    groundKinds: ['obsidian_block', 'stepping_pillar', 'steam_pipe', 'balance_beam'],
    highKind: 'magma_ledge',
    movingKind: 'magma_ledge',
    goalKind: 'volcano_altar',
    accentColors: [0xff6a24, 0xffa62b, 0xff451a, 0xffcf40],
    lampColors: [0xff6f2b, 0xffa038, 0xff4d1f],
  },
  amusement_park: {
    halfWidth: 7.4,
    hasSideWalls: false,
    fallDeathY: -4.2,
    fallReason: 'You tumbled off the carnival boardwalk!',
    caughtSurfaceName: 'carnival boardwalk',
    groundKinds: ['carnival_booth', 'carousel_deck', 'awning', 'stepping_pillar'],
    highKind: 'carousel_deck',
    movingKind: 'carousel_deck',
    goalKind: 'carnival_arch',
    accentColors: [0xff4b6e, 0x2ec4e6, 0xffd23f, 0x6ce87a, 0xc46dff],
    lampColors: [0xffd86b, 0xff5c8a, 0x4be8ff, 0xff9f40],
  },
  battlefield: {
    halfWidth: 7.4,
    hasSideWalls: false,
    fallDeathY: -4.2,
    fallReason: 'You slipped into the outer trench!',
    caughtSurfaceName: 'trench earth',
    groundKinds: ['sandbag_wall', 'barricade', 'balance_beam', 'stepping_pillar'],
    highKind: 'plank',
    movingKind: 'plank',
    goalKind: 'watchtower',
    accentColors: [0xd99b38, 0xc7632a, 0x6f7d58, 0xb8864b],
    lampColors: [0xffb454, 0xffcf78, 0xff8d3b],
  },
  ancient_temple: {
    halfWidth: 7.4,
    hasSideWalls: false,
    fallDeathY: -4.2,
    fallReason: 'You fell off the ancient temple causeway!',
    caughtSurfaceName: 'carved sandstone',
    groundKinds: ['temple_block', 'temple_pillar', 'balance_beam', 'stepping_pillar'],
    highKind: 'temple_block',
    movingKind: 'temple_block',
    goalKind: 'temple_altar',
    accentColors: [0x3be8a0, 0xf2c14e, 0x4bd8c2, 0xd49b35],
    lampColors: [0xffb84d, 0x4bffb8, 0xffcf70],
  },
  ice_cavern: {
    halfWidth: 7.6,
    hasSideWalls: false,
    fallDeathY: -1.8,
    fallReason: 'Brrr! You slipped into the frozen glacial rift! Stick to ice blocks and bridges.',
    caughtSurfaceName: 'glacial ice',
    groundKinds: ['ice_block', 'crystal_pillar', 'balance_beam', 'stepping_pillar'],
    highKind: 'ice_bridge',
    movingKind: 'ice_bridge',
    goalKind: 'ice_bridge',
    accentColors: [0x6be8ff, 0x9ed8ff, 0x73fff0, 0x99a8ff],
    lampColors: [0x7ceeff, 0xa8d8ff, 0x7bffde],
  },
};

function dimsForKind(
  kind: PlatformKind,
  rng: () => number,
  colors: number[]
): { w: number; h: number; d: number; loudness: number; color?: number; baseY?: number; bouncePower?: number } {
  const pickColor = () => colors[Math.floor(rng() * colors.length)];
  switch (kind) {
    case 'crate':
      return { w: 1.55, h: 1.15 + rng() * 0.25, d: 1.55, loudness: 0.75 };
    case 'trash_can':
      return { w: 1.25, h: 1.15, d: 1.25, loudness: 1.0 };
    case 'dumpster':
      return { w: 2.5, h: 1.45, d: 1.7, loudness: 1.15 };
    case 'ac_unit':
      return { w: 1.9, h: 1.3 + rng() * 0.25, d: 1.8, loudness: 0.9 };
    case 'vent':
      return { w: 2.1, h: 1.25 + rng() * 0.2, d: 1.9, loudness: 0.9 };
    case 'skylight':
      return { w: 2.45, h: 1.2, d: 2.25, loudness: 0.7 };
    case 'container':
      return { w: 2.5, h: 1.75 + rng() * 0.2, d: 4.4, loudness: 1.1, color: pickColor() };
    case 'barrel':
      return { w: 1.3, h: 1.18, d: 1.3, loudness: 0.8 };
    case 'market_stall':
      return { w: 2.8, h: 1.75 + rng() * 0.15, d: 3.8, loudness: 0.65, color: pickColor() };
    case 'bench':
      return { w: 1.6, h: 1.0, d: 3.1, loudness: 0.6 };
    case 'utility_box':
      return { w: 2.0, h: 1.55 + rng() * 0.2, d: 2.3, loudness: 0.95 };
    case 'pillar':
      return { w: 1.7, h: 1.5, d: 1.7, loudness: 0.85 };
    case 'planter':
      return { w: 2.3, h: 1.15 + rng() * 0.2, d: 2.3, loudness: 0.6 };
    case 'neon_ledge':
      return { w: 2.6, h: 0.35, d: 2.2, loudness: 0.65, color: pickColor() };
    case 'obsidian_block':
      return { w: 2.1, h: 1.3 + rng() * 0.3, d: 2.1, loudness: 0.85, color: pickColor() };
    case 'magma_ledge':
      return { w: 2.5, h: 0.36, d: 2.3, loudness: 0.7, color: pickColor() };
    case 'carnival_booth':
      return { w: 2.6, h: 1.68 + rng() * 0.18, d: 2.8, loudness: 0.65, color: pickColor() };
    case 'carousel_deck':
      return { w: 2.25, h: 1.25 + rng() * 0.25, d: 2.25, loudness: 0.65, color: pickColor() };
    case 'sandbag_wall':
      return { w: 2.45, h: 1.2 + rng() * 0.25, d: 1.75, loudness: 0.55 };
    case 'barricade':
      return { w: 2.3, h: 1.45 + rng() * 0.22, d: 1.9, loudness: 0.95, color: pickColor() };
    case 'temple_block':
      return { w: 2.2, h: 1.3 + rng() * 0.28, d: 2.2, loudness: 0.75, color: pickColor() };
    case 'temple_pillar':
      return { w: 1.65, h: 1.5 + rng() * 0.25, d: 1.65, loudness: 0.8, color: pickColor() };
    case 'ice_block':
      return { w: 2.2, h: 1.25 + rng() * 0.28, d: 2.2, loudness: 0.7, color: pickColor() };
    case 'crystal_pillar':
      return { w: 1.75, h: 1.45 + rng() * 0.25, d: 1.75, loudness: 0.8, color: pickColor() };
    case 'ice_bridge':
      return { w: 2.5, h: 0.34, d: 2.3, loudness: 0.65, color: pickColor() };
    case 'bounce_pad':
      return { w: 1.5, h: 0.75, d: 1.5, loudness: 0.25, color: pickColor(), bouncePower: 1.42 };
    case 'balance_beam':
      return { w: 1.05, h: 0.28, d: 3.1, loudness: 0.6, color: pickColor(), baseY: 1.05 };
    case 'steam_pipe':
      return { w: 0.95, h: 0.45, d: 3.2, loudness: 0.85, baseY: 1.05 };
    case 'awning':
      return { w: 2.15, h: 1.35 + rng() * 0.2, d: 2.15, loudness: 0.3, color: pickColor() };
    case 'stepping_pillar':
      return { w: 1.55, h: 1.3 + rng() * 0.28, d: 1.55, loudness: 0.75, color: pickColor() };
    default:
      return { w: 2.3, h: 0.28, d: 2.2, loudness: 0.65 };
  }
}

function buildLevelFromBlueprint(bp: LevelBlueprint): LevelDef {
  const rng = makeRng(bp.seed);
  const preset = THEME_PRESETS[bp.theme];
  const prefix = `l${bp.number}`;
  const startZ = 5.5;
  const endZ = -85.0;

  // Ground zones (3 decks with 2 chasms for chasm levels, or single deck)
  const deckHalfW = bp.theme === 'harbor' ? 6.1 : Math.min(preset.halfWidth, 6.4);
  const groundZones: GroundZoneDef[] = bp.hasChasms
    ? [
        { minX: -deckHalfW, maxX: deckHalfW, minZ: -20.5, maxZ: startZ, y: 0 },
        { minX: -deckHalfW, maxX: deckHalfW, minZ: -54.5, maxZ: -26.5, y: 0 },
        { minX: -deckHalfW, maxX: deckHalfW, minZ: endZ, maxZ: -60.5, y: 0 },
      ]
    : [{ minX: -deckHalfW, maxX: deckHalfW, minZ: endZ, maxZ: startZ, y: 0 }];

  const platforms: PlatformDef[] = [];
  const boneCandidates: PlatformDef[] = [];

  // Start porch
  platforms.push({
    id: `${prefix}_start`,
    kind: 'porch',
    x: 0,
    y: 0,
    z: 1.8,
    w: 5.2,
    h: 0.6,
    d: 4.2,
    loudness: 0.35,
  });

  // Main path stepping stones from z = -2.8 to z = -66.5
  const stepZs = bp.hasChasms
    ? [
        -2.8, -6.4, -10.2, -14.0, -17.8,
        // Chasm 1 bridge at -23.5
        -23.5,
        -29.2, -33.0, -37.0, -41.0, -45.2, -49.2, -52.4,
        // Chasm 2 bridge at -57.5
        -57.5,
        -63.4, -67.6,
      ]
    : [
        -2.8, -6.5, -10.4, -14.4, -18.4, -22.6, -26.8, -31.0,
        -35.2, -39.5, -43.8, -48.0, -52.2, -56.4, -60.6, -64.6, -68.4,
      ];

  // Choose which indices become moving platforms (avoid index 0 and last index)
  const movingIndices = new Set<number>();
  const candidateMoveIndices: number[] = [];
  for (let i = 2; i < stepZs.length - 1; i++) {
    candidateMoveIndices.push(i);
  }
  const desiredMoves = Math.min(bp.movingCount, candidateMoveIndices.length);
  for (let m = 0; m < desiredMoves; m++) {
    const pickPos = Math.floor(((m + 0.5) / desiredMoves) * candidateMoveIndices.length);
    const chosen = candidateMoveIndices[Math.min(candidateMoveIndices.length - 1, pickPos)];
    movingIndices.add(chosen);
  }

  let prevX = 0;
  let pawsPerch: PlatformDef | null = null;
  const maxLateral = Math.min(3.4, deckHalfW - 2.1);

  for (let i = 0; i < stepZs.length; i++) {
    const z = stepZs[i];
    const isChasmBridge = bp.hasChasms && (Math.abs(z - -23.5) < 0.5 || Math.abs(z - -57.5) < 0.5);
    const isMoving = movingIndices.has(i);

    let targetX = 0;
    if (bp.pattern === 'zigzag') {
      const sign = i % 2 === 0 ? -1 : 1;
      targetX = sign * (1.5 + rng() * (maxLateral - 1.5));
    } else if (bp.pattern === 'dual') {
      const lane = i % 3 === 0 ? -1 : i % 3 === 1 ? 1 : 0;
      targetX = lane * (1.8 + rng() * 0.9);
    } else if (bp.pattern === 'bridge') {
      targetX = Math.sin(i * 0.85 + bp.seed) * (maxLateral * 0.82);
    } else {
      // gauntlet
      const sign = i % 2 === 0 ? 1 : -1;
      targetX = sign * (1.8 + rng() * (maxLateral - 1.7));
    }

    // Clamp delta-X from previous step so every jump is comfortably reachable
    const maxStepDx = isMoving ? 2.4 : 3.2;
    const dx = Math.max(-maxStepDx, Math.min(maxStepDx, targetX - prevX));
    let x = Math.round((prevX + dx) * 10) / 10;
    x = Math.max(-maxLateral, Math.min(maxLateral, x));

    if (isChasmBridge) {
      // Guaranteed bridge spanning the 6-unit rooftop/construction chasm
      const bridgeX = Math.round(x * 0.5 * 10) / 10;
      const moveSpeed = 1.05 + bp.difficulty * 0.75;
      const bridge: PlatformDef = {
        id: `${prefix}_bridge_${i}`,
        kind: preset.movingKind,
        x: bridgeX,
        y: 0.85,
        z,
        w: isMoving ? 2.5 : 2.1,
        h: 0.28,
        d: 7.4,
        loudness: 0.65,
        color: preset.accentColors[i % preset.accentColors.length],
        move: isMoving
          ? { axis: 'x', range: 1.5, speed: moveSpeed, phase: i * 1.1 }
          : undefined,
      };
      platforms.push(bridge);
      if (!isMoving) boneCandidates.push(bridge);

      // Add a secondary static catwalk on the opposite side for route choice
      const altX = bridgeX >= 0 ? -2.7 : 2.7;
      platforms.push({
        id: `${prefix}_bridge_alt_${i}`,
        kind: 'plank',
        x: altX,
        y: 0.65,
        z,
        w: 1.55,
        h: 0.25,
        d: 7.4,
        loudness: 0.65,
      });
      prevX = bridgeX;
      continue;
    }

    if (isMoving) {
      // Moving elevated platform (lateral X or gentle vertical Y)
      const verticalMove = i % 3 === 0 && bp.difficulty >= 0.45;
      const moveSpeed = 1.15 + bp.difficulty * 0.85;
      const mx = verticalMove ? x : Math.round(x * 0.35 * 10) / 10;
      const plat: PlatformDef = {
        id: `${prefix}_move_${i}`,
        kind: preset.movingKind,
        x: mx,
        y: verticalMove ? 1.45 : 1.55,
        z,
        w: verticalMove ? 2.4 : 2.6,
        h: 0.32,
        d: 2.4,
        loudness: 0.65,
        color: preset.accentColors[i % preset.accentColors.length],
        move: verticalMove
          ? { axis: 'y', range: 0.65, speed: moveSpeed, phase: i * 0.9 }
          : { axis: 'x', range: 1.85, speed: moveSpeed, phase: i * 1.3 },
      };
      platforms.push(plat);
      prevX = mx;
      continue;
    }

    // Place 2 themed bounce pads per level (early-mid and pre-ascent) on non-moving, non-chasm steps
    const isBounceStep =
      (i === 3 || i === stepZs.length - 2) && !isChasmBridge && !isMoving;
    const kind = isBounceStep
      ? 'bounce_pad'
      : preset.groundKinds[(i + bp.seed) % preset.groundKinds.length];
    const dims = dimsForKind(kind, rng, preset.accentColors);
    // Keep depth bounded so platforms don't overlap neighbors
    const safeD = Math.min(dims.d, 3.2);
    const plat: PlatformDef = {
      id: `${prefix}_p_${i}`,
      kind,
      x,
      y: dims.baseY ?? 0,
      z,
      w: dims.w,
      h: Math.round(dims.h * 100) / 100,
      d: Math.round(safeD * 100) / 100,
      loudness: dims.loudness,
      color: dims.color,
      bouncePower: dims.bouncePower,
    };
    platforms.push(plat);
    if (kind !== 'bounce_pad') {
      boneCandidates.push(plat);
    }

    // Optional bonus side obstacle for dual-lane variety
    if (bp.pattern === 'dual' && i > 1 && i < stepZs.length - 2 && i % 3 === 1) {
      const oppX = -Math.sign(x || 1) * Math.min(maxLateral, Math.abs(x) + 0.5);
      const sideKind = preset.groundKinds[(i + 1) % preset.groundKinds.length];
      const sDims = dimsForKind(sideKind, rng, preset.accentColors);
      const sidePlat: PlatformDef = {
        id: `${prefix}_side_${i}`,
        kind: sideKind,
        x: Math.round(oppX * 10) / 10,
        y: sDims.baseY ?? 0,
        z: z + 0.4,
        w: Math.min(sDims.w, 2.0),
        h: Math.round(Math.min(sDims.h, 1.55) * 100) / 100,
        d: Math.min(sDims.d, 2.0),
        loudness: sDims.loudness,
        color: sDims.color,
      };
      platforms.push(sidePlat);
      boneCandidates.push(sidePlat);
    }

    // Attach Padded Paws perch around z = -31 .. -37
    if (!pawsPerch && z <= -30.5 && z >= -38.5) {
      const pawsSide = x >= 0 ? -1 : 1;
      const pawsX = Math.round(Math.max(-maxLateral - 0.5, Math.min(maxLateral + 0.5, x + pawsSide * 2.7)) * 10) / 10;
      pawsPerch = {
        id: `${prefix}_paws_perch`,
        kind: kind === 'market_stall' ? 'market_stall' : 'crate',
        x: pawsX,
        y: 0,
        z: z - 1.2,
        w: 1.8,
        h: 1.85,
        d: 1.8,
        loudness: 0.75,
        color: preset.accentColors[0],
      };
      platforms.push(pawsPerch);
    }

    prevX = x;
  }

  // Fallback Padded Paws perch if not created above
  if (!pawsPerch) {
    pawsPerch = {
      id: `${prefix}_paws_perch`,
      kind: 'crate',
      x: 3.4,
      y: 0,
      z: -33.0,
      w: 1.8,
      h: 1.8,
      d: 1.8,
      loudness: 0.75,
    };
    platforms.push(pawsPerch);
  }

  // Final 3-step Ascent & Goal Deck
  const asc1: PlatformDef = {
    id: `${prefix}_asc_1`,
    kind: preset.highKind,
    x: 2.8,
    y: 2.95,
    z: -72.6,
    w: 3.3,
    h: 0.35,
    d: 2.6,
    loudness: 0.65,
    color: preset.accentColors[0],
  };
  const asc2: PlatformDef = {
    id: `${prefix}_asc_2`,
    kind: preset.highKind,
    x: -1.6,
    y: 4.1,
    z: -74.8,
    w: 3.5,
    h: 0.35,
    d: 2.5,
    loudness: 0.65,
    color: preset.accentColors[1 % preset.accentColors.length],
  };
  const goalDeck: PlatformDef = {
    id: `${prefix}_goal`,
    kind: preset.goalKind,
    x: 0,
    y: 5.15,
    z: -79.8,
    w: 6.4,
    h: 0.45,
    d: 4.6,
    loudness: 0.4,
    color: 0xffd24d,
  };
  platforms.push(asc1, asc2, goalDeck);
  boneCandidates.push(asc1, asc2);

  // Place Fish Bones cleanly on reachable non-moving platforms
  const fishBones: FishBoneDef[] = [];
  const usedCoords = new Set<string>();
  const targetBones = Math.min(bp.boneCount, boneCandidates.length);
  for (let b = 0; b < targetBones; b++) {
    const idx = Math.min(
      boneCandidates.length - 1,
      Math.floor((b * boneCandidates.length) / targetBones)
    );
    const p = boneCandidates[idx];
    const key = `${p.x.toFixed(1)},${p.z.toFixed(1)}`;
    if (usedCoords.has(key)) continue;
    usedCoords.add(key);
    fishBones.push({
      id: `${prefix}_bone_${fishBones.length + 1}`,
      x: p.x,
      y: Math.round((p.y + p.h + 0.56) * 100) / 100,
      z: p.z,
    });
  }
  // If rounding skipped any, top up from remaining candidates
  for (const p of boneCandidates) {
    if (fishBones.length >= bp.boneCount) break;
    const key = `${p.x.toFixed(1)},${p.z.toFixed(1)}`;
    if (usedCoords.has(key)) continue;
    usedCoords.add(key);
    fishBones.push({
      id: `${prefix}_bone_${fishBones.length + 1}`,
      x: p.x,
      y: Math.round((p.y + p.h + 0.56) * 100) / 100,
      z: p.z,
    });
  }

  // Guard Dog Patrols scaled by difficulty, strictly inside groundZones
  const dogPatrols: DogPatrolDef[] = [];
  const patrolZones: Array<{ minZ: number; maxZ: number }> = bp.hasChasms
    ? [
        { minZ: -19.2, maxZ: -7.0 },
        { minZ: -53.0, maxZ: -28.0 },
        { minZ: -74.5, maxZ: -61.8 },
        { minZ: -44.0, maxZ: -29.0 },
        { minZ: -53.2, maxZ: -40.0 },
      ]
    : [
        { minZ: -32.0, maxZ: -15.0 },
        { minZ: -52.0, maxZ: -35.0 },
        { minZ: -73.0, maxZ: -56.0 },
        { minZ: -42.0, maxZ: -22.0 },
        { minZ: -66.0, maxZ: -46.0 },
      ];

  const dogHalfX = Math.max(2.6, deckHalfW - 1.1);
  for (let d = 0; d < bp.dogCount; d++) {
    const zone = patrolZones[d % patrolZones.length];
    const zMid = (zone.minZ + zone.maxZ) * 0.5;
    const zSpan = (zone.maxZ - zone.minZ) * 0.36;
    const xSpan = dogHalfX * (0.65 + (d % 2) * 0.18);
    const speedBoost = bp.difficulty * 0.95 + d * 0.12;
    const flip = d % 2 === 0 ? 1 : -1;

    dogPatrols.push({
      id: `${prefix}_dog_${d + 1}`,
      name: bp.dogNames[d % bp.dogNames.length],
      waypoints: [
        { x: -xSpan * flip, z: zMid + zSpan },
        { x: xSpan * flip, z: zMid + zSpan * 0.35 },
        { x: xSpan * flip * 0.85, z: zMid - zSpan },
        { x: -xSpan * flip * 0.85, z: zMid - zSpan * 0.35 },
      ],
      patrolSpeed: Math.round((2.55 + speedBoost) * 100) / 100,
      chaseSpeed: Math.round((5.1 + speedBoost * 1.05) * 100) / 100,
      visionRange: Math.round((7.7 + bp.difficulty * 1.5) * 10) / 10,
      hearingRange: Math.round((6.7 + bp.difficulty * 1.4) * 10) / 10,
      bounds: {
        minX: -dogHalfX,
        maxX: dogHalfX,
        minZ: zone.minZ,
        maxZ: zone.maxZ,
      },
    });
  }

  // Streetlamps / lights
  const lamps: LampDef[] = [];
  const lampX = bp.theme === 'subway' ? 0 : Math.min(preset.halfWidth - 0.7, 5.8);
  for (let i = 0; i < 6; i++) {
    const z = -4.0 - i * 14.0;
    const side = i % 2 === 0 ? -1 : 1;
    lamps.push({
      x: bp.theme === 'subway' ? 0 : side * lampX,
      z,
      rotY: bp.theme === 'subway' ? 0 : side * (Math.PI / 2),
      color: preset.lampColors[i % preset.lampColors.length],
    });
  }

  return {
    index: bp.number - 1,
    number: bp.number,
    id: bp.id,
    name: bp.name,
    shortDesc: bp.shortDesc,
    theme: bp.theme,
    skyColor: bp.skyColor,
    fogColor: bp.fogColor,
    halfWidth: preset.halfWidth,
    startZ,
    endZ,
    hasSideWalls: preset.hasSideWalls,
    fallDeathY: preset.fallDeathY,
    fallReason: preset.fallReason,
    caughtSurfaceName: preset.caughtSurfaceName,
    startToast: `Level ${bp.number}: ${bp.name} — Collect all ${fishBones.length} bones in 1:30 for 3★!`,
    completeSubtitle: bp.completeSubtitle,
    playerSpawn: { x: 0, y: 0.62, z: 2.0 },
    paddedPawsPos: {
      x: pawsPerch.x,
      y: Math.round((pawsPerch.y + pawsPerch.h + 0.7) * 100) / 100,
      z: pawsPerch.z,
    },
    goalBucketPos: {
      x: 0,
      y: Math.round((goalDeck.y + goalDeck.h) * 100) / 100,
      z: goalDeck.z,
    },
    groundZones,
    platforms,
    fishBones,
    dogPatrols,
    lamps,
  };
}

const EXTRA_BLUEPRINTS: LevelBlueprint[] = [
  {
    number: 7,
    id: 'steel_scaffolding',
    name: 'Steel Scaffolding',
    shortDesc: 'Floodlit construction girders, crate stacks & sliding lifts',
    theme: 'construction',
    skyColor: 0x162033,
    fogColor: 0x1a263b,
    seed: 707,
    difficulty: 0.25,
    movingCount: 1,
    dogCount: 3,
    boneCount: 15,
    hasChasms: true,
    pattern: 'zigzag',
    dogNames: ['Rivet', 'Dozer', 'Tank'],
    completeSubtitle: 'You scaled the floodlit steel girders and claimed the Crane Bucket!',
  },
  {
    number: 8,
    id: 'moonlit_park',
    name: 'Moonlit Park',
    shortDesc: 'Quiet neighborhood park with planters, benches & fireflies',
    theme: 'park',
    skyColor: 0x10212e,
    fogColor: 0x132836,
    seed: 808,
    difficulty: 0.28,
    movingCount: 1,
    dogCount: 3,
    boneCount: 15,
    hasChasms: false,
    pattern: 'dual',
    dogNames: ['Bramble', 'Clover', 'Scout'],
    completeSubtitle: 'You tiptoed across the Moonlit Park to the Gazebo Fish Bucket!',
  },
  {
    number: 9,
    id: 'carnival_boardwalk',
    name: 'Carnival Boardwalk',
    shortDesc: 'Festive amusement park booths, bunting flags & spinning lights',
    theme: 'amusement_park',
    skyColor: 0x241942,
    fogColor: 0x2a1d4d,
    seed: 909,
    difficulty: 0.32,
    movingCount: 2,
    dogCount: 3,
    boneCount: 15,
    hasChasms: false,
    pattern: 'zigzag',
    dogNames: ['Barker', 'Popcorn', 'Juggles'],
    completeSubtitle: 'You bounded across Carnival Boardwalk to the Grand Prize Arch!',
  },
  {
    number: 10,
    id: 'magma_caldera',
    name: 'Magma Caldera',
    shortDesc: 'Volcanic basalt cliffs & glowing lava chasms bridged by magma ledges',
    theme: 'volcano',
    skyColor: 0x2b1114,
    fogColor: 0x381515,
    seed: 1010,
    difficulty: 0.36,
    movingCount: 2,
    dogCount: 3,
    boneCount: 15,
    hasChasms: true,
    pattern: 'bridge',
    dogNames: ['Cinder', 'Scorch', 'Magma'],
    completeSubtitle: 'You leaped over the glowing lava of Magma Caldera to the Obsidian Altar!',
  },
  {
    number: 11,
    id: 'cargo_pier',
    name: 'Cargo Pier',
    shortDesc: 'Stacked freight containers & gliding harbor walkways',
    theme: 'harbor',
    skyColor: 0x112036,
    fogColor: 0x152740,
    seed: 1111,
    difficulty: 0.4,
    movingCount: 2,
    dogCount: 3,
    boneCount: 15,
    hasChasms: false,
    pattern: 'dual',
    dogNames: ['Skipper', 'Mariner', 'Harpoon'],
    completeSubtitle: 'You navigated the Cargo Pier containers to the Crane Feast!',
  },
  {
    number: 12,
    id: 'trench_outpost',
    name: 'Trench Outpost',
    shortDesc: 'Stylized fort trenches with sandbag stacks, barricades & watchtowers',
    theme: 'battlefield',
    skyColor: 0x2c201b,
    fogColor: 0x382820,
    seed: 1212,
    difficulty: 0.43,
    movingCount: 2,
    dogCount: 3,
    boneCount: 15,
    hasChasms: false,
    pattern: 'zigzag',
    dogNames: ['Major', 'Sarge', 'Trench'],
    completeSubtitle: 'You sneaked past the Trench Outpost patrol to the Watchtower Feast!',
  },
  {
    number: 13,
    id: 'frost_cavern',
    name: 'Frost Cavern',
    shortDesc: 'Shimmering glacial ice blocks, crystal spires & aurora glow',
    theme: 'ice_cavern',
    skyColor: 0x0d2138,
    fogColor: 0x112b47,
    seed: 1313,
    difficulty: 0.46,
    movingCount: 2,
    dogCount: 3,
    boneCount: 15,
    hasChasms: false,
    pattern: 'dual',
    dogNames: ['Frostbite', 'Shiver', 'Glacier'],
    completeSubtitle: 'You glided across Frost Cavern without slipping on the ice!',
  },
  {
    number: 14,
    id: 'sunstone_ruins',
    name: 'Sunstone Ruins',
    shortDesc: 'Mossy ancient temple blocks, carved pillars & glowing emerald braziers',
    theme: 'ancient_temple',
    skyColor: 0x172421,
    fogColor: 0x1d2e29,
    seed: 1414,
    difficulty: 0.5,
    movingCount: 3,
    dogCount: 3,
    boneCount: 15,
    hasChasms: false,
    pattern: 'bridge',
    dogNames: ['Relic', 'Sphinx', 'Idol'],
    completeSubtitle: 'You unlocked the secrets of Sunstone Ruins and claimed the Temple Feast!',
  },
  {
    number: 15,
    id: 'crane_yard',
    name: 'Crane Yard',
    shortDesc: 'Vertical steel lifts & open-air girder drops',
    theme: 'construction',
    skyColor: 0x1c1c2e,
    fogColor: 0x222238,
    seed: 1515,
    difficulty: 0.53,
    movingCount: 3,
    dogCount: 4,
    boneCount: 15,
    hasChasms: true,
    pattern: 'gauntlet',
    dogNames: ['Sledge', 'Wrench', 'Bolt', 'Crusher'],
    completeSubtitle: 'You mastered the Crane Yard lifts and reached the Sky Deck!',
  },
  {
    number: 16,
    id: 'botanical_walk',
    name: 'Botanical Walk',
    shortDesc: 'Terraced garden planters, benches & moving footbridges',
    theme: 'park',
    skyColor: 0x0e242c,
    fogColor: 0x122c36,
    seed: 1616,
    difficulty: 0.56,
    movingCount: 3,
    dogCount: 4,
    boneCount: 15,
    hasChasms: false,
    pattern: 'dual',
    dogNames: ['Sprout', 'Thorne', 'Moss', 'Barkley'],
    completeSubtitle: 'You bounded across Botanical Walk to the Garden Fish Bucket!',
  },
  {
    number: 17,
    id: 'ferris_midway',
    name: 'Ferris Wheel Midway',
    shortDesc: 'Bright carnival tents, sliding carousel decks & glowing string lights',
    theme: 'amusement_park',
    skyColor: 0x1f1740,
    fogColor: 0x281e50,
    seed: 1717,
    difficulty: 0.6,
    movingCount: 3,
    dogCount: 4,
    boneCount: 15,
    hasChasms: false,
    pattern: 'zigzag',
    dogNames: ['Taffy', 'Bumper', 'Ringo', 'Ticket'],
    completeSubtitle: 'You dazzled the Ferris Wheel Midway and claimed the Prize Arch!',
  },
  {
    number: 18,
    id: 'obsidian_ridge',
    name: 'Obsidian Ridge',
    shortDesc: 'Three volcanic rock islands spanning bubbling lava chasms',
    theme: 'volcano',
    skyColor: 0x290e12,
    fogColor: 0x361316,
    seed: 1818,
    difficulty: 0.63,
    movingCount: 3,
    dogCount: 4,
    boneCount: 15,
    hasChasms: true,
    pattern: 'bridge',
    dogNames: ['Pyro', 'Asher', 'Basalt', 'Crater'],
    completeSubtitle: 'You conquered Obsidian Ridge high above the molten caldera!',
  },
  {
    number: 19,
    id: 'fort_barricade',
    name: 'Fort Barricade',
    shortDesc: 'Sandbag bunkers, steel barricades & sweeping watchtower searchlights',
    theme: 'battlefield',
    skyColor: 0x281e19,
    fogColor: 0x34261f,
    seed: 1919,
    difficulty: 0.66,
    movingCount: 3,
    dogCount: 4,
    boneCount: 16,
    hasChasms: false,
    pattern: 'gauntlet',
    dogNames: ['Bunker', 'Cannon', 'Captain', 'Scout'],
    completeSubtitle: 'You outmaneuvered the Fort Barricade patrol to the Watchtower!',
  },
  {
    number: 20,
    id: 'festival_arcade',
    name: 'Festival Arcade',
    shortDesc: 'Lantern-strung stalls with dual routes & sliding awnings',
    theme: 'market',
    skyColor: 0x26111f,
    fogColor: 0x2e1526,
    seed: 2020,
    difficulty: 0.7,
    movingCount: 4,
    dogCount: 4,
    boneCount: 16,
    hasChasms: false,
    pattern: 'dual',
    dogNames: ['Mochi', 'Sesame', 'Yuzu', 'Koi'],
    completeSubtitle: 'You feasted above the glowing Festival Arcade!',
  },
  {
    number: 21,
    id: 'glacier_rift',
    name: 'Glacier Rift',
    shortDesc: 'Frozen chasms & gliding crystal bridges inside a glowing ice cavern',
    theme: 'ice_cavern',
    skyColor: 0x0a1c33,
    fogColor: 0x0f2542,
    seed: 2121,
    difficulty: 0.72,
    movingCount: 4,
    dogCount: 4,
    boneCount: 16,
    hasChasms: true,
    pattern: 'zigzag',
    dogNames: ['Blizzard', 'Icicle', 'Tundra', 'Yeti'],
    completeSubtitle: 'You leaped across Glacier Rift and conquered the Frozen Abyss!',
  },
  {
    number: 22,
    id: 'synthwave_alley',
    name: 'Synthwave Alley',
    shortDesc: 'Fast-gliding neon ledges & tight timed jumps',
    theme: 'courtyard',
    skyColor: 0x1c0f38,
    fogColor: 0x221342,
    seed: 2222,
    difficulty: 0.75,
    movingCount: 4,
    dogCount: 4,
    boneCount: 16,
    hasChasms: false,
    pattern: 'gauntlet',
    dogNames: ['Pulse', 'Vector', 'Prism', 'Vibe'],
    completeSubtitle: 'You surfed the glowing ledges of Synthwave Alley!',
  },
  {
    number: 23,
    id: 'temple_of_paws',
    name: 'Temple of Paws',
    shortDesc: 'Crumbling sandstone chasms & floating emerald temple slabs',
    theme: 'ancient_temple',
    skyColor: 0x14211e,
    fogColor: 0x1b2c27,
    seed: 2323,
    difficulty: 0.78,
    movingCount: 4,
    dogCount: 4,
    boneCount: 16,
    hasChasms: true,
    pattern: 'bridge',
    dogNames: ['Anubis', 'Jade', 'Pharaoh', 'Totem'],
    completeSubtitle: 'You mastered the Temple of Paws and claimed the Golden Altar!',
  },
  {
    number: 24,
    id: 'starlight_carousel',
    name: 'Starlight Carousel',
    shortDesc: 'Dazzling amusement park night midway with fast-gliding rides',
    theme: 'amusement_park',
    skyColor: 0x1b143b,
    fogColor: 0x231a4a,
    seed: 2424,
    difficulty: 0.8,
    movingCount: 4,
    dogCount: 4,
    boneCount: 16,
    hasChasms: false,
    pattern: 'dual',
    dogNames: ['Carousel', 'Cotton', 'Sparkler', 'Midway'],
    completeSubtitle: 'You glided past the Starlight Carousel to the Grand Midway Arch!',
  },
  {
    number: 25,
    id: 'watchtower_gauntlet',
    name: 'Watchtower Gauntlet',
    shortDesc: 'Smoky amber battlefield run guarded by five vigilant patrol hounds',
    theme: 'battlefield',
    skyColor: 0x261a15,
    fogColor: 0x33221b,
    seed: 2525,
    difficulty: 0.84,
    movingCount: 4,
    dogCount: 5,
    boneCount: 16,
    hasChasms: false,
    pattern: 'gauntlet',
    dogNames: ['Colonel', 'Bulldog', 'Rubble', 'Sentry', 'Tank'],
    completeSubtitle: 'You outsmarted all five patrollers in Watchtower Gauntlet!',
  },
  {
    number: 26,
    id: 'ember_crater',
    name: 'Ember Crater',
    shortDesc: 'Erupting volcanic caldera with rising embers & lava bridge jumps',
    theme: 'volcano',
    skyColor: 0x290c10,
    fogColor: 0x381115,
    seed: 2626,
    difficulty: 0.87,
    movingCount: 5,
    dogCount: 5,
    boneCount: 17,
    hasChasms: true,
    pattern: 'bridge',
    dogNames: ['Ignis', 'Vulcan', 'Brimstone', 'Flare', 'Soot'],
    completeSubtitle: 'You leaped across Ember Crater without singeing a whisker!',
  },
  {
    number: 27,
    id: 'lighthouse_jetty',
    name: 'Lighthouse Jetty',
    shortDesc: 'Container towers & rapid moving pier planks over dark waves',
    theme: 'harbor',
    skyColor: 0x0d192e,
    fogColor: 0x112038,
    seed: 2727,
    difficulty: 0.9,
    movingCount: 5,
    dogCount: 5,
    boneCount: 17,
    hasChasms: false,
    pattern: 'dual',
    dogNames: ['Beacon', 'Gale', 'Reef', 'Hull', 'Capstan'],
    completeSubtitle: 'You raced across Lighthouse Jetty to the Harbor Crane!',
  },
  {
    number: 28,
    id: 'emerald_ziggurat',
    name: 'Emerald Ziggurat',
    shortDesc: 'Sacred sandstone pillars & moving rune slabs above five temple guards',
    theme: 'ancient_temple',
    skyColor: 0x12201c,
    fogColor: 0x182b25,
    seed: 2828,
    difficulty: 0.92,
    movingCount: 5,
    dogCount: 5,
    boneCount: 17,
    hasChasms: false,
    pattern: 'zigzag',
    dogNames: ['Onyx', 'Scarabs', 'Golem', 'Viper', 'Rune'],
    completeSubtitle: 'You ascended the Emerald Ziggurat in legendary style!',
  },
  {
    number: 29,
    id: 'crystal_abyss',
    name: 'Crystal Abyss',
    shortDesc: 'High-speed frost cavern gauntlet over shimmering glacial chasms',
    theme: 'ice_cavern',
    skyColor: 0x08182e,
    fogColor: 0x0d213d,
    seed: 2929,
    difficulty: 0.95,
    movingCount: 5,
    dogCount: 5,
    boneCount: 17,
    hasChasms: true,
    pattern: 'gauntlet',
    dogNames: ['Aurora', 'Sleet', 'Polar', 'Drift', 'Quartz'],
    completeSubtitle: 'You blazed across Crystal Abyss and reached the Frozen Summit!',
  },
  {
    number: 30,
    id: 'iron_citadel',
    name: 'Iron Citadel',
    shortDesc: 'Fortified battlefield gauntlet with barricades & moving trench decks',
    theme: 'battlefield',
    skyColor: 0x241712,
    fogColor: 0x301f18,
    seed: 3030,
    difficulty: 0.97,
    movingCount: 5,
    dogCount: 5,
    boneCount: 18,
    hasChasms: false,
    pattern: 'bridge',
    dogNames: ['General', 'Ironjaw', 'Bastion', 'Rampart', 'Blitz'],
    completeSubtitle: 'You breached the Iron Citadel and claimed the Command Watchtower!',
  },
  {
    number: 31,
    id: 'volcano_summit',
    name: 'Volcano Summit',
    shortDesc: 'The ultimate erupting caldera ascent over molten lava to the Grand Feast!',
    theme: 'volcano',
    skyColor: 0x260a0e,
    fogColor: 0x360f13,
    seed: 3131,
    difficulty: 1.0,
    movingCount: 6,
    dogCount: 5,
    boneCount: 18,
    hasChasms: true,
    pattern: 'gauntlet',
    dogNames: ['Titan', 'Inferno', 'Colossus', 'Obsidian', 'Boss'],
    completeSubtitle: 'You conquered Volcano Summit and leaped over the molten caldera!',
  },
  {
    number: 32,
    id: 'skyline_spire',
    name: 'Skyline Spire',
    shortDesc: 'Moonlit high-rise vents, catwalk bridges & sweeping rooftop chasms',
    theme: 'rooftop',
    skyColor: 0x141940,
    fogColor: 0x1a2152,
    seed: 3232,
    difficulty: 0.92,
    movingCount: 5,
    dogCount: 5,
    boneCount: 18,
    hasChasms: true,
    pattern: 'bridge',
    dogNames: ['Nimbus', 'Stratos', 'Gale', 'Spire', 'Comet'],
    completeSubtitle: 'You soared across Skyline Spire to the high-rise Water Tower Feast!',
  },
  {
    number: 33,
    id: 'lantern_bazaar',
    name: 'Lantern Bazaar',
    shortDesc: 'Warm lantern-lit night market stalls, striped awnings & dual rooftop routes',
    theme: 'market',
    skyColor: 0x2b1224,
    fogColor: 0x36182e,
    seed: 3333,
    difficulty: 0.94,
    movingCount: 5,
    dogCount: 5,
    boneCount: 18,
    hasChasms: false,
    pattern: 'dual',
    dogNames: ['Boba', 'Ginger', 'Noodle', 'Tofu', 'Dumpling'],
    completeSubtitle: 'You darted across Lantern Bazaar and claimed the Night Market Feast!',
  },
  {
    number: 34,
    id: 'aurora_citadel',
    name: 'Aurora Citadel',
    shortDesc: 'Glacial crystal pillars & glowing ice bridges beneath northern lights',
    theme: 'ice_cavern',
    skyColor: 0x072038,
    fogColor: 0x0c2c4a,
    seed: 3434,
    difficulty: 0.95,
    movingCount: 5,
    dogCount: 5,
    boneCount: 18,
    hasChasms: true,
    pattern: 'zigzag',
    dogNames: ['Borealis', 'Glacier', 'Flurry', 'Crystal', 'Frost'],
    completeSubtitle: 'You glided through Aurora Citadel and conquered the Frozen Spire!',
  },
  {
    number: 35,
    id: 'jade_sanctum',
    name: 'Jade Sanctum',
    shortDesc: 'Ancient sandstone pillars, glowing emerald braziers & drifting temple slabs',
    theme: 'ancient_temple',
    skyColor: 0x102420,
    fogColor: 0x17322c,
    seed: 3535,
    difficulty: 0.97,
    movingCount: 6,
    dogCount: 5,
    boneCount: 19,
    hasChasms: true,
    pattern: 'gauntlet',
    dogNames: ['Emerald', 'Oracle', 'Sentinel', 'Monolith', 'Amulet'],
    completeSubtitle: 'You mastered the Jade Sanctum and unlocked the Ancient Altar Feast!',
  },
  {
    number: 36,
    id: 'cyber_plaza',
    name: 'Cyber Plaza',
    shortDesc: 'Electric neon courtyard with rapid sliding ledges & vibrant streetlamps',
    theme: 'courtyard',
    skyColor: 0x180d38,
    fogColor: 0x22134d,
    seed: 3636,
    difficulty: 0.98,
    movingCount: 6,
    dogCount: 5,
    boneCount: 19,
    hasChasms: false,
    pattern: 'dual',
    dogNames: ['Laser', 'Synth', 'Pixel', 'Circuit', 'Spark'],
    completeSubtitle: 'You lit up Cyber Plaza with glowing paw prints all the way to the Neon Ledge!',
  },
  {
    number: 37,
    id: 'inferno_crown',
    name: 'Inferno Crown',
    shortDesc: 'The grand finale volcanic ascent over molten chasms to the Supreme Fish Bucket!',
    theme: 'volcano',
    skyColor: 0x29080c,
    fogColor: 0x3b0e13,
    seed: 3737,
    difficulty: 1.0,
    movingCount: 6,
    dogCount: 5,
    boneCount: 20,
    hasChasms: true,
    pattern: 'gauntlet',
    dogNames: ['Emberlord', 'Magma', 'Titan', 'Blaze', 'Apex'],
    completeSubtitle: 'You conquered all 37 maps and claimed the Inferno Crown Grand Feast!',
  },
];

export const EXTRA_LEVELS: LevelDef[] = EXTRA_BLUEPRINTS.map(buildLevelFromBlueprint);
