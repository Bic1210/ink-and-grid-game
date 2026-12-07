import { useCallback, useEffect, useMemo, useState } from 'react';
import { SettingsModal } from './components/SettingsModal';
import {
  INITIAL_COMMUNITY_EXHIBITS,
  STEPPED_MONOLITH_SOLUTION,
} from './data/puzzles';
import {
  CAMPAIGN_CHAPTERS,
  CampaignLevelDef,
  getChapterClearedCount,
  getTotalCampaignLevels,
  isChapterUnlocked,
} from './data/soloCampaign';
import { sceneManager } from './engine/SceneManager';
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
  FolioResult,
  LobbyExhibit,
  LobbyRuleset,
  PuzzleDefinition,
  ScreenId,
  SoloChapter,
  UserSettings,
  WorldModeId,
} from './types/game';
import { soundFX } from './utils/audio';
import {
  computeDailyStreak,
  formatHumanDate,
  getDailyPuzzleForDate,
  getTodayDateKey,
  setAuthoritativeUtcDateKey,
} from './utils/dailySystem';
import { apiJson, getLocalPlayerId, getSavedPlayerName } from './utils/multiplayerClient';
import { RemoteRoomState } from './utils/multiplayerClient';
import { buildHashForScreen, parseRouteFromHash } from './utils/navigation';
import { calculateProgress } from './utils/nonogram';

const STORAGE_KEY = 'ink_grid_state_v7';

interface PersistedState {
  dailyCompletedDates: Record<string, { elapsedSeconds: number; accuracy: number }>;
  soloSolvedIds: string[];
  communitySolvedIds: string[];
  communityExhibits: CommunityExhibit[];
  boardSaves: Record<string, CellState[][]>;
  studioTitle: string;
  studioGrid: number[][];
  settings: UserSettings;
  selectedChapterId?: SoloChapter['id'];
  activePuzzle?: PuzzleDefinition | null;
}

