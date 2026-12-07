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

function createMaterials() {
  return {
    cobalt: makeMat(PALETTE.cobalt, 0.82),
    terracotta: makeMat(PALETTE.terracotta, 0.82),
    ochre: makeMat(PALETTE.ochre, 0.82),
    sage: makeMat(PALETTE.sage, 0.84),
    cream: makeMat(PALETTE.cream, 0.86),
    stone: makeMat(PALETTE.stone, 0.88),
    ink: makeMat(PALETTE.ink, 0.78),
    blush: makeMat(PALETTE.blush, 0.85),
    wood: makeMat(PALETTE.wood, 0.84),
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
  const geo = getCachedGeo(`gable:${w}:${h}:${d}`, () => {
    const shape = new THREE.Shape();
    shape.moveTo(-w / 2, -h / 2);
    shape.lineTo(w / 2, -h / 2);
    shape.lineTo(0, h / 2);
    shape.closePath();
    const g = new THREE.ExtrudeGeometry(shape, {
      depth: d,
      bevelEnabled: true,
      bevelThickness: 4,
      bevelSize: 4,
      bevelSegments: 2,
    });
    g.center();
    return g;
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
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
  addPart(g, makeRoundedBox(160, 12, 140, 5, M.ink), 0, 6, 0);
  addPart(g, makeRoundedBox(136, 90, 116, 14, M.cream), 0, 57, 0);
  addPart(g, makeGablePrism(160, 74, 130, M.cobalt), 0, 136, 0);
  for (let i = -2; i <= 2; i++) {
    const mat = i % 2 === 0 ? M.terracotta : M.cream;
    addPart(g, makeRoundedBox(11, 76, 11, 4, mat), -36, 138, i * 24, 0, 0, -0.76);
    addPart(g, makeRoundedBox(11, 76, 11, 4, mat), 36, 138, i * 24, 0, 0, 0.76);
  }
  addPart(g, makeRoundedBox(48, 66, 14, 18, M.terracotta), -16, 44, 58);
  addPart(g, makeRoundedBox(32, 52, 10, 14, M.ink), -16, 40, 64);
  addPart(g, makeCyl(15, 12, M.ochre), 30, 70, 58, Math.PI / 2, 0, 0);
  addPart(g, makeCyl(12, 42, M.sage), 34, 162, -20);
  g.scale.setScalar(scale);
  return g;
}

function buildArchPavilion(M: Mats, name = 'Pavilion_RoundedArch', scale = 1) {
  const g = new THREE.Group();
  g.name = name;
  addPart(g, makeCyl(80, 14, M.ink), 0, 7, 0);
  addPart(g, makeCyl(68, 86, M.terracotta), 0, 57, 0);
  addPart(g, makeRoundedBox(68, 76, 32, 28, M.cream), 0, 52, 50);
  addPart(g, makeRoundedBox(44, 60, 18, 18, M.cobalt), 0, 44, 60);
  addPart(g, makeSphere(136, 84, 136, M.cobalt), 0, 110, 0);
  addPart(g, makeSphere(30, 30, 30, M.ochre), 0, 160, 0);
  addPart(g, makeCyl(11, 74, M.sage), -62, 50, 20);
  addPart(g, makeCyl(11, 74, M.sage), 62, 50, 20);
  g.scale.setScalar(scale);
  return g;
}

function buildModularBlock(M: Mats, name = 'House_ModularBlock', scale = 1) {
  const g = new THREE.Group();
  g.name = name;
  addPart(g, makeRoundedBox(160, 12, 140, 5, M.ink), 0, 6, 0);
  addPart(g, makeRoundedBox(140, 68, 120, 14, M.ochre), 0, 46, 0);
  addPart(g, makeRoundedBox(96, 62, 90, 14, M.cream), -16, 108, -5);
  addPart(g, makeRoundedBox(60, 48, 72, 12, M.sage), 42, 98, 10);
  addPart(g, makeRoundedBox(70, 20, 66, 8, M.cobalt), -16, 144, -5);
  addPart(g, makeRoundedBox(44, 52, 12, 18, M.cobalt), 24, 38, 59);
  addPart(g, makeRoundedBox(30, 40, 10, 12, M.ink), 24, 34, 65);
  addPart(g, makeRoundedBox(48, 34, 12, 12, M.terracotta), -16, 110, 38);
  addPart(g, makeRoundedBox(32, 22, 10, 6, M.ink), -16, 110, 44);
  g.scale.setScalar(scale);
  return g;
}

function buildConnectedVillage(M: Mats, name = 'Village_Connected', scale = 1) {
  const g = new THREE.Group();
  g.name = name;
  addPart(g, makeRoundedBox(182, 12, 140, 7, M.ink), 0, 6, 0);
  addPart(g, makeRoundedBox(68, 70, 78, 12, M.cream), -44, 47, 8);
  addPart(g, makeGablePrism(82, 50, 88, M.cobalt), -44, 104, 8);
  addPart(g, makeRoundedBox(48, 38, 52, 10, M.sage), 0, 60, -10);
  addPart(g, makeRoundedBox(68, 88, 78, 12, M.ochre), 44, 56, -4);
  addPart(g, makeGablePrism(82, 52, 88, M.terracotta), 44, 124, -4);
  addPart(g, makeRoundedBox(52, 44, 50, 12, M.terracotta), 8, 34, 34);
  addPart(g, makeRoundedBox(26, 36, 10, 10, M.ink), -44, 30, 46);
  addPart(g, makeCyl(7, 32, M.ink), -72, 28, 42);
  addPart(g, makeSphere(38, 42, 38, M.sage), -72, 56, 42);
  g.scale.setScalar(scale);
  return g;
}

function buildWhimsicalTower(M: Mats, name = 'Tower_Whimsical', scale = 1) {
  const g = new THREE.Group();
  g.name = name;
  addPart(g, makeCyl(74, 12, M.ink), 0, 6, 0);
  addPart(g, makeCyl(60, 78, M.cobalt), 0, 51, 0);
  addPart(g, makeCyl(58, 18, M.ochre), 0, 94, 0);
  addPart(g, makeCyl(44, 66, M.cream), 0, 132, 0);
  addPart(g, makeCyl(52, 16, M.sage), 0, 170, 0);
  addPart(g, makeCone(46, 60, M.terracotta), 0, 206, 0);
  addPart(g, makeSphere(24, 24, 24, M.ochre), 0, 242, 0);
  addPart(g, makeRoundedBox(38, 50, 16, 16, M.cream), 0, 38, 54);
  addPart(g, makeRoundedBox(24, 38, 10, 10, M.ink), 0, 33, 60);
  addPart(g, makeCyl(14, 14, M.terracotta), 0, 134, 40, Math.PI / 2, 0, 0);
  g.scale.setScalar(scale);
  return g;
}

function buildTree(M: Mats, x: number, y: number, z: number, s = 1, ochre = false) {
  const g = new THREE.Group();
  addPart(g, makeCyl(7 * s, 32 * s, M.ink), 0, 16 * s, 0);
  addPart(g, makeSphere(46 * s, 50 * s, 46 * s, ochre ? M.ochre : M.sage), 0, 48 * s, 0);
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
  addPart(group, makeSphere(26, 23, 24, col), 0, 14, 0);
  const leftFoot = addPart(group, makeSphere(8, 6, 11, M.ink), -6, 3, 5);
  const rightFoot = addPart(group, makeSphere(8, 6, 11, M.ink), 6, 3, 5);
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

  return { group, leftFoot, rightFoot, leftArm, rightArm, head };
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
    // Living Miniature Town Base + Raised Terraces + Connecting Cobble Path
    addPart(root, makeRoundedBox(1320, 22, 520, 48, M.stone), 0, -11, 10);
    addPart(root, makeRoundedBox(1220, 6, 440, 38, M.cream), 0, 2, 10);
    addPart(root, makeCyl(110, 8, M.sage), 0, 5, 65);
    addPart(root, makeCyl(62, 10, M.ochre), 0, 7, 65);
    // Raised terraces for Solo & Studio
    addPart(root, makeRoundedBox(235, 16, 210, 18, M.stone), 0, 8, -22);
    addPart(root, makeRoundedBox(220, 14, 200, 18, M.stone), 475, 7, -14);

    // Winding stepping stones connecting all 5 pavilions
    const pathPts: [number, number][] = [
      [-455, 85], [-380, 95], [-305, 92], [-225, 96], [-150, 82],
      [-75, 72], [0, 88], [75, 80], [150, 92], [230, 98], [315, 88], [395, 86], [465, 82],
    ];
    pathPts.forEach(([px, pz], idx) => {
      addPart(root, makeCyl(16, 4, idx % 2 === 0 ? M.cream : M.ochre), px, 5.5, pz);
    });

    // 5 Pavilions with varied natural orientation, depth & terrace height
    const bDaily = buildStripedGable(M, 'daily', 1.06);
    bDaily.position.set(-470, 0, -24);
    bDaily.rotation.y = 0.14;

    const bMulti = buildArchPavilion(M, 'multiplayer', 1.04);
    bMulti.position.set(-235, 0, 24);
    bMulti.rotation.y = -0.1;

    const bSolo = buildModularBlock(M, 'solo', 1.05);
    bSolo.position.set(0, 16, -22);
    bSolo.rotation.y = 0.04;

    const bComm = buildConnectedVillage(M, 'community', 1.04);
    bComm.position.set(240, 0, 24);
    bComm.rotation.y = -0.12;

    const bStudio = buildWhimsicalTower(M, 'studio', 1.06);
    bStudio.position.set(475, 14, -14);
    bStudio.rotation.y = -0.18;

    [bDaily, bMulti, bSolo, bComm, bStudio].forEach((item) => {
      root.add(item);
      interactives.push(item);
    });

    // Miniature town props (trees, bushes, benches, mailbox, windmill)
    [
      [-585, 0, -65, 1.05, false],
      [-355, 0, -90, 0.9, true],
      [-115, 0, -105, 0.95, false],
      [125, 0, -95, 1.0, true],
      [355, 0, -88, 0.88, false],
      [585, 0, -45, 1.0, true],
      [-555, 0, 125, 0.8, true],
      [560, 0, 118, 0.85, false],
    ].forEach(([tx, ty, tz, s, ochre]) =>
      root.add(buildTree(M, tx as number, ty as number, tz as number, s as number, Boolean(ochre)))
    );

    root.add(buildMailbox(M, -385, 4, 72));
    root.add(buildBench(M, -42, 6, 118, 0.12));
    root.add(buildBench(M, 42, 6, 118, -0.12));

    const { holder, rotor } = buildWindmill(M, 475, 158, 36);
    root.add(holder);
    stateRefs.windmill = rotor;

    // 7 Living Toy Residents (strictly decorative world citizens)
    const rPostman = buildResident(M, M.cobalt, M.terracotta, 'parcel');
    rPostman.group.position.set(-450, 4, 78);
    root.add(rPostman.group);

    const rWaverA = buildResident(M, M.terracotta, M.cobalt, 'none');
    rWaverA.group.position.set(-255, 4, 118);
    rWaverA.group.rotation.y = 0.6;
    root.add(rWaverA.group);

    const rWaverB = buildResident(M, M.sage, M.ochre, 'none');
    rWaverB.group.position.set(-212, 4, 116);
    rWaverB.group.rotation.y = -0.6;
    root.add(rWaverB.group);

    const rTraveler = buildResident(M, M.ochre, M.cobalt, 'backpack');
    rTraveler.group.position.set(-10, 6, 90);
    root.add(rTraveler.group);

    const rComm = buildResident(M, M.sage, M.terracotta, 'parcel');
    rComm.group.position.set(220, 4, 108);
    root.add(rComm.group);

    const rArtist = buildResident(M, M.cobalt, M.ochre, 'palette');
    rArtist.group.position.set(420, 4, 86);
    root.add(rArtist.group);

    const rSitter = buildResident(M, M.terracotta, M.sage, 'none');
    rSitter.group.position.set(-42, 12, 120);
    root.add(rSitter.group);

    stateRefs.residents = [
      {
        ...rPostman,
        waypoints: [[-390, 4, 78], [-465, 4, 62], [-435, 4, 96]],
        wpIdx: 0,
        speed: 24,
        phase: 0.2,
        idleUntil: 0,
        mode: 'walk',
        nearPavilion: 'daily',
      },
      {
        ...rWaverA,
        waypoints: [[-255, 4, 118]],
        wpIdx: 0,
        speed: 0,
        phase: 0.5,
        idleUntil: 0,
        mode: 'wave',
        nearPavilion: 'multiplayer',
      },
      {
        ...rWaverB,
        waypoints: [[-212, 4, 116]],
        wpIdx: 0,
        speed: 0,
        phase: 2.1,
        idleUntil: 0,
        mode: 'wave',
        nearPavilion: 'multiplayer',
      },
      {
        ...rTraveler,
        waypoints: [[-130, 5, 84], [0, 6, 88], [130, 5, 88]],
        wpIdx: 1,
        speed: 26,
        phase: 1.4,
        idleUntil: 0,
        mode: 'walk',
        nearPavilion: 'solo',
      },
      {
        ...rComm,
        waypoints: [[180, 4, 104], [275, 4, 106], [235, 4, 128]],
        wpIdx: 1,
        speed: 22,
        phase: 3.1,
        idleUntil: 0,
        mode: 'walk',
        nearPavilion: 'community',
      },
      {
        ...rArtist,
        waypoints: [[390, 4, 86], [465, 4, 86]],
        wpIdx: 1,
        speed: 20,
        phase: 4.0,
        idleUntil: 0,
        mode: 'walk',
        nearPavilion: 'studio',
      },
      {
        ...rSitter,
        waypoints: [[-42, 12, 120]],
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
