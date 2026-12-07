import React, { useEffect, useState } from 'react';
import { ArchitecturalHeader } from '../components/ArchitecturalHeader';
import { Ssem3DLabel, Ssem3DStage } from '../components/Ssem3DStage';
import { LOBBY_EXHIBITS } from '../data/puzzles';
import { LobbyExhibit, LobbyRuleset, ScreenId } from '../types/game';
import { soundFX } from '../utils/audio';
import {
  apiJson,
  getLocalPlayerId,
  getSavedPlayerName,
  RemoteRoomState,
  RoomSubscription,
  savePlayerName,
} from '../utils/multiplayerClient';
import { getColClues, getRowClues } from '../utils/nonogram';

const FIGURE_NAMES = ['Figure_P1', 'Figure_P2', 'Figure_P3', 'Figure_P4'] as const;
const SLOT_COLORS = ['#1844B8', '#D85A32', '#6F9D95', '#DFC662'] as const;

interface MultiplayerLobbyScreenProps {
  onNavigate: (screen: ScreenId) => void;
  onOpenSettings: () => void;
  initialRoomCode?: string;
  selectedExhibitId: LobbyExhibit['id'];
  onSelectExhibit: (id: LobbyExhibit['id']) => void;
  ruleset: LobbyRuleset;
  onChangeRuleset: (next: LobbyRuleset) => void;
  onStartCoopSession: (exhibit: LobbyExhibit, ruleset: LobbyRuleset, room: RemoteRoomState) => void;
  onRoomCodeChange?: (code: string | null) => void;
}

