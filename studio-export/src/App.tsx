import { useCallback, useEffect, useState } from 'react';
import { SettingsModal } from './components/SettingsModal';
import {
  BERRY_ROOF_COTTAGE_15,
  buildCoopPavilionInitialBoard,
  INITIAL_COMMUNITY_EXHIBITS,
  INITIAL_DAILY_DECEMBER,
  INITIAL_SOLO_CHAPTERS,
  INITIAL_TOYTOWN_LEVELS,
  LOBBY_EXHIBITS,
  STEPPED_MONOLITH_SOLUTION,
  SUNLIT_ARCHWAY_OWNERS_TEMPLATE,
} from './data/puzzles';
import { ArchitectStudioScreen } from './screens/ArchitectStudioScreen';
import { CommunityWorldScreen } from './screens/CommunityWorldScreen';
import { DailyArchiveScreen } from './screens/DailyArchiveScreen';
import { DailyAtelierScreen } from './screens/DailyAtelierScreen';
import { ExhibitionFolioScreen } from './screens/ExhibitionFolioScreen';
import { GameplayScreen } from './screens/GameplayScreen';
import { MultiplayerLobbyScreen } from './screens/MultiplayerLobbyScreen';
import { SoloCourtyardScreen } from './screens/SoloCourtyardScreen';
import { SoloToyTownScreen } from './screens/SoloToyTownScreen';
import { WorldHubScreen } from './screens/WorldHubScreen';
import {
  CellState,
  CommunityExhibit,
  DailyDayEntry,
  FolioResult,
  LobbyExhibit,
  LobbyRuleset,
  PuzzleDefinition,
  ScreenId,
  SoloChapter,
  SoloLevel,
  UserSettings,
  WorldModeId,
} from './types/game';
import { soundFX } from './utils/audio';
import { buildHashForScreen, parseRouteFromHash } from './utils/navigation';
import { sceneManager } from './engine/SceneManager';

const STORAGE_KEY = 'ink_grid_state_v1';

interface PersistedState {
  dailyDays: Record<number, DailyDayEntry>;
  soloChapters: SoloChapter[];
  toytownLevels: SoloLevel[];
  communityExhibits: CommunityExhibit[];
  boardSaves: Record<string, CellState[][]>;
  studioTitle: string;
  studioGrid: number[][];
  settings: UserSettings;
  streakDays: number;
  selectedChapterId?: SoloChapter['id'];
  activePuzzle?: PuzzleDefinition | null;
}

function getDefaultPersistedState(): PersistedState {
  return {
    dailyDays: INITIAL_DAILY_DECEMBER,
    soloChapters: INITIAL_SOLO_CHAPTERS,
    toytownLevels: INITIAL_TOYTOWN_LEVELS,
    communityExhibits: INITIAL_COMMUNITY_EXHIBITS,
    boardSaves: {},
    studioTitle: 'Stepped Monolith',
    studioGrid: STEPPED_MONOLITH_SOLUTION,
    settings: {
      soundEnabled: true,
      autoCrossLines: true,
      highlightActiveLine: true,
      showTimer: true,
      qualityTier: 'balanced',
    },
    streakDays: 7,
    selectedChapterId: 'ch3',
    activePuzzle: null,
  };
}

function loadInitialState(): PersistedState {
  const fallback = getDefaultPersistedState();
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<PersistedState>;
    return {
      dailyDays: parsed.dailyDays || fallback.dailyDays,
      soloChapters: parsed.soloChapters || fallback.soloChapters,
      toytownLevels: parsed.toytownLevels || fallback.toytownLevels,
      communityExhibits: parsed.communityExhibits || fallback.communityExhibits,
      boardSaves: parsed.boardSaves || fallback.boardSaves,
      studioTitle: parsed.studioTitle || fallback.studioTitle,
      studioGrid: parsed.studioGrid || fallback.studioGrid,
      settings: { ...fallback.settings, ...(parsed.settings || {}) },
      streakDays: parsed.streakDays ?? fallback.streakDays,
      selectedChapterId: parsed.selectedChapterId || fallback.selectedChapterId,
      activePuzzle: parsed.activePuzzle ?? null,
    };
  } catch {
    return fallback;
  }
}

