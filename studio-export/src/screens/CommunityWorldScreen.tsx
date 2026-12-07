import React, { useState } from 'react';
import { ArchitecturalHeader } from '../components/ArchitecturalHeader';
import { CommunityExhibit, ScreenId } from '../types/game';
import { soundFX } from '../utils/audio';

interface CommunityWorldScreenProps {
  onNavigate: (screen: ScreenId) => void;
  onOpenSettings: () => void;
  exhibits: CommunityExhibit[];
  solvedIds?: string[];
  onToggleLike: (id: string) => void;
  onPlayExhibit: (exhibit: CommunityExhibit) => void;
}

const ExhibitIllustration: React.FC<{ exhibit: CommunityExhibit }> = ({ exhibit }) => {
  switch (exhibit.svgType) {
    case 'conservatory':
      return (
        <svg viewBox="0 0 180 130" className="w-40 h-28">
          <ellipse cx="90" cy="112" rx="58" ry="12" fill="#1E1B15" opacity="0.12" />
          <rect x="44" y="48" width="92" height="60" rx="18" fill="#D95932" stroke="#1E1B15" strokeWidth="3" />
          <path d="M38,56 A52,36 0 0,1 142,56 Z" fill="#4E8C6F" stroke="#1E1B15" strokeWidth="3" />
          <rect x="64" y="66" width="18" height="24" rx="9" fill="#FFF9EE" stroke="#1E1B15" strokeWidth="2.5" />
          <rect x="98" y="66" width="18" height="24" rx="9" fill="#FFF9EE" stroke="#1E1B15" strokeWidth="2.5" />
        </svg>
      );
    case 'belltower':
      return (
        <svg viewBox="0 0 180 130" className="w-40 h-28">
          <ellipse cx="90" cy="112" rx="48" ry="11" fill="#1E1B15" opacity="0.12" />
          <rect x="62" y="34" width="56" height="76" rx="16" fill="#0B57C2" stroke="#1E1B15" strokeWidth="3" />
          <rect x="72" y="16" width="36" height="24" rx="10" fill="#F0B429" stroke="#1E1B15" strokeWidth="3" />
          <circle cx="90" cy="56" r="10" fill="#FFF9EE" stroke="#1E1B15" strokeWidth="2.5" />
          <rect x="80" y="82" width="20" height="28" rx="10" fill="#D95932" stroke="#1E1B15" strokeWidth="2.5" />
        </svg>
      );
    case 'mushroom':
      return (
        <svg viewBox="0 0 180 130" className="w-40 h-28">
          <ellipse cx="90" cy="112" rx="54" ry="12" fill="#1E1B15" opacity="0.12" />
          <rect x="58" y="62" width="64" height="46" rx="16" fill="#FFF9EE" stroke="#1E1B15" strokeWidth="3" />
          <path d="M40,66 Q90,14 140,66 Z" fill="#4E8C6F" stroke="#1E1B15" strokeWidth="3" />
          <circle cx="72" cy="46" r="6" fill="#FFF9EE" />
          <circle cx="106" cy="44" r="7" fill="#F0B429" />
          <rect x="80" y="78" width="20" height="30" rx="10" fill="#0B57C2" stroke="#1E1B15" strokeWidth="2.5" />
        </svg>
      );
    case 'kiosk':
      return (
        <svg viewBox="0 0 180 130" className="w-40 h-28">
          <ellipse cx="90" cy="112" rx="54" ry="12" fill="#1E1B15" opacity="0.12" />
          <rect x="48" y="52" width="84" height="56" rx="14" fill="#FFF9EE" stroke="#1E1B15" strokeWidth="3" />
          <rect x="44" y="36" width="92" height="22" rx="10" fill="#F0B429" stroke="#1E1B15" strokeWidth="3" />
          <rect x="74" y="72" width="32" height="36" rx="12" fill="#D95932" stroke="#1E1B15" strokeWidth="2.5" />
        </svg>
      );
    case 'twingable':
      return (
        <svg viewBox="0 0 180 130" className="w-40 h-28">
          <ellipse cx="90" cy="112" rx="60" ry="12" fill="#1E1B15" opacity="0.12" />
          <rect x="42" y="54" width="44" height="54" rx="12" fill="#FFF9EE" stroke="#1E1B15" strokeWidth="2.5" />
          <path d="M38,58 L64,28 L90,58 Z" fill="#D95932" stroke="#1E1B15" strokeWidth="2.5" />
          <rect x="94" y="48" width="44" height="60" rx="12" fill="#0B57C2" stroke="#1E1B15" strokeWidth="2.5" />
          <path d="M90,52 L116,22 L142,52 Z" fill="#F0B429" stroke="#1E1B15" strokeWidth="2.5" />
        </svg>
      );
    case 'sunlitarch':
      return (
        <svg viewBox="0 0 180 130" className="w-40 h-28">
          <ellipse cx="90" cy="112" rx="58" ry="12" fill="#1E1B15" opacity="0.12" />
          <rect x="46" y="42" width="88" height="66" rx="22" fill="#F0B429" stroke="#1E1B15" strokeWidth="3" />
          <rect x="70" y="64" width="40" height="44" rx="20" fill="#FFF9EE" stroke="#1E1B15" strokeWidth="3" />
          <circle cx="90" cy="52" r="6" fill="#0B57C2" />
        </svg>
      );
    default: {
      // Unsolved player creations must not leak the solution pattern!
      return (
        <svg viewBox="0 0 120 110" className="w-28 h-24">
          <rect x="10" y="5" width="100" height="100" rx="8" fill="#FFF9EE" stroke="#1E1B15" strokeWidth="2.5" />
          <path d="M22,25 H98 M22,45 H98 M22,65 H98 M22,85 H98" stroke="#1E1B15" strokeWidth="1.5" strokeDasharray="4 4" opacity="0.35" />
          <path d="M35,15 V95 M60,15 V95 M85,15 V95" stroke="#1E1B15" strokeWidth="1.5" strokeDasharray="4 4" opacity="0.35" />
          <circle cx="60" cy="55" r="16" fill="#FFDEA4" stroke="#1E1B15" strokeWidth="2.5" />
          <text x="60" y="60" textAnchor="middle" fontSize="14" fontWeight="bold" fill="#1E1B15">?</text>
        </svg>
      );
    }
  }
};

