import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArchitecturalHeader } from '../components/ArchitecturalHeader';
import { CommunityExhibit, ScreenId } from '../types/game';
import { computeClues, getColClues, getRowClues, verifyUniqueSolution } from '../utils/nonogram';
import { UniquenessResult } from '../engine/nonogramSolver';
import { verifyUniquenessAsync } from '../engine/solverClient';
import { soundFX } from '../utils/audio';

interface ArchitectStudioScreenProps {
  onNavigate: (screen: ScreenId) => void;
  onOpenSettings: () => void;
  initialTitle: string;
  initialGrid: number[][];
  onSaveDraft: (title: string, grid: number[][]) => void;
  onPublishExhibit: (exhibit: CommunityExhibit) => void;
  onTestPlayDraft: (title: string, grid: number[][]) => void;
}

export const ArchitectStudioScreen: React.FC<ArchitectStudioScreenProps> = ({
  onNavigate,
  onOpenSettings,
  initialTitle,
  initialGrid,
  onSaveDraft,
  onPublishExhibit,
  onTestPlayDraft,
}) => {
  const [title, setTitle] = useState(initialTitle);
  const [grid, setGrid] = useState<number[][]>(() => initialGrid.map((r) => [...r]));
  const [tool, setTool] = useState<'ink' | 'erase'>('ink');
  const [mirrorX, setMirrorX] = useState(true);
  const [publishStatus, setPublishStatus] = useState<'idle' | 'published'>('idle');
  const [draftSaved, setDraftSaved] = useState(false);
  const isDrawingRef = useRef(false);

  const size = grid.length;

  useEffect(() => {
    const stop = () => {
      isDrawingRef.current = false;
    };
    window.addEventListener('pointerup', stop);
    return () => window.removeEventListener('pointerup', stop);
  }, []);

  const rowClues = useMemo(() => grid.map((row) => computeClues(row)), [grid]);
  const colClues = useMemo(
    () => Array.from({ length: size }, (_, c) => computeClues(grid.map((row) => row[c]))),
    [grid, size]
  );

  const inkCount = useMemo(
    () => grid.reduce((sum, row) => sum + row.filter((v) => v === 1).length, 0),
    [grid]
  );
  const densityPct = Math.round((inkCount / (size * size)) * 100);

  const verification = useMemo(() => verifyUniqueSolution(grid), [grid]);
  const [workerVerif, setWorkerVerif] = useState<UniquenessResult | null>(null);

  useEffect(() => {
    if (inkCount === 0) {
      setWorkerVerif(null);
      return;
    }
    let cancelled = false;
    const rc = getRowClues(grid);
    const cc = getColClues(grid);
    verifyUniquenessAsync(rc, cc, 15000)
      .then((res) => {
        if (!cancelled) setWorkerVerif(res);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [grid, inkCount]);

  const paintCell = (r: number, c: number) => {
    const val = tool === 'ink' ? 1 : 0;
    setGrid((prev) => {
      if (prev[r][c] === val && (!mirrorX || prev[r][size - 1 - c] === val)) {
        return prev;
      }
      if (val === 1) soundFX.playInk();
      else soundFX.playErase();
      const next = prev.map((row) => [...row]);
      next[r][c] = val;
      if (mirrorX) {
        next[r][size - 1 - c] = val;
      }
      return next;
    });
  };

  const handleClear = () => {
    soundFX.playErase();
    setGrid(Array.from({ length: size }, () => Array<number>(size).fill(0)));
  };

  const handlePublish = () => {
    if (!verification.unique) return;
    soundFX.playVictory();
    const cleanTitle = title.trim() || 'Untitled Pavilion';
    const newExhibit: CommunityExhibit = {
      id: `custom-${Date.now()}`,
      title: cleanTitle,
      author: 'Local Architect',
      originType: 'local-creation',
      size: '15x15',
      gridSize: 15,
      sizeLabel: '15 × 15',
      diff: densityPct > 45 ? 'HARD' : densityPct > 25 ? 'MEDIUM' : 'EASY',
      solves: 0,
      likes: 0,
      liked: false,
      bg: 'bg-light-mustard-container/45',
      solution: grid.map((r) => [...r]),
    };
    onPublishExhibit(newExhibit);
    setPublishStatus('published');
    window.setTimeout(() => setPublishStatus('idle'), 1600);
  };

  const handleSaveDraft = () => {
    soundFX.playSelect();
    onSaveDraft(title.trim() || 'Untitled Draft', grid);
    setDraftSaved(true);
    window.setTimeout(() => setDraftSaved(false), 1400);
  };

  return (
    <div className="min-h-screen flex flex-col bg-light-surface text-light-on-surface">
      <ArchitecturalHeader
        currentScreen="architect-studio"
        onNavigate={onNavigate}
        onOpenSettings={onOpenSettings}
        statusText="DRAFT #07"
      />

      <main className="flex-1 w-full max-w-[1440px] mx-auto px-gutter-md sm:px-gutter-lg py-gutter-md grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-center">
        {/* Left Rail (2 Cols): Drafting Tools & Symmetry */}
        <aside className="lg:col-span-2 bg-light-surface-container-lowest border-2 border-ink-charcoal rounded-md p-gutter-md shadow-[4px_4px_0px_0px_#1E1B15] flex flex-col gap-gutter-md">
          <span className="font-mono text-mono-sm uppercase text-light-on-surface-variant">
            DRAFTING TOOLS
          </span>

          <div className="flex flex-col gap-gutter-xs">
            <button
              type="button"
              onClick={() => {
                soundFX.playSelect();
                setTool('ink');
              }}
              className={`w-full flex items-center gap-gutter-sm px-gutter-md py-gutter-sm rounded border-2 font-body text-label-lg whitespace-nowrap cursor-pointer transition-colors ${
                tool === 'ink'
                  ? 'bg-light-primary text-light-on-primary border-ink-charcoal'
                  : 'bg-light-surface-container-lowest text-ink-charcoal border-light-outline-variant hover:border-ink-charcoal'
              }`}
            >
              <span className="material-symbols-outlined text-title-md material-symbols-filled" aria-hidden="true">
                brush
              </span>
              <span>Draw Ink</span>
            </button>
            <button
              type="button"
              onClick={() => {
                soundFX.playSelect();
                setTool('erase');
              }}
              className={`w-full flex items-center gap-gutter-sm px-gutter-md py-gutter-sm rounded border-2 font-body text-label-lg whitespace-nowrap cursor-pointer transition-colors ${
                tool === 'erase'
                  ? 'bg-light-primary text-light-on-primary border-ink-charcoal'
                  : 'bg-light-surface-container-lowest text-ink-charcoal border-light-outline-variant hover:border-ink-charcoal'
              }`}
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                ink_eraser
              </span>
              <span>Erase</span>
            </button>
          </div>

          <div className="border-t-2 border-ink-charcoal pt-gutter-md flex flex-col gap-gutter-xs">
            <span className="font-mono text-mono-sm uppercase text-light-on-surface-variant">
              SYMMETRY
            </span>
            <button
              type="button"
              onClick={() => {
                soundFX.playSelect();
                setMirrorX((m) => !m);
              }}
              className={`w-full flex items-center justify-between px-gutter-sm py-gutter-xs rounded border-2 border-ink-charcoal font-body text-label-lg cursor-pointer transition-colors ${
                mirrorX
                  ? 'bg-light-mustard-container text-light-on-mustard-container'
                  : 'bg-light-surface-container-lowest text-ink-charcoal'
              }`}
            >
              <span>Mirror X</span>
              <span className="font-mono text-mono-sm">{mirrorX ? 'ON' : 'OFF'}</span>
            </button>
            <button
              type="button"
              onClick={handleClear}
              className="w-full flex items-center justify-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded border-2 border-ink-charcoal bg-light-surface-container-lowest text-light-secondary hover:bg-light-secondary-container font-body text-label-lg mt-gutter-xs cursor-pointer transition-colors"
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                delete_sweep
              </span>
              <span>Clear</span>
            </button>
          </div>
        </aside>

        {/* Center Stage (7 Cols): Live 15x15 Drafting Canvas + Auto-Computed Clues */}
        <section className="lg:col-span-7 flex items-center justify-center overflow-x-auto">
          <div className="bg-light-surface-container-lowest p-gutter-md rounded-lg border-2 border-ink-charcoal shadow-[6px_6px_0px_0px_#1E1B15]">
            <div
              className="grid select-none"
              style={{
                gridTemplateColumns: `96px repeat(${size}, 30px)`,
                gridTemplateRows: `92px repeat(${size}, 30px)`,
              }}
            >
              <div className="flex flex-col items-center justify-center border-r-2 border-b-2 border-ink-charcoal bg-light-surface-container-low p-gutter-xs">
                <span className="font-mono text-mono-sm text-ink-charcoal">
                  {size} × {size}
                </span>
                <span className="font-mono text-label-sm text-light-on-surface-variant">
                  LIVE CLUES
                </span>
              </div>

              {/* Column Clues */}
              {Array.from({ length: size }, (_, c) => {
                const isMajor = (c + 1) % 5 === 0 && c < size - 1;
                return (
                  <div
                    key={`scol-${c}`}
                    className={`flex flex-col items-center justify-end pb-1 gap-0.5 bg-light-surface-container-low border-b-2 border-ink-charcoal ${
                      isMajor
                        ? 'border-r-2 border-r-sage-green'
                        : 'border-r border-r-light-outline-variant'
                    }`}
                  >
                    {colClues[c].map((num, idx) => (
                      <span
                        key={idx}
                        className="font-clue text-mono-sm tabular-nums text-ink-charcoal leading-none"
                      >
                        {num}
                      </span>
                    ))}
                  </div>
                );
              })}

              {/* Rows */}
              {Array.from({ length: size }, (_, r) => {
                const isMajorRow = (r + 1) % 5 === 0 && r < size - 1;
                return (
                  <React.Fragment key={`srow-${r}`}>
                    <div
                      className={`flex items-center justify-end pr-2 gap-1 bg-light-surface-container-low border-r-2 border-ink-charcoal ${
                        isMajorRow
                          ? 'border-b-2 border-b-sage-green'
                          : 'border-b border-b-light-outline-variant'
                      }`}
                    >
                      {rowClues[r].map((num, idx) => (
                        <span
                          key={idx}
                          className="font-clue text-mono-sm tabular-nums text-ink-charcoal leading-none"
                        >
                          {num}
                        </span>
                      ))}
                    </div>

                    {Array.from({ length: size }, (_, c) => {
                      const isMajorCol = (c + 1) % 5 === 0 && c < size - 1;
                      const filled = grid[r][c] === 1;
                      return (
                        <button
                          key={`dcell-${r}-${c}`}
                          type="button"
                          aria-label={`Draft cell ${r + 1},${c + 1}`}
                          onPointerDown={(e) => {
                            e.preventDefault();
                            isDrawingRef.current = true;
                            paintCell(r, c);
                          }}
                          onPointerEnter={() => {
                            if (isDrawingRef.current) {
                              paintCell(r, c);
                            }
                          }}
                          className={`w-[30px] h-[30px] transition-colors duration-75 cursor-pointer ${
                            isMajorCol
                              ? 'border-r-2 border-r-sage-green'
                              : 'border-r border-r-light-outline-variant'
                          } ${
                            isMajorRow
                              ? 'border-b-2 border-b-sage-green'
                              : 'border-b border-b-light-outline-variant'
                          } ${
                            filled
                              ? 'bg-ink-charcoal'
                              : 'bg-warm-ivory hover:bg-light-surface-container'
                          }`}
                        />
                      );
                    })}
                  </React.Fragment>
                );
              })}
            </div>
          </div>
        </section>

        {/* Right Panel (3 Cols): Metadata, Solvability Verifier & Publish */}
        <aside className="lg:col-span-3 bg-light-surface-container-lowest border-2 border-ink-charcoal rounded-md p-gutter-md shadow-[4px_4px_0px_0px_#1E1B15] flex flex-col justify-between gap-gutter-md">
          <div className="flex flex-col gap-gutter-md">
            <div>
              <span className="font-mono text-mono-sm uppercase text-light-primary block mb-1">
                EXHIBIT BLUEPRINT
              </span>
              <h1 className="font-headline text-headline-md text-ink-charcoal">
                Architect&apos;s Studio
              </h1>
            </div>

            <div>
              <label
                htmlFor="puzzle-title"
                className="font-mono text-label-sm uppercase text-light-on-surface-variant block mb-1"
              >
                EXHIBIT TITLE
              </label>
              <input
                id="puzzle-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full px-gutter-sm py-gutter-xs rounded border-2 border-ink-charcoal bg-light-surface text-ink-charcoal font-body text-body-md focus:border-cobalt-blue focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-gutter-sm">
              <div className="p-gutter-sm rounded border-2 border-ink-charcoal bg-light-surface-container-low">
                <span className="font-mono text-label-sm text-light-on-surface-variant block">
                  INK CELLS
                </span>
                <span className="font-mono text-headline-md text-ink-charcoal tabular-nums">
                  {inkCount}
                </span>
              </div>
              <div className="p-gutter-sm rounded border-2 border-ink-charcoal bg-light-surface-container-low">
                <span className="font-mono text-label-sm text-light-on-surface-variant block">
                  DENSITY
                </span>
                <span className="font-mono text-headline-md text-ink-charcoal tabular-nums">
                  {densityPct}%
                </span>
              </div>
            </div>

            {/* Real-Time Logic Solvability Verifier */}
            <div
              className={`p-gutter-md rounded border-2 border-ink-charcoal flex flex-col gap-gutter-xs ${
                verification.emptyGrid
                  ? 'bg-light-surface-container-low text-ink-charcoal'
                  : verification.unique
                    ? 'bg-light-tertiary-container text-light-on-tertiary-container'
                    : 'bg-light-mustard-container text-light-on-mustard-container'
              }`}
            >
              <div className="flex items-center gap-gutter-xs">
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  {verification.emptyGrid
                    ? 'edit_square'
                    : verification.unique
                      ? 'verified'
                      : 'warning'}
                </span>
                <span className="font-mono text-label-lg uppercase">
                  {verification.status === 'empty'
                    ? 'EMPTY CANVAS'
                    : (workerVerif?.status || verification.status).toUpperCase() === 'UNIQUE'
                      ? 'PROVEN UNIQUE'
                      : (workerVerif?.status || verification.status).toUpperCase() === 'TIMEOUT'
                        ? 'SOLVER TIMEOUT'
                        : (workerVerif?.status || verification.status).toUpperCase() === 'UNSAT'
                          ? 'UNSATISFIABLE'
                          : 'MULTIPLE SOLUTIONS'}
                </span>
              </div>
              <p className="font-body text-body-md">{verification.reason}</p>
              <p className="font-body text-body-md opacity-85">{verification.suggestion}</p>
            </div>
          </div>

          <div className="flex flex-col gap-gutter-sm pt-gutter-sm border-t-2 border-ink-charcoal">
            <button
              type="button"
              disabled={!verification.unique}
              onClick={handlePublish}
              title={verification.unique ? 'Save verified puzzle to Local Community Archive' : 'Verify unique solution before publishing'}
              className="w-full inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-gutter-sm rounded bg-light-primary text-light-on-primary border-2 border-ink-charcoal shadow-[3px_3px_0px_0px_#1E1B15] hover:-translate-y-0.5 disabled:opacity-50 disabled:cursor-not-allowed transition-transform duration-state-change whitespace-nowrap cursor-pointer"
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                {publishStatus === 'published' ? 'check' : 'publish'}
              </span>
              <span className="font-mono text-label-lg uppercase">
                {publishStatus === 'published' ? 'SAVED TO ARCHIVE!' : 'PUBLISH TO LOCAL'}
              </span>
            </button>

            <div className="grid grid-cols-2 gap-gutter-xs">
              <button
                type="button"
                onClick={handleSaveDraft}
                className="w-full inline-flex items-center justify-center px-gutter-sm py-gutter-sm rounded bg-light-surface-container-lowest text-ink-charcoal border-2 border-ink-charcoal hover:bg-light-surface-container font-mono text-mono-sm uppercase whitespace-nowrap cursor-pointer"
              >
                <span>{draftSaved ? 'SAVED!' : 'SAVE DRAFT'}</span>
              </button>
              <button
                type="button"
                disabled={inkCount === 0}
                onClick={() => {
                  soundFX.playSelect();
                  onTestPlayDraft(title.trim() || 'Studio Blueprint', grid);
                }}
                className="w-full inline-flex items-center justify-center px-gutter-sm py-gutter-sm rounded bg-light-surface-container-lowest text-ink-charcoal border-2 border-ink-charcoal hover:bg-light-surface-container disabled:opacity-50 font-mono text-mono-sm uppercase whitespace-nowrap cursor-pointer"
              >
                <span>TEST PLAY</span>
              </button>
            </div>
          </div>
        </aside>
      </main>
    </div>
  );
};
