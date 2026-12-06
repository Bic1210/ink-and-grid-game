import { PUZZLES, computeCluesFromGrid, getDailyPuzzle, getPuzzleById } from './core/puzzles.mjs';
import { getStoryChapters, ARCHIVE_PUBLIC_URL } from './core/story.mjs';
import { getLineCompletionStatus, isBoardSolved } from './core/logic.mjs';
import { buildAutomataSvgHtml } from './core/logic-lens.mjs';
import { findMostChallengingClue } from './core/replay.mjs';
import { renderArchitecturalPostcard } from './core/postcard.mjs';
import { IsoCityRenderer, renderMenuSanctuary } from './core/iso-city.mjs';
import { encodeQR } from './core/qr.mjs';
import { audio } from './core/audio.mjs';
import { RoomSubscription, apiJson, getLocalPlayerId, isRealtimeBackendHost } from './core/multiplayer-client.mjs';
import { UNKNOWN, FILLED, EMPTY } from './solver/validator.mjs';

const STORAGE_PREFIX = 'inkgrid:v4:';
const STORY_KEY = `${STORAGE_PREFIX}story`;
const GALLERY_KEY = `${STORAGE_PREFIX}gallery`;
const CUSTOM_KEY = `${STORAGE_PREFIX}custom`;

const STORY_CHAPTERS = getStoryChapters();

const state = {
  scene: 'menu', // 'menu' | 'lobby' | 'play' | 'gallery' | 'studio'
  mode: 'story', // 'story' | 'free' | 'daily' | 'custom' | 'judge' | 'coop'
  isPreview: false,
  puzzle: null,
  grid: new Int8Array(0),
  locked: null,
  undoStack: [],
  tool: 'fill', // 'fill' | 'empty' | 'suggest'
  completed: false,
  startTimeMs: 0,
  elapsedSec: 0,
  hintsUsed: 0,
  solverUsed: false,
  playerTimeline: [],
  pointerDown: false,
  strokeValue: UNKNOWN,
  strokeSnapshot: null,
  activeRow: -1,
  activeCol: -1,
  eureka: null,
  eurekaLevel: 1,
  visionData: null,
  visionMode: 'beginner',
  visionStep: 0,
  dfaTimer: null,
  replayMode: 'logic',
  replaySteps: [],
  replayIndex: 0,
  replayTimer: null,
  replaySpeed: 1,
  judgeStep: 0,
  catalogFilter: 'all',
  storyProgress: { unlockedChapter: 1, solvedChapters: {}, discoveredBeacons: [] },
  galleryProgress: { unlocked: {}, streak: 0, lastDailyDate: '' },
  customPuzzles: [],
  // Multiplayer state
  playerId: getLocalPlayerId(),
  lobbyMaxPlayers: 2,
  lobbyCoopMode: 'shared',
  lobbyPuzzleChoice: 'daily',
  room: null,
  roomSub: null,
  // Workers & Renderers
  worker: null,
  workerSeq: 0,
  pendingRequests: new Map(),
  menuRaf: 0,
  cityRenderer: null,
  cityRaf: 0,
  cityDrag: false,
  cityLastX: 0,
  cityMoved: false,
  cityAnimStart: 0,
  cityAnimating: false,
  galRenderer: null,
  galRaf: 0,
  galDrag: false,
  galLastX: 0,
  selectedArtifactId: null,
  studioSize: 10,
  studioArt: [],
  studioImage: null,
  studioRepairArt: null,
  prevRowsDone: [],
  prevColsDone: [],
};

const els = {
  body: document.body,
  sceneMenu: document.getElementById('scene-menu'),
  sceneLobby: document.getElementById('scene-lobby'),
  scenePlay: document.getElementById('scene-play'),
  sceneGallery: document.getElementById('scene-gallery'),
  sceneStudio: document.getElementById('scene-studio'),
  menuCanvas: document.getElementById('menu-canvas'),
  menuEditionKicker: document.getElementById('menu-edition-kicker'),

  btnOpenDaily: document.getElementById('btn-open-daily'),
  btnOpenLobby: document.getElementById('btn-open-lobby'),
  btnBeginJourney: document.getElementById('btn-begin-journey'),
  btnJudgeJourney: document.getElementById('btn-judge-journey'),
  btnOpenCommunity: document.getElementById('btn-open-community'),
  btnOpenGallery: document.getElementById('btn-open-gallery'),
  btnOpenStudio: document.getElementById('btn-open-studio'),
  btnOpenFreeplay: document.getElementById('btn-open-freeplay'),
  btnMenuSound: document.getElementById('btn-menu-sound'),

  // Lobby
  btnLobbyBack: document.getElementById('btn-lobby-back'),
  btnLobbySolo: document.getElementById('btn-lobby-solo'),
  lobbyCountPills: document.getElementById('lobby-count-pills'),
  lobbyMechanicPills: document.getElementById('lobby-mechanic-pills'),
  lobbyMechanicNote: document.getElementById('lobby-mechanic-note'),
  lobbyPuzzlePills: document.getElementById('lobby-puzzle-pills'),
  lobbyJoinCode: document.getElementById('lobby-join-code'),
  btnLobbyJoin: document.getElementById('btn-lobby-join'),
  lobbyRoomStatus: document.getElementById('lobby-room-status'),
  lobbyRoomCode: document.getElementById('lobby-room-code'),
  btnLobbyCreate: document.getElementById('btn-lobby-create'),
  btnLobbyInvite: document.getElementById('btn-lobby-invite'),
  lobbyPlayerName: document.getElementById('lobby-player-name'),
  lobbyPlayerSlots: document.getElementById('lobby-player-slots'),
  lobbyFeedback: document.getElementById('lobby-feedback'),
  btnLobbyReady: document.getElementById('btn-lobby-ready'),
  btnLobbyStart: document.getElementById('btn-lobby-start'),
  btnLobbyLeave: document.getElementById('btn-lobby-leave'),

  judgeBar: document.getElementById('judge-bar'),
  judgeStepTag: document.getElementById('judge-step-tag'),
  judgeStepText: document.getElementById('judge-step-text'),
  btnJudgeNext: document.getElementById('btn-judge-next'),
  btnJudgeExit: document.getElementById('btn-judge-exit'),

  archCapsule: document.getElementById('arch-capsule'),
  btnToMenu: document.getElementById('btn-to-menu'),
  capsuleChapter: document.getElementById('capsule-chapter'),
  capsuleName: document.getElementById('capsule-name'),
  presenceStrip: document.getElementById('presence-strip'),
  islandNav: document.getElementById('island-nav'),
  btnPlayCatalog: document.getElementById('btn-play-catalog'),
  btnPlayGallery: document.getElementById('btn-play-gallery'),
  btnPlaySound: document.getElementById('btn-play-sound'),
  btnPlayHelp: document.getElementById('btn-play-help'),

  capsuleExpand: document.getElementById('capsule-expand'),
  expandEureka: document.getElementById('expand-eureka'),
  eurekaStageLabel: document.getElementById('eureka-stage-label'),
  eurekaCopy: document.getElementById('eureka-copy'),
  btnEurekaNext: document.getElementById('btn-eureka-next'),
  btnEurekaApply: document.getElementById('btn-eureka-apply'),
  btnCloseExpand: document.getElementById('btn-close-expand'),

  expandVision: document.getElementById('expand-vision'),
  visionTitle: document.getElementById('vision-title'),
  btnLensBeginner: document.getElementById('btn-lens-beginner'),
  btnLensAdvanced: document.getElementById('btn-lens-advanced'),
  btnCloseVision: document.getElementById('btn-close-vision'),
  visionSummary: document.getElementById('vision-summary'),
  visionMetrics: document.getElementById('vision-metrics'),
  visionStrips: document.getElementById('vision-strips'),
  visionAdvanced: document.getElementById('vision-advanced'),
  dfaRegex: document.getElementById('dfa-regex'),
  btnDfaPrev: document.getElementById('btn-dfa-prev'),
  dfaStepLabel: document.getElementById('dfa-step-label'),
  btnDfaNext: document.getElementById('btn-dfa-next'),
  btnDfaPlay: document.getElementById('btn-dfa-play'),
  dfaSvgWrap: document.getElementById('dfa-svg-wrap'),
  dfaDpInfo: document.getElementById('dfa-dp-info'),

  boardStage: document.getElementById('board-stage'),
  stageWhisper: document.getElementById('stage-whisper'),
  nonogramMatrix: document.getElementById('nonogram-matrix'),
  cornerMeta: document.getElementById('corner-meta'),
  colClues: document.getElementById('col-clues'),
  rowClues: document.getElementById('row-clues'),
  gridCells: document.getElementById('grid-cells'),
  toolFill: document.getElementById('tool-fill'),
  toolEmpty: document.getElementById('tool-empty'),
  toolSuggest: document.getElementById('tool-suggest'),
  btnEureka: document.getElementById('btn-eureka'),
  btnUndo: document.getElementById('btn-undo'),
  btnReset: document.getElementById('btn-reset'),
  btnCheck: document.getElementById('btn-check'),
  btnSolve: document.getElementById('btn-solve'),

  awakeningBar: document.getElementById('awakening-bar'),
  awakeningQuote: document.getElementById('awakening-quote'),
  completionStatsRow: document.getElementById('completion-stats-row'),
  btnAwakeningNext: document.getElementById('btn-awakening-next'),
  btnOpenReplay: document.getElementById('btn-open-replay'),
  btnOpenPostcard: document.getElementById('btn-open-postcard'),
  btnAwakeningReplay: document.getElementById('btn-awakening-replay'),

  replayBar: document.getElementById('replay-bar'),
  btnCloseReplay: document.getElementById('btn-close-replay'),
  btnTraceLogic: document.getElementById('btn-trace-logic'),
  btnTracePlayer: document.getElementById('btn-trace-player'),
  replayCaption: document.getElementById('replay-caption'),
  btnRepPrev: document.getElementById('btn-rep-prev'),
  btnRepPlay: document.getElementById('btn-rep-play'),
  btnRepNext: document.getElementById('btn-rep-next'),
  btnRepSpeed: document.getElementById('btn-rep-speed'),

  cityStage: document.getElementById('city-stage'),
  cityCanvas: document.getElementById('city-canvas'),
  cityInstruction: document.getElementById('city-instruction'),
  slot1: document.getElementById('slot-1'),
  slot2: document.getElementById('slot-2'),
  slot3: document.getElementById('slot-3'),
  btnCityZoomIn: document.getElementById('btn-city-zoom-in'),
  btnCityZoomOut: document.getElementById('btn-city-zoom-out'),
  btnCityReset: document.getElementById('btn-city-reset'),
  btnCityBack: document.getElementById('btn-city-back'),
  btnCityContinue: document.getElementById('btn-city-continue'),

  qrStage: document.getElementById('qr-stage'),
  qrCanvas: document.getElementById('qr-canvas'),
  btnQrBack: document.getElementById('btn-qr-back'),

  // Gallery
  btnGalBack: document.getElementById('btn-gal-back'),
  btnGalStudio: document.getElementById('btn-gal-studio'),
  galHeading: document.getElementById('gal-heading'),
  galSummary: document.getElementById('gal-summary'),
  galleryCanvas: document.getElementById('gallery-canvas'),
  btnGalZoomIn: document.getElementById('btn-gal-zoom-in'),
  btnGalZoomOut: document.getElementById('btn-gal-zoom-out'),
  btnGalPlay: document.getElementById('btn-gal-play'),
  btnGalPostcard: document.getElementById('btn-gal-postcard'),
  galleryList: document.getElementById('gallery-list'),

  // Studio
  btnStuBack: document.getElementById('btn-stu-back'),
  btnStuGallery: document.getElementById('btn-stu-gallery'),
  stuFile: document.getElementById('stu-file'),
  stuSize: document.getElementById('stu-size'),
  btnStuInvert: document.getElementById('btn-stu-invert'),
  btnStuClear: document.getElementById('btn-stu-clear'),
  btnStuPreset: document.getElementById('btn-stu-preset'),
  stuThresholdRow: document.getElementById('stu-threshold-row'),
  stuThreshold: document.getElementById('stu-threshold'),
  stuGrid: document.getElementById('stu-grid'),
  stuTitle: document.getElementById('stu-title'),
  btnStuVerify: document.getElementById('btn-stu-verify'),
  stuStatus: document.getElementById('stu-status'),
  btnStuRepair: document.getElementById('btn-stu-repair'),
  btnStuPlay: document.getElementById('btn-stu-play'),
  btnStuSave: document.getElementById('btn-stu-save'),
  btnStuShare: document.getElementById('btn-stu-share'),
  btnStuExport: document.getElementById('btn-stu-export'),

  // Modals
  catalogModal: document.getElementById('catalog-modal'),
  btnCloseCatalog: document.getElementById('btn-close-catalog'),
  catalogList: document.getElementById('catalog-list'),
  postcardModal: document.getElementById('postcard-modal'),
  btnClosePostcard: document.getElementById('btn-close-postcard'),
  postcardCanvas: document.getElementById('postcard-canvas'),
  btnPostcardDownload: document.getElementById('btn-postcard-download'),
  btnPostcardCopy: document.getElementById('btn-postcard-copy'),
  btnPostcardNative: document.getElementById('btn-postcard-native'),
  helpModal: document.getElementById('help-modal'),
  btnCloseHelp: document.getElementById('btn-close-help'),
};

