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
  | 'mystery-reveal';

export interface LightingPreset {
  id: LightingPresetId;
  hemiSky: string;
  hemiGround: string;
  hemiIntensity: number;
  dirColor: string;
  dirIntensity: number;
  dirPosition: [number, number, number];
}

export const LIGHTING_PRESETS: Record<LightingPresetId, LightingPreset> = {
  'soft-studio': {
    id: 'soft-studio',
    hemiSky: '#FFF8EE',
    hemiGround: '#D8CFC0',
    hemiIntensity: 1.25,
    dirColor: '#FFF5E6',
    dirIntensity: 1.35,
    dirPosition: [420, 720, 520],
  },
  'exhibition-gallery': {
    id: 'exhibition-gallery',
    hemiSky: '#FAF7F2',
    hemiGround: '#DDD5C7',
    hemiIntensity: 1.3,
    dirColor: '#FFF8F0',
    dirIntensity: 1.25,
    dirPosition: [380, 760, 480],
  },
  'courtyard-daylight': {
    id: 'courtyard-daylight',
    hemiSky: '#FFFFFF',
    hemiGround: '#D2CBB8',
    hemiIntensity: 1.35,
    dirColor: '#FFF3DA',
    dirIntensity: 1.4,
    dirPosition: [460, 740, 440],
  },
  'mystery-reveal': {
    id: 'mystery-reveal',
    hemiSky: '#FFF6E8',
    hemiGround: '#CFC6B8',
    hemiIntensity: 1.2,
    dirColor: '#FFF7EC',
    dirIntensity: 1.45,
    dirPosition: [320, 680, 560],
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
    baseFrustum: 285,
    camPos: [-380, 290, 420],
    target: [0, 80, 0],
    paddingRatio: 0.92,
    minZoom: 0.75,
    maxZoom: 1.75,
    continuousAnimation: false,
    labelAnchorHeight: 160,
    fallbackTitle: 'Five Architectural Pavilions',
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