export const CommunityWorldScreen: React.FC<CommunityWorldScreenProps> = ({
  onNavigate,
  onOpenSettings,
  exhibits,
  solvedIds = [],
  onToggleLike,
  onPlayExhibit,
}) => {
  const [activeFilter, setActiveFilter] = useState<'all' | 'official' | 'mine' | '10x10' | '15x15' | '20x20'>('all');

  const filtered = exhibits.filter((e) => {
    if (activeFilter === 'all') return true;
    if (activeFilter === 'official') return e.originType !== 'local-creation';
    if (activeFilter === 'mine') return e.originType === 'local-creation';
    return e.size === activeFilter;
  });

  const filterButtons: { id: 'all' | 'official' | 'mine' | '10x10' | '15x15' | '20x20'; label: string }[] = [
    { id: 'all', label: 'All' },
    { id: 'official', label: 'Official' },
    { id: 'mine', label: 'My Creations' },
    { id: '10x10', label: '10×10' },
    { id: '15x15', label: '15×15' },
    { id: '20x20', label: '20×20' },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-light-surface text-light-on-surface">
      <ArchitecturalHeader
        currentScreen="community-world"
        onNavigate={onNavigate}
        onOpenSettings={onOpenSettings}
        statusText={`${exhibits.length} LOCAL EXHIBITS`}
      />

      <main className="flex-1 w-full bg-light-surface-container-low px-gutter-md sm:px-gutter-xl py-gutter-lg">
        <div className="max-w-[1360px] mx-auto flex flex-col gap-gutter-lg">
          {/* Top Gallery Bar */}
          <div className="flex flex-wrap items-end justify-between gap-gutter-md">
            <div>
              <span className="font-mono text-mono-sm uppercase text-light-primary block mb-1">
                LOCAL ARCHIVE · CURATED SEEDS &amp; YOUR CREATIONS
              </span>
              <h1 className="font-display text-headline-lg text-ink-charcoal">
                Community World
              </h1>
            </div>

            <div className="flex flex-wrap items-center gap-gutter-md">
              <div
                role="group"
                aria-label="Filter community puzzles"
                className="flex items-center gap-gutter-xs bg-light-surface-container-lowest p-1 rounded-full border-2 border-ink-charcoal shadow-[3px_3px_0px_0px_#1E1B15]"
              >
                {filterButtons.map((btn) => {
                  const active = activeFilter === btn.id;
                  return (
                    <button
                      key={btn.id}
                      type="button"
                      onClick={() => {
                        soundFX.playSelect();
                        setActiveFilter(btn.id);
                      }}
                      className={`px-gutter-md py-1.5 rounded-full font-mono text-mono-sm uppercase transition-colors duration-state-change whitespace-nowrap cursor-pointer ${
                        active
                          ? 'bg-light-primary text-light-on-primary'
                          : 'text-ink-charcoal hover:bg-light-surface-container'
                      }`}
                    >
                      {btn.label}
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => {
                  soundFX.playSelect();
                  onNavigate('architect-studio');
                }}
                className="inline-flex items-center justify-center gap-gutter-sm px-gutter-md py-gutter-sm rounded-lg bg-light-mustard-container text-light-on-mustard-container border-2 border-ink-charcoal shadow-[3px_3px_0px_0px_#1E1B15] hover:-translate-y-0.5 transition-transform duration-state-change whitespace-nowrap cursor-pointer"
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  architecture
                </span>
                <span className="font-body text-label-lg">Create in Studio</span>
              </button>
            </div>
          </div>

          {/* 3-Column Designer-Toy Exhibit Showcase Grid */}
          <section
            aria-label="Community Puzzle Exhibits"
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-gutter-lg"
          >
            {filtered.map((item) => (
              <article
                key={item.id}
                className="bg-light-surface-container-lowest border-2 border-ink-charcoal rounded-xl p-gutter-md shadow-[5px_5px_0px_0px_#1E1B15] flex flex-col justify-between gap-gutter-md"
              >
                <div>
                  <div
                    className={`w-full h-[140px] rounded-lg ${item.bg} border-2 border-ink-charcoal flex items-center justify-center mb-gutter-md`}
                  >
                    <ExhibitIllustration exhibit={item} />
                  </div>
                  <div className="flex items-center justify-between gap-gutter-xs mb-1">
                    <span className="font-mono text-mono-sm uppercase text-light-primary tabular-nums">
                      {item.sizeLabel} · {item.diff}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        soundFX.playSelect();
                        onToggleLike(item.id);
                      }}
                      aria-label={`Favorite ${item.title}`}
                      className={`font-mono text-mono-sm tabular-nums px-2 py-0.5 rounded border transition-colors cursor-pointer ${
                        item.liked
                          ? 'bg-light-mustard-container border-ink-charcoal text-ink-charcoal'
                          : 'border-transparent text-light-on-surface-variant hover:bg-light-surface-container'
                      }`}
                    >
                      ★ {item.liked ? 'SAVED' : 'SAVE'}
                    </button>
                  </div>
                  <h2 className="font-headline text-headline-md text-ink-charcoal">
                    {item.title}
                  </h2>
                  <p className="font-body text-body-md text-light-on-surface-variant mt-0.5">
                    {item.originType === 'local-creation' ? 'Local Creation (You)' : 'Official Seed'} · {solvedIds.includes(`community-${item.id}`) ? 'Solved ★' : 'Unsolved'}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    soundFX.playSelect();
                    onPlayExhibit(item);
                  }}
                  className="w-full inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-gutter-sm rounded-lg bg-light-primary text-light-on-primary border-2 border-ink-charcoal shadow-[3px_3px_0px_0px_#1E1B15] hover:-translate-y-0.5 transition-transform duration-state-change whitespace-nowrap cursor-pointer"
                >
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    play_arrow
                  </span>
                  <span className="font-body text-label-lg">Play Exhibit</span>
                </button>
              </article>
            ))}
          </section>
        </div>
      </main>
    </div>
  );
};
