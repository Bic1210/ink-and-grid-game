import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { QualityTier } from '../types/game';
import { BuiltSceneRecord, buildSsemScene, getCacheStats } from './sceneBuilders';
import { LIGHTING_PRESETS, LightingPresetId, SCENE_CONFIGS, SsemSceneId } from './sceneConfigs';

export interface SceneCallbacks {
  onSelect?: (name: string) => void;
  onProjectLabels?: (camera: THREE.OrthographicCamera, width: number, height: number, interactives: THREE.Object3D[]) => void;
  onContextLost?: (lost: boolean) => void;
}

export interface ProjectedBoundsMetrics {
  minXPct: number;
  maxXPct: number;
  minYPct: number;
  maxYPct: number;
  widthPct: number;
  heightPct: number;
}

declare global {
  interface Window {
    __INK_GRID_PERF__?: {
      rendererCreations: number;
      sceneBuilds: number;
      renderCalls: number;
      activeScene: SsemSceneId | null;
      qualityTier: QualityTier;
      cachedGeometries: number;
      cachedMaterials: number;
      lastFrameMs: number;
      projectedBuildingsBounds?: ProjectedBoundsMetrics | null;
    };
  }
}

class UnifiedSceneManager {
  private renderer: THREE.WebGLRenderer | null = null;
  private scene = new THREE.Scene();
  private camera = new THREE.OrthographicCamera(-300, 300, 300, -300, 1, 5000);
  private hemiLight = new THREE.HemisphereLight('#FFFBF4', '#DDD3C4', 1.55);
  private dirLight = new THREE.DirectionalLight('#FFF6EA', 1.25);
  private fillLight = new THREE.DirectionalLight('#EAF2FF', 0.55);
  private rimLight = new THREE.DirectionalLight('#FFF0D6', 0.45);
  private controls: OrbitControls | null = null;

  private sceneCache = new Map<SsemSceneId, BuiltSceneRecord>();
  private activeRecord: BuiltSceneRecord | null = null;
  private activeToken = 0;
  private activeContainer: HTMLElement | null = null;
  private callbacks: SceneCallbacks = {};
  private resizeObserver: ResizeObserver | null = null;

  private raycaster = new THREE.Raycaster();
  private pointer = new THREE.Vector2();
  private hovered: THREE.Object3D | null = null;
  private selectedName: string | null = null;

  private qualityTier: QualityTier = 'balanced';
  private qualityListeners = new Set<(tier: QualityTier) => void>();
  private contextLost = false;
  private rafId = 0;
  private focusRafId = 0;
  private clock = 0;
  private activeUntilMs = 0;
  private slowFrames = 0;
  private lastTickMs = 0;
  private width = 320;
  private height = 260;

  private metrics = {
    rendererCreations: 0,
    sceneBuilds: 0,
    renderCalls: 0,
    lastFrameMs: 0,
  };

