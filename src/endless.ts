import {
  DailyChallengeDef,
  DogPatrolDef,
  EndlessSegmentDef,
  EndlessShortcutMeta,
  FishBoneDef,
  LampDef,
  PlatformDef,
} from './types';

export const ENDLESS_HALF_WIDTH = 5.6;
export const ENDLESS_SEGMENT_LENGTH = 24;
export const ENDLESS_START_Z = 5;
export const ENDLESS_SPAWN = { x: 0, y: 0.45, z: 2.5 };
export const ENDLESS_AHEAD_SEGMENTS = 5;
export const ENDLESS_RECYCLE_BEHIND = 30;
export const BASEMENT_FLOOR_Y = -2.6;

const DOG_NAMES = [
  'Buster',
  'Rocco',
  'Bruno',
  'Spike',
  'Chomper',
  'Fang',
  'Sarge',
  'Diesel',
  'Tank',
  'Duke',
  'Rex',
  'Moose',
];

const AWNING_COLORS = [0xd9483b, 0x2d8a68, 0x3b6fd9, 0xd47d24, 0x9b3fa8];

export function createSeededRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeDog(
  segIndex: number,
  dogIdx: number,
  waypoints: Array<{ x: number; z: number }>,
  zStart: number,
  zEnd: number,
  difficulty: number,
  dogSpeedMult = 1.0
): DogPatrolDef {
  const patrolSpeed = (2.15 + difficulty * 1.75) * dogSpeedMult;
  const chaseSpeed = (3.85 + difficulty * 1.85) * dogSpeedMult;
  const visionRange = 5.5 + difficulty * 2.6;
  const hearingRange = 5.8 + difficulty * 2.2;
  const name = DOG_NAMES[(segIndex * 3 + dogIdx) % DOG_NAMES.length];
  return {
    id: `endless_dog_${segIndex}_${dogIdx}`,
    name,
    waypoints,
    patrolSpeed,
    chaseSpeed,
    visionRange,
    hearingRange,
    bounds: {
      minX: -ENDLESS_HALF_WIDTH + 0.85,
      maxX: ENDLESS_HALF_WIDTH - 0.85,
      minZ: zEnd + 1.2,
      maxZ: zStart - 1.2,
    },
  };
}

export interface EndlessGenOptions {
  dailyChallenge?: DailyChallengeDef | null;
}