function getDefaultPersistedState(): PersistedState {
  return {
    dailyCompletedDates: {},
    soloSolvedIds: [],
    communitySolvedIds: [],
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
    selectedChapterId: 'ch1',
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
      dailyCompletedDates: parsed.dailyCompletedDates || {},
      soloSolvedIds: Array.isArray(parsed.soloSolvedIds) ? parsed.soloSolvedIds : [],
      communitySolvedIds: Array.isArray(parsed.communitySolvedIds) ? parsed.communitySolvedIds : [],
      communityExhibits:
        Array.isArray(parsed.communityExhibits) && parsed.communityExhibits.length > 0
          ? parsed.communityExhibits
          : fallback.communityExhibits,
      boardSaves: parsed.boardSaves || {},
      studioTitle: parsed.studioTitle || fallback.studioTitle,
      studioGrid: parsed.studioGrid || fallback.studioGrid,
      settings: { ...fallback.settings, ...(parsed.settings || {}) },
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
    typeof window !== 'undefined'
      ? parseRouteFromHash(window.location.hash)
      : { screen: 'world-hub' as ScreenId };

  const [screen, setScreenState] = useState<ScreenId>(() => {
    if (initialRoute.screen === 'gameplay' && !persisted.activePuzzle) return 'world-hub';
    if (initialRoute.screen === 'exhibition-folio') return 'world-hub';
    return initialRoute.screen;
  });
  const [selectedWorldMode, setSelectedWorldMode] = useState<WorldModeId>('daily');
  const [selectedChapterId, setSelectedChapterId] = useState<SoloChapter['id']>(
    initialRoute.chapterId || persisted.selectedChapterId || 'ch1'
  );
  const [selectedLevelNum, setSelectedLevelNum] = useState<number>(1);
  const [lobbyExhibitId, setLobbyExhibitId] = useState<LobbyExhibit['id']>('archway');
  const [deepLinkRoomCode, setDeepLinkRoomCode] = useState<string | undefined>(
    initialRoute.roomCode
  );
  const [lobbyRuleset, setLobbyRuleset] = useState<LobbyRuleset>({
    sharedLens: true,
    liveCursors: true,
    autoCross: true,
  });
  const [activePuzzle, setActivePuzzle] = useState<PuzzleDefinition | null>(
    persisted.activePuzzle ?? null
  );
  const [lastFolio, setLastFolio] = useState<FolioResult | null>(null);
  const [, setServerUtcSync] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    apiJson<{ ok?: boolean; serverDateKey?: string }>('/api/init')
      .then((res) => {
        if (!cancelled && res.serverDateKey) {
          setAuthoritativeUtcDateKey(res.serverDateKey);
          setServerUtcSync(res.serverDateKey);
        }
      })
      .catch(() => {
        // Offline / local archive fallback uses client UTC clock
      });
    return () => {
      cancelled = true;
    };
  }, []);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const setScreen = useCallback(
    (nextScreen: ScreenId, overrideRoomCode?: string | null) => {
      setScreenState(nextScreen);
      if (typeof window !== 'undefined') {
        const nextHash = buildHashForScreen(nextScreen, {
          chapterId: nextScreen === 'solo-toytown' ? selectedChapterId : undefined,
          roomCode:
            nextScreen === 'multiplayer-lobby'
              ? overrideRoomCode ?? deepLinkRoomCode
              : undefined,
        });
        if (window.location.hash !== nextHash) {
          window.history.pushState({ screen: nextScreen }, '', nextHash);
        }
      }
    },
    [selectedChapterId, deepLinkRoomCode]
  );

  // Sync browser Back / Forward & deep-link hash changes
  useEffect(() => {
    const onHashChange = () => {
      const parsed = parseRouteFromHash(window.location.hash);
      if (parsed.chapterId) setSelectedChapterId(parsed.chapterId);
      if (parsed.roomCode) setDeepLinkRoomCode(parsed.roomCode);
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

  // Sync audio, quality tier & persistence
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
      // Ignore quota errors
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

  const handleSaveProgress = useCallback((puzzleId: string, board: CellState[][]) => {
    setPersisted((prev) => ({
      ...prev,
      boardSaves: {
        ...prev.boardSaves,
        [puzzleId]: board,
      },
    }));
  }, []);

  const handleLaunchDailyDate = (
    dateKey: string,
    backTarget: 'daily-atelier' | 'daily-archive',
    forceRestart = false
  ) => {
    const puzzleId = `daily-${dateKey}`;
    const spec = getDailyPuzzleForDate(dateKey);
    if (forceRestart) {
      setPersisted((prev) => {
        const nextSaves = { ...prev.boardSaves };
        delete nextSaves[puzzleId];
        return { ...prev, boardSaves: nextSaves };
      });
    }
    const isCompleted = Boolean(persisted.dailyCompletedDates[dateKey]);
    setActivePuzzle({
      id: puzzleId,
      title: isCompleted ? spec.name : `Mystery Parcel No. ${spec.parcelNumber}`,
      subtitle: `DAILY NO. ${spec.parcelNumber} · ${formatHumanDate(dateKey)} · ${spec.sizeLabel}`,
      size: spec.size,
      difficulty: spec.diff,
      origin: 'daily',
      solution: spec.solution,
      codeLabel: `NO.${spec.parcelNumber}`,
      backTarget,
      dailyDateKey: dateKey,
    });
    setScreen('gameplay');
  };

  const handleLaunchSoloLevel = (lvl: CampaignLevelDef) => {
    setActivePuzzle({
      id: lvl.id,
      title: lvl.title,
      subtitle: `SOLO · ${lvl.chapterId.toUpperCase()} LV.${String(lvl.level).padStart(2, '0')}`,
      size: lvl.size,
      difficulty: lvl.difficulty,
      origin: 'solo',
      solution: lvl.solution,
      codeLabel: `${lvl.chapterId.toUpperCase()}-0${lvl.level}`,
      backTarget: 'solo-toytown',
      levelNumber: lvl.level,
      chapterId: lvl.chapterId,
    });
    setScreen('gameplay');
  };

  const handleLaunchCoopSession = (
    exhibit: LobbyExhibit,
    rules: LobbyRuleset,
    room: RemoteRoomState
  ) => {
    const initialBoard: CellState[][] | undefined =
      room.grid.length === exhibit.size * exhibit.size
        ? Array.from({ length: exhibit.size }, (_, r) =>
            Array.from(
              { length: exhibit.size },
              (_, c) => (room.grid[r * exhibit.size + c] as CellState) || 0
            )
          )
        : undefined;

    setActivePuzzle({
      id: `coop-${room.code}`,
      title: room.puzzle.title || exhibit.title,
      subtitle: `ROOM ${room.code} · REALTIME CO-OP`,
      size: exhibit.size,
      difficulty: exhibit.diffLabel,
      origin: 'coop',
      solution: exhibit.solution,
      codeLabel: room.code,
      roomCode: room.code,
      backTarget: 'multiplayer-lobby',
      initialBoard,
    });
    setLobbyRuleset(rules);
    setDeepLinkRoomCode(room.code);
    setScreen('gameplay');
  };

  const handleLaunchCommunityExhibit = (exhibit: CommunityExhibit) => {
    setActivePuzzle({
      id: `community-${exhibit.id}`,
      title: exhibit.title,
      subtitle: `${exhibit.originType === 'local-creation' ? 'LOCAL CREATION' : 'OFFICIAL SEED'} · ${exhibit.sizeLabel}`,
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
      codeLabel: 'DRAFT',
      backTarget: 'architect-studio',
    });
    setScreen('gameplay');
  };

  const handleCompletePuzzle = useCallback((result: FolioResult) => {
    const { puzzle, elapsedSeconds, accuracy } = result;
    setPersisted((prev) => {
      const nextDaily = { ...prev.dailyCompletedDates };
      if (puzzle.origin === 'daily' && puzzle.dailyDateKey) {
        nextDaily[puzzle.dailyDateKey] = { elapsedSeconds, accuracy };
      }

      const nextSolo =
        puzzle.origin === 'solo' && !prev.soloSolvedIds.includes(puzzle.id)
          ? [...prev.soloSolvedIds, puzzle.id]
          : prev.soloSolvedIds;

      const nextComm =
        puzzle.origin === 'community' && !prev.communitySolvedIds.includes(puzzle.id)
          ? [...prev.communitySolvedIds, puzzle.id]
          : prev.communitySolvedIds;

      const nextSaves = { ...prev.boardSaves };
      delete nextSaves[puzzle.id];

      return {
        ...prev,
        dailyCompletedDates: nextDaily,
        soloSolvedIds: nextSolo,
        communitySolvedIds: nextComm,
        boardSaves: nextSaves,
      };
    });

    if (puzzle.origin === 'daily' && puzzle.dailyDateKey) {
      apiJson('/api/complete', 'POST', {
        dateKey: puzzle.dailyDateKey,
        elapsedSec: elapsedSeconds,
        playerId: getLocalPlayerId(),
        playerName: getSavedPlayerName(),
      }).catch(() => {
        // Offline fallback keeps completion persisted locally
      });
    }

    setLastFolio(result);
    setScreen('exhibition-folio');
  }, [setScreen]);

  const todayKey = getTodayDateKey();
  const todaySpec = getDailyPuzzleForDate(todayKey);
  const todaySaved = persisted.boardSaves[`daily-${todayKey}`];
  const todayProgressPct = todaySaved ? calculateProgress(todaySaved, todaySpec.solution) : 0;
  const todayStatus: 'unopened' | 'progress' | 'completed' = persisted.dailyCompletedDates[todayKey]
    ? 'completed'
    : todayProgressPct > 0
      ? 'progress'
      : 'unopened';
  const streakDays = computeDailyStreak(persisted.dailyCompletedDates, todayKey);
  const dailyCollectedTotal = Object.keys(persisted.dailyCompletedDates).length;

  const soloChaptersUI: SoloChapter[] = useMemo(
    () =>
      CAMPAIGN_CHAPTERS.map((ch) => {
        const cleared = getChapterClearedCount(ch.id, persisted.soloSolvedIds);
        const unlocked = isChapterUnlocked(ch.id, persisted.soloSolvedIds);
        return {
          id: ch.id,
          indexLabel: unlocked ? `${ch.numberLabel} · ${cleared}/${ch.levels.length}` : `${ch.numberLabel} · LOCKED`,
          tag: unlocked
            ? cleared === ch.levels.length
              ? `CHAPTER ${ch.numberLabel} · CLEARED ★`
              : `CHAPTER ${ch.numberLabel} · ${cleared} / ${ch.levels.length} SOLVED`
            : `CHAPTER ${ch.numberLabel} · LOCKED`,
          size: ch.size,
          title: ch.title,
          desc: ch.desc,
          cleared,
          total: ch.levels.length,
          locked: !unlocked,
        };
      }),
    [persisted.soloSolvedIds]
  );

  const soloSolvedCount = persisted.soloSolvedIds.length;
  const soloTotalCount = getTotalCampaignLevels();
  const activeChapterDef =
    CAMPAIGN_CHAPTERS.find((c) => c.id === selectedChapterId) || CAMPAIGN_CHAPTERS[0];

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
            soloTotalCount={soloTotalCount}
            communityCount={persisted.communityExhibits.length}
            dailyStreak={streakDays}
            dailyCollected={dailyCollectedTotal}
          />
        )}

        {screen === 'daily-atelier' && (
          <DailyAtelierScreen
            onNavigate={setScreen}
            onOpenSettings={() => setSettingsOpen(true)}
            todayDateKey={todayKey}
            actualTodayState={todayStatus}
            actualProgressPct={todayProgressPct}
            streakDays={streakDays}
            totalCollected={dailyCollectedTotal}
            onPlayToday={(forceRestart) =>
              handleLaunchDailyDate(todayKey, 'daily-atelier', forceRestart)
            }
          />
        )}

        {screen === 'daily-archive' && (
          <DailyArchiveScreen
            onNavigate={setScreen}
            onOpenSettings={() => setSettingsOpen(true)}
            completedDates={persisted.dailyCompletedDates}
            boardSaves={persisted.boardSaves}
            streakDays={streakDays}
            onPlayDailyDate={(dateKey) => handleLaunchDailyDate(dateKey, 'daily-archive', false)}
          />
        )}

        {screen === 'solo-courtyard' && (
          <SoloCourtyardScreen
            onNavigate={setScreen}
            onOpenSettings={() => setSettingsOpen(true)}
            chapters={soloChaptersUI}
            selectedChapterId={selectedChapterId}
            onSelectChapter={setSelectedChapterId}
            onContinueChapter={() => {
              setSelectedLevelNum(1);
              setScreen('solo-toytown');
            }}
          />
        )}

        {screen === 'solo-toytown' && (
          <SoloToyTownScreen
            onNavigate={setScreen}
            onOpenSettings={() => setSettingsOpen(true)}
            chapter={activeChapterDef}
            solvedIds={persisted.soloSolvedIds}
            selectedLevelNum={selectedLevelNum}
            onSelectLevel={setSelectedLevelNum}
            onPlayLevel={handleLaunchSoloLevel}
          />
        )}

        {screen === 'multiplayer-lobby' && (
          <MultiplayerLobbyScreen
            onNavigate={setScreen}
            onOpenSettings={() => setSettingsOpen(true)}
            initialRoomCode={deepLinkRoomCode}
            selectedExhibitId={lobbyExhibitId}
            onSelectExhibit={setLobbyExhibitId}
            ruleset={lobbyRuleset}
            onChangeRuleset={setLobbyRuleset}
            onStartCoopSession={handleLaunchCoopSession}
            onRoomCodeChange={(code) => {
              setDeepLinkRoomCode(code || undefined);
              if (typeof window !== 'undefined') {
                const nextHash = buildHashForScreen('multiplayer-lobby', {
                  roomCode: code || undefined,
                });
                window.history.replaceState(null, '', nextHash);
              }
            }}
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
                setScreen(lastFolio.puzzle.backTarget || 'daily-archive');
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
            solvedIds={persisted.communitySolvedIds}
            onToggleLike={(id) =>
              setPersisted((prev) => ({
                ...prev,
                communityExhibits: prev.communityExhibits.map((ex) =>
                  ex.id === id ? { ...ex, liked: !ex.liked } : ex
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
