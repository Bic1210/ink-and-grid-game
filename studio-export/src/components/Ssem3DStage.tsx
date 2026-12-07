import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { sceneManager } from '../engine/SceneManager';
import { SCENE_CONFIGS, SsemSceneId } from '../engine/sceneConfigs';

export type { SsemSceneId };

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
  visibleFigures?: string[] | null;
  labels?: Ssem3DLabel[];
  onSelect?: (name: string) => void;
  className?: string;
}

export const Ssem3DStage: React.FC<Ssem3DStageProps> = ({
  sceneId,
  selectedName = null,
  activeLevel = 6,
  dispenserState = 'unopened',
  visibleFigures = null,
  labels = [],
  onSelect,
  className = '',
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const onSelectRef = useRef(onSelect);
  onSelectRef.current = onSelect;
  const labelsRef = useRef<Ssem3DLabel[]>(labels);
  labelsRef.current = labels;
  const labelElsRef = useRef<(HTMLDivElement | null)[]>([]);
  const projVecRef = useRef(new THREE.Vector3());
  const [fallbackMode, setFallbackMode] = useState(
    () => sceneManager.getQualityTier() === 'fallback'
  );

  useEffect(() => {
    return sceneManager.subscribeQuality((tier) => {
      setFallbackMode(tier === 'fallback');
    });
  }, []);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const isFallback = sceneManager.getQualityTier() === 'fallback';
    setFallbackMode(isFallback);

    const cfg = SCENE_CONFIGS[sceneId];
    const token = sceneManager.acquire(container, sceneId, {
      onSelect: (name) => onSelectRef.current?.(name),
      onContextLost: (lost) => setFallbackMode(lost),
      onProjectLabels: (camera, w, h, interactives) => {
        const curLabels = labelsRef.current;
        if (curLabels.length === 0) return;
        const projVec = projVecRef.current;
        curLabels.forEach((lbl, idx) => {
          const el = labelElsRef.current[idx];
          if (!el) return;
          const targetObj = interactives.find((o) => o.name === lbl.targetName);
          if (!targetObj) {
            el.style.opacity = '0';
            return;
          }
          projVec.set(
            targetObj.position.x,
            targetObj.position.y + cfg.labelAnchorHeight,
            targetObj.position.z
          );
          projVec.project(camera);
          const x = (projVec.x * 0.5 + 0.5) * w;
          const y = (-projVec.y * 0.5 + 0.5) * h;
          el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -100%)`;
          el.style.opacity = '1';
        });
      },
    });

    sceneManager.setHighlight(selectedName ?? null);
    if (sceneId === 'village') {
      sceneManager.movePawnTo(Math.max(0, activeLevel - 1));
    }
    if (sceneId === 'dispenser') {
      sceneManager.setDispenserState(dispenserState);
    }
    if (sceneId === 'lobby') {
      sceneManager.setLobbyVisibleFigures(visibleFigures);
    }

    return () => {
      sceneManager.release(token);
    };
  }, [sceneId, fallbackMode]);

  useEffect(() => {
    if (sceneId === 'lobby') {
      sceneManager.setLobbyVisibleFigures(visibleFigures);
    }
  }, [sceneId, visibleFigures]);

  useEffect(() => {
    sceneManager.setHighlight(selectedName ?? null);
  }, [selectedName]);

  useEffect(() => {
    if (sceneId === 'village') {
      sceneManager.movePawnTo(Math.max(0, activeLevel - 1));
    }
  }, [sceneId, activeLevel]);

  useEffect(() => {
    if (sceneId === 'dispenser') {
      sceneManager.setDispenserState(dispenserState);
    }
  }, [sceneId, dispenserState]);

  const cfg = SCENE_CONFIGS[sceneId];

  return (
    <div className={`relative w-full h-full min-w-0 min-h-[200px] overflow-visible ${className}`}>
      <div
        ref={containerRef}
        className={`w-full h-full overflow-visible transition-opacity duration-200 ${
          fallbackMode ? 'opacity-0 pointer-events-none' : 'opacity-100'
        }`}
        aria-label={`Interactive 3D ${sceneId} scene`}
      />
      {fallbackMode && (
        <div className="absolute inset-0 flex flex-col items-center justify-center rounded-lg border-2 border-dashed border-ink-charcoal/40 bg-light-surface-container-low/80 p-4 text-center">
          <span className="font-mono text-mono-sm uppercase text-light-primary mb-1">
            STATIC EXHIBITION VIEW
          </span>
          <p className="font-headline text-headline-md text-ink-charcoal">
            {cfg.fallbackTitle}
          </p>
          <p className="font-body text-body-md text-light-on-surface-variant mt-1">
            3D rendering is paused in Fallback mode (change in Settings).
          </p>
        </div>
      )}
      {!fallbackMode &&
        labels.map((lbl, idx) => (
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
