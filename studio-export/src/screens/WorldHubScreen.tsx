import { Ssem3DStage } from '../components/Ssem3DStage';
import React, { useState } from 'react';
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

  const MODES: Record<
    WorldModeId,
    { tag: string; meta: string; title: string; desc: string }
  > = {
    daily: {
      tag: 'PAVILION 01 · DAILY PARCEL',
      meta: `${dailyCollected} COLLECTED · ${dailyStreak}D STREAK`,
      title: 'Daily Puzzle',
      desc: "Today's date-stamped architectural cipher.",
    },
    multiplayer: {
      tag: 'PAVILION 02 · CO-OP ROOMS',
      meta: '2–4P REALTIME',
      title: 'Multiplayer',
      desc: 'Create or join a live room code to solve together.',
    },
    solo: {
      tag: 'PAVILION 03 · CAMPAIGN',
      meta: `${soloSolvedCount} / ${soloTotalCount} SOLVED`,
      title: 'Solo Journey',
      desc: 'Unlock 5 distinct architectural districts.',
    },
    community: {
      tag: 'PAVILION 04 · LOCAL ARCHIVE',
      meta: `${communityCount} CURATED + LOCAL`,
      title: 'Community World',
      desc: 'Browse official seeds and your Studio creations.',
    },
    studio: {
      tag: 'PAVILION 05 · EDITOR',
      meta: 'EXACT SOLVER',
      title: "Architect's Studio",
      desc: 'Draw, verify uniqueness, and test-play your grid.',
    },
  };

  const activeData = MODES[selectedMode];

  const handleSelectOrEnter = (mode: WorldModeId, enterIfSame = false) => {
    soundFX.playSelect();
    if (enterIfSame && selectedMode === mode) {
      onEnterMode(mode);
      return;
    }
    onSelectMode(mode);
  };

  const modePills: { id: WorldModeId; label: string }[] = [
    { id: 'daily', label: 'Daily' },
    { id: 'multiplayer', label: 'Multiplayer' },
    { id: 'solo', label: 'Solo' },
    { id: 'community', label: 'Community' },
    { id: 'studio', label: 'Studio' },
  ];

  return (
    <div className="relative min-h-screen w-full overflow-hidden flex flex-col justify-between bg-cobalt-blue text-light-on-primary">
      {/* Curved Sage Architectural Ground Horizon */}
      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[56%] overflow-hidden"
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

      {/* Minimal Floating Top Bar (Game HUD) */}
      <header className="relative z-20 flex items-center justify-between px-gutter-md sm:px-gutter-xl pt-gutter-lg gap-gutter-md">
        <div className="flex items-center gap-gutter-md">
          <div className="flex items-center gap-gutter-sm bg-warm-ivory text-ink-charcoal px-gutter-md py-gutter-sm rounded border-2 border-ink-charcoal shadow-[3px_3px_0px_0px_#1E1B15]">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <rect x="2" y="2" width="9" height="9" fill="#0B57C2" stroke="#1E1B15" strokeWidth="2" />
              <rect x="13" y="2" width="9" height="9" fill="#F0B429" stroke="#1E1B15" strokeWidth="2" />
              <rect x="2" y="13" width="9" height="9" fill="#D95932" stroke="#1E1B15" strokeWidth="2" />
              <rect x="13" y="13" width="9" height="9" fill="#1E1B15" stroke="#1E1B15" strokeWidth="2" />
            </svg>
            <span className="font-headline text-title-md tracking-tight whitespace-nowrap">
              INK &amp; GRID
            </span>
          </div>
          <div className="hidden sm:flex items-center gap-gutter-xs bg-light-primary text-light-on-primary px-gutter-md py-gutter-xs rounded-full border-2 border-ink-charcoal">
            <span className="font-mono text-mono-sm whitespace-nowrap">
              EXHIBITION 04 · SPATIAL HUB
            </span>
          </div>
        </div>

        <div className="flex items-center gap-gutter-sm">
          <div className="hidden sm:flex items-center gap-gutter-sm bg-warm-ivory text-ink-charcoal px-gutter-md py-gutter-xs rounded-full border-2 border-ink-charcoal shadow-[2px_2px_0px_0px_#1E1B15]">
            <span
              className="inline-block w-3 h-3 rounded-full bg-player-1 border-2 border-ink-charcoal"
              aria-hidden="true"
            />
            <span className="font-body text-label-lg">Progress</span>
            <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
              {soloSolvedCount + dailyCollected} SOLVED
            </span>
          </div>

          <button
            type="button"
            onClick={onToggleSound}
            aria-label={soundEnabled ? 'Mute ambient audio' : 'Enable ambient audio'}
            title={soundEnabled ? 'Audio On' : 'Audio Muted'}
            className="inline-flex items-center justify-center w-11 h-11 rounded bg-light-surface-container-lowest text-ink-charcoal border-2 border-ink-charcoal shadow-[2px_2px_0px_0px_#1E1B15] hover:bg-light-surface-container transition-colors duration-state-change ease-state-change cursor-pointer"
          >
            <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
              {soundEnabled ? 'volume_up' : 'volume_off'}
            </span>
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            aria-label="Open game settings"
            title="Settings"
            className="inline-flex items-center justify-center w-11 h-11 rounded bg-light-surface-container-lowest text-ink-charcoal border-2 border-ink-charcoal shadow-[2px_2px_0px_0px_#1E1B15] hover:bg-light-surface-container transition-colors duration-state-change ease-state-change cursor-pointer"
          >
            <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
              tune
            </span>
          </button>
        </div>
      </header>

      {/* Expressive Environmental Title Integrated into the Sky */}
      <div className="relative z-10 px-gutter-md sm:px-gutter-xl pt-gutter-md pointer-events-none">
        <h1 className="font-display text-headline-lg sm:text-display-lg text-light-on-primary tracking-tight drop-shadow-[3px_3px_0px_#1E1B15]">
          The Logic Courtyard
        </h1>
        <p className="font-body text-body-md text-light-on-primary mt-gutter-xs max-w-xl">
          Fill cells matching row &amp; column number clues to reveal monuments. Click any 3D pavilion (click twice to enter directly).
        </p>
      </div>

      {/* Main Interactive Spatial World Stage (5 Modular Geometric Structures) */}
      <main className="relative z-10 flex-1 flex items-center justify-center px-gutter-md sm:px-gutter-xl py-gutter-sm">
        <div className="relative w-full max-w-[1280px] h-[360px] sm:h-[460px] lg:h-[520px]">
          <Ssem3DStage
            sceneId="assets"
            selectedName={hoveredMode || selectedMode}
            onSelect={(m) => handleSelectOrEnter(m as WorldModeId, true)}
            className="h-[340px] sm:h-[440px] lg:h-[500px]"
          />
        </div>
      </main>

      {/* Bottom Gallery Placard & Primary Action */}
      <footer className="relative z-20 flex flex-col lg:flex-row items-stretch lg:items-end justify-between px-gutter-md sm:px-gutter-xl pb-gutter-lg gap-gutter-md">
        {/* Quick Mode Selector Pills */}
        <div className="flex flex-wrap items-center gap-gutter-sm bg-warm-ivory p-gutter-xs rounded-md border-2 border-ink-charcoal shadow-[3px_3px_0px_0px_#1E1B15]">
          {modePills.map((pill) => {
            const active = selectedMode === pill.id;
            const hovered = hoveredMode === pill.id && !active;
            return (
              <button
                key={pill.id}
                type="button"
                onClick={() => handleSelectOrEnter(pill.id, true)}
                onMouseEnter={() => setHoveredMode(pill.id)}
                onMouseLeave={() => setHoveredMode(null)}
                className={`px-gutter-md py-gutter-xs rounded font-body text-label-lg transition-colors duration-state-change whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cobalt-blue ${
                  active
                    ? 'bg-light-primary text-light-on-primary'
                    : hovered
                      ? 'bg-light-mustard-container text-ink-charcoal'
                      : 'text-ink-charcoal hover:bg-light-surface-container'
                }`}
              >
                {pill.label}
              </button>
            );
          })}
        </div>

        {/* Selected Pavilion Placard */}
        <article className="bg-warm-ivory text-ink-charcoal border-2 border-ink-charcoal rounded-md p-gutter-md shadow-[4px_4px_0px_0px_#1E1B15] w-full lg:w-[430px] flex items-center justify-between gap-gutter-md">
          <div className="min-w-0">
            <div className="flex items-center gap-gutter-sm mb-gutter-xs flex-wrap">
              <span className="font-mono text-mono-sm text-light-primary uppercase">
                {activeData.tag}
              </span>
              <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                {activeData.meta}
              </span>
            </div>
            <h2 className="font-headline text-headline-md text-ink-charcoal truncate">
              {activeData.title}
            </h2>
            <p className="font-body text-body-md text-light-on-surface-variant">
              {activeData.desc}
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              soundFX.playSelect();
              onEnterMode(selectedMode);
            }}
            className="shrink-0 inline-flex items-center justify-center gap-gutter-xs px-gutter-lg py-gutter-sm rounded bg-light-primary text-light-on-primary border-2 border-ink-charcoal shadow-[3px_3px_0px_0px_#1E1B15] hover:-translate-y-0.5 active:translate-y-0 transition-transform duration-state-change ease-state-change whitespace-nowrap cursor-pointer"
          >
            <span className="font-body text-label-lg">Enter</span>
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              arrow_forward
            </span>
          </button>
        </article>
      </footer>
    </div>
  );
};

export type { ScreenId };