function initWorker() {
  if (state.worker) return;
  const worker = new Worker('./worker.js?v=7', { type: 'module' });
  worker.onmessage = ({ data }) => {
    const pending = state.pendingRequests.get(data?.requestId);
    if (!pending) return;
    state.pendingRequests.delete(data.requestId);
    if (data.error) pending.reject(new Error(data.error));
    else pending.resolve(data);
  };
  state.worker = worker;
}

function callWorker(payload) {
  initWorker();
  const requestId = ++state.workerSeq;
  return new Promise((resolve, reject) => {
    state.pendingRequests.set(requestId, { resolve, reject });
    state.worker.postMessage({ ...payload, requestId });
  });
}

function loadPersistedState() {
  try {
    const s = JSON.parse(localStorage.getItem(STORY_KEY) || 'null');
    if (s) state.storyProgress = { unlockedChapter: s.unlockedChapter || 1, solvedChapters: s.solvedChapters || {}, discoveredBeacons: s.discoveredBeacons || [] };
  } catch { /* ignore */ }
  try {
    const g = JSON.parse(localStorage.getItem(GALLERY_KEY) || 'null');
    if (g) state.galleryProgress = { unlocked: g.unlocked || {}, streak: g.streak || 0, lastDailyDate: g.lastDailyDate || '' };
  } catch { /* ignore */ }
  try {
    const c = JSON.parse(localStorage.getItem(CUSTOM_KEY) || 'null');
    if (Array.isArray(c)) state.customPuzzles = c;
  } catch { /* ignore */ }
}

function saveStoryProgress() { try { localStorage.setItem(STORY_KEY, JSON.stringify(state.storyProgress)); } catch { /* ignore */ } }
function saveGalleryProgress() { try { localStorage.setItem(GALLERY_KEY, JSON.stringify(state.galleryProgress)); } catch { /* ignore */ } }
function saveCustomPuzzles() { try { localStorage.setItem(CUSTOM_KEY, JSON.stringify(state.customPuzzles)); } catch { /* ignore */ } }

function difficultyTierLabel(puzzle) {
  if (puzzle.width <= 5) return 'Gentle';
  if (puzzle.width <= 10) return 'Curious';
  return 'Architect';
}

function switchScene(sceneName) {
  state.scene = sceneName;
  els.body.dataset.scene = sceneName;
  els.sceneMenu.hidden = sceneName !== 'menu';
  els.sceneLobby.hidden = sceneName !== 'lobby';
  els.scenePlay.hidden = sceneName !== 'play';
  els.sceneGallery.hidden = sceneName !== 'gallery';
  els.sceneStudio.hidden = sceneName !== 'studio';

  stopMenuLoop();
  stopCityLoop();
  stopGalleryLoop();

  if (sceneName === 'menu') startMenuLoop();
  else if (sceneName === 'gallery') initGalleryScene();
  else if (sceneName === 'studio') initStudioScene();
}

function startMenuLoop() {
  if (state.menuRaf) return;
  const tick = (now) => {
    if (state.scene !== 'menu') return;
    renderMenuSanctuary(els.menuCanvas, now * 0.001);
    state.menuRaf = requestAnimationFrame(tick);
  };
  state.menuRaf = requestAnimationFrame(tick);
}
function stopMenuLoop() { if (state.menuRaf) { cancelAnimationFrame(state.menuRaf); state.menuRaf = 0; } }

function showPlaySubstage(stage) {
  els.boardStage.hidden = stage !== 'board';
  els.cityStage.hidden = stage !== 'city';
  els.qrStage.hidden = stage !== 'qr';
  if (stage !== 'city') stopCityLoop();
}

function computeCellSize(puzzle) {
  const vw = Math.min(window.innerWidth || 1024, 960);
  const vh = window.innerHeight || 800;
  const maxClueCols = Math.max(...puzzle.rowClues.map((c) => c.length));
  const clueReserve = Math.max(46, maxClueCols * 14 + 18);
  const availW = vw - 56 - clueReserve;
  const availH = vh - 265;
  const raw = Math.floor(Math.min(availW / puzzle.width, availH / puzzle.height));
  const minPx = puzzle.width >= 30 ? 11 : puzzle.width >= 20 ? 14 : puzzle.width >= 15 ? 18 : 24;
  const maxPx = puzzle.width <= 5 ? 52 : puzzle.width <= 10 ? 36 : puzzle.width <= 15 ? 26 : 18;
  return Math.max(minPx, Math.min(maxPx, raw));
}

function applyCellSize() {
  if (!state.puzzle) return;
  const px = computeCellSize(state.puzzle);
  els.nonogramMatrix.style.setProperty('--cols', String(state.puzzle.width));
  els.nonogramMatrix.style.setProperty('--rows', String(state.puzzle.height));
  els.nonogramMatrix.style.setProperty('--cell', `${px}px`);
}

function closeCapsuleExpand(shouldSync = true) {
  state.eureka = null;
  state.visionData = null;
  if (state.dfaTimer) { clearInterval(state.dfaTimer); state.dfaTimer = null; }
  els.archCapsule.dataset.mode = 'idle';
  els.capsuleExpand.hidden = true;
  els.expandEureka.hidden = true;
  els.expandVision.hidden = true;
  if (shouldSync && state.puzzle && els.rowClues.children.length === state.puzzle.height) syncBoardUI();
}

function updateChapterIslandDots() {
  els.islandNav.querySelectorAll('.island-dot').forEach((dot) => {
    const ch = Number(dot.dataset.ch);
    dot.classList.toggle('is-active', state.mode === 'story' && state.puzzle?.chapter === ch);
    dot.disabled = !state.isPreview && ch > state.storyProgress.unlockedChapter;
  });
}

function loadPuzzle(puzzle, options = {}) {
  state.puzzle = puzzle;
  state.mode = options.mode || 'story';
  state.isPreview = Boolean(options.isPreview);
  state.undoStack = [];
  state.locked = options.locked || puzzle.locked || null;
  state.activeRow = -1;
  state.activeCol = -1;
  state.startTimeMs = Date.now();
  state.elapsedSec = 0;
  state.hintsUsed = 0;
  state.solverUsed = false;
  state.playerTimeline = [];
  closeReplay();
  closeCapsuleExpand(false);
  showPlaySubstage('board');

  els.body.dataset.theme = puzzle.paletteKey || (puzzle.width <= 5 ? 'ch1' : puzzle.width <= 10 ? 'ch2' : 'ch3');
  if (options.prefillGrid) state.grid = new Int8Array(options.prefillGrid);
  else if (puzzle.prefilled) state.grid = new Int8Array(puzzle.prefilled);
  else state.grid = new Int8Array(puzzle.width * puzzle.height);
  state.completed = false;

  els.islandNav.hidden = state.mode !== 'story';
  els.btnPlayCatalog.hidden = state.mode !== 'free';
  els.presenceStrip.hidden = state.mode !== 'coop';
  els.toolSuggest.hidden = state.mode !== 'coop';

  if (state.mode === 'story') {
    els.capsuleChapter.textContent = `Chapter ${puzzle.chapterRoman}`;
    els.capsuleName.textContent = puzzle.chapterName || puzzle.title;
    updateChapterIslandDots();
  } else if (state.mode === 'coop') {
    els.capsuleChapter.textContent = `Room ${state.room?.code || ''} · ${state.room?.coopMode === 'hidden-clues' ? 'Hidden Clues' : 'Shared'}`;
    els.capsuleName.textContent = puzzle.title;
  } else if (state.mode === 'daily') {
    els.capsuleChapter.textContent = `Daily · ${difficultyTierLabel(puzzle)}`;
    els.capsuleName.textContent = puzzle.title;
  } else if (state.mode === 'judge') {
    els.capsuleChapter.textContent = 'Judge Demo';
    els.capsuleName.textContent = puzzle.title;
  } else {
    els.capsuleChapter.textContent = `${state.mode === 'custom' ? 'Studio' : 'Free Play'} · ${difficultyTierLabel(puzzle)}`;
    els.capsuleName.textContent = puzzle.title;
  }

  els.cornerMeta.textContent = `${puzzle.width}×${puzzle.height}`;
  els.stageWhisper.textContent = options.whisper || puzzle.subtitle || '';
  els.awakeningBar.hidden = true;

  applyCellSize();
  renderBoardStructure();
  const initStatus = getLineCompletionStatus(puzzle, state.grid);
  state.prevRowsDone = initStatus.rowsDone;
  state.prevColsDone = initStatus.colsDone;
  syncBoardUI();
}

