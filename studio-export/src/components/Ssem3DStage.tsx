import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

export type SsemSceneId = 'assets' | 'courtyard' | 'village' | 'dispenser' | 'lobby';

export interface Ssem3DLabel {
  targetName: string;
  text: string;
  badge?: string;
  colorHex?: string;
  status?: string;
  statusTone?: 'ready' | 'joined';
}

interface Ssem3DStageProps {
  sceneId: SsemSceneId;
  selectedName?: string | null;
  activeLevel?: number;
  dispenserState?: 'unopened' | 'progress' | 'completed';
  labels?: Ssem3DLabel[];
  onSelect?: (name: string) => void;
  className?: string;
}

const PALETTE = {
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

function makeMat(hex: string, roughness = 0.84, opacity = 1) {
  return new THREE.MeshStandardMaterial({
    color: new THREE.Color(hex),
    roughness,
    metalness: 0.02,
    transparent: opacity < 1,
    opacity,
  });
}

function makeRoundedBox(w: number, h: number, d: number, r: number, mat: THREE.Material) {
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
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(1, h - bevel * 2),
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 3,
  });
  geo.rotateX(-Math.PI / 2);
  geo.center();
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function makeGablePrism(w: number, h: number, d: number, mat: THREE.Material) {
  const shape = new THREE.Shape();
  shape.moveTo(-w / 2, -h / 2);
  shape.lineTo(w / 2, -h / 2);
  shape.lineTo(0, h / 2);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: d,
    bevelEnabled: true,
    bevelThickness: 4,
    bevelSize: 4,
    bevelSegments: 2,
  });
  geo.center();
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function makeCyl(r: number, h: number, mat: THREE.Material, seg = 28) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, seg), mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function makeCone(r: number, h: number, mat: THREE.Material, seg = 28) {
  const mesh = new THREE.Mesh(new THREE.ConeGeometry(r, h, seg), mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function makeSphere(w: number, h: number, d: number, mat: THREE.Material) {
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(0.5, 24, 18), mat);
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

type Mats = ReturnType<typeof createMaterials>;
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

export const Ssem3DStage: React.FC<Ssem3DStageProps> = ({
  sceneId,
  selectedName = null,
  activeLevel = 6,
  dispenserState = 'unopened',
  labels = [],
  onSelect,
  className = '',
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const ctrlRef = useRef<{
    setHighlight: (name: string | null) => void;
    movePawnTo: (lvlIdx: number) => void;
    setState: (st: 'unopened' | 'progress' | 'completed') => void;
  } | null>(null);
  const onSelectRef = useRef(onSelect);
  onSelectRef.current = onSelect;
  const labelsRef = useRef<Ssem3DLabel[]>(labels);
  labelsRef.current = labels;
  const labelElsRef = useRef<(HTMLDivElement | null)[]>([]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const width = Math.max(container.clientWidth, 280);
    const height = Math.max(container.clientHeight, 260);
    const scene = new THREE.Scene();
    const M = createMaterials();

    const interactives: THREE.Object3D[] = [];
    const stateRefs: {
      pawn?: THREE.Group;
      pawnTarget?: THREE.Vector3;
      levelCoords?: number[][];
      collectible?: THREE.Group;
      dome?: THREE.Mesh;
    } = {};

    let frustum = 400;
    let camPos = [-280, 280, 660];
    let target = [0, 65, 0];

    if (sceneId === 'assets') {
      addPart(scene, makeRoundedBox(1260, 20, 400, 12, M.cream), 0, -10, 0);
      const items = [
        buildStripedGable(M, 'daily', 1),
        buildArchPavilion(M, 'multiplayer', 1),
        buildModularBlock(M, 'solo', 1),
        buildConnectedVillage(M, 'community', 1),
        buildWhimsicalTower(M, 'studio', 1),
      ];
      items.forEach((item, idx) => {
        item.position.set((idx - 2) * 235, 0, 0);
        scene.add(item);
        interactives.push(item);
      });
      frustum = 420;
      camPos = [-260, 270, 680];
      target = [0, 75, 0];
    } else if (sceneId === 'courtyard') {
      addPart(scene, makeCyl(540, 32, M.stone), 0, -16, 0);
      addPart(scene, makeCyl(215, 24, M.sage), -230, 12, -125);
      addPart(scene, makeCyl(205, 32, M.cream), 245, 16, -105);
      const pts = [[-300, 135], [-210, 155], [-120, 125], [-35, 75], [40, 35], [120, 18], [200, 52], [275, 88], [295, 20], [265, -48]];
      pts.forEach(([px, pz], i) => addPart(scene, makeCyl(24, 9, i % 2 === 0 ? M.cream : M.ochre), px, 4.5, pz));

      const c1 = buildStripedGable(M, 'ch1', 0.88); c1.position.set(-330, 0, 105); c1.rotation.y = 0.32;
      const c2 = buildArchPavilion(M, 'ch2', 0.86); c2.position.set(-230, 24, -125); c2.rotation.y = 0.22;
      const c3 = buildModularBlock(M, 'ch3', 0.86); c3.position.set(18, 0, -85); c3.rotation.y = -0.14;
      const c4 = buildConnectedVillage(M, 'ch4', 0.86); c4.position.set(168, 0, 138); c4.rotation.y = -0.28;
      const c5 = buildWhimsicalTower(M, 'ch5', 0.88); c5.position.set(245, 32, -105); c5.rotation.y = -0.32;
      [c1, c2, c3, c4, c5].forEach((c) => { scene.add(c); interactives.push(c); });
      [[-395, 0, -35, 1], [-125, 0, -230, 0.85], [115, 0, -240, 1.05], [370, 0, 130, 0.9], [-75, 0, 240, 0.8], [395, 0, -35, 0.95]].forEach(
        ([tx, ty, tz, s], i) => scene.add(buildTree(M, tx, ty, tz, s, i % 2 === 1))
      );
      frustum = 430;
      camPos = [-320, 340, 640];
      target = [0, 50, 0];
    } else if (sceneId === 'village') {
      addPart(scene, makeRoundedBox(900, 28, 660, 38, M.stone), 0, -14, 0);
      addPart(scene, makeRoundedBox(800, 6, 68, 3, M.cream), 0, 3, 0);
      addPart(scene, makeRoundedBox(68, 6, 580, 3, M.cream), 0, 3.8, 0);
      const e1 = buildStripedGable(M, 'Exhibit_01', 0.82); e1.position.set(-220, 0, -155);
      const e2 = buildArchPavilion(M, 'Exhibit_02', 0.82); e2.position.set(220, 0, -155);
      const e3 = buildModularBlock(M, 'Exhibit_03', 0.82); e3.position.set(-220, 0, 155);
      const e4 = buildWhimsicalTower(M, 'Exhibit_04', 0.82); e4.position.set(220, 0, 155);
      [e1, e2, e3, e4].forEach((e) => scene.add(e));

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
        scene.add(disk);
        interactives.push(disk);
      });

      const pawn = new THREE.Group();
      addPart(pawn, makeCyl(18, 32, M.cobalt), 0, 26, 0);
      addPart(pawn, makeSphere(32, 32, 32, M.cobalt), 0, 52, 0);
      addPart(pawn, makeSphere(14, 14, 14, M.ochre), 0, 74, 0);
      const initCoord = levelCoords[Math.max(0, Math.min(7, activeLevel - 1))];
      pawn.position.set(initCoord[0], 0, initCoord[1]);
      scene.add(pawn);
      stateRefs.pawn = pawn;
      stateRefs.pawnTarget = new THREE.Vector3(initCoord[0], 0, initCoord[1]);

      [[-345, -210, 0.95], [345, -210, 0.9], [-345, 210, 0.9], [345, 210, 1.0]].forEach(
        ([tx, tz, s], i) => scene.add(buildTree(M, tx, 0, tz, s, i % 2 === 1))
      );
      frustum = 450;
      camPos = [-340, 380, 640];
      target = [0, 45, 0];
    } else if (sceneId === 'dispenser') {
      addPart(scene, makeCyl(210, 16, M.cream), 0, -8, 0);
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
      scene.add(body);

      const dial = new THREE.Group();
      dial.name = 'Dispenser_Dial';
      addPart(dial, makeCyl(22, 16, M.terracotta), 0, 96, 76, Math.PI / 2, 0, 0);
      addPart(dial, makeRoundedBox(34, 10, 10, 4, M.ochre), 0, 96, 86);
      scene.add(dial);

      const hatch = new THREE.Group();
      hatch.name = 'Dispenser_Hatch';
      addPart(hatch, makeRoundedBox(62, 34, 16, 10, M.ink), 0, 46, 72);
      addPart(hatch, makeRoundedBox(46, 22, 10, 8, M.sage), 0, 46, 78);
      scene.add(hatch);

      const slot = buildStripedGable(M, 'Collectible_Slot', 0.28);
      slot.position.set(112, 0, 68);
      scene.add(slot);
      stateRefs.collectible = slot;
      interactives.push(body, dial, hatch, slot);
      frustum = 230;
      camPos = [-210, 210, 420];
      target = [10, 125, 0];
    } else {
      // lobby: 4 cute blushing SSEM art-toy characters around drafting table
      addPart(scene, makeCyl(305, 10, M.stone), 0, -5, 0);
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
      scene.add(table);

      const chars: [string, number, number, THREE.Material, string, number][] = [
        ['Figure_P1', -174, 0, M.cobalt, 'gable', 1.28],
        ['Figure_P2', 174, 0, M.terracotta, 'dome', -Math.PI / 2],
        ['Figure_P3', 0, -174, M.ochre, 'block', 0],
        ['Figure_P4', 0, 174, M.sage, 'ears', 2.7],
      ];
      for (const [name, cx, cz, col, hat, yaw] of chars) {
        addPart(scene, makeCyl(40, 20, col), cx, 10, cz);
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
        scene.add(fig);
        interactives.push(fig);
      }
      frustum = 265;
      camPos = [-220, 230, 440];
      target = [0, 62, 0];
    }

    const aspect = width / height;
    const box = new THREE.Box3();
    (interactives.length ? interactives : [scene]).forEach((obj) => box.expandByObject(obj));
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);

    const fitFrustum = Math.max(frustum, size.y * 0.78, (size.x * 0.62) / Math.max(aspect, 0.5));
    const camera = new THREE.OrthographicCamera(
      -fitFrustum * aspect, fitFrustum * aspect, fitFrustum, -fitFrustum, 1, 5000
    );
    camera.position.set(camPos[0], camPos[1], camPos[2]);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    renderer.setClearColor(0x000000, 0);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(center.x, target[1] ?? center.y, center.z);
    controls.enableDamping = !reducedMotion;
    controls.dampingFactor = 0.08;
    controls.minZoom = 0.7;
    controls.maxZoom = 1.85;
    controls.maxPolarAngle = Math.PI * 0.47;
    controls.update();

    scene.add(new THREE.HemisphereLight('#FFF8EE', '#D8CFC0', 1.25));
    const dir = new THREE.DirectionalLight('#FFF5E6', 1.35);
    dir.position.set(420, 720, 520);
    dir.castShadow = true;
    dir.shadow.mapSize.set(1024, 1024);
    dir.shadow.camera.left = -650;
    dir.shadow.camera.right = 650;
    dir.shadow.camera.top = 650;
    dir.shadow.camera.bottom = -650;
    scene.add(dir);

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let hovered: THREE.Object3D | null = null;
    let currentSelected: string | null = selectedName;
    let rafId = 0;
    let clock = 0;

    function findInteractiveRoot(obj: THREE.Object3D | null): THREE.Object3D | null {
      let cur = obj;
      while (cur) {
        if (interactives.includes(cur)) return cur;
        cur = cur.parent;
      }
      return null;
    }

    function applyScaleStates() {
      interactives.forEach((obj) => {
        if (!obj.userData.baseScale) obj.userData.baseScale = obj.scale.x;
        const isSel = obj.name === currentSelected;
        const isHov = obj === hovered;
        const mult = isSel ? 1.1 : isHov ? 1.06 : 1.0;
        if (!reducedMotion) obj.scale.setScalar(obj.userData.baseScale * mult);
      });
    }

    function onPointerMove(e: PointerEvent) {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(interactives, true);
      hovered = hits.length ? findInteractiveRoot(hits[0].object) : null;
      applyScaleStates();
      renderer.domElement.style.cursor = hovered ? 'pointer' : 'grab';
    }

    function onClick() {
      if (!hovered) return;
      currentSelected = hovered.name;
      applyScaleStates();
      if (!reducedMotion) {
        const baseY = hovered.userData.baseY ?? hovered.position.y;
        hovered.userData.baseY = baseY;
        hovered.position.y = baseY + 14;
        window.setTimeout(() => { if (hovered) hovered.position.y = baseY; }, 160);
      }
      if (onSelectRef.current) onSelectRef.current(hovered.name);
    }

    const ro = new ResizeObserver(() => {
      const w = Math.max(container.clientWidth, 280);
      const h = Math.max(container.clientHeight, 260);
      const a = w / h;
      const f = Math.max(frustum, size.y * 0.78, (size.x * 0.62) / Math.max(a, 0.5));
      camera.left = -f * a;
      camera.right = f * a;
      camera.top = f;
      camera.bottom = -f;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    ro.observe(container);

    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('click', onClick);

    ctrlRef.current = {
      setHighlight(name) {
        currentSelected = name;
        applyScaleStates();
      },
      movePawnTo(idx) {
        if (stateRefs.levelCoords && stateRefs.pawnTarget && stateRefs.levelCoords[idx]) {
          const [lx, lz] = stateRefs.levelCoords[idx];
          stateRefs.pawnTarget.set(lx, 0, lz);
        }
      },
      setState(st) {
        if (stateRefs.collectible) {
          if (st === 'completed') {
            stateRefs.collectible.scale.setScalar(0.55);
            stateRefs.collectible.position.set(118, 0, 74);
          } else {
            stateRefs.collectible.scale.setScalar(0.28);
            stateRefs.collectible.position.set(112, 0, 68);
          }
        }
        if (stateRefs.dome) {
          stateRefs.dome.position.y = st === 'progress' ? 228 : 200;
        }
      },
    };

    const projVec = new THREE.Vector3();

    function tick() {
      rafId = requestAnimationFrame(tick);
      clock += 0.05;
      if (stateRefs.pawn && stateRefs.pawnTarget && !reducedMotion) {
        stateRefs.pawn.position.x += (stateRefs.pawnTarget.x - stateRefs.pawn.position.x) * 0.12;
        stateRefs.pawn.position.z += (stateRefs.pawnTarget.z - stateRefs.pawn.position.z) * 0.12;
        stateRefs.pawn.position.y = Math.abs(Math.sin(clock)) * 4;
      }
      controls.update();
      renderer.render(scene, camera);

      const curLabels = labelsRef.current;
      if (curLabels.length > 0 && container) {
        const w = container.clientWidth || renderer.domElement.clientWidth;
        const h = container.clientHeight || renderer.domElement.clientHeight;
        curLabels.forEach((lbl, idx) => {
          const el = labelElsRef.current[idx];
          if (!el) return;
          const targetObj = interactives.find((o) => o.name === lbl.targetName);
          if (!targetObj) {
            el.style.opacity = '0';
            return;
          }
          projVec.set(targetObj.position.x, targetObj.position.y + 175, targetObj.position.z);
          projVec.project(camera);
          const x = (projVec.x * 0.5 + 0.5) * w;
          const y = (-projVec.y * 0.5 + 0.5) * h;
          el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -100%)`;
          el.style.opacity = '1';
        });
      }
    }
    tick();

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('click', onClick);
      renderer.dispose();
      ctrlRef.current = null;
    };
  }, [sceneId]);

  useEffect(() => {
    ctrlRef.current?.setHighlight(selectedName ?? null);
  }, [selectedName]);

  useEffect(() => {
    ctrlRef.current?.movePawnTo(Math.max(0, activeLevel - 1));
  }, [activeLevel]);

  useEffect(() => {
    ctrlRef.current?.setState(dispenserState);
  }, [dispenserState]);

  return (
    <div className={`relative w-full h-full min-h-[200px] overflow-visible ${className}`}>
      <div
        ref={containerRef}
        className="w-full h-full overflow-visible"
        aria-label={`Interactive 3D ${sceneId} scene`}
      />
      {labels.map((lbl, idx) => (
        <div
          key={`${lbl.targetName}-${idx}`}
          ref={(el) => {
            labelElsRef.current[idx] = el;
          }}
          className="pointer-events-none absolute top-0 left-0 z-10 opacity-0 transition-opacity duration-150 flex flex-col items-center gap-1"
        >
          {lbl.status && (
            <span
              className={`px-2 py-0.5 rounded-full border border-ink-charcoal font-mono text-[9px] font-bold uppercase leading-none shadow-[1px_1px_0px_0px_#1E1B15] ${
                lbl.statusTone === 'joined'
                  ? 'bg-light-mustard-container text-light-on-mustard-container'
                  : 'bg-light-tertiary-container text-light-on-tertiary-container'
              }`}
            >
              {lbl.status}
            </span>
          )}
          <div className="bg-bg-paper border-2 border-ink-charcoal rounded-sm px-2 py-0.5 shadow-hard-sm whitespace-nowrap flex items-center gap-1.5">
            {lbl.badge && (
              <span
                className="font-mono text-[10px] font-bold text-white px-1 py-0.2 rounded-[2px] leading-tight"
                style={{ backgroundColor: lbl.colorHex || '#141414' }}
              >
                {lbl.badge}
              </span>
            )}
            <span className="font-body text-[11px] font-bold text-ink-charcoal leading-tight">
              {lbl.text}
            </span>
          </div>
        </div>
      ))}
    </div>
  );
};
