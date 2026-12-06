import { Ssem3DStage } from '../components/Ssem3DStage';
import React from 'react';
import { ArchitecturalHeader } from '../components/ArchitecturalHeader';
import { ScreenId, SoloChapter, SoloLevel } from '../types/game';
import { soundFX } from '../utils/audio';

interface SoloToyTownScreenProps {
  onNavigate: (screen: ScreenId) => void;
  onOpenSettings: () => void;
  chapter: SoloChapter;
  levels: SoloLevel[];
  selectedLevelNum: number;
  onSelectLevel: (num: number) => void;
  onPlayLevel: (lvl: SoloLevel) => void;
}

export const SoloToyTownScreen: React.FC<SoloToyTownScreenProps> = ({
  onNavigate,
  onOpenSettings,
  chapter,
  levels,
  selectedLevelNum,
  onSelectLevel,
  onPlayLevel,
}) => {
  const activeLevel = levels.find((l) => l.level === selectedLevelNum) || levels[5];
  const clearedCount = levels.filter((l) => l.status === 'cleared').length;

  const handleSelect = (num: number) => {
    soundFX.playSelect();
    onSelectLevel(num);
  };

  return (
    <div className="min-h-screen flex flex-col bg-light-surface text-light-on-surface">
      <ArchitecturalHeader
        currentScreen="solo-toytown"
        onNavigate={onNavigate}
        onOpenSettings={onOpenSettings}
        statusText={`${chapter.id.toUpperCase().replace('CH', 'CH.')} · ${clearedCount} / ${levels.length} ★`}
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
                DISTRICT {chapter.id.replace('ch', '0')} · MINIATURE TOWN
              </span>
              <h1 className="font-display text-headline-lg text-ink-charcoal">
                Mustard &amp; Mint Village
              </h1>
            </div>
          </div>

          <div className="pointer-events-auto hidden sm:flex items-center gap-gutter-sm bg-light-surface-container-lowest px-gutter-md py-gutter-xs rounded-full border-2 border-ink-charcoal shadow-[3px_3px_0px_0px_#1E1B15]">
            <span className="w-3 h-3 rounded-full bg-player-1 border border-ink-charcoal" />
            <span className="font-mono text-mono-sm text-ink-charcoal tabular-nums">
              ARIA · EXPLORING LV.{String(selectedLevelNum).padStart(2, '0')}
            </span>
          </div>
        </div>

        {/* Interactive Isometric Toy Town Diorama */}
        <div className="relative z-10 flex-1 flex items-center justify-center px-gutter-md">
          <Ssem3DStage
            sceneId="village"
            activeLevel={selectedLevelNum}
            onSelect={(lvl) => handleSelect(Number(lvl))}
            className="h-[360px] sm:h-[480px] lg:h-[520px] max-w-[1320px]"
          />
        </div>

        {/* Bottom Level Placard & Quick Chapter Strip */}
        <footer className="relative z-20 px-gutter-md sm:px-gutter-xl pb-gutter-md max-w-[1440px] mx-auto w-full flex flex-wrap items-end justify-between gap-gutter-md">
          <div className="flex items-center gap-1.5 bg-light-surface-container-lowest p-1.5 rounded-full border-2 border-ink-charcoal shadow-[3px_3px_0px_0px_#1E1B15]">
            {levels.map((lvl) => {
              const active = lvl.level === selectedLevelNum;
              return (
                <button
                  key={lvl.level}
                  type="button"
                  onClick={() => handleSelect(lvl.level)}
                  className={`w-9 h-9 rounded-full font-mono text-mono-sm transition-colors duration-state-change cursor-pointer ${
                    active
                      ? 'bg-light-primary text-light-on-primary'
                      : 'text-ink-charcoal hover:bg-light-surface-container'
                  }`}
                >
                  {lvl.level}
                </button>
              );
            })}
          </div>

          <article className="bg-light-surface-container-lowest border-2 border-ink-charcoal rounded-xl p-gutter-md shadow-[5px_5px_0px_0px_#1E1B15] flex items-center justify-between gap-gutter-lg w-full md:w-auto md:min-w-[440px]">
            <div className="min-w-0">
              <div className="flex items-center gap-gutter-sm mb-1 flex-wrap">
                <span className="font-mono text-mono-sm text-light-primary uppercase">
                  {activeLevel.tag}
                </span>
                <span className="font-mono text-mono-sm text-light-on-surface-variant">
                  {activeLevel.sizeLabel}
                </span>
              </div>
              <h2 className="font-headline text-headline-md text-ink-charcoal">
                {activeLevel.title}
              </h2>
              <p className="font-body text-body-md text-light-on-surface-variant">
                {activeLevel.desc}
              </p>
            </div>

            <button
              type="button"
              onClick={() => {
                soundFX.playSelect();
                onPlayLevel(activeLevel);
              }}
              className="shrink-0 inline-flex items-center justify-center gap-gutter-xs px-gutter-lg py-gutter-sm rounded-full bg-light-primary text-light-on-primary border-2 border-ink-charcoal shadow-[3px_3px_0px_0px_#1E1B15] hover:-translate-y-0.5 transition-transform duration-state-change whitespace-nowrap cursor-pointer"
            >
              <span className="font-body text-label-lg">Play Level</span>
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                play_arrow
              </span>
            </button>
          </article>
        </footer>
      </main>
    </div>
  );
};
