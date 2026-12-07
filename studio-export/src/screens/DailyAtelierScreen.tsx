import React, { useEffect, useState } from 'react';
import { ArchitecturalHeader } from '../components/ArchitecturalHeader';
import { Ssem3DStage } from '../components/Ssem3DStage';
import { ScreenId } from '../types/game';
import { soundFX } from '../utils/audio';
import { formatHumanDate, getDailyPuzzleForDate, getUtcCountdownText } from '../utils/dailySystem';
import { apiJson } from '../utils/multiplayerClient';

type DailyPreviewState = 'unopened' | 'progress' | 'completed';

interface DailyAtelierScreenProps {
  onNavigate: (screen: ScreenId) => void;
  onOpenSettings: () => void;
  todayDateKey: string;
  actualTodayState: DailyPreviewState;
  actualProgressPct: number;
  streakDays: number;
  totalCollected: number;
  onPlayToday: (forceRestart?: boolean) => void;
}

export const DailyAtelierScreen: React.FC<DailyAtelierScreenProps> = ({
  onNavigate,
  onOpenSettings,
  todayDateKey,
  actualTodayState,
  actualProgressPct,
  streakDays,
  totalCollected,
  onPlayToday,
}) => {
  const [sharedCopied, setSharedCopied] = useState(false);
  const [countdown, setCountdown] = useState(() => getUtcCountdownText());
  const [communitySolves, setCommunitySolves] = useState<number | null>(null);
  const todaySpec = getDailyPuzzleForDate(todayDateKey);
  const humanDate = formatHumanDate(todayDateKey);

  useEffect(() => {
    const updateCountdown = () => setCountdown(getUtcCountdownText());
    updateCountdown();
    const timer = window.setInterval(updateCountdown, 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    let cancelled = false;
    apiJson<{ ok?: boolean; totalSolves?: number }>(`/api/community/city?date=${encodeURIComponent(todayDateKey)}`)
      .then((res) => {
        if (!cancelled && typeof res.totalSolves === 'number') {
          setCommunitySolves(res.totalSolves);
        }
      })
      .catch(() => {
        // Offline/local fallback keeps communitySolves null rather than fabricating counts
      });
    return () => {
      cancelled = true;
    };
  }, [todayDateKey]);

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
      title: `Mystery Parcel No. ${todaySpec.parcelNumber}`,
      desc: `A sealed ${todaySpec.sizeLabel} architectural miniature for ${humanDate}. Solve today's Nonogram grid to unveil and collect it.`,
      ctaLabel: "Open Today's Puzzle",
      ctaIcon: 'play_arrow',
      secLabel: 'View Archive',
      secIcon: 'inventory_2',
    },
    progress: {
      pill: `${actualProgressPct}% IN PROGRESS`,
      pillClass:
        'bg-light-secondary-container text-light-on-secondary-container border border-ink-charcoal',
      title: `Parcel No. ${todaySpec.parcelNumber} · Unsealed`,
      desc: `Your grid is ${actualProgressPct}% complete. Resume solving to unveil today's miniature sculpture.`,
      ctaLabel: 'Continue Puzzle',
      ctaIcon: 'resume',
      secLabel: 'View Archive',
      secIcon: 'inventory_2',
    },
    completed: {
      pill: 'COLLECTED ★',
      pillClass:
        'bg-light-tertiary-container text-light-on-tertiary-container border border-ink-charcoal',
      title: todaySpec.name,
      desc: `Today's miniature sculpture has been unveiled and cataloged in your daily archive cabinet.`,
      ctaLabel: sharedCopied ? 'Copied Spoiler-Free Card!' : 'Share Discovery',
      ctaIcon: sharedCopied ? 'check' : 'ios_share',
      secLabel: 'Replay Puzzle',
      secIcon: 'replay',
    },
  };

  const cfg = stateConfig[actualTodayState];

  const handlePrimaryCTA = () => {
    soundFX.playSelect();
    if (actualTodayState === 'completed') {
      const shareText = `INK & GRID · Daily No. ${todaySpec.parcelNumber} (${humanDate})\n"${todaySpec.name}" (${todaySpec.sizeLabel})\n🔥 ${streakDays} Day Streak`;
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
    if (actualTodayState === 'completed') {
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

      <main className="relative flex-1 flex flex-col justify-between overflow-hidden bg-light-surface-container-low">
        <div
          className="pointer-events-none absolute inset-x-0 bottom-0 h-[44%] bg-light-surface-container border-t-2 border-ink-charcoal/15"
          aria-hidden="true"
        />

        {/* Top Atelier Header Row */}
        <div className="relative z-10 px-gutter-md sm:px-gutter-xl pt-gutter-lg flex flex-wrap items-center justify-between gap-gutter-md max-w-[1440px] mx-auto w-full">
          <div>
            <div className="flex items-center gap-gutter-sm mb-gutter-xs flex-wrap">
              <span className="font-mono text-mono-sm uppercase text-light-primary tabular-nums">
                DAILY NO. {todaySpec.parcelNumber} · {humanDate}
              </span>
              <span
                className={`px-gutter-sm py-0.5 rounded-full font-mono text-label-sm uppercase ${cfg.pillClass}`}
              >
                {cfg.pill}
              </span>
            </div>
            <h1 className="font-display text-headline-lg text-ink-charcoal">
              The Daily Atelier
            </h1>
          </div>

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

        {/* Center Stage */}
        <div className="relative z-10 flex-1 max-w-[1440px] mx-auto w-full px-gutter-md sm:px-gutter-xl py-gutter-md grid grid-cols-1 lg:grid-cols-12 items-center gap-gutter-xl">
          <div className="lg:col-span-7 flex flex-col items-center justify-center">
            <div className="relative w-full max-w-[660px] h-[340px] sm:h-[440px] flex flex-col items-center">
              <Ssem3DStage
                sceneId="dispenser"
                dispenserState={actualTodayState}
                onSelect={() => handlePrimaryCTA()}
              />
            </div>
          </div>

          <div className="lg:col-span-5 flex justify-center lg:justify-start">
            <article className="w-full max-w-[440px] bg-light-surface-container-lowest border-2 border-ink-charcoal rounded-xl p-gutter-lg shadow-[6px_6px_0px_0px_#1E1B15] flex flex-col gap-gutter-lg">
              <div>
                <div className="flex items-center justify-between gap-gutter-sm mb-gutter-xs">
                  <span className="font-mono text-mono-sm uppercase text-light-secondary tabular-nums">
                    TODAY&apos;S PARCEL · {todaySpec.sizeLabel}
                  </span>
                  <span className="font-mono text-mono-sm uppercase text-light-tertiary tabular-nums">
                    {communitySolves !== null
                      ? `${communitySolves} COMMUNITY SOLVED`
                      : todaySpec.diff}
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
                    {streakDays} {streakDays === 1 ? 'Day' : 'Days'}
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
                    <span className="font-body text-label-lg">Co-op Mode</span>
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

        <footer className="relative z-10 px-gutter-md sm:px-gutter-xl pb-gutter-md max-w-[1440px] mx-auto w-full flex flex-wrap items-center justify-between gap-gutter-sm">
          <span className="font-mono text-mono-sm uppercase text-light-on-surface-variant">
            EDITION · {humanDate} · LOCAL MIDNIGHT REFRESH
          </span>
          <span className="font-mono text-mono-sm uppercase text-light-on-surface-variant">
            ALL PAST PARCELS AVAILABLE IN ARCHIVE
          </span>
        </footer>
      </main>
    </div>
  );
};
