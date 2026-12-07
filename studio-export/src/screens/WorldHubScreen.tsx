import React, { useRef, useState } from 'react';
import { Ssem3DStage } from '../components/Ssem3DStage';
import { sceneManager } from '../engine/SceneManager';
import { ScreenId, WorldModeId } from '../types/game';
import { soundFX } from '../utils/audio';

interface WorldHubScreenProps {
  selectedMode: WorldModeId;
  onSelectMode: (mode: WorldModeId) => void;
  onEnterMode: (mode: WorldModeId) => void;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onOpenSettings: () => void;
  soloSolvedCount: number;
  soloTotalCount: number;
  communityCount: number;
  dailyStreak: number;
  dailyCollected: number;
}

export const WorldHubScreen: React.FC<WorldHubScreenProps> = ({
  selectedMode,
  onSelectMode,
  onEnterMode,
  soundEnabled,
  onToggleSound,
  onOpenSettings,
  soloSolvedCount,
  soloTotalCount,
  communityCount,
  dailyStreak,
  dailyCollected,
}) => {
  const [hoveredMode, setHoveredMode] = useState<WorldModeId | null>(null);
  const enteringRef = useRef(false);
  const touchStartXRef = useRef<number | null>(null);

  const modeOrder: WorldModeId[] = ['daily', 'multiplayer', 'solo', 'community', 'studio'];
  const stepMode = (delta: number) => {
    const idx = modeOrder.indexOf(selectedMode);
    const nextIdx = (idx + delta + modeOrder.length) % modeOrder.length;
    soundFX.playSelect();
    onSelectMode(modeOrder[nextIdx]);
  };

  const MODES: Record<
    WorldModeId,
    { label: string; cta: string; desc: string; meta: string }
  > = {
    daily: {
      label: 'Daily Puzzle',
      cta: 'Play',
      desc: 'A new puzzle every day.',
      meta: `${dailyCollected} collected · ${dailyStreak}d streak`,
    },
    multiplayer: {
      label: 'Play Together',
      cta: 'Join',
      desc: 'Solve a grid with 2–4 friends.',
      meta: 'Live co-op rooms',
    },
    solo: {
      label: 'Solo Journey',
      cta: 'Explore',
      desc: 'Travel through 5 architectural districts.',
      meta: `${soloSolvedCount} / ${soloTotalCount} solved`,
    },
    community: {
      label: 'Community',
      cta: 'Browse',
      desc: 'Official seeds & your creations.',
      meta: `${communityCount} exhibits`,
    },
    studio: {
      label: 'Studio',
      cta: 'Create',
      desc: 'Create and verify your own puzzle.',
      meta: 'Custom builder',
    },
  };

  const activeData = MODES[hoveredMode || selectedMode];

  const handleEnterWithSpatialZoom = (mode: WorldModeId) => {
    if (enteringRef.current) return;
    enteringRef.current = true;
    soundFX.playSelect();
    onSelectMode(mode);
    sceneManager.focusAndEnter(mode, () => {
      enteringRef.current = false;
      onEnterMode(mode);
    });
  };

  return (
    <div className="relative h-screen min-h-[640px] w-full overflow-hidden flex flex-col justify-between bg-cobalt-blue text-light-on-primary">
      {/* Curved Sage Architectural Ground Horizon */}
      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[58%] overflow-hidden"
        aria-hidden="true"
      >
        <svg viewBox="0 0 1440 520" preserveAspectRatio="none" className="w-full h-full">
          <path d="M0,120 Q720,-40 1440,120 L1440,520 L0,520 Z" fill="#C8E2D4" />
          <path
            d="M0,210 Q720,80 1440,210 L1440,520 L0,520 Z"
            fill="#4E8C6F"
            opacity="0.22"
          />
        </svg>
      </div>

      {/* Minimal Floating Top Bar */}
      <header className="relative z-20 flex items-center justify-between px-gutter-md sm:px-gutter-xl pt-gutter-md gap-gutter-md">
        <div className="flex items-center gap-gutter-sm bg-warm-ivory text-ink-charcoal px-gutter-md py-gutter-xs rounded border-2 border-ink-charcoal shadow-[3px_3px_0px_0px_#1E1B15]">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <rect x="2" y="2" width="9" height="9" fill="#0B57C2" stroke="#1E1B15" strokeWidth="2" />
            <rect x="13" y="2" width="9" height="9" fill="#F0B429" stroke="#1E1B15" strokeWidth="2" />
            <rect x="2" y="13" width="9" height="9" fill="#D95932" stroke="#1E1B15" strokeWidth="2" />
            <rect x="13" y="13" width="9" height="9" fill="#1E1B15" stroke="#1E1B15" strokeWidth="2" />
          </svg>
          <span className="font-headline text-title-md tracking-tight whitespace-nowrap">
            INK &amp; GRID
          </span>
        </div>

        <div className="flex items-center gap-gutter-sm">
          <div className="hidden sm:flex items-center gap-gutter-sm bg-warm-ivory text-ink-charcoal px-gutter-md py-gutter-xs rounded-full border-2 border-ink-charcoal shadow-[2px_2px_0px_0px_#1E1B15]">
            <span
              className="inline-block w-2.5 h-2.5 rounded-full bg-player-1 border border-ink-charcoal"
              aria-hidden="true"
            />
            <span className="font-mono text-mono-sm text-ink-charcoal tabular-nums">
              {soloSolvedCount + dailyCollected} SOLVED
            </span>
          </div>

          <button
            type="button"
            onClick={onToggleSound}
            aria-label={soundEnabled ? 'Mute ambient audio' : 'Enable ambient audio'}
            title={soundEnabled ? 'Audio On' : 'Audio Muted'}
            className="inline-flex items-center justify-center w-10 h-10 rounded bg-light-surface-container-lowest text-ink-charcoal border-2 border-ink-charcoal shadow-[2px_2px_0px_0px_#1E1B15] hover:bg-light-surface-container transition-transform active:scale-95 cursor-pointer"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              {soundEnabled ? 'volume_up' : 'volume_off'}
            </span>
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            aria-label="Open game settings"
            title="Settings"
            className="inline-flex items-center justify-center w-10 h-10 rounded bg-light-surface-container-lowest text-ink-charcoal border-2 border-ink-charcoal shadow-[2px_2px_0px_0px_#1E1B15] hover:bg-light-surface-container transition-transform active:scale-95 cursor-pointer"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              tune
            </span>
          </button>
        </div>
      </header>

      {/* Quiet Title Lockup */}
      <div className="relative z-10 px-gutter-md sm:px-gutter-xl pt-gutter-xs pointer-events-none">
        <h1 className="font-display text-headline-md sm:text-headline-lg text-light-on-primary tracking-tight drop-shadow-[2px_2px_0px_#1E1B15]">
          Ink &amp; Grid Town
        </h1>
        <p className="font-body text-body-md text-light-on-primary/90">
          Pick a pavilion to play, build, or explore together.
        </p>
      </div>

      {/* Dominant Living Toy World Stage */}
      <main
        className="relative z-10 flex-1 w-full flex items-center justify-center px-0 sm:px-gutter-lg min-h-[380px]"
        onTouchStart={(e) => {
          touchStartXRef.current = e.touches[0]?.clientX ?? null;
        }}
        onTouchEnd={(e) => {
          if (touchStartXRef.current === null) return;
          const dx = (e.changedTouches[0]?.clientX ?? touchStartXRef.current) - touchStartXRef.current;
          touchStartXRef.current = null;
          if (Math.abs(dx) > 42) {
            stepMode(dx < 0 ? 1 : -1);
          }
        }}
      >
        <Ssem3DStage
          sceneId="assets"
          selectedName={hoveredMode || selectedMode}
          onSelect={(m) => handleEnterWithSpatialZoom(m as WorldModeId)}
          className="w-full h-full min-h-[380px]"
        />

        {/* Mobile Snap-Camera Directional Controls */}
        <button
          type="button"
          onClick={() => stepMode(-1)}
          aria-label="Previous pavilion"
          className="sm:hidden absolute left-2 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-full bg-warm-ivory/95 text-ink-charcoal border-2 border-ink-charcoal shadow-[2px_2px_0px_0px_#1E1B15] flex items-center justify-center font-headline text-lg active:scale-95 cursor-pointer"
        >
          ‹
        </button>
        <button
          type="button"
          onClick={() => stepMode(1)}
          aria-label="Next pavilion"
          className="sm:hidden absolute right-2 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-full bg-warm-ivory/95 text-ink-charcoal border-2 border-ink-charcoal shadow-[2px_2px_0px_0px_#1E1B15] flex items-center justify-center font-headline text-lg active:scale-95 cursor-pointer"
        >
          ›
        </button>
      </main>

      {/* Compact Floating Town Dock */}
      <footer className="relative z-20 px-gutter-md sm:px-gutter-xl pb-gutter-md flex flex-col md:flex-row items-center justify-between gap-gutter-sm">
        <div
          role="navigation"
          aria-label="Town Pavilions"
          className="flex flex-wrap items-center justify-center gap-1.5 bg-warm-ivory p-1.5 rounded-xl border-2 border-ink-charcoal shadow-[4px_4px_0px_0px_#1E1B15]"
        >
          {modeOrder.map((mode) => {
            const info = MODES[mode];
            const active = (hoveredMode || selectedMode) === mode;
            return (
              <button
                key={mode}
                type="button"
                onClick={() => handleEnterWithSpatialZoom(mode)}
                onMouseEnter={() => {
                  setHoveredMode(mode);
                  onSelectMode(mode);
                }}
                onMouseLeave={() => setHoveredMode(null)}
                onFocus={() => onSelectMode(mode)}
                className={`px-3 py-1.5 rounded-lg font-body text-label-lg transition-all duration-150 whitespace-nowrap cursor-pointer active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cobalt-blue ${
                  active
                    ? 'bg-cobalt-blue text-light-on-primary shadow-[2px_2px_0px_0px_#1E1B15]'
                    : 'text-ink-charcoal hover:bg-light-mustard-container'
                }`}
              >
                {info.label}
              </button>
            );
          })}
        </div>

        <div className="hidden sm:flex items-center gap-gutter-md bg-warm-ivory text-ink-charcoal border-2 border-ink-charcoal rounded-xl px-gutter-md py-2 shadow-[4px_4px_0px_0px_#1E1B15]">
          <div className="text-right">
            <span className="font-body text-label-lg text-ink-charcoal block leading-tight">
              {activeData.desc}
            </span>
            <span className="font-mono text-[11px] text-light-on-surface-variant uppercase">
              {activeData.meta}
            </span>
          </div>
          <button
            type="button"
            onClick={() => handleEnterWithSpatialZoom(selectedMode)}
            className="px-gutter-md py-1.5 rounded-lg bg-cobalt-blue text-light-on-primary border-2 border-ink-charcoal font-body text-label-lg whitespace-nowrap cursor-pointer hover:-translate-y-0.5 active:scale-95 transition-transform"
          >
            {activeData.cta} →
          </button>
        </div>
      </footer>
    </div>
  );
};

export type { ScreenId };
