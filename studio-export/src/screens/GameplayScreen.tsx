import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CellState,
  FolioResult,
  LobbyRuleset,
  PlayerId,
  PuzzleDefinition,
  ScreenId,
  ToolId,
  UserSettings,
} from '../types/game';
import {
  calculateBoardAndCrossProgress,
  getColClues,
  getRowClues,
  isBoardSolved,
  isLineClueSatisfied,
} from '../utils/nonogram';
import { LogicHint } from '../engine/nonogramSolver';
import { analyzeHintAsync } from '../engine/solverClient';
import { soundFX } from '../utils/audio';
import {
  apiJson,
  getLocalPlayerId,
  RemotePlayer,
  RemoteRoomState,
  RoomSubscription,
} from '../utils/multiplayerClient';

interface GameplayScreenProps {
  puzzle: PuzzleDefinition;
  ruleset: LobbyRuleset;
  settings: UserSettings;
  savedBoard?: CellState[][];
  onSaveProgress: (puzzleId: string, board: CellState[][], pct: number) => void;
  onComplete: (result: FolioResult) => void;
  onBack: (screen: ScreenId) => void;
}

interface HistoryEntry {
  r: number;
  c: number;
  prev: CellState;
}

interface TeammateCursor {
  r: number;
  c: number;
  name: string;
  border: string;
}