function renderBoardStructure() {
  const { width, height, rowClues, colClues } = state.puzzle;
  const me = state.mode === 'coop' && state.room ? state.room.players.find((p) => p.id === state.playerId) : null;
  const hideCols = state.mode === 'coop' && state.room?.coopMode === 'hidden-clues' && me && me.slot % 2 === 0;
  const hideRows = state.mode === 'coop' && state.room?.coopMode === 'hidden-clues' && me && me.slot % 2 === 1;

  els.colClues.innerHTML = '';
  for (let c = 0; c < width; c++) {
    const colEl = document.createElement('div');
    colEl.className = 'col-clue';
    if (hideCols) colEl.classList.add('clue-hidden-mask');
    colEl.dataset.col = String(c);
    for (const n of colClues[c]) {
      const span = document.createElement('span');
      span.textContent = hideCols ? '?' : String(n);
      colEl.appendChild(span);
    }
    if (!hideCols) colEl.addEventListener('click', () => openLogicLens('col', c));
    els.colClues.appendChild(colEl);
  }

  els.rowClues.innerHTML = '';
  for (let r = 0; r < height; r++) {
    const rowEl = document.createElement('div');
    rowEl.className = 'row-clue';
    if (hideRows) rowEl.classList.add('clue-hidden-mask');
    rowEl.dataset.row = String(r);
    for (const n of rowClues[r]) {
      const span = document.createElement('span');
      span.textContent = hideRows ? '?' : String(n);
      rowEl.appendChild(span);
    }
    if (!hideRows) rowEl.addEventListener('click', () => openLogicLens('row', r));
    els.rowClues.appendChild(rowEl);
  }

  els.gridCells.innerHTML = '';
  const frag = document.createDocumentFragment();
  for (let r = 0; r < height; r++) {
    for (let c = 0; c < width; c++) {
      const idx = r * width + c;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'cell';
      btn.dataset.index = String(idx);
      btn.dataset.row = String(r);
      btn.dataset.col = String(c);
      btn.setAttribute('role', 'gridcell');
      btn.setAttribute('aria-label', `Row ${r + 1}, Column ${c + 1}`);
      if (state.locked && state.locked[idx]) btn.classList.add('is-locked');
      if ((c + 1) % 5 === 0 && c + 1 < width) btn.classList.add('is-major-right');
      if ((r + 1) % 5 === 0 && r + 1 < height) btn.classList.add('is-major-bottom');
      if (c === width - 1) btn.classList.add('is-last-col');
      if (r === height - 1) btn.classList.add('is-last-row');
      frag.appendChild(btn);
    }
  }
  els.gridCells.appendChild(frag);
}

function syncBoardUI(playLineSound = false) {
  const { width, height } = state.puzzle;
  const cells = els.gridCells.children;
  const hintSet = new Set();
  if (state.eureka && state.eurekaLevel === 3 && Array.isArray(state.eureka.cells)) {
    for (const h of state.eureka.cells) hintSet.add(h.r * width + h.c);
  }

  const peerCursors = new Map();
  const suggestions = state.mode === 'coop' && state.room ? state.room.suggestions || {} : {};
  const playerMap = new Map();
  if (state.mode === 'coop' && state.room) {
    for (const p of state.room.players) {
      playerMap.set(p.id, p);
      if (p.connected && p.id !== state.playerId && p.cursor) {
        peerCursors.set(p.cursor.r * width + p.cursor.c, p);
      }
    }
  }

  for (let i = 0; i < cells.length; i++) {
    const v = state.grid[i];
    const cell = cells[i];
    cell.classList.toggle('is-filled', v === FILLED);
    cell.classList.toggle('is-empty', v === EMPTY);
    cell.classList.toggle('is-hint-target', hintSet.has(i));

    const r = Math.floor(i / width);
    const c = i % width;
    const sug = suggestions[`${r},${c}`];
    cell.classList.toggle('is-suggested', Boolean(sug));

    const peer = peerCursors.get(i);
    cell.classList.toggle('is-peer-cursor', Boolean(peer));
    if (peer) cell.style.setProperty('--peer-color', peer.color);
    else cell.style.removeProperty('--peer-color');

    if (state.mode === 'coop' && state.room) {
      const ownerId = state.room.owners[i];
      const owner = ownerId ? playerMap.get(ownerId) : null;
      if (v === FILLED && owner) cell.style.boxShadow = `inset 0 -3px 0 ${owner.color}`;
      else if (!sug && !hintSet.has(i)) cell.style.boxShadow = '';
    }
  }

  const { rowsDone, colsDone } = getLineCompletionStatus(state.puzzle, state.grid);
  let newlyCompleted = false;
  for (let r = 0; r < height; r++) {
    if (rowsDone[r] && !state.prevRowsDone[r]) newlyCompleted = true;
    const el = els.rowClues.children[r];
    if (!el) continue;
    el.classList.toggle('is-done', rowsDone[r]);
    el.classList.toggle('is-active', r === state.activeRow);
    el.classList.toggle('is-hinted', Boolean((state.eureka && state.eureka.kind === 'row' && state.eureka.index === r) || (state.visionData && state.visionData.kind === 'row' && state.visionData.index === r)));
  }
  for (let c = 0; c < width; c++) {
    if (colsDone[c] && !state.prevColsDone[c]) newlyCompleted = true;
    const el = els.colClues.children[c];
    if (!el) continue;
    el.classList.toggle('is-done', colsDone[c]);
    el.classList.toggle('is-active', c === state.activeCol);
    el.classList.toggle('is-hinted', Boolean((state.eureka && state.eureka.kind === 'col' && state.eureka.index === c) || (state.visionData && state.visionData.kind === 'col' && state.visionData.index === c)));
  }
  state.prevRowsDone = rowsDone;
  state.prevColsDone = colsDone;
  if (playLineSound && newlyCompleted) audio.playLineComplete();
  els.btnUndo.disabled = state.undoStack.length === 0 || state.mode === 'coop';
}

function recordGalleryUnlock() {
  if (state.isPreview || state.mode === 'judge') return;
  const id = state.puzzle.id;
  state.galleryProgress.unlocked[id] = {
    id, title: state.puzzle.title, date: new Date().toISOString().slice(0, 10), bestSec: state.elapsedSec,
  };
  if (state.mode === 'daily' || state.mode === 'coop') {
    const today = getDailyPuzzle().dateKey;
    if (state.galleryProgress.lastDailyDate !== today) {
      state.galleryProgress.streak = (state.galleryProgress.streak || 0) + 1;
      state.galleryProgress.lastDailyDate = today;
    }
    if (isRealtimeBackendHost()) {
      apiJson('/api/complete', 'POST', {
        dateKey: today,
        elapsedSec: state.elapsedSec,
        solvedBySolver: state.solverUsed,
        playerName: els.lobbyPlayerName.value || 'Architect',
      }).catch(() => {});
    }
  }
  saveGalleryProgress();
}

function updateCompletionState(triggerTransition = true) {
  if (state.completed) return;
  if (!isBoardSolved(state.puzzle, state.grid)) return;
  state.completed = true;
  state.elapsedSec = Math.max(1, Math.round((Date.now() - state.startTimeMs) / 1000));
  closeCapsuleExpand(false);
  recordGalleryUnlock();

  const statsHtml = [
    `<span>Time: ${state.elapsedSec}s</span>`,
    `<span>Actions: ${state.playerTimeline.length}</span>`,
    `<span>Hints: ${state.hintsUsed}</span>`,
    `<span>Hardest: ${findMostChallengingClue(state.puzzle)}</span>`,
  ];
  if (state.mode === 'coop' && state.room) {
    const contribs = state.room.players.map((p) => `${p.name}: ${p.contributions}`).join(' · ');
    statsHtml.push(`<span>Team: ${contribs}</span>`);
  }
  els.completionStatsRow.innerHTML = statsHtml.join('');

  if (state.mode === 'judge') {
    audio.playUnlock();
    els.awakeningQuote.textContent = 'Logic verified. Ready to see this grid rise into 3D architecture?';
    els.btnAwakeningNext.textContent = 'Transform to 3D City →';
    els.btnAwakeningNext.hidden = false;
    els.btnAwakeningReplay.hidden = true;
    els.awakeningBar.hidden = false;
    return;
  }

  if (state.mode === 'story') {
    if (!state.isPreview) {
      state.storyProgress.solvedChapters[state.puzzle.id] = true;
      if (state.puzzle.chapter === 1 && state.storyProgress.unlockedChapter < 2) state.storyProgress.unlockedChapter = 2;
      saveStoryProgress();
      updateChapterIslandDots();
    }
    if (state.puzzle.chapter === 1) {
      if (triggerTransition) audio.playUnlock();
      els.awakeningQuote.textContent = state.puzzle.completionQuote;
      els.btnAwakeningNext.textContent = 'Enter Chapter II: The Lost City →';
      els.btnAwakeningNext.hidden = false;
      els.btnAwakeningReplay.hidden = true;
      els.awakeningBar.hidden = false;
      return;
    }
    if (state.puzzle.chapter === 2 && triggerTransition) { launch2Dto3DCity(state.puzzle, state.grid, true); return; }
    if (state.puzzle.chapter === 3) { if (triggerTransition) audio.playUnlock(); launchQrReveal(state.puzzle); return; }
  }

  if (triggerTransition) audio.playUnlock();
  els.awakeningQuote.textContent = state.mode === 'coop'
    ? `Collective Victory — “${state.puzzle.title}” solved together!`
    : `“${state.puzzle.title}” — Added to your Architecture Gallery.`;
  els.btnAwakeningNext.hidden = true;
  els.btnAwakeningReplay.hidden = state.mode !== 'free' && state.mode !== 'coop';
  els.awakeningBar.hidden = false;
}