export function generateEndlessSegment(
  index: number,
  rng: () => number,
  prevArchetype: number,
  options?: EndlessGenOptions
): { segment: EndlessSegmentDef; archetype: number } {
  const daily = options?.dailyChallenge ?? null;
  const dogSpeedMult = daily ? daily.dogSpeedMult : 1.0;
  const bounceMult = daily ? daily.bounceMult : 1.0;
  const moveSpeedMult = daily ? daily.movingPlatformSpeedMult : 1.0;
  const extraBonesCount = daily ? daily.extraBonesPerSegment : 0;
  const extraDogsCount = daily ? daily.extraDogsPerSegment : 0;

  const zStart = ENDLESS_START_Z - index * ENDLESS_SEGMENT_LENGTH;
  const zEnd = zStart - ENDLESS_SEGMENT_LENGTH;
  const difficulty = Math.min(1, index / 18);
  const mirror = rng() < 0.5 ? 1 : -1;

  const platforms: PlatformDef[] = [];
  const fishBones: FishBoneDef[] = [];
  const dogPatrols: DogPatrolDef[] = [];
  const lamps: LampDef[] = [];
  let shortcut: EndlessShortcutMeta | undefined;

  const pid = (name: string) => `es_${index}_${name}`;
  const bid = (n: number | string) => `eb_${index}_${n}`;

  // Two alternating streetlamps per segment
  const lampSideA = index % 2 === 0 ? -1 : 1;
  lamps.push({
    x: lampSideA * (ENDLESS_HALF_WIDTH - 0.45),
    z: zStart - 6,
    rotY: lampSideA < 0 ? -Math.PI / 2 : Math.PI / 2,
  });
  lamps.push({
    x: -lampSideA * (ENDLESS_HALF_WIDTH - 0.45),
    z: zStart - 18,
    rotY: lampSideA < 0 ? Math.PI / 2 : -Math.PI / 2,
  });

  // Segment 0: Welcoming starter porch & clear opening sightline
  if (index === 0) {
    platforms.push(
      { id: pid('porch'), kind: 'porch', x: 0, y: 0, z: 2.5, w: 6.2, h: 0.45, d: 3.8, loudness: 0.7 },
      { id: pid('crate1'), kind: 'crate', x: -2.2, y: 0, z: -2.5, w: 1.5, h: 1.05, d: 1.5, loudness: 0.9 },
      { id: pid('trash1'), kind: 'trash_can', x: 2.3, y: 0, z: -5.8, w: 1.15, h: 1.2, d: 1.15, loudness: 1.25 },
      { id: pid('dump1'), kind: 'dumpster', x: -3.1, y: 0, z: -10.5, w: 2.5, h: 1.45, d: 1.7, loudness: 1.2 },
      { id: pid('awning1'), kind: 'awning', x: 3.4, y: 1.65, z: -13.5, w: 2.4, h: 0.35, d: 3.2, color: 0xd9483b, loudness: 0.2 },
      { id: pid('crate2'), kind: 'crate', x: 0.2, y: 0, z: -16.8, w: 1.6, h: 1.15, d: 1.6, loudness: 0.9 }
    );

    fishBones.push(
      { id: bid(0), x: -2.2, y: 1.6, z: -2.5 },
      { id: bid(1), x: 2.3, y: 1.75, z: -5.8 },
      { id: bid(2), x: -3.1, y: 2.0, z: -10.5 },
      { id: bid(3), x: 3.4, y: 2.55, z: -13.5 },
      { id: bid(4), x: 0.2, y: 1.7, z: -16.8 }
    );

    if (extraBonesCount > 0) {
      for (let eb = 0; eb < Math.min(3, extraBonesCount); eb++) {
        fishBones.push({
          id: bid(`extra_${eb}`),
          x: (eb - 1) * 1.6,
          y: 1.15,
          z: -4.2 - eb * 4.5,
        });
      }
    }

    dogPatrols.push(
      makeDog(
        index,
        0,
        [
          { x: -1.6, z: -8.2 },
          { x: 2.6, z: -8.2 },
          { x: 2.6, z: -14.8 },
          { x: -1.6, z: -14.8 },
        ],
        zStart,
        zEnd,
        0,
        dogSpeedMult
      )
    );

    return {
      segment: { index, zStart, zEnd, platforms, fishBones, dogPatrols, lamps },
      archetype: 0,
    };
  }

  // Decide whether this segment spawns a Secret Rooftop or Secret Basement Shortcut!
  // Segment 1 always has a rooftop shortcut and segment 2 always has a basement shortcut
  // so players encounter both early; thereafter ~42% of segments spawn one alternatingly.
  let shortcutKind: 'rooftop' | 'basement' | null = null;
  if (index === 1) {
    shortcutKind = 'rooftop';
  } else if (index === 2) {
    shortcutKind = 'basement';
  } else if (rng() < 0.42) {
    shortcutKind = rng() < 0.5 ? 'rooftop' : 'basement';
  }

  // Unlock more complex archetypes as the player goes deeper
  const maxArchetype = index < 2 ? 2 : index < 4 ? 4 : 7;
  let archetype = Math.floor(rng() * maxArchetype);
  if (archetype === prevArchetype) {
    archetype = (archetype + 1) % maxArchetype;
  }

  const awningColorA = AWNING_COLORS[Math.floor(rng() * AWNING_COLORS.length)];
  const awningColorB = AWNING_COLORS[(Math.floor(rng() * (AWNING_COLORS.length - 1)) + 1) % AWNING_COLORS.length];
  const moveSpeed = (1.2 + difficulty * 0.9) * moveSpeedMult;

  if (archetype === 0) {
    // Crate, Trash Can & Dumpster Alley
    platforms.push(
      { id: pid('c1'), kind: 'crate', x: mirror * -2.8, y: 0, z: zStart - 3.2, w: 1.5, h: 1.05, d: 1.5, loudness: 0.9 },
      { id: pid('t1'), kind: 'trash_can', x: mirror * 2.4, y: 0, z: zStart - 6.8, w: 1.15, h: 1.25, d: 1.15, loudness: 1.25 },
      { id: pid('d1'), kind: 'dumpster', x: mirror * -3.0, y: 0, z: zStart - 11.4, w: 2.5, h: 1.45, d: 1.8, loudness: 1.2 },
      { id: pid('ac1'), kind: 'ac_unit', x: mirror * -4.2, y: 2.1, z: zStart - 15.2, w: 1.5, h: 0.85, d: 1.6, loudness: 1.15 },
      { id: pid('t2'), kind: 'trash_can', x: mirror * 2.8, y: 0, z: zStart - 16.5, w: 1.2, h: 1.3, d: 1.2, loudness: 1.25 },
      { id: pid('c2'), kind: 'crate', x: mirror * -0.4, y: 0, z: zStart - 21.0, w: 1.6, h: 1.1, d: 1.6, loudness: 0.9 }
    );
    fishBones.push(
      { id: bid(0), x: mirror * -2.8, y: 1.6, z: zStart - 3.2 },
      { id: bid(1), x: mirror * 2.4, y: 1.8, z: zStart - 6.8 },
      { id: bid(2), x: mirror * -3.0, y: 2.0, z: zStart - 11.4 },
      { id: bid(3), x: mirror * -4.2, y: 3.45, z: zStart - 15.2 },
      { id: bid(4), x: mirror * -0.4, y: 1.65, z: zStart - 21.0 }
    );
  } else if (archetype === 1) {
    // Striped Awning Wall-Hop (soft silent landings!)
    platforms.push(
      { id: pid('c1'), kind: 'crate', x: mirror * 3.1, y: 0, z: zStart - 3.0, w: 1.5, h: 1.1, d: 1.5, loudness: 0.9 },
      { id: pid('aw1'), kind: 'awning', x: mirror * 3.5, y: 1.55, z: zStart - 7.8, w: 2.4, h: 0.35, d: 3.4, color: awningColorA, loudness: 0.2 },
      { id: pid('aw2'), kind: 'awning', x: mirror * -3.5, y: 1.85, z: zStart - 12.8, w: 2.4, h: 0.35, d: 3.4, color: awningColorB, loudness: 0.2 },
      { id: pid('beam1'), kind: 'balance_beam', x: 0, y: 1.75, z: zStart - 10.3, w: 4.4, h: 0.28, d: 0.65, loudness: 0.7 },
      { id: pid('aw3'), kind: 'awning', x: mirror * 3.5, y: 1.7, z: zStart - 18.2, w: 2.4, h: 0.35, d: 3.2, color: awningColorA, loudness: 0.2 },
      { id: pid('t1'), kind: 'trash_can', x: mirror * -2.2, y: 0, z: zStart - 21.4, w: 1.2, h: 1.2, d: 1.2, loudness: 1.25 }
    );
    fishBones.push(
      { id: bid(0), x: mirror * 3.5, y: 2.45, z: zStart - 7.8 },
      { id: bid(1), x: 0, y: 2.6, z: zStart - 10.3 },
      { id: bid(2), x: mirror * -3.5, y: 2.75, z: zStart - 12.8 },
      { id: bid(3), x: mirror * 3.5, y: 2.6, z: zStart - 18.2 },
      { id: bid(4), x: mirror * -2.2, y: 1.75, z: zStart - 21.4 }
    );
  } else if (archetype === 2) {
    // Bounce Pad Express to High Catwalk
    platforms.push(
      { id: pid('bp1'), kind: 'bounce_pad', x: mirror * -2.0, y: 0, z: zStart - 3.6, w: 1.6, h: 0.45, d: 1.6, bouncePower: 1.42 * bounceMult, color: 0x4be8be },
      { id: pid('fe1'), kind: 'fire_escape', x: mirror * -3.5, y: 2.7, z: zStart - 8.2, w: 2.4, h: 0.32, d: 4.2, loudness: 1.15 },
      { id: pid('beam1'), kind: 'balance_beam', x: 0, y: 2.75, z: zStart - 12.4, w: 0.75, h: 0.28, d: 4.8, loudness: 0.75 },
      { id: pid('fe2'), kind: 'fire_escape', x: mirror * 3.5, y: 2.4, z: zStart - 17.2, w: 2.4, h: 0.32, d: 4.0, loudness: 1.15 },
      { id: pid('d1'), kind: 'dumpster', x: mirror * -2.6, y: 0, z: zStart - 15.5, w: 2.4, h: 1.4, d: 1.6, loudness: 1.2 },
      { id: pid('c1'), kind: 'crate', x: mirror * 1.4, y: 0, z: zStart - 21.6, w: 1.6, h: 1.1, d: 1.6, loudness: 0.9 }
    );
    fishBones.push(
      { id: bid(0), x: mirror * -2.8, y: 3.1, z: zStart - 5.8 },
      { id: bid(1), x: mirror * -3.5, y: 3.55, z: zStart - 8.2 },
      { id: bid(2), x: 0, y: 3.6, z: zStart - 12.4 },
      { id: bid(3), x: mirror * 3.5, y: 3.25, z: zStart - 17.2 },
      { id: bid(4), x: mirror * 1.4, y: 1.65, z: zStart - 21.6 }
    );
  } else if (archetype === 3) {
    // Stepping Pillar Zig-Zag Gauntlet
    platforms.push(
      { id: pid('sp1'), kind: 'stepping_pillar', x: mirror * -2.6, y: 0, z: zStart - 3.4, w: 1.5, h: 1.35, d: 1.5, loudness: 0.95 },
      { id: pid('sp2'), kind: 'stepping_pillar', x: mirror * 2.2, y: 0, z: zStart - 7.4, w: 1.45, h: 1.65, d: 1.45, loudness: 0.95 },
      { id: pid('sp3'), kind: 'stepping_pillar', x: mirror * -2.0, y: 0, z: zStart - 11.6, w: 1.45, h: 1.9, d: 1.45, loudness: 0.95 },
      { id: pid('beam1'), kind: 'balance_beam', x: mirror * 0.4, y: 1.8, z: zStart - 15.6, w: 0.78, h: 0.28, d: 4.2, loudness: 0.75 },
      { id: pid('sp4'), kind: 'stepping_pillar', x: mirror * 2.6, y: 0, z: zStart - 19.6, w: 1.5, h: 1.5, d: 1.5, loudness: 0.95 },
      { id: pid('c1'), kind: 'crate', x: mirror * -1.8, y: 0, z: zStart - 22.0, w: 1.5, h: 1.05, d: 1.5, loudness: 0.9 }
    );
    fishBones.push(
      { id: bid(0), x: mirror * -2.6, y: 1.9, z: zStart - 3.4 },
      { id: bid(1), x: mirror * 2.2, y: 2.2, z: zStart - 7.4 },
      { id: bid(2), x: mirror * -2.0, y: 2.45, z: zStart - 11.6 },
      { id: bid(3), x: mirror * 0.4, y: 2.65, z: zStart - 15.6 },
      { id: bid(4), x: mirror * 2.6, y: 2.05, z: zStart - 19.6 }
    );
  } else if (archetype === 4) {
    // Moving Platform Crossing
    platforms.push(
      { id: pid('c1'), kind: 'crate', x: mirror * -2.4, y: 0, z: zStart - 3.2, w: 1.6, h: 1.15, d: 1.6, loudness: 0.9 },
      {
        id: pid('mv1'),
        kind: 'vent',
        x: 0,
        y: 1.55,
        z: zStart - 8.0,
        w: 2.1,
        h: 0.4,
        d: 2.1,
        loudness: 1.1,
        move: { axis: 'x', range: 2.5, speed: moveSpeed, phase: rng() * Math.PI * 2 },
      },
      { id: pid('aw1'), kind: 'awning', x: mirror * 3.4, y: 1.7, z: zStart - 12.6, w: 2.3, h: 0.35, d: 3.0, color: awningColorA, loudness: 0.2 },
      {
        id: pid('mv2'),
        kind: 'vent',
        x: 0,
        y: 1.85,
        z: zStart - 17.2,
        w: 2.1,
        h: 0.4,
        d: 2.1,
        loudness: 1.1,
        move: { axis: 'x', range: 2.6, speed: moveSpeed * 1.12, phase: rng() * Math.PI * 2 },
      },
      { id: pid('t1'), kind: 'trash_can', x: mirror * -2.4, y: 0, z: zStart - 21.4, w: 1.2, h: 1.25, d: 1.2, loudness: 1.25 }
    );
    fishBones.push(
      { id: bid(0), x: mirror * -2.4, y: 1.7, z: zStart - 3.2 },
      { id: bid(1), x: 0, y: 2.55, z: zStart - 8.0 },
      { id: bid(2), x: mirror * 3.4, y: 2.6, z: zStart - 12.6 },
      { id: bid(3), x: 0, y: 2.85, z: zStart - 17.2 },
      { id: bid(4), x: mirror * -2.4, y: 1.8, z: zStart - 21.4 }
    );
  } else if (archetype === 5) {
    // Double-Decker Split Alley (Low Crates vs High Bounce-Awning Route)
    platforms.push(
      { id: pid('bp1'), kind: 'bounce_pad', x: mirror * 2.6, y: 0, z: zStart - 3.5, w: 1.55, h: 0.45, d: 1.55, bouncePower: 1.45 * bounceMult, color: 0xffb84d },
      { id: pid('aw1'), kind: 'awning', x: mirror * 3.4, y: 2.8, z: zStart - 8.8, w: 2.5, h: 0.35, d: 3.8, color: awningColorB, loudness: 0.2 },
      { id: pid('aw2'), kind: 'awning', x: mirror * 3.4, y: 2.8, z: zStart - 15.2, w: 2.5, h: 0.35, d: 3.8, color: awningColorA, loudness: 0.2 },
      { id: pid('d1'), kind: 'dumpster', x: mirror * -3.0, y: 0, z: zStart - 6.8, w: 2.4, h: 1.45, d: 1.8, loudness: 1.2 },
      { id: pid('c1'), kind: 'crate', x: mirror * -2.6, y: 0, z: zStart - 12.2, w: 1.55, h: 1.2, d: 1.55, loudness: 0.9 },
      { id: pid('t1'), kind: 'trash_can', x: mirror * -2.8, y: 0, z: zStart - 17.6, w: 1.2, h: 1.25, d: 1.2, loudness: 1.25 },
      { id: pid('sp1'), kind: 'stepping_pillar', x: 0, y: 0, z: zStart - 21.5, w: 1.5, h: 1.4, d: 1.5, loudness: 0.95 }
    );
    fishBones.push(
      { id: bid(0), x: mirror * 3.4, y: 3.7, z: zStart - 8.8 },
      { id: bid(1), x: mirror * 3.4, y: 3.7, z: zStart - 15.2 },
      { id: bid(2), x: mirror * -3.0, y: 2.0, z: zStart - 6.8 },
      { id: bid(3), x: mirror * -2.6, y: 1.75, z: zStart - 12.2 },
      { id: bid(4), x: 0, y: 1.95, z: zStart - 21.5 }
    );
  } else {
    // Mixed Sky-Bounce & Elevator Gauntlet
    platforms.push(
      { id: pid('sp1'), kind: 'stepping_pillar', x: mirror * -2.5, y: 0, z: zStart - 3.4, w: 1.45, h: 1.4, d: 1.45, loudness: 0.95 },
      {
        id: pid('mv1'),
        kind: 'fire_escape',
        x: mirror * 1.4,
        y: 1.65,
        z: zStart - 8.4,
        w: 2.2,
        h: 0.35,
        d: 2.2,
        loudness: 1.1,
        move: { axis: 'y', range: 0.95, speed: moveSpeed * 0.95, phase: rng() * Math.PI * 2 },
      },
      { id: pid('bp1'), kind: 'bounce_pad', x: mirror * -2.2, y: 0, z: zStart - 12.8, w: 1.55, h: 0.45, d: 1.55, bouncePower: 1.42 * bounceMult, color: 0x4be8be },
      { id: pid('beam1'), kind: 'balance_beam', x: 0, y: 2.4, z: zStart - 17.2, w: 4.8, h: 0.28, d: 0.72, loudness: 0.75 },
      { id: pid('c1'), kind: 'crate', x: mirror * 2.4, y: 0, z: zStart - 21.4, w: 1.6, h: 1.15, d: 1.6, loudness: 0.9 }
    );
    fishBones.push(
      { id: bid(0), x: mirror * -2.5, y: 1.95, z: zStart - 3.4 },
      { id: bid(1), x: mirror * 1.4, y: 3.15, z: zStart - 8.4 },
      { id: bid(2), x: mirror * -2.2, y: 2.6, z: zStart - 14.5 },
      { id: bid(3), x: 0, y: 3.25, z: zStart - 17.2 },
      { id: bid(4), x: mirror * 2.4, y: 1.7, z: zStart - 21.4 }
    );
  }

  // Add Secret Rooftop Shortcut or Secret Basement Shortcut!
  if (shortcutKind === 'rooftop') {
    // High rooftop fire-escape catwalk & bridge spanning above dense street patrols
    const side = -mirror;
    const entryX = side * 3.85;
    const entryZ = zStart - 2.3;
    const exitX = side * 3.2;
    const exitZ = zStart - 21.0;

    // Clear any street-level platform directly overlapping the secret launch bounce pad
    for (let i = platforms.length - 1; i >= 0; i--) {
      const p = platforms[i];
      if (p.y < 1.2 && Math.abs(p.x - entryX) < 1.8 && Math.abs(p.z - entryZ) < 2.2) {
        platforms.splice(i, 1);
      }
    }

    platforms.push(
      // Golden secret bounce pad launching straight up to the high rooftop catwalk
      {
        id: pid('roof_bp'),
        kind: 'bounce_pad',
        x: entryX,
        y: 0,
        z: entryZ,
        w: 1.65,
        h: 0.45,
        d: 1.65,
        bouncePower: 1.62 * bounceMult,
        color: 0xffd24d,
      },
      // High rooftop fire-escape entry landing
      {
        id: pid('roof_fe1'),
        kind: 'fire_escape',
        x: side * 3.55,
        y: 4.55,
        z: zStart - 6.6,
        w: 2.5,
        h: 0.32,
        d: 4.4,
        loudness: 0.45,
      },
      // Elevated rooftop timber bridge crossing over the middle of the alley
      {
        id: pid('roof_bridge'),
        kind: 'plank',
        x: side * 1.15,
        y: 4.85,
        z: zStart - 12.2,
        w: 2.5,
        h: 0.3,
        d: 6.2,
        loudness: 0.4,
      },
      // High fire-escape exit perch
      {
        id: pid('roof_fe2'),
        kind: 'fire_escape',
        x: exitX,
        y: 4.55,
        z: zStart - 17.4,
        w: 2.5,
        h: 0.32,
        d: 4.2,
        loudness: 0.45,
      },
      // Soft striped awning for a silent drop back to the main alley
      {
        id: pid('roof_drop_aw'),
        kind: 'awning',
        x: exitX,
        y: 2.15,
        z: exitZ,
        w: 2.5,
        h: 0.35,
        d: 3.0,
        color: 0xf5b942,
        loudness: 0.15,
      }
    );

    // Bonus fish bones rewarding nimble cats who take the rooftop shortcut
    fishBones.push(
      { id: bid('roof_0'), x: side * 3.55, y: 5.5, z: zStart - 6.6 },
      { id: bid('roof_1'), x: side * 1.15, y: 5.8, z: zStart - 10.6 },
      { id: bid('roof_2'), x: side * 1.15, y: 5.8, z: zStart - 13.8 },
      { id: bid('roof_3'), x: exitX, y: 5.5, z: zStart - 17.4 }
    );

    shortcut = {
      kind: 'rooftop',
      entryX,
      entryZ,
      exitX,
      exitZ,
    };
  } else if (shortcutKind === 'basement') {
    // Recessed subterranean subway-grate tunnel beneath the street (y = -2.6)
    const entryX = 0;
    const entryZ = zStart - 2.6;
    const exitX = 0;
    const exitZ = zStart - 21.0;
    const holeHalfW = 1.25;
    const holeHalfD = 1.25;
    const tunnelMinX = -2.2;
    const tunnelMaxX = 2.2;
    const tunnelMinZ = exitZ - 1.7;
    const tunnelMaxZ = entryZ + 1.7;

    // Remove street-level platforms sitting directly on top of the entry or exit subway grates
    for (let i = platforms.length - 1; i >= 0; i--) {
      const p = platforms[i];
      if (
        p.y < 1.5 &&
        ((Math.abs(p.x - entryX) < 2.2 && Math.abs(p.z - entryZ) < 2.3) ||
          (Math.abs(p.x - exitX) < 2.2 && Math.abs(p.z - exitZ) < 2.3))
      ) {
        platforms.splice(i, 1);
      }
    }

    const tunnelCenterZ = (tunnelMinZ + tunnelMaxZ) * 0.5;
    const tunnelDepth = tunnelMaxZ - tunnelMinZ;

    platforms.push(
      // Solid subterranean subway tunnel floor (top at y = BASEMENT_FLOOR_Y = -2.6)
      {
        id: pid('base_floor'),
        kind: 'plank',
        x: 0,
        y: BASEMENT_FLOOR_Y - 0.35,
        z: tunnelCenterZ,
        w: tunnelMaxX - tunnelMinX,
        h: 0.35,
        d: tunnelDepth,
        loudness: 0.35,
      },
      // Left & right subterranean masonry walls so cat stays cleanly inside the tunnel
      {
        id: pid('base_wall_l'),
        kind: 'crate',
        x: tunnelMinX - 0.35,
        y: BASEMENT_FLOOR_Y,
        z: tunnelCenterZ,
        w: 0.7,
        h: 2.55,
        d: tunnelDepth,
        loudness: 0.5,
      },
      {
        id: pid('base_wall_r'),
        kind: 'crate',
        x: tunnelMaxX + 0.35,
        y: BASEMENT_FLOOR_Y,
        z: tunnelCenterZ,
        w: 0.7,
        h: 2.55,
        d: tunnelDepth,
        loudness: 0.5,
      },
      // Front & back end caps of the basement passage
      {
        id: pid('base_wall_front'),
        kind: 'crate',
        x: 0,
        y: BASEMENT_FLOOR_Y,
        z: tunnelMaxZ + 0.35,
        w: tunnelMaxX - tunnelMinX + 1.4,
        h: 2.55,
        d: 0.7,
        loudness: 0.5,
      },
      {
        id: pid('base_wall_back'),
        kind: 'crate',
        x: 0,
        y: BASEMENT_FLOOR_Y,
        z: tunnelMinZ - 0.35,
        w: tunnelMaxX - tunnelMinX + 1.4,
        h: 2.55,
        d: 0.7,
        loudness: 0.5,
      },
      // Glowing exit bounce pad launching the cat cleanly back up through the exit grate!
      {
        id: pid('base_exit_bp'),
        kind: 'bounce_pad',
        x: exitX,
        y: BASEMENT_FLOOR_Y,
        z: exitZ,
        w: 1.9,
        h: 0.42,
        d: 1.9,
        bouncePower: 1.56 * bounceMult,
        color: 0x38f2d6,
      }
    );

    // Bonus fish bones shimmering along the secret underground passage
    fishBones.push(
      { id: bid('base_0'), x: 0, y: BASEMENT_FLOOR_Y + 0.85, z: zStart - 6.8 },
      { id: bid('base_1'), x: -0.75, y: BASEMENT_FLOOR_Y + 0.85, z: zStart - 10.6 },
      { id: bid('base_2'), x: 0.75, y: BASEMENT_FLOOR_Y + 0.85, z: zStart - 14.4 },
      { id: bid('base_3'), x: 0, y: BASEMENT_FLOOR_Y + 0.85, z: zStart - 17.8 }
    );

    shortcut = {
      kind: 'basement',
      entryX,
      entryZ,
      exitX,
      exitZ,
      tunnelMinX,
      tunnelMaxX,
      tunnelMinZ,
      tunnelMaxZ,
      floorY: BASEMENT_FLOOR_Y,
      holes: [
        {
          minX: entryX - holeHalfW,
          maxX: entryX + holeHalfW,
          minZ: entryZ - holeHalfD,
          maxZ: entryZ + holeHalfD,
        },
        {
          minX: exitX - holeHalfW,
          maxX: exitX + holeHalfW,
          minZ: exitZ - holeHalfD,
          maxZ: exitZ + holeHalfD,
        },
      ],
    };
  }

  // Daily Challenge "Golden Rush" (or other modifiers) extra fish bones
  if (extraBonesCount > 0) {
    for (let eb = 0; eb < extraBonesCount; eb++) {
      const frac = (eb + 1) / (extraBonesCount + 1);
      const bx = (rng() * 2 - 1) * (ENDLESS_HALF_WIDTH - 1.6);
      const bz = zStart - 2.5 - frac * (ENDLESS_SEGMENT_LENGTH - 5.0);
      const by = 1.25 + (eb % 2) * 0.95;
      fishBones.push({
        id: bid(`daily_${eb}`),
        x: Math.round(bx * 100) / 100,
        y: by,
        z: Math.round(bz * 100) / 100,
      });
    }
  }

  // Spawn patrolling dogs scaling smoothly with segment index (+ dense pack on shortcut segments & Silent Night!)
  const baseDogCount =
    index < 2 ? 1 : index < 7 ? (rng() < 0.65 ? 2 : 1) : index < 14 ? 2 : rng() < 0.45 ? 3 : 2;
  const shortcutExtraDog = shortcut ? 1 : 0;
  const dogCount = Math.min(3, baseDogCount + shortcutExtraDog + extraDogsCount);

  // Keep dog patrol bands between zStart - 5.5 and zStart - 18.5 on basement segments so they patrol right over the tunnel!
  const bandTop = shortcut?.kind === 'basement' ? zStart - 5.8 : zStart - 4.0;
  const bandBot = shortcut?.kind === 'basement' ? zStart - 18.2 : zStart - 21.8;

  const zBands: Array<[number, number]> =
    dogCount === 1
      ? [[zStart - 7.5, zStart - 16.5]]
      : dogCount === 2
        ? [
            [bandTop, (bandTop + bandBot) * 0.5 + 0.6],
            [(bandTop + bandBot) * 0.5 - 0.6, bandBot],
          ]
        : [
            [bandTop, bandTop - (bandTop - bandBot) * 0.3],
            [bandTop - (bandTop - bandBot) * 0.35, bandTop - (bandTop - bandBot) * 0.65],
            [bandTop - (bandTop - bandBot) * 0.7, bandBot],
          ];

  for (let d = 0; d < zBands.length; d++) {
    const [bandHighZ, bandLowZ] = zBands[d];
    const dir = (index + d) % 2 === 0 ? 1 : -1;
    const xA = dir * -2.4;
    const xB = dir * 2.4;
    dogPatrols.push(
      makeDog(
        index,
        d,
        [
          { x: xA, z: bandHighZ },
          { x: xB, z: bandHighZ },
          { x: xB, z: bandLowZ },
          { x: xA, z: bandLowZ },
        ],
        zStart,
        zEnd,
        difficulty,
        dogSpeedMult
      )
    );
  }

  return {
    segment: { index, zStart, zEnd, platforms, fishBones, dogPatrols, lamps, shortcut },
    archetype,
  };
}