export default function App() {
  const [persisted, setPersisted] = useState<PersistedState>(loadInitialState);
  const initialRoute =
    typeof window !== 'undefined' ? parseRouteFromHash(window.location.hash) : { screen: 'world-hub' as ScreenId };
  const [screen, setScreenState] = useState<ScreenId>(() => {
    if (initialRoute.screen === 'gameplay' && !persisted.activePuzzle) return 'world-hub';
    if (initialRoute.screen === 'exhibition-folio') return 'world-hub';
    return initialRoute.screen;
  });
  const [selectedWorldMode, setSelectedWorldMode] = useState<WorldModeId>('daily');
  const [selectedChapterId, setSelectedChapterId] = useState<SoloChapter['id']>(
    initialRoute.chapterId || persisted.selectedChapterId || 'ch3'
  );
  const [selectedLevelNum, setSelectedLevelNum] = useState<number>(6);
  const [lobbyExhibitId, setLobbyExhibitId] = useState<LobbyExhibit['id']>('archway');
  const [lobbyRuleset, setLobbyRuleset] = useState<LobbyRuleset>({
    sharedLens: true,
    liveCursors: true,
    autoCross: true,
  });
  const [activePuzzle, setActivePuzzle] = useState<PuzzleDefinition | null>(
    persisted.activePuzzle ?? null
  );
  const [lastFolio, setLastFolio] = useState<FolioResult | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const setScreen = useCallback(
    (nextScreen: ScreenId) => {
      setScreenState(nextScreen);
      if (typeof window !== 'undefined') {
        const nextHash = buildHashForScreen(nextScreen, {
          chapterId: nextScreen === 'solo-toytown' ? selectedChapterId : undefined,
        });
        if (window.location.hash !== nextHash) {
          window.history.pushState({ screen: nextScreen }, '', nextHash);
        }
      }
    },
    [selectedChapterId]
  );

  // Sync browser Back / Forward & deep-link hash changes
  useEffect(() => {
    const onHashChange = () => {
      const parsed = parseRouteFromHash(window.location.hash);
      if (parsed.chapterId) setSelectedChapterId(parsed.chapterId);
      if (parsed.screen === 'gameplay' && !activePuzzle) {
        setScreenState('world-hub');
        return;
      }
      if (parsed.screen === 'exhibition-folio' && !lastFolio) {
        setScreenState('world-hub');
        return;
      }
      setScreenState(parsed.screen);
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, [activePuzzle, lastFolio]);

  // Sync audio engine, 3D quality tier & persist state
  useEffect(() => {
    soundFX.enabled = persisted.settings.soundEnabled;
    sceneManager.setQualityTier(persisted.settings.qualityTier || 'balanced');
    try {
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          ...persisted,
          selectedChapterId,
          activePuzzle,
        })
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [persisted, selectedChapterId, activePuzzle]);

  const handleEnterWorldMode = (mode: WorldModeId) => {
    const routeMap: Record<WorldModeId, ScreenId> = {
      daily: 'daily-atelier',
      multiplayer: 'multiplayer-lobby',
      solo: 'solo-courtyard',
      community: 'community-world',
      studio: 'architect-studio',
    };
    setScreen(routeMap[mode]);
  };

  const handleSaveProgress = useCallback(
    (puzzleId: string, board: CellState[][], pct: number) => {
      setPersisted((prev) => {
        const nextDaily = { ...prev.dailyDays };
        if (puzzleId.startsWith('daily-dec-')) {
          const dayNum = Number(puzzleId.replace('daily-dec-', ''));
          if (nextDaily[dayNum] && nextDaily[dayNum].status !== 'completed' && pct > 0 && pct < 100) {
            nextDaily[dayNum] = {
              ...nextDaily[dayNum],
              status: 'progress',
              progressPct: pct,
            };
          }
        }
        return {
          ...prev,
          dailyDays: nextDaily,
          boardSaves: {
            ...prev.boardSaves,
            [puzzleId]: board,
          },
        };
      });
    },
    []
  );

  const handleLaunchDaily = (entry: DailyDayEntry, forceRestart = false) => {
    const puzzleId = `daily-dec-${entry.day}`;
    if (forceRestart) {
      setPersisted((prev) => {
        const nextSaves = { ...prev.boardSaves };
        delete nextSaves[puzzleId];
        return { ...prev, boardSaves: nextSaves };
      });
    }
    setActivePuzzle({
      id: puzzleId,
      title: entry.day === 6 ? 'The Berry Roof Cottage' : entry.name,
      subtitle: `DAILY NO. ${entry.parcelNumber} · ${entry.sizeLabel}`,
      size: entry.size,
      difficulty: entry.diff,
      origin: 'daily',
      solution: entry.solution,
      codeLabel: `NO.${entry.parcelNumber}`,
      backTarget: 'daily-atelier',
      dayNumber: entry.day,
    });
    setScreen('gameplay');
  };

  const handleLaunchSoloLevel = (lvl: SoloLevel) => {
    setActivePuzzle({
      id: `solo-${selectedChapterId}-${lvl.level}`,
      title: lvl.title,
      subtitle: `SOLO · ${selectedChapterId.toUpperCase()} LV.${String(lvl.level).padStart(2, '0')}`,
      size: lvl.size,
      difficulty: lvl.size === 10 ? 'EASY' : 'MEDIUM',
      origin: 'solo',
      solution: lvl.solution,
      codeLabel: `${selectedChapterId.toUpperCase()}-0${lvl.level}`,
      backTarget: 'solo-toytown',
      levelNumber: lvl.level,
      chapterId: selectedChapterId,
    });
    setScreen('gameplay');
  };

  const handleLaunchCoopSession = (exhibit: LobbyExhibit, rules: LobbyRuleset) => {
    const isArchway = exhibit.id === 'archway';
    setActivePuzzle({
      id: `coop-${exhibit.id}-${Date.now()}`,
      title: exhibit.title,
      subtitle: 'ROOM #482 · CO-OP',
      size: exhibit.size,
      difficulty: exhibit.diffLabel,
      origin: 'coop',
      solution: exhibit.solution,
      codeLabel: '482',
      backTarget: 'multiplayer-lobby',
      initialBoard: isArchway ? buildCoopPavilionInitialBoard(exhibit.solution) : undefined,
      initialOwners: isArchway ? SUNLIT_ARCHWAY_OWNERS_TEMPLATE : undefined,
    });
    setLobbyRuleset(rules);
    setScreen('gameplay');
  };

  const handleLaunchCommunityExhibit = (exhibit: CommunityExhibit) => {
    setActivePuzzle({
      id: `community-${exhibit.id}`,
      title: exhibit.title,
      subtitle: `COMMUNITY · BY ${exhibit.author.toUpperCase()}`,
      size: exhibit.gridSize,
      difficulty: exhibit.diff,
      origin: 'community',
      solution: exhibit.solution,
      codeLabel: exhibit.id.toUpperCase(),
      backTarget: 'community-world',
    });
    setScreen('gameplay');
  };

  const handleTestPlayStudio = (title: string, grid: number[][]) => {
    setActivePuzzle({
      id: `studio-preview-${Date.now()}`,
      title,
      subtitle: 'STUDIO DRAFT PREVIEW',
      size: 15,
      difficulty: 'CUSTOM',
      origin: 'studio',
      solution: grid.map((r) => [...r]),
      codeLabel: 'DRAFT-07',
      backTarget: 'architect-studio',
    });
    setScreen('gameplay');
  };

  const handleCompletePuzzle = useCallback((result: FolioResult) => {
    const { puzzle } = result;
    setPersisted((prev) => {
      const nextDaily = { ...prev.dailyDays };
      let nextStreak = prev.streakDays;
      if (puzzle.origin === 'daily' && puzzle.dayNumber && nextDaily[puzzle.dayNumber]) {
        if (puzzle.dayNumber === 6 && nextDaily[6].status !== 'completed') {
          nextStreak += 1;
        }
        nextDaily[puzzle.dayNumber] = {
          ...nextDaily[puzzle.dayNumber],
          status: 'completed',
          name: puzzle.dayNumber === 6 ? 'The Berry Roof Cottage' : nextDaily[puzzle.dayNumber].name,
          icon: puzzle.dayNumber === 6 ? 'cottage' : nextDaily[puzzle.dayNumber].icon,
          progressPct: 100,
        };
      }

      let nextLevels = prev.toytownLevels;
      let nextChapters = prev.soloChapters;
      if (puzzle.origin === 'solo' && puzzle.levelNumber) {
        nextLevels = prev.toytownLevels.map((l) =>
          l.level === puzzle.levelNumber
            ? { ...l, status: 'cleared', tag: `LEVEL ${String(l.level).padStart(2, '0')} · CLEARED ★` }
            : l
        );
        const clearedInChapter = nextLevels.filter((l) => l.status === 'cleared').length;
        nextChapters = prev.soloChapters.map((c) => {
          if (c.id === (puzzle.chapterId || 'ch3')) {
            return {
              ...c,
              cleared: Math.max(c.cleared, clearedInChapter),
              indexLabel: `${c.id.replace('ch', '0')} · ${Math.max(c.cleared, clearedInChapter)}/8 ★`,
              tag: `CHAPTER ${c.id.replace('ch', '0')} · ${Math.max(c.cleared, clearedInChapter)} / 8 SOLVED`,
            };
          }
          return c;
        });
      }

      const nextSaves = { ...prev.boardSaves };
      delete nextSaves[puzzle.id];

      return {
        ...prev,
        dailyDays: nextDaily,
        toytownLevels: nextLevels,
        soloChapters: nextChapters,
        boardSaves: nextSaves,
        streakDays: nextStreak,
      };
    });

    setLastFolio(result);
    setScreen('exhibition-folio');
  }, []);

  const todayEntry = persisted.dailyDays[6];
  const todayPreviewState =
    todayEntry?.status === 'completed'
      ? 'completed'
      : todayEntry?.status === 'progress'
        ? 'progress'
        : 'unopened';
  const soloSolvedCount = persisted.soloChapters.reduce((sum, c) => sum + c.cleared, 0);
  const dailyCollectedTotal =
    29 + Object.values(persisted.dailyDays).filter((d) => d.status === 'completed').length;

  const activeChapterObj =
    persisted.soloChapters.find((c) => c.id === selectedChapterId) || persisted.soloChapters[2];

  return (
    <>
      <div key={screen} className="ig-screen-enter">
      {screen === 'world-hub' && (
        <WorldHubScreen
          selectedMode={selectedWorldMode}
          onSelectMode={setSelectedWorldMode}
          onEnterMode={handleEnterWorldMode}
          soundEnabled={persisted.settings.soundEnabled}
          onToggleSound={() =>
            setPersisted((prev) => ({
              ...prev,
              settings: { ...prev.settings, soundEnabled: !prev.settings.soundEnabled },
            }))
          }
          onOpenSettings={() => setSettingsOpen(true)}
          soloSolvedCount={soloSolvedCount}
          communityCount={persisted.communityExhibits.length}
        />
      )}

      {screen === 'daily-atelier' && (
        <DailyAtelierScreen
          onNavigate={setScreen}
          onOpenSettings={() => setSettingsOpen(true)}
          actualTodayState={todayPreviewState}
          actualProgressPct={todayEntry?.progressPct || 42}
          streakDays={persisted.streakDays}
          totalCollected={dailyCollectedTotal}
          onPlayToday={(forceRestart) =>
            handleLaunchDaily(
              todayEntry || {
                day: 6,
                parcelNumber: 142,
                status: 'today',
                name: 'Mystery Parcel No. 142',
                sizeLabel: '15 × 15',
                size: 15,
                diff: 'MEDIUM',
                icon: 'sealed',
                solution: BERRY_ROOF_COTTAGE_15,
              },
              forceRestart
            )
          }
        />
      )}

      {screen === 'daily-archive' && (
        <DailyArchiveScreen
          onNavigate={setScreen}
          onOpenSettings={() => setSettingsOpen(true)}
          daysData={persisted.dailyDays}
          streakDays={persisted.streakDays}
          onPlayDailyDay={(entry) => handleLaunchDaily(entry, false)}
        />
      )}

      {screen === 'solo-courtyard' && (
        <SoloCourtyardScreen
          onNavigate={setScreen}
          onOpenSettings={() => setSettingsOpen(true)}
          chapters={persisted.soloChapters}
          selectedChapterId={selectedChapterId}
          onSelectChapter={setSelectedChapterId}
          onContinueChapter={() => setScreen('solo-toytown')}
        />
      )}

      {screen === 'solo-toytown' && (
        <SoloToyTownScreen
          onNavigate={setScreen}
          onOpenSettings={() => setSettingsOpen(true)}
          chapter={activeChapterObj}
          levels={persisted.toytownLevels}
          selectedLevelNum={selectedLevelNum}
          onSelectLevel={setSelectedLevelNum}
          onPlayLevel={handleLaunchSoloLevel}
        />
      )}

      {screen === 'multiplayer-lobby' && (
        <MultiplayerLobbyScreen
          onNavigate={setScreen}
          onOpenSettings={() => setSettingsOpen(true)}
          selectedExhibitId={lobbyExhibitId}
          onSelectExhibit={setLobbyExhibitId}
          ruleset={lobbyRuleset}
          onChangeRuleset={setLobbyRuleset}
          onStartCoopSession={handleLaunchCoopSession}
        />
      )}

      {screen === 'gameplay' && activePuzzle && (
        <GameplayScreen
          key={activePuzzle.id}
          puzzle={activePuzzle}
          ruleset={lobbyRuleset}
          settings={persisted.settings}
          savedBoard={persisted.boardSaves[activePuzzle.id]}
          onSaveProgress={handleSaveProgress}
          onComplete={handleCompletePuzzle}
          onBack={(target) => setScreen(target)}
        />
      )}

      {screen === 'exhibition-folio' && lastFolio && (
        <ExhibitionFolioScreen
          result={lastFolio}
          onNavigate={setScreen}
          onOpenSettings={() => setSettingsOpen(true)}
          onPlayNext={() => {
            if (lastFolio.isCoop) {
              setScreen('multiplayer-lobby');
            } else if (lastFolio.puzzle.origin === 'daily') {
              setScreen('daily-archive');
            } else if (lastFolio.puzzle.origin === 'solo') {
              setScreen('solo-toytown');
            } else {
              setScreen('community-world');
            }
          }}
        />
      )}

      {screen === 'community-world' && (
        <CommunityWorldScreen
          onNavigate={setScreen}
          onOpenSettings={() => setSettingsOpen(true)}
          exhibits={persisted.communityExhibits}
          onToggleLike={(id) =>
            setPersisted((prev) => ({
              ...prev,
              communityExhibits: prev.communityExhibits.map((ex) =>
                ex.id === id
                  ? { ...ex, liked: !ex.liked, likes: ex.liked ? ex.likes - 1 : ex.likes + 1 }
                  : ex
              ),
            }))
          }
          onPlayExhibit={handleLaunchCommunityExhibit}
        />
      )}

      {screen === 'architect-studio' && (
        <ArchitectStudioScreen
          onNavigate={setScreen}
          onOpenSettings={() => setSettingsOpen(true)}
          initialTitle={persisted.studioTitle}
          initialGrid={persisted.studioGrid}
          onSaveDraft={(title, grid) =>
            setPersisted((prev) => ({ ...prev, studioTitle: title, studioGrid: grid }))
          }
          onPublishExhibit={(exhibit) =>
            setPersisted((prev) => ({
              ...prev,
              communityExhibits: [exhibit, ...prev.communityExhibits],
            }))
          }
          onTestPlayDraft={handleTestPlayStudio}
        />
      )}
      </div>

      <SettingsModal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        settings={persisted.settings}
        onUpdateSettings={(next) =>
          setPersisted((prev) => ({ ...prev, settings: next }))
        }
        onResetProgress={() => {
          const fresh = getDefaultPersistedState();
          setPersisted(fresh);
          window.localStorage.removeItem(STORAGE_KEY);
        }}
      />
    </>
  );
}