export const MultiplayerLobbyScreen: React.FC<MultiplayerLobbyScreenProps> = ({
  onNavigate,
  onOpenSettings,
  initialRoomCode,
  selectedExhibitId,
  onSelectExhibit,
  ruleset,
  onChangeRuleset,
  onStartCoopSession,
  onRoomCodeChange,
}) => {
  const [playerId] = useState(() => getLocalPlayerId());
  const [playerName, setPlayerName] = useState(() => getSavedPlayerName());
  const [maxPlayers, setMaxPlayers] = useState<2 | 3 | 4>(2);
  const [joinCodeInput, setJoinCodeInput] = useState(() => initialRoomCode || '');
  const [room, setRoom] = useState<RemoteRoomState | null>(null);
  const [serverOnline, setServerOnline] = useState<'checking' | 'online' | 'offline'>('checking');
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const selectedExhibit =
    LOBBY_EXHIBITS.find((e) => e.id === selectedExhibitId) || LOBBY_EXHIBITS[0];

  // Check backend health once on mount
  const checkBackend = async () => {
    setServerOnline('checking');
    try {
      await apiJson('/api/init');
      setServerOnline('online');
    } catch {
      setServerOnline('offline');
    }
  };

  useEffect(() => {
    checkBackend();
  }, []);

  // Auto-join if deep-linked with ?room=IGxxxx
  useEffect(() => {
    if (!initialRoomCode || room) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await apiJson<{ room: RemoteRoomState }>('/api/room/join', 'POST', {
          code: initialRoomCode.trim().toUpperCase(),
          playerId,
          playerName: getSavedPlayerName(),
        });
        if (!cancelled && res.room) {
          setRoom(res.room);
          onRoomCodeChange?.(res.room.code);
          setServerOnline('online');
        }
      } catch (err) {
        if (!cancelled) {
          setErrorMsg(err instanceof Error ? err.message : 'Unable to join room from invite.');
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [initialRoomCode]);

  // Subscribe to real room updates while in a room
  useEffect(() => {
    if (!room?.code) return;
    const sub = new RoomSubscription(room.code, (nextRoom) => {
      setRoom(nextRoom);
      if (nextRoom.status === 'playing') {
        const matchedExhibit =
          LOBBY_EXHIBITS.find((e) => e.id === nextRoom.puzzle.id) || selectedExhibit;
        onStartCoopSession(matchedExhibit, ruleset, nextRoom);
      }
    });
    sub.start();
    return () => sub.stop();
  }, [room?.code]);

  const handleCreateRoom = async () => {
    soundFX.playSelect();
    setBusy(true);
    setErrorMsg(null);
    savePlayerName(playerName);
    try {
      const res = await apiJson<{ room: RemoteRoomState }>('/api/room/create', 'POST', {
        playerId,
        playerName: playerName.trim() || 'Architect',
        maxPlayers,
        coopMode: 'shared',
        puzzle: {
          id: selectedExhibit.id,
          title: selectedExhibit.title,
          width: selectedExhibit.size,
          height: selectedExhibit.size,
          rowClues: getRowClues(selectedExhibit.solution),
          colClues: getColClues(selectedExhibit.solution),
        },
      });
      setRoom(res.room);
      setServerOnline('online');
      onRoomCodeChange?.(res.room.code);
    } catch (err) {
      setServerOnline('offline');
      setErrorMsg(
        err instanceof Error
          ? `${err.message} — Start local multiplayer server on port 8789.`
          : 'Multiplayer server unavailable.'
      );
    } finally {
      setBusy(false);
    }
  };

  const handleJoinRoom = async () => {
    const clean = joinCodeInput.trim().toUpperCase();
    if (!clean) {
      setErrorMsg('Enter a room code (e.g. IG4A7B).');
      return;
    }
    soundFX.playSelect();
    setBusy(true);
    setErrorMsg(null);
    savePlayerName(playerName);
    try {
      const res = await apiJson<{ room: RemoteRoomState }>('/api/room/join', 'POST', {
        code: clean,
        playerId,
        playerName: playerName.trim() || 'Architect',
      });
      setRoom(res.room);
      setServerOnline('online');
      onRoomCodeChange?.(res.room.code);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Room not found or full.');
    } finally {
      setBusy(false);
    }
  };

  const handleToggleReady = async () => {
    if (!room) return;
    soundFX.playSelect();
    const me = room.players.find((p) => p.id === playerId);
    try {
      const res = await apiJson<{ room: RemoteRoomState }>('/api/room/ready', 'POST', {
        code: room.code,
        playerId,
        ready: !me?.ready,
      });
      setRoom(res.room);
      if (res.room.status === 'playing') {
        const matchedExhibit =
          LOBBY_EXHIBITS.find((e) => e.id === res.room.puzzle.id) || selectedExhibit;
        onStartCoopSession(matchedExhibit, ruleset, res.room);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to update ready state.');
    }
  };

  const handleForceStart = async () => {
    if (!room) return;
    soundFX.playSelect();
    try {
      const res = await apiJson<{ room: RemoteRoomState }>('/api/room/ready', 'POST', {
        code: room.code,
        playerId,
        ready: true,
        forceStart: true,
      });
      setRoom(res.room);
      if (res.room.status === 'playing') {
        const matchedExhibit =
          LOBBY_EXHIBITS.find((e) => e.id === res.room.puzzle.id) || selectedExhibit;
        onStartCoopSession(matchedExhibit, ruleset, res.room);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Only host can start.');
    }
  };

  const handleLeaveRoom = async () => {
    soundFX.playSelect();
    if (room) {
      try {
        await apiJson('/api/room/leave', 'POST', { code: room.code, playerId });
      } catch {
        // ignore network errors on leave
      }
    }
    setRoom(null);
    onRoomCodeChange?.(null);
  };

  const handleCopyInvite = () => {
    if (!room) return;
    soundFX.playSelect();
    const url = `${window.location.origin}${window.location.pathname}#/lobby?room=${room.code}`;
    if (navigator.clipboard) {
      navigator.clipboard.writeText(url).catch(() => {});
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1500);
  };

  const connectedPlayers = room ? room.players.filter((p) => p.connected) : [];
  const visibleFigures: string[] | null = room
    ? connectedPlayers.map((p) => FIGURE_NAMES[p.slot % 4])
    : [];
  const stageLabels: Ssem3DLabel[] = room
    ? connectedPlayers.map((p) => ({
        targetName: FIGURE_NAMES[p.slot % 4],
        text: p.id === playerId ? `${p.name} (You)` : p.name,
        badge: `P${p.slot + 1}`,
        colorHex: p.color || SLOT_COLORS[p.slot % 4],
        status: p.ready ? 'READY' : 'JOINED',
        statusTone: p.ready ? 'ready' : 'joined',
      }))
    : [];

  const me = connectedPlayers.find((p) => p.id === playerId);
  const isHost = room?.hostId === playerId;
  const displayMaxSlots = room ? room.maxPlayers : maxPlayers;

  return (
    <div className="min-h-screen flex flex-col bg-light-surface text-light-on-surface">
      <ArchitecturalHeader
        currentScreen="multiplayer-lobby"
        onNavigate={onNavigate}
        onOpenSettings={onOpenSettings}
        statusText={room ? `ROOM ${room.code}` : 'CO-OP LOBBY'}
      />

      <main className="flex-1 w-full max-w-[1440px] mx-auto px-gutter-md sm:px-gutter-lg py-gutter-md flex items-stretch justify-center">
        <div className="w-full border-2 border-ink-charcoal bg-light-surface-container-lowest shadow-[6px_6px_0px_0px_#1E1B15] grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_340px]">
          {/* Left Main Column: Live Room Stage */}
          <section className="min-w-0 bg-light-surface-container-low border-b-2 lg:border-b-0 lg:border-r-2 border-ink-charcoal p-gutter-md md:p-gutter-lg flex flex-col justify-between gap-gutter-sm">
            <div className="flex flex-wrap items-center justify-between gap-gutter-md">
              <div>
                <div className="flex items-center gap-gutter-sm mb-1 flex-wrap">
                  <span className="font-mono text-mono-sm uppercase text-light-primary">
                    {room
                      ? `REALTIME ROOM · ${connectedPlayers.length} / ${room.maxPlayers} PLAYERS`
                      : `MULTIPLAYER PAVILION · UP TO ${maxPlayers}P CO-OP`}
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded-full border border-ink-charcoal font-mono text-[10px] uppercase ${
                      serverOnline === 'online'
                        ? 'bg-light-tertiary-container text-light-on-tertiary-container'
                        : serverOnline === 'offline'
                          ? 'bg-light-error-container text-light-on-error-container'
                          : 'bg-light-mustard-container text-light-on-mustard-container'
                    }`}
                  >
                    {serverOnline === 'online'
                      ? 'SERVER ONLINE'
                      : serverOnline === 'offline'
                        ? 'SERVER OFFLINE'
                        : 'CHECKING...'}
                  </span>
                </div>
                <h1 className="font-display text-headline-lg text-ink-charcoal">
                  {room ? `Room ${room.code} — ${room.puzzle.title}` : 'Co-op Drafting Pavilion'}
                </h1>
              </div>

              {room && (
                <button
                  type="button"
                  onClick={handleCopyInvite}
                  className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded bg-light-mustard-container text-light-on-mustard-container border-2 border-ink-charcoal shadow-[2px_2px_0px_0px_#1E1B15] hover:-translate-y-0.5 transition-transform duration-state-change whitespace-nowrap cursor-pointer"
                >
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    {copied ? 'check' : 'content_copy'}
                  </span>
                  <span className="font-mono text-mono-sm uppercase">
                    {copied ? 'INVITE COPIED!' : `${room.code} · COPY INVITE`}
                  </span>
                </button>
              )}
            </div>

            {/* Dominant 3D Table: Only occupied slots render 3D figures */}
            <div className="relative flex-1 flex items-center justify-center min-h-[330px] sm:min-h-[380px] overflow-visible">
              <Ssem3DStage
                sceneId="lobby"
                className="h-[330px] sm:h-[380px]"
                visibleFigures={visibleFigures}
                labels={stageLabels}
              />
              {!room && (
                <div className="pointer-events-none absolute inset-x-0 bottom-3 flex justify-center">
                  <span className="bg-warm-ivory/95 border-2 border-ink-charcoal px-gutter-md py-1 rounded-full font-mono text-mono-sm text-ink-charcoal shadow-[2px_2px_0px_0px_#1E1B15]">
                    Create or join a room on the right to take a seat at the table.
                  </span>
                </div>
              )}
            </div>

            {/* Real Slot Status Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-gutter-sm">
              {Array.from({ length: displayMaxSlots }, (_, idx) => {
                const p = connectedPlayers.find((x) => x.slot === idx);
                return (
                  <div
                    key={idx}
                    className={`rounded-md border-2 p-2.5 flex items-center justify-between gap-2 ${
                      p
                        ? 'bg-light-surface-container-lowest border-ink-charcoal'
                        : 'bg-light-surface-container border-dashed border-ink-charcoal/35'
                    }`}
                  >
                    <div className="min-w-0">
                      <span className="font-mono text-[10px] uppercase text-light-on-surface-variant block">
                        SEAT P{idx + 1}
                      </span>
                      <span className="font-body text-label-lg text-ink-charcoal truncate block">
                        {p ? (p.id === playerId ? `${p.name} (You)` : p.name) : 'Open Seat'}
                      </span>
                    </div>
                    {p ? (
                      <span
                        className={`px-1.5 py-0.5 rounded-full border border-ink-charcoal font-mono text-[9px] uppercase shrink-0 ${
                          p.ready
                            ? 'bg-light-tertiary-container text-light-on-tertiary-container'
                            : 'bg-light-mustard-container text-light-on-mustard-container'
                        }`}
                      >
                        {p.ready ? 'READY' : 'JOINED'}
                      </span>
                    ) : (
                      <span className="font-mono text-[9px] uppercase text-light-on-surface-variant">
                        EMPTY
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </section>

          {/* Right Compact Sidebar: Create / Join / Ready Controls */}
          <section className="bg-light-surface-container-lowest p-gutter-md flex flex-col justify-between gap-gutter-md">
            {!room ? (
              <div className="flex flex-col gap-gutter-md">
                <div>
                  <label
                    htmlFor="coop-player-name"
                    className="font-mono text-mono-sm uppercase text-light-on-surface-variant block mb-1"
                  >
                    YOUR ARCHITECT NAME
                  </label>
                  <input
                    id="coop-player-name"
                    type="text"
                    value={playerName}
                    onChange={(e) => setPlayerName(e.target.value)}
                    maxLength={20}
                    className="w-full px-gutter-sm py-2 rounded-lg border-2 border-ink-charcoal bg-light-surface-container-low font-body text-body-md text-ink-charcoal"
                  />
                </div>

                <div>
                  <span className="font-mono text-mono-sm uppercase text-light-on-surface-variant block mb-1">
                    PLAYER SLOTS
                  </span>
                  <div className="grid grid-cols-3 gap-1.5">
                    {([2, 3, 4] as const).map((cnt) => (
                      <button
                        key={cnt}
                        type="button"
                        onClick={() => {
                          soundFX.playSelect();
                          setMaxPlayers(cnt);
                        }}
                        className={`py-2 rounded-lg border-2 font-mono text-mono-sm cursor-pointer ${
                          maxPlayers === cnt
                            ? 'bg-cobalt-blue text-light-on-primary border-ink-charcoal shadow-[2px_2px_0px_0px_#1E1B15]'
                            : 'bg-light-surface-container-lowest text-ink-charcoal border-ink-charcoal/40 hover:border-ink-charcoal'
                        }`}
                      >
                        {cnt}P
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <span className="font-mono text-mono-sm uppercase text-light-on-surface-variant block mb-1">
                    CHOOSE EXHIBIT
                  </span>
                  <div className="flex flex-col gap-1.5" role="radiogroup" aria-label="Select Exhibit">
                    {LOBBY_EXHIBITS.map((exhibit) => {
                      const active = exhibit.id === selectedExhibit.id;
                      return (
                        <button
                          key={exhibit.id}
                          type="button"
                          onClick={() => {
                            soundFX.playSelect();
                            onSelectExhibit(exhibit.id);
                          }}
                          className={`text-left p-2.5 rounded-lg border-2 flex items-center justify-between gap-2 cursor-pointer ${
                            active
                              ? 'bg-light-mustard-container border-ink-charcoal shadow-[2px_2px_0px_0px_#1E1B15]'
                              : 'bg-light-surface-container-lowest border-ink-charcoal/30 hover:border-ink-charcoal'
                          }`}
                        >
                          <div>
                            <div className="font-body text-title-md text-ink-charcoal leading-tight">
                              {exhibit.title}
                            </div>
                            <div className="font-mono text-[10px] text-light-on-surface-variant uppercase">
                              {exhibit.sizeLabel} · {exhibit.diffLabel}
                            </div>
                          </div>
                          <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                            {active ? 'check_circle' : 'radio_button_unchecked'}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <button
                  type="button"
                  disabled={busy}
                  onClick={handleCreateRoom}
                  className="w-full py-2.5 px-gutter-md rounded-lg bg-cobalt-blue text-light-on-primary border-2 border-ink-charcoal shadow-[3px_3px_0px_0px_#1E1B15] font-mono text-mono-sm uppercase cursor-pointer disabled:opacity-50"
                >
                  {busy ? 'Creating...' : 'Create Co-op Room →'}
                </button>

                <div className="border-t-2 border-ink-charcoal/15 pt-gutter-sm">
                  <label
                    htmlFor="coop-join-code"
                    className="font-mono text-mono-sm uppercase text-light-on-surface-variant block mb-1"
                  >
                    OR JOIN BY ROOM CODE
                  </label>
                  <div className="flex gap-1.5">
                    <input
                      id="coop-join-code"
                      type="text"
                      placeholder="IGXXXX"
                      value={joinCodeInput}
                      onChange={(e) => setJoinCodeInput(e.target.value.toUpperCase())}
                      className="flex-1 min-w-0 px-gutter-sm py-2 rounded-lg border-2 border-ink-charcoal bg-light-surface-container-low font-mono text-mono-sm uppercase text-ink-charcoal"
                    />
                    <button
                      type="button"
                      disabled={busy}
                      onClick={handleJoinRoom}
                      className="px-gutter-md py-2 rounded-lg bg-light-mustard-container text-light-on-mustard-container border-2 border-ink-charcoal font-mono text-mono-sm uppercase cursor-pointer"
                    >
                      Join
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex flex-col gap-gutter-md">
                <div className="p-gutter-sm rounded-lg bg-light-surface-container-low border-2 border-ink-charcoal">
                  <span className="font-mono text-[10px] uppercase text-light-primary block">
                    ACTIVE ROOM CODE
                  </span>
                  <div className="font-display text-headline-md text-ink-charcoal">{room.code}</div>
                  <p className="font-body text-body-md text-light-on-surface-variant mt-1">
                    {room.puzzle.title} ({room.puzzle.width}×{room.puzzle.height})
                  </p>
                </div>

                <div className="flex flex-col gap-gutter-sm pt-gutter-xs">
                  <span className="font-mono text-mono-sm uppercase text-light-on-surface-variant">
                    CO-OP RULESET
                  </span>
                  <label className="flex items-center justify-between font-body text-body-md cursor-pointer">
                    <span>Shared Logic Lens</span>
                    <input
                      type="checkbox"
                      checked={ruleset.sharedLens}
                      onChange={(e) => onChangeRuleset({ ...ruleset, sharedLens: e.target.checked })}
                      className="w-4 h-4 rounded-sm border-2 border-ink-charcoal text-cobalt-blue"
                    />
                  </label>
                  <label className="flex items-center justify-between font-body text-body-md cursor-pointer">
                    <span>Auto-Cross Completed Lines</span>
                    <input
                      type="checkbox"
                      checked={ruleset.autoCross}
                      onChange={(e) => onChangeRuleset({ ...ruleset, autoCross: e.target.checked })}
                      className="w-4 h-4 rounded-sm border-2 border-ink-charcoal text-cobalt-blue"
                    />
                  </label>
                </div>

                <div className="flex flex-col gap-2 pt-2">
                  <button
                    type="button"
                    onClick={handleToggleReady}
                    className={`w-full py-2.5 px-gutter-md rounded-lg border-2 border-ink-charcoal shadow-[3px_3px_0px_0px_#1E1B15] font-mono text-mono-sm uppercase cursor-pointer ${
                      me?.ready
                        ? 'bg-light-tertiary-container text-light-on-tertiary-container'
                        : 'bg-light-mustard-container text-light-on-mustard-container'
                    }`}
                  >
                    {me?.ready ? '✓ READY (CLICK TO UNREADY)' : 'MARK AS READY'}
                  </button>

                  {isHost && (
                    <button
                      type="button"
                      onClick={handleForceStart}
                      className="w-full py-2.5 px-gutter-md rounded-lg bg-cobalt-blue text-light-on-primary border-2 border-ink-charcoal shadow-[3px_3px_0px_0px_#1E1B15] font-mono text-mono-sm uppercase cursor-pointer"
                    >
                      START CO-OP SESSION →
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={handleLeaveRoom}
                    className="w-full py-2 px-gutter-md rounded-lg bg-light-surface-container-lowest text-ink-charcoal border-2 border-ink-charcoal font-mono text-mono-sm uppercase cursor-pointer hover:bg-light-surface-container"
                  >
                    LEAVE ROOM
                  </button>
                </div>
              </div>
            )}

            {errorMsg && (
              <div className="p-2.5 rounded-lg bg-light-error-container text-light-on-error-container border border-ink-charcoal font-body text-body-md">
                {errorMsg}
                {serverOnline === 'offline' && (
                  <button
                    type="button"
                    onClick={checkBackend}
                    className="ml-2 underline font-mono text-mono-sm cursor-pointer"
                  >
                    Retry
                  </button>
                )}
              </div>
            )}
          </section>
        </div>
      </main>
    </div>
  );
};
