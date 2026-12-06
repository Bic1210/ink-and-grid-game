import { Ssem3DStage } from '../components/Ssem3DStage';
import React, { useState } from 'react';
import { ArchitecturalHeader } from '../components/ArchitecturalHeader';
import { ScreenId, SoloChapter } from '../types/game';
import { soundFX } from '../utils/audio';

interface SoloCourtyardScreenProps {
  onNavigate: (screen: ScreenId) => void;
  onOpenSettings: () => void;
  chapters: SoloChapter[];
  selectedChapterId: SoloChapter['id'];
  onSelectChapter: (id: SoloChapter['id']) => void;
  onContinueChapter: (id: SoloChapter['id']) => void;
}

export const SoloCourtyardScreen: React.FC<SoloCourtyardScreenProps> = ({
  onNavigate,
  onOpenSettings,
  chapters,
  selectedChapterId,
  onSelectChapter,
  onContinueChapter,
}) => {
  const [lockedNotice, setLockedNotice] = useState(false);

  const totalSolved = chapters.reduce((acc, c) => acc + c.cleared, 0);
  const totalLevels = chapters.reduce((acc, c) => acc + c.total, 0);
  const activeChapter = chapters.find((c) => c.id === selectedChapterId) || chapters[2];

  const handleSelect = (id: SoloChapter['id']) => {
    soundFX.playSelect();
    setLockedNotice(false);
    onSelectChapter(id);
  };

  const handleContinue = () => {
    soundFX.playSelect();
    if (activeChapter.locked) {
      setLockedNotice(true);
      window.setTimeout(() => setLockedNotice(false), 1800);
      return;
    }
    onContinueChapter(activeChapter.id);
  };

  return (
    <div className="min-h-screen flex flex-col bg-light-surface text-light-on-surface">
      <ArchitecturalHeader
        currentScreen="solo-courtyard"
        onNavigate={onNavigate}
        onOpenSettings={onOpenSettings}
        statusText={`${totalSolved} / ${totalLevels} SOLVED`}
      />

      <main className="relative flex-1 w-full overflow-hidden flex flex-col justify-between bg-light-surface-container-low">
        {/* Soft Architectural Sky & Courtyard Floor */}
        <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden" aria-hidden="true">
          <svg viewBox="0 0 1440 820" preserveAspectRatio="xMidYMid slice" className="w-full h-full">
            <rect width="1440" height="820" fill="#FFF9EE" />
            <path d="M0,330 Q720,250 1440,330 L1440,820 L0,820 Z" fill="#C8E2D4" opacity="0.55" />
            <polygon points="0,0 135,60 135,760 0,820" fill="#D95932" opacity="0.82" />
            <polygon points="1440,0 1305,60 1305,760 1440,820" fill="#D95932" opacity="0.82" />
            <polygon points="135,540 1305,540 1440,820 0,820" fill="#FFDEA4" opacity="0.45" />
            <line x1="135" y1="540" x2="1305" y2="540" stroke="#1E1B15" strokeWidth="2" opacity="0.14" />
            <line x1="65" y1="670" x2="1375" y2="670" stroke="#1E1B15" strokeWidth="2" opacity="0.1" />
          </svg>
        </div>

        {/* Title Strip */}
        <div className="relative z-10 px-gutter-md sm:px-gutter-xl pt-gutter-lg max-w-[1440px] mx-auto w-full flex items-end justify-between">
          <div className="bg-light-surface-container-lowest px-gutter-lg py-gutter-sm rounded-xl border-2 border-ink-charcoal shadow-[4px_4px_0px_0px_#1E1B15]">
            <span className="font-mono text-mono-sm uppercase text-light-primary block mb-1">
              SOLO CAMPAIGN · 5 ARCHITECTURAL DISTRICTS
            </span>
            <h1 className="font-display text-headline-lg text-ink-charcoal">
              The Toymaker&apos;s Courtyard
            </h1>
          </div>
        </div>

        {/* Interactive Designer-Toy House Chapter Map */}
        <div className="relative z-10 flex-1 flex items-center justify-center px-gutter-lg">
          <Ssem3DStage
            sceneId="courtyard"
            selectedName={selectedChapterId}
            onSelect={(ch) => handleSelect(ch as SoloChapter['id'])}
            className="h-[340px] sm:h-[420px] lg:h-[440px] max-w-[1240px]"
          />
        </div>

        {/* Bottom Chapter Placard */}
        <footer className="relative z-20 px-gutter-md sm:px-gutter-xl pb-gutter-lg max-w-[1440px] mx-auto w-full flex flex-wrap items-end justify-between gap-gutter-md">
          <div className="flex items-center gap-gutter-xs bg-light-surface-container-lowest p-1.5 rounded-full border-2 border-ink-charcoal shadow-[3px_3px_0px_0px_#1E1B15]">
            {chapters.map((ch) => {
              const active = ch.id === selectedChapterId;
              return (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => handleSelect(ch.id)}
                  className={`px-gutter-md py-1.5 rounded-full font-mono text-mono-sm whitespace-nowrap transition-colors duration-state-change cursor-pointer ${
                    active
                      ? 'bg-light-primary text-light-on-primary'
                      : 'text-ink-charcoal hover:bg-light-surface-container'
                  }`}
                >
                  {ch.id.toUpperCase().replace('CH', 'CH.')}
                </button>
              );
            })}
          </div>

          <article className="bg-light-surface-container-lowest border-2 border-ink-charcoal rounded-xl p-gutter-md shadow-[5px_5px_0px_0px_#1E1B15] flex items-center justify-between gap-gutter-lg w-full md:w-auto md:min-w-[440px]">
            <div className="min-w-0">
              <div className="flex items-center gap-gutter-sm mb-1 flex-wrap">
                <span className="font-mono text-mono-sm text-light-primary uppercase">
                  {activeChapter.tag}
                </span>
                <span className="font-mono text-mono-sm text-light-on-surface-variant">
                  {activeChapter.size}
                </span>
              </div>
              <h2 className="font-headline text-headline-md text-ink-charcoal">
                {activeChapter.title}
              </h2>
              <p className="font-body text-body-md text-light-on-surface-variant">
                {lockedNotice ? 'Complete Chapter 04 first to unlock.' : activeChapter.desc}
              </p>
            </div>

            <button
              type="button"
              onClick={handleContinue}
              className={`shrink-0 inline-flex items-center justify-center gap-gutter-xs px-gutter-lg py-gutter-sm rounded-full border-2 border-ink-charcoal shadow-[3px_3px_0px_0px_#1E1B15] transition-transform duration-state-change whitespace-nowrap cursor-pointer ${
                activeChapter.locked
                  ? 'bg-light-surface-dim text-ink-charcoal'
                  : 'bg-light-primary text-light-on-primary hover:-translate-y-0.5'
              }`}
            >
              <span className="font-body text-label-lg">
                {activeChapter.locked ? 'Locked' : 'Continue'}
              </span>
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                {activeChapter.locked ? 'lock' : 'arrow_forward'}
              </span>
            </button>
          </article>
        </footer>
      </main>
    </div>
  );
};
