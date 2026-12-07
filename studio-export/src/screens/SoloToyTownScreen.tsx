import React from 'react';
import { ArchitecturalHeader } from '../components/ArchitecturalHeader';
import { Ssem3DStage } from '../components/Ssem3DStage';
import {
  CampaignChapterDef,
  CampaignLevelDef,
  getChapterClearedCount,
  isLevelUnlocked,
} from '../data/soloCampaign';
import { ScreenId } from '../types/game';
import { soundFX } from '../utils/audio';

interface SoloToyTownScreenProps {
  onNavigate: (screen: ScreenId) => void;
  onOpenSettings: () => void;
  chapter: CampaignChapterDef;
  solvedIds: string[];
  selectedLevelNum: number;
  onSelectLevel: (num: number) => void;
  onPlayLevel: (lvl: CampaignLevelDef) => void;
}

export const SoloToyTownScreen: React.FC<SoloToyTownScreenProps> = ({
  onNavigate,
  onOpenSettings,
  chapter,
  solvedIds,
  selectedLevelNum,
  onSelectLevel,
  onPlayLevel,
}) => {
  const levels = chapter.levels;
  const clampedNum = Math.max(1, Math.min(levels.length, selectedLevelNum));
  const activeLevel = levels.find((l) => l.level === clampedNum) || levels[0];
  const clearedCount = getChapterClearedCount(chapter.id, solvedIds);
  const activeSolved = solvedIds.includes(activeLevel.id);
  const activeUnlocked = isLevelUnlocked(chapter.id, activeLevel.level, solvedIds);

  const handleSelect = (num: number) => {
    const validNum = Math.max(1, Math.min(levels.length, num));
    soundFX.playSelect();
    onSelectLevel(validNum);
  };

  const levelTag = activeSolved
    ? `LEVEL 0${activeLevel.level} · CLEARED ★`
    : activeUnlocked
      ? `LEVEL 0${activeLevel.level} · UNLOCKED`
      : `LEVEL 0${activeLevel.level} · LOCKED`;

  return (
    <div className="min-h-screen flex flex-col bg-light-surface text-light-on-surface">
      <ArchitecturalHeader
        currentScreen="solo-toytown"
        onNavigate={onNavigate}
        onOpenSettings={onOpenSettings}
        statusText={`CH.${chapter.numberLabel} · ${clearedCount} / ${levels.length} ★`}
      />

      <main className="relative flex-1 w-full overflow-hidden flex flex-col justify-between bg-light-surface-container-low">
        {/* Floating District Title Placard */}
        <div className="relative z-20 px-gutter-md sm:px-gutter-xl pt-gutter-md max-w-[1440px] mx-auto w-full flex flex-wrap items-start justify-between gap-gutter-md pointer-events-none">
          <div className="pointer-events-auto flex items-center gap-gutter-sm">
            <button
              type="button"
              onClick={() => {
                soundFX.playSelect();
                onNavigate('solo-courtyard');
              }}
              aria-label="Back to Chapter Courtyard"
              className="w-11 h-11 rounded-xl bg-light-surface-container-lowest border-2 border-ink-charcoal shadow-[4px_4px_0px_0px_#1E1B15] flex items-center justify-center hover:bg-light-surface-container cursor-pointer"
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                arrow_back
              </span>
            </button>

            <div className="bg-light-surface-container-lowest px-gutter-lg py-gutter-sm rounded-xl border-2 border-ink-charcoal shadow-[4px_4px_0px_0px_#1E1B15]">
              <span className="font-mono text-mono-sm uppercase text-light-primary block">
                CHAPTER {chapter.numberLabel} · {chapter.title.toUpperCase()}
              </span>
              <h1 className="font-display text-headline-lg text-ink-charcoal">
                {chapter.districtTitle}
              </h1>
            </div>
          </div>

          <div className="pointer-events-auto hidden sm:flex items-center gap-gutter-sm bg-light-surface-container-lowest px-gutter-md py-gutter-xs rounded-full border-2 border-ink-charcoal shadow-[3px_3px_0px_0px_#1E1B15]">
            <span className="w-3 h-3 rounded-full bg-player-1 border border-ink-charcoal" />
            <span className="font-mono text-mono-sm text-ink-charcoal tabular-nums">
              SOLO · LV.{String(clampedNum).padStart(2, '0')} / {String(levels.length).padStart(2, '0')}
            </span>
          </div>
        </div>

        {/* Interactive Isometric Toy Town Diorama */}
        <div className="relative z-10 flex-1 flex items-center justify-center px-gutter-md">
          <Ssem3DStage
            sceneId="village"
            activeLevel={clampedNum}
            onSelect={(lvl) => handleSelect(Number(lvl))}
            className="h-[360px] sm:h-[480px] lg:h-[520px] max-w-[1320px]"
          />
        </div>

        {/* Bottom Level Placard & Quick Level Strip */}
        <footer className="relative z-20 px-gutter-md sm:px-gutter-xl pb-gutter-md max-w-[1440px] mx-auto w-full flex flex-wrap items-end justify-between gap-gutter-md">
          <div className="flex items-center gap-1.5 bg-light-surface-container-lowest p-1.5 rounded-full border-2 border-ink-charcoal shadow-[3px_3px_0px_0px_#1E1B15]">
            {levels.map((lvl) => {
              const active = lvl.level === clampedNum;
              const unlocked = isLevelUnlocked(chapter.id, lvl.level, solvedIds);
              const cleared = solvedIds.includes(lvl.id);
              return (
                <button
                  key={lvl.level}
                  type="button"
                  onClick={() => handleSelect(lvl.level)}
                  className={`w-9 h-9 rounded-full font-mono text-mono-sm transition-colors duration-state-change cursor-pointer flex items-center justify-center ${
                    active
                      ? 'bg-light-primary text-light-on-primary'
                      : cleared
                        ? 'bg-light-tertiary-container text-light-on-tertiary-container'
                        : unlocked
                          ? 'text-ink-charcoal hover:bg-light-surface-container'
                          : 'text-light-on-surface-variant opacity-50'
                  }`}
                  title={
                    cleared
                      ? `${lvl.title} (Cleared)`
                      : unlocked
                        ? lvl.title
                        : `${lvl.title} (Locked — clear previous level)`
                  }
                >
                  {unlocked ? lvl.level : '🔒'}
                </button>
              );
            })}
          </div>

          <article className="bg-light-surface-container-lowest border-2 border-ink-charcoal rounded-xl p-gutter-md shadow-[5px_5px_0px_0px_#1E1B15] flex items-center justify-between gap-gutter-lg w-full md:w-auto md:min-w-[460px]">
            <div className="min-w-0">
              <div className="flex items-center gap-gutter-sm mb-1 flex-wrap">
                <span className="font-mono text-mono-sm text-light-primary uppercase">
                  {levelTag}
                </span>
                <span className="font-mono text-mono-sm text-light-on-surface-variant">
                  {activeLevel.sizeLabel} · {activeLevel.difficulty}
                </span>
              </div>
              <h2 className="font-headline text-headline-md text-ink-charcoal">
                {activeLevel.title}
              </h2>
              <p className="font-body text-body-md text-light-on-surface-variant">
                {activeUnlocked
                  ? activeLevel.desc
                  : `Clear Level 0${activeLevel.level - 1} in this chapter to unlock.`}
              </p>
            </div>

            <button
              type="button"
              disabled={!activeUnlocked}
              onClick={() => {
                soundFX.playSelect();
                onPlayLevel(activeLevel);
              }}
              className="shrink-0 inline-flex items-center justify-center gap-gutter-xs px-gutter-lg py-gutter-sm rounded-full bg-light-primary text-light-on-primary border-2 border-ink-charcoal shadow-[3px_3px_0px_0px_#1E1B15] hover:-translate-y-0.5 transition-transform duration-state-change whitespace-nowrap cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
            >
              <span className="font-body text-label-lg">
                {activeSolved ? 'Replay Level' : activeUnlocked ? 'Play Level' : 'Locked'}
              </span>
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                {activeUnlocked ? 'play_arrow' : 'lock'}
              </span>
            </button>
          </article>
        </footer>
      </main>
    </div>
  );
};