/* ===== MULTIPLAYER LOBBY & REALTIME ROOM SYNC ===== */
function renderRoomLobbyUI() {
  const room = state.room;
  if (!room) {
    els.lobbyRoomStatus.textContent = 'CREATE OR JOIN A ROOM';
    els.lobbyRoomCode.textContent = '— — — —';
    els.btnLobbyInvite.hidden = true;
    els.btnLobbyReady.hidden = true;
    els.btnLobbyStart.hidden = true;
    els.btnLobbyLeave.hidden = true;
    els.lobbyPlayerSlots.innerHTML = `<p class="lobby-empty-note">Select player count &amp; mechanic on the left, then click <strong>Create Room</strong> or join a friend’s code.</p>`;
    return;
  }

  els.lobbyRoomStatus.textContent = `ROOM ${room.code} · ${room.coopMode === 'hidden-clues' ? 'HIDDEN CLUES' : 'SHARED CANVAS'} · ${room.players.filter((p) => p.connected).length}/${room.maxPlayers} PLAYERS`;
  els.lobbyRoomCode.textContent = room.code;
  els.btnLobbyInvite.hidden = false;
  els.btnLobbyLeave.hidden = false;

  const me = room.players.find((p) => p.id === state.playerId);
  const isHost = room.hostId === state.playerId;
  els.btnLobbyReady.hidden = !me;
  if (me) els.btnLobbyReady.textContent = me.ready ? 'Ready ✓' : 'Mark Ready';
  els.btnLobbyStart.hidden = !isHost;

  els.lobbyPlayerSlots.innerHTML = '';
  for (let i = 0; i < room.maxPlayers; i++) {
    const p = room.players.find((x) => x.slot === i && x.connected);
    const row = document.createElement('div');
    row.className = 'player-slot-row';
    if (p) {
      row.innerHTML = `
        <div class="player-ident">
          <span class="player-swatch" style="background:${p.color}"></span>
          <span>${p.name} ${room.hostId === p.id ? '(Host)' : ''} ${p.id === state.playerId ? '· You' : ''}</span>
        </div>
        <span class="ready-badge ${p.ready ? 'is-ready' : ''}">${p.ready ? 'READY' : 'WAITING'}</span>
      `;
    } else {
      row.innerHTML = `<div class="player-ident" style="color:var(--muted)">Slot ${i + 1} · Waiting for invite…</div><span class="ready-badge">OPEN</span>`;
    }
    els.lobbyPlayerSlots.appendChild(row);
  }
}

function handleRoomUpdate(room) {
  state.room = room;
  renderRoomLobbyUI();

  if (room.status === 'playing' || room.status === 'completed') {
    if (state.scene !== 'play' || state.mode !== 'coop') {
      switchScene('play');
      const fullPuzzle = {
        ...room.puzzle,
        difficulty: difficultyTierLabel(room.puzzle),
        subtitle: room.coopMode === 'hidden-clues'
          ? 'Hidden Clues Co-op: Coordinate row & column clues with your team.'
          : 'Shared Canvas Co-op: Real-time synchronized grid.',
      };
      loadPuzzle(fullPuzzle, { mode: 'coop' });
    }
    state.grid = Int8Array.from(room.grid);
    els.presenceStrip.innerHTML = room.players
      .filter((p) => p.connected)
      .map((p) => `<span class="presence-chip" style="background:${p.color}" title="${p.name} (${p.contributions})">${p.symbol}</span>`)
      .join('');
    syncBoardUI(false);
    if (room.status === 'completed' && !state.completed) {
      updateCompletionState(true);
    }
  }
}

function subscribeToRoom(code) {
  if (state.roomSub) state.roomSub.stop();
  state.roomSub = new RoomSubscription(code, handleRoomUpdate);
  state.roomSub.start();
}

async function createMultiplayerRoom() {
  els.lobbyFeedback.textContent = 'Creating room…';
  try {
    const puzzle = state.lobbyPuzzleChoice === 'quick' ? PUZZLES[0] : getDailyPuzzle().puzzle;
    const res = await apiJson('/api/room/create', 'POST', {
      playerId: state.playerId,
      playerName: (els.lobbyPlayerName.value || 'Architect').trim(),
      maxPlayers: state.lobbyMaxPlayers,
      coopMode: state.lobbyCoopMode,
      puzzle,
      dateKey: getDailyPuzzle().dateKey,
    });
    state.playerId = res.playerId;
    els.lobbyFeedback.textContent = `Room ${res.room.code} created! Share the code or invite link.`;
    subscribeToRoom(res.room.code);
    handleRoomUpdate(res.room);
  } catch (err) {
    els.lobbyFeedback.textContent = `Multiplayer server unavailable (${err.message}). Playing Solo works anytime!`;
  }
}

async function joinMultiplayerRoom(codeInput) {
  const code = String(codeInput || '').trim().toUpperCase();
  if (!code) { els.lobbyFeedback.textContent = 'Enter a room code first.'; return; }
  els.lobbyFeedback.textContent = `Joining ${code}…`;
  try {
    const res = await apiJson('/api/room/join', 'POST', {
      code,
      playerId: state.playerId,
      playerName: (els.lobbyPlayerName.value || 'Guest').trim(),
    });
    state.playerId = res.playerId;
    els.lobbyFeedback.textContent = res.reconnected ? `Reconnected to ${code}.` : `Joined ${code}.`;
    subscribeToRoom(res.room.code);
    handleRoomUpdate(res.room);
  } catch (err) {
    els.lobbyFeedback.textContent = err.message;
  }
}