  constructor() {
    this.dirLight.castShadow = true;
    this.dirLight.shadow.mapSize.set(1024, 1024);
    this.dirLight.shadow.camera.left = -650;
    this.dirLight.shadow.camera.right = 650;
    this.dirLight.shadow.camera.top = 650;
    this.dirLight.shadow.camera.bottom = -650;
    this.fillLight.position.set(420, 320, 420);
    this.rimLight.position.set(-260, 480, -420);
    this.scene.add(this.hemiLight);
    this.scene.add(this.dirLight);
    this.scene.add(this.fillLight);
    this.scene.add(this.rimLight);

    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', () => {
        if (document.hidden) {
          this.stopLoop();
        } else if (this.activeContainer) {
          this.wakeFor(450);
        }
      });
    }
  }

  private ensureRenderer(): THREE.WebGLRenderer | null {
    if (this.contextLost) return null;
    if (this.renderer) return this.renderer;

    try {
      const r = new THREE.WebGLRenderer({
        antialias: this.qualityTier !== 'performance',
        alpha: true,
        powerPreference: 'high-performance',
      });
      r.setClearColor(0x000000, 0);
      r.outputColorSpace = THREE.SRGBColorSpace;
      r.shadowMap.enabled = this.qualityTier !== 'performance';
      r.shadowMap.type = THREE.PCFShadowMap;

      r.domElement.addEventListener('webglcontextlost', (e) => {
        e.preventDefault();
        this.contextLost = true;
        this.stopLoop();
        this.callbacks.onContextLost?.(true);
      });
      r.domElement.addEventListener('webglcontextrestored', () => {
        this.contextLost = false;
        this.callbacks.onContextLost?.(false);
        this.wakeFor(450);
      });

      r.domElement.addEventListener('pointermove', this.onPointerMove);
      r.domElement.addEventListener('click', this.onClick);

      const ctrl = new OrbitControls(this.camera, r.domElement);
      ctrl.enableZoom = false; // Prevent hijacking page wheel/scroll
      ctrl.enableDamping = true;
      ctrl.dampingFactor = 0.08;
      ctrl.maxPolarAngle = Math.PI * 0.47;
      ctrl.addEventListener('change', () => this.wakeFor(350));

      this.renderer = r;
      this.controls = ctrl;
      this.metrics.rendererCreations += 1;
      this.applyQualityToRenderer();
      return r;
    } catch {
      this.contextLost = true;
      this.callbacks.onContextLost?.(true);
      return null;
    }
  }

  private applyQualityToRenderer() {
    if (!this.renderer) return;
    const dpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;
    const targetDpr =
      this.qualityTier === 'high'
        ? Math.min(dpr, 2)
        : this.qualityTier === 'balanced'
          ? Math.min(dpr, 1.5)
          : 1;
    this.renderer.setPixelRatio(targetDpr);
    this.renderer.shadowMap.enabled = this.qualityTier !== 'performance';
    this.dirLight.castShadow = this.qualityTier !== 'performance';
    this.renderer.setSize(this.width, this.height);
    if (this.activeRecord?.stateRefs.residents) {
      const maxRes = this.qualityTier === 'performance' ? 3 : this.activeRecord.stateRefs.residents.length;
      this.activeRecord.stateRefs.residents.forEach((res, idx) => {
        res.group.visible = idx < maxRes;
      });
    }
    this.syncPerfGlobal();
  }

  setQualityTier(tier: QualityTier) {
    if (this.qualityTier === tier) return;
    this.qualityTier = tier;
    this.slowFrames = 0;
    this.applyQualityToRenderer();
    this.qualityListeners.forEach((cb) => cb(tier));
    if (tier !== 'fallback' && this.activeContainer) {
      this.wakeFor(350);
    } else if (tier === 'fallback') {
      this.stopLoop();
    }
  }

  subscribeQuality(cb: (tier: QualityTier) => void): () => void {
    this.qualityListeners.add(cb);
    return () => this.qualityListeners.delete(cb);
  }

  getQualityTier(): QualityTier {
    return this.qualityTier;
  }

  acquire(
    container: HTMLElement,
    sceneId: SsemSceneId,
    callbacks: SceneCallbacks
  ): number {
    const token = ++this.activeToken;
    this.activeContainer = container;
    this.callbacks = callbacks;
    this.hovered = null;

    if (this.qualityTier === 'fallback') {
      this.stopLoop();
      this.syncPerfGlobal();
      return token;
    }

    const renderer = this.ensureRenderer();
    if (!renderer) {
      this.syncPerfGlobal();
      return token;
    }

    if (renderer.domElement.parentElement !== container) {
      container.innerHTML = '';
      container.appendChild(renderer.domElement);
    }

    // Swap cached scene root cleanly
    if (this.activeRecord && this.activeRecord.sceneId !== sceneId) {
      this.scene.remove(this.activeRecord.root);
    }

    let record = this.sceneCache.get(sceneId);
    if (!record) {
      record = buildSsemScene(sceneId);
      this.sceneCache.set(sceneId, record);
      this.metrics.sceneBuilds += 1;
    }
    this.activeRecord = record;
    if (record.root.parent !== this.scene) {
      this.scene.add(record.root);
    }

    // Apply 3-Point Soft Toy Lighting Preset
    const cfg = SCENE_CONFIGS[sceneId];
    this.setLightingPreset(cfg.lightingPreset);

    // Apply Adaptive Camera Framing
    this.camera.position.set(...cfg.camPos);
    if (this.controls) {
      this.controls.target.set(record.center.x, cfg.target[1] ?? record.center.y, record.center.z);
      this.controls.minZoom = cfg.minZoom;
      this.controls.maxZoom = cfg.maxZoom;
      const reduced =
        typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      this.controls.enableDamping = !reduced && this.qualityTier !== 'performance';
      this.controls.update();
    }

    this.resizeObserver?.disconnect();
    this.resizeObserver = new ResizeObserver((entries) => {
      const rect = entries[0]?.contentRect;
      if (!rect) return;
      this.updateViewport(rect.width, rect.height);
    });
    this.resizeObserver.observe(container);
    this.updateViewport(container.clientWidth, container.clientHeight);
    this.applyScaleStates();
    this.renderOnce();
    this.wakeFor(cfg.continuousAnimation ? 999999 : 450);

    return token;
  }

  release(token: number) {
    if (token !== this.activeToken) return;
    if (this.focusRafId) {
      cancelAnimationFrame(this.focusRafId);
      this.focusRafId = 0;
    }
    this.camera.zoom = 1;
    this.camera.updateProjectionMatrix();
    this.resizeObserver?.disconnect();
    this.resizeObserver = null;
    this.stopLoop();
    this.activeContainer = null;
    this.callbacks = {};
  }

  /**
   * Spatial Camera Focus & Entrance Transition (Phase 8):
   * Smoothly eases camera target + zoom toward the clicked building, then invokes onDone.
   */
  focusAndEnter(targetName: string, onDone: () => void) {
    if (this.focusRafId) {
      cancelAnimationFrame(this.focusRafId);
      this.focusRafId = 0;
    }
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const obj = this.activeRecord?.interactives.find((o) => o.name === targetName);
    if (!obj || !this.controls || reduced || this.qualityTier === 'fallback' || this.qualityTier === 'performance') {
      onDone();
      return;
    }

    const startTarget = this.controls.target.clone();
    const endTarget = obj.position.clone();
    endTarget.y += 55;
    const startZoom = this.camera.zoom;
    const endZoom = 1.42;
    const baseScale = obj.userData.baseScale || obj.scale.x || 1;
    const startTime = performance.now();
    const duration = 260;

    const step = (now: number) => {
      const t = Math.min(1, (now - startTime) / duration);
      const ease = 1 - Math.pow(1 - t, 3);
      this.controls?.target.lerpVectors(startTarget, endTarget, ease);
      this.camera.zoom = startZoom + (endZoom - startZoom) * ease;
      this.camera.updateProjectionMatrix();
      const bounce = 1 + Math.sin(t * Math.PI) * 0.1;
      obj.scale.setScalar(baseScale * bounce);
      this.renderOnce();
      if (t < 1) {
        this.focusRafId = requestAnimationFrame(step);
      } else {
        this.focusRafId = 0;
        obj.scale.setScalar(baseScale);
        onDone();
      }
    };
    this.focusRafId = requestAnimationFrame(step);
  }

  setLobbyVisibleFigures(names: string[] | null) {
    if (!this.activeRecord || this.activeRecord.sceneId !== 'lobby') return;
    this.activeRecord.interactives.forEach((obj) => {
      obj.visible = names === null ? true : names.includes(obj.name);
    });
    this.renderOnce();
  }

  setHighlight(name: string | null) {
    this.selectedName = name;
    this.applyScaleStates();
    if (this.activeRecord?.sceneId === 'assets' && this.width < 640 && name && this.controls) {
      const obj = this.activeRecord.interactives.find((o) => o.name === name);
      if (obj) {
        this.controls.target.set(obj.position.x, obj.position.y + 70, obj.position.z);
        this.controls.update();
      }
    }
    this.wakeFor(250);
  }

  movePawnTo(idx: number) {
    if (!this.activeRecord) return;
    const { levelCoords, pawnTarget } = this.activeRecord.stateRefs;
    if (levelCoords && pawnTarget && levelCoords[idx]) {
      const [lx, lz] = levelCoords[idx];
      pawnTarget.set(lx, 0, lz);
      this.wakeFor(900);
    }
  }

  setDispenserState(st: 'unopened' | 'progress' | 'completed') {
    if (!this.activeRecord) return;
    const { collectible, dome } = this.activeRecord.stateRefs;
    if (collectible) {
      if (st === 'completed') {
        collectible.scale.setScalar(0.55);
        collectible.position.set(118, 0, 74);
      } else {
        collectible.scale.setScalar(0.28);
        collectible.position.set(112, 0, 68);
      }
    }
    if (dome) {
      dome.position.y = st === 'progress' ? 228 : 200;
    }
    this.renderOnce();
  }

  private updateViewport(rawW: number, rawH: number) {
    if (!this.renderer || !this.activeRecord) return;
    this.width = Math.max(Math.round(rawW), 240);
    this.height = Math.max(Math.round(rawH), 200);
    const aspect = this.width / this.height;
    const cfg = SCENE_CONFIGS[this.activeRecord.sceneId];
    const { size } = this.activeRecord;

    // Adaptive Scene Composition based on container aspect & bounding box
    const isMobileTown = this.activeRecord.sceneId === 'assets' && this.width < 640;
    const fitH = (size.y * 0.78) / cfg.paddingRatio;
    const fitW = (size.x * 0.54) / (Math.max(aspect, 0.5) * cfg.paddingRatio);
    const frustum = isMobileTown
      ? Math.max(275, size.y * 1.15)
      : Math.max(cfg.baseFrustum, fitH, fitW);

    if (isMobileTown && this.controls) {
      const targetObj =
        this.activeRecord.interactives.find((o) => o.name === (this.selectedName || 'daily')) ||
        this.activeRecord.interactives[0];
      if (targetObj) {
        this.controls.target.set(targetObj.position.x, targetObj.position.y + 72, targetObj.position.z);
        this.controls.update();
      }
    }

    this.camera.left = -frustum * aspect;
    this.camera.right = frustum * aspect;
    this.camera.top = frustum;
    this.camera.bottom = -frustum;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(this.width, this.height);
    this.renderOnce();
  }

  private findInteractiveRoot(obj: THREE.Object3D | null): THREE.Object3D | null {
    if (!this.activeRecord) return null;
    const list = this.activeRecord.interactives;
    let cur = obj;
    while (cur) {
      if (list.includes(cur)) return cur;
      cur = cur.parent;
    }
    return null;
  }

  private applyScaleStates() {
    if (!this.activeRecord) return;
    this.activeRecord.interactives.forEach((obj) => {
      if (!obj.userData.baseScale) obj.userData.baseScale = obj.scale.x;
      const isSel = obj.name === this.selectedName;
      const isHov = obj === this.hovered;
      const mult = isSel ? 1.1 : isHov ? 1.06 : 1.0;
      obj.scale.setScalar(obj.userData.baseScale * mult);
    });
  }

  private onPointerMove = (e: PointerEvent) => {
    if (!this.renderer || !this.activeRecord) return;
    const rect = this.renderer.domElement.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    this.pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const hits = this.raycaster.intersectObjects(this.activeRecord.interactives, true);
    const nextHover = hits.length > 0 ? this.findInteractiveRoot(hits[0].object) : null;
    if (nextHover !== this.hovered) {
      this.hovered = nextHover;
      this.renderer.domElement.style.cursor = nextHover ? 'pointer' : 'grab';
      this.applyScaleStates();
      this.renderOnce();
    }
  };

  private onClick = (e: MouseEvent) => {
    if (!this.renderer || !this.activeRecord) return;
    const rect = this.renderer.domElement.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    this.pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const hits = this.raycaster.intersectObjects(this.activeRecord.interactives, true);
    if (hits.length > 0) {
      const rootObj = this.findInteractiveRoot(hits[0].object);
      if (rootObj?.name) {
        this.callbacks.onSelect?.(rootObj.name);
      }
    }
  };

  private wakeFor(ms: number) {
    if (this.qualityTier === 'fallback' || this.contextLost) return;
    const now = performance.now();
    this.activeUntilMs = Math.max(this.activeUntilMs, now + ms);
    if (!this.rafId) {
      this.lastTickMs = now;
      this.rafId = requestAnimationFrame(this.tick);
    }
  }

  private stopLoop() {
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = 0;
    }
  }

  private renderOnce() {
    if (!this.renderer || !this.activeRecord || this.contextLost) return;
    this.controls?.update();
    this.renderer.render(this.scene, this.camera);
    this.metrics.renderCalls += 1;
    this.callbacks.onProjectLabels?.(
      this.camera,
      this.width,
      this.height,
      this.activeRecord.interactives
    );
    this.syncPerfGlobal();
  }

  private tick = (now: number) => {
    const dt = now - this.lastTickMs;
    this.lastTickMs = now;
    this.metrics.lastFrameMs = +dt.toFixed(2);

    // Hysteresis adaptive quality downgrade if sustained slow frames
    if (dt > 40 && this.qualityTier === 'high') {
      this.slowFrames += 1;
      if (this.slowFrames > 20) this.setQualityTier('balanced');
    } else if (dt > 50 && this.qualityTier === 'balanced') {
      this.slowFrames += 1;
      if (this.slowFrames > 20) this.setQualityTier('performance');
    } else {
      this.slowFrames = 0;
    }

    const cfg = this.activeRecord ? SCENE_CONFIGS[this.activeRecord.sceneId] : null;
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (this.activeRecord?.stateRefs.pawn && this.activeRecord.stateRefs.pawnTarget && !reduced) {
      this.clock += 0.05;
      const { pawn, pawnTarget } = this.activeRecord.stateRefs;
      pawn.position.x += (pawnTarget.x - pawn.position.x) * 0.12;
      pawn.position.z += (pawnTarget.z - pawn.position.z) * 0.12;
      pawn.position.y = Math.abs(Math.sin(this.clock)) * 4;
    }

    // Living Toy World animations (Windmill + Toy Residents)
    if (this.activeRecord?.stateRefs.windmill && !reduced) {
      const dtSec = Math.min(dt / 1000, 0.05);
      this.activeRecord.stateRefs.windmill.rotation.z += dtSec * 0.7;
    }

    if (this.activeRecord?.stateRefs.residents && !reduced) {
      const dtSec = Math.min(dt / 1000, 0.05);
      const maxRes = this.qualityTier === 'performance' ? 3 : this.activeRecord.stateRefs.residents.length;
      const hoveredName = this.hovered?.name || this.selectedName;

      this.activeRecord.stateRefs.residents.forEach((res, idx) => {
        res.group.visible = idx < maxRes;
        if (!res.group.visible) return;
        res.phase += dtSec * (res.mode === 'walk' ? 6.5 : 3.0);

        const excited = Boolean(hoveredName && res.nearPavilion === hoveredName);
        if (res.mode === 'sit') {
          res.head.rotation.y = Math.sin(res.phase * 0.5) * 0.35;
          res.rightArm.position.y = excited ? 22 + Math.sin(res.phase * 3) * 3 : 15;
          return;
        }

        if (res.mode === 'wave' || excited) {
          res.rightArm.position.y = 22 + Math.sin(res.phase * 2.5) * 3.5;
          res.head.rotation.y = Math.sin(res.phase * 0.8) * 0.28;
          res.group.position.y = (res.waypoints[0]?.[1] ?? 4) + Math.abs(Math.sin(res.phase * 1.4)) * (excited ? 4 : 1.5);
          if (res.mode === 'wave') return;
        } else {
          res.rightArm.position.y = 15;
        }

        // Waypoint walk loop + smooth doorway enter/exit
        if (now < res.idleUntil) {
          res.head.rotation.y = Math.sin(res.phase * 0.7) * 0.35;
          res.leftFoot.position.z = 5;
          res.rightFoot.position.z = 5;
          if (res.doorwayPauseIdx !== undefined && ((res.wpIdx - 1 + res.waypoints.length) % res.waypoints.length) === res.doorwayPauseIdx) {
            const rem = res.idleUntil - now;
            const total = 1500;
            const p = 1 - Math.max(0, Math.min(1, rem / total));
            const doorScale = p < 0.25 ? 1 - (p / 0.25) * 0.72 : p > 0.75 ? 0.28 + ((p - 0.75) / 0.25) * 0.72 : 0.28;
            res.group.scale.setScalar(res.baseScale * doorScale);
          } else {
            res.group.scale.setScalar(res.baseScale);
          }
          return;
        }
        res.group.scale.setScalar(res.baseScale);

        const targetWp = res.waypoints[res.wpIdx];
        if (!targetWp) return;
        const dx = targetWp[0] - res.group.position.x;
        const dz = targetWp[2] - res.group.position.z;
        const dist = Math.hypot(dx, dz);

        if (dist < 4) {
          const hitIdx = res.wpIdx;
          res.wpIdx = (res.wpIdx + 1) % res.waypoints.length;
          res.idleUntil =
            res.doorwayPauseIdx !== undefined && hitIdx === res.doorwayPauseIdx
              ? now + 1500
              : now + 900 + (idx * 350) % 1200;
          return;
        }

        const step = Math.min(dist, res.speed * dtSec);
        res.group.position.x += (dx / dist) * step;
        res.group.position.z += (dz / dist) * step;
        res.group.position.y = targetWp[1] + Math.abs(Math.sin(res.phase)) * 2.2;

        // Smooth facing toward travel direction
        const desiredYaw = Math.atan2(dx, dz);
        let diff = desiredYaw - res.group.rotation.y;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        res.group.rotation.y += diff * Math.min(1, dtSec * 8);

        // Chubby stride animation
        const swing = Math.sin(res.phase) * 4;
        res.leftFoot.position.z = 5 + swing;
        res.rightFoot.position.z = 5 - swing;
        res.leftArm.position.z = 3 - swing * 0.6;
        if (!excited) res.rightArm.position.z = 3 + swing * 0.6;
      });
    }

    this.renderOnce();

    const shouldContinue =
      !document.hidden &&
      this.activeContainer &&
      ((cfg?.continuousAnimation && !reduced && this.qualityTier !== 'performance') ||
        now < this.activeUntilMs);

    if (shouldContinue) {
      this.rafId = requestAnimationFrame(this.tick);
    } else {
      this.rafId = 0;
    }
  };

  setLightingPreset(id: LightingPresetId) {
    const preset = LIGHTING_PRESETS[id];
    if (!preset) return;
    this.hemiLight.color.set(preset.hemiSky);
    this.hemiLight.groundColor.set(preset.hemiGround);
    this.hemiLight.intensity = preset.hemiIntensity;
    this.dirLight.color.set(preset.dirColor);
    this.dirLight.intensity = preset.dirIntensity;
    this.dirLight.position.set(...preset.dirPosition);
    this.fillLight.color.set(preset.fillColor);
    this.fillLight.intensity = preset.fillIntensity;
    this.rimLight.color.set(preset.rimColor);
    this.rimLight.intensity = preset.rimIntensity;
    this.renderOnce();
  }

  private computeProjectedBounds(): ProjectedBoundsMetrics | null {
    if (!this.activeRecord || this.activeRecord.interactives.length === 0) return null;
    const box = new THREE.Box3();
    for (const item of this.activeRecord.interactives) {
      box.expandByObject(item);
    }
    if (box.isEmpty()) return null;
    const xs = [box.min.x, box.max.x];
    const ys = [box.min.y, box.max.y];
    const zs = [box.min.z, box.max.z];
    let minX = 1;
    let maxX = 0;
    let minY = 1;
    let maxY = 0;
    const v = new THREE.Vector3();
    for (const x of xs) {
      for (const y of ys) {
        for (const z of zs) {
          v.set(x, y, z).project(this.camera);
          const sx = (v.x + 1) * 0.5;
          const sy = (1 - v.y) * 0.5;
          minX = Math.min(minX, sx);
          maxX = Math.max(maxX, sx);
          minY = Math.min(minY, sy);
          maxY = Math.max(maxY, sy);
        }
      }
    }
    return {
      minXPct: +(minX * 100).toFixed(1),
      maxXPct: +(maxX * 100).toFixed(1),
      minYPct: +(minY * 100).toFixed(1),
      maxYPct: +(maxY * 100).toFixed(1),
      widthPct: +((maxX - minX) * 100).toFixed(1),
      heightPct: +((maxY - minY) * 100).toFixed(1),
    };
  }

  private syncPerfGlobal() {
    if (typeof window === 'undefined') return;
    const cache = getCacheStats();
    (window as unknown as Record<string, unknown>).__INK_GRID_SET_LIGHTING__ = (id: LightingPresetId) =>
      this.setLightingPreset(id);
    window.__INK_GRID_PERF__ = {
      rendererCreations: this.metrics.rendererCreations,
      sceneBuilds: this.metrics.sceneBuilds,
      renderCalls: this.metrics.renderCalls,
      activeScene: this.activeRecord?.sceneId ?? null,
      qualityTier: this.qualityTier,
      cachedGeometries: cache.geometries,
      cachedMaterials: cache.materials,
      lastFrameMs: this.metrics.lastFrameMs,
      projectedBuildingsBounds: this.computeProjectedBounds(),
    };
  }
}

export const sceneManager = new UnifiedSceneManager();
