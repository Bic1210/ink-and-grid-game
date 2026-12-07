import React, { useMemo, useState } from 'react';
import { ArchitecturalHeader } from '../components/ArchitecturalHeader';
import { VoxelSculptureStage } from '../components/VoxelSculptureStage';
import { FolioResult, PlayerId, ScreenId } from '../types/game';
import { soundFX } from '../utils/audio';

interface ExhibitionFolioScreenProps {
  result: FolioResult;
  onNavigate: (screen: ScreenId) => void;
  onOpenSettings: () => void;
  onPlayNext: () => void;
}

export const ExhibitionFolioScreen: React.FC<ExhibitionFolioScreenProps> = ({
  result,
  onNavigate,
  onOpenSettings,
  onPlayNext,
}) => {
  const { puzzle, elapsedSeconds, accuracy, isCoop, owners, finalBoard } = result;
  const size = puzzle.size;
  const [coordText, setCoordText] = useState(`${size} × ${size}`);
  const [shareCopied, setShareCopied] = useState(false);
  const [viewMode, setViewMode] = useState<'3d' | '2d'>('3d');

  const playerNames: Record<PlayerId, string> = {
    1: 'ARIA',
    2: 'KAI',
    3: 'MINA',
    4: 'LEO',
  };

  const contributionStats = useMemo(() => {
    const counts: Record<PlayerId, number> = { 1: 0, 2: 0, 3: 0, 4: 0 };
    let total = 0;
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (finalBoard[r]?.[c] === 1 || puzzle.solution[r][c] === 1) {
          total++;
          const pid = owners[`${r},${c}`] || 1;
          counts[pid]++;
        }
      }
    }
    if (total === 0) return { 1: 100, 2: 0, 3: 0, 4: 0 };
    const p1 = Math.round((counts[1] / total) * 100);
    const p2 = Math.round((counts[2] / total) * 100);
    const p3 = Math.round((counts[3] / total) * 100);
    const p4 = Math.max(0, 100 - p1 - p2 - p3);
    return { 1: p1, 2: p2, 3: p3, 4: p4 };
  }, [finalBoard, owners, puzzle.solution, size]);

  const formatTimer = (sec: number) => {
    const m = String(Math.floor(sec / 60)).padStart(2, '0');
    const s = String(sec % 60).padStart(2, '0');
    return `${m}:${s}`;
  };

  const handleShare = () => {
    soundFX.playSelect();
    const summary = `INK & GRID — Exhibition Folio\n"${puzzle.title}" (${size}×${size})\nTime: ${formatTimer(elapsedSeconds)} · Accuracy: ${accuracy}%`;
    if (navigator.clipboard) {
      navigator.clipboard.writeText(summary).catch(() => {});
    }
    setShareCopied(true);
    window.setTimeout(() => setShareCopied(false), 1400);
  };

  const getCellBg = (r: number, c: number) => {
    const filled = finalBoard[r]?.[c] === 1 || puzzle.solution[r][c] === 1;
    if (!filled) return 'bg-warm-ivory';
    if (!isCoop) return 'bg-player-1';
    const pid = owners[`${r},${c}`] || 1;
    if (pid === 1) return 'bg-player-1';
    if (pid === 2) return 'bg-player-2';
    if (pid === 3) return 'bg-player-3';
    return 'bg-player-4';
  };

  return (
    <div className="min-h-screen flex flex-col bg-light-surface text-light-on-surface">
      <ArchitecturalHeader
        currentScreen="exhibition-folio"
        onNavigate={onNavigate}
        onOpenSettings={onOpenSettings}
        statusText={isCoop ? 'ROOM #482' : `${size} × ${size} SOLVED`}
      />

      {/* Main Two-Column Exhibition Folio */}
      <main className="flex-1 w-full max-w-[1440px] mx-auto px-0 xl:px-gutter-lg py-0 xl:py-gutter-lg flex items-stretch justify-center">
        <section className="w-full border-x-0 xl:border-2 border-ink-charcoal bg-light-surface-container-lowest shadow-[6px_6px_0px_0px_#1E1B15] grid grid-cols-1 lg:grid-cols-12">
          {/* Left 6 Columns: Mustard / Sage Specimen Mount */}
          <div className="lg:col-span-6 bg-light-mustard-container border-b-2 lg:border-b-0 lg:border-r-2 border-ink-charcoal p-gutter-lg md:p-gutter-xl flex flex-col justify-between gap-gutter-lg">
            <div className="flex items-center justify-between gap-gutter-sm flex-wrap">
              <span className="bg-light-surface-container-lowest border-2 border-ink-charcoal px-gutter-md py-gutter-xs font-mono text-mono-sm uppercase text-ink-charcoal">
                {viewMode === '3d' ? '3D PUZZLE SCULPTURE' : '2D INK BLUEPRINT'}
              </span>
              <div className="flex items-center gap-1 bg-light-surface-container-lowest border-2 border-ink-charcoal p-0.5 rounded-lg">
                <button
                  type="button"
                  onClick={() => setViewMode('3d')}
                  className={`px-2.5 py-1 rounded font-mono text-[10px] uppercase cursor-pointer ${
                    viewMode === '3d' ? 'bg-cobalt-blue text-light-on-primary' : 'text-ink-charcoal'
                  }`}
                >
                  3D Sculpture
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('2d')}
                  className={`px-2.5 py-1 rounded font-mono text-[10px] uppercase cursor-pointer ${
                    viewMode === '2d' ? 'bg-cobalt-blue text-light-on-primary' : 'text-ink-charcoal'
                  }`}
                >
                  2D Grid ({coordText})
                </button>
              </div>
            </div>

            {/* Framed Completed Artwork: 3D Puzzle Sculpture OR 2D Grid */}
            <div className="relative mx-auto w-full max-w-[400px]">
              <div className="bg-sage-green p-gutter-md border-2 border-ink-charcoal shadow-[4px_4px_0px_0px_#1E1B15]">
                <div className="bg-light-surface-container-lowest border-2 border-ink-charcoal p-1">
                  {viewMode === '3d' ? (
                    <VoxelSculptureStage
                      solution={puzzle.solution}
                      finalBoard={finalBoard}
                      isCoop={isCoop}
                      owners={owners}
                    />
                  ) : (
                    <div
                      role="img"
                      aria-label={`Completed ${size} by ${size} ${puzzle.title} nonogram artwork`}
                      className="grid w-full bg-light-surface"
                      style={{
                        gridTemplateColumns: `repeat(${size}, minmax(0, 1fr))`,
                        gridTemplateRows: `repeat(${size}, minmax(0, 1fr))`,
                      }}
                      onMouseLeave={() => setCoordText(`${size} × ${size}`)}
                    >
                    {puzzle.solution.map((row, rIdx) =>
                      row.map((_, cIdx) => {
                        const rLabel = String(rIdx + 1).padStart(2, '0');
                        const cLabel = String(cIdx + 1).padStart(2, '0');
                        const pid = owners[`${rIdx},${cIdx}`];
                        const filled = finalBoard[rIdx]?.[cIdx] === 1 || puzzle.solution[rIdx][cIdx] === 1;
                        const ownerTag = isCoop && filled && pid ? ` · ${playerNames[pid]}` : '';
                        return (
                          <div
                            key={`${rIdx}-${cIdx}`}
                            onMouseEnter={() => setCoordText(`R${rLabel} · C${cLabel}${ownerTag}`)}
                            onClick={() => setCoordText(`R${rLabel} · C${cLabel}${ownerTag}`)}
                            className={`aspect-square border-r border-b border-ink-charcoal/15 hover:opacity-80 transition-opacity cursor-crosshair ${getCellBg(
                              rIdx,
                              cIdx
                            )}`}
                          />
                        );
                      })
                    )}
                  </div>
                  )}
                </div>
              </div>
            </div>

            {/* Specimen Placard + Attribution Legend */}
            <div className="pt-gutter-md border-t-2 border-ink-charcoal flex flex-wrap items-center justify-between gap-gutter-sm">
              <div className="bg-light-surface-container-lowest border-2 border-ink-charcoal px-gutter-md py-gutter-xs">
                <p className="font-mono text-mono-sm uppercase text-ink-charcoal">
                  GENERATED FROM SOLVED GRID // {puzzle.title.toUpperCase()}
                </p>
              </div>
              {isCoop ? (
                <div className="flex flex-wrap items-center gap-gutter-xs font-mono text-mono-sm uppercase">
                  <span className="inline-flex items-center gap-1 bg-light-surface-container-lowest border border-ink-charcoal px-2 py-1 text-ink-charcoal">
                    <span className="w-2.5 h-2.5 bg-player-1 inline-block border border-ink-charcoal" />
                    P1
                  </span>
                  <span className="inline-flex items-center gap-1 bg-light-surface-container-lowest border border-ink-charcoal px-2 py-1 text-ink-charcoal">
                    <span className="w-2.5 h-2.5 bg-player-2 inline-block border border-ink-charcoal" />
                    P2
                  </span>
                  <span className="inline-flex items-center gap-1 bg-light-surface-container-lowest border border-ink-charcoal px-2 py-1 text-ink-charcoal">
                    <span className="w-2.5 h-2.5 bg-player-3 inline-block border border-ink-charcoal" />
                    P3
                  </span>
                  <span className="inline-flex items-center gap-1 bg-light-surface-container-lowest border border-ink-charcoal px-2 py-1 text-ink-charcoal">
                    <span className="w-2.5 h-2.5 bg-player-4 inline-block border border-ink-charcoal" />
                    P4
                  </span>
                </div>
              ) : (
                <span className="inline-flex items-center gap-1 bg-light-surface-container-lowest border border-ink-charcoal px-2 py-1 font-mono text-mono-sm uppercase text-ink-charcoal">
                  <span className="w-2.5 h-2.5 bg-player-1 inline-block border border-ink-charcoal" />
                  ARCHITECT · ARIA
                </span>
              )}
            </div>
          </div>

          {/* Right 6 Columns: Exhibition Folio & Breakdown */}
          <div className="lg:col-span-6 bg-light-surface-container-lowest p-gutter-lg md:p-gutter-xl flex flex-col justify-between gap-gutter-lg">
            <div>
              <div className="flex items-center justify-between border-b-2 border-ink-charcoal pb-gutter-md mb-gutter-lg">
                <span className="font-mono text-mono-sm uppercase text-light-on-surface-variant">
                  EXHIBITION FOLIO // {result.exhibitNumber}
                </span>
                <span className="font-mono text-mono-sm uppercase text-light-tertiary">
                  VERIFIED SOLVE
                </span>
              </div>

              <h1 className="font-display text-display-lg text-ink-charcoal uppercase mb-gutter-lg">
                Completed
              </h1>

              <div className="border-t-2 border-b-2 border-ink-charcoal divide-y-2 divide-ink-charcoal mb-gutter-lg">
                <div className="py-gutter-md flex items-center justify-between">
                  <span className="font-mono text-mono-sm uppercase text-light-on-surface-variant">
                    TIME
                  </span>
                  <span className="font-mono text-headline-lg text-ink-charcoal tabular-nums">
                    {formatTimer(elapsedSeconds)}
                  </span>
                </div>
                <div className="py-gutter-md flex items-center justify-between">
                  <span className="font-mono text-mono-sm uppercase text-light-on-surface-variant">
                    ACCURACY
                  </span>
                  <span className="font-mono text-headline-lg text-ink-charcoal tabular-nums">
                    {accuracy}%
                  </span>
                </div>
                <div className="py-gutter-md flex items-center justify-between">
                  <span className="font-mono text-mono-sm uppercase text-light-on-surface-variant">
                    {isCoop ? 'CO-OP SYNC' : 'DIMENSIONS'}
                  </span>
                  <span className="font-mono text-headline-lg text-light-tertiary tabular-nums">
                    {isCoop ? '100%' : `${size} × ${size}`}
                  </span>
                </div>
              </div>

              {isCoop && (
                <div className="mb-gutter-lg">
                  <div className="flex flex-wrap items-center justify-between gap-gutter-sm font-mono text-mono-sm uppercase mb-gutter-sm">
                    <span className="text-light-primary tabular-nums">
                      ARIA {contributionStats[1]}%
                    </span>
                    <span className="text-light-secondary tabular-nums">
                      KAI {contributionStats[2]}%
                    </span>
                    <span className="text-light-tertiary tabular-nums">
                      MINA {contributionStats[3]}%
                    </span>
                    <span className="text-light-mustard tabular-nums">
                      LEO {contributionStats[4]}%
                    </span>
                  </div>
                  <div className="w-full h-5 border-2 border-ink-charcoal flex overflow-hidden bg-light-surface">
                    <div
                      className="h-full bg-player-1 border-r-2 border-ink-charcoal"
                      style={{ width: `${contributionStats[1]}%` }}
                    />
                    <div
                      className="h-full bg-player-2 border-r-2 border-ink-charcoal"
                      style={{ width: `${contributionStats[2]}%` }}
                    />
                    <div
                      className="h-full bg-player-3 border-r-2 border-ink-charcoal"
                      style={{ width: `${contributionStats[3]}%` }}
                    />
                    <div
                      className="h-full bg-player-4"
                      style={{ width: `${contributionStats[4]}%` }}
                    />
                  </div>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 border-2 border-ink-charcoal divide-y-2 sm:divide-y-0 sm:divide-x-2 divide-ink-charcoal">
              <button
                type="button"
                onClick={() => {
                  soundFX.playSelect();
                  onPlayNext();
                }}
                className="w-full bg-light-primary text-light-on-primary px-gutter-lg py-gutter-md font-mono text-mono-sm uppercase hover:bg-cobalt-blue transition-colors duration-state-change cursor-pointer"
              >
                <span>{isCoop ? 'NEXT EXHIBIT →' : 'CONTINUE JOURNEY →'}</span>
              </button>
              <button
                type="button"
                onClick={handleShare}
                className="w-full bg-light-surface-container-lowest text-ink-charcoal px-gutter-lg py-gutter-md font-mono text-mono-sm uppercase hover:bg-light-mustard-container transition-colors duration-state-change cursor-pointer"
              >
                <span>{shareCopied ? 'COPIED FOLIO CARD' : 'SHARE FOLIO'}</span>
              </button>
            </div>
          </div>
        </section>
      </main>

      <footer className="w-full bg-light-surface border-t-2 border-ink-charcoal mt-auto">
        <div className="flex flex-col sm:flex-row justify-between items-center gap-gutter-md w-full px-gutter-lg py-gutter-md max-w-[1440px] mx-auto">
          <p className="font-mono text-mono-sm uppercase text-ink-charcoal">
            INK &amp; GRID — ARCHITECTURAL NONOGRAM FOLIO
          </p>
          <div className="flex items-center gap-gutter-lg">
            <button
              type="button"
              onClick={() => onNavigate('world-hub')}
              className="font-mono text-mono-sm uppercase text-light-on-surface-variant hover:text-ink-charcoal transition-colors duration-state-change cursor-pointer"
            >
              COURTYARD
            </button>
            <button
              type="button"
              onClick={() => onNavigate('community-world')}
              className="font-mono text-mono-sm uppercase text-light-on-surface-variant hover:text-ink-charcoal transition-colors duration-state-change cursor-pointer"
            >
              SPECIMEN INDEX
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
};
