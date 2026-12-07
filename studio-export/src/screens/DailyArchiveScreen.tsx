import React, { useState } from 'react';
import { ArchitecturalHeader } from '../components/ArchitecturalHeader';
import { CellState, DailyDayEntry, ScreenId } from '../types/game';
import { soundFX } from '../utils/audio';
import {
  formatHumanDate,
  formatLocalDateKey,
  getDailyPuzzleForDate,
  getMonthCalendarMeta,
  getTodayDateKey,
  isFutureDateKey,
  parseDateKey,
} from '../utils/dailySystem';
import { calculateProgress } from '../utils/nonogram';

interface DailyArchiveScreenProps {
  onNavigate: (screen: ScreenId) => void;
  onOpenSettings: () => void;
  completedDates: Record<string, { elapsedSeconds: number; accuracy: number }>;
  boardSaves: Record<string, CellState[][]>;
  streakDays: number;
  onPlayDailyDate: (dateKey: string) => void;
}

const CollectibleIcon: React.FC<{
  icon: DailyDayEntry['icon'];
  sizeClass?: string;
}> = ({ icon, sizeClass = 'w-10 h-10' }) => {
  switch (icon) {
    case 'cottage':
      return (
        <svg viewBox="0 0 64 64" className={sizeClass}>
          <rect x="14" y="28" width="36" height="24" rx="6" fill="#FFF9EE" stroke="#1E1B15" strokeWidth="2.5" />
          <path d="M10,30 Q32,10 54,30 Z" fill="#0B57C2" stroke="#1E1B15" strokeWidth="2.5" />
          <rect x="27" y="36" width="10" height="16" rx="5" fill="#D95932" stroke="#1E1B15" strokeWidth="2" />
        </svg>
      );
    case 'mushroom':
      return (
        <svg viewBox="0 0 64 64" className={sizeClass}>
          <rect x="20" y="32" width="24" height="20" rx="8" fill="#FFF9EE" stroke="#1E1B15" strokeWidth="2.5" />
          <path d="M10,34 Q32,8 54,34 Z" fill="#D95932" stroke="#1E1B15" strokeWidth="2.5" />
          <circle cx="26" cy="24" r="3" fill="#FFF9EE" />
          <circle cx="38" cy="22" r="3" fill="#FFF9EE" />
        </svg>
      );
    case 'tower':
      return (
        <svg viewBox="0 0 64 64" className={sizeClass}>
          <rect x="20" y="18" width="24" height="34" rx="7" fill="#4E8C6F" stroke="#1E1B15" strokeWidth="2.5" />
          <rect x="24" y="10" width="16" height="10" rx="4" fill="#F0B429" stroke="#1E1B15" strokeWidth="2.5" />
          <circle cx="32" cy="32" r="5" fill="#FFF9EE" stroke="#1E1B15" strokeWidth="2" />
        </svg>
      );
    case 'awning':
      return (
        <svg viewBox="0 0 64 64" className={sizeClass}>
          <rect x="14" y="24" width="36" height="28" rx="6" fill="#FFF9EE" stroke="#1E1B15" strokeWidth="2.5" />
          <rect x="12" y="18" width="40" height="10" rx="5" fill="#F0B429" stroke="#1E1B15" strokeWidth="2.5" />
          <rect x="26" y="36" width="12" height="16" rx="6" fill="#0B57C2" stroke="#1E1B15" strokeWidth="2" />
        </svg>
      );
    case 'progress':
      return (
        <svg viewBox="0 0 64 64" className={sizeClass}>
          <rect x="16" y="26" width="32" height="24" rx="6" fill="#FFDEA4" stroke="#1E1B15" strokeWidth="2.5" />
          <path
            d="M12,28 Q32,12 52,28 Z"
            fill="#FFF9EE"
            stroke="#1E1B15"
            strokeWidth="2"
            strokeDasharray="4 3"
          />
        </svg>
      );
    case 'sealed':
    default:
      return (
        <svg viewBox="0 0 64 64" className={sizeClass}>
          <path
            d="M18,50 L18,28 C18,16 46,16 46,28 L46,50 Z"
            fill="#DFE2F2"
            stroke="#1E1B15"
            strokeWidth="2.5"
          />
          <rect x="28" y="18" width="8" height="32" fill="#D95932" stroke="#1E1B15" strokeWidth="2" />
          <circle cx="32" cy="34" r="6" fill="#0B57C2" stroke="#1E1B15" strokeWidth="2" />
        </svg>
      );
  }
};

