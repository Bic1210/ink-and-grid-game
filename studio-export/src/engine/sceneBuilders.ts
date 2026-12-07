import * as THREE from 'three';
import { SsemSceneId } from './sceneConfigs';

export const PALETTE = {
  cobalt: '#1844B8',
  terracotta: '#D85A32',
  ochre: '#DFC662',
  sage: '#6F9D95',
  cream: '#FAF7F2',
  stone: '#DDD5C7',
  ink: '#141414',
  blush: '#F29A86',
  wood: '#D4A977',
};

const geometryCache = new Map<string, THREE.BufferGeometry>();
let sharedMaterials: ReturnType<typeof createMaterials> | null = null;

export function getCacheStats() {
  return {
    geometries: geometryCache.size,
    materials: sharedMaterials ? Object.keys(sharedMaterials).length : 0,
  };
}

function getCachedGeo(key: string, factory: () => THREE.BufferGeometry): THREE.BufferGeometry {
  let geo = geometryCache.get(key);
  if (!geo) {
    geo = factory();
    geometryCache.set(key, geo);
  }
  return geo;
}

function makeMat(hex: string, roughness = 0.84, opacity = 1) {
  return new THREE.MeshStandardMaterial({
    color: new THREE.Color(hex),
    roughness,
    metalness: 0.02,
    transparent: opacity < 1,
    opacity,
  });
}

function createContactShadowMaterial() {
  if (typeof document === 'undefined') {
    return new THREE.MeshBasicMaterial({ color: '#141414', transparent: true, opacity: 0.2, depthWrite: false });
  }
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(64, 64, 8, 64, 64, 62);
    grad.addColorStop(0, 'rgba(34, 28, 22, 0.34)');
    grad.addColorStop(0.55, 'rgba(34, 28, 22, 0.14)');
    grad.addColorStop(1, 'rgba(34, 28, 22, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);
  }
  const tex = new THREE.CanvasTexture(canvas);
  return new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
  });
}

function createMaterials() {
  return {
    cobalt: makeMat(PALETTE.cobalt, 0.84),
    terracotta: makeMat(PALETTE.terracotta, 0.84),
    ochre: makeMat(PALETTE.ochre, 0.82),
    sage: makeMat(PALETTE.sage, 0.86),
    cream: makeMat(PALETTE.cream, 0.88),
    stone: makeMat(PALETTE.stone, 0.9),
    ink: makeMat(PALETTE.ink, 0.78),
    doorway: makeMat('#3B322C', 0.78),
    blush: makeMat(PALETTE.blush, 0.86),
    wood: makeMat(PALETTE.wood, 0.86),
    windowGlow: new THREE.MeshStandardMaterial({
      color: new THREE.Color('#FFF0C9'),
      emissive: new THREE.Color('#FFD27D'),
      emissiveIntensity: 0.42,
      roughness: 0.36,
      metalness: 0.02,
    }),
    contactShadow: createContactShadowMaterial(),
    glass: makeMat('#FFFFFF', 0.15, 0.32),
  };
}

export type Mats = ReturnType<typeof createMaterials>;

export function getSharedMaterials(): Mats {
  if (!sharedMaterials) {
    sharedMaterials = createMaterials();
  }
  return sharedMaterials;
}

