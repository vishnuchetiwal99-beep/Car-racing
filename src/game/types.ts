export type GamePhase = 'menu' | 'countdown' | 'racing' | 'paused' | 'finished';

export type CameraMode = 'chase' | 'hood' | 'bumper';

export type SupercarModelId =
  | 'apex-v12'
  | 'stradale-spider'
  | 'phantom-lm'
  | 'solaris-gt';

export interface SupercarSpec {
  id: SupercarModelId;
  name: string;
  archetype: string;
  maxSpeedBonus: number;
  accelMultiplier: number;
  driftGripMultiplier: number;
  steerMultiplier: number;
  topSpeedKmhLabel: string;
  defaultColorId: string;
}

export const SUPERCAR_MODELS: SupercarSpec[] = [
  {
    id: 'apex-v12',
    name: 'Apex V12 GT',
    archetype: 'Track Hypercar',
    maxSpeedBonus: 0,
    accelMultiplier: 1.0,
    driftGripMultiplier: 1.0,
    steerMultiplier: 1.0,
    topSpeedKmhLabel: '195 KM/H',
    defaultColorId: 'sky-orange',
  },
  {
    id: 'stradale-spider',
    name: 'Stradale Spider',
    archetype: 'Open-Top V10',
    maxSpeedBonus: -0.5,
    accelMultiplier: 1.08,
    driftGripMultiplier: 0.92,
    steerMultiplier: 1.06,
    topSpeedKmhLabel: '194 KM/H',
    defaultColorId: 'tangerine',
  },
  {
    id: 'phantom-lm',
    name: 'Phantom LM',
    archetype: 'Stealth Concept',
    maxSpeedBonus: 2.2,
    accelMultiplier: 1.04,
    driftGripMultiplier: 1.05,
    steerMultiplier: 0.98,
    topSpeedKmhLabel: '200 KM/H',
    defaultColorId: 'stealth',
  },
  {
    id: 'solaris-gt',
    name: 'Solaris Coupe',
    archetype: 'Twin-Turbo GT',
    maxSpeedBonus: 0.8,
    accelMultiplier: 0.98,
    driftGripMultiplier: 1.12,
    steerMultiplier: 1.04,
    topSpeedKmhLabel: '197 KM/H',
    defaultColorId: 'sage',
  },
];

export interface CarFinishOption {
  id: string;
  name: string;
  hex: number;
  css: string;
  stripeHex: number;
}

export const CAR_FINISHES: CarFinishOption[] = [
  {
    id: 'sky-orange',
    name: 'Sky Orange STO',
    hex: 0x0c88d8,
    css: '#0C88D8',
    stripeHex: 0xff5500,
  },
  {
    id: 'tangerine',
    name: 'Sunset Orange',
    hex: 0xf95b0c,
    css: '#F95B0C',
    stripeHex: 0x11161e,
  },
  {
    id: 'stealth',
    name: 'Stealth Graphite',
    hex: 0x262b33,
    css: '#262B33',
    stripeHex: 0xff4d00,
  },
  {
    id: 'sage',
    name: 'Alpine Sage',
    hex: 0x6f9478,
    css: '#6F9478',
    stripeHex: 0x14181f,
  },
  {
    id: 'amber',
    name: 'Racing Amber',
    hex: 0xf59e0b,
    css: '#F59E0B',
    stripeHex: 0x0f172a,
  },
  {
    id: 'cobalt',
    name: 'Alpine Cobalt',
    hex: 0x2563eb,
    css: '#2563EB',
    stripeHex: 0xf8fafc,
  },
  {
    id: 'emerald',
    name: 'Forest Emerald',
    hex: 0x059669,
    css: '#059669',
    stripeHex: 0xfef3c7,
  },
  {
    id: 'pearl',
    name: 'Glacier Pearl',
    hex: 0xe2e8f0,
    css: '#E2E8F0',
    stripeHex: 0x0f172a,
  },
];

export interface RacerStanding {
  id: string;
  name: string;
  isPlayer: boolean;
  isSarika: boolean;
  position: number;
  lap: number;
  progress: number;
  totalProgress: number;
  finishTimeMs: number | null;
  mapX: number;
  mapZ: number;
  colorCss: string;
}

export type ScreenLayoutMode = 'half-screen' | 'landscape' | 'fullscreen';

export interface HudSnapshot {
  phase: GamePhase;
  speedKmh: number;
  rpmRatio: number;
  gear: number;
  driftCharge: number;
  isDrifting: boolean;
  isBoosting: boolean;
  lap: number;
  totalLaps: number;
  position: number;
  totalRacers: number;
  raceTimeMs: number;
  currentLapMs: number;
  bestLapMs: number | null;
  countdownValue: number;
  hitFlash: number;
  racers: RacerStanding[];
  cameraMode: CameraMode;
  minimapPath: Array<{ x: number; z: number }>;
  alertMessage: string | null;
  sarikaDeltaMeters: number;
}

export type TouchControlMode = 'buttons' | 'handle';
export type TouchVisibilityMode = 'auto' | 'always';
export type SteeringSide = 'left' | 'right';

export interface SavedRecords {
  bestRaceMs: number | null;
  bestLapMs: number | null;
  winsAgainstSarika: number;
  totalRaces: number;
  carColorId: string;
  carModelId: SupercarModelId;
  screenLayout: ScreenLayoutMode;
  touchControlMode: TouchControlMode;
  touchVisibilityMode: TouchVisibilityMode;
  steeringSide: SteeringSide;
}

export interface ControlInputState {
  forward: boolean;
  backward: boolean;
  left: boolean;
  right: boolean;
  drift: boolean;
  analogSteer?: number;
}