async function sendRoomAction(action, r, c, value = 0) {
  if (!state.room) return;
  const opId = `${state.playerId}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  try {
    const res = await apiJson('/api/room/action', 'POST', {
      code: state.room.code,
      playerId: state.playerId,
      opId,
      action,
      r,
      c,
      value,
    });
    if (res.room) handleRoomUpdate(res.room);
  } catch (err) {
    els.stageWhisper.textContent = `Sync notice: ${err.message}`;
  }
}

/* ===== LOGIC LENS & EUREKA ===== */
async function openLogicLens(kind, index) {
  const { width, height, rowClues, colClues } = state.puzzle;
  const len = kind === 'row' ? width : height;
  const clue = kind === 'row' ? rowClues[index] : colClues[index];
  const line = new Array(len);
  for (let i = 0; i < len; i++) line[i] = kind === 'row' ? state.grid[index * width + i] : state.grid[i * width + index];
  try {
    const res = await callWorker({ type: 'vision', line, len, clue });
    state.visionData = { ...res.vision, kind, index };
    state.visionStep = 0;
    els.archCapsule.dataset.mode = 'expanded';
    els.capsuleExpand.hidden = false;
    els.expandEureka.hidden = true;
    els.expandVision.hidden = false;
    const label = kind === 'row' ? `Row ${index + 1}` : `Column ${index + 1}`;
    const clueText = clue.length === 1 && clue[0] === 0 ? '0' : clue.join(' ');
    els.visionTitle.textContent = `Logic Lens · ${label} [${clueText}]`;
    renderLogicLensBody();
    syncBoardUI();
  } catch (err) { els.stageWhisper.textContent = `Logic Lens error: ${err.message}`; }
}

function renderLogicLensBody() {
  const v = state.visionData;
  if (!v) return;
  if (!v.feasible) {
    els.visionSummary.textContent = 'Contradiction: 0 valid arrangements match the current marks.';
    els.visionMetrics.innerHTML = ''; els.visionStrips.innerHTML = ''; els.visionAdvanced.hidden = true; return;
  }
  els.visionSummary.textContent = `${v.compatibleCount} compatible arrangement${v.compatibleCount === 1 ? '' : 's'} remain (${v.excludedCount} excluded).`;
  els.visionMetrics.innerHTML = `<span>Forced Filled: ${v.forcedFilled.length}</span><span>Forced Empty: ${v.forcedEmpty.length}</span><span>Uncertain: ${v.uncertain.length}</span>`;
  els.visionStrips.innerHTML = '';
  const makeStrip = (tag, arr, showForcedEmpty = false) => {
    const row = document.createElement('div'); row.className = 'vision-row';
    const t = document.createElement('span'); t.className = 'vision-tag'; t.textContent = tag; row.appendChild(t);
    for (let i = 0; i < arr.length; i++) {
      const box = document.createElement('span'); box.className = 'vision-cell';
      if (arr[i] === FILLED) box.classList.add('is-filled');
      else if (showForcedEmpty && arr[i] === EMPTY) box.classList.add('is-forced-empty');
      row.appendChild(box);
    }
    els.visionStrips.appendChild(row);
  };
  makeStrip('Forced', v.forced, true);
  (v.samples || []).slice(0, 3).forEach((s, idx) => makeStrip(`Path ${idx + 1}`, s, false));
  const isAdv = state.visionMode === 'advanced';
  els.visionAdvanced.hidden = !isAdv;
  els.btnLensBeginner.classList.toggle('is-active', !isAdv);
  els.btnLensAdvanced.classList.toggle('is-active', isAdv);
  if (isAdv) {
    els.dfaRegex.textContent = `Regular Constraint: ${v.regex}`;
    els.dfaStepLabel.textContent = `Cell ${state.visionStep}/${v.len}`;
    els.dfaSvgWrap.innerHTML = buildAutomataSvgHtml(v, state.visionStep);
    const f = (v.forwardStates[state.visionStep] || []).map((q) => `q${q}`).join(', ') || '∅';
    const b = (v.backwardStates[state.visionStep] || []).map((q) => `q${q}`).join(', ') || '∅';
    const both = (v.feasibleStates[state.visionStep] || []).map((q) => `q${q}`).join(', ') || '∅';
    els.dfaDpInfo.textContent = `Forward F=${f} | Backward B=${b} | Intersection F∩B={${both}}`;
  }
}

async function triggerEureka() {
  if (state.completed) return;
  try {
    const res = await callWorker({ type: 'eureka', puzzle: state.puzzle, grid: Array.from(state.grid) });
    const e = res.eureka;
    if (!e || e.status === 'none') { els.stageWhisper.textContent = 'No remaining deductions found.'; return; }
    audio.playEureka();
    state.hintsUsed++;
    state.eureka = e;
    state.eurekaLevel = 1;
    els.archCapsule.dataset.mode = 'expanded';
    els.capsuleExpand.hidden = false;
    els.expandVision.hidden = true;
    els.expandEureka.hidden = false;
    renderEurekaExpand();
  } catch (err) { els.stageWhisper.textContent = `Eureka error: ${err.message}`; }
}

function renderEurekaExpand() {
  const e = state.eureka;
  if (!e) return;
  if (e.status === 'contradiction') {
    els.eurekaStageLabel.textContent = 'Conflict Detected';
    els.eurekaCopy.textContent = e.discover;
    els.btnEurekaNext.hidden = true; els.btnEurekaApply.hidden = true; syncBoardUI(); return;
  }
  if (state.eurekaLevel === 1) {
    els.eurekaStageLabel.textContent = 'Eureka Light · Level 1 — Discover';
    els.eurekaCopy.textContent = e.discover;
    els.btnEurekaNext.textContent = 'Explain Logic (Level 2)'; els.btnEurekaNext.hidden = false; els.btnEurekaApply.hidden = true;
  } else if (state.eurekaLevel === 2) {
    els.eurekaStageLabel.textContent = 'Eureka Light · Level 2 — Understand';
    els.eurekaCopy.textContent = e.understand;
    els.btnEurekaNext.textContent = 'Highlight Cells (Level 3)'; els.btnEurekaNext.hidden = false; els.btnEurekaApply.hidden = true;
  } else {
    els.eurekaStageLabel.textContent = 'Eureka Light · Level 3 — Reveal';
    els.eurekaCopy.textContent = e.reveal;
    els.btnEurekaNext.hidden = true; els.btnEurekaApply.hidden = false;
  }
  syncBoardUI();
}

function applyEurekaCells() {
  if (!state.eureka || !Array.isArray(state.eureka.cells)) return;
  pushUndo(new Int8Array(state.grid));
  const { width } = state.puzzle;
  for (const item of state.eureka.cells) {
    if (state.locked && state.locked[item.r * width + item.c]) continue;
    state.grid[item.r * width + item.c] = item.value;
    if (state.mode === 'coop') sendRoomAction(item.value === FILLED ? 'fill' : 'cross', item.r, item.c);
  }
  audio.playFill();
  closeCapsuleExpand();
  syncBoardUI(true);
  updateCompletionState(true);
}

/* ===== REPLAY, 60S JUDGE, 3D CITY, QR, GALLERY, STUDIO ===== */
async function openReasoningReplay() {
  els.awakeningBar.hidden = true; els.replayBar.hidden = false;
  const res = await callWorker({ type: 'trace', puzzle: state.puzzle });
  state.replaySteps = res.trace?.steps || [];
  applyReplayStep(0);
}
function closeReplay() {
  if (state.replayTimer) { clearInterval(state.replayTimer); state.replayTimer = null; }
  els.replayBar.hidden = true; els.btnRepPlay.textContent = 'Play';
}
function applyReplayStep(targetIdx) {
  const steps = state.replaySteps;
  state.replayIndex = Math.max(0, Math.min(steps.length, targetIdx));
  const baseGrid = state.puzzle.prefilled ? new Int8Array(state.puzzle.prefilled) : new Int8Array(state.puzzle.width * state.puzzle.height);
  for (let s = 0; s < state.replayIndex; s++) {
    for (const c of steps[s].cells || []) baseGrid[c.r * state.puzzle.width + c.c] = c.value;
  }
  state.grid = baseGrid;
  const cur = steps[state.replayIndex - 1];
  els.replayCaption.textContent = cur ? `Step ${state.replayIndex}/${steps.length}: ${cur.label}` : `Initial state (0/${steps.length} steps).`;
  syncBoardUI();
}

function startJudgeJourneyStep(step) {
  state.judgeStep = step;
  els.judgeBar.hidden = false;
  if (step === 2) {
    switchScene('play');
    const ch1 = STORY_CHAPTERS[0];
    const pre = new Int8Array(ch1.width * ch1.height);
    for (let r = 0; r < ch1.height; r++) for (let c = 0; c < ch1.width; c++) pre[r * ch1.width + c] = ch1.art[r][c] === '#' ? FILLED : EMPTY;
    pre[2 * ch1.width + 1] = UNKNOWN; pre[2 * ch1.width + 3] = UNKNOWN;
    loadPuzzle(ch1, { mode: 'judge', isPreview: true, prefillGrid: pre, whisper: 'Judge Demo (23/25 pre-filled): Fill the 2 remaining cells in Row 3.' });
    openLogicLens('row', 2);
    els.judgeStepTag.textContent = 'Judge Demo · 2/5';
    els.judgeStepText.textContent = 'Logic Lens proves Row 3 [2 2] forces those 2 cells.';
    els.btnJudgeNext.textContent = 'Next: 2D-to-3D City →';
    return;
  }
  if (step === 3) {
    switchScene('play');
    const ch2 = STORY_CHAPTERS[1];
    const solved = new Int8Array(ch2.width * ch2.height);
    for (let r = 0; r < ch2.height; r++) for (let c = 0; c < ch2.width; c++) solved[r * ch2.width + c] = ch2.art[r][c] === '#' ? FILLED : EMPTY;
    loadPuzzle(ch2, { mode: 'story', isPreview: true, prefillGrid: solved });
    state.completed = true;
    launch2Dto3DCity(ch2, solved, true);
    els.judgeStepTag.textContent = 'Judge Demo · 3/5';
    els.judgeStepText.textContent = 'Solved 2D matrix extrudes into a rotatable 3D city.';
    els.btnJudgeNext.textContent = 'Next: QR & Archive →';
    return;
  }
  if (step === 4) {
    switchScene('play');
    const ch3 = STORY_CHAPTERS[2];
    loadPuzzle(ch3, { mode: 'story', isPreview: true });
    launchQrReveal(ch3);
    els.judgeStepTag.textContent = 'Judge Demo · 4/5';
    els.judgeStepText.textContent = 'Version 4 QR Code reveals The Hidden Archive (cipher 374).';
    els.btnJudgeNext.textContent = 'Next: Gallery →';
    return;
  }
  els.judgeBar.hidden = true;
  switchScene('gallery');
}

function launch2Dto3DCity(puzzle, grid, animateFrom2D = true) {
  showPlaySubstage('city'); audio.playCityRise();
  if (!state.cityRenderer) state.cityRenderer = new IsoCityRenderer(els.cityCanvas);
  state.cityRenderer.setCityData(puzzle, grid, puzzle.beacons || []);
  state.cityRenderer.discoveredBeacons = new Set(state.storyProgress.discoveredBeacons);
  updateCipherSlotsUI();
  if (animateFrom2D) {
    state.cityRenderer.tilt = 0; state.cityRenderer.extrude = 0; state.cityRenderer.yaw = 0; state.cityRenderer.zoom = 1;
    state.cityAnimating = true; state.cityAnimStart = performance.now();
  } else {
    state.cityRenderer.tilt = 1; state.cityRenderer.extrude = 1; state.cityRenderer.yaw = Math.PI * 0.25; state.cityRenderer.zoom = 1;
    state.cityAnimating = false;
  }
  startCityLoop();
}
function startCityLoop() {
  stopCityLoop();
  const loop = (now) => {
    if (els.cityStage.hidden || !state.cityRenderer) return;
    if (state.cityAnimating) {
      const elapsed = (now - state.cityAnimStart) / 1000;
      const easeOut = (t) => 1 - Math.pow(1 - t, 3);
      state.cityRenderer.tilt = easeOut(Math.max(0, Math.min(1, (elapsed - 0.3) / 1.3)));
      state.cityRenderer.extrude = easeOut(Math.max(0, Math.min(1, (elapsed - 1.3) / 1.7)));
      state.cityRenderer.yaw = (Math.PI * 0.25) * state.cityRenderer.tilt;
      if (elapsed > 3.2) state.cityAnimating = false;
    }
    state.cityRenderer.render(now * 0.001);
    state.cityRaf = requestAnimationFrame(loop);
  };
  state.cityRaf = requestAnimationFrame(loop);
}
function stopCityLoop() { if (state.cityRaf) { cancelAnimationFrame(state.cityRaf); state.cityRaf = 0; } }

function updateCipherSlotsUI() {
  const beacons = STORY_CHAPTERS[1].beacons || [];
  const foundSet = new Set(state.storyProgress.discoveredBeacons);
  const slots = [els.slot1, els.slot2, els.slot3];
  let foundCount = 0;
  beacons.forEach((b, i) => {
    if (foundSet.has(b.id)) foundCount++;
    slots[i].textContent = foundSet.has(b.id) ? String(b.elevation) : '·';
    slots[i].classList.toggle('is-found', foundSet.has(b.id));
  });
  els.cityInstruction.textContent = foundCount >= 3
    ? 'Skyline Cipher discovered: 3 · 7 · 4. The Hidden Archive awaits.'
    : `Drag to rotate the city. Click the glowing beacon towers (${foundCount}/3 discovered).`;
  els.btnCityContinue.hidden = !(foundCount >= 3 || state.isPreview);
  if (foundCount >= 3 && state.storyProgress.unlockedChapter < 3 && !state.isPreview) {
    state.storyProgress.unlockedChapter = 3; saveStoryProgress(); updateChapterIslandDots();
  }
}

function launchQrReveal(puzzle) {
  showPlaySubstage('qr');
  const qr = encodeQR(puzzle.qrUrl || ARCHIVE_PUBLIC_URL);
  const scale = 6; const qz = qr.quietZone; const total = (qr.size + qz * 2) * scale;
  els.qrCanvas.width = total; els.qrCanvas.height = total;
  const ctx = els.qrCanvas.getContext('2d');
  ctx.fillStyle = '#FFFFFF'; ctx.fillRect(0, 0, total, total);
  ctx.fillStyle = '#000000';
  for (let r = 0; r < qr.size; r++) for (let c = 0; c < qr.size; c++) if (qr.modules[r][c] === 1) ctx.fillRect((c + qz) * scale, (r + qz) * scale, scale, scale);
}

function getAllGalleryCatalog() { return [...STORY_CHAPTERS, ...PUZZLES, ...state.customPuzzles]; }
async function initGalleryScene() {
  const all = getAllGalleryCatalog();
  const unlockedCount = Object.keys(state.galleryProgress.unlocked).length;
  els.galHeading.textContent = 'The Architecture Gallery & Community City';
  els.galSummary.textContent = `${unlockedCount} / ${all.length} local worlds discovered · Daily Streak: ${state.galleryProgress.streak || 0}`;
  if (isRealtimeBackendHost()) {
    apiJson(`/api/community/city?date=${encodeURIComponent(getDailyPuzzle().dateKey)}`).then((d) => {
      if (d && typeof d.totalSolves === 'number') {
        els.galSummary.textContent = `${unlockedCount}/${all.length} local worlds · Community Daily Solves today: ${d.totalSolves}`;
      }
    }).catch(() => {});
  }
  if (!state.galRenderer) state.galRenderer = new IsoCityRenderer(els.galleryCanvas);
  if (!state.selectedArtifactId) state.selectedArtifactId = all[0].id;
  els.galleryList.innerHTML = '';
  for (const p of all) {
    const info = state.galleryProgress.unlocked[p.id];
    const btn = document.createElement('button'); btn.type = 'button'; btn.className = 'gal-item';
    if (p.id === state.selectedArtifactId) btn.classList.add('is-selected');
    btn.innerHTML = `<div class="gal-item-meta"><span>${p.width}×${p.height} · ${difficultyTierLabel(p)}</span><span>${info ? `Discovered ${info.date}` : 'Blueprint'}</span></div><strong>${p.title}</strong>`;
    btn.addEventListener('click', () => { state.selectedArtifactId = p.id; initGalleryScene(); });
    els.galleryList.appendChild(btn);
  }
  const sel = all.find((x) => x.id === state.selectedArtifactId) || all[0];
  const isUnlocked = Boolean(state.galleryProgress.unlocked[sel.id]);
  const grid = new Int8Array(sel.width * sel.height);
  for (let r = 0; r < sel.height; r++) for (let c = 0; c < sel.width; c++) grid[r * sel.width + c] = sel.art[r][c] === '#' ? FILLED : EMPTY;
  state.galRenderer.setPalette(isUnlocked ? { top: '#FAF7F1', left: '#1844B8', right: '#10308A', water: '#9EBDB9' } : { top: '#E8E4DC', left: '#C9C4BA', right: '#ABA59B', water: '#E4E0D8' });
  state.galRenderer.setCityData(sel, grid, sel.beacons || []);
  state.galRenderer.tilt = 1; state.galRenderer.extrude = isUnlocked ? 1 : 0.25;
  startGalleryLoop();
}
function startGalleryLoop() {
  stopGalleryLoop();
  const loop = (now) => { if (state.scene !== 'gallery' || !state.galRenderer) return; state.galRenderer.render(now * 0.001); state.galRaf = requestAnimationFrame(loop); };
  state.galRaf = requestAnimationFrame(loop);
}
function stopGalleryLoop() { if (state.galRaf) { cancelAnimationFrame(state.galRaf); state.galRaf = 0; } }

function initStudioScene() { if (!state.studioArt.length) resetStudioGrid(state.studioSize); else renderStudioGrid(); }
function resetStudioGrid(size, fillPreset = false) {
  state.studioSize = size; state.studioRepairArt = null; els.btnStuRepair.hidden = true;
  state.studioArt = Array.from({ length: size }, (_, r) => {
    let row = '';
    for (let c = 0; c < size; c++) row += (fillPreset && (r === 0 || r === size - 1 || c === 0 || c === size - 1 || (r >= 2 && r < size - 2 && c >= 2 && c < size - 2 && (r + c) % 2 === 0))) ? '#' : '.';
    return row;
  });
  renderStudioGrid();
}
function renderStudioGrid() {
  const n = state.studioSize; const px = Math.max(12, Math.min(28, Math.floor(320 / n)));
  els.stuGrid.style.gridTemplateColumns = `repeat(${n}, ${px}px)`; els.stuGrid.style.gridTemplateRows = `repeat(${n}, ${px}px)`;
  els.stuGrid.innerHTML = '';
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
    const cell = document.createElement('div'); cell.className = 'stu-cell';
    if (state.studioArt[r][c] === '#') cell.classList.add('is-on');
    cell.style.width = `${px}px`; cell.style.height = `${px}px`;
    cell.addEventListener('click', () => {
      const arr = state.studioArt[r].split(''); arr[c] = arr[c] === '#' ? '.' : '#'; state.studioArt[r] = arr.join('');
      state.studioRepairArt = null; els.btnStuRepair.hidden = true; renderStudioGrid();
    });
    els.stuGrid.appendChild(cell);
  }
}
function applyImageToStudio() {
  if (!state.studioImage) return;
  const n = state.studioSize; const off = document.createElement('canvas'); off.width = n; off.height = n;
  const ctx = off.getContext('2d'); ctx.drawImage(state.studioImage, 0, 0, n, n);
  const data = ctx.getImageData(0, 0, n, n).data; const thresh = Number(els.stuThreshold.value || 128);
  const art = [];
  for (let r = 0; r < n; r++) {
    let row = '';
    for (let c = 0; c < n; c++) { const i = (r * n + c) * 4; row += (0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]) < thresh ? '#' : '.'; }
    art.push(row);
  }
  state.studioArt = art; renderStudioGrid();
}
function buildStudioPuzzleObject() {
  const title = (els.stuTitle.value || 'Custom World').trim();
  const { width, height, rowClues, colClues } = computeCluesFromGrid(state.studioArt);
  return { id: `custom-${title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${width}`, title, category: 'custom', difficulty: width <= 5 ? 'Gentle' : width <= 10 ? 'Curious' : 'Architect', subtitle: 'Created in The Architect’s Studio.', art: state.studioArt.slice(), width, height, rowClues, colClues };
}

function openPostcardFor(puzzle, grid) {
  renderArchitecturalPostcard(els.postcardCanvas, { title: puzzle.title, dateKey: getDailyPuzzle().dateKey, tier: difficultyTierLabel(puzzle), elapsedSec: state.elapsedSec, hintsUsed: state.hintsUsed, puzzle, grid });
  els.btnPostcardNative.hidden = typeof navigator.share !== 'function';
  els.postcardModal.hidden = false;
}

function pushUndo(snapshot) { state.undoStack.push(snapshot); if (state.undoStack.length > 80) state.undoStack.shift(); }
function setTool(tool) {
  state.tool = tool;
  els.toolFill.classList.toggle('is-active', tool === 'fill');
  els.toolEmpty.classList.toggle('is-active', tool === 'empty');
  els.toolSuggest.classList.toggle('is-active', tool === 'suggest');
}

function renderCatalog() {
  const list = PUZZLES.filter((p) => state.catalogFilter === 'all' || p.category === state.catalogFilter);
  els.catalogList.innerHTML = '';
  for (const p of list) {
    const btn = document.createElement('button'); btn.type = 'button'; btn.className = 'catalog-item';
    btn.innerHTML = `<div class="catalog-item-top"><span>${p.width}×${p.height} · ${difficultyTierLabel(p)}</span><span>${p.category}</span></div><div class="catalog-item-title">${p.title}</div>`;
    btn.addEventListener('click', () => { els.catalogModal.hidden = true; switchScene('play'); loadPuzzle(p, { mode: 'free' }); });
    els.catalogList.appendChild(btn);
  }
}

function bindEvents() {
  els.btnOpenDaily.addEventListener('click', () => { const d = getDailyPuzzle(); switchScene('play'); loadPuzzle(d.puzzle, { mode: 'daily', whisper: `Daily Challenge · ${d.dateKey} UTC` }); });
  els.btnOpenLobby.addEventListener('click', () => { switchScene('lobby'); renderRoomLobbyUI(); });
  els.btnLobbyBack.addEventListener('click', () => switchScene('menu'));
  els.btnLobbySolo.addEventListener('click', () => { const d = getDailyPuzzle(); switchScene('play'); loadPuzzle(d.puzzle, { mode: 'daily' }); });
  els.btnBeginJourney.addEventListener('click', () => { switchScene('play'); loadPuzzle(STORY_CHAPTERS[0], { mode: 'story' }); });
  els.btnJudgeJourney.addEventListener('click', () => startJudgeJourneyStep(2));
  els.btnJudgeNext.addEventListener('click', () => startJudgeJourneyStep(state.judgeStep + 1));
  els.btnJudgeExit.addEventListener('click', () => { els.judgeBar.hidden = true; switchScene('menu'); });

  els.btnOpenCommunity.addEventListener('click', () => switchScene('gallery'));
  els.btnOpenGallery.addEventListener('click', () => switchScene('gallery'));
  els.btnPlayGallery.addEventListener('click', () => switchScene('gallery'));
  els.btnOpenStudio.addEventListener('click', () => switchScene('studio'));
  els.btnGalStudio.addEventListener('click', () => switchScene('studio'));
  els.btnStuGallery.addEventListener('click', () => switchScene('gallery'));
  els.btnGalBack.addEventListener('click', () => switchScene('menu'));
  els.btnStuBack.addEventListener('click', () => switchScene('menu'));
  els.btnOpenFreeplay.addEventListener('click', () => { renderCatalog(); els.catalogModal.hidden = false; });
  els.btnPlayCatalog.addEventListener('click', () => { renderCatalog(); els.catalogModal.hidden = false; });
  els.btnToMenu.addEventListener('click', () => { els.judgeBar.hidden = true; switchScene('menu'); });

  // Lobby events
  els.lobbyCountPills.querySelectorAll('.count-pill').forEach((btn) => {
    btn.addEventListener('click', () => {
      els.lobbyCountPills.querySelectorAll('.count-pill').forEach((b) => b.classList.remove('is-active'));
      btn.classList.add('is-active');
      state.lobbyMaxPlayers = Number(btn.dataset.count);
    });
  });
  els.lobbyMechanicPills.querySelectorAll('.count-pill').forEach((btn) => {
    btn.addEventListener('click', () => {
      els.lobbyMechanicPills.querySelectorAll('.count-pill').forEach((b) => b.classList.remove('is-active'));
      btn.classList.add('is-active');
      state.lobbyCoopMode = btn.dataset.coop || 'shared';
      els.lobbyMechanicNote.textContent = state.lobbyCoopMode === 'hidden-clues'
        ? 'Asymmetric Co-op: Half the team holds Row Clues while the other half holds Column Clues!'
        : 'All players see full clues and paint together with live cursors & suggestion marks.';
    });
  });
  els.lobbyPuzzlePills.querySelectorAll('.count-pill').forEach((btn) => {
    btn.addEventListener('click', () => {
      els.lobbyPuzzlePills.querySelectorAll('.count-pill').forEach((b) => b.classList.remove('is-active'));
      btn.classList.add('is-active');
      state.lobbyPuzzleChoice = btn.dataset.puz || 'daily';
    });
  });

  els.btnLobbyCreate.addEventListener('click', createMultiplayerRoom);
  els.btnLobbyJoin.addEventListener('click', () => joinMultiplayerRoom(els.lobbyJoinCode.value));
  els.btnLobbyInvite.addEventListener('click', async () => {
    if (!state.room) return;
    const url = `${location.origin}${location.pathname}?room=${state.room.code}`;
    try { await navigator.clipboard.writeText(url); els.lobbyFeedback.textContent = `Invite link copied: ${url}`; } catch { els.lobbyFeedback.textContent = url; }
  });
  els.btnLobbyReady.addEventListener('click', async () => {
    if (!state.room) return;
    const me = state.room.players.find((p) => p.id === state.playerId);
    const res = await apiJson('/api/room/ready', 'POST', { code: state.room.code, playerId: state.playerId, ready: !(me && me.ready) });
    if (res.room) handleRoomUpdate(res.room);
  });
  els.btnLobbyStart.addEventListener('click', async () => {
    if (!state.room) return;
    const res = await apiJson('/api/room/ready', 'POST', { code: state.room.code, playerId: state.playerId, forceStart: true });
    if (res.room) handleRoomUpdate(res.room);
  });
  els.btnLobbyLeave.addEventListener('click', async () => {
    if (!state.room) return;
    await apiJson('/api/room/leave', 'POST', { code: state.room.code, playerId: state.playerId }).catch(() => {});
    if (state.roomSub) { state.roomSub.stop(); state.roomSub = null; }
    state.room = null;
    renderRoomLobbyUI();
  });

  const toggleSound = () => {
    audio.toggleMute();
    els.btnMenuSound.textContent = audio.muted ? 'Sound: Off' : 'Sound: On';
    els.btnPlaySound.textContent = audio.muted ? 'Muted' : 'Sound';
  };
  els.btnMenuSound.addEventListener('click', toggleSound);
  els.btnPlaySound.addEventListener('click', toggleSound);

  els.islandNav.querySelectorAll('.island-dot').forEach((dot) => {
    dot.addEventListener('click', () => {
      const ch = Number(dot.dataset.ch);
      if (STORY_CHAPTERS[ch - 1]) loadPuzzle(STORY_CHAPTERS[ch - 1], { mode: 'story', isPreview: state.isPreview });
    });
  });

  els.btnLensBeginner.addEventListener('click', () => { state.visionMode = 'beginner'; renderLogicLensBody(); });
  els.btnLensAdvanced.addEventListener('click', () => { state.visionMode = 'advanced'; renderLogicLensBody(); });
  els.btnDfaPrev.addEventListener('click', () => { if (state.visionData) { state.visionStep = Math.max(0, state.visionStep - 1); renderLogicLensBody(); } });
  els.btnDfaNext.addEventListener('click', () => { if (state.visionData) { state.visionStep = Math.min(state.visionData.len, state.visionStep + 1); renderLogicLensBody(); } });
  els.btnDfaPlay.addEventListener('click', () => {
    if (!state.visionData) return;
    if (state.dfaTimer) { clearInterval(state.dfaTimer); state.dfaTimer = null; els.btnDfaPlay.textContent = 'Play'; return; }
    els.btnDfaPlay.textContent = 'Pause';
    state.dfaTimer = setInterval(() => { if (!state.visionData) return; state.visionStep = (state.visionStep + 1) % (state.visionData.len + 1); renderLogicLensBody(); }, 550);
  });

  els.toolFill.addEventListener('click', () => setTool('fill'));
  els.toolEmpty.addEventListener('click', () => setTool('empty'));
  els.toolSuggest.addEventListener('click', () => setTool('suggest'));
  els.btnEureka.addEventListener('click', triggerEureka);
  els.btnCloseExpand.addEventListener('click', () => closeCapsuleExpand(true));
  els.btnCloseVision.addEventListener('click', () => closeCapsuleExpand(true));
  els.btnEurekaNext.addEventListener('click', () => { if (state.eurekaLevel < 3) { state.eurekaLevel++; renderEurekaExpand(); } });
  els.btnEurekaApply.addEventListener('click', applyEurekaCells);

  els.btnUndo.addEventListener('click', () => {
    if (state.mode === 'coop') return;
    const prev = state.undoStack.pop(); if (!prev) return;
    state.grid = prev; state.completed = false; els.awakeningBar.hidden = true; closeCapsuleExpand(false); syncBoardUI();
  });
  els.btnReset.addEventListener('click', () => {
    if (state.mode === 'coop' && state.room) { apiJson('/api/room/action', 'POST', { code: state.room.code, playerId: state.playerId, action: 'restart', r: 0, c: 0 }).then((r) => r.room && handleRoomUpdate(r.room)); return; }
    pushUndo(new Int8Array(state.grid));
    if (state.puzzle.prefilled) state.grid = new Int8Array(state.puzzle.prefilled);
    else state.grid.fill(UNKNOWN);
    state.completed = false; els.awakeningBar.hidden = true; closeCapsuleExpand(false); syncBoardUI();
  });
  els.btnCheck.addEventListener('click', async () => {
    const res = await callWorker({ type: 'hint', puzzle: state.puzzle, grid: Array.from(state.grid) });
    els.stageWhisper.textContent = res.hint?.status === 'contradiction' ? res.hint.reason : 'No contradictions detected in your current marks.';
  });
  els.btnSolve.addEventListener('click', async () => {
    const res = await callWorker({ type: 'solve', puzzle: state.puzzle });
    if (res.solved && Array.isArray(res.grid)) {
      pushUndo(new Int8Array(state.grid));
      state.grid = Int8Array.from(res.grid);
      state.solverUsed = true;
      els.stageWhisper.textContent = `Solved by Phase-1 solver (${res.stats?.lineSolves ?? '?'} line solves).`;
      syncBoardUI(true);
      updateCompletionState(true);
    }
  });

  els.btnAwakeningNext.addEventListener('click', () => {
    if (state.mode === 'judge') { startJudgeJourneyStep(3); return; }
    if (state.puzzle.chapter === 1) loadPuzzle(STORY_CHAPTERS[1], { mode: 'story', isPreview: state.isPreview });
    else if (state.puzzle.chapter === 2) launch2Dto3DCity(state.puzzle, state.grid, true);
  });
  els.btnAwakeningReplay.addEventListener('click', () => {
    if (state.mode === 'coop' && state.room) { apiJson('/api/room/action', 'POST', { code: state.room.code, playerId: state.playerId, action: 'restart', r: 0, c: 0 }).then((r) => r.room && handleRoomUpdate(r.room)); return; }
    const idx = PUZZLES.findIndex((p) => p.id === state.puzzle.id);
    loadPuzzle(PUZZLES[(idx + 1) % PUZZLES.length], { mode: 'free' });
  });

  els.btnOpenReplay.addEventListener('click', openReasoningReplay);
  els.btnCloseReplay.addEventListener('click', () => { closeReplay(); els.awakeningBar.hidden = false; });
  els.btnTraceLogic.addEventListener('click', async () => { state.replayMode = 'logic'; els.btnTraceLogic.classList.add('is-active'); els.btnTracePlayer.classList.remove('is-active'); const res = await callWorker({ type: 'trace', puzzle: state.puzzle }); state.replaySteps = res.trace?.steps || []; applyReplayStep(0); });
  els.btnTracePlayer.addEventListener('click', () => { state.replayMode = 'player'; els.btnTracePlayer.classList.add('is-active'); els.btnTraceLogic.classList.remove('is-active'); state.replaySteps = state.playerTimeline.slice(); applyReplayStep(0); });
  els.btnRepPrev.addEventListener('click', () => applyReplayStep(state.replayIndex - 1));
  els.btnRepNext.addEventListener('click', () => applyReplayStep(state.replayIndex + 1));
  els.btnRepSpeed.addEventListener('click', () => { state.replaySpeed = state.replaySpeed === 1 ? 2 : 1; els.btnRepSpeed.textContent = `${state.replaySpeed}×`; });
  els.btnRepPlay.addEventListener('click', () => {
    if (state.replayTimer) { clearInterval(state.replayTimer); state.replayTimer = null; els.btnRepPlay.textContent = 'Play'; return; }
    els.btnRepPlay.textContent = 'Pause';
    state.replayTimer = setInterval(() => { if (state.replayIndex >= state.replaySteps.length) { clearInterval(state.replayTimer); state.replayTimer = null; els.btnRepPlay.textContent = 'Play'; return; } applyReplayStep(state.replayIndex + 1); }, Math.round(700 / state.replaySpeed));
  });

  els.btnOpenPostcard.addEventListener('click', () => openPostcardFor(state.puzzle, state.grid));
  els.btnClosePostcard.addEventListener('click', () => (els.postcardModal.hidden = true));
  els.btnPostcardDownload.addEventListener('click', () => { const a = document.createElement('a'); a.download = `ink-and-grid-${state.puzzle?.id || 'postcard'}.png`; a.href = els.postcardCanvas.toDataURL('image/png'); a.click(); });
  els.btnPostcardCopy.addEventListener('click', async () => { try { await navigator.clipboard.writeText(`INK & GRID — ${state.puzzle?.title} (${state.elapsedSec}s)\nhttps://ink-and-grid.vercel.app/`); els.btnPostcardCopy.textContent = 'Copied!'; } catch { /* ignore */ } });
  els.btnPostcardNative.addEventListener('click', async () => { if (navigator.share) { try { await navigator.share({ title: 'INK & GRID', text: 'Every Grid Hides a World.', url: 'https://ink-and-grid.vercel.app/' }); } catch { /* ignore */ } } });

  // Grid pointer interaction (Solo + Shared Canvas Co-op)
  els.gridCells.addEventListener('contextmenu', (e) => e.preventDefault());
  els.gridCells.addEventListener('pointerdown', (e) => {
    const cell = e.target.closest('.cell');
    if (!cell || state.completed) return;
    const idx = Number(cell.dataset.index);
    if (state.locked && state.locked[idx]) return;
    e.preventDefault();
    const r = Number(cell.dataset.row);
    const c = Number(cell.dataset.col);

    if (state.tool === 'suggest' && state.mode === 'coop') {
      sendRoomAction('suggest', r, c, 1);
      audio.playCross();
      return;
    }

    const desired = e.button === 2 ? EMPTY : state.tool === 'fill' ? FILLED : EMPTY;
    state.pointerDown = true;
    state.strokeSnapshot = new Int8Array(state.grid);
    state.strokeValue = state.grid[idx] === desired ? UNKNOWN : desired;
    state.grid[idx] = state.strokeValue;
    if (state.mode === 'coop') {
      sendRoomAction(state.strokeValue === FILLED ? 'fill' : state.strokeValue === EMPTY ? 'cross' : 'clear', r, c);
    }
    state.playerTimeline.push({ source: 'player', label: `Marked R${r + 1} C${c + 1}`, cells: [{ r, c, value: state.strokeValue }], kind: 'row', index: r });
    if (state.strokeValue === FILLED) audio.playFill();
    else if (state.strokeValue === EMPTY) audio.playCross();
    state.activeRow = r; state.activeCol = c;
    syncBoardUI(true);
  });

  els.gridCells.addEventListener('pointermove', (e) => {
    const target = document.elementFromPoint(e.clientX, e.clientY);
    const cell = target?.closest?.('.cell');
    if (!cell) return;
    const r = Number(cell.dataset.row); const c = Number(cell.dataset.col);
    if (r !== state.activeRow || c !== state.activeCol) {
      state.activeRow = r; state.activeCol = c;
      if (!state.pointerDown) syncBoardUI();
    }
    if (!state.pointerDown || state.completed || state.tool === 'suggest') return;
    const idx = Number(cell.dataset.index);
    if (state.locked && state.locked[idx]) return;
    if (state.grid[idx] !== state.strokeValue) {
      state.grid[idx] = state.strokeValue;
      if (state.mode === 'coop') sendRoomAction(state.strokeValue === FILLED ? 'fill' : state.strokeValue === EMPTY ? 'cross' : 'clear', r, c);
      syncBoardUI(true);
    }
  });
  window.addEventListener('pointerup', () => {
    if (!state.pointerDown) return;
    state.pointerDown = false;
    if (state.strokeSnapshot) { pushUndo(state.strokeSnapshot); state.strokeSnapshot = null; syncBoardUI(); updateCompletionState(true); }
  });

  // 3D City & Gallery Canvas Rotate
  els.cityCanvas.addEventListener('pointerdown', (e) => { state.cityDrag = true; state.cityLastX = e.clientX; state.cityMoved = false; });
  els.galleryCanvas.addEventListener('pointerdown', (e) => { state.galDrag = true; state.galLastX = e.clientX; });
  window.addEventListener('pointermove', (e) => {
    if (!els.cityStage.hidden && state.cityRenderer) {
      if (state.cityDrag) { const dx = e.clientX - state.cityLastX; if (Math.abs(dx) > 2) state.cityMoved = true; state.cityRenderer.yaw += dx * 0.01; state.cityLastX = e.clientX; }
      else { const hit = state.cityRenderer.hitTestBeacon(e.clientX, e.clientY); state.cityRenderer.hoveredBeaconId = hit ? hit.id : null; }
    }
    if (state.scene === 'gallery' && state.galDrag && state.galRenderer) { state.galRenderer.yaw += (e.clientX - state.galLastX) * 0.01; state.galLastX = e.clientX; }
  });
  window.addEventListener('pointerup', (e) => {
    if (state.cityDrag && !state.cityMoved && state.cityRenderer && !els.cityStage.hidden) {
      const hit = state.cityRenderer.hitTestBeacon(e.clientX, e.clientY);
      if (hit) {
        audio.playEureka();
        if (!state.storyProgress.discoveredBeacons.includes(hit.id)) { state.storyProgress.discoveredBeacons.push(hit.id); saveStoryProgress(); }
        state.cityRenderer.discoveredBeacons.add(hit.id); updateCipherSlotsUI();
      }
    }
    state.cityDrag = false; state.galDrag = false;
  });

  els.btnCityZoomIn.addEventListener('click', () => { if (state.cityRenderer) state.cityRenderer.zoom = Math.min(1.8, state.cityRenderer.zoom + 0.18); });
  els.btnCityZoomOut.addEventListener('click', () => { if (state.cityRenderer) state.cityRenderer.zoom = Math.max(0.65, state.cityRenderer.zoom - 0.18); });
  els.btnCityReset.addEventListener('click', () => { if (state.cityRenderer) { state.cityRenderer.yaw = Math.PI * 0.25; state.cityRenderer.zoom = 1; } });
  els.btnCityBack.addEventListener('click', () => showPlaySubstage('board'));
  els.btnCityContinue.addEventListener('click', () => loadPuzzle(STORY_CHAPTERS[2], { mode: 'story', isPreview: state.isPreview }));
  els.btnQrBack.addEventListener('click', () => showPlaySubstage('board'));

  els.btnGalZoomIn.addEventListener('click', () => { if (state.galRenderer) state.galRenderer.zoom = Math.min(1.8, state.galRenderer.zoom + 0.18); });
  els.btnGalZoomOut.addEventListener('click', () => { if (state.galRenderer) state.galRenderer.zoom = Math.max(0.65, state.galRenderer.zoom - 0.18); });
  els.btnGalPlay.addEventListener('click', () => { const p = getAllGalleryCatalog().find((x) => x.id === state.selectedArtifactId); if (p) { switchScene('play'); loadPuzzle(p, { mode: p.category === 'story' ? 'story' : 'free' }); } });
  els.btnGalPostcard.addEventListener('click', () => { const p = getAllGalleryCatalog().find((x) => x.id === state.selectedArtifactId); if (!p) return; const g = new Int8Array(p.width * p.height); for (let r = 0; r < p.height; r++) for (let c = 0; c < p.width; c++) g[r * p.width + c] = p.art[r][c] === '#' ? FILLED : EMPTY; openPostcardFor(p, g); });

  els.stuSize.addEventListener('change', () => { state.studioSize = Number(els.stuSize.value); if (state.studioImage) applyImageToStudio(); else resetStudioGrid(state.studioSize); });
  els.stuFile.addEventListener('change', (e) => { const file = e.target.files?.[0]; if (!file) return; const img = new Image(); img.onload = () => { state.studioImage = img; els.stuThresholdRow.hidden = false; applyImageToStudio(); }; img.src = URL.createObjectURL(file); });
  els.stuThreshold.addEventListener('input', applyImageToStudio);
  els.btnStuInvert.addEventListener('click', () => { state.studioArt = state.studioArt.map((row) => row.split('').map((ch) => (ch === '#' ? '.' : '#')).join('')); renderStudioGrid(); });
  els.btnStuClear.addEventListener('click', () => { state.studioImage = null; els.stuThresholdRow.hidden = true; resetStudioGrid(state.studioSize, false); });
  els.btnStuPreset.addEventListener('click', () => { state.studioImage = null; els.stuThresholdRow.hidden = true; resetStudioGrid(state.studioSize, true); });
  els.btnStuVerify.addEventListener('click', async () => {
    els.stuStatus.textContent = 'Analyzing solvability & uniqueness…';
    const res = await callWorker({ type: 'analyze-custom', art: state.studioArt });
    if (res.unique) { state.studioRepairArt = null; els.btnStuRepair.hidden = true; els.stuStatus.textContent = `Verified Unique Solution (${res.nodes === 1 ? 'pure line logic' : 'requires branching'}).`; }
    else { state.studioRepairArt = res.repairArt || null; els.btnStuRepair.hidden = !state.studioRepairArt; els.stuStatus.textContent = `Ambiguous (${res.solCount >= 2 ? '2+ solutions' : 'truncated'}).`; }
  });
  els.btnStuRepair.addEventListener('click', () => { if (!state.studioRepairArt) return; state.studioArt = state.studioRepairArt; state.studioRepairArt = null; els.btnStuRepair.hidden = true; els.stuStatus.textContent = 'Applied 1-pixel uniqueness repair.'; renderStudioGrid(); });
  els.btnStuPlay.addEventListener('click', () => { const p = buildStudioPuzzleObject(); switchScene('play'); loadPuzzle(p, { mode: 'custom' }); });
  els.btnStuSave.addEventListener('click', () => { const p = buildStudioPuzzleObject(); state.customPuzzles = [p, ...state.customPuzzles.filter((x) => x.id !== p.id)].slice(0, 20); saveCustomPuzzles(); els.stuStatus.textContent = `Saved "${p.title}" to Gallery.`; });
  els.btnStuShare.addEventListener('click', async () => { const payload = btoa(unescape(encodeURIComponent(JSON.stringify({ title: els.stuTitle.value || 'Custom', art: state.studioArt })))); const url = `${location.origin}${location.pathname}#custom=${payload}`; try { await navigator.clipboard.writeText(url); els.stuStatus.textContent = 'Share link copied.'; } catch { els.stuStatus.textContent = url; } });
  els.btnStuExport.addEventListener('click', () => { const p = buildStudioPuzzleObject(); const blob = new Blob([JSON.stringify(p, null, 2)], { type: 'application/json' }); const a = document.createElement('a'); a.download = `${p.id}.json`; a.href = URL.createObjectURL(blob); a.click(); });

  els.btnCloseCatalog.addEventListener('click', () => (els.catalogModal.hidden = true));
  els.btnPlayHelp.addEventListener('click', () => (els.helpModal.hidden = false));
  els.btnCloseHelp.addEventListener('click', () => (els.helpModal.hidden = true));
  document.querySelectorAll('.tab-btn[data-filter]').forEach((btn) => {
    btn.addEventListener('click', () => { document.querySelectorAll('.tab-btn[data-filter]').forEach((b) => b.classList.remove('is-active')); btn.classList.add('is-active'); state.catalogFilter = btn.dataset.filter || 'all'; renderCatalog(); });
  });

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { els.catalogModal.hidden = true; els.postcardModal.hidden = true; els.helpModal.hidden = true; closeCapsuleExpand(true); }
    if (state.scene !== 'play' || !els.cityStage.hidden || !els.qrStage.hidden) return;
    if (e.key === 'f' || e.key === 'F') setTool('fill');
    else if (e.key === 'x' || e.key === 'X') setTool('empty');
    else if (e.key === 'z' || e.key === 'Z') els.btnUndo.click();
    else if (e.key === 'h' || e.key === 'H') triggerEureka();
  });
  window.addEventListener('resize', applyCellSize);
}

