import { Ssem3DStage } from '../components/Ssem3DStage';
import React, { useEffect, useState } from 'react';
import { ArchitecturalHeader } from '../components/ArchitecturalHeader';
import { ScreenId } from '../types/game';
import { soundFX } from '../utils/audio';

type DailyPreviewState = 'unopened' | 'progress' | 'completed';

interface DailyAtelierScreenProps {
  onNavigate: (screen: ScreenId) => void;
  onOpenSettings: () => void;
  actualTodayState: DailyPreviewState;
  actualProgressPct: number;
  streakDays: number;
  totalCollected: number;
  onPlayToday: (forceRestart?: boolean) => void;
}

export const DailyAtelierScreen: React.FC<DailyAtelierScreenProps> = ({
  onNavigate,
  onOpenSettings,
  actualTodayState,
  actualProgressPct,
  streakDays,
  totalCollected,
  onPlayToday,
}) => {
  const [previewState, setPreviewState] = useState<DailyPreviewState>(actualTodayState);
  const [sharedCopied, setSharedCopied] = useState(false);
  const [countdown, setCountdown] = useState('14:45:31');

  useEffect(() => {
    setPreviewState(actualTodayState);
  }, [actualTodayState]);

  useEffect(() => {
    const updateCountdown = () => {
      const now = new Date();
      const midnight = new Date(now);
      midnight.setHours(24, 0, 0, 0);
      const diff = Math.max(0, Math.floor((midnight.getTime() - now.getTime()) / 1000));
      const h = String(Math.floor(diff / 3600)).padStart(2, '0');
      const m = String(Math.floor((diff % 3600) / 60)).padStart(2, '0');
      const s = String(diff % 60).padStart(2, '0');
      setCountdown(`${h}:${m}:${s}`);
    };
    updateCountdown();
    const timer = window.setInterval(updateCountdown, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const progressLabel =
    actualTodayState === 'progress' && actualProgressPct > 0 ? actualProgressPct : 42;

  const stateConfig: Record<
    DailyPreviewState,
    {
      pill: string;
      pillClass: string;
      title: string;
      desc: string;
      ctaLabel: string;
      ctaIcon: string;
      secLabel: string;
      secIcon: string;
    }
  > = {
    unopened: {
      pill: 'UNOPENED',
      pillClass:
        'bg-light-mustard-container text-light-on-mustard-container border border-ink-charcoal',
      title: 'Mystery Parcel No. 142',
      desc: "A sealed architectural miniature has arrived at the atelier. Solve today's logic grid to unveil the sculpture and add it to your cabinet.",
      ctaLabel: "Play Today's Puzzle",
      ctaIcon: 'play_arrow',
      secLabel: 'View Archive',
      secIcon: 'inventory_2',
    },
    progress: {
      pill: `${progressLabel}% IN PROGRESS`,
      pillClass:
        'bg-light-secondary-container text-light-on-secondary-container border border-ink-charcoal',
      title: 'Parcel No. 142 · Unsealed',
      desc: 'The display dome is lifted and the foundation blocks are emerging. Resume your grid to complete today’s collectible.',
      ctaLabel: 'Continue Puzzle',
      ctaIcon: 'resume',
      secLabel: 'View Archive',
      secIcon: 'inventory_2',
    },
    completed: {
      pill: 'COLLECTED ★',
      pillClass:
        'bg-light-tertiary-container text-light-on-tertiary-container border border-ink-charcoal',
      title: 'The Berry Roof Cottage',
      desc: 'Today’s miniature sculpture has been unveiled and cataloged in your December display cabinet.',
      ctaLabel: sharedCopied ? 'Copied Spoiler-Free Card!' : 'Share Discovery',
      ctaIcon: sharedCopied ? 'check' : 'ios_share',
      secLabel: 'Replay Puzzle',
      secIcon: 'replay',
    },
  };

  const cfg = stateConfig[previewState];

  const handlePrimaryCTA = () => {
    soundFX.playSelect();
    if (previewState === 'completed') {
      const shareText = `INK & GRID · Daily No. 142\n"The Berry Roof Cottage" (15×15)\n🟦🟨🟩⬜\n🔥 ${streakDays} Day Streak`;
      if (navigator.clipboard) {
        navigator.clipboard.writeText(shareText).catch(() => {});
      }
      setSharedCopied(true);
      window.setTimeout(() => setSharedCopied(false), 1800);
      return;
    }
    onPlayToday(false);
  };

  const handleSecondaryRight = () => {
    soundFX.playSelect();
    if (previewState === 'completed') {
      onPlayToday(true);
    } else {
      onNavigate('daily-archive');
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-light-surface text-light-on-surface">
      <ArchitecturalHeader
        currentScreen="daily-atelier"
        onNavigate={onNavigate}
        onOpenSettings={onOpenSettings}
        statusText={`${streakDays} DAY STREAK`}
        statusIcon="local_fire_department"
      />

      <main className="relative flex-1 w-full overflow-hidden flex flex-col justify-between bg-light-surface-container-low">
        {/* Soft Architectural Courtyard Backdrop */}
        <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden" aria-hidden="true">
          <svg viewBox="0 0 1440 820" preserveAspectRatio="xMidYMid slice" className="w-full h-full">
            <rect width="1440" height="820" fill="#FFF9EE" />
            <path d="M0,310 Q720,235 1440,310 L1440,820 L0,820 Z" fill="#C8E2D4" opacity="0.52" />
            <polygon points="0,0 130,58 130,760 0,820" fill="#D95932" opacity="0.82" />
            <polygon points="1440,0 1310,58 1310,760 1440,820" fill="#D95932" opacity="0.82" />
            <polygon points="130,545 1310,545 1440,820 0,820" fill="#FFDEA4" opacity="0.45" />
            <line x1="130" y1="545" x2="1310" y2="545" stroke="#1E1B15" strokeWidth="2" opacity="0.14" />
          </svg>
        </div>

        {/* Top Strip: Date Placard & State Preview Switcher + Archive Entry */}
        <div className="relative z-10 px-gutter-md sm:px-gutter-xl pt-gutter-lg max-w-[1440px] mx-auto w-full flex flex-wrap items-center justify-between gap-gutter-md">
          <div className="bg-light-surface-container-lowest px-gutter-lg py-gutter-sm rounded-xl border-2 border-ink-charcoal shadow-[4px_4px_0px_0px_#1E1B15]">
            <div className="flex items-center gap-gutter-sm mb-0.5 flex-wrap">
              <span className="font-mono text-mono-sm uppercase text-light-primary tabular-nums">
                DAILY NO. 142 · DEC 06, 2026
              </span>
              <span
                className={`font-mono text-mono-sm uppercase px-gutter-sm py-0.5 rounded-full ${cfg.pillClass}`}
              >
                {cfg.pill}
              </span>
            </div>
            <h1 className="font-display text-headline-lg text-ink-charcoal">
              The Daily Atelier
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-gutter-md">
            {/* Interactive State Previewer */}
            <div
              role="group"
              aria-label="Puzzle state preview"
              className="flex items-center gap-gutter-xs bg-light-surface-container-lowest p-1 rounded-full border-2 border-ink-charcoal shadow-[3px_3px_0px_0px_#1E1B15]"
            >
              {(
                [
                  { id: 'unopened', label: 'Unopened' },
                  { id: 'progress', label: 'In Progress' },
                  { id: 'completed', label: 'Completed' },
                ] as const
              ).map((tab) => {
                const active = previewState === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      soundFX.playSelect();
                      setPreviewState(tab.id);
                    }}
                    className={`px-gutter-md py-1.5 rounded-full font-mono text-mono-sm uppercase transition-colors duration-state-change whitespace-nowrap cursor-pointer ${
                      active
                        ? 'bg-light-primary text-light-on-primary'
                        : 'text-ink-charcoal hover:bg-light-surface-container'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            {/* Daily Archive Entry */}
            <button
              type="button"
              onClick={() => {
                soundFX.playSelect();
                onNavigate('daily-archive');
              }}
              className="inline-flex items-center justify-center gap-gutter-sm px-gutter-md py-gutter-sm rounded-lg bg-light-surface-container-lowest text-ink-charcoal border-2 border-ink-charcoal shadow-[3px_3px_0px_0px_#1E1B15] hover:-translate-y-0.5 transition-transform duration-state-change whitespace-nowrap cursor-pointer"
            >
              <span className="material-symbols-outlined text-title-md text-light-primary" aria-hidden="true">
                calendar_month
              </span>
              <span className="font-body text-label-lg">Daily Archive</span>
            </button>
          </div>
        </div>

        {/* Center Stage: Collectible Toy Sculpture + Pedestal Placard */}
        <div className="relative z-10 flex-1 max-w-[1440px] mx-auto w-full px-gutter-md sm:px-gutter-xl py-gutter-md grid grid-cols-1 lg:grid-cols-12 items-center gap-gutter-xl">
          {/* Left/Center: Large Sculptural Mystery Capsule / Collectible Showcase */}
          <div className="lg:col-span-7 flex flex-col items-center justify-center">
            <div className="relative w-full max-w-[660px] h-[340px] sm:h-[440px] flex flex-col items-center">
              <Ssem3DStage
                sceneId="dispenser"
                dispenserState={previewState}
                onSelect={() => handlePrimaryCTA()}
              />
            </div>
          </div>

          {/* Right: Museum Placard Card with Puzzle Details & Actions */}
          <div className="lg:col-span-5 flex justify-center lg:justify-start">
            <article className="w-full max-w-[440px] bg-light-surface-container-lowest border-2 border-ink-charcoal rounded-xl p-gutter-lg shadow-[6px_6px_0px_0px_#1E1B15] flex flex-col gap-gutter-lg">
              <div>
                <div className="flex items-center justify-between gap-gutter-sm mb-gutter-xs">
                  <span className="font-mono text-mono-sm uppercase text-light-secondary tabular-nums">
                    TODAY&apos;S PARCEL · 15 × 15
                  </span>
                  <span className="font-mono text-mono-sm uppercase text-light-tertiary tabular-nums">
                    MEDIUM
                  </span>
                </div>
                <h2 className="font-display text-headline-lg text-ink-charcoal text-balance">
                  {cfg.title}
                </h2>
                <p className="font-body text-body-md text-light-on-surface-variant mt-gutter-xs text-pretty">
                  {cfg.desc}
                </p>
              </div>

              <div className="grid grid-cols-3 gap-gutter-sm pt-gutter-sm border-t-2 border-ink-charcoal/15">
                <div className="bg-light-surface-container-low rounded-md p-gutter-sm border border-ink-charcoal/20">
                  <span className="font-body text-label-sm uppercase text-light-on-surface-variant block">
                    Streak
                  </span>
                  <span className="font-mono text-mono-sm text-ink-charcoal tabular-nums">
                    {streakDays} Days
                  </span>
                </div>
                <div className="bg-light-surface-container-low rounded-md p-gutter-sm border border-ink-charcoal/20">
                  <span className="font-body text-label-sm uppercase text-light-on-surface-variant block">
                    Collected
                  </span>
                  <span className="font-mono text-mono-sm text-ink-charcoal tabular-nums">
                    {totalCollected} Total
                  </span>
                </div>
                <div className="bg-light-surface-container-low rounded-md p-gutter-sm border border-ink-charcoal/20">
                  <span className="font-body text-label-sm uppercase text-light-on-surface-variant block">
                    Next Drop
                  </span>
                  <span className="font-mono text-mono-sm text-light-primary tabular-nums">
                    {countdown}
                  </span>
                </div>
              </div>

              <div className="flex flex-col gap-gutter-sm">
                <button
                  type="button"
                  onClick={handlePrimaryCTA}
                  className="w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-md rounded-lg bg-light-primary text-light-on-primary border-2 border-ink-charcoal shadow-[4px_4px_0px_0px_#1E1B15] hover:-translate-y-0.5 active:translate-y-0 transition-transform duration-state-change whitespace-nowrap cursor-pointer"
                >
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    {cfg.ctaIcon}
                  </span>
                  <span className="font-body text-label-lg">{cfg.ctaLabel}</span>
                </button>

                <div className="grid grid-cols-2 gap-gutter-sm">
                  <button
                    type="button"
                    onClick={() => {
                      soundFX.playSelect();
                      onNavigate('multiplayer-lobby');
                    }}
                    className="inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-gutter-sm rounded-lg bg-light-surface-container-lowest text-ink-charcoal border-2 border-ink-charcoal shadow-[2px_2px_0px_0px_#1E1B15] hover:bg-light-surface-container transition-colors duration-state-change whitespace-nowrap cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-title-md text-light-secondary" aria-hidden="true">
                      group
                    </span>
                    <span className="font-body text-label-lg">Play Together</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleSecondaryRight}
                    className="inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-gutter-sm rounded-lg bg-light-surface-container-lowest text-ink-charcoal border-2 border-ink-charcoal shadow-[2px_2px_0px_0px_#1E1B15] hover:bg-light-surface-container transition-colors duration-state-change whitespace-nowrap cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-title-md text-light-tertiary" aria-hidden="true">
                      {cfg.secIcon}
                    </span>
                    <span className="font-body text-label-lg">{cfg.secLabel}</span>
                  </button>
                </div>
              </div>
            </article>
          </div>
        </div>

        {/* Subtle Bottom Gallery Note */}
        <footer className="relative z-10 px-gutter-md sm:px-gutter-xl pb-gutter-md max-w-[1440px] mx-auto w-full flex flex-wrap items-center justify-between gap-gutter-sm">
          <span className="font-mono text-mono-sm uppercase text-light-on-surface-variant">
            EDITION · DEC 06, 2026 · ARCHITECTURAL MINIATURE SERIES
          </span>
          <span className="font-mono text-mono-sm uppercase text-light-on-surface-variant">
            ARCHIVE OPEN FOR ALL PAST PARCELS
          </span>
        </footer>
      </main>
    </div>
  );
};