export const GameplayScreen: React.FC<GameplayScreenProps> = ({
  puzzle,
  ruleset,
  settings,
  savedBoard,
  onSaveProgress,
  onComplete,
  onBack,
}) => {
  const size = puzzle.size;
  const isCoop = puzzle.origin === 'coop';

  const [board, setBoard] = useState<CellState[][]>(() => {
    if (savedBoard && savedBoard.length === size) {
      return savedBoard.map((row) => [...row]);
    }
    if (puzzle.initialBoard && puzzle.initialBoard.length === size) {
      return puzzle.initialBoard.map((row) => [...row]);
    }
    return Array.from({ length: size }, () => Array<CellState>(size).fill(0));
  });

  const [owners, setOwners] = useState<Record<string, PlayerId>>(
    () => ({ ...(puzzle.initialOwners || {}) })
  );
  const [currentTool, setCurrentTool] = useState<ToolId>('fill');
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [lensCharges, setLensCharges] = useState(
    isCoop ? (ruleset.sharedLens ? 3 : 0) : 3
  );
  const [lensActiveRow, setLensActiveRow] = useState(-1);
  const [activeHint, setActiveHint] = useState<LogicHint | null>(null);
  const [lensBusy, setLensBusy] = useState(false);
  const [hoverCoord, setHoverCoord] = useState<{ r: number; c: number } | null>(null);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [mistakes, setMistakes] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [portalPreviewOverride, setPortalPreviewOverride] = useState(false);
  const [unfolded, setUnfolded] = useState(() => Boolean(savedBoard));
  const dragTargetStateRef = useRef<CellState | null>(null);
  const completedRef = useRef(false);
  const elapsedRef = useRef(0);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  const [localPlayerId] = useState(() => getLocalPlayerId());
  const [roomPlayers, setRoomPlayers] = useState<RemotePlayer[]>([]);
  const [cursors, setCursors] = useState<TeammateCursor[]>([]);

  const rowClues = useMemo(() => getRowClues(puzzle.solution), [puzzle.solution]);
  const colClues = useMemo(() => getColClues(puzzle.solution), [puzzle.solution]);

  const progressPct = useMemo(
    () => calculateBoardAndCrossProgress(board, puzzle.solution),
    [board, puzzle.solution]
  );

  // Show the Portal Transition inward-swinging terracotta doors when >= 90% in Co-op mode (or preview toggled)
  const isPortalTransition = isCoop && (progressPct >= 90 || portalPreviewOverride);

  // Unfold folded architectural drawing shortly after mount (instant on Resume / reduced-motion)
  useEffect(() => {
    if (unfolded) return;
    const t = window.setTimeout(() => setUnfolded(true), 45);
    return () => window.clearTimeout(t);
  }, [unfolded]);

  // Elapsed timer
  useEffect(() => {
    const id = window.setInterval(() => {
      setElapsedSeconds((s) => {
        elapsedRef.current = s + 1;
        return s + 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  // Real Multiplayer Room Synchronization (SSE + polling fallback)
  useEffect(() => {
    if (!isCoop || !puzzle.roomCode) return;
    const borderBySlot = ['border-player-1', 'border-player-2', 'border-player-3', 'border-player-4'];
    const sub = new RoomSubscription(puzzle.roomCode, (remote: RemoteRoomState) => {
      const connected = remote.players.filter((p) => p.connected);
      setRoomPlayers(connected);

      const slotById = new Map<string, number>();
      remote.players.forEach((p) => slotById.set(p.id, p.slot));

      if (remote.grid.length === size * size) {
        const nextBoard: CellState[][] = Array.from({ length: size }, (_, r) =>
          Array.from({ length: size }, (_, c) => (remote.grid[r * size + c] as CellState) || 0)
        );
        setBoard(nextBoard);
        const nextOwners: Record<string, PlayerId> = {};
        remote.owners.forEach((ownerId, idx) => {
          if (!ownerId) return;
          const r = Math.floor(idx / size);
          const c = idx % size;
          const slot = slotById.get(ownerId) ?? 0;
          nextOwners[`${r},${c}`] = ((slot % 4) + 1) as PlayerId;
        });
        setOwners(nextOwners);

        if (remote.status === 'completed' && !completedRef.current) {
          completedRef.current = true;
          soundFX.playVictory();
          onComplete({
            puzzle,
            elapsedSeconds,
            accuracy: 100,
            isCoop: true,
            owners: nextOwners,
            finalBoard: nextBoard,
            exhibitNumber: puzzle.roomCode || 'COOP',
          });
        }
      }

      if (ruleset.liveCursors) {
        const remoteCursors: TeammateCursor[] = [];
        connected.forEach((p) => {
          const cur = (p as RemotePlayer & { cursor?: { r: number; c: number } | null }).cursor;
          if (p.id !== localPlayerId && cur) {
            remoteCursors.push({
              r: cur.r,
              c: cur.c,
              name: p.name,
              border: borderBySlot[p.slot % 4],
            });
          }
        });
        setCursors(remoteCursors);
      }
    });
    sub.start();
    return () => sub.stop();
  }, [isCoop, puzzle.roomCode, size, localPlayerId, ruleset.liveCursors]);

  // Global pointerup to end drag painting
  useEffect(() => {
    const stopDrag = () => {
      setIsDragging(false);
      dragTargetStateRef.current = null;
    };
    window.addEventListener('pointerup', stopDrag);
    return () => window.removeEventListener('pointerup', stopDrag);
  }, []);

  // Save progress
  useEffect(() => {
    onSaveProgress(puzzle.id, board, progressPct);
  }, [board, progressPct, puzzle.id, onSaveProgress]);

  // Check victory independently of timer ticks so elapsedSeconds never cancels victory timeout
  useEffect(() => {
    if (!completedRef.current && isBoardSolved(board, puzzle.solution)) {
      completedRef.current = true;
      soundFX.playVictory();
      const totalCells = size * size;
      const accuracy = Math.max(75, Math.round(((totalCells - mistakes) / totalCells) * 100));

      window.setTimeout(() => {
        onCompleteRef.current({
          puzzle,
          elapsedSeconds: elapsedRef.current,
          accuracy,
          isCoop,
          owners,
          finalBoard: board,
          exhibitNumber: puzzle.codeLabel || '482',
        });
      }, 420);
    }
  }, [board, puzzle, size, mistakes, isCoop, owners]);

  const applyCellChange = (r: number, c: number, forcedTarget?: CellState) => {
    setBoard((prevBoard) => {
      const prevVal = prevBoard[r][c];
      const toolTarget: CellState =
        forcedTarget !== undefined
          ? forcedTarget
          : currentTool === 'fill'
            ? 1
            : currentTool === 'cross'
              ? 2
              : currentTool === 'suggest'
                ? 3
                : 0;

      const nextVal: CellState =
        forcedTarget !== undefined ? forcedTarget : prevVal === toolTarget ? 0 : toolTarget;

      if (prevVal === nextVal) return prevBoard;

      if (nextVal === 1) soundFX.playInk();
      else if (nextVal === 2) soundFX.playCross();
      else if (nextVal === 0) soundFX.playErase();
      else soundFX.playSelect();

      if (nextVal === 1 && puzzle.solution[r][c] === 0) {
        setMistakes((m) => m + 1);
      }

      setHistory((h) => [...h, { r, c, prev: prevVal }]);
      setLensActiveRow(-1);

      const nextBoard = prevBoard.map((row) => [...row]);
      nextBoard[r][c] = nextVal;

      // Auto-cross completed lines if enabled
      const shouldAutoCross = isCoop ? ruleset.autoCross : settings.autoCrossLines;
      if (shouldAutoCross && nextVal === 1) {
        if (isLineClueSatisfied(nextBoard[r], rowClues[r])) {
          for (let ci = 0; ci < size; ci++) {
            if (nextBoard[r][ci] === 0) nextBoard[r][ci] = 2;
          }
        }
        const col = nextBoard.map((row) => row[c]);
        if (isLineClueSatisfied(col, colClues[c])) {
          for (let ri = 0; ri < size; ri++) {
            if (nextBoard[ri][c] === 0) nextBoard[ri][c] = 2;
          }
        }
      }

      // Track player ownership for Exhibition Folio
      setOwners((prevOwners) => {
        const updated = { ...prevOwners };
        if (nextVal === 1) {
          updated[`${r},${c}`] = 1;
        } else {
          delete updated[`${r},${c}`];
        }
        return updated;
      });

      if (isCoop && puzzle.roomCode) {
        const action =
          nextVal === 1 ? 'fill' : nextVal === 2 ? 'cross' : nextVal === 3 ? 'suggest' : 'clear';
        apiJson('/api/room/action', 'POST', {
          code: puzzle.roomCode,
          playerId: localPlayerId,
          opId: `${localPlayerId}-${Date.now()}-${r}-${c}`,
          action,
          r,
          c,
          value: nextVal,
        }).catch(() => {});
      }

      return nextBoard;
    });
  };

  const handleCellPointerDown = (e: React.PointerEvent, r: number, c: number) => {
    e.preventDefault();
    if (e.button === 2) {
      // Right click quick cross
      const nextVal: CellState = board[r][c] === 2 ? 0 : 2;
      dragTargetStateRef.current = nextVal;
      setIsDragging(true);
      applyCellChange(r, c, nextVal);
      return;
    }

    const toolTarget: CellState =
      currentTool === 'fill' ? 1 : currentTool === 'cross' ? 2 : currentTool === 'suggest' ? 3 : 0;
    const nextVal: CellState = board[r][c] === toolTarget ? 0 : toolTarget;
    dragTargetStateRef.current = nextVal;
    setIsDragging(true);
    applyCellChange(r, c, nextVal);
  };

  const handleCellPointerEnter = (r: number, c: number) => {
    setHoverCoord({ r, c });
    if (isDragging && dragTargetStateRef.current !== null) {
      applyCellChange(r, c, dragTargetStateRef.current);
    }
  };

  const handleUndo = () => {
    if (history.length === 0) return;
    soundFX.playErase();
    const last = history[history.length - 1];
    setHistory((h) => h.slice(0, -1));
    setBoard((prev) => {
      const next = prev.map((row) => [...row]);
      next[last.r][last.c] = last.prev;
      return next;
    });
  };

  const handleLogicLens = async () => {
    if (lensCharges <= 0 || lensBusy) return;
    setLensBusy(true);
    try {
      const hint = await analyzeHintAsync(board, rowClues, colClues);
      soundFX.playLens();
      setActiveHint(hint);
      if (hint.kind !== 'none' && hint.kind !== 'complete') {
        setLensCharges((c) => Math.max(0, c - 1));
      }
      setLensActiveRow(hint.axis === 'row' && hint.index !== undefined ? hint.index : -1);
    } finally {
      setLensBusy(false);
    }
  };

  const handleApplyHint = () => {
    if (!activeHint || activeHint.cells.length === 0 || activeHint.kind === 'contradiction') return;
    soundFX.playInk();
    activeHint.cells.forEach(({ r, c, value }) => {
      applyCellChange(r, c, value as CellState);
    });
    setActiveHint(null);
    setLensActiveRow(-1);
  };

  const formatTimer = (sec: number) => {
    const m = String(Math.floor(sec / 60)).padStart(2, '0');
    const s = String(sec % 60).padStart(2, '0');
    return `${m}:${s}`;
  };

  const maxCellPx = size === 10 ? 36 : size === 15 ? 31 : 25;
  const maxClueColW = size === 10 ? 88 : size === 15 ? 108 : 112;
  const clueColW = `min(${maxClueColW}px, 20vw)`;
  // Reserve room for both frames and margins before sizing the whole grid.
  const cellPx = `min(${maxCellPx}px, (100vw - 80px - ${clueColW}) / ${size})`;
  const clueRowH = size === 10 ? 88 : size === 15 ? 104 : 110;

  const dotColorClass = (pid?: PlayerId) => {
    if (pid === 1) return 'bg-player-1';
    if (pid === 2) return 'bg-player-2';
    if (pid === 3) return 'bg-player-3';
    if (pid === 4) return 'bg-player-4';
    return '';
  };

  return (
    <div className="min-h-screen w-full flex flex-col justify-between px-gutter-md sm:px-gutter-xl py-gutter-md relative overflow-hidden bg-light-surface text-light-on-surface">
      {/* Architectural Backdrop: Switches smoothly to Portal Transition when >= 90% in Co-op */}
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden="true">
        {isPortalTransition ? (
          <svg viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice" className="w-full h-full">
            <rect width="1440" height="900" fill="#F9F3E8" />
            {/* Revealed Exterior Courtyard Space Behind Opening Doors */}
            <g>
              <rect x="0" y="0" width="275" height="760" fill="#0B57C2" />
              <path d="M0,420 Q135,340 275,410 L275,760 L0,760 Z" fill="#C8E2D4" />
              <path d="M0,515 Q120,460 275,510 L275,760 L0,760 Z" fill="#4E8C6F" />
              <circle cx="88" cy="210" r="46" fill="#F0B429" stroke="#1E1B15" strokeWidth="3" />
              <polygon points="150,740 275,690 420,900 120,900" fill="#FFDEA4" opacity="0.65" />
            </g>
            <g>
              <rect x="1165" y="0" width="275" height="760" fill="#0B57C2" />
              <path d="M1165,410 Q1305,340 1440,420 L1440,760 L1165,760 Z" fill="#C8E2D4" />
              <path d="M1165,510 Q1320,460 1440,515 L1440,760 L1165,760 Z" fill="#4E8C6F" />
              <rect x="1285" y="155" width="76" height="110" rx="38" fill="#FFF9EE" stroke="#1E1B15" strokeWidth="3" />
              <polygon points="1165,690 1290,740 1320,900 1020,900" fill="#FFDEA4" opacity="0.65" />
            </g>
            <path d="M250,380 A470,250 0 0,1 1190,380 L1190,740 L250,740 Z" fill="#C8E2D4" opacity="0.48" />
            <path d="M340,430 A380,200 0 0,1 1100,430 L1100,740 L340,740 Z" fill="#4E8C6F" opacity="0.14" />
            <polygon points="0,900 220,740 1220,740 1440,900" fill="#FFDEA4" opacity="0.52" />
            <line x1="220" y1="740" x2="1220" y2="740" stroke="#1E1B15" strokeWidth="2" opacity="0.2" />
            <line x1="110" y1="815" x2="1330" y2="815" stroke="#1E1B15" strokeWidth="2" opacity="0.14" />
            {/* Left Terracotta Door Swinging Inward */}
            <g>
              <rect x="132" y="0" width="22" height="752" fill="#FFF9EE" stroke="#1E1B15" strokeWidth="3" />
              <polygon points="154,752 305,672 340,715 170,795" fill="#1E1B15" opacity="0.16" />
              <polygon points="292,135 308,142 308,676 292,684" fill="#A93712" stroke="#1E1B15" strokeWidth="2.5" strokeLinejoin="round" />
              <polygon points="154,32 292,135 292,684 154,752" fill="#D95932" stroke="#1E1B15" strokeWidth="3" strokeLinejoin="round" />
              <polygon points="178,132 268,186 268,620 178,666" fill="none" stroke="#F0B429" strokeWidth="8" strokeLinejoin="round" />
              <polygon points="198,215 248,244 248,554 198,582" fill="none" stroke="#4E8C6F" strokeWidth="7" strokeLinejoin="round" />
              <circle cx="270" cy="415" r="10" fill="#FFF9EE" stroke="#1E1B15" strokeWidth="2.5" />
            </g>
            {/* Right Terracotta Door Swinging Inward */}
            <g>
              <rect x="1286" y="0" width="22" height="752" fill="#FFF9EE" stroke="#1E1B15" strokeWidth="3" />
              <polygon points="1286,752 1135,672 1100,715 1270,795" fill="#1E1B15" opacity="0.16" />
              <polygon points="1148,135 1132,142 1132,676 1148,684" fill="#A93712" stroke="#1E1B15" strokeWidth="2.5" strokeLinejoin="round" />
              <polygon points="1286,32 1148,135 1148,684 1286,752" fill="#D95932" stroke="#1E1B15" strokeWidth="3" strokeLinejoin="round" />
              <polygon points="1262,132 1172,186 1172,620 1262,666" fill="none" stroke="#0B57C2" strokeWidth="8" strokeLinejoin="round" />
              <polygon points="1242,215 1192,244 1192,554 1242,582" fill="none" stroke="#F0B429" strokeWidth="7" strokeLinejoin="round" />
              <circle cx="1170" cy="415" r="10" fill="#FFF9EE" stroke="#1E1B15" strokeWidth="2.5" />
            </g>
          </svg>
        ) : (
          <svg viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice" className="w-full h-full">
            <rect width="1440" height="900" fill="#F9F3E8" />
            <path d="M180,380 A540,260 0 0,1 1260,380 L1260,640 L180,640 Z" fill="#C8E2D4" opacity="0.55" />
            <path d="M280,420 A440,210 0 0,1 1160,420 L1160,640 L280,640 Z" fill="#4E8C6F" opacity="0.16" />
            <polygon points="0,0 190,80 190,780 0,900" fill="#D95932" opacity="0.88" />
            <rect x="40" y="160" width="96" height="580" rx="20" fill="none" stroke="#F0B429" strokeWidth="10" opacity="0.75" />
            <rect x="110" y="240" width="120" height="440" rx="24" fill="none" stroke="#4E8C6F" strokeWidth="10" opacity="0.7" />
            <polygon points="1440,0 1250,80 1250,780 1440,900" fill="#D95932" opacity="0.88" />
            <rect x="1290" y="180" width="104" height="540" rx="20" fill="none" stroke="#0B57C2" strokeWidth="10" opacity="0.72" />
            <rect x="1210" y="250" width="110" height="420" rx="24" fill="none" stroke="#F0B429" strokeWidth="10" opacity="0.75" />
            <polygon points="0,900 190,740 1250,740 1440,900" fill="#FFDEA4" opacity="0.55" />
            <line x1="190" y1="740" x2="1250" y2="740" stroke="#1E1B15" strokeWidth="2" opacity="0.18" />
            <line x1="110" y1="810" x2="1330" y2="810" stroke="#1E1B15" strokeWidth="2" opacity="0.14" />
            <line x1="420" y1="740" x2="340" y2="900" stroke="#1E1B15" strokeWidth="2" opacity="0.14" />
            <line x1="720" y1="740" x2="720" y2="900" stroke="#1E1B15" strokeWidth="2" opacity="0.14" />
            <line x1="990" y1="740" x2="1100" y2="900" stroke="#1E1B15" strokeWidth="2" opacity="0.14" />
          </svg>
        )}
      </div>

      {/* Top Room & Presence Bar */}
      <header className="relative z-10 flex flex-wrap items-center justify-between gap-gutter-md">
        <div className="flex items-center gap-gutter-md">
          <button
            type="button"
            onClick={() => {
              soundFX.playSelect();
              onBack(puzzle.backTarget);
            }}
            aria-label="Pause or return"
            className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-light-surface-container-lowest text-ink-charcoal border-2 border-ink-charcoal shadow-[3px_3px_0px_0px_#1E1B15] hover:bg-light-mustard-container transition-colors duration-state-change cursor-pointer"
          >
            <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
              pause
            </span>
          </button>

          <div className="flex items-center gap-gutter-md bg-light-surface-container-lowest px-gutter-lg py-gutter-xs rounded-full border-2 border-ink-charcoal shadow-[3px_3px_0px_0px_#1E1B15]">
            <div>
              <span className="font-mono text-mono-sm text-light-primary block">
                {isPortalTransition
                  ? `ROOM ${puzzle.roomCode || ''} · PORTAL OPENING`
                  : puzzle.subtitle || (isCoop ? `ROOM ${puzzle.roomCode || ''} · CO-OP` : `${puzzle.origin.toUpperCase()} · ${size}×${size}`)}
              </span>
              <h1 className="font-headline text-title-md text-ink-charcoal">{puzzle.title}</h1>
            </div>
            {settings.showTimer && (
              <>
                <div className="h-7 w-0.5 bg-light-outline-variant" />
                <span className="font-mono text-mono-sm text-ink-charcoal tabular-nums">
                  {formatTimer(elapsedSeconds)}
                </span>
              </>
            )}
          </div>
        </div>

        {/* Center: Progress */}
        <div className="flex items-center gap-gutter-md bg-light-surface-container-lowest px-gutter-lg py-gutter-sm rounded-full border-2 border-ink-charcoal shadow-[3px_3px_0px_0px_#1E1B15] min-w-[260px] sm:min-w-[290px]">
          <span
            className={`font-body text-label-sm uppercase ${
              isPortalTransition ? 'text-light-tertiary' : 'text-light-on-surface-variant'
            }`}
          >
            {isPortalTransition ? 'Portal' : isCoop ? 'Shared' : 'Solved'}
          </span>
          <div className="flex-1 h-3.5 bg-light-surface-container-high rounded-full border border-ink-charcoal overflow-hidden">
            <div
              className="h-full bg-sage-green rounded-full transition-all duration-state-change"
              style={{ width: `${progressPct}%` }}
            />
          </div>
          <span className="font-mono text-mono-sm text-ink-charcoal tabular-nums">
            {progressPct}%
          </span>
        </div>

        {/* Right: Real Connected Players in Co-op OR Solo Mode Indicator */}
        {isCoop ? (
          <div className="flex flex-wrap items-center gap-gutter-sm" aria-label="Active Players">
            {roomPlayers.length > 0 ? (
              roomPlayers.map((p) => {
                const borderClasses = ['border-player-1', 'border-player-2', 'border-player-3', 'border-player-4'];
                const dotClasses = ['bg-player-1', 'bg-player-2', 'bg-player-3', 'bg-player-4'];
                return (
                  <div
                    key={p.id}
                    className={`flex items-center gap-gutter-xs px-gutter-md py-1.5 rounded-full bg-light-surface-container-lowest border-2 ${borderClasses[p.slot % 4]}`}
                  >
                    <span className={`w-3 h-3 rounded-full ${dotClasses[p.slot % 4]}`} />
                    <span className="font-body text-label-sm text-ink-charcoal">
                      {p.id === localPlayerId ? `${p.name} (You)` : p.name}
                    </span>
                  </div>
                );
              })
            ) : (
              <div className="flex items-center gap-gutter-xs px-gutter-md py-1.5 rounded-full bg-light-surface-container-lowest border-2 border-player-1">
                <span className="w-3 h-3 rounded-full bg-player-1" />
                <span className="font-body text-label-sm text-ink-charcoal">Co-op Active</span>
              </div>
            )}
            <button
              type="button"
              onClick={() => {
                soundFX.playSelect();
                setPortalPreviewOverride((p) => !p);
              }}
              title="Toggle Portal Doors view"
              className={`px-gutter-sm py-1.5 rounded-full border-2 border-ink-charcoal font-mono text-label-sm uppercase cursor-pointer transition-colors ${
                isPortalTransition
                  ? 'bg-light-tertiary-container text-light-on-tertiary-container'
                  : 'bg-light-surface-container-lowest text-ink-charcoal hover:bg-light-surface-container'
              }`}
            >
              Portal
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-gutter-xs px-gutter-md py-1.5 rounded-full bg-light-surface-container-lowest border-2 border-player-1 shadow-[2px_2px_0px_0px_#0B57C2]">
            <span className="w-3 h-3 rounded-full bg-player-1" />
            <span className="font-body text-label-sm text-ink-charcoal capitalize">
              {puzzle.origin} Play
            </span>
          </div>
        )}
      </header>

      {/* Hero: Nonogram Board inside Rounded Architectural Mat (Unfolds on Entry) */}
      <main className="relative z-10 flex-1 flex items-center justify-center py-gutter-sm overflow-x-auto ig-blueprint-perspective">
        <div
          className={`ig-blueprint-unfold ${
            unfolded ? 'is-open' : ''
          } bg-light-mustard-container p-gutter-sm sm:p-gutter-md rounded-xl border-2 border-ink-charcoal shadow-[8px_8px_0px_0px_#1E1B15]`}
        >
          <div className="bg-light-surface-container-lowest p-gutter-sm sm:p-gutter-md rounded-lg border-2 border-ink-charcoal">
            <div
              className="grid rounded-md overflow-hidden select-none"
              style={{
                gridTemplateColumns: `${clueColW} repeat(${size}, ${cellPx})`,
                gridTemplateRows: `${clueRowH}px repeat(${size}, ${cellPx})`,
              }}
              onContextMenu={(e) => e.preventDefault()}
            >
              {/* Top-left corner emblem */}
              <div className="flex flex-col items-center justify-center border-r-2 border-b-2 border-ink-charcoal bg-light-surface-container-low rounded-tl-md p-gutter-xs">
                <span className="font-mono text-mono-sm text-ink-charcoal">
                  {size} × {size}
                </span>
                <span className="font-body text-label-sm text-light-tertiary truncate max-w-full">
                  {puzzle.title.split(' ').pop()?.toUpperCase()}
                </span>
              </div>

              {/* Column Clues */}
              {Array.from({ length: size }, (_, c) => {
                const isMajor = (c + 1) % 5 === 0 && c < size - 1;
                const colCells = board.map((row) => row[c]);
                const colDone = isLineClueSatisfied(colCells, colClues[c]);
                const isHoveredCol = settings.highlightActiveLine && hoverCoord?.c === c;
                return (
                  <div
                    key={`col-clue-${c}`}
                    className={`flex flex-col items-center justify-end pb-1.5 gap-0.5 border-b-2 border-ink-charcoal ${
                      isHoveredCol ? 'bg-light-mustard-container/50' : 'bg-light-surface-container-low'
                    } ${
                      isMajor
                        ? 'border-r-2 border-r-sage-green'
                        : 'border-r border-r-light-outline-variant'
                    }`}
                  >
                    {colClues[c].map((num, idx) => (
                      <span
                        key={idx}
                        className={`font-clue text-clue-num tabular-nums leading-none ${
                          colDone ? 'text-light-on-surface-variant line-through opacity-55' : 'text-ink-charcoal'
                        }`}
                      >
                        {num}
                      </span>
                    ))}
                  </div>
                );
              })}

              {/* Rows: Row Clue + Cells */}
              {Array.from({ length: size }, (_, r) => {
                const isMajorRow = (r + 1) % 5 === 0 && r < size - 1;
                const rowDone = isLineClueSatisfied(board[r], rowClues[r]);
                const isHoveredRow = settings.highlightActiveLine && hoverCoord?.r === r;

                return (
                  <React.Fragment key={`row-${r}`}>
                    <div
                      className={`flex items-center justify-end pr-2 gap-1.5 border-r-2 border-ink-charcoal ${
                        lensActiveRow === r
                          ? 'bg-light-mustard-container'
                          : isHoveredRow
                            ? 'bg-light-mustard-container/50'
                            : 'bg-light-surface-container-low'
                      } ${
                        isMajorRow
                          ? 'border-b-2 border-b-sage-green'
                          : 'border-b border-b-light-outline-variant'
                      }`}
                    >
                      {rowClues[r].map((num, idx) => (
                        <span
                          key={idx}
                          className={`font-clue text-clue-num tabular-nums ${
                            rowDone ? 'text-light-on-surface-variant line-through opacity-55' : 'text-ink-charcoal'
                          }`}
                        >
                          {num}
                        </span>
                      ))}
                    </div>

                    {Array.from({ length: size }, (_, c) => {
                      const isMajorCol = (c + 1) % 5 === 0 && c < size - 1;
                      const cellState = board[r][c];
                      const ownerId = owners[`${r},${c}`];
                      const cursor =
                        isCoop && ruleset.liveCursors
                          ? cursors.find((cur) => cur.r === r && cur.c === c)
                          : undefined;
                      const isCrosshair =
                        settings.highlightActiveLine &&
                        cellState !== 1 &&
                        (hoverCoord?.r === r || hoverCoord?.c === c);

                      return (
                        <button
                          key={`cell-${r}-${c}`}
                          type="button"
                          aria-label={`Row ${r + 1} Column ${c + 1}`}
                          onPointerDown={(e) => handleCellPointerDown(e, r, c)}
                          onPointerEnter={() => handleCellPointerEnter(r, c)}
                          onPointerLeave={() => setHoverCoord(null)}
                          style={{ width: cellPx, height: cellPx }}
                          className={`relative flex items-center justify-center rounded-sm transition-colors duration-state-change cursor-pointer ${
                            isMajorCol
                              ? 'border-r-2 border-r-sage-green'
                              : 'border-r border-r-light-outline-variant'
                          } ${
                            isMajorRow
                              ? 'border-b-2 border-b-sage-green'
                              : 'border-b border-b-light-outline-variant'
                          } ${
                            cellState === 1
                              ? 'bg-ink-charcoal text-warm-ivory'
                              : isCrosshair
                                ? 'bg-light-surface-container'
                                : 'bg-warm-ivory hover:bg-light-surface-container'
                          } ${lensActiveRow === r ? 'lens-highlight' : ''}`}
                        >
                          {cellState === 2 && (
                            <span
                              className="material-symbols-outlined text-title-md text-terracotta-orange"
                              aria-hidden="true"
                            >
                              close
                            </span>
                          )}
                          {cellState === 3 && (
                            <span className="w-3 h-3 rounded-full border-2 border-player-1 bg-light-surface-variant" />
                          )}
                          {cellState === 1 && isCoop && ownerId && (
                            <span
                              className={`absolute bottom-0.5 right-0.5 w-1.5 h-1.5 rounded-full ${dotColorClass(
                                ownerId
                              )}`}
                            />
                          )}

                          {cursor && (
                            <>
                              <span
                                className={`pointer-events-none absolute inset-0 rounded-sm border-2 ${cursor.border} z-10`}
                              />
                              <span
                                className={`pointer-events-none absolute -top-4 left-0 px-1.5 rounded-full bg-ink-charcoal text-warm-ivory border ${cursor.border} font-body text-label-sm z-20 whitespace-nowrap`}
                              >
                                {cursor.name}
                              </span>
                            </>
                          )}
                        </button>
                      );
                    })}
                  </React.Fragment>
                );
              })}
            </div>
          </div>
        </div>
      </main>

      {/* Bottom Subordinate Rounded Tool Dock */}
      <footer className="relative z-10 flex flex-wrap items-center justify-center gap-gutter-md">
        <div
          className="flex items-center gap-gutter-sm bg-light-surface-container-lowest p-gutter-xs rounded-full border-2 border-ink-charcoal shadow-[4px_4px_0px_0px_#1E1B15]"
          role="toolbar"
          aria-label="Puzzle Tools"
        >
          {(
            [
              { id: 'fill', label: 'Fill', icon: 'square', fill: true, iconClass: '' },
              { id: 'cross', label: 'Cross', icon: 'close', fill: false, iconClass: 'text-terracotta-orange' },
              { id: 'erase', label: 'Erase', icon: 'ink_eraser', fill: false, iconClass: '' },
              { id: 'suggest', label: 'Suggest', icon: 'pin_drop', fill: false, iconClass: 'text-player-1' },
            ] as const
          ).map((tool) => {
            const active = currentTool === tool.id;
            return (
              <button
                key={tool.id}
                type="button"
                onClick={() => {
                  soundFX.playSelect();
                  setCurrentTool(tool.id);
                }}
                className={`inline-flex items-center gap-gutter-xs px-gutter-md sm:px-gutter-lg py-gutter-sm rounded-full font-body text-label-lg whitespace-nowrap cursor-pointer transition-colors ${
                  active
                    ? 'bg-light-primary text-light-on-primary border-2 border-ink-charcoal'
                    : 'bg-light-surface-container-lowest text-ink-charcoal border-2 border-transparent hover:bg-light-surface-container'
                }`}
              >
                <span
                  className={`material-symbols-outlined text-title-md ${
                    tool.fill ? 'material-symbols-filled' : ''
                  } ${!active ? tool.iconClass : ''}`}
                  aria-hidden="true"
                >
                  {tool.icon}
                </span>
                <span>{tool.label}</span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-gutter-sm">
          <button
            type="button"
            onClick={handleUndo}
            disabled={history.length === 0}
            className="inline-flex items-center justify-center gap-gutter-xs px-gutter-lg py-gutter-sm rounded-full bg-light-surface-container-lowest text-ink-charcoal border-2 border-ink-charcoal shadow-[3px_3px_0px_0px_#1E1B15] hover:bg-light-surface-container disabled:opacity-50 transition-colors duration-state-change whitespace-nowrap cursor-pointer"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              undo
            </span>
            <span className="font-body text-label-lg">Undo</span>
          </button>

          <button
            type="button"
            onClick={handleLogicLens}
            disabled={lensCharges <= 0 || lensBusy}
            className="shrink-0 inline-flex items-center justify-center gap-gutter-xs px-gutter-lg py-gutter-sm rounded-full bg-light-mustard-container text-light-on-mustard-container border-2 border-ink-charcoal shadow-[3px_3px_0px_0px_#1E1B15] hover:-translate-y-0.5 disabled:opacity-50 transition-transform duration-state-change whitespace-nowrap cursor-pointer"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              lightbulb
            </span>
            <span className="font-body text-label-lg">{lensBusy ? 'Analyzing...' : 'Logic Lens'}</span>
            <span className="inline-flex items-center justify-center px-1.5 py-0.5 rounded-full bg-ink-charcoal text-warm-ivory font-mono text-mono-sm tabular-nums">
              {lensCharges}
            </span>
          </button>
        </div>
      </footer>

      {activeHint && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 right-4 sm:right-8 z-40 max-w-sm bg-light-surface-container-lowest border-2 border-ink-charcoal rounded-xl shadow-[5px_5px_0px_0px_#1E1B15] p-3.5 flex flex-col gap-2"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-mono-sm uppercase text-cobalt-blue font-bold">
              {activeHint.headline}
            </span>
            <button
              type="button"
              onClick={() => {
                setActiveHint(null);
                setLensActiveRow(-1);
              }}
              aria-label="Dismiss hint"
              className="px-2 py-0.5 rounded border border-ink-charcoal font-mono text-[11px] uppercase hover:bg-light-surface-container cursor-pointer"
            >
              Dismiss
            </button>
          </div>
          <p className="font-body text-body-md text-ink-charcoal leading-snug">
            {activeHint.explanation}
          </p>
          {activeHint.cells.length > 0 && activeHint.kind !== 'contradiction' && (
            <button
              type="button"
              onClick={handleApplyHint}
              className="self-start px-3 py-1 rounded-lg bg-cobalt-blue text-light-on-primary border-2 border-ink-charcoal font-mono text-[11px] uppercase cursor-pointer hover:opacity-95"
            >
              Apply Hint ({activeHint.cells.length} cell{activeHint.cells.length > 1 ? 's' : ''})
            </button>
          )}
        </div>
      )}
    </div>
  );
};