function boot() {
  loadPersistedState();
  els.btnMenuSound.textContent = audio.muted ? 'Sound: Off' : 'Sound: On';
  els.btnPlaySound.textContent = audio.muted ? 'Muted' : 'Sound';
  bindEvents();

  if (isRealtimeBackendHost()) {
    apiJson(`/api/init?date=${encodeURIComponent(getDailyPuzzle().dateKey)}`).then((d) => {
      if (d && d.username) els.lobbyPlayerName.value = d.username;
      if (d && typeof d.totalSolves === 'number') {
        els.menuEditionKicker.textContent = `DAILY ${d.dateKey} · ${d.totalSolves} COMMUNITY SOLVES`;
      }
    }).catch(() => {});
  }

  const params = new URLSearchParams(window.location.search);
  const roomParam = params.get('room');
  if (roomParam) {
    switchScene('lobby');
    els.lobbyJoinCode.value = roomParam.toUpperCase();
    joinMultiplayerRoom(roomParam);
    return;
  }

  if (location.hash.startsWith('#custom=')) {
    try {
      const parsed = JSON.parse(decodeURIComponent(escape(atob(location.hash.slice(8)))));
      if (parsed && Array.isArray(parsed.art) && parsed.art.length >= 3) {
        const { width, height, rowClues, colClues } = computeCluesFromGrid(parsed.art);
        switchScene('play');
        loadPuzzle({ id: `shared-${width}`, title: parsed.title || 'Shared World', category: 'custom', art: parsed.art, width, height, rowClues, colClues }, { mode: 'custom' });
        return;
      }
    } catch { /* ignore */ }
  }

  if (params.get('mode') === 'free') { switchScene('play'); loadPuzzle(getDailyPuzzle().puzzle, { mode: 'free' }); }
  else if (params.get('puzzle') && getPuzzleById(params.get('puzzle'))) { switchScene('play'); loadPuzzle(getPuzzleById(params.get('puzzle')), { mode: 'free' }); }
  else switchScene('menu');
}

boot();