function makeRoundedBox(w: number, h: number, d: number, r: number, mat: THREE.Material) {
  const geo = getCachedGeo(`rbox:${w}:${h}:${d}:${r}`, () => {
    const hw = w / 2 - r;
    const hh = d / 2 - r;
    const shape = new THREE.Shape();
    shape.moveTo(-hw, -d / 2);
    shape.lineTo(hw, -d / 2);
    shape.quadraticCurveTo(w / 2, -d / 2, w / 2, -hh);
    shape.lineTo(w / 2, hh);
    shape.quadraticCurveTo(w / 2, d / 2, hw, d / 2);
    shape.lineTo(-hw, d / 2);
    shape.quadraticCurveTo(-w / 2, d / 2, -w / 2, hh);
    shape.lineTo(-w / 2, -hh);
    shape.quadraticCurveTo(-w / 2, -d / 2, -hw, -d / 2);
    const bevel = Math.min(r * 0.45, h * 0.2, 4);
    const g = new THREE.ExtrudeGeometry(shape, {
      depth: Math.max(1, h - bevel * 2),
      bevelEnabled: bevel > 0,
      bevelThickness: bevel,
      bevelSize: bevel,
      bevelSegments: 3,
    });
    g.rotateX(-Math.PI / 2);
    g.center();
    return g;
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function makeGablePrism(w: number, h: number, d: number, mat: THREE.Material) {
  const geo = getCachedGeo(`gable-soft:${w}:${h}:${d}`, () => {
    const shape = new THREE.Shape();
    shape.moveTo(-w / 2, -h / 2);
    shape.lineTo(w / 2, -h / 2);
    shape.quadraticCurveTo(w * 0.32, h * 0.18, 8, h / 2);
    shape.quadraticCurveTo(0, h * 0.56, -8, h / 2);
    shape.quadraticCurveTo(-w * 0.32, h * 0.18, -w / 2, -h / 2);
    const g = new THREE.ExtrudeGeometry(shape, {
      depth: d,
      bevelEnabled: true,
      bevelThickness: 6,
      bevelSize: 6,
      bevelSegments: 4,
    });
    g.center();
    return g;
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function makeLatheDome(rx: number, h: number, mat: THREE.Material, seg = 32) {
  const geo = getCachedGeo(`lathe-dome:${rx}:${h}:${seg}`, () => {
    const pts: THREE.Vector2[] = [];
    for (let i = 0; i <= 14; i++) {
      const t = i / 14;
      const angle = t * Math.PI * 0.5;
      const r = Math.cos(angle) * rx * (1 + Math.sin(t * Math.PI) * 0.08);
      const y = Math.sin(angle) * h;
      pts.push(new THREE.Vector2(Math.max(0.001, r), y));
    }
    return new THREE.LatheGeometry(pts, seg);
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function makeLatheSpire(rx: number, h: number, mat: THREE.Material, seg = 32) {
  const geo = getCachedGeo(`lathe-spire:${rx}:${h}:${seg}`, () => {
    const pts: THREE.Vector2[] = [];
    for (let i = 0; i <= 14; i++) {
      const t = i / 14;
      const r = rx * Math.pow(1 - t, 0.72);
      const y = t * h;
      pts.push(new THREE.Vector2(Math.max(0.001, r), y));
    }
    return new THREE.LatheGeometry(pts, seg);
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function makeContactShadow(rx: number, rz: number, mat: THREE.Material) {
  const geo = getCachedGeo('unit-plane', () => {
    const g = new THREE.PlaneGeometry(1, 1);
    g.rotateX(-Math.PI / 2);
    return g;
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.scale.set(rx * 2, 1, rz * 2);
  mesh.receiveShadow = false;
  return mesh;
}

function makeCyl(r: number, h: number, mat: THREE.Material, seg = 28) {
  const geo = getCachedGeo(`cyl:${r}:${h}:${seg}`, () => new THREE.CylinderGeometry(r, r, h, seg));
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function makeCone(r: number, h: number, mat: THREE.Material, seg = 28) {
  const geo = getCachedGeo(`cone:${r}:${h}:${seg}`, () => new THREE.ConeGeometry(r, h, seg));
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function makeSphere(w: number, h: number, d: number, mat: THREE.Material) {
  const geo = getCachedGeo('unit-sphere:24:18', () => new THREE.SphereGeometry(0.5, 24, 18));
  const mesh = new THREE.Mesh(geo, mat);
  mesh.scale.set(w, h, d);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function addPart<T extends THREE.Object3D>(
  parent: THREE.Object3D,
  mesh: T,
  x: number,
  y: number,
  z: number,
  rx = 0,
  ry = 0,
  rz = 0
): T {
  mesh.position.set(x, y, z);
  mesh.rotation.set(rx, ry, rz);
  parent.add(mesh);
  return mesh;
}

function buildStripedGable(M: Mats, name = 'House_StripedGable', scale = 1) {
  const g = new THREE.Group();
  g.name = name;
  // Soft ground contact shadow & warm stepped stone plinth (no harsh black base)
  addPart(g, makeContactShadow(98, 86, M.contactShadow), 0, 0.8, 2);
  addPart(g, makeRoundedBox(158, 10, 138, 18, M.stone), 0, 5, 0);
  // Chubby cream body with softly rounded corners
  addPart(g, makeRoundedBox(142, 94, 122, 22, M.cream), 0, 56, 0);
  // Softly curved cobalt gable roof + striped toy awning tiles
  addPart(g, makeGablePrism(166, 72, 134, M.cobalt), 0, 134, 0);
  for (let i = -2; i <= 2; i++) {
    const mat = i % 2 === 0 ? M.terracotta : M.cream;
    addPart(g, makeRoundedBox(12, 70, 14, 5, mat), -40, 134, i * 24, 0, 0, -0.74);
    addPart(g, makeRoundedBox(12, 70, 14, 5, mat), 40, 134, i * 24, 0, 0, 0.74);
  }
  // Arched terracotta doorway + warm wooden threshold + brass knob
  addPart(g, makeRoundedBox(52, 68, 14, 22, M.terracotta), -18, 44, 59);
  addPart(g, makeRoundedBox(34, 54, 10, 16, M.doorway), -18, 39, 64);
  addPart(g, makeSphere(6, 6, 6, M.ochre), -6, 36, 70);
  addPart(g, makeRoundedBox(58, 8, 20, 4, M.cream), -18, 8, 66);
  // Warm-lit circular dormer window & sage chimney with cream cap
  addPart(g, makeCyl(18, 10, M.ochre), 30, 68, 60, Math.PI / 2, 0, 0);
  addPart(g, makeCyl(12, 12, M.windowGlow), 30, 68, 62, Math.PI / 2, 0, 0);
  addPart(g, makeCyl(13, 38, M.sage), 34, 160, -22);
  addPart(g, makeCyl(16, 8, M.cream), 34, 180, -22);
  g.scale.setScalar(scale);
  return g;
}

function buildArchPavilion(M: Mats, name = 'Pavilion_RoundedArch', scale = 1) {
  const g = new THREE.Group();
  g.name = name;
  addPart(g, makeContactShadow(98, 98, M.contactShadow), 0, 0.8, 2);
  addPart(g, makeCyl(84, 10, M.stone), 0, 5, 0);
  addPart(g, makeCyl(72, 88, M.terracotta), 0, 54, 0);
  // Chubby cream arch portico + warm interior glow
  addPart(g, makeRoundedBox(72, 78, 34, 30, M.cream), 0, 49, 52);
  addPart(g, makeRoundedBox(46, 60, 16, 20, M.cobalt), 0, 42, 62);
  addPart(g, makeRoundedBox(28, 42, 10, 12, M.windowGlow), 0, 36, 67);
  // Sculpted LatheGeometry bell dome + ochre finial
  addPart(g, makeLatheDome(76, 76, M.cobalt), 0, 96, 0);
  addPart(g, makeCyl(76, 10, M.ochre), 0, 96, 0);
  addPart(g, makeSphere(32, 32, 32, M.ochre), 0, 178, 0);
  // Flanking sage columns with ochre caps
  addPart(g, makeCyl(12, 74, M.sage), -64, 48, 22);
  addPart(g, makeCyl(15, 9, M.ochre), -64, 86, 22);
  addPart(g, makeCyl(12, 74, M.sage), 64, 48, 22);
  addPart(g, makeCyl(15, 9, M.ochre), 64, 86, 22);
  g.scale.setScalar(scale);
  return g;
}

function buildModularBlock(M: Mats, name = 'House_ModularBlock', scale = 1) {
  const g = new THREE.Group();
  g.name = name;
  addPart(g, makeContactShadow(100, 90, M.contactShadow), 0, 0.8, 2);
  addPart(g, makeRoundedBox(162, 10, 140, 18, M.stone), 0, 5, 0);
  addPart(g, makeRoundedBox(146, 70, 124, 20, M.ochre), 0, 45, 0);
  addPart(g, makeRoundedBox(102, 64, 94, 18, M.cream), -14, 108, -4);
  addPart(g, makeRoundedBox(64, 52, 74, 16, M.sage), 42, 98, 10);
  addPart(g, makeRoundedBox(78, 18, 70, 10, M.cobalt), -14, 144, -4);
  // Rounded doorway + warm glowing picture window
  addPart(g, makeRoundedBox(46, 54, 14, 20, M.cobalt), 26, 36, 60);
  addPart(g, makeRoundedBox(30, 40, 10, 14, M.doorway), 26, 32, 65);
  addPart(g, makeRoundedBox(52, 36, 12, 14, M.terracotta), -16, 110, 42);
  addPart(g, makeRoundedBox(36, 24, 10, 8, M.windowGlow), -16, 110, 46);
  addPart(g, makeRoundedBox(28, 22, 10, 8, M.windowGlow), 42, 102, 46);
  g.scale.setScalar(scale);
  return g;
}

function buildConnectedVillage(M: Mats, name = 'Village_Connected', scale = 1) {
  const g = new THREE.Group();
  g.name = name;
  addPart(g, makeContactShadow(108, 88, M.contactShadow), 0, 0.8, 2);
  addPart(g, makeRoundedBox(184, 10, 142, 18, M.stone), 0, 5, 0);
  addPart(g, makeRoundedBox(72, 74, 82, 16, M.cream), -44, 46, 8);
  addPart(g, makeGablePrism(86, 50, 90, M.cobalt), -44, 104, 8);
  addPart(g, makeRoundedBox(52, 40, 54, 14, M.sage), 0, 62, -10);
  addPart(g, makeRoundedBox(72, 90, 82, 16, M.ochre), 44, 54, -4);
  addPart(g, makeGablePrism(86, 52, 90, M.terracotta), 44, 122, -4);
  addPart(g, makeRoundedBox(54, 46, 52, 16, M.terracotta), 8, 33, 34);
  addPart(g, makeRoundedBox(28, 38, 10, 12, M.doorway), -44, 29, 48);
  addPart(g, makeRoundedBox(26, 22, 10, 8, M.windowGlow), 44, 72, 37);
  addPart(g, makeCyl(7, 30, M.wood), -74, 26, 44);
  addPart(g, makeSphere(40, 42, 40, M.sage), -74, 54, 44);
  g.scale.setScalar(scale);
  return g;
}

function buildWhimsicalTower(M: Mats, name = 'Tower_Whimsical', scale = 1) {
  const g = new THREE.Group();
  g.name = name;
  addPart(g, makeContactShadow(94, 94, M.contactShadow), 0, 0.8, 2);
  addPart(g, makeCyl(78, 10, M.stone), 0, 5, 0);
  addPart(g, makeCyl(64, 82, M.cobalt), 0, 51, 0);
  addPart(g, makeCyl(62, 18, M.ochre), 0, 96, 0);
  addPart(g, makeCyl(48, 68, M.cream), 0, 134, 0);
  addPart(g, makeCyl(56, 16, M.sage), 0, 172, 0);
  addPart(g, makeLatheSpire(48, 66, M.terracotta), 0, 178, 0);
  addPart(g, makeSphere(26, 26, 26, M.ochre), 0, 248, 0);
  // Warm archway & glowing porthole
  addPart(g, makeRoundedBox(42, 52, 18, 18, M.cream), 0, 36, 56);
  addPart(g, makeRoundedBox(26, 38, 10, 12, M.doorway), 0, 31, 62);
  addPart(g, makeCyl(16, 14, M.terracotta), 0, 134, 44, Math.PI / 2, 0, 0);
  addPart(g, makeCyl(11, 14, M.windowGlow), 0, 134, 46, Math.PI / 2, 0, 0);
  g.scale.setScalar(scale);
  return g;
}

function buildTree(M: Mats, x: number, y: number, z: number, s = 1, ochre = false) {
  const g = new THREE.Group();
  addPart(g, makeContactShadow(28 * s, 28 * s, M.contactShadow), 0, 0.8, 0);
  addPart(g, makeCyl(7 * s, 30 * s, M.wood), 0, 15 * s, 0);
  addPart(g, makeSphere(48 * s, 50 * s, 48 * s, ochre ? M.ochre : M.sage), 0, 48 * s, 0);
  g.position.set(x, y, z);
  return g;
}

export interface ResidentRecord {
  group: THREE.Group;
  leftFoot: THREE.Mesh;
  rightFoot: THREE.Mesh;
  leftArm: THREE.Mesh;
  rightArm: THREE.Mesh;
  head: THREE.Group;
  waypoints: [number, number, number][];
  wpIdx: number;
  speed: number;
  phase: number;
  idleUntil: number;
  mode: 'walk' | 'wave' | 'sit';
  nearPavilion?: string;
  baseScale: number;
  doorwayPauseIdx?: number;
}

export interface SceneStateRefs {
  pawn?: THREE.Group;
  pawnTarget?: THREE.Vector3;
  levelCoords?: number[][];
  collectible?: THREE.Group;
  dome?: THREE.Mesh;
  residents?: ResidentRecord[];
  windmill?: THREE.Group;
}

function buildResident(
  M: Mats,
  col: THREE.Material,
  hatMat: THREE.Material,
  prop: 'parcel' | 'backpack' | 'palette' | 'none' = 'none'
) {
  const group = new THREE.Group();
  addPart(group, makeContactShadow(20, 20, M.contactShadow), 0, 0.8, 0);
  addPart(group, makeSphere(26, 23, 24, col), 0, 14, 0);
  const leftFoot = addPart(group, makeSphere(8, 6, 11, M.doorway), -6, 3, 5);
  const rightFoot = addPart(group, makeSphere(8, 6, 11, M.doorway), 6, 3, 5);
  const leftArm = addPart(group, makeSphere(8, 11, 8, col), -14, 15, 3);
  const rightArm = addPart(group, makeSphere(8, 11, 8, col), 14, 15, 3);

  const head = new THREE.Group();
  head.position.set(0, 31, 0);
  addPart(head, makeSphere(28, 25, 26, M.cream), 0, 0, 0);
  addPart(head, makeSphere(3.5, 4.5, 2.5, M.ink), -5, 1, 12);
  addPart(head, makeSphere(3.5, 4.5, 2.5, M.ink), 5, 1, 12);
  addPart(head, makeSphere(6, 4, 3, M.blush), -8, -2.5, 11);
  addPart(head, makeSphere(6, 4, 3, M.blush), 8, -2.5, 11);
  addPart(head, makeSphere(24, 12, 24, hatMat), 0, 11, 0);
  addPart(head, makeSphere(7, 7, 7, M.ochre), 0, 17, 0);
  group.add(head);

  if (prop === 'parcel') {
    addPart(group, makeRoundedBox(14, 11, 12, 3, M.ochre), 0, 16, 14);
  } else if (prop === 'backpack') {
    addPart(group, makeRoundedBox(15, 16, 10, 4, M.terracotta), 0, 16, -13);
  } else if (prop === 'palette') {
    addPart(group, makeRoundedBox(12, 3, 10, 2, M.cream), 15, 15, 10);
    addPart(group, makeCyl(2, 16, M.cobalt), 15, 21, 10, 0.3, 0, 0);
  }

  group.scale.setScalar(1.38);
  return { group, leftFoot, rightFoot, leftArm, rightArm, head, baseScale: 1.38 };
}

function buildBench(M: Mats, x: number, y: number, z: number, ry = 0) {
  const g = new THREE.Group();
  addPart(g, makeRoundedBox(42, 4, 14, 2, M.wood), 0, 10, 0);
  addPart(g, makeRoundedBox(42, 8, 3, 1.5, M.wood), 0, 16, -6);
  addPart(g, makeCyl(2.5, 10, M.ink), -16, 5, 0);
  addPart(g, makeCyl(2.5, 10, M.ink), 16, 5, 0);
  g.position.set(x, y, z);
  g.rotation.y = ry;
  return g;
}

function buildMailbox(M: Mats, x: number, y: number, z: number) {
  const g = new THREE.Group();
  addPart(g, makeCyl(3, 20, M.ink), 0, 10, 0);
  addPart(g, makeRoundedBox(16, 14, 18, 5, M.terracotta), 0, 24, 0);
  addPart(g, makeRoundedBox(10, 4, 3, 1, M.cream), 0, 26, 9);
  g.position.set(x, y, z);
  return g;
}

function buildWindmill(M: Mats, x: number, y: number, z: number) {
  const g = new THREE.Group();
  const rotor = new THREE.Group();
  for (let i = 0; i < 4; i++) {
    const blade = makeRoundedBox(6, 26, 2.5, 1, i % 2 === 0 ? M.cream : M.ochre);
    blade.position.set(0, 14, 0);
    const arm = new THREE.Group();
    arm.rotation.z = (i * Math.PI) / 2;
    arm.add(blade);
    rotor.add(arm);
  }
  addPart(rotor, makeSphere(9, 9, 9, M.terracotta), 0, 0, 2);
  g.add(rotor);
  g.position.set(x, y, z);
  return { holder: g, rotor };
}

export interface BuiltSceneRecord {
  sceneId: SsemSceneId;
  root: THREE.Group;
  interactives: THREE.Object3D[];
  stateRefs: SceneStateRefs;
  bounds: THREE.Box3;
  size: THREE.Vector3;
  center: THREE.Vector3;
}

export function buildSsemScene(sceneId: SsemSceneId): BuiltSceneRecord {
  const M = getSharedMaterials();
  const root = new THREE.Group();
  root.name = `SceneRoot_${sceneId}`;
  const interactives: THREE.Object3D[] = [];
  const stateRefs: SceneStateRefs = {};

  if (sceneId === 'assets') {
    // Compact Staggered Crescent Town Base + Raised Terraces + Stepping Stones
    addPart(root, makeRoundedBox(960, 20, 470, 56, M.stone), 0, -10, 14);
    addPart(root, makeRoundedBox(880, 6, 405, 44, M.cream), 0, 2, 14);
    addPart(root, makeCyl(92, 6, M.sage), 0, 5, 62);
    addPart(root, makeCyl(52, 8, M.ochre), 0, 7, 62);
    // Raised terraces for Solo & Studio
    addPart(root, makeRoundedBox(215, 14, 190, 22, M.stone), 0, 7, 16);
    addPart(root, makeRoundedBox(200, 12, 185, 22, M.stone), 342, 6, 20);

    // Winding stepping stones connecting all 5 pavilions
    const pathPts: [number, number][] = [
      [-325, 118], [-265, 112], [-205, 92], [-145, 98], [-82, 108],
      [-20, 118], [45, 115], [110, 98], [175, 92], [240, 108], [305, 118],
    ];
    pathPts.forEach(([px, pz], idx) => {
      addPart(root, makeCyl(15, 4, idx % 2 === 0 ? M.cream : M.ochre), px, 5.5, pz);
    });

    // 5 Pavilions in a compact staggered crescent (high screen projection & zero wasted strip)
    const bDaily = buildStripedGable(M, 'daily', 1.14);
    bDaily.position.set(-342, 0, 22);
    bDaily.rotation.y = 0.24;

    const bMulti = buildArchPavilion(M, 'multiplayer', 1.12);
    bMulti.position.set(-174, 0, -28);
    bMulti.rotation.y = 0.11;

    const bSolo = buildModularBlock(M, 'solo', 1.14);
    bSolo.position.set(0, 14, 16);
    bSolo.rotation.y = 0.02;

    const bComm = buildConnectedVillage(M, 'community', 1.12);
    bComm.position.set(176, 0, -26);
    bComm.rotation.y = -0.12;

    const bStudio = buildWhimsicalTower(M, 'studio', 1.14);
    bStudio.position.set(342, 12, 20);
    bStudio.rotation.y = -0.24;

    [bDaily, bMulti, bSolo, bComm, bStudio].forEach((item) => {
      root.add(item);
      interactives.push(item);
    });

    // Miniature town props (trees, bushes, benches, mailbox, windmill)
    [
      [-435, 0, -48, 1.0, false],
      [-265, 0, -102, 0.92, true],
      [-86, 0, -108, 0.95, false],
      [92, 0, -106, 1.0, true],
      [272, 0, -100, 0.9, false],
      [438, 0, -42, 1.02, true],
      [-420, 0, 142, 0.84, true],
      [424, 0, 142, 0.86, false],
    ].forEach(([tx, ty, tz, s, ochre]) =>
      root.add(buildTree(M, tx as number, ty as number, tz as number, s as number, Boolean(ochre)))
    );

    root.add(buildMailbox(M, -265, 4, 96));
    root.add(buildBench(M, -44, 6, 148, 0.12));
    root.add(buildBench(M, 44, 6, 148, -0.12));

    const { holder, rotor } = buildWindmill(M, 342, 178, 68);
    root.add(holder);
    stateRefs.windmill = rotor;

    // 7 Living Toy Residents (strictly decorative world citizens)
    const rPostman = buildResident(M, M.cobalt, M.terracotta, 'parcel');
    rPostman.group.position.set(-295, 4, 112);
    root.add(rPostman.group);

    const rWaverA = buildResident(M, M.terracotta, M.cobalt, 'none');
    rWaverA.group.position.set(-196, 4, 72);
    rWaverA.group.rotation.y = 0.55;
    root.add(rWaverA.group);

    const rWaverB = buildResident(M, M.sage, M.ochre, 'none');
    rWaverB.group.position.set(-150, 4, 70);
    rWaverB.group.rotation.y = -0.55;
    root.add(rWaverB.group);

    const rTraveler = buildResident(M, M.ochre, M.cobalt, 'backpack');
    rTraveler.group.position.set(-15, 6, 116);
    root.add(rTraveler.group);

    const rComm = buildResident(M, M.sage, M.terracotta, 'parcel');
    rComm.group.position.set(176, 4, 72);
    root.add(rComm.group);

    const rArtist = buildResident(M, M.cobalt, M.ochre, 'palette');
    rArtist.group.position.set(298, 4, 118);
    root.add(rArtist.group);

    const rSitter = buildResident(M, M.terracotta, M.sage, 'none');
    rSitter.group.position.set(-44, 12, 150);
    root.add(rSitter.group);

    stateRefs.residents = [
      {
        ...rPostman,
        waypoints: [[-275, 4, 106], [-348, 4, 88], [-318, 4, 126]],
        wpIdx: 0,
        speed: 26,
        phase: 0.2,
        idleUntil: 0,
        mode: 'walk',
        nearPavilion: 'daily',
        doorwayPauseIdx: 1,
      },
      {
        ...rWaverA,
        waypoints: [[-196, 4, 72]],
        wpIdx: 0,
        speed: 0,
        phase: 0.5,
        idleUntil: 0,
        mode: 'wave',
        nearPavilion: 'multiplayer',
      },
      {
        ...rWaverB,
        waypoints: [[-150, 4, 70]],
        wpIdx: 0,
        speed: 0,
        phase: 2.1,
        idleUntil: 0,
        mode: 'wave',
        nearPavilion: 'multiplayer',
      },
      {
        ...rTraveler,
        waypoints: [[-110, 5, 108], [0, 6, 118], [115, 5, 106]],
        wpIdx: 1,
        speed: 26,
        phase: 1.4,
        idleUntil: 0,
        mode: 'walk',
        nearPavilion: 'solo',
      },
      {
        ...rComm,
        waypoints: [[138, 4, 82], [218, 4, 84], [178, 4, 108]],
        wpIdx: 1,
        speed: 22,
        phase: 3.1,
        idleUntil: 0,
        mode: 'walk',
        nearPavilion: 'community',
      },
      {
        ...rArtist,
        waypoints: [[275, 4, 114], [336, 4, 116]],
        wpIdx: 1,
        speed: 22,
        phase: 4.0,
        idleUntil: 0,
        mode: 'walk',
        nearPavilion: 'studio',
      },
      {
        ...rSitter,
        waypoints: [[-44, 12, 150]],
        wpIdx: 0,
        speed: 0,
        phase: 0.9,
        idleUntil: 0,
        mode: 'sit',
        nearPavilion: 'solo',
      },
    ];
  } else if (sceneId === 'courtyard') {
    addPart(root, makeCyl(540, 32, M.stone), 0, -16, 0);
    addPart(root, makeCyl(215, 24, M.sage), -230, 12, -125);
    addPart(root, makeCyl(205, 32, M.cream), 245, 16, -105);
    const pts = [[-300, 135], [-210, 155], [-120, 125], [-35, 75], [40, 35], [120, 18], [200, 52], [275, 88], [295, 20], [265, -48]];
    pts.forEach(([px, pz], i) => addPart(root, makeCyl(24, 9, i % 2 === 0 ? M.cream : M.ochre), px, 4.5, pz));

    const c1 = buildStripedGable(M, 'ch1', 0.88); c1.position.set(-330, 0, 105); c1.rotation.y = 0.32;
    const c2 = buildArchPavilion(M, 'ch2', 0.86); c2.position.set(-230, 24, -125); c2.rotation.y = 0.22;
    const c3 = buildModularBlock(M, 'ch3', 0.86); c3.position.set(18, 0, -85); c3.rotation.y = -0.14;
    const c4 = buildConnectedVillage(M, 'ch4', 0.86); c4.position.set(168, 0, 138); c4.rotation.y = -0.28;
    const c5 = buildWhimsicalTower(M, 'ch5', 0.88); c5.position.set(245, 32, -105); c5.rotation.y = -0.32;
    [c1, c2, c3, c4, c5].forEach((c) => { root.add(c); interactives.push(c); });
    [[-395, 0, -35, 1], [-125, 0, -230, 0.85], [115, 0, -240, 1.05], [370, 0, 130, 0.9], [-75, 0, 240, 0.8], [395, 0, -35, 0.95]].forEach(
      ([tx, ty, tz, s], i) => root.add(buildTree(M, tx, ty, tz, s, i % 2 === 1))
    );
  } else if (sceneId === 'village') {
    addPart(root, makeRoundedBox(900, 28, 660, 38, M.stone), 0, -14, 0);
    addPart(root, makeRoundedBox(800, 6, 68, 3, M.cream), 0, 3, 0);
    addPart(root, makeRoundedBox(68, 6, 580, 3, M.cream), 0, 3.8, 0);
    const e1 = buildStripedGable(M, 'Exhibit_01', 0.82); e1.position.set(-220, 0, -155);
    const e2 = buildArchPavilion(M, 'Exhibit_02', 0.82); e2.position.set(220, 0, -155);
    const e3 = buildModularBlock(M, 'Exhibit_03', 0.82); e3.position.set(-220, 0, 155);
    const e4 = buildWhimsicalTower(M, 'Exhibit_04', 0.82); e4.position.set(220, 0, 155);
    [e1, e2, e3, e4].forEach((e) => root.add(e));

    const levelCoords = [
      [-310, 65], [-210, 20], [-110, -20], [-15, -55],
      [75, -25], [155, 25], [240, 65], [320, 20],
    ];
    stateRefs.levelCoords = levelCoords;
    levelCoords.forEach(([lx, lz], idx) => {
      const disk = new THREE.Group();
      disk.name = String(idx + 1);
      addPart(disk, makeCyl(32, 10, idx < 5 ? M.ochre : idx === 5 ? M.cobalt : M.cream), 0, 5, 0);
      addPart(disk, makeCyl(24, 12, M.ink), 0, 6, 0);
      disk.position.set(lx, 0, lz);
      root.add(disk);
      interactives.push(disk);
    });

    const pawn = new THREE.Group();
    addPart(pawn, makeCyl(18, 32, M.cobalt), 0, 26, 0);
    addPart(pawn, makeSphere(32, 32, 32, M.cobalt), 0, 52, 0);
    addPart(pawn, makeSphere(14, 14, 14, M.ochre), 0, 74, 0);
    const initCoord = levelCoords[5];
    pawn.position.set(initCoord[0], 0, initCoord[1]);
    root.add(pawn);
    stateRefs.pawn = pawn;
    stateRefs.pawnTarget = new THREE.Vector3(initCoord[0], 0, initCoord[1]);

    [[-345, -210, 0.95], [345, -210, 0.9], [-345, 210, 0.9], [345, 210, 1.0]].forEach(
      ([tx, tz, s], i) => root.add(buildTree(M, tx, 0, tz, s, i % 2 === 1))
    );
  } else if (sceneId === 'dispenser') {
    addPart(root, makeCyl(210, 16, M.cream), 0, -8, 0);
    const body = new THREE.Group();
    body.name = 'Dispenser_Body';
    addPart(body, makeRoundedBox(172, 16, 152, 8, M.ink), 0, 8, 0);
    addPart(body, makeRoundedBox(152, 118, 132, 20, M.cobalt), 0, 75, 0);
    addPart(body, makeRoundedBox(116, 92, 14, 14, M.cream), 0, 75, 64);
    addPart(body, makeRoundedBox(142, 20, 124, 10, M.ochre), 0, 142, 0);
    stateRefs.dome = addPart(body, makeSphere(122, 118, 122, M.glass), 0, 200, 0);
    [[-24, 182, 16, M.terracotta], [22, 180, 18, M.sage], [0, 210, -10, M.ochre], [-18, 212, -20, M.cobalt], [24, 208, 12, M.terracotta]].forEach(
      ([cx, cy, cz, cm]) => addPart(body, makeSphere(34, 34, 34, cm as THREE.Material), cx as number, cy as number, cz as number)
    );
    addPart(body, makeGablePrism(90, 40, 80, M.terracotta), 0, 270, 0);
    root.add(body);

    const dial = new THREE.Group();
    dial.name = 'Dispenser_Dial';
    addPart(dial, makeCyl(28, 16, M.terracotta), 0, 94, 72, Math.PI / 2, 0, 0);
    addPart(dial, makeRoundedBox(44, 12, 14, 4, M.cream), 0, 94, 80);
    root.add(dial);

    const hatch = new THREE.Group();
    hatch.name = 'Dispenser_Hatch';
    addPart(hatch, makeRoundedBox(62, 34, 16, 10, M.ink), 0, 46, 72);
    addPart(hatch, makeRoundedBox(46, 22, 10, 8, M.sage), 0, 46, 78);
    root.add(hatch);

    const slot = buildStripedGable(M, 'Collectible_Slot', 0.28);
    slot.position.set(112, 0, 68);
    root.add(slot);
    stateRefs.collectible = slot;
    interactives.push(body, dial, hatch, slot);
  } else {
    addPart(root, makeCyl(305, 10, M.stone), 0, -5, 0);
    const table = new THREE.Group();
    addPart(table, makeCyl(130, 16, M.cream), 0, 58, 0);
    addPart(table, makeCyl(134, 9, M.ink), 0, 50, 0);
    [[-74, -74], [74, -74], [-74, 74], [74, 74]].forEach(([lx, lz]) => addPart(table, makeCyl(11, 50, M.wood), lx, 25, lz));
    addPart(table, makeRoundedBox(108, 8, 108, 5, M.ink), 0, 70, 0);
    const pat = [[0,0,1,0,0],[0,1,1,1,0],[1,1,2,1,1],[0,2,2,2,0],[0,2,0,2,0]];
    for (let r = 0; r < 5; r++) {
      for (let c = 0; c < 5; c++) {
        if (!pat[r][c]) continue;
        addPart(table, makeRoundedBox(16, 7, 16, 3, pat[r][c] === 1 ? M.cobalt : M.terracotta), (c - 2) * 19, 77, (r - 2) * 19);
      }
    }
    addPart(table, makeCyl(10, 17, M.ochre), 46, 75, 80);
    addPart(table, makeCyl(4, 38, M.terracotta), -80, 70, 40, Math.PI / 2, 0, 0.5);
    root.add(table);

    const chars: [string, number, number, THREE.Material, string, number][] = [
      ['Figure_P1', -174, 0, M.cobalt, 'gable', 1.28],
      ['Figure_P2', 174, 0, M.terracotta, 'dome', -Math.PI / 2],
      ['Figure_P3', 0, -174, M.ochre, 'block', 0],
      ['Figure_P4', 0, 174, M.sage, 'ears', 2.7],
    ];
    for (const [name, cx, cz, col, hat, yaw] of chars) {
      addPart(root, makeCyl(40, 20, col), cx, 10, cz);
      const fig = new THREE.Group();
      fig.name = name;
      fig.position.set(cx, 20, cz);
      fig.rotation.y = yaw;
      addPart(fig, makeSphere(64, 54, 60, col), 0, 24, 0);
      addPart(fig, makeSphere(19, 13, 25, M.cream), -15, 6, 22);
      addPart(fig, makeSphere(19, 13, 25, M.cream), 15, 6, 22);
      addPart(fig, makeSphere(21, 21, 32, col), -30, 31, 14);
      addPart(fig, makeSphere(21, 21, 32, col), 30, hat === 'dome' ? 43 : 31, 14);
      addPart(fig, makeSphere(72, 62, 66, M.cream), 0, 70, 0);
      addPart(fig, makeSphere(9, 11, 6, M.ink), -13, 72, 31);
      addPart(fig, makeSphere(9, 11, 6, M.ink), 13, 72, 31);
      addPart(fig, makeSphere(14, 9, 8, M.blush), -21, 63, 28);
      addPart(fig, makeSphere(14, 9, 8, M.blush), 21, 63, 28);
      if (hat === 'gable') {
        addPart(fig, makeGablePrism(62, 32, 54, M.cobalt), 0, 110, 0);
        addPart(fig, makeSphere(15, 15, 15, M.ochre), 0, 129, 0);
      } else if (hat === 'dome') {
        addPart(fig, makeSphere(64, 36, 64, M.terracotta), 0, 99, 0);
        addPart(fig, makeSphere(15, 15, 15, M.ochre), 0, 121, 0);
      } else if (hat === 'block') {
        addPart(fig, makeRoundedBox(52, 20, 52, 8, M.ochre), 0, 105, 0);
        addPart(fig, makeRoundedBox(42, 9, 16, 4, M.sage), 0, 97, 22);
      } else {
        addPart(fig, makeSphere(64, 32, 62, M.sage), 0, 99, 0);
        addPart(fig, makeSphere(20, 20, 15, M.sage), -22, 111, 0);
        addPart(fig, makeSphere(20, 20, 15, M.sage), 22, 111, 0);
      }
      root.add(fig);
      interactives.push(fig);
    }
  }

  const bounds = new THREE.Box3();
  bounds.expandByObject(root);
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  bounds.getSize(size);
  bounds.getCenter(center);

  return { sceneId, root, interactives, stateRefs, bounds, size, center };
}