export const DailyArchiveScreen: React.FC<DailyArchiveScreenProps> = ({
  onNavigate,
  onOpenSettings,
  completedDates,
  boardSaves,
  streakDays,
  onPlayDailyDate,
}) => {
  const todayKey = getTodayDateKey();
  const todayDate = parseDateKey(todayKey);
  const [viewYear, setViewYear] = useState(todayDate.getFullYear());
  const [viewMonth, setViewMonth] = useState(todayDate.getMonth());
  const [selectedDateKey, setSelectedDateKey] = useState(todayKey);

  const { daysInMonth, leadingEmpty, monthLabel } = getMonthCalendarMeta(viewYear, viewMonth);
  const isCurrentMonth =
    viewYear === todayDate.getFullYear() && viewMonth === todayDate.getMonth();

  const shiftMonth = (delta: number) => {
    soundFX.playSelect();
    const next = new Date(viewYear, viewMonth + delta, 1);
    setViewYear(next.getFullYear());
    setViewMonth(next.getMonth());
    const clampedDay =
      next.getFullYear() === todayDate.getFullYear() && next.getMonth() === todayDate.getMonth()
        ? todayDate.getDate()
        : 1;
    setSelectedDateKey(
      formatLocalDateKey(new Date(next.getFullYear(), next.getMonth(), clampedDay))
    );
  };

  let monthUnlockedCount = 0;
  let monthAvailableCount = 0;
  for (let d = 1; d <= daysInMonth; d++) {
    const dk = formatLocalDateKey(new Date(viewYear, viewMonth, d));
    if (!isFutureDateKey(dk, todayKey)) {
      monthAvailableCount++;
      if (completedDates[dk]) monthUnlockedCount++;
    }
  }

  const selSpec = getDailyPuzzleForDate(selectedDateKey);
  const selCompleted = Boolean(completedDates[selectedDateKey]);
  const selSaved = boardSaves[`daily-${selectedDateKey}`];
  const selProgressPct = selSaved ? calculateProgress(selSaved, selSpec.solution) : 0;
  const selIsFuture = isFutureDateKey(selectedDateKey, todayKey);
  const selIsToday = selectedDateKey === todayKey;

  let statusPillText = selIsToday ? 'TODAY · UNOPENED' : 'UNOPENED';
  let statusPillClass =
    'bg-light-mustard-container text-light-on-mustard-container border border-ink-charcoal';
  let ctaLabel = selIsToday ? "Play Today's Puzzle" : 'Play Archive Puzzle';
  let ctaIcon = 'play_arrow';
  let displayIcon: DailyDayEntry['icon'] = 'sealed';
  let displayTitle = `Mystery Parcel No. ${selSpec.parcelNumber}`;

  if (selCompleted) {
    statusPillText = 'COLLECTED ★';
    statusPillClass =
      'bg-light-tertiary-container text-light-on-tertiary-container border border-ink-charcoal';
    ctaLabel = 'Replay Collectible';
    ctaIcon = 'replay';
    displayIcon = selSpec.icon;
    displayTitle = selSpec.name;
  } else if (selProgressPct > 0) {
    statusPillText = `${selProgressPct}% IN PROGRESS`;
    statusPillClass =
      'bg-light-secondary-container text-light-on-secondary-container border border-ink-charcoal';
    ctaLabel = 'Resume Puzzle';
    ctaIcon = 'resume';
    displayIcon = 'progress';
  }

  return (
    <div className="min-h-screen flex flex-col bg-light-surface text-light-on-surface">
      <ArchitecturalHeader
        currentScreen="daily-archive"
        onNavigate={onNavigate}
        onOpenSettings={onOpenSettings}
        statusText={`${streakDays} DAY STREAK`}
        statusIcon="local_fire_department"
      />

      <main className="relative flex-1 w-full bg-light-surface-container-low px-gutter-md sm:px-gutter-xl py-gutter-lg">
        <div className="max-w-[1360px] mx-auto flex flex-col gap-gutter-lg">
          {/* Top Bar */}
          <div className="flex flex-wrap items-center justify-between gap-gutter-md">
            <div className="flex items-center gap-gutter-md">
              <button
                type="button"
                onClick={() => {
                  soundFX.playSelect();
                  onNavigate('daily-atelier');
                }}
                className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-sm rounded-lg bg-light-surface-container-lowest text-ink-charcoal border-2 border-ink-charcoal shadow-[3px_3px_0px_0px_#1E1B15] hover:-translate-y-0.5 transition-transform duration-state-change whitespace-nowrap cursor-pointer"
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  arrow_back
                </span>
                <span className="font-body text-label-lg">Daily Atelier</span>
              </button>

              <div>
                <span className="font-mono text-mono-sm uppercase text-light-primary block">
                  COLLECTIBLE DISPLAY CABINET
                </span>
                <h1 className="font-display text-headline-lg text-ink-charcoal">
                  Daily Archive
                </h1>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-gutter-md">
              <div className="flex items-center gap-gutter-xs bg-light-surface-container-lowest px-gutter-sm py-1.5 rounded-xl border-2 border-ink-charcoal shadow-[3px_3px_0px_0px_#1E1B15]">
                <span className="font-mono text-mono-sm uppercase text-light-tertiary px-gutter-sm tabular-nums">
                  {monthUnlockedCount} / {monthAvailableCount} UNLOCKED
                </span>
              </div>

              <div className="flex items-center gap-gutter-xs bg-light-surface-container-lowest p-1.5 rounded-xl border-2 border-ink-charcoal shadow-[3px_3px_0px_0px_#1E1B15]">
                <button
                  type="button"
                  aria-label="Previous month"
                  onClick={() => shiftMonth(-1)}
                  className="inline-flex items-center justify-center w-9 h-9 rounded-lg hover:bg-light-surface-container text-ink-charcoal cursor-pointer"
                >
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    chevron_left
                  </span>
                </button>
                <span className="font-display text-title-md text-ink-charcoal px-gutter-md min-w-[148px] text-center">
                  {monthLabel}
                </span>
                <button
                  type="button"
                  aria-label="Next month"
                  disabled={isCurrentMonth}
                  onClick={() => shiftMonth(1)}
                  className="inline-flex items-center justify-center w-9 h-9 rounded-lg hover:bg-light-surface-container text-ink-charcoal disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                >
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    chevron_right
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    soundFX.playSelect();
                    setViewYear(todayDate.getFullYear());
                    setViewMonth(todayDate.getMonth());
                    setSelectedDateKey(todayKey);
                  }}
                  className="px-gutter-md py-1.5 rounded-lg bg-light-primary text-light-on-primary font-mono text-mono-sm uppercase ml-gutter-xs whitespace-nowrap cursor-pointer"
                >
                  Today
                </button>
              </div>
            </div>
          </div>

          {/* Main Split */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
            <section
              aria-label="Monthly Collectible Calendar"
              className="lg:col-span-8 bg-light-surface-container-lowest border-2 border-ink-charcoal rounded-xl p-gutter-md sm:p-gutter-lg shadow-[6px_6px_0px_0px_#1E1B15]"
            >
              <div className="grid grid-cols-7 gap-gutter-sm mb-gutter-sm text-center">
                {['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'].map((wd) => (
                  <span key={wd} className="font-mono text-mono-sm uppercase text-light-on-surface-variant">
                    {wd}
                  </span>
                ))}
              </div>

              <div className="grid grid-cols-7 gap-gutter-sm">
                {Array.from({ length: leadingEmpty }).map((_, idx) => (
                  <div key={`empty-${idx}`} />
                ))}

                {Array.from({ length: daysInMonth }, (_, i) => i + 1).map((d) => {
                  const dk = formatLocalDateKey(new Date(viewYear, viewMonth, d));
                  const isFuture = isFutureDateKey(dk, todayKey);
                  const isToday = dk === todayKey;
                  const isSelected = dk === selectedDateKey;
                  const isDone = Boolean(completedDates[dk]);
                  const hasSave = Boolean(boardSaves[`daily-${dk}`]);
                  const daySpec = getDailyPuzzleForDate(dk);

                  let cls =
                    'relative min-h-[76px] rounded-xl border-2 p-1.5 flex flex-col items-center justify-between transition-transform duration-state-change ';
                  if (isFuture) {
                    cls += 'bg-light-surface-container-high border-light-outline-variant cursor-not-allowed';
                  } else if (isSelected) {
                    cls +=
                      'bg-light-mustard-container border-ink-charcoal shadow-[3px_3px_0px_0px_#1E1B15] -translate-y-0.5 cursor-pointer';
                  } else if (isDone) {
                    cls += 'bg-light-surface-container-low border-ink-charcoal hover:-translate-y-0.5 cursor-pointer';
                  } else if (hasSave) {
                    cls += 'bg-light-secondary-container/40 border-ink-charcoal hover:-translate-y-0.5 cursor-pointer';
                  } else {
                    cls += 'bg-light-surface-container-lowest border-ink-charcoal hover:-translate-y-0.5 cursor-pointer';
                  }

                  const cellIcon: DailyDayEntry['icon'] = isDone
                    ? daySpec.icon
                    : hasSave
                      ? 'progress'
                      : 'sealed';

                  return (
                    <button
                      key={dk}
                      type="button"
                      disabled={isFuture}
                      onClick={() => {
                        soundFX.playSelect();
                        setSelectedDateKey(dk);
                      }}
                      className={cls}
                    >
                      <span
                        className={`font-mono text-mono-sm self-start leading-none tabular-nums ${
                          isFuture ? 'text-light-on-surface-variant' : 'text-ink-charcoal'
                        }`}
                      >
                        {d}
                      </span>

                      {isFuture ? (
                        <span
                          className="material-symbols-outlined text-title-md text-light-on-surface-variant opacity-60"
                          aria-hidden="true"
                        >
                          lock
                        </span>
                      ) : (
                        <CollectibleIcon icon={cellIcon} />
                      )}

                      {isToday ? (
                        <span className="w-2 h-2 rounded-full bg-cobalt-blue" aria-label="Today" />
                      ) : (
                        <span className="h-2" />
                      )}
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center gap-gutter-lg mt-gutter-md pt-gutter-md border-t-2 border-ink-charcoal/10">
                <div className="flex items-center gap-gutter-xs">
                  <span className="w-3 h-3 rounded-full bg-sage-green border border-ink-charcoal inline-block" />
                  <span className="font-body text-label-sm uppercase text-light-on-surface-variant">
                    Collected
                  </span>
                </div>
                <div className="flex items-center gap-gutter-xs">
                  <span className="w-3 h-3 rounded-full bg-mustard-yellow border border-ink-charcoal inline-block" />
                  <span className="font-body text-label-sm uppercase text-light-on-surface-variant">
                    In Progress
                  </span>
                </div>
                <div className="flex items-center gap-gutter-xs">
                  <span className="w-3 h-3 rounded-full bg-cobalt-blue border border-ink-charcoal inline-block" />
                  <span className="font-body text-label-sm uppercase text-light-on-surface-variant">
                    Today / Unopened
                  </span>
                </div>
                <div className="flex items-center gap-gutter-xs">
                  <span className="w-3 h-3 rounded-full bg-light-surface-dim border border-light-outline inline-block" />
                  <span className="font-body text-label-sm uppercase text-light-on-surface-variant">
                    Future Parcel
                  </span>
                </div>
              </div>
            </section>

            {/* Selected Date Detail Placard */}
            <aside className="lg:col-span-4 bg-light-surface-container-lowest border-2 border-ink-charcoal rounded-xl p-gutter-lg shadow-[6px_6px_0px_0px_#1E1B15] flex flex-col gap-gutter-md">
              <div className="flex items-center justify-between gap-gutter-sm">
                <span className="font-mono text-mono-sm uppercase text-light-primary tabular-nums">
                  {formatHumanDate(selectedDateKey)} · NO. {selSpec.parcelNumber}
                </span>
                <span
                  className={`font-mono text-mono-sm uppercase px-gutter-sm py-0.5 rounded-full whitespace-nowrap ${statusPillClass}`}
                >
                  {statusPillText}
                </span>
              </div>

              <div className="w-full h-[210px] rounded-xl bg-light-surface-container-low border-2 border-ink-charcoal flex items-center justify-center p-gutter-md">
                <CollectibleIcon icon={displayIcon} sizeClass="w-32 h-32" />
              </div>

              <div>
                <h2 className="font-display text-headline-md text-ink-charcoal">
                  {displayTitle}
                </h2>
                <p className="font-mono text-mono-sm uppercase text-light-on-surface-variant mt-gutter-xs tabular-nums">
                  {selSpec.sizeLabel} · {selSpec.diff} DIFFICULTY
                </p>
              </div>

              <button
                type="button"
                disabled={selIsFuture}
                onClick={() => {
                  soundFX.playSelect();
                  onPlayDailyDate(selectedDateKey);
                }}
                className="w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-md rounded-lg bg-light-primary text-light-on-primary border-2 border-ink-charcoal shadow-[4px_4px_0px_0px_#1E1B15] hover:-translate-y-0.5 transition-transform duration-state-change whitespace-nowrap cursor-pointer disabled:opacity-50"
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  {ctaIcon}
                </span>
                <span className="font-body text-label-lg">{ctaLabel}</span>
              </button>
            </aside>
          </div>
        </div>
      </main>
    </div>
  );
};
