import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { getSkinById } from './skins';
import { DogPatrolDef, EndlessGroundHole, EndlessSegmentDef, LevelDef, PlatformDef } from './types';

export interface CatRig {
  root: THREE.Group;
  visual: THREE.Group;
  head?: THREE.Object3D;
  tail?: THREE.Object3D;
  legFL?: THREE.Object3D;
  legFR?: THREE.Object3D;
  legBL?: THREE.Object3D;
  legBR?: THREE.Object3D;
  pawsAura: THREE.Mesh;
  landingShadow: THREE.Mesh;
  skinMaterials: Map<string, THREE.MeshStandardMaterial>;
  accessories: {
    bowtie: THREE.Group;
    moon_charm: THREE.Group;
    neon_visor: THREE.Group;
    lucky_bell: THREE.Group;
  };
  hats: Record<string, THREE.Group>;
}

export type DogAIState = 'patrol' | 'alert' | 'chase';

export interface DogEntity {
  def: DogPatrolDef;
  root: THREE.Group;
  visual: THREE.Group;
  head?: THREE.Object3D;
  tail?: THREE.Object3D;
  legFL?: THREE.Object3D;
  legFR?: THREE.Object3D;
  legBL?: THREE.Object3D;
  legBR?: THREE.Object3D;
  alertSprite: THREE.Sprite;
  senseRing: THREE.Mesh;
  state: DogAIState;
  waypointIndex: number;
  x: number;
  z: number;
  yaw: number;
  alertTimer: number;
  chaseGiveUpTimer: number;
  animPhase: number;
  lastKnownX: number;
  lastKnownZ: number;
}

export interface BoneEntity {
  id: string;
  mesh: THREE.Group;
  baseY: number;
  x: number;
  z: number;
  origX: number;
  origY: number;
  origZ: number;
  collected: boolean;
  phase: number;
}

interface SparkParticle {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  gravity?: number;
  flutter?: number;
  baseScale?: number;
  spinSpeed?: number;
}

interface NoiseRing {
  mesh: THREE.Mesh;
  life: number;
  maxLife: number;
  maxRadius: number;
}

interface BobbingProp {
  obj: THREE.Object3D;
  baseY: number;
  phase: number;
}

interface SpinningProp {
  obj: THREE.Object3D;
  axis: 'x' | 'y' | 'z';
  speed: number;
  oscillate?: { amp: number; phase: number };
}

interface AmbientDriftField {
  points: THREE.Points;
  velocities: Float32Array;
  minY: number;
  maxY: number;
  minZ: number;
  maxZ: number;
  halfW: number;
}

interface EndlessLampAnchor {
  x: number;
  y: number;
  z: number;
  segIndex: number;
  phase: number;
  flickerRate: number;
  faulty: boolean;
  flickerFactor: number;
  globeMat: THREE.MeshStandardMaterial | null;
  haloSprite: THREE.Sprite;
}

interface EndlessMistWisp {
  mesh: THREE.Mesh;
  baseY: number;
  driftX: number;
  driftZ: number;
  phase: number;
  baseOpacity: number;
  relZ: number;
}

interface EndlessPuddleRipple {
  mesh: THREE.Mesh;
  age: number;
  maxAge: number;
  maxScale: number;
}

export interface RuntimePlatform extends PlatformDef {
  baseX: number;
  baseY: number;
  baseZ: number;
  dx: number;
  dy: number;
  dz: number;
  meshObj?: THREE.Object3D;
  meshYOffset: number;
  bounceAnim?: number;
}

function makeExclamationTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 128, 128);

  ctx.beginPath();
  ctx.arc(64, 64, 52, 0, Math.PI * 2);
  ctx.fillStyle = '#3b0909';
  ctx.fill();

  ctx.beginPath();
  ctx.arc(64, 64, 45, 0, Math.PI * 2);
  ctx.fillStyle = '#ff2a2a';
  ctx.fill();

  ctx.lineWidth = 5;
  ctx.strokeStyle = '#ffdd88';
  ctx.stroke();

  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.roundRect(54, 24, 20, 50, 8);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(64, 92, 11, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeMistWispTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 128, 128);

  // Layered soft misty puffs for organic low-lying street fog wisps
  const drawPuff = (cx: number, cy: number, r: number, alpha: number) => {
    const grad = ctx.createRadialGradient(cx, cy, r * 0.08, cx, cy, r);
    grad.addColorStop(0, `rgba(182, 206, 240, ${alpha})`);
    grad.addColorStop(0.5, `rgba(148, 174, 218, ${alpha * 0.55})`);
    grad.addColorStop(1, 'rgba(130, 156, 202, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);
  };
  drawPuff(64, 64, 54, 0.72);
  drawPuff(42, 68, 36, 0.45);
  drawPuff(88, 60, 34, 0.42);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeLampHaloTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 4, 64, 64, 60);
  grad.addColorStop(0, 'rgba(255, 236, 172, 0.85)');
  grad.addColorStop(0.32, 'rgba(255, 198, 102, 0.42)');
  grad.addColorStop(0.68, 'rgba(255, 168, 68, 0.12)');
  grad.addColorStop(1, 'rgba(255, 150, 50, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeShadowDiscTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(32, 32, 4, 32, 32, 30);
  grad.addColorStop(0, 'rgba(10, 10, 18, 0.72)');
  grad.addColorStop(0.65, 'rgba(10, 10, 18, 0.38)');
  grad.addColorStop(1, 'rgba(10, 10, 18, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(canvas);
}

function makePawPrintTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 128, 128);

  // Soft outer luminous halo
  const halo = ctx.createRadialGradient(64, 68, 8, 64, 68, 56);
  halo.addColorStop(0, 'rgba(255, 255, 255, 0.55)');
  halo.addColorStop(0.5, 'rgba(255, 255, 255, 0.22)');
  halo.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, 128, 128);

  // Crisp glowing inner shadow/bloom around pads
  ctx.shadowColor = 'rgba(255, 255, 255, 0.95)';
  ctx.shadowBlur = 12;
  ctx.fillStyle = '#ffffff';

  // Main metacarpal pad (heart/bean shape at lower center)
  ctx.beginPath();
  ctx.moveTo(64, 58);
  ctx.bezierCurveTo(84, 58, 92, 76, 86, 92);
  ctx.bezierCurveTo(81, 102, 71, 100, 64, 96);
  ctx.bezierCurveTo(57, 100, 47, 102, 42, 92);
  ctx.bezierCurveTo(36, 76, 44, 58, 64, 58);
  ctx.closePath();
  ctx.fill();

  // Four cute toe beans arranged in an arc facing forward (top of canvas)
  const toes: Array<[number, number, number, number, number]> = [
    [34, 56, 10, 13, -0.35],
    [52, 36, 10.5, 14, -0.12],
    [76, 36, 10.5, 14, 0.12],
    [94, 56, 10, 13, 0.35],
  ];
  for (const [tx, ty, rx, ry, rot] of toes) {
    ctx.save();
    ctx.translate(tx, ty);
    ctx.rotate(rot);
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

interface PawPrintDecal {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  life: number;
  maxLife: number;
  baseScale: number;
  peakOpacity: number;
}

export class AlleyWorld {
  public readonly scene: THREE.Scene;
  public readonly hemiLight: THREE.HemisphereLight;
  public readonly sunLight: THREE.DirectionalLight;
  public cat!: CatRig;
  public dogs: DogEntity[] = [];
  public bones: BoneEntity[] = [];
  public runtimePlatforms: RuntimePlatform[] = [];
  public paddedPawsPickup?: THREE.Group;
  public goalBucket?: THREE.Group;
  public goalBeacon?: THREE.Mesh;

  private currentLevel!: LevelDef;
  private levelGroup = new THREE.Group();
  private endlessHalfWidth = 5.6;
  private endlessMoon: THREE.Mesh | null = null;
  private endlessPooledLights: THREE.PointLight[] = [];
  private endlessLampAnchors: EndlessLampAnchor[] = [];
  private endlessMistWisps: EndlessMistWisp[] = [];
  private endlessDrizzleLines: THREE.LineSegments | null = null;
  private endlessDrizzleData: Float32Array | null = null;
  private endlessPuddleRipples: EndlessPuddleRipple[] = [];
  private endlessFogBaseDensity = 0.0235;
  private endlessGroundHoles: Array<EndlessGroundHole & { segIndex: number }> = [];
  private endlessSegments = new Map<
    number,
    {
      group: THREE.Group;
      platforms: Set<RuntimePlatform>;
      bones: Set<BoneEntity>;
      dogs: Set<DogEntity>;
    }
  >();
  private particles: SparkParticle[] = [];
  private noiseRings: NoiseRing[] = [];
  private pawPrints: PawPrintDecal[] = [];
  private bobbingProps: BobbingProp[] = [];
  private spinningProps: SpinningProp[] = [];
  private ambientFields: AmbientDriftField[] = [];
  private waterTexScroll: THREE.Texture | null = null;
  private lighthouseBeam: THREE.Object3D | null = null;

  private sparkGeo = new THREE.OctahedronGeometry(0.11, 0);
  private trailOrbGeo = new THREE.SphereGeometry(0.085, 6, 6);
  private confettiGeo = new THREE.BoxGeometry(0.18, 0.03, 0.11);
  private pawPrintGeo = new THREE.PlaneGeometry(0.62, 0.62);
  private goldSparkMat = new THREE.MeshBasicMaterial({ color: 0xffdf59 });
  private mintSparkMat = new THREE.MeshBasicMaterial({ color: 0x56ffd4 });
  private emberMats: THREE.MeshBasicMaterial[] = [
    new THREE.MeshBasicMaterial({ color: 0xff5a22 }),
    new THREE.MeshBasicMaterial({ color: 0xffb338 }),
    new THREE.MeshBasicMaterial({ color: 0xff2e3b }),
  ];
  private starlightMats: THREE.MeshBasicMaterial[] = [
    new THREE.MeshBasicMaterial({ color: 0x6bb8ff }),
    new THREE.MeshBasicMaterial({ color: 0xd6f0ff }),
    new THREE.MeshBasicMaterial({ color: 0xa285ff }),
  ];
  private sakuraMats: THREE.MeshBasicMaterial[] = [
    new THREE.MeshBasicMaterial({ color: 0xff7eb8 }),
    new THREE.MeshBasicMaterial({ color: 0xffd1e6 }),
    new THREE.MeshBasicMaterial({ color: 0xff4f94 }),
  ];
  private auroraMats: THREE.MeshBasicMaterial[] = [
    new THREE.MeshBasicMaterial({ color: 0x5ef2ff }),
    new THREE.MeshBasicMaterial({ color: 0x7cffcb }),
    new THREE.MeshBasicMaterial({ color: 0xb088ff }),
  ];
  private celestialMats: THREE.MeshBasicMaterial[] = [
    new THREE.MeshBasicMaterial({ color: 0xffe466 }),
    new THREE.MeshBasicMaterial({ color: 0xff52b8 }),
    new THREE.MeshBasicMaterial({ color: 0x4beeff }),
    new THREE.MeshBasicMaterial({ color: 0xffffff }),
  ];
  private confettiMats: THREE.MeshBasicMaterial[] = [
    new THREE.MeshBasicMaterial({ color: 0xffd740 }), // bright gold
    new THREE.MeshBasicMaterial({ color: 0xff5484 }), // festive coral pink
    new THREE.MeshBasicMaterial({ color: 0x4bffc4 }), // mint teal
    new THREE.MeshBasicMaterial({ color: 0x4cc9ff }), // sky cyan
    new THREE.MeshBasicMaterial({ color: 0xff9a3c }), // warm tangerine
    new THREE.MeshBasicMaterial({ color: 0xc97bff }), // festive lavender
    new THREE.MeshBasicMaterial({ color: 0xffffff }), // sparkling white
  ];
  private goalBucketPulse = 0;
  private exclTex = makeExclamationTexture();
  private mistWispTex = makeMistWispTexture();
  private lampHaloTex = makeLampHaloTexture();
  private pawPrintTex = makePawPrintTexture();

  private textures: Record<string, THREE.Texture> = {};
  private models: Record<string, THREE.Group> = {};
  private sharedTextures = new Set<THREE.Texture>();
  private mobileMode = false;

  constructor(scene: THREE.Scene, mobileMode = false) {
    this.scene = scene;
    this.mobileMode = mobileMode;

    scene.background = new THREE.Color(0x1b2342);
    scene.fog = new THREE.FogExp2(0x1b2342, 0.0145);

    this.hemiLight = new THREE.HemisphereLight(0x7c97d8, 0x593d2b, 1.35);
    scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xffdfb8, 2.0);
    this.sunLight.position.set(12, 24, 14);
    this.sunLight.castShadow = true;
    const shadowSize = mobileMode ? 512 : 1024;
    this.sunLight.shadow.mapSize.set(shadowSize, shadowSize);
    this.sunLight.shadow.camera.near = 2;
    this.sunLight.shadow.camera.far = mobileMode ? 52 : 70;
    const d = mobileMode ? 16 : 22;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0005;
    scene.add(this.sunLight);
    scene.add(this.sunLight.target);

    scene.add(this.levelGroup);
  }

  public isMobileMode(): boolean {
    return this.mobileMode;
  }

  public getShadowMapSize(): number {
    return this.sunLight.shadow.mapSize.x;
  }

  public setMobileMode(mobile: boolean): void {
    if (this.mobileMode === mobile) return;
    this.mobileMode = mobile;
    const shadowSize = mobile ? 512 : 1024;
    if (this.sunLight.shadow.mapSize.x !== shadowSize) {
      this.sunLight.shadow.mapSize.set(shadowSize, shadowSize);
      if (this.sunLight.shadow.map) {
        this.sunLight.shadow.map.dispose();
        this.sunLight.shadow.map = null;
      }
    }
    const d = mobile ? 16 : 22;
    this.sunLight.shadow.camera.far = mobile ? 52 : 70;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.camera.updateProjectionMatrix();
    if (mobile) {
      this.applyLightBudget();
    }
  }

  private applyLightBudget(): void {
    const pointLights: THREE.PointLight[] = [];
    this.levelGroup.traverse((obj) => {
      if ((obj as THREE.PointLight).isPointLight) {
        pointLights.push(obj as THREE.PointLight);
      }
    });
    const maxLights = this.mobileMode ? 2 : 4;
    if (pointLights.length <= maxLights) return;

    // Keep evenly spaced lights along the level (always preserving the goal bucket light at the end)
    const keepIndices = new Set<number>([pointLights.length - 1]);
    for (let k = 0; k < maxLights - 1; k++) {
      const idx = Math.floor(((k + 0.5) / (maxLights - 1)) * (pointLights.length - 1));
      keepIndices.add(idx);
    }
    for (let i = 0; i < pointLights.length; i++) {
      if (!keepIndices.has(i)) {
        const pt = pointLights[i];
        pt.parent?.remove(pt);
      }
    }
    this.hemiLight.intensity = Math.min(1.85, this.hemiLight.intensity + (this.mobileMode ? 0.16 : 0.08));
  }

  public async loadAssets(): Promise<void> {
    const texLoader = new THREE.TextureLoader();
    const gltfLoader = new GLTFLoader();

    const loadTex = (url: string, repeatX = 1, repeatY = 1): Promise<THREE.Texture> =>
      new Promise((resolve) => {
        texLoader.load(
          url,
          (t) => {
            t.colorSpace = THREE.SRGBColorSpace;
            t.wrapS = THREE.RepeatWrapping;
            t.wrapT = THREE.RepeatWrapping;
            t.repeat.set(repeatX, repeatY);
            t.anisotropy = this.mobileMode ? 1 : 4;
            resolve(t);
          },
          undefined,
          () => resolve(new THREE.Texture())
        );
      });

    const loadGlb = (url: string): Promise<THREE.Group> =>
      new Promise((resolve, reject) => {
        gltfLoader.load(
          url,
          (gltf) => {
            gltf.scene.traverse((obj) => {
              if ((obj as THREE.Mesh).isMesh) {
                const m = obj as THREE.Mesh;
                m.castShadow = true;
                m.receiveShadow = true;
              }
            });
            resolve(gltf.scene);
          },
          undefined,
          (err) => reject(err)
        );
      });

    const [
      cobbleTex,
      brickTex,
      woodTex,
      metalTex,
      rooftopTex,
      harborPlanksTex,
      harborWaterTex,
      marketTilesTex,
      subwayTilesTex,
      courtyardPaversTex,
      volcanoLavaTex,
      volcanoRockTex,
      carnivalBoardwalkTex,
      battlefieldEarthTex,
      templeStoneTex,
      iceFloorTex,
      catModel,
      dogModel,
      trashCanModel,
      crateModel,
      dumpsterModel,
      fishBoneModel,
      fishBucketModel,
      paddedPawsModel,
      streetlampModel,
    ] = await Promise.all([
      loadTex('assets/textures/alley_cobble.png', 5, 32),
      loadTex('assets/textures/brick_wall.png', 18, 4),
      loadTex('assets/textures/wood_crate.png', 1, 1),
      loadTex('assets/textures/metal_corrugated.png', 1, 1),
      loadTex('assets/textures/rooftop_tar.png', 4, 8),
      loadTex('assets/textures/harbor_planks.png', 4, 28),
      loadTex('assets/textures/harbor_water.png', 28, 32),
      loadTex('assets/textures/market_tiles.png', 5, 32),
      loadTex('assets/textures/subway_tiles.png', 16, 3),
      loadTex('assets/textures/courtyard_pavers.png', 5, 32),
      loadTex('assets/textures/volcano_lava.png', 22, 26),
      loadTex('assets/textures/volcano_rock.png', 4, 9),
      loadTex('assets/textures/carnival_boardwalk.png', 5, 30),
      loadTex('assets/textures/battlefield_earth.png', 5, 30),
      loadTex('assets/textures/temple_stone.png', 4, 28),
      loadTex('assets/textures/ice_floor.png', 4, 10),
      loadGlb('assets/models/cat.glb'),
      loadGlb('assets/models/dog.glb'),
      loadGlb('assets/models/trash_can.glb'),
      loadGlb('assets/models/crate.glb'),
      loadGlb('assets/models/dumpster.glb'),
      loadGlb('assets/models/fish_bone.glb'),
      loadGlb('assets/models/fish_bucket.glb'),
      loadGlb('assets/models/padded_paws.glb'),
      loadGlb('assets/models/streetlamp.glb'),
    ]);

    const makeUnitTile = (src: THREE.Texture): THREE.Texture => {
      const t = src.clone();
      t.repeat.set(1, 1);
      t.needsUpdate = true;
      return t;
    };

    this.textures = {
      cobble: cobbleTex,
      brick: brickTex,
      wood: woodTex,
      metal: metalTex,
      rooftop: rooftopTex,
      harborPlanks: harborPlanksTex,
      harborWater: harborWaterTex,
      marketTiles: marketTilesTex,
      subwayTiles: subwayTilesTex,
      courtyardPavers: courtyardPaversTex,
      volcanoLava: volcanoLavaTex,
      volcanoRock: volcanoRockTex,
      volcanoRockTile: makeUnitTile(volcanoRockTex),
      carnivalBoardwalk: carnivalBoardwalkTex,
      carnivalTile: makeUnitTile(carnivalBoardwalkTex),
      battlefieldEarth: battlefieldEarthTex,
      templeStone: templeStoneTex,
      templeStoneTile: makeUnitTile(templeStoneTex),
      iceFloor: iceFloorTex,
      iceFloorTile: makeUnitTile(iceFloorTex),
    };
    Object.values(this.textures).forEach((t) => this.sharedTextures.add(t));
    this.sharedTextures.add(this.exclTex);
    this.sharedTextures.add(this.mistWispTex);
    this.sharedTextures.add(this.lampHaloTex);

    this.models = {
      cat: catModel,
      dog: dogModel,
      trashCan: trashCanModel,
      crate: crateModel,
      dumpster: dumpsterModel,
      fishBone: fishBoneModel,
      fishBucket: fishBucketModel,
      paddedPaws: paddedPawsModel,
      streetlamp: streetlampModel,
    };

    // Apply chunky hand-painted textures onto prop GLB templates
    this.applyPropTexture(crateModel, 'CrateWood', woodTex);
    this.applyPropTexture(trashCanModel, 'TrashCanMetal', metalTex);
    this.applyPropTexture(dumpsterModel, 'DumpsterGreen', metalTex, 0x3b7a54);
    this.applyPropTexture(fishBucketModel, 'BucketMetal', metalTex);

    this.buildCat(catModel);
  }

  private collectTemplateResources(): {
    geos: Set<THREE.BufferGeometry>;
    mats: Set<THREE.Material>;
  } {
    const geos = new Set<THREE.BufferGeometry>();
    const mats = new Set<THREE.Material>();
    for (const tmpl of Object.values(this.models)) {
      tmpl.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const m = obj as THREE.Mesh;
          if (m.geometry) geos.add(m.geometry);
          if (Array.isArray(m.material)) {
            m.material.forEach((mat) => mats.add(mat));
          } else if (m.material) {
            mats.add(m.material);
          }
        }
      });
    }
    return { geos, mats };
  }

  private disposeGroupResources(group: THREE.Group): void {
    const { geos: templateGeos, mats: templateMats } = this.collectTemplateResources();
    group.traverse((obj) => {
      const anyObj = obj as THREE.Mesh | THREE.Line | THREE.Sprite;
      if (anyObj.geometry && !templateGeos.has(anyObj.geometry)) {
        anyObj.geometry.dispose();
      }
      const mat = anyObj.material;
      if (mat) {
        const mats = Array.isArray(mat) ? mat : [mat];
        for (const m of mats) {
          if (!templateMats.has(m)) {
            const std = m as THREE.MeshStandardMaterial;
            if (std.map && !this.sharedTextures.has(std.map)) {
              std.map.dispose();
            }
            m.dispose();
          }
        }
      }
    });
  }

  public clearLevel(): void {
    // Clear active particles and noise rings
    for (const p of this.particles) {
      this.scene.remove(p.mesh);
    }
    this.particles = [];

    for (const r of this.noiseRings) {
      this.scene.remove(r.mesh);
      r.mesh.geometry.dispose();
      (r.mesh.material as THREE.Material).dispose();
    }
    this.noiseRings = [];

    for (const pp of this.pawPrints) {
      this.scene.remove(pp.mesh);
      pp.mat.dispose();
    }
    this.pawPrints = [];

    // Dispose level-only resources
    this.disposeGroupResources(this.levelGroup);

    while (this.levelGroup.children.length > 0) {
      this.levelGroup.remove(this.levelGroup.children[0]);
    }

    this.dogs = [];
    this.bones = [];
    this.runtimePlatforms = [];
    this.bobbingProps = [];
    this.spinningProps = [];
    this.ambientFields = [];
    this.waterTexScroll = null;
    this.lighthouseBeam = null;
    this.paddedPawsPickup = undefined;
    this.goalBucket = undefined;
    this.goalBeacon = undefined;
    this.endlessSegments.clear();
    this.endlessMoon = null;
    this.endlessPooledLights = [];
    this.endlessLampAnchors = [];
    this.endlessMistWisps = [];
    this.endlessDrizzleLines = null;
    this.endlessDrizzleData = null;
    this.endlessPuddleRipples = [];
    this.endlessGroundHoles = [];
  }

  public initEndlessMode(halfWidth: number, startZ: number, fogDensityMult = 1.0): void {
    this.clearLevel();
    this.endlessHalfWidth = halfWidth;

    // Synthetic LevelDef so ground queries & platform builders use Brick Alley styling
    this.currentLevel = {
      index: -1,
      number: 0,
      id: 'endless_alley',
      name: 'Endless Alley',
      shortDesc: 'Survive as far as you can!',
      theme: 'alley',
      halfWidth,
      startZ,
      endZ: -1_000_000,
      hasSideWalls: true,
      fallDeathY: -5,
      fallReason: 'You tumbled out of the alley!',
      caughtSurfaceName: 'cobblestones',
      startToast: 'Endless Alley! Dodge dogs & collect fish bones!',
      completeSubtitle: '',
      playerSpawn: { x: 0, y: 0.45, z: 2.5 },
      paddedPawsPos: { x: 0, y: -999, z: 0 },
      goalBucketPos: { x: 0, y: -999, z: -999999 },
      groundZones: [
        {
          minX: -halfWidth - 2.0,
          maxX: halfWidth + 2.0,
          minZ: -1_000_000,
          maxZ: startZ + 4,
          y: 0,
        },
      ],
      platforms: [],
      fishBones: [],
      dogPatrols: [],
      lamps: [],
    };

    // Moody moonlit misty Brick Alley lighting & dynamic street fog (tuned so obstacles & dogs stay clear)
    this.endlessFogBaseDensity = 0.0235 * Math.max(0.6, Math.min(2.0, fogDensityMult));
    this.scene.background = new THREE.Color(0x1b2642);
    this.scene.fog = new THREE.FogExp2(0x1f2d4c, this.endlessFogBaseDensity);
    this.hemiLight.color.setHex(0x88a4e0);
    this.hemiLight.groundColor.setHex(0x523b2c);
    this.hemiLight.intensity = 1.42;
    this.sunLight.color.setHex(0xf7d8b5);
    this.sunLight.intensity = 1.95;

    // Starting back wall behind the player
    const backWallTex = this.textures.brick.clone();
    backWallTex.repeat.set(4, 4);
    backWallTex.needsUpdate = true;
    const frontWall = new THREE.Mesh(
      new THREE.BoxGeometry(halfWidth * 2 + 2.5, 14.0, 1.0),
      new THREE.MeshStandardMaterial({ map: backWallTex, roughness: 0.9 })
    );
    frontWall.position.set(0, 7.0, startZ + 1.5);
    frontWall.receiveShadow = true;
    this.levelGroup.add(frontWall);

    // Horizon twilight moon (tracks player Z so it stays on the horizon forever)
    const moon = new THREE.Mesh(
      new THREE.SphereGeometry(2.8, 16, 16),
      new THREE.MeshBasicMaterial({ color: 0xfff2cc, fog: false })
    );
    moon.position.set(-10, 26, -108);
    this.levelGroup.add(moon);
    this.endlessMoon = moon;

    // Fixed pool of warm streetlamp PointLights (2 on mobile, 4 on desktop — zero runtime shader recompiles!)
    this.endlessPooledLights = [];
    const pooledLightCount = this.mobileMode ? 2 : 4;
    for (let i = 0; i < pooledLightCount; i++) {
      const pt = new THREE.PointLight(0xffbe63, 30, 23, 1.45);
      pt.position.set(0, 4.85, -i * 12);
      this.levelGroup.add(pt);
      this.endlessPooledLights.push(pt);
    }

    // Subtle low-lying drifting street mist wisps (follow player Z seamlessly)
    this.endlessMistWisps = [];
    const mistGeo = new THREE.PlaneGeometry(5.6, 2.2);
    const mistCount = this.mobileMode ? 8 : 16;
    for (let i = 0; i < mistCount; i++) {
      const baseOpacity = 0.085 + (i % 4) * 0.018;
      const mat = new THREE.MeshBasicMaterial({
        map: this.mistWispTex,
        color: 0xaac4eb,
        transparent: true,
        opacity: baseOpacity,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      const mesh = new THREE.Mesh(mistGeo, mat);
      const scale = 0.85 + (i % 5) * 0.16;
      mesh.scale.set(scale * 1.15, scale, 1);
      const baseY = 0.42 + (i % 3) * 0.38;
      const relZ = -34 + (i / mistCount) * 44;
      const startX = (((i * 3.7) % 1) * 2 - 1) * (halfWidth - 1.2);
      mesh.position.set(startX, baseY, startZ + relZ);
      mesh.rotation.x = -0.35;
      mesh.renderOrder = 4;
      this.levelGroup.add(mesh);
      this.endlessMistWisps.push({
        mesh,
        baseY,
        driftX: (i % 2 === 0 ? 1 : -1) * (0.28 + (i % 3) * 0.12),
        driftZ: 0.18 + (i % 4) * 0.07,
        phase: i * 1.17,
        baseOpacity,
        relZ,
      });
    }

    // Light ambient night drizzle (faint slanted rain streaks in a single LineSegments draw call)
    const dropCount = this.mobileMode ? 65 : 150;
    const linePositions = new Float32Array(dropCount * 6);
    const dropData = new Float32Array(dropCount * 4); // x, y, relZ, speed
    for (let i = 0; i < dropCount; i++) {
      const x = (Math.random() * 2 - 1) * (halfWidth - 0.35);
      const y = Math.random() * 12.5;
      const relZ = -32 + Math.random() * 44;
      const speed = 9.5 + Math.random() * 4.5;
      dropData[i * 4] = x;
      dropData[i * 4 + 1] = y;
      dropData[i * 4 + 2] = relZ;
      dropData[i * 4 + 3] = speed;

      const v = i * 6;
      linePositions[v] = x;
      linePositions[v + 1] = y;
      linePositions[v + 2] = startZ + relZ;
      linePositions[v + 3] = x + 0.05;
      linePositions[v + 4] = y + 0.42;
      linePositions[v + 5] = startZ + relZ - 0.04;
    }
    const drizzleGeo = new THREE.BufferGeometry();
    drizzleGeo.setAttribute('position', new THREE.BufferAttribute(linePositions, 3));
    const drizzleMat = new THREE.LineBasicMaterial({
      color: 0xbcd4f7,
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
    });
    const drizzleLines = new THREE.LineSegments(drizzleGeo, drizzleMat);
    drizzleLines.frustumCulled = false;
    this.levelGroup.add(drizzleLines);
    this.endlessDrizzleLines = drizzleLines;
    this.endlessDrizzleData = dropData;

    // Pooled cobblestone puddle ripples (subtle expanding water rings on y = 0.025)
    this.endlessPuddleRipples = [];
    const rippleGeo = new THREE.RingGeometry(0.72, 1.0, 20);
    const rippleCount = this.mobileMode ? 6 : 12;
    for (let i = 0; i < rippleCount; i++) {
      const rippleMat = new THREE.MeshBasicMaterial({
        color: 0x9ec4f2,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(rippleGeo, rippleMat);
      mesh.rotation.x = -Math.PI / 2;
      mesh.position.set(
        (Math.random() * 2 - 1) * (halfWidth - 0.9),
        0.025,
        startZ - 2 - Math.random() * 26
      );
      mesh.scale.setScalar(0.08);
      this.levelGroup.add(mesh);
      const maxAge = 0.75 + Math.random() * 0.55;
      this.endlessPuddleRipples.push({
        mesh,
        age: Math.random() * maxAge,
        maxAge,
        maxScale: 0.34 + Math.random() * 0.24,
      });
    }
  }

  public appendEndlessSegment(seg: EndlessSegmentDef): void {
    if (this.endlessSegments.has(seg.index)) return;

    const segGroup = new THREE.Group();
    const segLen = seg.zStart - seg.zEnd;
    const centerZ = (seg.zStart + seg.zEnd) * 0.5;
    const hw = this.endlessHalfWidth;

    // Cobblestone floor for this segment (cut open shafts if this segment has a basement shortcut!)
    const cobbleTex = this.textures.cobble.clone();
    cobbleTex.repeat.set(4, 8);
    cobbleTex.needsUpdate = true;
    const cobbleMat = new THREE.MeshStandardMaterial({
      map: cobbleTex,
      roughness: 0.68,
      metalness: 0.1,
    });

    const shortcut = seg.shortcut;
    if (shortcut?.kind === 'basement' && shortcut.holes && shortcut.holes.length === 2) {
      for (const hole of shortcut.holes) {
        this.endlessGroundHoles.push({ ...hole, segIndex: seg.index });
      }
      const [entryHole, exitHole] = shortcut.holes;
      const holeMinX = Math.min(entryHole.minX, exitHole.minX);
      const holeMaxX = Math.max(entryHole.maxX, exitHole.maxX);
      const totalHalfW = hw + 1.2;

      const addCobblePatch = (minX: number, maxX: number, minZ: number, maxZ: number) => {
        const w = maxX - minX;
        const d = maxZ - minZ;
        if (w <= 0.05 || d <= 0.05) return;
        const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), cobbleMat);
        m.rotation.x = -Math.PI / 2;
        m.position.set((minX + maxX) * 0.5, 0, (minZ + maxZ) * 0.5);
        m.receiveShadow = true;
        segGroup.add(m);
      };

      // Left & right full-length cobblestone sidewalks flanking the central grate corridor
      addCobblePatch(-totalHalfW, holeMinX, seg.zEnd - 0.06, seg.zStart + 0.06);
      addCobblePatch(holeMaxX, totalHalfW, seg.zEnd - 0.06, seg.zStart + 0.06);
      // Center strips before entry grate, between entry & exit grates, and after exit grate
      addCobblePatch(holeMinX, holeMaxX, entryHole.maxZ, seg.zStart + 0.06);
      addCobblePatch(holeMinX, holeMaxX, exitHole.maxZ, entryHole.minZ);
      addCobblePatch(holeMinX, holeMaxX, seg.zEnd - 0.06, exitHole.minZ);

      // Build atmospheric lit subterranean subway tunnel + glowing grate frames
      const floorY = shortcut.floorY ?? -2.6;
      const tMinX = shortcut.tunnelMinX ?? -2.2;
      const tMaxX = shortcut.tunnelMaxX ?? 2.2;
      const tMinZ = shortcut.tunnelMinZ ?? seg.zEnd + 1.5;
      const tMaxZ = shortcut.tunnelMaxZ ?? seg.zStart - 1.0;
      const tLen = tMaxZ - tMinZ;
      const tCenterZ = (tMinZ + tMaxZ) * 0.5;
      const tWidth = tMaxX - tMinX;

      const subTileTex = this.textures.subwayTiles.clone();
      subTileTex.repeat.set(Math.max(2, Math.round(tLen / 3)), 2);
      subTileTex.needsUpdate = true;
      const subWallMat = new THREE.MeshStandardMaterial({
        map: subTileTex,
        color: 0xbfe8ec,
        roughness: 0.62,
        metalness: 0.12,
      });
      const subFloorTex = this.textures.subwayTiles.clone();
      subFloorTex.repeat.set(2, Math.max(4, Math.round(tLen / 2.2)));
      subFloorTex.needsUpdate = true;
      const subFloorMat = new THREE.MeshStandardMaterial({
        map: subFloorTex,
        color: 0x8fb3c4,
        roughness: 0.55,
        metalness: 0.18,
      });

      // Decorative tiled tunnel floor skin slightly above collision top
      const tunnelFloor = new THREE.Mesh(new THREE.PlaneGeometry(tWidth, tLen), subFloorMat);
      tunnelFloor.rotation.x = -Math.PI / 2;
      tunnelFloor.position.set(0, floorY + 0.015, tCenterZ);
      tunnelFloor.receiveShadow = true;
      segGroup.add(tunnelFloor);

      // Tiled interior walls lining the subterranean tunnel
      const wallH = Math.abs(floorY) - 0.04;
      const sideWallGeo = new THREE.PlaneGeometry(tLen, wallH);
      const leftSubWall = new THREE.Mesh(sideWallGeo, subWallMat);
      leftSubWall.position.set(tMinX + 0.02, floorY + wallH * 0.5, tCenterZ);
      leftSubWall.rotation.y = Math.PI / 2;
      segGroup.add(leftSubWall);

      const rightSubWall = new THREE.Mesh(sideWallGeo, subWallMat);
      rightSubWall.position.set(tMaxX - 0.02, floorY + wallH * 0.5, tCenterZ);
      rightSubWall.rotation.y = -Math.PI / 2;
      segGroup.add(rightSubWall);

      // Underside ceiling between the entry and exit shafts
      const ceilLen = Math.max(0.5, entryHole.minZ - exitHole.maxZ);
      const ceilCenterZ = (entryHole.minZ + exitHole.maxZ) * 0.5;
      const ceilingMat = new THREE.MeshStandardMaterial({
        color: 0x3b485c,
        roughness: 0.85,
      });
      const ceilingMesh = new THREE.Mesh(new THREE.PlaneGeometry(tWidth, ceilLen), ceilingMat);
      ceilingMesh.rotation.x = Math.PI / 2;
      ceilingMesh.position.set(0, -0.06, ceilCenterZ);
      segGroup.add(ceilingMesh);

      // Bright emissive cyan/amber subway light strips along the tunnel walls & ceiling
      const stripMat = new THREE.MeshStandardMaterial({
        color: 0xbafff5,
        emissive: 0x38f2d6,
        emissiveIntensity: 2.2,
        roughness: 0.2,
      });
      const amberStripMat = new THREE.MeshStandardMaterial({
        color: 0xffe4a0,
        emissive: 0xffb84d,
        emissiveIntensity: 1.9,
        roughness: 0.2,
      });
      for (let lz = entryHole.minZ - 2.0; lz >= exitHole.maxZ + 1.5; lz -= 3.8) {
        const lampBar = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.1, 0.28), amberStripMat);
        lampBar.position.set(0, -0.14, lz);
        segGroup.add(lampBar);
      }
      for (const side of [-1, 1]) {
        const guideRail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.1, tLen - 1.2), stripMat);
        guideRail.position.set(side * (tMaxX - 0.08), floorY + 0.35, tCenterZ);
        segGroup.add(guideRail);
      }

      // Glowing Subway Grate Rim Frames & iron bars around Entry and Exit shafts
      const frameMat = new THREE.MeshStandardMaterial({
        color: 0x33404f,
        metalness: 0.65,
        roughness: 0.38,
      });
      const glowRimMat = new THREE.MeshStandardMaterial({
        color: 0x8cfff0,
        emissive: 0x38f2d6,
        emissiveIntensity: 2.1,
        roughness: 0.25,
      });

      shortcut.holes.forEach((hole, holeIdx) => {
        const cx = (hole.minX + hole.maxX) * 0.5;
        const cz = (hole.minZ + hole.maxZ) * 0.5;
        const hwHole = (hole.maxX - hole.minX) * 0.5;
        const hdHole = (hole.maxZ - hole.minZ) * 0.5;
        const barThick = 0.16;

        // 4 outer curb edges around the open grate shaft
        const northBar = new THREE.Mesh(
          new THREE.BoxGeometry(hwHole * 2 + barThick * 2, 0.14, barThick),
          frameMat
        );
        northBar.position.set(cx, 0.05, hole.minZ - barThick * 0.5);
        segGroup.add(northBar);

        const southBar = northBar.clone();
        southBar.position.z = hole.maxZ + barThick * 0.5;
        segGroup.add(southBar);

        const westBar = new THREE.Mesh(
          new THREE.BoxGeometry(barThick, 0.14, hdHole * 2),
          frameMat
        );
        westBar.position.set(hole.minX - barThick * 0.5, 0.05, cz);
        segGroup.add(westBar);

        const eastBar = westBar.clone();
        eastBar.position.x = hole.maxX + barThick * 0.5;
        segGroup.add(eastBar);

        // Glowing cyan inner trim ring so players spot the secret grate from afar!
        const trimN = new THREE.Mesh(new THREE.BoxGeometry(hwHole * 2, 0.06, 0.07), glowRimMat);
        trimN.position.set(cx, 0.06, hole.minZ);
        segGroup.add(trimN);
        const trimS = trimN.clone();
        trimS.position.z = hole.maxZ;
        segGroup.add(trimS);
        const trimW = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.06, hdHole * 2), glowRimMat);
        trimW.position.set(hole.minX, 0.06, cz);
        segGroup.add(trimW);
        const trimE = trimW.clone();
        trimE.position.x = hole.maxX;
        segGroup.add(trimE);

        // Floating shimmer chevron beacon above the entry grate (pointing down) or exit grate (pointing up)
        const cone = new THREE.Mesh(
          new THREE.ConeGeometry(0.32, 0.52, 4),
          new THREE.MeshBasicMaterial({
            color: holeIdx === 0 ? 0x38f2d6 : 0xffdf66,
            transparent: true,
            opacity: 0.85,
          })
        );
        cone.position.set(cx, holeIdx === 0 ? 0.85 : 0.72, cz);
        cone.rotation.x = holeIdx === 0 ? Math.PI : 0;
        segGroup.add(cone);
        this.bobbingProps.push({
          obj: cone,
          baseY: cone.position.y,
          phase: seg.index + holeIdx * 1.5,
        });
      });
    } else {
      const ground = new THREE.Mesh(new THREE.PlaneGeometry(hw * 2 + 2.4, segLen + 0.12), cobbleMat);
      ground.rotation.x = -Math.PI / 2;
      ground.position.set(0, 0, centerZ);
      ground.receiveShadow = true;
      segGroup.add(ground);
    }

    // Secret Rooftop Shortcut visual cues (golden shimmer beacon above launch pad + rooftop lanterns)
    if (shortcut?.kind === 'rooftop') {
      const beaconRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.95, 0.06, 8, 24),
        new THREE.MeshBasicMaterial({
          color: 0xffd24d,
          transparent: true,
          opacity: 0.78,
        })
      );
      beaconRing.rotation.x = Math.PI / 2;
      beaconRing.position.set(shortcut.entryX, 0.55, shortcut.entryZ);
      segGroup.add(beaconRing);
      this.bobbingProps.push({
        obj: beaconRing,
        baseY: 0.55,
        phase: seg.index * 0.9,
      });

      const upArrow = new THREE.Mesh(
        new THREE.ConeGeometry(0.34, 0.56, 4),
        new THREE.MeshBasicMaterial({
          color: 0xffe478,
          transparent: true,
          opacity: 0.88,
        })
      );
      upArrow.position.set(shortcut.entryX, 1.55, shortcut.entryZ);
      segGroup.add(upArrow);
      this.bobbingProps.push({
        obj: upArrow,
        baseY: 1.55,
        phase: seg.index * 1.3,
      });

      // Decorative vertical fire-escape ladder bars leading eyes upward to the high rooftop catwalk
      const ladderMat = new THREE.MeshStandardMaterial({
        color: 0xffc857,
        emissive: 0xd98a1c,
        emissiveIntensity: 0.65,
        roughness: 0.45,
        metalness: 0.5,
      });
      const wallX = shortcut.entryX > 0 ? hw - 0.14 : -(hw - 0.14);
      for (const dz of [-0.32, 0.32]) {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 4.4, 0.08), ladderMat);
        rail.position.set(wallX, 2.4, shortcut.entryZ - 1.2 + dz);
        segGroup.add(rail);
      }
      for (let ry = 0.7; ry <= 4.3; ry += 0.6) {
        const rung = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.06, 0.66), ladderMat);
        rung.position.set(wallX, ry, shortcut.entryZ - 1.2);
        segGroup.add(rung);
      }
    }

    // Brick side walls & curbs
    const brickTex = this.textures.brick.clone();
    brickTex.repeat.set(6, 4);
    brickTex.needsUpdate = true;
    const wallMat = new THREE.MeshStandardMaterial({
      map: brickTex,
      roughness: 0.9,
      metalness: 0.02,
    });
    const wallGeo = new THREE.BoxGeometry(1.0, 15.0, segLen + 0.12);
    const curbMat = new THREE.MeshStandardMaterial({ color: 0x51586b, roughness: 0.8 });
    const curbGeo = new THREE.BoxGeometry(0.45, 0.24, segLen + 0.12);

    for (const side of [-1, 1]) {
      const wall = new THREE.Mesh(wallGeo, wallMat);
      wall.position.set(side * (hw + 0.5), 7.5, centerZ);
      wall.receiveShadow = true;
      wall.castShadow = true;
      segGroup.add(wall);

      const curb = new THREE.Mesh(curbGeo, curbMat);
      curb.position.set(side * (hw - 0.2), 0.12, centerZ);
      curb.receiveShadow = true;
      segGroup.add(curb);
    }

    // Cozy glowing apartment windows along both brick walls
    const winFrameMat = new THREE.MeshStandardMaterial({ color: 0x26222c, roughness: 0.7 });
    const winGlowMats = [
      new THREE.MeshStandardMaterial({
        color: 0xffe299,
        emissive: 0xffb84d,
        emissiveIntensity: 1.85,
        roughness: 0.18,
      }),
      new THREE.MeshStandardMaterial({
        color: 0xffebb8,
        emissive: 0xffca6b,
        emissiveIntensity: 1.4,
        roughness: 0.18,
      }),
      new THREE.MeshStandardMaterial({
        color: 0x3b486b,
        emissive: 0x232d4a,
        emissiveIntensity: 0.35,
        roughness: 0.4,
      }),
    ];
    const winGeo = new THREE.BoxGeometry(0.14, 1.85, 1.25);
    const paneGeo = new THREE.BoxGeometry(0.18, 1.58, 0.98);
    let winIdx = seg.index * 12;
    for (let z = seg.zStart - 4; z > seg.zEnd + 1; z -= 8) {
      for (const side of [-1, 1]) {
        for (const y of [4.2, 8.4]) {
          const lit = winIdx % 3 !== 2;
          const frame = new THREE.Mesh(winGeo, winFrameMat);
          frame.position.set(side * (hw - 0.04), y, z);
          segGroup.add(frame);

          const pane = new THREE.Mesh(paneGeo, lit ? winGlowMats[winIdx % 2] : winGlowMats[2]);
          pane.position.set(side * (hw - 0.06), y, z);
          segGroup.add(pane);
          winIdx++;
        }
      }
    }

    // Cast-iron streetlamps with per-lamp cloned emissive globes & soft mist halos for organic flickering
    for (let lampIdx = 0; lampIdx < seg.lamps.length; lampIdx++) {
      const lp = seg.lamps[lampIdx];
      const lamp = this.models.streetlamp.clone();
      lamp.position.set(lp.x, 0, lp.z);
      lamp.rotation.y = lp.rotY;

      let globeMat: THREE.MeshStandardMaterial | null = null;
      lamp.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const mesh = obj as THREE.Mesh;
          const m = mesh.material as THREE.MeshStandardMaterial | undefined;
          if (mesh.name === 'LampGlobe' || m?.name === 'LampGlass') {
            if (m && typeof m.clone === 'function') {
              const cloned = m.clone();
              cloned.emissiveIntensity = 1.35;
              mesh.material = cloned;
              globeMat = cloned;
            }
          }
        }
      });
      segGroup.add(lamp);

      const lightOffsetX = -Math.sin(lp.rotY) * 1.15;
      const anchorX = lp.x + lightOffsetX;
      const anchorY = 4.85;

      // Soft warm mist-glow halo around the lamp globe
      const haloMat = new THREE.SpriteMaterial({
        map: this.lampHaloTex,
        color: 0xffd284,
        transparent: true,
        opacity: 0.42,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const haloSprite = new THREE.Sprite(haloMat);
      haloSprite.position.set(anchorX, anchorY - 0.12, lp.z);
      haloSprite.scale.set(2.8, 2.8, 1);
      segGroup.add(haloSprite);

      // Give ~40% of lamps an occasional subtle electrical flutter; the rest have a gentle warm hum
      const lampSeed = seg.index * 7 + lampIdx * 3;
      const faulty = lampSeed % 5 === 1 || lampSeed % 5 === 3;
      this.endlessLampAnchors.push({
        x: anchorX,
        y: anchorY,
        z: lp.z,
        segIndex: seg.index,
        phase: lampSeed * 1.73,
        flickerRate: 1.0 + (lampSeed % 4) * 0.22,
        faulty,
        flickerFactor: 1.0,
        globeMat,
        haloSprite,
      });
    }

    // Overhead string lights (raised slightly on rooftop shortcut segments for clear headroom)
    const bulbGeo = new THREE.SphereGeometry(0.11, 8, 8);
    const bulbMat = new THREE.MeshBasicMaterial({ color: 0xffdf88 });
    const wireMat = new THREE.LineBasicMaterial({ color: 0x2b2d3c });
    const stringLightY = shortcut?.kind === 'rooftop' ? 8.6 : 7.2;
    for (let z = seg.zStart - 6; z > seg.zEnd + 2; z -= 12) {
      const pts: THREE.Vector3[] = [];
      const steps = 10;
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const x = THREE.MathUtils.lerp(-hw, hw, t);
        const sag = Math.sin(t * Math.PI) * 0.95;
        const y = stringLightY - sag;
        pts.push(new THREE.Vector3(x, y, z + (t - 0.5) * 1.8));
        if (i > 0 && i < steps && i % 2 === 0) {
          const bulb = new THREE.Mesh(bulbGeo, bulbMat);
          bulb.position.copy(pts[pts.length - 1]);
          segGroup.add(bulb);
        }
      }
      segGroup.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), wireMat));
    }

    // Build platforms, fish bones, and patrolling dogs directly into segGroup
    const platStart = this.runtimePlatforms.length;
    const boneStart = this.bones.length;
    const dogStart = this.dogs.length;

    const prevLevelGroup = this.levelGroup;
    this.levelGroup = segGroup;
    try {
      this.buildPlatforms(seg.platforms);
      this.buildFishBones(seg.fishBones);
      this.buildDogs(seg.dogPatrols);
    } finally {
      this.levelGroup = prevLevelGroup;
    }

    this.levelGroup.add(segGroup);
    this.endlessSegments.set(seg.index, {
      group: segGroup,
      platforms: new Set(this.runtimePlatforms.slice(platStart)),
      bones: new Set(this.bones.slice(boneStart)),
      dogs: new Set(this.dogs.slice(dogStart)),
    });
  }

  public removeEndlessSegment(segIndex: number): void {
    const seg = this.endlessSegments.get(segIndex);
    if (!seg) return;

    this.runtimePlatforms = this.runtimePlatforms.filter((p) => !seg.platforms.has(p));
    this.bones = this.bones.filter((b) => !seg.bones.has(b));
    this.dogs = this.dogs.filter((d) => !seg.dogs.has(d));
    this.endlessLampAnchors = this.endlessLampAnchors.filter((l) => l.segIndex !== segIndex);
    this.endlessGroundHoles = this.endlessGroundHoles.filter((h) => h.segIndex !== segIndex);

    this.levelGroup.remove(seg.group);
    this.disposeGroupResources(seg.group);
    this.endlessSegments.delete(segIndex);
  }

  public updateEndlessEnvironment(playerZ: number, dt = 0, elapsed = 0): void {
    if (this.endlessMoon) {
      this.endlessMoon.position.z = playerZ - 110;
    }

    // 1. Gentle rolling street fog density modulation (scales cleanly with Daily Challenge fog multiplier)
    if (this.scene.fog instanceof THREE.FogExp2) {
      const fogWave =
        Math.sin(elapsed * 0.28) * 0.0028 + Math.sin(elapsed * 0.13 + 1.4) * 0.0014;
      const minDensity = Math.max(0.015, this.endlessFogBaseDensity - 0.0045);
      const maxDensity = Math.min(0.055, this.endlessFogBaseDensity + 0.005);
      this.scene.fog.density = THREE.MathUtils.clamp(
        this.endlessFogBaseDensity + fogWave,
        minDensity,
        maxDensity
      );
    }

    // 2. Organic streetlamp flickering (both globe emissive, mist halo, and pooled PointLights)
    for (const anchor of this.endlessLampAnchors) {
      const t = elapsed * anchor.flickerRate + anchor.phase;
      // Subtle warm hum on every lamp
      let factor = 0.95 + Math.sin(t * 2.7) * 0.045 + Math.sin(t * 7.3) * 0.025;

      if (anchor.faulty) {
        // Periodic brief electrical flutter window every ~6.5 seconds
        const cycle = ((t * 0.55) % 6.5 + 6.5) % 6.5;
        if (cycle < 0.55) {
          const flutter =
            Math.sin(t * 38.0) * 0.5 + Math.sin(t * 61.0 + 1.2) * 0.5;
          if (flutter < -0.15) {
            factor *= 0.36 + (flutter + 1.0) * 0.35;
          } else {
            factor *= 0.88 + flutter * 0.18;
          }
        } else if (cycle > 3.1 && cycle < 3.28) {
          // Quick single micro-blink
          factor *= 0.52;
        }
      }

      anchor.flickerFactor = THREE.MathUtils.clamp(factor, 0.32, 1.12);

      if (anchor.globeMat) {
        anchor.globeMat.emissiveIntensity = 1.38 * anchor.flickerFactor;
      }
      const haloMat = anchor.haloSprite.material as THREE.SpriteMaterial;
      haloMat.opacity = 0.42 * anchor.flickerFactor;
      const haloScale = 2.45 + 0.45 * anchor.flickerFactor;
      anchor.haloSprite.scale.set(haloScale, haloScale, 1);
    }

    if (this.endlessPooledLights.length > 0 && this.endlessLampAnchors.length > 0) {
      // Position the 4 pooled streetlamp lights on the 4 closest lamps to the player
      const sorted = [...this.endlessLampAnchors].sort(
        (a, b) => Math.abs(a.z - playerZ) - Math.abs(b.z - playerZ)
      );
      for (let i = 0; i < this.endlessPooledLights.length; i++) {
        const anchor = sorted[i];
        if (anchor) {
          this.endlessPooledLights[i].position.set(anchor.x, anchor.y, anchor.z);
          this.endlessPooledLights[i].intensity = 30 * anchor.flickerFactor;
        } else {
          this.endlessPooledLights[i].intensity = 0;
        }
      }
    }

    // 3. Low-lying street mist wisps gently drifting along the alley floor
    const hw = this.endlessHalfWidth;
    for (const wisp of this.endlessMistWisps) {
      wisp.mesh.position.x += wisp.driftX * dt;
      if (wisp.mesh.position.x > hw - 0.8) wisp.mesh.position.x = -(hw - 0.8);
      if (wisp.mesh.position.x < -(hw - 0.8)) wisp.mesh.position.x = hw - 0.8;

      wisp.relZ += wisp.driftZ * dt;
      if (wisp.relZ > 10) wisp.relZ -= 44;
      if (wisp.relZ < -34) wisp.relZ += 44;

      wisp.mesh.position.z = playerZ + wisp.relZ;
      wisp.mesh.position.y = wisp.baseY + Math.sin(elapsed * 0.75 + wisp.phase) * 0.14;
      const mat = wisp.mesh.material as THREE.MeshBasicMaterial;
      mat.opacity = wisp.baseOpacity * (0.78 + Math.sin(elapsed * 0.5 + wisp.phase) * 0.22);
    }

    // 4. Light ambient night drizzle streaks following the player corridor
    if (this.endlessDrizzleLines && this.endlessDrizzleData) {
      const posAttr = this.endlessDrizzleLines.geometry.getAttribute(
        'position'
      ) as THREE.BufferAttribute;
      const arr = posAttr.array as Float32Array;
      const data = this.endlessDrizzleData;
      const count = data.length / 4;
      for (let i = 0; i < count; i++) {
        const dIdx = i * 4;
        let x = data[dIdx] - 0.75 * dt;
        let y = data[dIdx + 1] - data[dIdx + 3] * dt;
        let relZ = data[dIdx + 2];

        if (y < 0.05) {
          y = 11.5 + Math.random() * 2.0;
          x = (Math.random() * 2 - 1) * (hw - 0.35);
          relZ = -32 + Math.random() * 44;
        }
        if (x < -(hw - 0.25)) x = hw - 0.35;

        data[dIdx] = x;
        data[dIdx + 1] = y;
        data[dIdx + 2] = relZ;

        const wz = playerZ + relZ;
        const v = i * 6;
        arr[v] = x;
        arr[v + 1] = y;
        arr[v + 2] = wz;
        arr[v + 3] = x + 0.055;
        arr[v + 4] = y + 0.42;
        arr[v + 5] = wz - 0.04;
      }
      posAttr.needsUpdate = true;
    }

    // 5. Subtle puddle ripples on wet cobblestones
    for (const r of this.endlessPuddleRipples) {
      r.age += dt;
      if (r.age >= r.maxAge) {
        r.age = 0;
        r.maxAge = 0.75 + Math.random() * 0.55;
        r.maxScale = 0.32 + Math.random() * 0.24;
        r.mesh.position.set(
          (Math.random() * 2 - 1) * (hw - 0.9),
          0.025,
          playerZ + 6 - Math.random() * 32
        );
      }
      const t = r.age / r.maxAge;
      const s = THREE.MathUtils.lerp(0.06, r.maxScale, t);
      r.mesh.scale.setScalar(s);
      const mat = r.mesh.material as THREE.MeshBasicMaterial;
      mat.opacity = Math.sin(t * Math.PI) * 0.26;
    }
  }

  public loadLevel(level: LevelDef): void {
    this.clearLevel();
    this.currentLevel = level;

    // Configure lighting & sky for the level theme
    if (level.theme === 'alley') {
      this.scene.background = new THREE.Color(level.skyColor ?? 0x1b2342);
      this.scene.fog = new THREE.FogExp2(level.fogColor ?? 0x1b2342, 0.0145);
      this.hemiLight.color.setHex(0x7c97d8);
      this.hemiLight.groundColor.setHex(0x593d2b);
      this.hemiLight.intensity = 1.35;
      this.sunLight.color.setHex(0xffdfb8);
      this.sunLight.intensity = 2.0;
      this.buildAlleyArchitecture(level);
    } else if (level.theme === 'rooftop') {
      this.scene.background = new THREE.Color(level.skyColor ?? 0x0f1a38);
      this.scene.fog = new THREE.FogExp2(level.fogColor ?? 0x132247, 0.0082);
      this.hemiLight.color.setHex(0x8cb4f5);
      this.hemiLight.groundColor.setHex(0x3a4260);
      this.hemiLight.intensity = 1.48;
      this.sunLight.color.setHex(0xdcebff);
      this.sunLight.intensity = 2.25;
      this.buildRooftopArchitecture(level);
    } else if (level.theme === 'harbor') {
      this.scene.background = new THREE.Color(level.skyColor ?? 0x142238);
      this.scene.fog = new THREE.FogExp2(level.fogColor ?? 0x172840, 0.0088);
      this.hemiLight.color.setHex(0x84addc);
      this.hemiLight.groundColor.setHex(0x523f2e);
      this.hemiLight.intensity = 1.42;
      this.sunLight.color.setHex(0xffd7ad);
      this.sunLight.intensity = 2.1;
      this.buildHarborArchitecture(level);
    } else if (level.theme === 'market') {
      this.scene.background = new THREE.Color(level.skyColor ?? 0x211424);
      this.scene.fog = new THREE.FogExp2(level.fogColor ?? 0x241628, 0.0135);
      this.hemiLight.color.setHex(0xffc38c);
      this.hemiLight.groundColor.setHex(0x5e3429);
      this.hemiLight.intensity = 1.45;
      this.sunLight.color.setHex(0xffcfa0);
      this.sunLight.intensity = 2.05;
      this.buildNightMarketArchitecture(level);
    } else if (level.theme === 'subway') {
      this.scene.background = new THREE.Color(level.skyColor ?? 0x131d29);
      this.scene.fog = new THREE.FogExp2(level.fogColor ?? 0x152230, 0.013);
      this.hemiLight.color.setHex(0xbbe6f5);
      this.hemiLight.groundColor.setHex(0x3b4856);
      this.hemiLight.intensity = 1.55;
      this.sunLight.color.setHex(0xe8f6ff);
      this.sunLight.intensity = 1.9;
      this.buildSubwayArchitecture(level);
    } else if (level.theme === 'construction') {
      this.scene.background = new THREE.Color(level.skyColor ?? 0x162033);
      this.scene.fog = new THREE.FogExp2(level.fogColor ?? 0x1a263b, 0.009);
      this.hemiLight.color.setHex(0x9fb8db);
      this.hemiLight.groundColor.setHex(0x4f4335);
      this.hemiLight.intensity = 1.46;
      this.sunLight.color.setHex(0xffe0ad);
      this.sunLight.intensity = 2.2;
      this.buildConstructionArchitecture(level);
    } else if (level.theme === 'park') {
      this.scene.background = new THREE.Color(level.skyColor ?? 0x10212e);
      this.scene.fog = new THREE.FogExp2(level.fogColor ?? 0x132836, 0.0105);
      this.hemiLight.color.setHex(0x88d4c8);
      this.hemiLight.groundColor.setHex(0x284734);
      this.hemiLight.intensity = 1.45;
      this.sunLight.color.setHex(0xe4f5d8);
      this.sunLight.intensity = 2.1;
      this.buildParkArchitecture(level);
    } else if (level.theme === 'volcano') {
      this.scene.background = new THREE.Color(level.skyColor ?? 0x2b1114);
      this.scene.fog = new THREE.FogExp2(level.fogColor ?? 0x381515, 0.0095);
      this.hemiLight.color.setHex(0xffb580);
      this.hemiLight.groundColor.setHex(0x8c2e14);
      this.hemiLight.intensity = 1.55;
      this.sunLight.color.setHex(0xffcf99);
      this.sunLight.intensity = 2.25;
      this.buildVolcanoArchitecture(level);
    } else if (level.theme === 'amusement_park') {
      this.scene.background = new THREE.Color(level.skyColor ?? 0x241942);
      this.scene.fog = new THREE.FogExp2(level.fogColor ?? 0x2a1d4d, 0.0085);
      this.hemiLight.color.setHex(0xd4b8ff);
      this.hemiLight.groundColor.setHex(0x6b4752);
      this.hemiLight.intensity = 1.58;
      this.sunLight.color.setHex(0xffe8c2);
      this.sunLight.intensity = 2.2;
      this.buildAmusementParkArchitecture(level);
    } else if (level.theme === 'battlefield') {
      this.scene.background = new THREE.Color(level.skyColor ?? 0x2c201b);
      this.scene.fog = new THREE.FogExp2(level.fogColor ?? 0x382820, 0.0105);
      this.hemiLight.color.setHex(0xffcfa0);
      this.hemiLight.groundColor.setHex(0x5c4632);
      this.hemiLight.intensity = 1.52;
      this.sunLight.color.setHex(0xffd6a3);
      this.sunLight.intensity = 2.2;
      this.buildBattlefieldArchitecture(level);
    } else if (level.theme === 'ancient_temple') {
      this.scene.background = new THREE.Color(level.skyColor ?? 0x172421);
      this.scene.fog = new THREE.FogExp2(level.fogColor ?? 0x1d2e29, 0.0098);
      this.hemiLight.color.setHex(0xa8e0c8);
      this.hemiLight.groundColor.setHex(0x5c4b30);
      this.hemiLight.intensity = 1.52;
      this.sunLight.color.setHex(0xffe4b3);
      this.sunLight.intensity = 2.2;
      this.buildAncientTempleArchitecture(level);
    } else if (level.theme === 'ice_cavern') {
      this.scene.background = new THREE.Color(level.skyColor ?? 0x0d2138);
      this.scene.fog = new THREE.FogExp2(level.fogColor ?? 0x112b47, 0.0092);
      this.hemiLight.color.setHex(0xa8e8ff);
      this.hemiLight.groundColor.setHex(0x284b73);
      this.hemiLight.intensity = 1.6;
      this.sunLight.color.setHex(0xe0f7ff);
      this.sunLight.intensity = 2.25;
      this.buildIceCavernArchitecture(level);
    } else {
      this.scene.background = new THREE.Color(level.skyColor ?? 0x181330);
      this.scene.fog = new THREE.FogExp2(level.fogColor ?? 0x1b1636, 0.012);
      this.hemiLight.color.setHex(0xb28cff);
      this.hemiLight.groundColor.setHex(0x3d3b5c);
      this.hemiLight.intensity = 1.48;
      this.sunLight.color.setHex(0xf5e2ff);
      this.sunLight.intensity = 2.0;
      this.buildNeonCourtyardArchitecture(level);
    }

    this.buildPlatforms(level.platforms);
    this.buildDogs(level.dogPatrols);
    this.buildFishBones(level.fishBones);
    this.buildPaddedPawsPickup(level.paddedPawsPos);
    this.buildGoalBucket(level.goalBucketPos);
    this.applyLightBudget();
  }

  private applyPropTexture(
    root: THREE.Object3D,
    matName: string,
    tex: THREE.Texture,
    tintHex?: number
  ): void {
    root.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        const mat = mesh.material as THREE.MeshStandardMaterial;
        if (mat && mat.name === matName) {
          mat.map = tex;
          if (tintHex !== undefined) {
            mat.color.setHex(tintHex);
          } else {
            mat.color.setHex(0xffffff);
          }
          mat.needsUpdate = true;
        }
      }
    });
  }

  // ==================== LEVEL 1: BRICK ALLEY ====================
  private buildAlleyArchitecture(level: LevelDef): void {
    const alleyLen = level.startZ - level.endZ + 6;
    const centerZ = (level.startZ + level.endZ) * 0.5;
    const hw = level.halfWidth;

    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(hw * 2 + 2.4, alleyLen),
      new THREE.MeshStandardMaterial({
        map: this.textures.cobble,
        roughness: 0.88,
        metalness: 0.05,
      })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.position.set(0, 0, centerZ);
    ground.receiveShadow = true;
    this.levelGroup.add(ground);

    const wallMat = new THREE.MeshStandardMaterial({
      map: this.textures.brick,
      roughness: 0.9,
      metalness: 0.02,
    });
    const wallGeo = new THREE.BoxGeometry(1.0, 15.0, alleyLen);
    const curbMat = new THREE.MeshStandardMaterial({ color: 0x51586b, roughness: 0.85 });
    const curbGeo = new THREE.BoxGeometry(0.45, 0.24, alleyLen);

    for (const side of [-1, 1]) {
      const wall = new THREE.Mesh(wallGeo, wallMat);
      wall.position.set(side * (hw + 0.5), 7.5, centerZ);
      wall.receiveShadow = true;
      wall.castShadow = true;
      this.levelGroup.add(wall);

      const curb = new THREE.Mesh(curbGeo, curbMat);
      curb.position.set(side * (hw - 0.2), 0.12, centerZ);
      curb.receiveShadow = true;
      this.levelGroup.add(curb);
    }

    const backWallTex = this.textures.brick.clone();
    backWallTex.repeat.set(4, 4);
    backWallTex.needsUpdate = true;
    const endWallMat = new THREE.MeshStandardMaterial({ map: backWallTex, roughness: 0.9 });

    const backWall = new THREE.Mesh(new THREE.BoxGeometry(hw * 2 + 2.5, 16.0, 1.0), endWallMat);
    backWall.position.set(0, 8.0, level.endZ - 0.5);
    backWall.receiveShadow = true;
    this.levelGroup.add(backWall);

    const frontWall = new THREE.Mesh(new THREE.BoxGeometry(hw * 2 + 2.5, 14.0, 1.0), endWallMat);
    frontWall.position.set(0, 7.0, level.startZ + 1.5);
    frontWall.receiveShadow = true;
    this.levelGroup.add(frontWall);

    // Cozy glowing apartment windows
    const winFrameMat = new THREE.MeshStandardMaterial({ color: 0x26222c, roughness: 0.7 });
    const winGlowMats = [
      new THREE.MeshStandardMaterial({
        color: 0xffe299,
        emissive: 0xffb84d,
        emissiveIntensity: 1.9,
        roughness: 0.18,
      }),
      new THREE.MeshStandardMaterial({
        color: 0xffebb8,
        emissive: 0xffca6b,
        emissiveIntensity: 1.45,
        roughness: 0.18,
      }),
      new THREE.MeshStandardMaterial({
        color: 0x3b486b,
        emissive: 0x232d4a,
        emissiveIntensity: 0.35,
        roughness: 0.4,
      }),
    ];

    const winGeo = new THREE.BoxGeometry(0.14, 1.85, 1.25);
    const paneGeo = new THREE.BoxGeometry(0.18, 1.58, 0.98);
    let winIdx = 0;
    for (let z = -3; z >= -78; z -= 7.5) {
      for (const side of [-1, 1]) {
        for (const y of [4.2, 8.4]) {
          const lit = winIdx % 3 !== 2;
          const frame = new THREE.Mesh(winGeo, winFrameMat);
          frame.position.set(side * (hw - 0.04), y, z);
          this.levelGroup.add(frame);

          const pane = new THREE.Mesh(paneGeo, lit ? winGlowMats[winIdx % 2] : winGlowMats[2]);
          pane.position.set(side * (hw - 0.06), y, z);
          this.levelGroup.add(pane);
          winIdx++;
        }
      }
    }

    // Cast-iron streetlamps
    for (const lp of level.lamps) {
      const lamp = this.models.streetlamp.clone();
      lamp.position.set(lp.x, 0, lp.z);
      lamp.rotation.y = lp.rotY;
      this.levelGroup.add(lamp);

      const lightOffsetX = -Math.sin(lp.rotY) * 1.15;
      const pt = new THREE.PointLight(0xffbe63, 28, 22, 1.45);
      pt.position.set(lp.x + lightOffsetX, 4.85, lp.z);
      this.levelGroup.add(pt);
    }

    // Overhead string lights
    const bulbGeo = new THREE.SphereGeometry(0.11, 8, 8);
    const bulbMat = new THREE.MeshBasicMaterial({ color: 0xffdf88 });
    const wireMat = new THREE.LineBasicMaterial({ color: 0x2b2d3c });

    for (let z = -6; z >= -74; z -= 11) {
      const pts: THREE.Vector3[] = [];
      const steps = 10;
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const x = THREE.MathUtils.lerp(-hw, hw, t);
        const sag = Math.sin(t * Math.PI) * 0.95;
        const y = 7.2 - sag;
        pts.push(new THREE.Vector3(x, y, z + (t - 0.5) * 1.8));
        if (i > 0 && i < steps && i % 2 === 0) {
          const bulb = new THREE.Mesh(bulbGeo, bulbMat);
          bulb.position.copy(pts[pts.length - 1]);
          this.levelGroup.add(bulb);
        }
      }
      this.levelGroup.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), wireMat));
    }

    // Distant twilight crescent moon
    const moon = new THREE.Mesh(
      new THREE.SphereGeometry(2.6, 16, 16),
      new THREE.MeshBasicMaterial({ color: 0xfff2cc })
    );
    moon.position.set(-10, 26, -108);
    this.levelGroup.add(moon);
  }

  // ==================== LEVEL 2: ROOFTOP SKYLINE ====================
  private buildRooftopArchitecture(level: LevelDef): void {
    const roofDeckMat = new THREE.MeshStandardMaterial({
      map: this.textures.rooftop,
      roughness: 0.9,
      metalness: 0.05,
    });
    const buildingBodyMat = new THREE.MeshStandardMaterial({
      map: this.textures.brick,
      color: 0x6b7294,
      roughness: 0.92,
    });
    const parapetMat = new THREE.MeshStandardMaterial({
      color: 0x5c647d,
      roughness: 0.85,
    });

    // Build each rooftop building from level.groundZones
    for (const gz of level.groundZones) {
      const w = gz.maxX - gz.minX;
      const d = gz.maxZ - gz.minZ;
      const cx = (gz.minX + gz.maxX) * 0.5;
      const cz = (gz.minZ + gz.maxZ) * 0.5;

      // Top tar-gravel roof surface
      const roof = new THREE.Mesh(new THREE.PlaneGeometry(w, d), roofDeckMat);
      roof.rotation.x = -Math.PI / 2;
      roof.position.set(cx, gz.y, cz);
      roof.receiveShadow = true;
      this.levelGroup.add(roof);

      // Tall building body dropping into the city below
      const bodyH = 22;
      const body = new THREE.Mesh(new THREE.BoxGeometry(w, bodyH, d), buildingBodyMat);
      body.position.set(cx, gz.y - bodyH * 0.5 - 0.02, cz);
      body.receiveShadow = true;
      this.levelGroup.add(body);

      // Low stone parapet rails along left and right edges of each roof
      const railGeo = new THREE.BoxGeometry(0.42, 0.58, d);
      for (const side of [-1, 1]) {
        const rail = new THREE.Mesh(railGeo, parapetMat);
        rail.position.set(cx + side * (w * 0.5 - 0.21), gz.y + 0.29, cz);
        rail.castShadow = true;
        rail.receiveShadow = true;
        this.levelGroup.add(rail);
      }
    }

    // Subtle rooftop work-lamp posts
    const postMat = new THREE.MeshStandardMaterial({ color: 0x2d3548, roughness: 0.6, metalness: 0.6 });
    const bulbMat = new THREE.MeshBasicMaterial({ color: 0xffe4a0 });
    for (const lp of level.lamps) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 3.8, 8), postMat);
      post.position.set(lp.x, 1.9, lp.z);
      post.castShadow = true;
      this.levelGroup.add(post);

      const globe = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 10), bulbMat);
      globe.position.set(lp.x, 3.85, lp.z);
      this.levelGroup.add(globe);

      const pt = new THREE.PointLight(0xffcf80, 26, 22, 1.4);
      pt.position.set(lp.x, 3.9, lp.z);
      this.levelGroup.add(pt);
    }

    // Distant glowing city skyline silhouettes around left, right, and horizon!
    const towerMatDark = new THREE.MeshStandardMaterial({ color: 0x16203a, roughness: 0.9 });
    const towerMatMid = new THREE.MeshStandardMaterial({ color: 0x1e2c4f, roughness: 0.88 });
    const winGoldMat = new THREE.MeshBasicMaterial({ color: 0xffdc85 });
    const winCyanMat = new THREE.MeshBasicMaterial({ color: 0x8ad8ff });

    const skylineTowers: Array<{ x: number; z: number; w: number; h: number; d: number }> = [
      // Left skyline
      { x: -24, z: -6, w: 9, h: 28, d: 10 },
      { x: -30, z: -24, w: 11, h: 36, d: 12 },
      { x: -22, z: -42, w: 8, h: 24, d: 9 },
      { x: -32, z: -60, w: 12, h: 42, d: 12 },
      { x: -25, z: -82, w: 10, h: 32, d: 11 },
      // Right skyline
      { x: 25, z: -10, w: 10, h: 30, d: 10 },
      { x: 32, z: -28, w: 11, h: 40, d: 12 },
      { x: 23, z: -46, w: 9, h: 26, d: 9 },
      { x: 30, z: -66, w: 12, h: 38, d: 12 },
      { x: 24, z: -86, w: 10, h: 34, d: 10 },
      // Horizon skyline behind Water Tower
      { x: -22, z: -116, w: 12, h: 44, d: 10 },
      { x: -7, z: -122, w: 11, h: 52, d: 10 },
      { x: 8, z: -118, w: 13, h: 40, d: 10 },
      { x: 24, z: -115, w: 11, h: 48, d: 10 },
    ];

    const winPaneGeo = new THREE.PlaneGeometry(1.1, 1.4);
    skylineTowers.forEach((t, idx) => {
      const tower = new THREE.Mesh(
        new THREE.BoxGeometry(t.w, t.h, t.d),
        idx % 2 === 0 ? towerMatDark : towerMatMid
      );
      tower.position.set(t.x, t.h * 0.5 - 18, t.z);
      this.levelGroup.add(tower);

      // Glowing windows on the inward-facing side
      const faceX = t.x < -12 ? t.x + t.w * 0.5 + 0.08 : t.x > 12 ? t.x - t.w * 0.5 - 0.08 : t.x;
      const isHorizon = Math.abs(t.x) <= 24 && t.z < -105;
      for (let row = 0; row < 5; row++) {
        for (let col = -1; col <= 1; col++) {
          if ((idx + row * 3 + col) % 3 === 0) continue;
          const pane = new THREE.Mesh(winPaneGeo, (row + idx) % 4 === 0 ? winCyanMat : winGoldMat);
          const wy = t.h - 22 - row * 3.4;
          if (isHorizon) {
            pane.position.set(t.x + col * 2.6, wy, t.z + t.d * 0.5 + 0.08);
          } else {
            pane.position.set(faceX, wy, t.z + col * 2.4);
            pane.rotation.y = t.x < 0 ? Math.PI / 2 : -Math.PI / 2;
          }
          this.levelGroup.add(pane);
        }
      }
    });

    // Large luminous full moon + halo
    const moon = new THREE.Mesh(
      new THREE.SphereGeometry(5.2, 20, 20),
      new THREE.MeshBasicMaterial({ color: 0xfff6d6 })
    );
    moon.position.set(14, 30, -125);
    this.levelGroup.add(moon);

    const moonHalo = new THREE.Mesh(
      new THREE.SphereGeometry(7.6, 16, 16),
      new THREE.MeshBasicMaterial({ color: 0x8bb8ff, transparent: true, opacity: 0.16 })
    );
    moonHalo.position.copy(moon.position);
    this.levelGroup.add(moonHalo);

    // Twinkling starfield dome
    const starPositions: number[] = [];
    for (let i = 0; i < 160; i++) {
      const sx = (Math.sin(i * 12.9898) * 43758.5453) % 1;
      const sy = (Math.sin(i * 78.233) * 43758.5453) % 1;
      const sz = (Math.sin(i * 39.425) * 43758.5453) % 1;
      starPositions.push((sx - 0.5) * 180, 22 + Math.abs(sy) * 45, -135 + Math.abs(sz) * 145);
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.Float32BufferAttribute(starPositions, 3));
    const stars = new THREE.Points(
      starGeo,
      new THREE.PointsMaterial({ color: 0xe6f0ff, size: 0.45, sizeAttenuation: true })
    );
    this.levelGroup.add(stars);
  }

  // ==================== LEVEL 3: HARBOR DOCKS ====================
  private buildHarborArchitecture(level: LevelDef): void {
    const pierLen = level.startZ - level.endZ + 2;
    const centerZ = (level.startZ + level.endZ) * 0.5;
    const pierHalfW = 6.1;

    // Animated moonlit harbor ocean water below the pier
    const waterTex = this.textures.harborWater.clone();
    waterTex.needsUpdate = true;
    this.waterTexScroll = waterTex;

    const water = new THREE.Mesh(
      new THREE.PlaneGeometry(240, 260),
      new THREE.MeshStandardMaterial({
        map: waterTex,
        color: 0x3b6c8c,
        roughness: 0.25,
        metalness: 0.32,
      })
    );
    water.rotation.x = -Math.PI / 2;
    water.position.set(0, -1.55, centerZ - 20);
    water.receiveShadow = true;
    this.levelGroup.add(water);

    // Main weathered wooden pier deck
    const pierDeck = new THREE.Mesh(
      new THREE.BoxGeometry(pierHalfW * 2, 0.45, pierLen),
      new THREE.MeshStandardMaterial({
        map: this.textures.harborPlanks,
        roughness: 0.86,
        metalness: 0.04,
      })
    );
    pierDeck.position.set(0, -0.225, centerZ);
    pierDeck.receiveShadow = true;
    pierDeck.castShadow = true;
    this.levelGroup.add(pierDeck);

    // Heavy wooden pilings supporting the pier in the water + low timber edge bumpers
    const pilingMat = new THREE.MeshStandardMaterial({ color: 0x3f2e22, roughness: 0.92 });
    const pilingGeo = new THREE.CylinderGeometry(0.28, 0.32, 3.2, 8);
    const bumperMat = new THREE.MeshStandardMaterial({ color: 0x5c4330, roughness: 0.88 });
    const bumperGeo = new THREE.BoxGeometry(0.28, 0.2, pierLen);

    for (const side of [-1, 1]) {
      const bumper = new THREE.Mesh(bumperGeo, bumperMat);
      bumper.position.set(side * (pierHalfW - 0.14), 0.1, centerZ);
      bumper.receiveShadow = true;
      this.levelGroup.add(bumper);

      for (let z = 4; z >= -84; z -= 8) {
        const piling = new THREE.Mesh(pilingGeo, pilingMat);
        piling.position.set(side * (pierHalfW - 0.35), -1.1, z);
        this.levelGroup.add(piling);
      }
    }

    // Warm glowing wooden dock lanterns along the pier
    const postMat = new THREE.MeshStandardMaterial({ color: 0x4b3626, roughness: 0.88 });
    const lanternFrameMat = new THREE.MeshStandardMaterial({ color: 0x262930, roughness: 0.6, metalness: 0.6 });
    const lanternGlowMat = new THREE.MeshBasicMaterial({ color: 0xffd27a });

    for (const lp of level.lamps) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 3.9, 8), postMat);
      post.position.set(lp.x, 1.95, lp.z);
      post.castShadow = true;
      this.levelGroup.add(post);

      const armDir = lp.x < 0 ? 1 : -1;
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.1, 0.1), postMat);
      arm.position.set(lp.x + armDir * 0.32, 3.7, lp.z);
      this.levelGroup.add(arm);

      const cap = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.22, 6), lanternFrameMat);
      cap.position.set(lp.x + armDir * 0.6, 3.55, lp.z);
      this.levelGroup.add(cap);

      const glow = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.14, 0.32, 6), lanternGlowMat);
      glow.position.set(lp.x + armDir * 0.6, 3.3, lp.z);
      this.levelGroup.add(glow);

      const pt = new THREE.PointLight(0xffb85c, 28, 22, 1.4);
      pt.position.set(lp.x + armDir * 0.6, 3.2, lp.z);
      this.levelGroup.add(pt);
    }

    // Moored wooden fishing boats bobbing gently in the water alongside the pier
    const hullMat = new THREE.MeshStandardMaterial({ color: 0x5c3728, roughness: 0.85 });
    const cabinMat = new THREE.MeshStandardMaterial({ color: 0xe6dcc8, roughness: 0.78 });
    const boatWinMat = new THREE.MeshBasicMaterial({ color: 0xffd578 });

    const boatSpots = [
      { x: -11.5, z: -14, rotY: 0.08 },
      { x: 12.0, z: -36, rotY: -0.1 },
      { x: -12.5, z: -60, rotY: 0.05 },
    ];
    boatSpots.forEach((bs, idx) => {
      const boat = new THREE.Group();
      const hull = new THREE.Mesh(new THREE.BoxGeometry(3.4, 1.2, 7.6), hullMat);
      hull.position.y = 0.2;
      boat.add(hull);
      const cabin = new THREE.Mesh(new THREE.BoxGeometry(2.3, 1.6, 3.0), cabinMat);
      cabin.position.set(0, 1.5, -0.5);
      boat.add(cabin);
      const win = new THREE.Mesh(new THREE.BoxGeometry(2.38, 0.55, 1.6), boatWinMat);
      win.position.set(0, 1.75, -0.5);
      boat.add(win);
      boat.position.set(bs.x, -1.25, bs.z);
      boat.rotation.y = bs.rotY;
      this.levelGroup.add(boat);
      this.bobbingProps.push({ obj: boat, baseY: -1.25, phase: idx * 2.1 });
    });

    // Distant harbor lighthouse & moon on the horizon
    const lhGroup = new THREE.Group();
    lhGroup.position.set(-28, -1.5, -116);
    const lhBase = new THREE.Mesh(
      new THREE.CylinderGeometry(2.2, 3.4, 18, 12),
      new THREE.MeshStandardMaterial({ color: 0xd9d2c5, roughness: 0.8 })
    );
    lhBase.position.y = 9;
    lhGroup.add(lhBase);

    const lhStripe = new THREE.Mesh(
      new THREE.CylinderGeometry(2.55, 2.85, 4.5, 12),
      new THREE.MeshStandardMaterial({ color: 0xc23e36, roughness: 0.8 })
    );
    lhStripe.position.y = 11.5;
    lhGroup.add(lhStripe);

    const lhLight = new THREE.Mesh(
      new THREE.SphereGeometry(1.5, 12, 12),
      new THREE.MeshBasicMaterial({ color: 0xfff0aa })
    );
    lhLight.position.y = 19.2;
    lhGroup.add(lhLight);

    // Sweeping lighthouse beam
    const beamPivot = new THREE.Group();
    beamPivot.position.y = 19.2;
    const beam = new THREE.Mesh(
      new THREE.ConeGeometry(4.2, 28, 12, 1, true),
      new THREE.MeshBasicMaterial({
        color: 0xffe89c,
        transparent: true,
        opacity: 0.12,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    beam.rotation.x = Math.PI / 2;
    beam.position.z = 14;
    beamPivot.add(beam);
    lhGroup.add(beamPivot);
    this.lighthouseBeam = beamPivot;
    this.levelGroup.add(lhGroup);

    // Warm harvest moon over the harbor
    const moon = new THREE.Mesh(
      new THREE.SphereGeometry(4.2, 18, 18),
      new THREE.MeshBasicMaterial({ color: 0xffe8b5 })
    );
    moon.position.set(22, 26, -124);
    this.levelGroup.add(moon);
  }

  // ==================== LEVEL 4: NIGHT MARKET ====================
  private buildNightMarketArchitecture(level: LevelDef): void {
    const len = level.startZ - level.endZ + 6;
    const centerZ = (level.startZ + level.endZ) * 0.5;
    const hw = level.halfWidth;

    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(hw * 2 + 2.4, len),
      new THREE.MeshStandardMaterial({
        map: this.textures.marketTiles,
        roughness: 0.85,
        metalness: 0.06,
      })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.position.set(0, 0, centerZ);
    ground.receiveShadow = true;
    this.levelGroup.add(ground);

    // Timber-framed night market shop walls along both sides
    const wallMat = new THREE.MeshStandardMaterial({
      map: this.textures.brick,
      color: 0x5c3a3a,
      roughness: 0.9,
    });
    const timberMat = new THREE.MeshStandardMaterial({ color: 0x422219, roughness: 0.82 });
    const shopGlowMat = new THREE.MeshStandardMaterial({
      color: 0xffd796,
      emissive: 0xff9438,
      emissiveIntensity: 1.5,
      roughness: 0.25,
    });
    const crimsonBannerMat = new THREE.MeshStandardMaterial({
      color: 0xc92c2c,
      emissive: 0x701414,
      emissiveIntensity: 0.45,
      roughness: 0.65,
    });

    const wallGeo = new THREE.BoxGeometry(1.0, 14.0, len);
    for (const side of [-1, 1]) {
      const wall = new THREE.Mesh(wallGeo, wallMat);
      wall.position.set(side * (hw + 0.5), 7.0, centerZ);
      wall.receiveShadow = true;
      this.levelGroup.add(wall);

      // Decorative vertical timber beams & glowing shopfront windows
      for (let z = 2; z >= -80; z -= 8) {
        const beam = new THREE.Mesh(new THREE.BoxGeometry(0.32, 13.0, 0.35), timberMat);
        beam.position.set(side * (hw - 0.08), 6.5, z);
        this.levelGroup.add(beam);

        const win = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.2, 3.2), shopGlowMat);
        win.position.set(side * (hw - 0.05), 4.6, z - 4);
        this.levelGroup.add(win);

        const banner = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.4, 0.85), crimsonBannerMat);
        banner.position.set(side * (hw - 0.22), 7.4, z - 1.5);
        this.levelGroup.add(banner);
      }
    }

    // Back & front market walls with pagoda-style eaves
    const endWall = new THREE.Mesh(new THREE.BoxGeometry(hw * 2 + 2.5, 16.0, 1.0), wallMat);
    endWall.position.set(0, 8.0, level.endZ - 0.5);
    this.levelGroup.add(endWall);

    const frontWall = new THREE.Mesh(new THREE.BoxGeometry(hw * 2 + 2.5, 14.0, 1.0), wallMat);
    frontWall.position.set(0, 7.0, level.startZ + 1.5);
    this.levelGroup.add(frontWall);

    // Overhead festive red & amber glowing paper lanterns strung across the market street
    const wireMat = new THREE.LineBasicMaterial({ color: 0x36221c });
    const redLanternMat = new THREE.MeshBasicMaterial({ color: 0xff5a3c });
    const goldLanternMat = new THREE.MeshBasicMaterial({ color: 0xffcf59 });
    const lanternCapMat = new THREE.MeshStandardMaterial({ color: 0x2b1b16, roughness: 0.7 });
    const lanternGeo = new THREE.SphereGeometry(0.36, 10, 10);
    const capGeo = new THREE.CylinderGeometry(0.16, 0.16, 0.1, 8);

    for (let z = -3; z >= -77; z -= 8.5) {
      const pts: THREE.Vector3[] = [];
      const steps = 10;
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const x = THREE.MathUtils.lerp(-hw, hw, t);
        const sag = Math.sin(t * Math.PI) * 1.1;
        const y = 7.4 - sag;
        pts.push(new THREE.Vector3(x, y, z));
        if (i === 2 || i === 5 || i === 8) {
          const lGroup = new THREE.Group();
          const globe = new THREE.Mesh(lanternGeo, (i + Math.abs(Math.round(z))) % 2 === 0 ? redLanternMat : goldLanternMat);
          globe.scale.set(1, 1.25, 1);
          lGroup.add(globe);
          const topCap = new THREE.Mesh(capGeo, lanternCapMat);
          topCap.position.y = 0.44;
          lGroup.add(topCap);
          const botCap = new THREE.Mesh(capGeo, lanternCapMat);
          botCap.position.y = -0.44;
          lGroup.add(botCap);
          lGroup.position.set(x, y - 0.55, z);
          this.levelGroup.add(lGroup);
          this.bobbingProps.push({ obj: lGroup, baseY: y - 0.55, phase: z * 0.3 + i });
        }
      }
      this.levelGroup.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), wireMat));
    }

    // Warm market lantern point lights
    for (const lp of level.lamps) {
      const pt = new THREE.PointLight(lp.color ?? 0xff9d47, 30, 24, 1.4);
      pt.position.set(lp.x * 0.75, 5.2, lp.z);
      this.levelGroup.add(pt);
    }

    // Pagoda archway frame behind the goal balcony
    const archPillarGeo = new THREE.CylinderGeometry(0.28, 0.32, 10.5, 10);
    for (const sx of [-3.6, 3.6]) {
      const pillar = new THREE.Mesh(archPillarGeo, crimsonBannerMat);
      pillar.position.set(sx, 5.25, level.endZ + 1.4);
      this.levelGroup.add(pillar);
    }
    const archBeam = new THREE.Mesh(new THREE.BoxGeometry(9.2, 0.65, 0.9), crimsonBannerMat);
    archBeam.position.set(0, 10.2, level.endZ + 1.4);
    this.levelGroup.add(archBeam);
  }

  // ==================== LEVEL 5: SUBWAY TUNNEL ====================
  private buildSubwayArchitecture(level: LevelDef): void {
    const len = level.startZ - level.endZ + 6;
    const centerZ = (level.startZ + level.endZ) * 0.5;
    const hw = level.halfWidth;

    // Concrete metro platform floor
    const floorMat = new THREE.MeshStandardMaterial({
      map: this.textures.courtyardPavers,
      color: 0x9aa9b8,
      roughness: 0.78,
      metalness: 0.08,
    });
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(hw * 2, len), floorMat);
    ground.rotation.x = -Math.PI / 2;
    ground.position.set(0, 0, centerZ);
    ground.receiveShadow = true;
    this.levelGroup.add(ground);

    // Yellow tactile safety strips along both edges of the platform
    const yellowStripMat = new THREE.MeshStandardMaterial({
      color: 0xf2c938,
      emissive: 0x6b5208,
      emissiveIntensity: 0.28,
      roughness: 0.65,
    });
    const stripGeo = new THREE.BoxGeometry(0.42, 0.03, len);
    for (const side of [-1, 1]) {
      const strip = new THREE.Mesh(stripGeo, yellowStripMat);
      strip.position.set(side * (hw - 0.55), 0.015, centerZ);
      strip.receiveShadow = true;
      this.levelGroup.add(strip);
    }

    // Classic glossy ceramic tiled subway walls
    const tileWallMat = new THREE.MeshStandardMaterial({
      map: this.textures.subwayTiles,
      roughness: 0.42,
      metalness: 0.06,
    });
    const wallGeo = new THREE.BoxGeometry(1.0, 9.6, len);
    for (const side of [-1, 1]) {
      const wall = new THREE.Mesh(wallGeo, tileWallMat);
      wall.position.set(side * (hw + 0.5), 4.8, centerZ);
      wall.receiveShadow = true;
      this.levelGroup.add(wall);
    }

    // Tunnel ceiling & structural steel arch ribs
    const ceilingMat = new THREE.MeshStandardMaterial({ color: 0x263342, roughness: 0.85 });
    const ceiling = new THREE.Mesh(new THREE.BoxGeometry(hw * 2 + 2.0, 0.6, len), ceilingMat);
    ceiling.position.set(0, 9.5, centerZ);
    this.levelGroup.add(ceiling);

    const ribMat = new THREE.MeshStandardMaterial({ color: 0x35495c, roughness: 0.6, metalness: 0.5 });
    const fluorMat = new THREE.MeshBasicMaterial({ color: 0xdcf7ff });
    const warmBulbMat = new THREE.MeshBasicMaterial({ color: 0xffe09c });
    const signBgMat = new THREE.MeshStandardMaterial({ color: 0x163847, roughness: 0.4 });
    const signAccentMat = new THREE.MeshBasicMaterial({ color: 0x4be8be });

    for (let z = 2; z >= -82; z -= 9.5) {
      // Overhead steel rib
      const rib = new THREE.Mesh(new THREE.BoxGeometry(hw * 2 + 0.6, 0.45, 0.55), ribMat);
      rib.position.set(0, 9.0, z);
      this.levelGroup.add(rib);

      // Side vertical steel I-beams
      for (const side of [-1, 1]) {
        const col = new THREE.Mesh(new THREE.BoxGeometry(0.45, 9.2, 0.45), ribMat);
        col.position.set(side * (hw - 0.12), 4.6, z);
        this.levelGroup.add(col);
      }

      // Overhead glowing fluorescent light fixture
      const tube = new THREE.Mesh(
        new THREE.BoxGeometry(3.8, 0.18, 0.42),
        Math.abs(Math.round(z)) % 2 === 0 ? fluorMat : warmBulbMat
      );
      tube.position.set(0, 8.7, z - 4.5);
      this.levelGroup.add(tube);

      // Metro station wall sign plaques
      for (const side of [-1, 1]) {
        const sign = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.0, 3.2), signBgMat);
        sign.position.set(side * (hw - 0.05), 4.4, z - 4.5);
        this.levelGroup.add(sign);
        const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 2.8), signAccentMat);
        stripe.position.set(side * (hw - 0.06), 4.4, z - 4.5);
        this.levelGroup.add(stripe);
      }
    }

    // Tunnel end walls
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(hw * 2 + 2.4, 10.5, 1.0), tileWallMat);
    backWall.position.set(0, 5.25, level.endZ - 0.5);
    this.levelGroup.add(backWall);

    const frontWall = new THREE.Mesh(new THREE.BoxGeometry(hw * 2 + 2.4, 10.5, 1.0), tileWallMat);
    frontWall.position.set(0, 5.25, level.startZ + 1.5);
    this.levelGroup.add(frontWall);

    // Overhead station point lights (alternating cool fluorescent & warm tungsten)
    for (const lp of level.lamps) {
      const pt = new THREE.PointLight(lp.color ?? 0xc4f4ff, 34, 26, 1.35);
      pt.position.set(lp.x, 7.6, lp.z);
      this.levelGroup.add(pt);
    }
  }

  // ==================== LEVEL 6: NEON COURTYARD ====================
  private buildNeonCourtyardArchitecture(level: LevelDef): void {
    const len = level.startZ - level.endZ + 6;
    const centerZ = (level.startZ + level.endZ) * 0.5;
    const hw = level.halfWidth;

    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(hw * 2 + 2.4, len),
      new THREE.MeshStandardMaterial({
        map: this.textures.courtyardPavers,
        roughness: 0.76,
        metalness: 0.12,
      })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.position.set(0, 0, centerZ);
    ground.receiveShadow = true;
    this.levelGroup.add(ground);

    const wallMat = new THREE.MeshStandardMaterial({
      map: this.textures.brick,
      color: 0x3a3759,
      roughness: 0.85,
    });
    const wallGeo = new THREE.BoxGeometry(1.0, 15.0, len);
    for (const side of [-1, 1]) {
      const wall = new THREE.Mesh(wallGeo, wallMat);
      wall.position.set(side * (hw + 0.5), 7.5, centerZ);
      wall.receiveShadow = true;
      this.levelGroup.add(wall);
    }

    const backWall = new THREE.Mesh(new THREE.BoxGeometry(hw * 2 + 2.5, 16.0, 1.0), wallMat);
    backWall.position.set(0, 8.0, level.endZ - 0.5);
    this.levelGroup.add(backWall);

    const frontWall = new THREE.Mesh(new THREE.BoxGeometry(hw * 2 + 2.5, 14.0, 1.0), wallMat);
    frontWall.position.set(0, 7.0, level.startZ + 1.5);
    this.levelGroup.add(frontWall);

    // Vibrant neon signs & light bars mounted on the courtyard walls
    const neonColors = [0x00e5ff, 0xff3b9a, 0xffcf40, 0x4bffb8];
    const neonFrameMat = new THREE.MeshStandardMaterial({ color: 0x1a1829, roughness: 0.6, metalness: 0.5 });

    let signIdx = 0;
    for (let z = -3; z >= -78; z -= 8.5) {
      for (const side of [-1, 1]) {
        const colHex = neonColors[signIdx % neonColors.length];
        const neonMat = new THREE.MeshBasicMaterial({ color: colHex });
        const signGroup = new THREE.Group();

        const backing = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.0, 3.0), neonFrameMat);
        signGroup.add(backing);

        const topBar = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.14, 2.8), neonMat);
        topBar.position.y = 0.88;
        signGroup.add(topBar);

        const botBar = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.14, 2.8), neonMat);
        botBar.position.y = -0.88;
        signGroup.add(botBar);

        const midAccent = new THREE.Mesh(
          signIdx % 2 === 0
            ? new THREE.TorusGeometry(0.45, 0.08, 8, 16)
            : new THREE.BoxGeometry(0.24, 0.35, 1.8),
          neonMat
        );
        if (signIdx % 2 === 0) {
          midAccent.rotation.y = Math.PI / 2;
        }
        midAccent.position.x = side * -0.1;
        signGroup.add(midAccent);

        signGroup.position.set(side * (hw - 0.1), 5.2 + (signIdx % 2) * 2.1, z);
        this.levelGroup.add(signGroup);
        signIdx++;
      }
    }

    // Colorful overhead string lights crisscrossing the courtyard
    const wireMat = new THREE.LineBasicMaterial({ color: 0x26243d });
    const bulbGeo = new THREE.SphereGeometry(0.13, 8, 8);
    const bulbMats = neonColors.map((hex) => new THREE.MeshBasicMaterial({ color: hex }));

    for (let z = -5; z >= -75; z -= 9.5) {
      const pts: THREE.Vector3[] = [];
      const steps = 10;
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const x = THREE.MathUtils.lerp(-hw, hw, t);
        const sag = Math.sin(t * Math.PI) * 1.0;
        const y = 7.6 - sag;
        pts.push(new THREE.Vector3(x, y, z + (t - 0.5) * 2.2));
        if (i > 0 && i < steps && i % 2 === 0) {
          const bulb = new THREE.Mesh(bulbGeo, bulbMats[(i + Math.abs(Math.round(z))) % bulbMats.length]);
          bulb.position.copy(pts[pts.length - 1]);
          this.levelGroup.add(bulb);
        }
      }
      this.levelGroup.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), wireMat));
    }

    // Colorful courtyard point lights
    for (const lp of level.lamps) {
      const pt = new THREE.PointLight(lp.color ?? 0x38e8ff, 30, 24, 1.4);
      pt.position.set(lp.x * 0.78, 5.2, lp.z);
      this.levelGroup.add(pt);
    }

    // Distant twilight neon moon
    const moon = new THREE.Mesh(
      new THREE.SphereGeometry(3.4, 16, 16),
      new THREE.MeshBasicMaterial({ color: 0xffd6f5 })
    );
    moon.position.set(12, 27, -112);
    this.levelGroup.add(moon);
  }

  // ==================== CONSTRUCTION SITE ARCHITECTURE ====================
  private buildConstructionArchitecture(level: LevelDef): void {
    const concreteMat = new THREE.MeshStandardMaterial({
      map: this.textures.rooftop,
      color: 0x9aa3b2,
      roughness: 0.88,
      metalness: 0.08,
    });
    const steelMat = new THREE.MeshStandardMaterial({
      map: this.textures.metal,
      color: 0x526175,
      roughness: 0.55,
      metalness: 0.6,
    });
    const girderYellowMat = new THREE.MeshStandardMaterial({
      color: 0xe6a825,
      roughness: 0.5,
      metalness: 0.45,
    });
    const orangeBarrierMat = new THREE.MeshStandardMaterial({
      color: 0xe86b2a,
      roughness: 0.65,
    });

    for (const gz of level.groundZones) {
      const w = gz.maxX - gz.minX;
      const d = gz.maxZ - gz.minZ;
      const cx = (gz.minX + gz.maxX) * 0.5;
      const cz = (gz.minZ + gz.maxZ) * 0.5;

      const slab = new THREE.Mesh(new THREE.BoxGeometry(w, 0.7, d), concreteMat);
      slab.position.set(cx, gz.y - 0.35, cz);
      slab.receiveShadow = true;
      this.levelGroup.add(slab);

      // Steel under-girders descending into the skyline below
      const colH = 18;
      for (const sx of [-1, 1]) {
        for (const sz of [-0.42, 0, 0.42]) {
          const col = new THREE.Mesh(new THREE.BoxGeometry(0.55, colH, 0.55), steelMat);
          col.position.set(cx + sx * (w * 0.46), gz.y - colH * 0.5 - 0.5, cz + sz * d);
          this.levelGroup.add(col);
        }
        // Safety barrier curb
        const barrier = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.42, d), orangeBarrierMat);
        barrier.position.set(cx + sx * (w * 0.5 - 0.14), gz.y + 0.21, cz);
        this.levelGroup.add(barrier);
      }
    }

    // Towering crane silhouettes flanking the site
    for (const side of [-1, 1]) {
      const mast = new THREE.Mesh(new THREE.BoxGeometry(1.1, 34, 1.1), girderYellowMat);
      mast.position.set(side * 16, 12, side < 0 ? -28 : -58);
      this.levelGroup.add(mast);

      const boom = new THREE.Mesh(new THREE.BoxGeometry(22, 0.9, 1.0), girderYellowMat);
      boom.position.set(side * 9, 27, side < 0 ? -28 : -58);
      this.levelGroup.add(boom);
    }

    // Construction work floodlights
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x384354, roughness: 0.6, metalness: 0.6 });
    const bulbMat = new THREE.MeshBasicMaterial({ color: 0xffe8a6 });
    for (const lp of level.lamps) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 4.1, 8), poleMat);
      pole.position.set(lp.x, 2.05, lp.z);
      this.levelGroup.add(pole);

      const lampHead = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.3, 0.35), bulbMat);
      lampHead.position.set(lp.x, 4.15, lp.z);
      this.levelGroup.add(lampHead);

      const pt = new THREE.PointLight(lp.color ?? 0xffd27a, 28, 24, 1.4);
      pt.position.set(lp.x, 4.1, lp.z);
      this.levelGroup.add(pt);
    }
  }

  // ==================== MOONLIT PARK ARCHITECTURE ====================
  private buildParkArchitecture(level: LevelDef): void {
    const len = level.startZ - level.endZ + 6;
    const centerZ = (level.startZ + level.endZ) * 0.5;
    const hw = Math.min(level.halfWidth, 6.4);

    // Stone garden walkway
    const path = new THREE.Mesh(
      new THREE.PlaneGeometry(hw * 2, len),
      new THREE.MeshStandardMaterial({
        map: this.textures.courtyardPavers,
        color: 0xc2ccb8,
        roughness: 0.85,
      })
    );
    path.rotation.x = -Math.PI / 2;
    path.position.set(0, 0, centerZ);
    path.receiveShadow = true;
    this.levelGroup.add(path);

    // Expansive moonlit park lawn flanking both sides
    const grassMat = new THREE.MeshStandardMaterial({ color: 0x1d4732, roughness: 0.94 });
    const lawn = new THREE.Mesh(new THREE.PlaneGeometry(160, len + 80), grassMat);
    lawn.rotation.x = -Math.PI / 2;
    lawn.position.set(0, -0.18, centerZ - 10);
    lawn.receiveShadow = true;
    this.levelGroup.add(lawn);

    // Low hedge borders & stylized moonlit trees along both sides of the path
    const hedgeMat = new THREE.MeshStandardMaterial({ color: 0x266344, roughness: 0.9 });
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x4f3524, roughness: 0.9 });
    const canopyMat = new THREE.MeshStandardMaterial({ color: 0x225c3e, roughness: 0.85 });

    for (const side of [-1, 1]) {
      const hedge = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.72, len), hedgeMat);
      hedge.position.set(side * (hw + 0.42), 0.36, centerZ);
      hedge.receiveShadow = true;
      this.levelGroup.add(hedge);

      for (let z = 0; z >= -80; z -= 11) {
        const treeX = side * (hw + 3.2 + (Math.abs(z) % 2) * 1.4);
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.45, 4.2, 8), trunkMat);
        trunk.position.set(treeX, 2.0, z);
        this.levelGroup.add(trunk);

        const canopy = new THREE.Mesh(new THREE.DodecahedronGeometry(2.3, 1), canopyMat);
        canopy.position.set(treeX, 5.2, z);
        this.levelGroup.add(canopy);
      }
    }

    // Park lanterns & glowing firefly orbs
    const postMat = new THREE.MeshStandardMaterial({ color: 0x232d2b, roughness: 0.6, metalness: 0.55 });
    const glowMat = new THREE.MeshBasicMaterial({ color: 0xffe599 });
    for (const lp of level.lamps) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 3.6, 8), postMat);
      post.position.set(lp.x, 1.8, lp.z);
      this.levelGroup.add(post);

      const globe = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 10), glowMat);
      globe.position.set(lp.x, 3.75, lp.z);
      this.levelGroup.add(globe);

      const pt = new THREE.PointLight(lp.color ?? 0xffe09c, 26, 22, 1.4);
      pt.position.set(lp.x, 3.7, lp.z);
      this.levelGroup.add(pt);
    }

    // Moon overhead
    const moon = new THREE.Mesh(
      new THREE.SphereGeometry(4.2, 18, 18),
      new THREE.MeshBasicMaterial({ color: 0xe8ffe8 })
    );
    moon.position.set(-14, 28, -118);
    this.levelGroup.add(moon);
  }

  private addAmbientDriftField(opts: {
    count: number;
    color: number;
    size: number;
    minY: number;
    maxY: number;
    minZ: number;
    maxZ: number;
    halfW: number;
    vyMin: number;
    vyMax: number;
    driftX: number;
  }): void {
    const positions = new Float32Array(opts.count * 3);
    const velocities = new Float32Array(opts.count * 3);
    for (let i = 0; i < opts.count; i++) {
      const s1 = Math.abs(Math.sin(i * 12.9898 + 1.3) * 43758.5453) % 1;
      const s2 = Math.abs(Math.sin(i * 78.233 + 2.7) * 43758.5453) % 1;
      const s3 = Math.abs(Math.sin(i * 39.425 + 4.1) * 43758.5453) % 1;
      positions[i * 3] = (s1 * 2 - 1) * opts.halfW;
      positions[i * 3 + 1] = THREE.MathUtils.lerp(opts.minY, opts.maxY, s2);
      positions[i * 3 + 2] = THREE.MathUtils.lerp(opts.minZ, opts.maxZ, s3);

      velocities[i * 3] = (s3 - 0.5) * 2 * opts.driftX;
      velocities[i * 3 + 1] = THREE.MathUtils.lerp(opts.vyMin, opts.vyMax, s1);
      velocities[i * 3 + 2] = (s2 - 0.5) * 0.6;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({
      color: opts.color,
      size: opts.size,
      transparent: true,
      opacity: 0.85,
      sizeAttenuation: true,
      depthWrite: false,
    });
    const points = new THREE.Points(geo, mat);
    this.levelGroup.add(points);
    this.ambientFields.push({
      points,
      velocities,
      minY: opts.minY,
      maxY: opts.maxY,
      minZ: opts.minZ,
      maxZ: opts.maxZ,
      halfW: opts.halfW,
    });
  }

  // ==================== VOLCANO ARCHITECTURE ====================
  private buildVolcanoArchitecture(level: LevelDef): void {
    const centerZ = (level.startZ + level.endZ) * 0.5;

    // Animated glowing molten lava sea below the basalt decks
    const lavaTex = this.textures.volcanoLava.clone();
    lavaTex.needsUpdate = true;
    this.waterTexScroll = lavaTex;

    const lavaSea = new THREE.Mesh(
      new THREE.PlaneGeometry(240, 260),
      new THREE.MeshStandardMaterial({
        map: lavaTex,
        emissive: 0xff5412,
        emissiveMap: lavaTex,
        emissiveIntensity: 1.45,
        roughness: 0.35,
        metalness: 0.05,
      })
    );
    lavaSea.rotation.x = -Math.PI / 2;
    lavaSea.position.set(0, -1.55, centerZ - 18);
    this.levelGroup.add(lavaSea);

    // Volcanic basalt ground decks matching level.groundZones
    const rockDeckMat = new THREE.MeshStandardMaterial({
      map: this.textures.volcanoRock,
      color: 0xdcccd4,
      roughness: 0.86,
      metalness: 0.08,
    });
    const cliffMat = new THREE.MeshStandardMaterial({
      map: this.textures.volcanoRock,
      color: 0x3b2c32,
      roughness: 0.94,
    });
    const lavaTrimMat = new THREE.MeshBasicMaterial({ color: 0xff7726 });

    for (const gz of level.groundZones) {
      const w = gz.maxX - gz.minX;
      const d = gz.maxZ - gz.minZ;
      const cx = (gz.minX + gz.maxX) * 0.5;
      const cz = (gz.minZ + gz.maxZ) * 0.5;

      const deck = new THREE.Mesh(new THREE.PlaneGeometry(w, d), rockDeckMat);
      deck.rotation.x = -Math.PI / 2;
      deck.position.set(cx, gz.y, cz);
      deck.receiveShadow = true;
      this.levelGroup.add(deck);

      // Thick volcanic rock slab dropping into the lava sea
      const slabH = 4.2;
      const slab = new THREE.Mesh(new THREE.BoxGeometry(w, slabH, d), cliffMat);
      slab.position.set(cx, gz.y - slabH * 0.5 - 0.02, cz);
      slab.receiveShadow = true;
      this.levelGroup.add(slab);

      // Glowing magma rim strips along the deck edges so boundaries read crisply
      for (const side of [-1, 1]) {
        const rim = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.24, d), lavaTrimMat);
        rim.position.set(cx + side * (w * 0.5 - 0.11), gz.y + 0.06, cz);
        this.levelGroup.add(rim);
      }
    }

    // Jagged volcanic rock canyon ridges flanking both sides outside playable width
    const spireMat = new THREE.MeshStandardMaterial({
      map: this.textures.volcanoRock,
      color: 0x362429,
      roughness: 0.92,
    });
    for (const side of [-1, 1]) {
      for (let z = 4; z >= -96; z -= 10.5) {
        const h = 11 + (Math.abs(Math.round(z)) % 4) * 4.5;
        const rx = side * (level.halfWidth + 5.8 + (Math.abs(Math.round(z)) % 3) * 1.4);
        const spire = new THREE.Mesh(new THREE.ConeGeometry(4.4, h, 6), spireMat);
        spire.position.set(rx, h * 0.5 - 2.0, z);
        spire.rotation.y = z * 0.4;
        this.levelGroup.add(spire);

        // Glowing lava vein crystal at spire base
        if (Math.abs(Math.round(z)) % 2 === 0) {
          const vein = new THREE.Mesh(new THREE.BoxGeometry(0.65, 2.6, 0.65), lavaTrimMat);
          vein.position.set(rx - side * 2.5, 0.4, z);
          this.levelGroup.add(vein);
        }
      }
    }

    // Volcanic lava braziers along the path for warm orange-red illumination
    const brazierMat = new THREE.MeshStandardMaterial({ color: 0x2a1f24, roughness: 0.75, metalness: 0.4 });
    const flameMat = new THREE.MeshBasicMaterial({ color: 0xff9d2e });
    for (const lp of level.lamps) {
      const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.48, 2.2, 7), brazierMat);
      stand.position.set(lp.x, 1.1, lp.z);
      stand.castShadow = true;
      this.levelGroup.add(stand);

      const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.34, 0.42, 7), brazierMat);
      bowl.position.set(lp.x, 2.3, lp.z);
      this.levelGroup.add(bowl);

      const flame = new THREE.Mesh(new THREE.OctahedronGeometry(0.38, 0), flameMat);
      flame.position.set(lp.x, 2.75, lp.z);
      this.levelGroup.add(flame);
      this.bobbingProps.push({ obj: flame, baseY: 2.75, phase: lp.z * 0.4 });

      const pt = new THREE.PointLight(lp.color ?? 0xff6f2b, 34, 26, 1.35);
      pt.position.set(lp.x, 3.3, lp.z);
      this.levelGroup.add(pt);
    }

    // Massive glowing erupting volcano caldera on the horizon
    const volcanoPeak = new THREE.Mesh(new THREE.ConeGeometry(34, 44, 10, 1, false), spireMat);
    volcanoPeak.position.set(0, 18, -134);
    this.levelGroup.add(volcanoPeak);

    const craterGlow = new THREE.Mesh(
      new THREE.CylinderGeometry(7.2, 5.4, 2.4, 12),
      new THREE.MeshBasicMaterial({ color: 0xff7b1f })
    );
    craterGlow.position.set(0, 39.2, -134);
    this.levelGroup.add(craterGlow);

    const glowHalo = new THREE.Mesh(
      new THREE.SphereGeometry(11.5, 16, 16),
      new THREE.MeshBasicMaterial({ color: 0xff5a1a, transparent: true, opacity: 0.22 })
    );
    glowHalo.position.set(0, 41, -134);
    this.levelGroup.add(glowHalo);

    // Rising glowing ember particles across the volcanic corridor
    this.addAmbientDriftField({
      count: 140,
      color: 0xffa638,
      size: 0.34,
      minY: -0.5,
      maxY: 16.0,
      minZ: level.endZ - 8,
      maxZ: level.startZ + 4,
      halfW: level.halfWidth + 5,
      vyMin: 1.4,
      vyMax: 3.4,
      driftX: 0.7,
    });
  }

  // ==================== AMUSEMENT PARK ARCHITECTURE ====================
  private buildAmusementParkArchitecture(level: LevelDef): void {
    const len = level.startZ - level.endZ + 6;
    const centerZ = (level.startZ + level.endZ) * 0.5;
    const hw = Math.min(level.halfWidth, 6.4);

    // Colorful carnival boardwalk plaza ground
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(hw * 2, len),
      new THREE.MeshStandardMaterial({
        map: this.textures.carnivalBoardwalk,
        roughness: 0.78,
        metalness: 0.05,
      })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.position.set(0, 0, centerZ);
    ground.receiveShadow = true;
    this.levelGroup.add(ground);

    // Outer fairground grass/plaza apron
    const apron = new THREE.Mesh(
      new THREE.PlaneGeometry(180, len + 90),
      new THREE.MeshStandardMaterial({ color: 0x262044, roughness: 0.92 })
    );
    apron.rotation.x = -Math.PI / 2;
    apron.position.set(0, -0.22, centerZ - 15);
    this.levelGroup.add(apron);

    // White & red painted carnival boardwalk railings along both edges
    const whitePaintMat = new THREE.MeshStandardMaterial({ color: 0xfff3e0, roughness: 0.65 });
    const redPaintMat = new THREE.MeshStandardMaterial({ color: 0xe63956, roughness: 0.6 });
    const tealPaintMat = new THREE.MeshStandardMaterial({ color: 0x2ec4e6, roughness: 0.6 });
    const goldPaintMat = new THREE.MeshStandardMaterial({ color: 0xffd23f, roughness: 0.5, metalness: 0.3 });

    for (const side of [-1, 1]) {
      const curb = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.32, len), redPaintMat);
      curb.position.set(side * (hw + 0.22), 0.16, centerZ);
      this.levelGroup.add(curb);

      // Decorative carnival circus tents & ticket booths flanking the boardwalk
      for (let z = -4; z >= -78; z -= 14) {
        const tentX = side * (hw + 4.2);
        const tentGroup = new THREE.Group();
        const isEven = Math.abs(Math.round(z)) % 28 === 4;
        const tentBase = new THREE.Mesh(
          new THREE.CylinderGeometry(2.6, 2.8, 3.2, 8),
          isEven ? whitePaintMat : tealPaintMat
        );
        tentBase.position.y = 1.6;
        tentGroup.add(tentBase);

        const roof = new THREE.Mesh(
          new THREE.ConeGeometry(3.15, 2.6, 8),
          isEven ? redPaintMat : goldPaintMat
        );
        roof.position.y = 4.5;
        tentGroup.add(roof);

        const finial = new THREE.Mesh(new THREE.SphereGeometry(0.28, 8, 8), goldPaintMat);
        finial.position.y = 5.9;
        tentGroup.add(finial);

        tentGroup.position.set(tentX, 0, z);
        this.levelGroup.add(tentGroup);
      }
    }

    // Overhead festive string lights & colorful triangular pennant flags crisscrossing the midway!
    const wireMat = new THREE.LineBasicMaterial({ color: 0x3b2f5c });
    const bulbGeo = new THREE.SphereGeometry(0.14, 8, 8);
    const flagGeo = new THREE.ConeGeometry(0.28, 0.52, 3);
    const carnivalColors = [0xff4b6e, 0xffd23f, 0x2ec4e6, 0x6ce87a, 0xc46dff];
    const bulbMats = carnivalColors.map((hex) => new THREE.MeshBasicMaterial({ color: hex }));
    const flagMats = carnivalColors.map(
      (hex) => new THREE.MeshStandardMaterial({ color: hex, roughness: 0.65 })
    );

    for (let z = -3; z >= -77; z -= 9.0) {
      const pts: THREE.Vector3[] = [];
      const steps = 12;
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const x = THREE.MathUtils.lerp(-hw - 0.6, hw + 0.6, t);
        const sag = Math.sin(t * Math.PI) * 1.15;
        const y = 7.4 - sag;
        pts.push(new THREE.Vector3(x, y, z + (t - 0.5) * 1.8));
        if (i > 0 && i < steps) {
          const ci = (i + Math.abs(Math.round(z))) % carnivalColors.length;
          if (i % 2 === 0) {
            const bulb = new THREE.Mesh(bulbGeo, bulbMats[ci]);
            bulb.position.copy(pts[pts.length - 1]);
            this.levelGroup.add(bulb);
          } else {
            const flag = new THREE.Mesh(flagGeo, flagMats[ci]);
            flag.rotation.x = Math.PI;
            flag.position.set(x, y - 0.28, z + (t - 0.5) * 1.8);
            this.levelGroup.add(flag);
          }
        }
      }
      this.levelGroup.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), wireMat));
    }

    // Striped carnival lamp posts
    for (const lp of level.lamps) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.13, 4.1, 8), whitePaintMat);
      post.position.set(lp.x, 2.05, lp.z);
      post.castShadow = true;
      this.levelGroup.add(post);

      const globe = new THREE.Mesh(
        new THREE.SphereGeometry(0.32, 10, 10),
        new THREE.MeshBasicMaterial({ color: lp.color ?? 0xffd86b })
      );
      globe.position.set(lp.x, 4.25, lp.z);
      this.levelGroup.add(globe);

      const pt = new THREE.PointLight(lp.color ?? 0xffd86b, 30, 24, 1.38);
      pt.position.set(lp.x, 4.2, lp.z);
      this.levelGroup.add(pt);
    }

    // Giant spinning illuminated Ferris Wheel on the horizon!
    const ferrisGroup = new THREE.Group();
    ferrisGroup.position.set(14, 18, -118);
    const legMat = new THREE.MeshStandardMaterial({ color: 0xe6e0f0, roughness: 0.5, metalness: 0.4 });
    for (const sx of [-1, 1]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.9, 22, 0.9), legMat);
      leg.position.set(sx * 5.2, -9.5, 0);
      leg.rotation.z = sx * 0.22;
      ferrisGroup.add(leg);
    }
    const wheelPivot = new THREE.Group();
    const rim = new THREE.Mesh(
      new THREE.TorusGeometry(13.5, 0.45, 10, 28),
      new THREE.MeshBasicMaterial({ color: 0xffd23f })
    );
    wheelPivot.add(rim);
    const innerRim = new THREE.Mesh(
      new THREE.TorusGeometry(9.2, 0.25, 8, 24),
      new THREE.MeshBasicMaterial({ color: 0x2ec4e6 })
    );
    wheelPivot.add(innerRim);
    for (let s = 0; s < 12; s++) {
      const ang = (s / 12) * Math.PI * 2;
      const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.22, 27, 0.22), legMat);
      spoke.rotation.z = ang;
      wheelPivot.add(spoke);

      const gondola = new THREE.Mesh(
        new THREE.BoxGeometry(1.5, 1.5, 1.5),
        bulbMats[s % bulbMats.length]
      );
      gondola.position.set(Math.cos(ang) * 13.5, Math.sin(ang) * 13.5, 0);
      wheelPivot.add(gondola);
    }
    ferrisGroup.add(wheelPivot);
    this.levelGroup.add(ferrisGroup);
    this.spinningProps.push({ obj: wheelPivot, axis: 'z', speed: 0.28 });

    // Spinning mini Carousel pavilion off to the left
    const carouselBase = new THREE.Group();
    carouselBase.position.set(-16.5, 0, -44);
    const cDeck = new THREE.Mesh(new THREE.CylinderGeometry(4.8, 5.2, 0.8, 14), redPaintMat);
    cDeck.position.y = 0.4;
    carouselBase.add(cDeck);
    const cSpin = new THREE.Group();
    const cRoof = new THREE.Mesh(new THREE.ConeGeometry(5.2, 3.0, 14), goldPaintMat);
    cRoof.position.y = 5.5;
    cSpin.add(cRoof);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 3.6, 6), goldPaintMat);
      pole.position.set(Math.cos(a) * 3.4, 2.5, Math.sin(a) * 3.4);
      cSpin.add(pole);
      const seat = new THREE.Mesh(
        new THREE.BoxGeometry(0.8, 0.7, 1.3),
        bulbMats[i % bulbMats.length]
      );
      seat.position.set(Math.cos(a) * 3.4, 1.9 + (i % 2) * 0.45, Math.sin(a) * 3.4);
      cSpin.add(seat);
    }
    carouselBase.add(cSpin);
    this.levelGroup.add(carouselBase);
    this.spinningProps.push({ obj: cSpin, axis: 'y', speed: 0.75 });
  }

  // ==================== BATTLEFIELD ARCHITECTURE (STYLIZED / CARTOON-FRIENDLY) ====================
  private buildBattlefieldArchitecture(level: LevelDef): void {
    const len = level.startZ - level.endZ + 6;
    const centerZ = (level.startZ + level.endZ) * 0.5;
    const hw = Math.min(level.halfWidth, 6.4);

    // Scorched earth / packed dirt trench floor
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(hw * 2 + 2.0, len),
      new THREE.MeshStandardMaterial({
        map: this.textures.battlefieldEarth,
        roughness: 0.92,
        metalness: 0.02,
      })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.position.set(0, 0, centerZ);
    ground.receiveShadow = true;
    this.levelGroup.add(ground);

    // Outer scorched terrain expanse
    const outerEarth = new THREE.Mesh(
      new THREE.PlaneGeometry(180, len + 90),
      new THREE.MeshStandardMaterial({ color: 0x3b2d22, roughness: 0.96 })
    );
    outerEarth.rotation.x = -Math.PI / 2;
    outerEarth.position.set(0, -0.25, centerZ - 15);
    this.levelGroup.add(outerEarth);

    // Stylized wooden duckboard trench walkway down the center
    const duckboardMat = new THREE.MeshStandardMaterial({
      map: this.textures.harborPlanks,
      color: 0xa68966,
      roughness: 0.88,
    });
    const duckboard = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.06, len - 4), duckboardMat);
    duckboard.position.set(0, 0.02, centerZ);
    duckboard.receiveShadow = true;
    this.levelGroup.add(duckboard);

    // Earthen trench walls lined with chunky timber retaining logs & sandbag parapets
    const bankMat = new THREE.MeshStandardMaterial({
      map: this.textures.battlefieldEarth,
      color: 0x5c4636,
      roughness: 0.95,
    });
    const logMat = new THREE.MeshStandardMaterial({ color: 0x593e29, roughness: 0.9 });
    const sandbagMat = new THREE.MeshStandardMaterial({ color: 0xc2ab82, roughness: 0.92 });
    const bannerMat = new THREE.MeshStandardMaterial({ color: 0xd96b27, roughness: 0.7 });

    for (const side of [-1, 1]) {
      const bank = new THREE.Mesh(new THREE.BoxGeometry(3.2, 2.2, len + 4), bankMat);
      bank.position.set(side * (hw + 1.8), 1.0, centerZ);
      bank.receiveShadow = true;
      this.levelGroup.add(bank);

      // Chunky stacked sandbags & retaining posts along the trench lip
      for (let z = 2; z >= -80; z -= 5.2) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.25, 2.5, 7), logMat);
        post.position.set(side * (hw + 0.35), 1.2, z);
        this.levelGroup.add(post);

        const bag = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.42, 1.5), sandbagMat);
        bag.position.set(side * (hw + 0.75), 2.25, z - 1.5);
        this.levelGroup.add(bag);
      }

      // Stylized wooden fort watchtowers flanking the battlefield with sweeping searchlights
      for (const tz of [-18, -56]) {
        const wt = new THREE.Group();
        wt.position.set(side * (hw + 5.8), 0, tz);
        for (const lx of [-1.4, 1.4]) {
          for (const lz of [-1.4, 1.4]) {
            const leg = new THREE.Mesh(new THREE.BoxGeometry(0.45, 9.5, 0.45), logMat);
            leg.position.set(lx, 4.75, lz);
            wt.add(leg);
          }
        }
        const deck = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.45, 3.8), duckboardMat);
        deck.position.y = 9.5;
        wt.add(deck);
        const roof = new THREE.Mesh(new THREE.ConeGeometry(3.2, 2.0, 4), bannerMat);
        roof.rotation.y = Math.PI / 4;
        roof.position.y = 12.2;
        wt.add(roof);

        // Sweeping warm amber searchlight cone
        const lightPivot = new THREE.Group();
        lightPivot.position.set(0, 10.6, 0);
        const cone = new THREE.Mesh(
          new THREE.ConeGeometry(2.6, 22, 10, 1, true),
          new THREE.MeshBasicMaterial({
            color: 0xffd27a,
            transparent: true,
            opacity: 0.1,
            side: THREE.DoubleSide,
            depthWrite: false,
          })
        );
        cone.rotation.x = Math.PI / 2.3;
        cone.position.set(-side * 8.5, -3.5, 0);
        cone.rotation.z = side * 0.4;
        lightPivot.add(cone);
        wt.add(lightPivot);
        this.spinningProps.push({
          obj: lightPivot,
          axis: 'y',
          speed: 0.65,
          oscillate: { amp: 0.55, phase: tz * 0.1 + side },
        });

        this.levelGroup.add(wt);
      }
    }

    // Warm military field floodlight tripods along the edges
    const steelMat = new THREE.MeshStandardMaterial({ color: 0x3b4045, roughness: 0.6, metalness: 0.55 });
    const lampMat = new THREE.MeshBasicMaterial({ color: 0xffcf7a });
    for (const lp of level.lamps) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 3.8, 8), steelMat);
      pole.position.set(lp.x, 1.9, lp.z);
      this.levelGroup.add(pole);

      const head = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.36, 0.36), lampMat);
      head.position.set(lp.x, 3.9, lp.z);
      this.levelGroup.add(head);

      const pt = new THREE.PointLight(lp.color ?? 0xffb454, 30, 24, 1.4);
      pt.position.set(lp.x, 3.9, lp.z);
      this.levelGroup.add(pt);
    }

    // Smoky amber sunset sun low on the horizon
    const sun = new THREE.Mesh(
      new THREE.SphereGeometry(6.5, 18, 18),
      new THREE.MeshBasicMaterial({ color: 0xffb866 })
    );
    sun.position.set(-16, 18, -126);
    this.levelGroup.add(sun);

    // Drifting warm battlefield ember/ash motes
    this.addAmbientDriftField({
      count: 110,
      color: 0xffb866,
      size: 0.28,
      minY: 0.4,
      maxY: 13.5,
      minZ: level.endZ - 6,
      maxZ: level.startZ + 4,
      halfW: level.halfWidth + 4,
      vyMin: 0.4,
      vyMax: 1.2,
      driftX: 1.1,
    });
  }

  // ==================== ANCIENT TEMPLE ARCHITECTURE ====================
  private buildAncientTempleArchitecture(level: LevelDef): void {
    const centerZ = (level.startZ + level.endZ) * 0.5;
    const stoneMat = new THREE.MeshStandardMaterial({
      map: this.textures.templeStone,
      roughness: 0.88,
      metalness: 0.04,
    });
    const darkStoneMat = new THREE.MeshStandardMaterial({
      map: this.textures.templeStone,
      color: 0x6b604e,
      roughness: 0.92,
    });
    const mossMat = new THREE.MeshStandardMaterial({ color: 0x2a6e4c, roughness: 0.88 });
    const emeraldGlowMat = new THREE.MeshBasicMaterial({ color: 0x4bffb8 });

    // Build sandstone temple causeway decks from level.groundZones
    for (const gz of level.groundZones) {
      const w = gz.maxX - gz.minX;
      const d = gz.maxZ - gz.minZ;
      const cx = (gz.minX + gz.maxX) * 0.5;
      const cz = (gz.minZ + gz.maxZ) * 0.5;

      const floor = new THREE.Mesh(new THREE.PlaneGeometry(w, d), stoneMat);
      floor.rotation.x = -Math.PI / 2;
      floor.position.set(cx, gz.y, cz);
      floor.receiveShadow = true;
      this.levelGroup.add(floor);

      const foundation = new THREE.Mesh(new THREE.BoxGeometry(w, 8, d), darkStoneMat);
      foundation.position.set(cx, gz.y - 4.02, cz);
      this.levelGroup.add(foundation);

      for (const side of [-1, 1]) {
        const curb = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.36, d), darkStoneMat);
        curb.position.set(cx + side * (w * 0.5 - 0.21), gz.y + 0.18, cz);
        this.levelGroup.add(curb);
      }
    }

    // Jungle mist floor far below
    const abyss = new THREE.Mesh(
      new THREE.PlaneGeometry(200, 240),
      new THREE.MeshStandardMaterial({ color: 0x11241e, roughness: 0.95 })
    );
    abyss.rotation.x = -Math.PI / 2;
    abyss.position.set(0, -5.2, centerZ - 15);
    this.levelGroup.add(abyss);

    // Towering carved temple columns & vine-draped stone archways flanking the causeway
    for (let z = -2; z >= -80; z -= 13) {
      for (const side of [-1, 1]) {
        const px = side * (level.halfWidth + 1.8);
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.85, 11.0, 8), stoneMat);
        col.position.set(px, 5.5, z);
        this.levelGroup.add(col);

        const cap = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.65, 2.1), darkStoneMat);
        cap.position.set(px, 11.1, z);
        this.levelGroup.add(cap);

        // Glowing emerald rune band
        const rune = new THREE.Mesh(new THREE.CylinderGeometry(0.79, 0.79, 0.26, 8), emeraldGlowMat);
        rune.position.set(px, 6.2, z);
        this.levelGroup.add(rune);
      }

      // Crumbling stone lintel arch overhead every other bay
      if (Math.abs(Math.round(z)) % 26 === 2) {
        const lintel = new THREE.Mesh(
          new THREE.BoxGeometry((level.halfWidth + 2.4) * 2, 1.15, 1.4),
          darkStoneMat
        );
        lintel.position.set(0, 11.7, z);
        this.levelGroup.add(lintel);

        const vine = new THREE.Mesh(new THREE.BoxGeometry(0.35, 3.0, 0.35), mossMat);
        vine.position.set(-2.5, 9.8, z);
        this.levelGroup.add(vine);
      }
    }

    // Flaming temple braziers along the path
    const flameMat = new THREE.MeshBasicMaterial({ color: 0xffcf54 });
    for (const lp of level.lamps) {
      const ped = new THREE.Mesh(new THREE.BoxGeometry(0.7, 2.2, 0.7), darkStoneMat);
      ped.position.set(lp.x, 1.1, lp.z);
      this.levelGroup.add(ped);

      const fire = new THREE.Mesh(new THREE.OctahedronGeometry(0.36, 0), flameMat);
      fire.position.set(lp.x, 2.55, lp.z);
      this.levelGroup.add(fire);
      this.bobbingProps.push({ obj: fire, baseY: 2.55, phase: lp.z * 0.35 });

      const pt = new THREE.PointLight(lp.color ?? 0xffb84d, 30, 24, 1.38);
      pt.position.set(lp.x, 3.1, lp.z);
      this.levelGroup.add(pt);
    }

    // Distant stepped temple ziggurat silhouette on the horizon
    for (let tier = 0; tier < 4; tier++) {
      const tw = 42 - tier * 8;
      const zigg = new THREE.Mesh(new THREE.BoxGeometry(tw, 6.5, 14), darkStoneMat);
      zigg.position.set(0, tier * 6.2 + 1.0, -124);
      this.levelGroup.add(zigg);
    }
    const templeBeacon = new THREE.Mesh(new THREE.OctahedronGeometry(2.6, 0), emeraldGlowMat);
    templeBeacon.position.set(0, 29.5, -124);
    this.levelGroup.add(templeBeacon);
    this.spinningProps.push({ obj: templeBeacon, axis: 'y', speed: 0.7 });

    // Drifting golden-emerald temple fireflies
    this.addAmbientDriftField({
      count: 100,
      color: 0x6bffc8,
      size: 0.28,
      minY: 0.6,
      maxY: 12.0,
      minZ: level.endZ - 6,
      maxZ: level.startZ + 4,
      halfW: level.halfWidth + 4,
      vyMin: 0.2,
      vyMax: 0.8,
      driftX: 0.8,
    });
  }

  // ==================== ICE CAVERN ARCHITECTURE ====================
  private buildIceCavernArchitecture(level: LevelDef): void {
    const centerZ = (level.startZ + level.endZ) * 0.5;

    // Glowing deep sapphire frozen abyss below the ice decks
    const abyss = new THREE.Mesh(
      new THREE.PlaneGeometry(240, 260),
      new THREE.MeshStandardMaterial({
        map: this.textures.iceFloor,
        color: 0x1e6091,
        emissive: 0x16558a,
        emissiveIntensity: 0.85,
        roughness: 0.2,
        metalness: 0.25,
      })
    );
    abyss.rotation.x = -Math.PI / 2;
    abyss.position.set(0, -2.35, centerZ - 18);
    this.levelGroup.add(abyss);

    // Glacial ice decks matching level.groundZones
    const iceDeckMat = new THREE.MeshStandardMaterial({
      map: this.textures.iceFloor,
      color: 0xdbf4ff,
      roughness: 0.28,
      metalness: 0.12,
    });
    const glacierWallMat = new THREE.MeshStandardMaterial({
      map: this.textures.iceFloor,
      color: 0x4586b8,
      roughness: 0.38,
      metalness: 0.18,
    });
    const frostRimMat = new THREE.MeshBasicMaterial({ color: 0x8ef2ff });

    for (const gz of level.groundZones) {
      const w = gz.maxX - gz.minX;
      const d = gz.maxZ - gz.minZ;
      const cx = (gz.minX + gz.maxX) * 0.5;
      const cz = (gz.minZ + gz.maxZ) * 0.5;

      const deck = new THREE.Mesh(new THREE.PlaneGeometry(w, d), iceDeckMat);
      deck.rotation.x = -Math.PI / 2;
      deck.position.set(cx, gz.y, cz);
      deck.receiveShadow = true;
      this.levelGroup.add(deck);

      const iceSlab = new THREE.Mesh(new THREE.BoxGeometry(w, 4.4, d), glacierWallMat);
      iceSlab.position.set(cx, gz.y - 2.22, cz);
      this.levelGroup.add(iceSlab);

      for (const side of [-1, 1]) {
        const rim = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, d), frostRimMat);
        rim.position.set(cx + side * (w * 0.5 - 0.11), gz.y + 0.06, cz);
        this.levelGroup.add(rim);
      }
    }

    // Giant faceted glowing ice crystal spires flanking both sides of the cavern
    const crystalGlowMat = new THREE.MeshStandardMaterial({
      color: 0x7ceeff,
      emissive: 0x2699d6,
      emissiveIntensity: 0.75,
      roughness: 0.18,
      metalness: 0.2,
    });
    for (const side of [-1, 1]) {
      for (let z = 2; z >= -92; z -= 10) {
        const h = 9 + (Math.abs(Math.round(z)) % 4) * 3.8;
        const cx = side * (level.halfWidth + 4.8 + (Math.abs(Math.round(z)) % 3) * 1.2);
        const spire = new THREE.Mesh(new THREE.ConeGeometry(2.6, h, 5), crystalGlowMat);
        spire.position.set(cx, h * 0.5 - 1.5, z);
        spire.rotation.z = -side * 0.14;
        this.levelGroup.add(spire);
      }
    }

    // Glowing ice crystal lanterns along the path
    for (const lp of level.lamps) {
      const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.5, 0), frostRimMat);
      crystal.scale.set(0.7, 1.5, 0.7);
      crystal.position.set(lp.x, 2.6, lp.z);
      this.levelGroup.add(crystal);
      this.bobbingProps.push({ obj: crystal, baseY: 2.6, phase: lp.z * 0.4 });

      const pt = new THREE.PointLight(lp.color ?? 0x7ceeff, 30, 24, 1.35);
      pt.position.set(lp.x, 3.0, lp.z);
      this.levelGroup.add(pt);
    }

    // Shimmering aurora ribbons high across the arctic cavern horizon
    const auroraColors = [0x4bffd4, 0x66c2ff, 0x9980ff];
    auroraColors.forEach((hex, idx) => {
      const ribbon = new THREE.Mesh(
        new THREE.PlaneGeometry(95, 6.5),
        new THREE.MeshBasicMaterial({
          color: hex,
          transparent: true,
          opacity: 0.24,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
      );
      ribbon.position.set((idx - 1) * 14, 28 + idx * 4.5, -118 - idx * 5);
      ribbon.rotation.z = (idx - 1) * 0.12;
      this.levelGroup.add(ribbon);
      this.bobbingProps.push({ obj: ribbon, baseY: 28 + idx * 4.5, phase: idx * 1.8 });
    });

    // Gently falling snow & frost sparkles
    this.addAmbientDriftField({
      count: 160,
      color: 0xe6fbff,
      size: 0.3,
      minY: 0.0,
      maxY: 16.0,
      minZ: level.endZ - 8,
      maxZ: level.startZ + 4,
      halfW: level.halfWidth + 6,
      vyMin: -1.8,
      vyMax: -0.7,
      driftX: 0.9,
    });
  }

  // ==================== PLATFORMS (ALL LEVELS) ====================
  private buildPlatforms(platforms: PlatformDef[]): void {
    const woodMat = new THREE.MeshStandardMaterial({
      map: this.textures.wood,
      roughness: 0.82,
    });
    const plankMat = new THREE.MeshStandardMaterial({
      map: this.textures.harborPlanks,
      color: 0xd9b382,
      roughness: 0.84,
    });
    const metalMat = new THREE.MeshStandardMaterial({
      map: this.textures.metal,
      color: 0x768599,
      roughness: 0.48,
      metalness: 0.65,
    });
    const ventMat = new THREE.MeshStandardMaterial({
      map: this.textures.metal,
      color: 0x8ea0b5,
      roughness: 0.5,
      metalness: 0.55,
    });
    const ironMat = new THREE.MeshStandardMaterial({
      color: 0x2b3140,
      roughness: 0.55,
      metalness: 0.7,
    });
    const porchMat = new THREE.MeshStandardMaterial({
      color: 0x7c6f65,
      roughness: 0.88,
    });
    const goalFloorMat = new THREE.MeshStandardMaterial({
      map: this.textures.wood,
      color: 0xffd79e,
      roughness: 0.65,
    });
    const skylightGlassMat = new THREE.MeshStandardMaterial({
      color: 0xffe8a3,
      emissive: 0xffb84d,
      emissiveIntensity: 0.85,
      roughness: 0.2,
    });
    const craneYellowMat = new THREE.MeshStandardMaterial({
      color: 0xe6a825,
      roughness: 0.55,
      metalness: 0.45,
    });
    const goldTrimMat = new THREE.MeshStandardMaterial({
      color: 0xf4b74d,
      emissive: 0xd4831c,
      emissiveIntensity: 0.4,
      roughness: 0.4,
    });

    const movingRailMat = new THREE.MeshBasicMaterial({ color: 0x4be8be });

    for (const p of platforms) {
      let createdObj: THREE.Object3D | undefined;
      let meshYOffset = 0;

      if (p.kind === 'crate') {
        const obj = this.models.crate.clone();
        obj.position.set(p.x, p.y, p.z);
        obj.scale.set(p.w, p.h, p.d);
        this.levelGroup.add(obj);
        createdObj = obj;
      } else if (p.kind === 'trash_can') {
        const obj = this.models.trashCan.clone();
        obj.position.set(p.x, p.y, p.z);
        obj.scale.set(p.w / 1.0, p.h / 1.09, p.d / 1.0);
        this.levelGroup.add(obj);
        createdObj = obj;
      } else if (p.kind === 'dumpster') {
        const obj = this.models.dumpster.clone();
        obj.position.set(p.x, p.y, p.z);
        obj.scale.set(p.w / 2.42, p.h / 1.38, p.d / 1.52);
        this.levelGroup.add(obj);
        createdObj = obj;
      } else if (p.kind === 'porch') {
        const mat =
          this.currentLevel.theme === 'harbor' || this.currentLevel.theme === 'battlefield'
            ? plankMat
            : this.currentLevel.theme === 'rooftop'
              ? new THREE.MeshStandardMaterial({ map: this.textures.rooftop, color: 0xaab4c7, roughness: 0.85 })
              : this.currentLevel.theme === 'volcano'
                ? new THREE.MeshStandardMaterial({
                    map: this.textures.volcanoRockTile,
                    color: 0xc8b2ba,
                    emissive: 0x260d08,
                    emissiveIntensity: 0.45,
                    roughness: 0.84,
                  })
                : this.currentLevel.theme === 'amusement_park'
                  ? new THREE.MeshStandardMaterial({ map: this.textures.carnivalTile, color: 0xfff0db, roughness: 0.72 })
                  : this.currentLevel.theme === 'ancient_temple'
                    ? new THREE.MeshStandardMaterial({ map: this.textures.templeStoneTile, color: 0xe6d4b3, roughness: 0.85 })
                    : this.currentLevel.theme === 'ice_cavern'
                      ? new THREE.MeshStandardMaterial({ map: this.textures.iceFloorTile, color: 0xd9f6ff, roughness: 0.3 })
                      : porchMat;
        const mesh = new THREE.Mesh(new THREE.BoxGeometry(p.w, p.h, p.d), mat);
        meshYOffset = p.h * 0.5;
        mesh.position.set(p.x, p.y + meshYOffset, p.z);
        mesh.receiveShadow = true;
        mesh.castShadow = true;
        this.levelGroup.add(mesh);
        createdObj = mesh;
      } else if (p.kind === 'fence') {
        const mesh = new THREE.Mesh(new THREE.BoxGeometry(p.w, p.h, p.d), woodMat);
        meshYOffset = p.h * 0.5;
        mesh.position.set(p.x, p.y + meshYOffset, p.z);
        mesh.receiveShadow = true;
        mesh.castShadow = true;
        this.levelGroup.add(mesh);
        createdObj = mesh;
      } else if (p.kind === 'ac_unit') {
        const group = new THREE.Group();
        const box = new THREE.Mesh(new THREE.BoxGeometry(p.w, p.h, p.d), metalMat);
        box.position.set(0, p.h * 0.5, 0);
        box.castShadow = true;
        box.receiveShadow = true;
        group.add(box);
        const grille = new THREE.Mesh(
          new THREE.CylinderGeometry(Math.min(p.h, p.d) * 0.34, Math.min(p.h, p.d) * 0.34, 0.08, 12),
          ironMat
        );
        grille.rotation.z = Math.PI / 2;
        grille.position.set(p.x > 0 ? -p.w * 0.5 : p.w * 0.5, p.h * 0.5, 0);
        group.add(grille);
        group.position.set(p.x, p.y, p.z);
        this.levelGroup.add(group);
        createdObj = group;
      } else if (p.kind === 'vent') {
        const group = new THREE.Group();
        const body = new THREE.Mesh(new THREE.BoxGeometry(p.w, p.h, p.d), ventMat);
        body.position.y = p.h * 0.5;
        body.castShadow = true;
        body.receiveShadow = true;
        group.add(body);
        for (let s = 0; s < 3; s++) {
          const slat = new THREE.Mesh(new THREE.BoxGeometry(p.w * 0.8, 0.08, p.d + 0.06), ironMat);
          slat.position.y = p.h * (0.28 + s * 0.22);
          group.add(slat);
        }
        group.position.set(p.x, p.y, p.z);
        this.levelGroup.add(group);
        createdObj = group;
      } else if (p.kind === 'skylight') {
        const group = new THREE.Group();
        const base = new THREE.Mesh(new THREE.BoxGeometry(p.w, p.h * 0.72, p.d), ironMat);
        base.position.y = p.h * 0.36;
        base.castShadow = true;
        base.receiveShadow = true;
        group.add(base);
        const glass = new THREE.Mesh(
          new THREE.BoxGeometry(p.w - 0.24, p.h * 0.28, p.d - 0.24),
          skylightGlassMat
        );
        glass.position.y = p.h * 0.86;
        glass.receiveShadow = true;
        group.add(glass);
        const barX = new THREE.Mesh(new THREE.BoxGeometry(p.w - 0.16, 0.06, 0.1), ironMat);
        barX.position.y = p.h + 0.01;
        group.add(barX);
        const barZ = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.06, p.d - 0.16), ironMat);
        barZ.position.y = p.h + 0.01;
        group.add(barZ);
        group.position.set(p.x, p.y, p.z);
        this.levelGroup.add(group);
        createdObj = group;
      } else if (p.kind === 'plank') {
        const group = new THREE.Group();
        const board = new THREE.Mesh(new THREE.BoxGeometry(p.w, p.h, p.d), plankMat);
        board.position.y = p.h * 0.5;
        board.castShadow = true;
        board.receiveShadow = true;
        group.add(board);
        const cleatCount = Math.max(2, Math.floor(Math.max(p.w, p.d) / 2.2));
        for (let i = 0; i < cleatCount; i++) {
          const t = cleatCount === 1 ? 0 : i / (cleatCount - 1) - 0.5;
          const cleat = new THREE.Mesh(
            new THREE.BoxGeometry(p.d > p.w ? p.w + 0.12 : 0.18, 0.1, p.d > p.w ? 0.18 : p.d + 0.12),
            ironMat
          );
          if (p.d > p.w) {
            cleat.position.set(0, -0.04, t * (p.d - 0.8));
          } else {
            cleat.position.set(t * (p.w - 0.8), -0.04, 0);
          }
          group.add(cleat);
        }
        group.position.set(p.x, p.y, p.z);
        this.levelGroup.add(group);
        createdObj = group;
      } else if (p.kind === 'container') {
        const containerMat = new THREE.MeshStandardMaterial({
          map: this.textures.metal,
          color: p.color ?? 0xb84638,
          roughness: 0.62,
          metalness: 0.35,
        });
        const group = new THREE.Group();
        const box = new THREE.Mesh(new THREE.BoxGeometry(p.w, p.h, p.d), containerMat);
        box.position.y = p.h * 0.5;
        box.castShadow = true;
        box.receiveShadow = true;
        group.add(box);
        const topTrim = new THREE.Mesh(new THREE.BoxGeometry(p.w + 0.08, 0.1, p.d + 0.08), ironMat);
        topTrim.position.y = p.h - 0.11;
        group.add(topTrim);
        group.position.set(p.x, p.y, p.z);
        this.levelGroup.add(group);
        createdObj = group;
      } else if (p.kind === 'barrel') {
        const group = new THREE.Group();
        const rad = Math.min(p.w, p.d) * 0.46;
        const body = new THREE.Mesh(new THREE.CylinderGeometry(rad, rad * 0.94, p.h, 12), woodMat);
        body.position.y = p.h * 0.5;
        body.castShadow = true;
        body.receiveShadow = true;
        group.add(body);
        for (const hy of [0.22, 0.78]) {
          const hoop = new THREE.Mesh(new THREE.CylinderGeometry(rad + 0.03, rad + 0.03, 0.08, 12), ironMat);
          hoop.position.y = p.h * hy;
          group.add(hoop);
        }
        group.position.set(p.x, p.y, p.z);
        this.levelGroup.add(group);
        createdObj = group;
      } else if (p.kind === 'bollard') {
        const group = new THREE.Group();
        const base = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, 0.18, 10), ironMat);
        base.position.y = 0.09;
        group.add(base);
        const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.32, p.h - 0.25, 10), ironMat);
        stem.position.y = 0.18 + (p.h - 0.25) * 0.5;
        stem.castShadow = true;
        group.add(stem);
        const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.3, 0.18, 10), ironMat);
        cap.position.y = p.h - 0.09;
        cap.castShadow = true;
        cap.receiveShadow = true;
        group.add(cap);
        group.position.set(p.x, p.y, p.z);
        this.levelGroup.add(group);
        createdObj = group;
      } else if (p.kind === 'water_tower') {
        const group = new THREE.Group();
        const deck = new THREE.Mesh(new THREE.BoxGeometry(p.w, p.h, p.d), goalFloorMat);
        deck.position.y = p.h * 0.5;
        deck.receiveShadow = true;
        deck.castShadow = true;
        group.add(deck);
        const trim = new THREE.Mesh(new THREE.BoxGeometry(p.w + 0.16, 0.16, p.d + 0.16), goldTrimMat);
        trim.position.y = p.h - 0.04;
        group.add(trim);
        const stiltH = p.y;
        for (const sx of [-1, 1]) {
          for (const sz of [-1, 1]) {
            const stilt = new THREE.Mesh(new THREE.BoxGeometry(0.32, stiltH, 0.32), ironMat);
            stilt.position.set(sx * (p.w * 0.44), -stiltH * 0.5, sz * (p.d * 0.42));
            stilt.castShadow = true;
            group.add(stilt);
          }
        }
        const tank = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.2, 3.6, 14), woodMat);
        tank.position.set(0, p.h + 1.8, -p.d * 0.65 - 1.2);
        tank.castShadow = true;
        group.add(tank);
        const tankRoof = new THREE.Mesh(new THREE.ConeGeometry(2.45, 1.6, 14), ironMat);
        tankRoof.position.set(0, p.h + 4.4, -p.d * 0.65 - 1.2);
        group.add(tankRoof);
        group.position.set(p.x, p.y, p.z);
        this.levelGroup.add(group);
        createdObj = group;
      } else if (p.kind === 'crane_platform') {
        const group = new THREE.Group();
        const deck = new THREE.Mesh(new THREE.BoxGeometry(p.w, p.h, p.d), goalFloorMat);
        deck.position.y = p.h * 0.5;
        deck.receiveShadow = true;
        deck.castShadow = true;
        group.add(deck);
        const trim = new THREE.Mesh(new THREE.BoxGeometry(p.w + 0.16, 0.16, p.d + 0.16), goldTrimMat);
        trim.position.y = p.h - 0.04;
        group.add(trim);
        const legH = p.y;
        for (const sx of [-1, 1]) {
          for (const sz of [-1, 1]) {
            const leg = new THREE.Mesh(new THREE.BoxGeometry(0.42, legH, 0.42), craneYellowMat);
            leg.position.set(sx * (p.w * 0.46), -legH * 0.5, sz * (p.d * 0.44));
            leg.castShadow = true;
            group.add(leg);
          }
        }
        for (const sx of [-1, 1]) {
          const tower = new THREE.Mesh(new THREE.BoxGeometry(0.48, 6.2, 0.48), craneYellowMat);
          tower.position.set(sx * (p.w * 0.48), p.h + 3.1, -p.d * 0.42);
          group.add(tower);
        }
        const crossBeam = new THREE.Mesh(new THREE.BoxGeometry(p.w + 1.4, 0.55, 0.65), craneYellowMat);
        crossBeam.position.set(0, p.h + 6.1, -p.d * 0.42);
        group.add(crossBeam);
        group.position.set(p.x, p.y, p.z);
        this.levelGroup.add(group);
        createdObj = group;
      } else if (p.kind === 'market_stall') {
        const group = new THREE.Group();
        const awningColor = p.color ?? 0xd6453a;
        const awningMat = new THREE.MeshStandardMaterial({ color: awningColor, roughness: 0.72 });
        const stripeMat = new THREE.MeshStandardMaterial({ color: 0xfff0d4, roughness: 0.76 });
        const counterH = Math.min(0.85, p.h * 0.48);
        const counter = new THREE.Mesh(
          new THREE.BoxGeometry(p.w * 0.9, counterH, p.d * 0.9),
          woodMat
        );
        counter.position.y = counterH * 0.5;
        counter.castShadow = true;
        counter.receiveShadow = true;
        group.add(counter);
        const postH = p.h - 0.18;
        const postGeo = new THREE.BoxGeometry(0.14, postH, 0.14);
        for (const sx of [-1, 1]) {
          for (const sz of [-1, 1]) {
            const post = new THREE.Mesh(postGeo, ironMat);
            post.position.set(sx * (p.w * 0.43), postH * 0.5, sz * (p.d * 0.43));
            post.castShadow = true;
            group.add(post);
          }
        }
        const canopyH = 0.24;
        const canopy = new THREE.Mesh(new THREE.BoxGeometry(p.w, canopyH, p.d), awningMat);
        canopy.position.y = p.h - canopyH * 0.5;
        canopy.castShadow = true;
        canopy.receiveShadow = true;
        group.add(canopy);
        const stripes = 3;
        for (let s = 0; s < stripes; s++) {
          const zOff = ((s + 0.5) / stripes - 0.5) * p.d * 0.76;
          const stripe = new THREE.Mesh(
            new THREE.BoxGeometry(p.w + 0.04, canopyH + 0.02, p.d * 0.14),
            stripeMat
          );
          stripe.position.set(0, p.h - canopyH * 0.5, zOff);
          group.add(stripe);
        }
        group.position.set(p.x, p.y, p.z);
        this.levelGroup.add(group);
        createdObj = group;
      } else if (p.kind === 'bench') {
        const group = new THREE.Group();
        const seatH = 0.2;
        const seat = new THREE.Mesh(new THREE.BoxGeometry(p.w, seatH, p.d), plankMat);
        seat.position.y = p.h - seatH * 0.5;
        seat.castShadow = true;
        seat.receiveShadow = true;
        group.add(seat);
        const legH = p.h - seatH;
        for (const sz of [-0.36, 0.36]) {
          const leg = new THREE.Mesh(new THREE.BoxGeometry(p.w * 0.86, legH, 0.18), ironMat);
          leg.position.set(0, legH * 0.5, sz * p.d);
          leg.castShadow = true;
          group.add(leg);
        }
        group.position.set(p.x, p.y, p.z);
        this.levelGroup.add(group);
        createdObj = group;
      } else if (p.kind === 'utility_box') {
        const group = new THREE.Group();
        const box = new THREE.Mesh(new THREE.BoxGeometry(p.w, p.h, p.d), ventMat);
        box.position.y = p.h * 0.5;
        box.castShadow = true;
        box.receiveShadow = true;
        group.add(box);
        const band = new THREE.Mesh(
          new THREE.BoxGeometry(p.w + 0.05, 0.16, p.d + 0.05),
          craneYellowMat
        );
        band.position.y = p.h * 0.72;
        group.add(band);
        const led = new THREE.Mesh(
          new THREE.BoxGeometry(0.22, 0.12, p.d + 0.08),
          new THREE.MeshBasicMaterial({ color: 0x4bffb8 })
        );
        led.position.set(0, p.h * 0.86, 0);
        group.add(led);
        group.position.set(p.x, p.y, p.z);
        this.levelGroup.add(group);
        createdObj = group;
      } else if (p.kind === 'pillar') {
        const group = new THREE.Group();
        const colMat = new THREE.MeshStandardMaterial({
          map: this.textures.subwayTiles,
          color: 0xdbe6ed,
          roughness: 0.5,
        });
        const body = new THREE.Mesh(new THREE.BoxGeometry(p.w * 0.92, p.h - 0.14, p.d * 0.92), colMat);
        body.position.y = (p.h - 0.14) * 0.5;
        body.castShadow = true;
        body.receiveShadow = true;
        group.add(body);
        const cap = new THREE.Mesh(new THREE.BoxGeometry(p.w, 0.16, p.d), ironMat);
        cap.position.y = p.h - 0.08;
        cap.castShadow = true;
        cap.receiveShadow = true;
        group.add(cap);
        group.position.set(p.x, p.y, p.z);
        this.levelGroup.add(group);
        createdObj = group;
      } else if (p.kind === 'planter') {
        const group = new THREE.Group();
        const concreteMat = new THREE.MeshStandardMaterial({ color: 0x73798c, roughness: 0.88 });
        const foliageMat = new THREE.MeshStandardMaterial({ color: 0x2f8f63, roughness: 0.82 });
        const rimMat = new THREE.MeshStandardMaterial({ color: 0x9aa3b8, roughness: 0.75 });
        const box = new THREE.Mesh(new THREE.BoxGeometry(p.w, p.h - 0.12, p.d), concreteMat);
        box.position.y = (p.h - 0.12) * 0.5;
        box.castShadow = true;
        box.receiveShadow = true;
        group.add(box);
        const rim = new THREE.Mesh(new THREE.BoxGeometry(p.w + 0.12, 0.14, p.d + 0.12), rimMat);
        rim.position.y = p.h - 0.07;
        rim.castShadow = true;
        rim.receiveShadow = true;
        group.add(rim);
        const foliage = new THREE.Mesh(
          new THREE.BoxGeometry(p.w * 0.78, 0.16, p.d * 0.78),
          foliageMat
        );
        foliage.position.y = p.h - 0.05;
        group.add(foliage);
        group.position.set(p.x, p.y, p.z);
        this.levelGroup.add(group);
        createdObj = group;
      } else if (p.kind === 'neon_ledge') {
        const group = new THREE.Group();
        const neonHex = p.color ?? 0x00e5ff;
        const deck = new THREE.Mesh(new THREE.BoxGeometry(p.w, p.h, p.d), ironMat);
        deck.position.y = p.h * 0.5;
        deck.castShadow = true;
        deck.receiveShadow = true;
        group.add(deck);
        const neonTrimMat = new THREE.MeshBasicMaterial({ color: neonHex });
        const trim = new THREE.Mesh(
          new THREE.BoxGeometry(p.w + 0.14, 0.12, p.d + 0.14),
          neonTrimMat
        );
        trim.position.y = p.h - 0.06;
        group.add(trim);
        group.position.set(p.x, p.y, p.z);
        this.levelGroup.add(group);
        createdObj = group;
      } else if (p.kind === 'fire_escape' || p.kind === 'goal_ledge') {
        const group = new THREE.Group();
        const deck = new THREE.Mesh(
          new THREE.BoxGeometry(p.w, p.h, p.d),
          p.kind === 'goal_ledge' ? goalFloorMat : ironMat
        );
        deck.position.y = p.h * 0.5;
        deck.receiveShadow = true;
        deck.castShadow = true;
        group.add(deck);

        if (p.kind === 'goal_ledge') {
          const trim = new THREE.Mesh(new THREE.BoxGeometry(p.w + 0.16, 0.16, p.d + 0.16), goldTrimMat);
          trim.position.y = p.h - 0.04;
          group.add(trim);
        }
        group.position.set(p.x, p.y, p.z);
        this.levelGroup.add(group);
        createdObj = group;
      } else if (p.kind === 'obsidian_block') {
        const group = new THREE.Group();
        const rockMat = new THREE.MeshStandardMaterial({
          map: this.textures.volcanoRockTile,
          color: 0xb8a2ac,
          emissive: 0x2e120a,
          emissiveIntensity: 0.45,
          roughness: 0.8,
          metalness: 0.12,
        });
        const body = new THREE.Mesh(new THREE.BoxGeometry(p.w, p.h, p.d), rockMat);
        body.position.y = p.h * 0.5;
        body.castShadow = true;
        body.receiveShadow = true;
        group.add(body);
        const vein = new THREE.Mesh(
          new THREE.BoxGeometry(p.w + 0.08, 0.12, p.d + 0.08),
          new THREE.MeshBasicMaterial({ color: p.color ?? 0xff6a24 })
        );
        vein.position.y = p.h - 0.14;
        group.add(vein);
        group.position.set(p.x, p.y, p.z);
        this.levelGroup.add(group);
        createdObj = group;
      } else if (p.kind === 'magma_ledge') {
        const group = new THREE.Group();
        const basaltMat = new THREE.MeshStandardMaterial({
          map: this.textures.volcanoRockTile,
          color: 0xa68e98,
          emissive: 0x2b1008,
          emissiveIntensity: 0.4,
          roughness: 0.82,
        });
        const slab = new THREE.Mesh(new THREE.BoxGeometry(p.w, p.h, p.d), basaltMat);
        slab.position.y = p.h * 0.5;
        slab.castShadow = true;
        slab.receiveShadow = true;
        group.add(slab);
        const rim = new THREE.Mesh(
          new THREE.BoxGeometry(p.w + 0.12, 0.1, p.d + 0.12),
          new THREE.MeshBasicMaterial({ color: p.color ?? 0xff842b })
        );
        rim.position.y = p.h - 0.05;
        group.add(rim);
        group.position.set(p.x, p.y, p.z);
        this.levelGroup.add(group);
        createdObj = group;
      } else if (p.kind === 'volcano_altar') {
        const group = new THREE.Group();
        const altarMat = new THREE.MeshStandardMaterial({
          map: this.textures.volcanoRockTile,
          color: 0xb0959f,
          emissive: 0x2a1008,
          emissiveIntensity: 0.4,
          roughness: 0.78,
        });
        const deck = new THREE.Mesh(new THREE.BoxGeometry(p.w, p.h, p.d), altarMat);
        deck.position.y = p.h * 0.5;
        deck.castShadow = true;
        deck.receiveShadow = true;
        group.add(deck);
        const trim = new THREE.Mesh(new THREE.BoxGeometry(p.w + 0.18, 0.16, p.d + 0.18), goldTrimMat);
        trim.position.y = p.h - 0.04;
        group.add(trim);
        const emberMat = new THREE.MeshBasicMaterial({ color: 0xff7b24 });
        for (const sx of [-1, 1]) {
          for (const sz of [-1, 1]) {
            const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.55, p.y, 0.55), altarMat);
            pillar.position.set(sx * (p.w * 0.44), -p.y * 0.5, sz * (p.d * 0.42));
            group.add(pillar);
            const torch = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), emberMat);
            torch.position.set(sx * (p.w * 0.46), p.h + 0.55, sz * (p.d * 0.44));
            group.add(torch);
          }
        }
        group.position.set(p.x, p.y, p.z);
        this.levelGroup.add(group);
        createdObj = group;
      } else if (p.kind === 'carnival_booth') {
        const group = new THREE.Group();
        const accentHex = p.color ?? 0xff4b6e;
        const boothMat = new THREE.MeshStandardMaterial({ color: 0xfff0d9, roughness: 0.7 });
        const awningMat = new THREE.MeshStandardMaterial({ color: accentHex, roughness: 0.62 });
        const base = new THREE.Mesh(new THREE.BoxGeometry(p.w * 0.9, p.h - 0.28, p.d * 0.9), boothMat);
        base.position.y = (p.h - 0.28) * 0.5;
        base.castShadow = true;
        base.receiveShadow = true;
        group.add(base);
        const roof = new THREE.Mesh(new THREE.BoxGeometry(p.w, 0.28, p.d), awningMat);
        roof.position.y = p.h - 0.14;
        roof.castShadow = true;
        roof.receiveShadow = true;
        group.add(roof);
        const trim = new THREE.Mesh(
          new THREE.BoxGeometry(p.w + 0.08, 0.09, p.d + 0.08),
          new THREE.MeshBasicMaterial({ color: 0xffdf6b })
        );
        trim.position.y = p.h - 0.24;
        group.add(trim);
        group.position.set(p.x, p.y, p.z);
        this.levelGroup.add(group);
        createdObj = group;
      } else if (p.kind === 'carousel_deck') {
        const group = new THREE.Group();
        const accentHex = p.color ?? 0x2ec4e6;
        const bodyMat = new THREE.MeshStandardMaterial({ color: accentHex, roughness: 0.58 });
        const topMat = new THREE.MeshStandardMaterial({ color: 0xfff3db, roughness: 0.68 });
        const base = new THREE.Mesh(new THREE.BoxGeometry(p.w, p.h * 0.75, p.d), bodyMat);
        base.position.y = p.h * 0.375;
        base.castShadow = true;
        base.receiveShadow = true;
        group.add(base);
        const top = new THREE.Mesh(new THREE.BoxGeometry(p.w + 0.06, p.h * 0.25, p.d + 0.06), topMat);
        top.position.y = p.h * 0.875;
        top.castShadow = true;
        top.receiveShadow = true;
        group.add(top);
        const trim = new THREE.Mesh(new THREE.BoxGeometry(p.w + 0.12, 0.1, p.d + 0.12), goldTrimMat);
        trim.position.y = p.h - 0.06;
        group.add(trim);
        group.position.set(p.x, p.y, p.z);
        this.levelGroup.add(group);
        createdObj = group;
      } else if (p.kind === 'carnival_arch') {
        const group = new THREE.Group();
        const redMat = new THREE.MeshStandardMaterial({ color: 0xe63956, roughness: 0.58 });
        const deck = new THREE.Mesh(new THREE.BoxGeometry(p.w, p.h, p.d), goalFloorMat);
        deck.position.y = p.h * 0.5;
        deck.castShadow = true;
        deck.receiveShadow = true;
        group.add(deck);
        const trim = new THREE.Mesh(new THREE.BoxGeometry(p.w + 0.16, 0.16, p.d + 0.16), goldTrimMat);
        trim.position.y = p.h - 0.04;
        group.add(trim);
        for (const sx of [-1, 1]) {
          const post = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 5.2, 10), redMat);
          post.position.set(sx * (p.w * 0.45), p.h + 2.6, -p.d * 0.38);
          group.add(post);
        }
        const archTop = new THREE.Mesh(
          new THREE.BoxGeometry(p.w + 0.8, 0.72, 0.55),
          new THREE.MeshBasicMaterial({ color: 0xffd23f })
        );
        archTop.position.set(0, p.h + 5.2, -p.d * 0.38);
        group.add(archTop);
        group.position.set(p.x, p.y, p.z);
        this.levelGroup.add(group);
        createdObj = group;
      } else if (p.kind === 'sandbag_wall') {
        const group = new THREE.Group();
        const bagMat = new THREE.MeshStandardMaterial({ color: 0xc2ab82, roughness: 0.92 });
        const rows = 3;
        const rowH = (p.h - 0.14) / rows;
        for (let r = 0; r < rows; r++) {
          const shrink = r * 0.06;
          const rowMesh = new THREE.Mesh(
            new THREE.BoxGeometry(p.w - shrink, rowH * 0.92, p.d - shrink),
            bagMat
          );
          rowMesh.position.y = rowH * (r + 0.5);
          rowMesh.castShadow = true;
          rowMesh.receiveShadow = true;
          group.add(rowMesh);
        }
        const cap = new THREE.Mesh(new THREE.BoxGeometry(p.w, 0.14, p.d), plankMat);
        cap.position.y = p.h - 0.07;
        cap.castShadow = true;
        cap.receiveShadow = true;
        group.add(cap);
        group.position.set(p.x, p.y, p.z);
        this.levelGroup.add(group);
        createdObj = group;
      } else if (p.kind === 'barricade') {
        const group = new THREE.Group();
        const steelMat = new THREE.MeshStandardMaterial({
          map: this.textures.metal,
          color: p.color ?? 0x6f7d58,
          roughness: 0.65,
          metalness: 0.4,
        });
        const body = new THREE.Mesh(new THREE.BoxGeometry(p.w, p.h, p.d), steelMat);
        body.position.y = p.h * 0.5;
        body.castShadow = true;
        body.receiveShadow = true;
        group.add(body);
        const stripe = new THREE.Mesh(new THREE.BoxGeometry(p.w + 0.06, 0.18, p.d + 0.06), craneYellowMat);
        stripe.position.y = p.h - 0.16;
        group.add(stripe);
        group.position.set(p.x, p.y, p.z);
        this.levelGroup.add(group);
        createdObj = group;
      } else if (p.kind === 'watchtower') {
        const group = new THREE.Group();
        const logMat = new THREE.MeshStandardMaterial({ color: 0x5c4028, roughness: 0.88 });
        const deck = new THREE.Mesh(new THREE.BoxGeometry(p.w, p.h, p.d), goalFloorMat);
        deck.position.y = p.h * 0.5;
        deck.castShadow = true;
        deck.receiveShadow = true;
        group.add(deck);
        const trim = new THREE.Mesh(new THREE.BoxGeometry(p.w + 0.16, 0.16, p.d + 0.16), goldTrimMat);
        trim.position.y = p.h - 0.04;
        group.add(trim);
        for (const sx of [-1, 1]) {
          for (const sz of [-1, 1]) {
            const leg = new THREE.Mesh(new THREE.BoxGeometry(0.42, p.y, 0.42), logMat);
            leg.position.set(sx * (p.w * 0.45), -p.y * 0.5, sz * (p.d * 0.42));
            leg.castShadow = true;
            group.add(leg);
          }
          const post = new THREE.Mesh(new THREE.BoxGeometry(0.28, 3.6, 0.28), logMat);
          post.position.set(sx * (p.w * 0.46), p.h + 1.8, -p.d * 0.42);
          group.add(post);
        }
        const canopy = new THREE.Mesh(new THREE.BoxGeometry(p.w + 0.6, 0.35, 1.4), craneYellowMat);
        canopy.position.set(0, p.h + 3.6, -p.d * 0.42);
        group.add(canopy);
        group.position.set(p.x, p.y, p.z);
        this.levelGroup.add(group);
        createdObj = group;
      } else if (p.kind === 'temple_block') {
        const group = new THREE.Group();
        const stoneMat = new THREE.MeshStandardMaterial({
          map: this.textures.templeStoneTile,
          color: 0xe3cca6,
          roughness: 0.86,
        });
        const body = new THREE.Mesh(new THREE.BoxGeometry(p.w, p.h, p.d), stoneMat);
        body.position.y = p.h * 0.5;
        body.castShadow = true;
        body.receiveShadow = true;
        group.add(body);
        const rune = new THREE.Mesh(
          new THREE.BoxGeometry(p.w + 0.08, 0.12, p.d + 0.08),
          new THREE.MeshBasicMaterial({ color: p.color ?? 0x3be8a0 })
        );
        rune.position.y = p.h - 0.14;
        group.add(rune);
        group.position.set(p.x, p.y, p.z);
        this.levelGroup.add(group);
        createdObj = group;
      } else if (p.kind === 'temple_pillar') {
        const group = new THREE.Group();
        const stoneMat = new THREE.MeshStandardMaterial({
          map: this.textures.templeStoneTile,
          color: 0xd9bf94,
          roughness: 0.86,
        });
        const rad = Math.min(p.w, p.d) * 0.42;
        const col = new THREE.Mesh(new THREE.CylinderGeometry(rad, rad * 1.06, p.h - 0.22, 8), stoneMat);
        col.position.y = (p.h - 0.22) * 0.5;
        col.castShadow = true;
        col.receiveShadow = true;
        group.add(col);
        const cap = new THREE.Mesh(new THREE.BoxGeometry(p.w, 0.22, p.d), stoneMat);
        cap.position.y = p.h - 0.11;
        cap.castShadow = true;
        cap.receiveShadow = true;
        group.add(cap);
        group.position.set(p.x, p.y, p.z);
        this.levelGroup.add(group);
        createdObj = group;
      } else if (p.kind === 'temple_altar') {
        const group = new THREE.Group();
        const stoneMat = new THREE.MeshStandardMaterial({
          map: this.textures.templeStoneTile,
          color: 0xebd3a4,
          roughness: 0.8,
        });
        const deck = new THREE.Mesh(new THREE.BoxGeometry(p.w, p.h, p.d), stoneMat);
        deck.position.y = p.h * 0.5;
        deck.castShadow = true;
        deck.receiveShadow = true;
        group.add(deck);
        const trim = new THREE.Mesh(new THREE.BoxGeometry(p.w + 0.18, 0.16, p.d + 0.18), goldTrimMat);
        trim.position.y = p.h - 0.04;
        group.add(trim);
        const gemMat = new THREE.MeshBasicMaterial({ color: 0x4bffb8 });
        for (const sx of [-1, 1]) {
          const obelisk = new THREE.Mesh(new THREE.BoxGeometry(0.55, 3.6, 0.55), stoneMat);
          obelisk.position.set(sx * (p.w * 0.44), p.h + 1.8, -p.d * 0.4);
          group.add(obelisk);
          const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.35, 0), gemMat);
          gem.position.set(sx * (p.w * 0.44), p.h + 3.9, -p.d * 0.4);
          group.add(gem);
        }
        group.position.set(p.x, p.y, p.z);
        this.levelGroup.add(group);
        createdObj = group;
      } else if (p.kind === 'ice_block') {
        const group = new THREE.Group();
        const iceMat = new THREE.MeshStandardMaterial({
          map: this.textures.iceFloorTile,
          color: 0xb8f0ff,
          emissive: 0x16558a,
          emissiveIntensity: 0.25,
          roughness: 0.22,
          metalness: 0.15,
        });
        const body = new THREE.Mesh(new THREE.BoxGeometry(p.w, p.h, p.d), iceMat);
        body.position.y = p.h * 0.5;
        body.castShadow = true;
        body.receiveShadow = true;
        group.add(body);
        const snowCap = new THREE.Mesh(
          new THREE.BoxGeometry(p.w + 0.06, 0.14, p.d + 0.06),
          new THREE.MeshStandardMaterial({ color: 0xeafaff, roughness: 0.65 })
        );
        snowCap.position.y = p.h - 0.05;
        group.add(snowCap);
        group.position.set(p.x, p.y, p.z);
        this.levelGroup.add(group);
        createdObj = group;
      } else if (p.kind === 'crystal_pillar') {
        const group = new THREE.Group();
        const cryMat = new THREE.MeshStandardMaterial({
          color: p.color ?? 0x6be8ff,
          emissive: 0x1a73b8,
          emissiveIntensity: 0.45,
          roughness: 0.18,
          metalness: 0.22,
        });
        const rad = Math.min(p.w, p.d) * 0.46;
        const body = new THREE.Mesh(new THREE.CylinderGeometry(rad, rad * 0.86, p.h - 0.16, 6), cryMat);
        body.position.y = (p.h - 0.16) * 0.5;
        body.castShadow = true;
        body.receiveShadow = true;
        group.add(body);
        const top = new THREE.Mesh(
          new THREE.BoxGeometry(p.w, 0.16, p.d),
          new THREE.MeshStandardMaterial({ color: 0xdff8ff, roughness: 0.35 })
        );
        top.position.y = p.h - 0.08;
        group.add(top);
        group.position.set(p.x, p.y, p.z);
        this.levelGroup.add(group);
        createdObj = group;
      } else if (p.kind === 'ice_bridge') {
        const group = new THREE.Group();
        const iceMat = new THREE.MeshStandardMaterial({
          map: this.textures.iceFloorTile,
          color: 0xc2f2ff,
          emissive: 0x186199,
          emissiveIntensity: 0.28,
          roughness: 0.25,
        });
        const deck = new THREE.Mesh(new THREE.BoxGeometry(p.w, p.h, p.d), iceMat);
        deck.position.y = p.h * 0.5;
        deck.castShadow = true;
        deck.receiveShadow = true;
        group.add(deck);
        const trim = new THREE.Mesh(
          new THREE.BoxGeometry(p.w + 0.12, 0.1, p.d + 0.12),
          new THREE.MeshBasicMaterial({ color: p.color ?? 0x73fff0 })
        );
        trim.position.y = p.h - 0.05;
        group.add(trim);
        group.position.set(p.x, p.y, p.z);
        this.levelGroup.add(group);
        createdObj = group;
      } else if (p.kind === 'bounce_pad') {
        const group = new THREE.Group();
        const theme = this.currentLevel.theme;
        const rad = Math.min(p.w, p.d) * 0.48;
        const glowHex =
          p.color ??
          (theme === 'volcano'
            ? 0xff7b24
            : theme === 'ice_cavern'
              ? 0x6be8ff
              : theme === 'ancient_temple'
                ? 0x3be8a0
                : theme === 'amusement_park'
                  ? 0xffd23f
                  : 0x4effc8);
        const padAccentHex =
          theme === 'amusement_park'
            ? 0xe63956
            : theme === 'volcano'
              ? 0x452b28
              : theme === 'ice_cavern'
                ? 0x8ce8ff
                : theme === 'ancient_temple'
                  ? 0xc9ab76
                  : theme === 'harbor'
                    ? 0xd6453a
                    : 0x363c4a;

        // Heavy base plate / tire rim
        const base = new THREE.Mesh(
          new THREE.CylinderGeometry(rad * 1.02, rad * 1.08, p.h * 0.34, 16),
          new THREE.MeshStandardMaterial({ color: padAccentHex, roughness: 0.72, metalness: 0.25 })
        );
        base.position.y = p.h * 0.17;
        base.castShadow = true;
        base.receiveShadow = true;
        group.add(base);

        // Coiled spring / steam chimney / frost core in the middle
        const coilMat = new THREE.MeshStandardMaterial({
          color: theme === 'volcano' || theme === 'ice_cavern' ? glowHex : 0xffc845,
          emissive: glowHex,
          emissiveIntensity: 0.45,
          roughness: 0.3,
          metalness: 0.55,
        });
        for (let c = 0; c < 3; c++) {
          const ring = new THREE.Mesh(
            new THREE.TorusGeometry(rad * 0.62, Math.max(0.055, p.h * 0.08), 8, 18),
            coilMat
          );
          ring.rotation.x = Math.PI / 2;
          ring.position.y = p.h * (0.36 + c * 0.18);
          group.add(ring);
        }

        // Bouncy top cushion / trampoline deck
        const topDeck = new THREE.Mesh(
          new THREE.CylinderGeometry(rad * 0.96, rad * 0.9, p.h * 0.24, 16),
          new THREE.MeshStandardMaterial({
            color: theme === 'amusement_park' ? 0xff4b6e : theme === 'harbor' ? 0xfff0d4 : padAccentHex,
            roughness: 0.45,
            metalness: 0.15,
          })
        );
        topDeck.position.y = p.h - p.h * 0.12;
        topDeck.castShadow = true;
        topDeck.receiveShadow = true;
        group.add(topDeck);

        // Bright unmistakable glowing bounce ring on top edge + center bullseye
        const glowRingMat = new THREE.MeshBasicMaterial({ color: glowHex });
        const topRim = new THREE.Mesh(new THREE.TorusGeometry(rad * 0.94, 0.065, 8, 20), glowRingMat);
        topRim.rotation.x = Math.PI / 2;
        topRim.position.y = p.h + 0.01;
        group.add(topRim);

        const bullseye = new THREE.Mesh(
          new THREE.CylinderGeometry(rad * 0.42, rad * 0.42, 0.04, 14),
          glowRingMat
        );
        bullseye.position.y = p.h + 0.01;
        group.add(bullseye);

        group.position.set(p.x, p.y, p.z);
        this.levelGroup.add(group);
        createdObj = group;
      } else if (p.kind === 'balance_beam') {
        const group = new THREE.Group();
        const theme = this.currentLevel.theme;
        const beamMat =
          theme === 'ancient_temple'
            ? new THREE.MeshStandardMaterial({ map: this.textures.templeStoneTile, color: 0xe3cca6, roughness: 0.85 })
            : theme === 'ice_cavern'
              ? new THREE.MeshStandardMaterial({
                  map: this.textures.iceFloorTile,
                  color: 0xbef2ff,
                  emissive: 0x165a8a,
                  emissiveIntensity: 0.28,
                  roughness: 0.24,
                })
              : theme === 'volcano'
                ? new THREE.MeshStandardMaterial({
                    map: this.textures.volcanoRockTile,
                    color: 0xb096a0,
                    emissive: 0x301208,
                    emissiveIntensity: 0.45,
                    roughness: 0.8,
                  })
                : theme === 'construction' || theme === 'subway'
                  ? new THREE.MeshStandardMaterial({
                      color: p.color ?? 0xe6a825,
                      roughness: 0.48,
                      metalness: 0.55,
                    })
                  : plankMat;

        const beam = new THREE.Mesh(new THREE.BoxGeometry(p.w, p.h, p.d), beamMat);
        beam.position.y = p.h * 0.5;
        beam.castShadow = true;
        beam.receiveShadow = true;
        group.add(beam);

        // Subtle contrasting end-cap brackets so the narrow beam reads clearly
        const isLongZ = p.d >= p.w;
        const capMat = theme === 'ice_cavern' ? new THREE.MeshBasicMaterial({ color: 0x73fff0 }) : ironMat;
        for (const end of [-0.46, 0.46]) {
          const cap = new THREE.Mesh(
            new THREE.BoxGeometry(isLongZ ? p.w + 0.1 : 0.22, p.h + 0.08, isLongZ ? 0.22 : p.d + 0.1),
            capMat
          );
          cap.position.set(isLongZ ? 0 : end * p.w, p.h * 0.5, isLongZ ? end * p.d : 0);
          group.add(cap);
        }

        // Support posts down to ground if close to ground
        if (p.y > 0.1 && p.y <= 2.4 && !p.move) {
          for (const end of [-0.42, 0.42]) {
            const post = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, p.y, 8), ironMat);
            post.position.set(isLongZ ? 0 : end * p.w, -p.y * 0.5, isLongZ ? end * p.d : 0);
            post.castShadow = true;
            group.add(post);
          }
        }

        group.position.set(p.x, p.y, p.z);
        this.levelGroup.add(group);
        createdObj = group;
      } else if (p.kind === 'steam_pipe') {
        const group = new THREE.Group();
        const theme = this.currentLevel.theme;
        const isLongZ = p.d >= p.w;
        const pipeLen = isLongZ ? p.d : p.w;
        const pipeRad = Math.min(p.h * 0.5, (isLongZ ? p.w : p.d) * 0.48);

        const pipeColor =
          p.color ??
          (theme === 'volcano'
            ? 0x5c3630
            : theme === 'ice_cavern'
              ? 0x7adcf5
              : theme === 'alley' || theme === 'market'
                ? 0xb86f42
                : 0x6f8296);
        const pipeMat = new THREE.MeshStandardMaterial({
          color: pipeColor,
          roughness: 0.42,
          metalness: 0.58,
        });
        const flangeMat = new THREE.MeshStandardMaterial({
          color: theme === 'volcano' ? 0xff7b24 : 0x3b4454,
          emissive: theme === 'volcano' ? 0x662208 : 0x000000,
          roughness: 0.5,
          metalness: 0.6,
        });

        const cyl = new THREE.Mesh(new THREE.CylinderGeometry(pipeRad, pipeRad, pipeLen, 14), pipeMat);
        if (isLongZ) {
          cyl.rotation.x = Math.PI / 2;
        } else {
          cyl.rotation.z = Math.PI / 2;
        }
        cyl.position.y = p.h * 0.5;
        cyl.castShadow = true;
        cyl.receiveShadow = true;
        group.add(cyl);

        // Flat subtle top catwalk grip strip so paws look grounded on the pipe
        const grip = new THREE.Mesh(
          new THREE.BoxGeometry(isLongZ ? pipeRad * 1.15 : pipeLen * 0.96, 0.06, isLongZ ? pipeLen * 0.96 : pipeRad * 1.15),
          ironMat
        );
        grip.position.y = p.h - 0.03;
        grip.receiveShadow = true;
        group.add(grip);

        // Bolted flange collars along the pipe
        const collarCount = Math.max(2, Math.floor(pipeLen / 2.2) + 1);
        for (let i = 0; i < collarCount; i++) {
          const t = collarCount === 1 ? 0 : i / (collarCount - 1) - 0.5;
          const collar = new THREE.Mesh(
            new THREE.CylinderGeometry(pipeRad * 1.18, pipeRad * 1.18, 0.18, 12),
            flangeMat
          );
          if (isLongZ) {
            collar.rotation.x = Math.PI / 2;
            collar.position.set(0, p.h * 0.5, t * (pipeLen - 0.4));
          } else {
            collar.rotation.z = Math.PI / 2;
            collar.position.set(t * (pipeLen - 0.4), p.h * 0.5, 0);
          }
          group.add(collar);
        }

        // Support stanchions to ground when elevated near floor
        if (p.y > 0.1 && p.y <= 2.6 && !p.move) {
          for (const end of [-0.4, 0.4]) {
            const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, p.y + p.h * 0.3, 8), ironMat);
            leg.position.set(isLongZ ? 0 : end * pipeLen, -p.y * 0.5 + p.h * 0.15, isLongZ ? end * pipeLen : 0);
            leg.castShadow = true;
            group.add(leg);
          }
        }

        group.position.set(p.x, p.y, p.z);
        this.levelGroup.add(group);
        createdObj = group;
      } else if (p.kind === 'awning') {
        const group = new THREE.Group();
        const fabricHex = p.color ?? 0xd9483b;
        const fabricMat = new THREE.MeshStandardMaterial({ color: fabricHex, roughness: 0.72 });
        const creamMat = new THREE.MeshStandardMaterial({ color: 0xfff2dc, roughness: 0.75 });

        const topH = Math.min(0.32, p.h);
        const canopy = new THREE.Mesh(new THREE.BoxGeometry(p.w, topH, p.d), fabricMat);
        canopy.position.y = p.h - topH * 0.5;
        canopy.castShadow = true;
        canopy.receiveShadow = true;
        group.add(canopy);

        // Crisp awning stripes
        const stripeCount = 3;
        for (let s = 0; s < stripeCount; s++) {
          const zOff = ((s + 0.5) / stripeCount - 0.5) * p.d * 0.78;
          const stripe = new THREE.Mesh(
            new THREE.BoxGeometry(p.w + 0.04, topH + 0.02, p.d * 0.15),
            creamMat
          );
          stripe.position.set(0, p.h - topH * 0.5, zOff);
          group.add(stripe);
        }

        // Decorative valance skirt along the front & side edges
        const skirt = new THREE.Mesh(new THREE.BoxGeometry(p.w + 0.06, 0.16, p.d + 0.06), fabricMat);
        skirt.position.y = p.h - topH - 0.06;
        group.add(skirt);

        // Wall-mount iron brackets underneath (or slender legs if resting on ground)
        if (p.y > 0.25) {
          const bracketSide = p.x >= 0 ? 1 : -1;
          for (const sz of [-0.36, 0.36]) {
            const strut = new THREE.Mesh(new THREE.BoxGeometry(p.w * 0.75, 0.08, 0.08), ironMat);
            strut.position.set(bracketSide * p.w * 0.12, p.h - topH - 0.22, sz * p.d);
            strut.rotation.z = bracketSide * 0.42;
            group.add(strut);
          }
        } else {
          const legH = Math.max(0.2, p.h - topH);
          for (const sx of [-0.42, 0.42]) {
            for (const sz of [-0.42, 0.42]) {
              const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, legH, 8), ironMat);
              post.position.set(sx * p.w, legH * 0.5, sz * p.d);
              post.castShadow = true;
              group.add(post);
            }
          }
        }

        group.position.set(p.x, p.y, p.z);
        this.levelGroup.add(group);
        createdObj = group;
      } else if (p.kind === 'stepping_pillar') {
        const group = new THREE.Group();
        const theme = this.currentLevel.theme;
        const rad = Math.min(p.w, p.d) * 0.46;
        const segments =
          theme === 'volcano' || theme === 'ice_cavern' ? 6 : theme === 'ancient_temple' ? 8 : 12;

        const bodyMat =
          theme === 'volcano'
            ? new THREE.MeshStandardMaterial({
                map: this.textures.volcanoRockTile,
                color: 0xa68c96,
                emissive: 0x331208,
                emissiveIntensity: 0.45,
                roughness: 0.82,
              })
            : theme === 'ice_cavern'
              ? new THREE.MeshStandardMaterial({
                  map: this.textures.iceFloorTile,
                  color: 0x99e8ff,
                  emissive: 0x165c94,
                  emissiveIntensity: 0.35,
                  roughness: 0.2,
                })
              : theme === 'ancient_temple'
                ? new THREE.MeshStandardMaterial({
                    map: this.textures.templeStoneTile,
                    color: 0xdec497,
                    roughness: 0.86,
                  })
                : theme === 'amusement_park'
                  ? new THREE.MeshStandardMaterial({ color: p.color ?? 0xff5277, roughness: 0.58 })
                  : theme === 'battlefield'
                    ? new THREE.MeshStandardMaterial({ color: 0x7a7d6d, roughness: 0.88 })
                    : new THREE.MeshStandardMaterial({
                        map: this.textures.brick,
                        color: 0xb87660,
                        roughness: 0.88,
                      });

        const capMat =
          theme === 'volcano'
            ? new THREE.MeshStandardMaterial({
                color: 0x5c3630,
                emissive: 0xff6a24,
                emissiveIntensity: 0.35,
                roughness: 0.7,
              })
            : theme === 'ice_cavern'
              ? new THREE.MeshStandardMaterial({ color: 0xe6fbff, roughness: 0.35 })
              : theme === 'amusement_park'
                ? goldTrimMat
                : new THREE.MeshStandardMaterial({ color: 0xb4bac8, roughness: 0.72 });

        const shaft = new THREE.Mesh(
          new THREE.CylinderGeometry(rad * 0.88, rad * 0.96, p.h - 0.18, segments),
          bodyMat
        );
        shaft.position.y = (p.h - 0.18) * 0.5;
        shaft.castShadow = true;
        shaft.receiveShadow = true;
        group.add(shaft);

        const cap = new THREE.Mesh(
          new THREE.CylinderGeometry(rad * 1.04, rad * 0.96, 0.18, segments),
          capMat
        );
        cap.position.y = p.h - 0.09;
        cap.castShadow = true;
        cap.receiveShadow = true;
        group.add(cap);

        group.position.set(p.x, p.y, p.z);
        this.levelGroup.add(group);
        createdObj = group;
      }

      // Visual cue for moving platforms: bright teal edge trim so players spot them instantly
      if (p.move && createdObj && createdObj instanceof THREE.Group) {
        const rail = new THREE.Mesh(
          new THREE.BoxGeometry(p.w + 0.14, 0.1, p.d + 0.14),
          movingRailMat
        );
        rail.position.y = p.h - 0.05;
        createdObj.add(rail);
      }

      this.runtimePlatforms.push({
        ...p,
        baseX: p.x,
        baseY: p.y,
        baseZ: p.z,
        dx: 0,
        dy: 0,
        dz: 0,
        meshObj: createdObj,
        meshYOffset,
        bounceAnim: 0,
      });
    }
  }

  private buildCat(catTemplate: THREE.Group): void {
    const root = new THREE.Group();
    const visual = new THREE.Group();
    const model = catTemplate.clone();
    model.scale.setScalar(1.05);

    // Clone materials per-name so cat skin swaps update cleanly without mutating the template
    const skinMaterials = new Map<string, THREE.MeshStandardMaterial>();
    model.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        const orig = mesh.material as THREE.MeshStandardMaterial;
        if (orig && orig.name) {
          let cloned = skinMaterials.get(orig.name);
          if (!cloned) {
            cloned = orig.clone();
            skinMaterials.set(orig.name, cloned);
          }
          mesh.material = cloned;
        }
      }
    });

    visual.add(model);
    root.add(visual);

    const headObj = model.getObjectByName('HeadPivot');

    // --- 3D Skin Accessories ---
    // 1. Tuxedo Crimson Bow Tie (at collar front)
    const bowtie = new THREE.Group();
    const bowMat = new THREE.MeshStandardMaterial({ color: 0xe6294c, roughness: 0.45 });
    const bowCenter = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.07, 0.06), bowMat);
    bowtie.add(bowCenter);
    const bowL = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.14, 4), bowMat);
    bowL.rotation.z = -Math.PI / 2;
    bowL.position.x = -0.09;
    bowtie.add(bowL);
    const bowR = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.14, 4), bowMat);
    bowR.rotation.z = Math.PI / 2;
    bowR.position.x = 0.09;
    bowtie.add(bowR);
    bowtie.position.set(0, 0.56, -0.34);
    bowtie.visible = false;
    visual.add(bowtie);

    // 2. Midnight Panther Glowing Cyan Moon Charm
    const moon_charm = new THREE.Group();
    const moonMat = new THREE.MeshBasicMaterial({ color: 0x38f2ff });
    const moonRing = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.022, 8, 16), moonMat);
    moon_charm.add(moonRing);
    moon_charm.position.set(0, 0.52, -0.35);
    moon_charm.visible = false;
    visual.add(moon_charm);

    // 3. Neon Alley Cat Glowing Cyber Visor (mounted on head if present)
    const neon_visor = new THREE.Group();
    const visorMat = new THREE.MeshBasicMaterial({
      color: 0x00e5ff,
      transparent: true,
      opacity: 0.78,
    });
    const visorBar = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.09, 0.14), visorMat);
    neon_visor.add(visorBar);
    neon_visor.visible = false;
    if (headObj) {
      neon_visor.position.set(0, 0.06, -0.17);
      headObj.add(neon_visor);
    } else {
      neon_visor.position.set(0, 0.74, -0.45);
      visual.add(neon_visor);
    }

    // 4. Golden Lucky Cat Bell & Floating Halo
    const lucky_bell = new THREE.Group();
    const goldBellMat = new THREE.MeshStandardMaterial({
      color: 0xffd740,
      emissive: 0xd99b16,
      emissiveIntensity: 0.45,
      metalness: 0.85,
      roughness: 0.2,
    });
    const bell = new THREE.Mesh(new THREE.SphereGeometry(0.075, 12, 12), goldBellMat);
    bell.position.set(0, 0.52, -0.36);
    lucky_bell.add(bell);
    const halo = new THREE.Mesh(
      new THREE.TorusGeometry(0.22, 0.028, 8, 20),
      new THREE.MeshBasicMaterial({ color: 0xffe46b })
    );
    halo.rotation.x = Math.PI / 2;
    halo.position.set(0, 1.06, -0.26);
    lucky_bell.add(halo);
    lucky_bell.visible = false;
    visual.add(lucky_bell);

    const pawsAura = new THREE.Mesh(
      new THREE.RingGeometry(0.32, 0.48, 24),
      new THREE.MeshBasicMaterial({
        color: 0x4ef0c8,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.72,
      })
    );
    pawsAura.rotation.x = -Math.PI / 2;
    pawsAura.position.y = 0.04;
    pawsAura.visible = false;
    root.add(pawsAura);

    const landingShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(1.05, 1.05),
      new THREE.MeshBasicMaterial({
        map: makeShadowDiscTexture(),
        transparent: true,
        depthWrite: false,
      })
    );
    landingShadow.rotation.x = -Math.PI / 2;
    this.scene.add(landingShadow);

    this.scene.add(root);

    // Cosmetic Fish Market Hats anchored snugly between the cat's ears
    const hatAnchor = new THREE.Group();
    if (headObj) {
      hatAnchor.position.set(0, 0.23, -0.05);
      headObj.add(hatAnchor);
    } else {
      hatAnchor.position.set(0, 0.79, -0.39);
      model.add(hatAnchor);
    }

    const hats: Record<string, THREE.Group> = {};

    // 1. Harbor Captain Cap (sailor_cap)
    const sailorCap = new THREE.Group();
    const sailorWhiteMat = new THREE.MeshStandardMaterial({ color: 0xf7f9fc, roughness: 0.5 });
    const sailorNavyMat = new THREE.MeshStandardMaterial({ color: 0x1a3566, roughness: 0.45 });
    const sailorGoldMat = new THREE.MeshStandardMaterial({
      color: 0xffd240,
      metalness: 0.6,
      roughness: 0.28,
    });
    const capBand = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.108, 0.045, 14), sailorNavyMat);
    capBand.position.y = 0.022;
    sailorCap.add(capBand);
    const capTop = new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.105, 0.068, 14), sailorWhiteMat);
    capTop.position.y = 0.072;
    sailorCap.add(capTop);
    const capVisor = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.018, 0.095), sailorNavyMat);
    capVisor.position.set(0, 0.012, -0.105);
    capVisor.rotation.x = 0.12;
    sailorCap.add(capVisor);
    const capBadge = new THREE.Mesh(new THREE.OctahedronGeometry(0.024, 0), sailorGoldMat);
    capBadge.position.set(0, 0.055, -0.115);
    sailorCap.add(capBadge);
    sailorCap.visible = false;
    hatAnchor.add(sailorCap);
    hats.sailor_cap = sailorCap;

    // 2. Cozy Fish Beanie (fish_beanie)
    const fishBeanie = new THREE.Group();
    const beanieMat = new THREE.MeshStandardMaterial({ color: 0xeb6344, roughness: 0.85 });
    const beanieCuffMat = new THREE.MeshStandardMaterial({ color: 0xffdf80, roughness: 0.82 });
    const beaniePomMat = new THREE.MeshStandardMaterial({ color: 0x4be8be, roughness: 0.72 });
    const beanieDome = new THREE.Mesh(
      new THREE.SphereGeometry(0.118, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.62),
      beanieMat
    );
    beanieDome.position.y = 0.015;
    fishBeanie.add(beanieDome);
    const beanieCuff = new THREE.Mesh(new THREE.TorusGeometry(0.108, 0.024, 8, 16), beanieCuffMat);
    beanieCuff.rotation.x = Math.PI / 2;
    beanieCuff.position.y = 0.018;
    fishBeanie.add(beanieCuff);
    const beaniePom = new THREE.Mesh(new THREE.SphereGeometry(0.042, 10, 8), beaniePomMat);
    beaniePom.position.set(0, 0.145, 0.01);
    fishBeanie.add(beaniePom);
    fishBeanie.visible = false;
    hatAnchor.add(fishBeanie);
    hats.fish_beanie = fishBeanie;

    // 3. Sushi Chef Toque (chef_toque)
    const chefToque = new THREE.Group();
    const chefWhiteMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.65 });
    const chefBandMat = new THREE.MeshStandardMaterial({ color: 0xd93838, roughness: 0.55 });
    const toqueBase = new THREE.Mesh(new THREE.CylinderGeometry(0.098, 0.102, 0.075, 14), chefWhiteMat);
    toqueBase.position.y = 0.038;
    chefToque.add(toqueBase);
    const toqueRibbon = new THREE.Mesh(new THREE.CylinderGeometry(0.104, 0.104, 0.022, 14), chefBandMat);
    toqueRibbon.position.y = 0.02;
    chefToque.add(toqueRibbon);
    const puffOffsets: Array<[number, number, number, number]> = [
      [0, 0.125, 0, 0.078],
      [-0.06, 0.11, -0.02, 0.062],
      [0.06, 0.11, -0.02, 0.062],
      [0, 0.11, 0.055, 0.062],
      [0, 0.11, -0.055, 0.062],
    ];
    for (const [px, py, pz, r] of puffOffsets) {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), chefWhiteMat);
      puff.position.set(px, py, pz);
      chefToque.add(puff);
    }
    chefToque.visible = false;
    hatAnchor.add(chefToque);
    hats.chef_toque = chefToque;

    // 4. Alley Wizard Hat (wizard_hat)
    const wizardHat = new THREE.Group();
    const wizClothMat = new THREE.MeshStandardMaterial({ color: 0x35266e, roughness: 0.65 });
    const wizGoldMat = new THREE.MeshStandardMaterial({
      color: 0xffcf40,
      emissive: 0x805500,
      emissiveIntensity: 0.45,
      roughness: 0.35,
    });
    const wizBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.185, 0.195, 0.018, 16), wizClothMat);
    wizBrim.position.y = 0.012;
    wizardHat.add(wizBrim);
    const wizBand = new THREE.Mesh(new THREE.CylinderGeometry(0.102, 0.112, 0.032, 14), wizGoldMat);
    wizBand.position.y = 0.035;
    wizardHat.add(wizBand);
    const wizCone = new THREE.Mesh(new THREE.ConeGeometry(0.105, 0.25, 14), wizClothMat);
    wizCone.position.set(0, 0.155, 0.015);
    wizCone.rotation.x = 0.18;
    wizardHat.add(wizCone);
    const wizStar = new THREE.Mesh(new THREE.OctahedronGeometry(0.024, 0), wizGoldMat);
    wizStar.position.set(0, 0.085, -0.085);
    wizardHat.add(wizStar);
    wizardHat.visible = false;
    hatAnchor.add(wizardHat);
    hats.wizard_hat = wizardHat;

    // 5. Alley King Crown (golden_crown)
    const goldenCrown = new THREE.Group();
    const crownGoldMat = new THREE.MeshStandardMaterial({
      color: 0xffd23f,
      metalness: 0.65,
      roughness: 0.22,
      emissive: 0x704800,
      emissiveIntensity: 0.28,
    });
    const crownRubyMat = new THREE.MeshStandardMaterial({
      color: 0xff3048,
      emissive: 0x991022,
      emissiveIntensity: 0.55,
      roughness: 0.2,
    });
    const crownEmeraldMat = new THREE.MeshStandardMaterial({
      color: 0x3ef0b8,
      emissive: 0x107a58,
      emissiveIntensity: 0.55,
      roughness: 0.2,
    });
    const kingBand = new THREE.Mesh(new THREE.CylinderGeometry(0.102, 0.095, 0.062, 10), crownGoldMat);
    kingBand.position.y = 0.032;
    goldenCrown.add(kingBand);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.082, 4), crownGoldMat);
      spike.position.set(Math.sin(a) * 0.088, 0.092, -Math.cos(a) * 0.088);
      goldenCrown.add(spike);
    }
    const frontRuby = new THREE.Mesh(new THREE.OctahedronGeometry(0.025, 0), crownRubyMat);
    frontRuby.position.set(0, 0.035, -0.105);
    goldenCrown.add(frontRuby);
    for (const side of [-1, 1]) {
      const sideGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.019, 0), crownEmeraldMat);
      sideGem.position.set(side * 0.095, 0.035, -0.04);
      goldenCrown.add(sideGem);
    }
    goldenCrown.visible = false;
    hatAnchor.add(goldenCrown);
    hats.golden_crown = goldenCrown;

    // 6. Alley Corsair Tricorne Hat (pirate_tricorn)
    const pirateTricorn = new THREE.Group();
    const pirNavyMat = new THREE.MeshStandardMaterial({ color: 0x202845, roughness: 0.65 });
    const pirGoldMat = new THREE.MeshStandardMaterial({
      color: 0xffcf40,
      metalness: 0.55,
      roughness: 0.3,
    });
    const pirPlumeMat = new THREE.MeshStandardMaterial({
      color: 0xff3b58,
      emissive: 0x6e1220,
      emissiveIntensity: 0.3,
      roughness: 0.55,
    });
    const pirBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.19, 0.022, 3), pirNavyMat);
    pirBrim.position.y = 0.025;
    pirBrim.rotation.y = Math.PI;
    pirateTricorn.add(pirBrim);
    const pirCrown = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.115, 0.095, 10), pirNavyMat);
    pirCrown.position.y = 0.068;
    pirateTricorn.add(pirCrown);
    const pirTrim = new THREE.Mesh(new THREE.TorusGeometry(0.105, 0.015, 6, 12), pirGoldMat);
    pirTrim.rotation.x = Math.PI / 2;
    pirTrim.position.y = 0.042;
    pirateTricorn.add(pirTrim);
    const pirFeather = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.16, 6), pirPlumeMat);
    pirFeather.position.set(0.095, 0.115, 0.02);
    pirFeather.rotation.z = -0.55;
    pirateTricorn.add(pirFeather);
    pirateTricorn.visible = false;
    hatAnchor.add(pirateTricorn);
    hats.pirate_tricorn = pirateTricorn;

    // 7. Neon Beats Cyber Headphones (cyber_headphones)
    const cyberHeadphones = new THREE.Group();
    const hpFrameMat = new THREE.MeshStandardMaterial({ color: 0x1b2238, metalness: 0.45, roughness: 0.35 });
    const hpCyanMat = new THREE.MeshStandardMaterial({
      color: 0x00f0ff,
      emissive: 0x00c8e8,
      emissiveIntensity: 0.9,
      roughness: 0.2,
    });
    const hpPinkMat = new THREE.MeshStandardMaterial({
      color: 0xff3ea5,
      emissive: 0xd91c80,
      emissiveIntensity: 0.85,
      roughness: 0.2,
    });
    const hpBand = new THREE.Mesh(new THREE.TorusGeometry(0.135, 0.018, 8, 18, Math.PI), hpFrameMat);
    hpBand.position.y = -0.015;
    cyberHeadphones.add(hpBand);
    for (const side of [-1, 1]) {
      const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.036, 12), hpFrameMat);
      cup.rotation.z = Math.PI / 2;
      cup.position.set(side * 0.145, -0.035, 0);
      cyberHeadphones.add(cup);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.042, 0.01, 6, 14), hpCyanMat);
      ring.rotation.y = Math.PI / 2;
      ring.position.set(side * 0.164, -0.035, 0);
      cyberHeadphones.add(ring);
      const earGlow = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.068, 4), hpPinkMat);
      earGlow.position.set(side * 0.078, 0.135, 0);
      earGlow.rotation.z = -side * 0.25;
      cyberHeadphones.add(earGlow);
    }
    cyberHeadphones.visible = false;
    hatAnchor.add(cyberHeadphones);
    hats.cyber_headphones = cyberHeadphones;

    // 8. Shogun Samurai Kabuto (samurai_kabuto)
    const samuraiKabuto = new THREE.Group();
    const kabutoRedMat = new THREE.MeshStandardMaterial({ color: 0xb82534, metalness: 0.35, roughness: 0.38 });
    const kabutoDarkMat = new THREE.MeshStandardMaterial({ color: 0x222638, metalness: 0.45, roughness: 0.4 });
    const kabutoGoldMat = new THREE.MeshStandardMaterial({
      color: 0xffd240,
      metalness: 0.7,
      roughness: 0.22,
      emissive: 0x6b4500,
      emissiveIntensity: 0.25,
    });
    const kabutoDome = new THREE.Mesh(
      new THREE.SphereGeometry(0.125, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.58),
      kabutoRedMat
    );
    kabutoDome.position.y = 0.01;
    samuraiKabuto.add(kabutoDome);
    const kabutoNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.128, 0.165, 0.055, 14, 1, true), kabutoDarkMat);
    kabutoNeck.position.set(0, -0.005, 0.02);
    samuraiKabuto.add(kabutoNeck);
    const kabutoCrest = new THREE.Mesh(new THREE.TorusGeometry(0.082, 0.014, 6, 16, Math.PI * 1.15), kabutoGoldMat);
    kabutoCrest.position.set(0, 0.145, -0.095);
    kabutoCrest.rotation.z = Math.PI * 0.92;
    samuraiKabuto.add(kabutoCrest);
    const kabutoGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.022, 0), kabutoGoldMat);
    kabutoGem.position.set(0, 0.085, -0.118);
    samuraiKabuto.add(kabutoGem);
    samuraiKabuto.visible = false;
    hatAnchor.add(samuraiKabuto);
    hats.samurai_kabuto = samuraiKabuto;

    // 9. Starlight Celestial Halo (celestial_halo)
    const celestialHalo = new THREE.Group();
    const haloGoldMat = new THREE.MeshStandardMaterial({
      color: 0xffe878,
      emissive: 0xffc830,
      emissiveIntensity: 1.1,
      roughness: 0.15,
      metalness: 0.4,
    });
    const haloCyanMat = new THREE.MeshStandardMaterial({
      color: 0x70f5ff,
      emissive: 0x38d8ff,
      emissiveIntensity: 1.2,
      roughness: 0.15,
    });
    const mainRing = new THREE.Mesh(new THREE.TorusGeometry(0.155, 0.017, 10, 24), haloGoldMat);
    mainRing.rotation.x = Math.PI / 2;
    mainRing.position.y = 0.15;
    celestialHalo.add(mainRing);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      const star = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.024, 0),
        i % 2 === 0 ? haloCyanMat : haloGoldMat
      );
      star.position.set(Math.cos(a) * 0.19, 0.155 + (i % 2 === 0 ? 0.02 : -0.015), Math.sin(a) * 0.19);
      celestialHalo.add(star);
    }
    celestialHalo.visible = false;
    hatAnchor.add(celestialHalo);
    hats.celestial_halo = celestialHalo;

    this.cat = {
      root,
      visual,
      head: headObj,
      tail: model.getObjectByName('TailPivot'),
      legFL: model.getObjectByName('LegFL'),
      legFR: model.getObjectByName('LegFR'),
      legBL: model.getObjectByName('LegBL'),
      legBR: model.getObjectByName('LegBR'),
      pawsAura,
      landingShadow,
      skinMaterials,
      accessories: {
        bowtie,
        moon_charm,
        neon_visor,
        lucky_bell,
      },
      hats,
    };
  }

  public applyCatHat(hatId: string): void {
    if (!this.cat) return;
    for (const [id, group] of Object.entries(this.cat.hats)) {
      group.visible = id === hatId;
    }
  }

  public applyCatSkin(skinId: string): void {
    if (!this.cat) return;
    const skin = getSkinById(skinId);
    const mats = this.cat.skinMaterials;

    const setMat = (name: string, hex: number, metalness?: number, roughness?: number, emissiveHex?: number) => {
      const m = mats.get(name);
      if (!m) return;
      m.color.setHex(hex);
      if (metalness !== undefined) m.metalness = metalness;
      if (roughness !== undefined) m.roughness = roughness;
      if (emissiveHex !== undefined) {
        m.emissive.setHex(emissiveHex);
      }
      m.needsUpdate = true;
    };

    setMat('CatFur', skin.furHex, skin.metalness, skin.roughness);
    setMat('CatStripe', skin.stripeHex, skin.metalness * 0.85, Math.min(1, skin.roughness + 0.05));
    setMat('CatBelly', skin.bellyHex, skin.metalness * 0.5, skin.roughness);
    setMat('CatEarIn', skin.earInHex, 0.0, 0.7);
    setMat('CatEye', skin.eyeHex, 0.0, 0.18, skin.eyeEmissiveHex);
    setMat('CatNose', skin.noseHex, 0.0, 0.5);
    setMat('CatCollar', skin.collarHex, 0.15, 0.42);

    this.cat.accessories.bowtie.visible = skin.accessory === 'bowtie';
    this.cat.accessories.moon_charm.visible = skin.accessory === 'moon_charm';
    this.cat.accessories.neon_visor.visible = skin.accessory === 'neon_visor';
    this.cat.accessories.lucky_bell.visible = skin.accessory === 'lucky_bell';
  }

  private buildDogs(patrols: DogPatrolDef[]): void {
    for (const def of patrols) {
      const root = new THREE.Group();
      const visual = new THREE.Group();
      const model = this.models.dog.clone();
      model.scale.setScalar(1.08);
      visual.add(model);
      root.add(visual);

      const alertMat = new THREE.SpriteMaterial({
        map: this.exclTex,
        transparent: true,
        depthTest: false,
      });
      const alertSprite = new THREE.Sprite(alertMat);
      alertSprite.position.set(0, 1.95, 0);
      alertSprite.scale.set(0.95, 0.95, 1);
      alertSprite.visible = false;
      alertSprite.renderOrder = 20;
      root.add(alertSprite);

      const senseRing = new THREE.Mesh(
        new THREE.RingGeometry(0.95, 1.12, 28),
        new THREE.MeshBasicMaterial({
          color: 0xffa64d,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.35,
        })
      );
      senseRing.rotation.x = -Math.PI / 2;
      senseRing.position.y = 0.03;
      root.add(senseRing);

      const startWp = def.waypoints[0];
      root.position.set(startWp.x, 0, startWp.z);
      this.levelGroup.add(root);

      this.dogs.push({
        def,
        root,
        visual,
        head: model.getObjectByName('HeadPivot'),
        tail: model.getObjectByName('TailPivot'),
        legFL: model.getObjectByName('LegFL'),
        legFR: model.getObjectByName('LegFR'),
        legBL: model.getObjectByName('LegBL'),
        legBR: model.getObjectByName('LegBR'),
        alertSprite,
        senseRing,
        state: 'patrol',
        waypointIndex: 1 % def.waypoints.length,
        x: startWp.x,
        z: startWp.z,
        yaw: 0,
        alertTimer: 0,
        chaseGiveUpTimer: 0,
        animPhase: Math.random() * Math.PI * 2,
        lastKnownX: startWp.x,
        lastKnownZ: startWp.z,
      });
    }
  }

  private buildFishBones(boneDefs: LevelDef['fishBones']): void {
    for (let i = 0; i < boneDefs.length; i++) {
      const def = boneDefs[i];
      const group = new THREE.Group();
      const model = this.models.fishBone.clone();
      model.scale.setScalar(1.05);
      group.add(model);

      const halo = new THREE.Mesh(
        new THREE.RingGeometry(0.28, 0.42, 16),
        new THREE.MeshBasicMaterial({
          color: 0xffe066,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.45,
        })
      );
      halo.rotation.x = -Math.PI / 2;
      halo.position.y = -0.18;
      group.add(halo);

      group.position.set(def.x, def.y, def.z);
      this.levelGroup.add(group);

      this.bones.push({
        id: def.id,
        mesh: group,
        baseY: def.y,
        x: def.x,
        z: def.z,
        origX: def.x,
        origY: def.y,
        origZ: def.z,
        collected: false,
        phase: i * 0.7,
      });
    }
  }

  private buildPaddedPawsPickup(pos: { x: number; y: number; z: number }): void {
    const group = new THREE.Group();
    const model = this.models.paddedPaws.clone();
    model.scale.setScalar(1.15);
    group.add(model);

    const pt = new THREE.PointLight(0x4ef0c8, 10, 7, 1.6);
    pt.position.set(0, 0.6, 0);
    group.add(pt);

    group.position.set(pos.x, pos.y, pos.z);
    this.levelGroup.add(group);
    this.paddedPawsPickup = group;
  }

  private buildGoalBucket(pos: { x: number; y: number; z: number }): void {
    const group = new THREE.Group();
    const model = this.models.fishBucket.clone();
    model.scale.setScalar(1.35);
    group.add(model);

    const light = new THREE.PointLight(0xffd266, 30, 18, 1.4);
    light.position.set(0, 2.2, 0.8);
    group.add(light);

    const beacon = new THREE.Mesh(
      new THREE.CylinderGeometry(0.55, 0.95, 5.5, 16, 1, true),
      new THREE.MeshBasicMaterial({
        color: 0xffdc70,
        transparent: true,
        opacity: 0.16,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    beacon.position.set(0, 2.75, 0);
    group.add(beacon);
    this.goalBeacon = beacon;

    group.position.set(pos.x, pos.y, pos.z);
    this.levelGroup.add(group);
    this.goalBucket = group;
  }

  private getTrailPawColor(trailId: string, elapsed: number): number {
    if (trailId === 'glowing_paws') {
      return Math.sin(elapsed * 4.5) > 0 ? 0xffe46b : 0x5effd8;
    }
    if (trailId === 'golden_sparkles') {
      return Math.random() < 0.3 ? 0xfff4b8 : 0xffd23f;
    }
    if (trailId === 'mint_ribbon') {
      return Math.random() < 0.4 ? 0x38d8ff : 0x4bffcb;
    }
    if (trailId === 'starlight_paws') {
      const palette = [0x6bb8ff, 0xd8f3ff, 0xa88aff];
      return palette[Math.floor(Math.random() * palette.length)];
    }
    if (trailId === 'ember_blaze') {
      const palette = [0xff6b2b, 0xffbf38, 0xff3b3b];
      return palette[Math.floor(Math.random() * palette.length)];
    }
    if (trailId === 'sakura_bloom') {
      const palette = [0xff7eb8, 0xffd1e6, 0xff4f94];
      return palette[Math.floor(Math.random() * palette.length)];
    }
    if (trailId === 'rainbow_paw') {
      const palette = [0xff5978, 0xffd447, 0x4be8be, 0x5cb8ff, 0xc97aff];
      return palette[Math.floor((elapsed * 6.5) % palette.length)];
    }
    if (trailId === 'aurora_frost') {
      const palette = [0x5ef2ff, 0x7cffcb, 0xb088ff];
      return palette[Math.floor((elapsed * 5.0 + Math.random()) % palette.length)];
    }
    if (trailId === 'celestial_comet') {
      const palette = [0xffe466, 0xff52b8, 0x4beeff, 0xffffff];
      return palette[Math.floor((elapsed * 8.0 + Math.random()) % palette.length)];
    }
    return 0xffe46b;
  }

  public spawnPawPrint(
    x: number,
    y: number,
    z: number,
    yaw: number,
    trailId: string,
    side: -1 | 1,
    elapsed: number,
    scaleMult = 1.0
  ): void {
    if (trailId === 'none') return;

    // Cap active paw prints cleanly so frame rate stays silky on mobile & desktop
    const maxPawPrints = this.mobileMode ? 18 : 44;
    while (this.pawPrints.length >= maxPawPrints) {
      const oldest = this.pawPrints.shift();
      if (oldest) {
        this.scene.remove(oldest.mesh);
        oldest.mat.dispose();
      }
    }

    const colorHex = this.getTrailPawColor(trailId, elapsed);
    const mat = new THREE.MeshBasicMaterial({
      map: this.pawPrintTex,
      color: colorHex,
      transparent: true,
      opacity: 0.98,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    });
    const mesh = new THREE.Mesh(this.pawPrintGeo, mat);
    // Offset slightly left/right for alternating paws perpendicular to heading
    const rightX = Math.cos(yaw) * side * 0.17;
    const rightZ = -Math.sin(yaw) * side * 0.17;
    mesh.position.set(x + rightX, y + 0.036, z + rightZ);
    mesh.rotation.order = 'YXZ';
    mesh.rotation.set(-Math.PI / 2, yaw, 0);

    const baseScale = (0.94 + Math.random() * 0.14) * scaleMult;
    mesh.scale.setScalar(baseScale * 0.65);
    mesh.renderOrder = 6;
    this.scene.add(mesh);

    this.pawPrints.push({
      mesh,
      mat,
      life: 0,
      maxLife: this.mobileMode ? 1.55 + Math.random() * 0.3 : 2.0 + Math.random() * 0.4,
      baseScale,
      peakOpacity: 0.98,
    });
  }

  public spawnLeapSparkles(
    x: number,
    y: number,
    z: number,
    trailId: string,
    elapsed: number,
    count = 8
  ): void {
    if (trailId === 'none') return;
    const maxParticles = this.mobileMode ? 70 : 175;
    const effectiveCount = this.mobileMode ? Math.max(3, Math.round(count * 0.5)) : count;
    for (let i = 0; i < effectiveCount; i++) {
      if (this.particles.length >= maxParticles) break;
      const angle = (i / effectiveCount) * Math.PI * 2 + Math.random() * 0.45;
      const speed = 1.1 + Math.random() * 1.9;
      this.spawnTrailParticle(
        x + Math.cos(angle) * 0.22,
        y + 0.06,
        z + Math.sin(angle) * 0.22,
        trailId,
        true,
        elapsed,
        Math.cos(angle) * speed,
        1.25 + Math.random() * 1.45,
        Math.sin(angle) * speed
      );
    }
  }

  public spawnTrailParticle(
    x: number,
    y: number,
    z: number,
    trailId: string,
    isAirborne: boolean,
    elapsed: number,
    customVx?: number,
    customVy?: number,
    customVz?: number
  ): void {
    const maxParticles = this.mobileMode ? 70 : 175;
    if (trailId === 'none' || this.particles.length >= maxParticles) return;

    let geo: THREE.BufferGeometry = this.sparkGeo;
    let mat: THREE.MeshBasicMaterial = this.goldSparkMat;
    let gravity = 0.6;
    let vy = isAirborne ? 0.55 : 0.95;
    let baseScale = isAirborne ? 1.12 : 0.88;
    let maxLife = 0.46 + Math.random() * 0.24;

    if (trailId === 'glowing_paws') {
      geo = Math.random() < 0.72 ? this.sparkGeo : this.trailOrbGeo;
      const r = Math.random();
      mat = r < 0.45 ? this.goldSparkMat : r < 0.8 ? this.mintSparkMat : this.confettiMats[6];
      gravity = 0.35;
      vy = isAirborne ? 0.6 : 0.88;
      baseScale = isAirborne ? 1.05 : 0.82;
      maxLife = 0.48 + Math.random() * 0.22;
    } else if (trailId === 'golden_sparkles') {
      geo = this.sparkGeo;
      mat = Math.random() < 0.28 ? this.confettiMats[6] : this.goldSparkMat;
      gravity = 0.85;
    } else if (trailId === 'mint_ribbon') {
      geo = Math.random() < 0.55 ? this.trailOrbGeo : this.sparkGeo;
      mat = Math.random() < 0.35 ? this.confettiMats[3] : this.mintSparkMat;
      gravity = -0.35;
      vy = 0.58;
      baseScale = isAirborne ? 1.25 : 0.95;
      maxLife = 0.52 + Math.random() * 0.2;
    } else if (trailId === 'starlight_paws') {
      geo = this.sparkGeo;
      mat = this.starlightMats[Math.floor(Math.random() * this.starlightMats.length)];
      gravity = 0.15;
      vy = 0.72;
      baseScale = isAirborne ? 1.2 : 0.92;
      maxLife = 0.56 + Math.random() * 0.24;
    } else if (trailId === 'ember_blaze') {
      geo = Math.random() < 0.5 ? this.sparkGeo : this.trailOrbGeo;
      mat = this.emberMats[Math.floor(Math.random() * this.emberMats.length)];
      gravity = -1.6;
      vy = 1.1 + Math.random() * 0.6;
      baseScale = isAirborne ? 1.15 : 0.9;
      maxLife = 0.48 + Math.random() * 0.24;
    } else if (trailId === 'sakura_bloom') {
      geo = Math.random() < 0.6 ? this.sparkGeo : this.confettiGeo;
      mat = this.sakuraMats[Math.floor(Math.random() * this.sakuraMats.length)];
      gravity = 0.22;
      vy = 0.68;
      baseScale = isAirborne ? 1.15 : 0.88;
      maxLife = 0.6 + Math.random() * 0.24;
    } else if (trailId === 'rainbow_paw') {
      geo = this.sparkGeo;
      const idx = Math.floor((elapsed * 9 + Math.random() * 1.2) % 6);
      mat = this.confettiMats[idx];
      gravity = 0.25;
      vy = 0.65;
      baseScale = isAirborne ? 1.25 : 0.95;
      maxLife = 0.56 + Math.random() * 0.22;
    } else if (trailId === 'aurora_frost') {
      geo = Math.random() < 0.65 ? this.sparkGeo : this.trailOrbGeo;
      mat = this.auroraMats[Math.floor(Math.random() * this.auroraMats.length)];
      gravity = -0.45;
      vy = 0.7;
      baseScale = isAirborne ? 1.22 : 0.94;
      maxLife = 0.58 + Math.random() * 0.24;
    } else if (trailId === 'celestial_comet') {
      geo = this.sparkGeo;
      mat = this.celestialMats[Math.floor((elapsed * 10 + Math.random() * 2) % this.celestialMats.length)];
      gravity = -0.2;
      vy = 0.85;
      baseScale = isAirborne ? 1.32 : 1.02;
      maxLife = 0.62 + Math.random() * 0.25;
    } else {
      return;
    }

    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(
      x + (Math.random() - 0.5) * 0.28,
      y + 0.14 + Math.random() * 0.18,
      z + (Math.random() - 0.5) * 0.28
    );
    mesh.scale.setScalar(baseScale);
    this.scene.add(mesh);
    this.particles.push({
      mesh,
      vx: customVx ?? (Math.random() - 0.5) * 0.85,
      vy: customVy ?? vy,
      vz: customVz ?? (Math.random() - 0.5) * 0.85,
      life: 0,
      maxLife,
      gravity,
      baseScale,
      spinSpeed: 8.5,
      flutter: trailId === 'sakura_bloom' ? Math.random() * Math.PI * 2 : undefined,
    });
  }

  public spawnGoldenSparkles(x: number, y: number, z: number, count = 20): void {
    const maxParticles = this.mobileMode ? 70 : 175;
    const effectiveCount = this.mobileMode ? Math.max(6, Math.round(count * 0.5)) : count;
    for (let i = 0; i < effectiveCount; i++) {
      if (this.particles.length >= maxParticles) break;
      const mesh = new THREE.Mesh(this.sparkGeo, this.goldSparkMat);
      mesh.position.set(x, y, z);
      const angle = Math.random() * Math.PI * 2;
      const speed = 1.8 + Math.random() * 3.4;
      const vy = 2.6 + Math.random() * 3.5;
      this.scene.add(mesh);
      this.particles.push({
        mesh,
        vx: Math.cos(angle) * speed,
        vy,
        vz: Math.sin(angle) * speed,
        life: 0,
        maxLife: 0.55 + Math.random() * 0.35,
      });
    }
  }

  public spawnVictoryCelebration(x: number, y: number, z: number, intensity = 1.0): void {
    const maxParticles = this.mobileMode ? 90 : 210;
    const mobileScale = this.mobileMode ? 0.52 : 1.0;
    // 1. Bright golden star fountain bursting out of the fish bucket
    const starCount = Math.round(30 * intensity * mobileScale);
    for (let i = 0; i < starCount; i++) {
      if (this.particles.length >= maxParticles) break;
      const isWhiteGold = i % 4 === 0;
      const mesh = new THREE.Mesh(
        this.sparkGeo,
        isWhiteGold ? this.confettiMats[6] : this.goldSparkMat
      );
      const baseScale = 1.15 + Math.random() * 0.85;
      mesh.scale.setScalar(baseScale);
      mesh.position.set(
        x + (Math.random() - 0.5) * 0.6,
        y + 0.5 + Math.random() * 0.4,
        z + (Math.random() - 0.5) * 0.6
      );
      const angle = Math.random() * Math.PI * 2;
      const speed = 1.8 + Math.random() * 4.4;
      const vy = 4.2 + Math.random() * 4.6;
      this.scene.add(mesh);
      this.particles.push({
        mesh,
        vx: Math.cos(angle) * speed,
        vy,
        vz: Math.sin(angle) * speed,
        life: 0,
        maxLife: 1.05 + Math.random() * 0.65,
        gravity: 6.2,
        baseScale,
        spinSpeed: 10,
      });
    }

    // 2. Colorful tumbling confetti ribbons fluttering outward & downward
    const confettiCount = Math.round(42 * intensity * mobileScale);
    for (let i = 0; i < confettiCount; i++) {
      if (this.particles.length >= maxParticles) break;
      const mat = this.confettiMats[i % this.confettiMats.length];
      const mesh = new THREE.Mesh(this.confettiGeo, mat);
      const baseScale = 0.9 + Math.random() * 0.7;
      mesh.scale.setScalar(baseScale);
      mesh.position.set(
        x + (Math.random() - 0.5) * 0.9,
        y + 0.8 + Math.random() * 0.6,
        z + (Math.random() - 0.5) * 0.9
      );
      mesh.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI);
      const angle = Math.random() * Math.PI * 2;
      const speed = 1.4 + Math.random() * 3.8;
      const vy = 3.4 + Math.random() * 4.2;
      this.scene.add(mesh);
      this.particles.push({
        mesh,
        vx: Math.cos(angle) * speed,
        vy,
        vz: Math.sin(angle) * speed,
        life: 0,
        maxLife: 1.45 + Math.random() * 0.85,
        gravity: 3.1,
        flutter: 2.2 + Math.random() * 2.0,
        baseScale,
        spinSpeed: 11,
      });
    }

    // 3. Expanding golden celebration halo ring
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.75, 1.0, 32),
      new THREE.MeshBasicMaterial({
        color: 0xffdf59,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.9,
        depthWrite: false,
      })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(x, y + 0.14, z);
    ring.scale.setScalar(0.35);
    this.scene.add(ring);
    this.noiseRings.push({
      mesh: ring,
      life: 0,
      maxLife: 0.75,
      maxRadius: 4.8,
    });
  }

  public spawnBounceBurst(x: number, y: number, z: number, colorHex = 0x4effc8): void {
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.72, 1.0, 24),
      new THREE.MeshBasicMaterial({
        color: colorHex,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.85,
        depthWrite: false,
      })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(x, y + 0.08, z);
    ring.scale.setScalar(0.3);
    this.scene.add(ring);
    this.noiseRings.push({
      mesh: ring,
      life: 0,
      maxLife: 0.42,
      maxRadius: 2.4,
    });

    const maxParticles = this.mobileMode ? 70 : 175;
    const count = this.mobileMode ? 6 : 12;
    for (let i = 0; i < count; i++) {
      if (this.particles.length >= maxParticles) break;
      const mesh = new THREE.Mesh(this.sparkGeo, i % 2 === 0 ? this.mintSparkMat : this.goldSparkMat);
      mesh.position.set(x, y + 0.1, z);
      const angle = (i / count) * Math.PI * 2;
      const speed = 1.6 + Math.random() * 1.8;
      this.scene.add(mesh);
      this.particles.push({
        mesh,
        vx: Math.cos(angle) * speed,
        vy: 3.4 + Math.random() * 2.4,
        vz: Math.sin(angle) * speed,
        life: 0,
        maxLife: 0.45 + Math.random() * 0.2,
        gravity: 7.0,
        baseScale: 0.85,
      });
    }
  }

  public triggerGoalBucketPulse(): void {
    this.goalBucketPulse = 1.6;
  }

  public spawnVelvetPuff(x: number, y: number, z: number): void {
    const maxParticles = this.mobileMode ? 70 : 175;
    const count = this.mobileMode ? 4 : 8;
    for (let i = 0; i < count; i++) {
      if (this.particles.length >= maxParticles) break;
      const mesh = new THREE.Mesh(this.sparkGeo, this.mintSparkMat);
      mesh.scale.setScalar(0.65);
      mesh.position.set(x, y + 0.08, z);
      const angle = (i / count) * Math.PI * 2;
      this.scene.add(mesh);
      this.particles.push({
        mesh,
        vx: Math.cos(angle) * 1.4,
        vy: 0.9 + Math.random() * 0.6,
        vz: Math.sin(angle) * 1.4,
        life: 0,
        maxLife: 0.36,
      });
    }
  }

  public spawnNoiseRing(x: number, y: number, z: number, maxRadius: number): void {
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.82, 1.0, 28),
      new THREE.MeshBasicMaterial({
        color: 0xffb35c,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.8,
        depthWrite: false,
      })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(x, y + 0.05, z);
    ring.scale.setScalar(0.2);
    this.scene.add(ring);
    this.noiseRings.push({
      mesh: ring,
      life: 0,
      maxLife: 0.5,
      maxRadius,
    });
  }

  public updateEffects(dt: number, elapsed: number): void {
    // Animate floating fish bones
    for (const b of this.bones) {
      if (b.collected) continue;
      b.mesh.rotation.y = elapsed * 2.1 + b.phase;
      b.mesh.position.y = b.baseY + Math.sin(elapsed * 3.2 + b.phase) * 0.14;
    }

    // Animate Padded Paws pickup
    if (this.paddedPawsPickup && this.paddedPawsPickup.visible && this.currentLevel) {
      this.paddedPawsPickup.rotation.y = elapsed * 2.4;
      this.paddedPawsPickup.position.y =
        this.currentLevel.paddedPawsPos.y + Math.sin(elapsed * 3.0) * 0.16;
    }

    // Animate Goal Bucket beacon pulse & celebratory bucket jiggle
    if (this.goalBeacon) {
      this.goalBeacon.rotation.y = elapsed * (this.goalBucketPulse > 0 ? 2.4 : 0.6);
      const mat = this.goalBeacon.material as THREE.MeshBasicMaterial;
      const boost = this.goalBucketPulse > 0 ? 0.22 : 0;
      mat.opacity = 0.13 + boost + Math.sin(elapsed * 2.8) * 0.05;
    }
    if (this.goalBucket) {
      if (this.goalBucketPulse > 0) {
        this.goalBucketPulse = Math.max(0, this.goalBucketPulse - dt);
        const t = this.goalBucketPulse;
        const squash = Math.sin(t * 18) * 0.14 * Math.min(1, t);
        this.goalBucket.scale.set(1 - squash * 0.5, 1 + squash, 1 - squash * 0.5);
      } else {
        this.goalBucket.scale.set(1, 1, 1);
      }
    }

    // Animate bounce pad spring compression/recoil
    for (const p of this.runtimePlatforms) {
      if (p.kind !== 'bounce_pad' || !p.meshObj) continue;
      if (p.bounceAnim && p.bounceAnim > 0) {
        p.bounceAnim = Math.max(0, p.bounceAnim - dt * 2.8);
        const wave = Math.sin(p.bounceAnim * Math.PI * 2.5) * 0.28 * p.bounceAnim;
        p.meshObj.scale.set(1 - wave * 0.45, 1 + wave, 1 - wave * 0.45);
      } else {
        const idlePulse = 1 + Math.sin(elapsed * 4.0 + p.baseZ) * 0.035;
        p.meshObj.scale.set(1, idlePulse, 1);
      }
    }

    // Animate Harbor water drift & moored boats
    if (this.waterTexScroll) {
      this.waterTexScroll.offset.x = (elapsed * 0.025) % 1;
      this.waterTexScroll.offset.y = (elapsed * 0.018) % 1;
    }
    if (this.lighthouseBeam) {
      this.lighthouseBeam.rotation.y = elapsed * 0.55;
    }
    for (const bp of this.bobbingProps) {
      bp.obj.position.y = bp.baseY + Math.sin(elapsed * 1.6 + bp.phase) * 0.12;
      bp.obj.rotation.z = Math.sin(elapsed * 1.2 + bp.phase) * 0.04;
    }

    // Animate spinning / oscillating landmark props (Ferris wheel, carousel, searchlights)
    for (const sp of this.spinningProps) {
      if (sp.oscillate) {
        sp.obj.rotation[sp.axis] =
          Math.sin(elapsed * sp.speed + sp.oscillate.phase) * sp.oscillate.amp;
      } else {
        sp.obj.rotation[sp.axis] = elapsed * sp.speed;
      }
    }

    // Animate ambient drift particles (rising volcano embers, snow, fireflies, ash)
    for (const field of this.ambientFields) {
      const posAttr = field.points.geometry.getAttribute('position') as THREE.BufferAttribute;
      const arr = posAttr.array as Float32Array;
      const vels = field.velocities;
      const count = posAttr.count;
      for (let i = 0; i < count; i++) {
        const ix = i * 3;
        arr[ix] += vels[ix] * dt;
        arr[ix + 1] += vels[ix + 1] * dt;
        arr[ix + 2] += vels[ix + 2] * dt;

        if (arr[ix + 1] > field.maxY) arr[ix + 1] = field.minY;
        if (arr[ix + 1] < field.minY) arr[ix + 1] = field.maxY;
        if (arr[ix] > field.halfW) arr[ix] = -field.halfW;
        if (arr[ix] < -field.halfW) arr[ix] = field.halfW;
        if (arr[ix + 2] > field.maxZ) arr[ix + 2] = field.minZ;
        if (arr[ix + 2] < field.minZ) arr[ix + 2] = field.maxZ;
      }
      posAttr.needsUpdate = true;
    }

    // Update sparkle & confetti particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.scene.remove(p.mesh);
        this.particles.splice(i, 1);
        continue;
      }
      const grav = p.gravity ?? 7.5;
      p.vy -= grav * dt;
      if (p.flutter) {
        // Gentle air drag & horizontal flutter for confetti ribbons
        p.vx *= 1 - Math.min(0.95, dt * 1.35);
        p.vz *= 1 - Math.min(0.95, dt * 1.35);
        p.mesh.position.x += (p.vx + Math.sin(elapsed * 7.5 + p.flutter) * 0.65) * dt;
        p.mesh.position.z += (p.vz + Math.cos(elapsed * 6.2 + p.flutter) * 0.65) * dt;
      } else {
        p.mesh.position.x += p.vx * dt;
        p.mesh.position.z += p.vz * dt;
      }
      p.mesh.position.y += p.vy * dt;
      const spin = p.spinSpeed ?? 8;
      p.mesh.rotation.x += dt * spin;
      p.mesh.rotation.y += dt * (spin * 1.2);
      const frac = 1 - p.life / p.maxLife;
      const s = (p.baseScale ?? 1) * (p.flutter ? Math.min(1, frac * 2.5) : frac);
      p.mesh.scale.setScalar(Math.max(0.01, s));
    }

    // Update sound-wave noise rings
    for (let i = this.noiseRings.length - 1; i >= 0; i--) {
      const r = this.noiseRings[i];
      r.life += dt;
      if (r.life >= r.maxLife) {
        this.scene.remove(r.mesh);
        r.mesh.geometry.dispose();
        (r.mesh.material as THREE.Material).dispose();
        this.noiseRings.splice(i, 1);
        continue;
      }
      const t = r.life / r.maxLife;
      const scale = THREE.MathUtils.lerp(0.3, r.maxRadius, t);
      r.mesh.scale.setScalar(scale);
      (r.mesh.material as THREE.MeshBasicMaterial).opacity = (1 - t) * 0.72;
    }

    // Update glowing paw print decals
    for (let i = this.pawPrints.length - 1; i >= 0; i--) {
      const pp = this.pawPrints[i];
      pp.life += dt;
      if (pp.life >= pp.maxLife) {
        this.scene.remove(pp.mesh);
        pp.mat.dispose();
        this.pawPrints.splice(i, 1);
        continue;
      }
      const t = pp.life / pp.maxLife;
      const popScale =
        t < 0.08
          ? THREE.MathUtils.lerp(0.65, 1.08, t / 0.08)
          : THREE.MathUtils.lerp(1.08, 0.92, (t - 0.08) / 0.92);
      pp.mesh.scale.setScalar(pp.baseScale * popScale);
      // Hold bright glow briefly, then fade smoothly to 0
      const fade = t < 0.2 ? 1.0 : Math.pow(1 - (t - 0.2) / 0.8, 1.35);
      pp.mat.opacity = pp.peakOpacity * fade;
    }

    // Gentle spin for floating Starlight Halo hat
    if (this.cat?.hats?.celestial_halo?.visible) {
      this.cat.hats.celestial_halo.rotation.y = elapsed * 1.4;
      this.cat.hats.celestial_halo.position.y = Math.sin(elapsed * 3.2) * 0.015;
    }
  }

  public updateMovingPlatforms(elapsed: number): void {
    for (const p of this.runtimePlatforms) {
      if (!p.move) {
        p.dx = 0;
        p.dy = 0;
        p.dz = 0;
        continue;
      }
      const prevX = p.x;
      const prevY = p.y;
      const prevZ = p.z;
      const offset = Math.sin(elapsed * p.move.speed + (p.move.phase ?? 0)) * p.move.range;
      p.x = p.baseX + (p.move.axis === 'x' ? offset : 0);
      p.y = p.baseY + (p.move.axis === 'y' ? offset : 0);
      p.z = p.baseZ + (p.move.axis === 'z' ? offset : 0);
      p.dx = p.x - prevX;
      p.dy = p.y - prevY;
      p.dz = p.z - prevZ;
      if (p.meshObj) {
        p.meshObj.position.set(p.x, p.y + p.meshYOffset, p.z);
      }
    }
  }

  public getGroundHeightAt(x: number, z: number, radius = 0.25): number | null {
    if (!this.currentLevel) return 0;
    for (const hole of this.endlessGroundHoles) {
      if (x >= hole.minX && x <= hole.maxX && z >= hole.minZ && z <= hole.maxZ) {
        return null;
      }
    }
    for (const gz of this.currentLevel.groundZones) {
      if (
        x >= gz.minX - radius &&
        x <= gz.maxX + radius &&
        z >= gz.minZ - radius &&
        z <= gz.maxZ + radius
      ) {
        return gz.y;
      }
    }
    return null;
  }

  public getSurfaceHeightBelow(x: number, z: number, currentY: number, radius = 0.28): number | null {
    let highest: number | null = this.getGroundHeightAt(x, z, radius);
    if (highest !== null && highest > currentY + 0.18) {
      highest = null;
    }
    for (const p of this.runtimePlatforms) {
      const top = p.y + p.h;
      if (top > currentY + 0.18) continue;
      const halfW = p.w * 0.5 + radius;
      const halfD = p.d * 0.5 + radius;
      if (Math.abs(x - p.x) <= halfW && Math.abs(z - p.z) <= halfD) {
        if (highest === null || top > highest) highest = top;
      }
    }
    return highest;
  }

  public getPlatformLoudnessAt(x: number, y: number, z: number): number {
    for (const p of this.runtimePlatforms) {
      const top = p.y + p.h;
      if (
        Math.abs(y - top) < 0.22 &&
        Math.abs(x - p.x) <= p.w * 0.5 + 0.35 &&
        Math.abs(z - p.z) <= p.d * 0.5 + 0.35
      ) {
        return p.loudness ?? 0.8;
      }
    }
    return 1.05;
  }
}
