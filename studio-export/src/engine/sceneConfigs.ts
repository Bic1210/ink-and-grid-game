export type SsemSceneId = 'assets' | 'courtyard' | 'village' | 'dispenser' | 'lobby';

export type CompositionMode =
  | 'contain'
  | 'cover'
  | 'hero'
  | 'diorama'
  | 'gallery'
  | 'background'
  | 'detail';

export type LightingPresetId =
  | 'soft-studio'
  | 'exhibition-gallery'
  | 'courtyard-daylight'
  | 'mystery-reveal'
  | 'warm-golden';

export interface LightingPreset {
  id: LightingPresetId;
  hemiSky: string;
  hemiGround: string;
  hemiIntensity: number;
  dirColor: string;
  dirIntensity: number;
  dirPosition: [number, number, number];
  fillColor: string;
  fillIntensity: number;
  rimColor: string;
  rimIntensity: number;
}

export const LIGHTING_PRESETS: Record<LightingPresetId, LightingPreset> = {
  'soft-studio': {
    id: 'soft-studio',
    hemiSky: '#FFFBF2',
    hemiGround: '#E2D8C8',
    hemiIntensity: 1.55,
    dirColor: '#FFF7EA',
    dirIntensity: 1.25,
    dirPosition: [360, 680, 480],
    fillColor: '#EAF2FF',
    fillIntensity: 0.55,
    rimColor: '#FFF0D6',
    rimIntensity: 0.45,
  },
  'exhibition-gallery': {
    id: 'exhibition-gallery',
    hemiSky: '#FFFDF8',
    hemiGround: '#E5DDD0',
    hemiIntensity: 1.6,
    dirColor: '#FFF9F0',
    dirIntensity: 1.2,
    dirPosition: [340, 720, 460],
    fillColor: '#EBF4FF',
    fillIntensity: 0.58,
    rimColor: '#FFF3DC',
    rimIntensity: 0.45,
  },
  'courtyard-daylight': {
    id: 'courtyard-daylight',
    hemiSky: '#FFFFFF',
    hemiGround: '#DFD7C6',
    hemiIntensity: 1.65,
    dirColor: '#FFF5DF',
    dirIntensity: 1.3,
    dirPosition: [420, 700, 420],
    fillColor: '#E8F4FA',
    fillIntensity: 0.55,
    rimColor: '#FFEFC8',
    rimIntensity: 0.4,
  },
  'mystery-reveal': {
    id: 'mystery-reveal',
    hemiSky: '#FFF9EE',
    hemiGround: '#DDD4C5',
    hemiIntensity: 1.5,
    dirColor: '#FFF7EC',
    dirIntensity: 1.35,
    dirPosition: [300, 650, 520],
    fillColor: '#E4EEFF',
    fillIntensity: 0.5,
    rimColor: '#FFE8C2',
    rimIntensity: 0.5,
  },
  'warm-golden': {
    id: 'warm-golden',
    hemiSky: '#FFF6E5',
    hemiGround: '#D9CBB6',
    hemiIntensity: 1.5,
    dirColor: '#FFE7C2',
    dirIntensity: 1.35,
    dirPosition: [480, 560, 400],
    fillColor: '#DCEBFF',
    fillIntensity: 0.52,
    rimColor: '#FFD9A0',
    rimIntensity: 0.55,
  },
};

export interface SceneLayoutConfig {
  sceneId: SsemSceneId;
  compositionMode: CompositionMode;
  lightingPreset: LightingPresetId;
  baseFrustum: number;
  camPos: [number, number, number];
  target: [number, number, number];
  paddingRatio: number;
  minZoom: number;
  maxZoom: number;
  continuousAnimation: boolean;
  labelAnchorHeight: number;
  fallbackTitle: string;
}

export const SCENE_CONFIGS: Record<SsemSceneId, SceneLayoutConfig> = {
  assets: {
    sceneId: 'assets',
    compositionMode: 'hero',
    lightingPreset: 'exhibition-gallery',
    baseFrustum: 235,
    camPos: [-190, 235, 560],
    target: [0, 78, 0],
    paddingRatio: 0.96,
    minZoom: 0.75,
    maxZoom: 2.0,
    continuousAnimation: true,
    labelAnchorHeight: 165,
    fallbackTitle: 'The Logic Courtyard',
  },
  courtyard: {
    sceneId: 'courtyard',
    compositionMode: 'diorama',
    lightingPreset: 'courtyard-daylight',
    baseFrustum: 310,
    camPos: [-340, 310, 440],
    target: [0, 75, 0],
    paddingRatio: 0.9,
    minZoom: 0.75,
    maxZoom: 1.75,
    continuousAnimation: false,
    labelAnchorHeight: 165,
    fallbackTitle: 'Chapter Courtyard Diorama',
  },
  village: {
    sceneId: 'village',
    compositionMode: 'diorama',
    lightingPreset: 'courtyard-daylight',
    baseFrustum: 345,
    camPos: [-340, 360, 460],
    target: [0, 35, 0],
    paddingRatio: 0.9,
    minZoom: 0.75,
    maxZoom: 1.75,
    continuousAnimation: true,
    labelAnchorHeight: 150,
    fallbackTitle: 'Whimsical Toy Town',
  },
  dispenser: {
    sceneId: 'dispenser',
    compositionMode: 'detail',
    lightingPreset: 'mystery-reveal',
    baseFrustum: 230,
    camPos: [-210, 210, 420],
    target: [10, 125, 0],
    paddingRatio: 0.88,
    minZoom: 0.8,
    maxZoom: 1.8,
    continuousAnimation: false,
    labelAnchorHeight: 170,
    fallbackTitle: 'Daily Parcel Dispenser',
  },
  lobby: {
    sceneId: 'lobby',
    compositionMode: 'contain',
    lightingPreset: 'soft-studio',
    baseFrustum: 225,
    camPos: [0, 220, 430],
    target: [0, 85, 0],
    paddingRatio: 0.88,
    minZoom: 0.8,
    maxZoom: 1.75,
    continuousAnimation: false,
    labelAnchorHeight: 175,
    fallbackTitle: '4-Player Co-op Drafting Table',
  },
};
