import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { CellState, PlayerId } from '../types/game';

interface VoxelSculptureStageProps {
  solution: number[][];
  finalBoard: CellState[][];
  isCoop: boolean;
  owners: Record<string, PlayerId>;
  replaySignal?: number;
}

const OWNER_COLORS: Record<PlayerId, string> = {
  1: '#1844B8',
  2: '#D85A32',
  3: '#6F9D95',
  4: '#DFC662',
};

export const VoxelSculptureStage: React.FC<VoxelSculptureStageProps> = ({
  solution,
  finalBoard,
  isCoop,
  owners,
  replaySignal = 0,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [revealDone, setRevealDone] = useState(false);
  const skipRef = useRef(false);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    skipRef.current = reduced;
    setRevealDone(reduced);

    const w = Math.max(container.clientWidth, 260);
    const h = Math.max(container.clientHeight, 260);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(w, h);
    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.06;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    // 3-Point Soft Studio Toy Lighting
    scene.add(new THREE.HemisphereLight('#FFFBF4', '#DDD3C4', 1.55));
    const key = new THREE.DirectionalLight('#FFF6EA', 1.25);
    key.position.set(18, 28, 22);
    scene.add(key);
    const fill = new THREE.DirectionalLight('#EAF2FF', 0.55);
    fill.position.set(-20, 14, 18);
    scene.add(fill);
    const rim = new THREE.DirectionalLight('#FFF0D6', 0.48);
    rim.position.set(-12, 22, -24);
    scene.add(rim);

    const size = solution.length;
    const camera = new THREE.PerspectiveCamera(34, w / h, 0.1, 300);

    const sculptureGroup = new THREE.Group();
    scene.add(sculptureGroup);

    const plinthGeo = new THREE.CylinderGeometry(size * 0.68, size * 0.72, 0.7, 36);
    const plinthMat = new THREE.MeshStandardMaterial({ color: '#FAF7F2', roughness: 0.88 });
    const plinth = new THREE.Mesh(plinthGeo, plinthMat);
    plinth.position.set(0, -0.35, 0);
    sculptureGroup.add(plinth);

    const voxelGeo = new THREE.BoxGeometry(0.92, 0.92, 0.92);
    const mats: Record<string, THREE.MeshStandardMaterial> = {
      1: new THREE.MeshStandardMaterial({ color: OWNER_COLORS[1], roughness: 0.76 }),
      2: new THREE.MeshStandardMaterial({ color: OWNER_COLORS[2], roughness: 0.76 }),
      3: new THREE.MeshStandardMaterial({ color: OWNER_COLORS[3], roughness: 0.76 }),
      4: new THREE.MeshStandardMaterial({ color: OWNER_COLORS[4], roughness: 0.76 }),
    };

    // Build real 3D pixel sculpture standing upright from the solved 2D Nonogram
    const blocks: { mesh: THREE.Mesh; targetY: number; rowOrder: number }[] = [];
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        const filled = finalBoard[r]?.[c] === 1 || solution[r][c] === 1;
        if (!filled) continue;
        const pid: PlayerId = isCoop ? owners[`${r},${c}`] || 1 : ((r < size * 0.35 ? 2 : 1) as PlayerId);
        const mesh = new THREE.Mesh(voxelGeo, mats[pid]);
        const wx = c - (size - 1) / 2;
        const wy = size - 1 - r + 0.46;
        // Subtle front/back relief on silhouette edges
        const wz = (c === 0 || c === size - 1 || r === size - 1) ? 0.24 : 0;
        mesh.position.set(wx, wy, wz);
        sculptureGroup.add(mesh);
        blocks.push({ mesh, targetY: wy, rowOrder: (size - 1 - r) / size });
      }
    }

    // Automatic Box3 camera framing so 10x10, 15x15, 20x20 & custom puzzles fill 65%-75% of the stage
    const bounds = new THREE.Box3().setFromObject(sculptureGroup);
    const center = bounds.getCenter(new THREE.Vector3());
    const boxSize = bounds.getSize(new THREE.Vector3());
    const maxDim = Math.max(boxSize.x, boxSize.y, boxSize.z, 4);
    const dist = (maxDim * 0.5) / Math.tan(THREE.MathUtils.degToRad(17)) * 1.44;
    camera.position.set(center.x + dist * 0.52, center.y + dist * 0.34, center.z + dist * 0.78);

    // Apply initial entrance offset after computing final target bounds
    blocks.forEach((b) => {
      b.mesh.position.y = reduced ? b.targetY : b.targetY + 5;
      b.mesh.scale.setScalar(reduced ? 1 : 0.05);
    });

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableZoom = false;
    controls.enableDamping = !reduced;
    controls.dampingFactor = 0.08;
    controls.target.copy(center);
    controls.update();

    const startTime = performance.now();
    const duration = 1100;
    let rafId = 0;
    let active = true;

    const ro = new ResizeObserver((entries) => {
      const rect = entries[0]?.contentRect;
      if (!rect || !rect.width || !rect.height) return;
      camera.aspect = rect.width / rect.height;
      camera.updateProjectionMatrix();
      renderer.setSize(rect.width, rect.height);
      renderer.render(scene, camera);
    });
    ro.observe(container);

    const tick = (now: number) => {
      if (!active) return;
      const elapsed = now - startTime;
      const globalT = skipRef.current ? 1 : Math.min(1, elapsed / duration);

      blocks.forEach((b) => {
        const localT = Math.max(0, Math.min(1, (globalT - b.rowOrder * 0.55) / 0.45));
        const ease = 1 - Math.pow(1 - localT, 3);
        b.mesh.position.y = b.targetY + (1 - ease) * 4;
        const s = Math.max(0.05, ease);
        b.mesh.scale.setScalar(s);
      });

      if (globalT >= 1 && !revealDone) {
        setRevealDone(true);
      }

      controls.update();
      renderer.render(scene, camera);
      if (globalT < 1 || !reduced) {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      active = false;
      cancelAnimationFrame(rafId);
      ro.disconnect();
      controls.dispose();
      plinthGeo.dispose();
      plinthMat.dispose();
      voxelGeo.dispose();
      Object.values(mats).forEach((m) => m.dispose());
      renderer.dispose();
    };
  }, [solution, finalBoard, isCoop, owners, replaySignal]);

  return (
    <div className="relative w-full h-[350px] sm:h-[430px] lg:h-[480px]">
      <div
        ref={containerRef}
        className="w-full h-full cursor-grab active:cursor-grabbing"
        aria-label="Interactive 3D Puzzle Sculpture generated from your solved Nonogram"
      />
      {!revealDone && (
        <button
          type="button"
          onClick={() => {
            skipRef.current = true;
            setRevealDone(true);
          }}
          className="absolute bottom-2 right-2 px-2.5 py-1 rounded bg-light-surface-container-lowest border-2 border-ink-charcoal font-mono text-[10px] uppercase cursor-pointer shadow-[2px_2px_0px_0px_#1E1B15]"
        >
          Skip Reveal
        </button>
      )}
    </div>
  );
};
