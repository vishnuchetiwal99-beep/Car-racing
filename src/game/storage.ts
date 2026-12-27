import {
  CAR_FINISHES,
  SavedRecords,
  ScreenLayoutMode,
  SteeringSide,
  SUPERCAR_MODELS,
  SupercarModelId,
  TouchControlMode,
  TouchVisibilityMode,
} from './types';

const STORAGE_KEY = 'alpine_drift_sarika_records_v1';

const DEFAULT_RECORDS: SavedRecords = {
  bestRaceMs: null,
  bestLapMs: null,
  winsAgainstSarika: 0,
  totalRaces: 0,
  carColorId: CAR_FINISHES[0].id,
  carModelId: SUPERCAR_MODELS[0].id,
  screenLayout: 'half-screen',
  touchControlMode: 'buttons',
  touchVisibilityMode: 'auto',
  steeringSide: 'left',
};

export function loadSavedRecords(): SavedRecords {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_RECORDS };
    const parsed = JSON.parse(raw) as Partial<SavedRecords>;
    const validColor = CAR_FINISHES.some((f) => f.id === parsed.carColorId)
      ? parsed.carColorId!
      : DEFAULT_RECORDS.carColorId;
    const validModel: SupercarModelId = SUPERCAR_MODELS.some(
      (m) => m.id === parsed.carModelId
    )
      ? (parsed.carModelId as SupercarModelId)
      : DEFAULT_RECORDS.carModelId;
    const validScreenLayout: ScreenLayoutMode =
      parsed.screenLayout === 'half-screen' ||
      parsed.screenLayout === 'landscape' ||
      parsed.screenLayout === 'fullscreen'
        ? parsed.screenLayout
        : DEFAULT_RECORDS.screenLayout;
    const validTouchMode: TouchControlMode =
      parsed.touchControlMode === 'handle' || parsed.touchControlMode === 'buttons'
        ? parsed.touchControlMode
        : DEFAULT_RECORDS.touchControlMode;
    const validVisibilityMode: TouchVisibilityMode =
      parsed.touchVisibilityMode === 'always' || parsed.touchVisibilityMode === 'auto'
        ? parsed.touchVisibilityMode
        : DEFAULT_RECORDS.touchVisibilityMode;
    const validSteeringSide: SteeringSide =
      parsed.steeringSide === 'right' || parsed.steeringSide === 'left'
        ? parsed.steeringSide
        : DEFAULT_RECORDS.steeringSide;
    return {
      bestRaceMs: typeof parsed.bestRaceMs === 'number' ? parsed.bestRaceMs : null,
      bestLapMs: typeof parsed.bestLapMs === 'number' ? parsed.bestLapMs : null,
      winsAgainstSarika:
        typeof parsed.winsAgainstSarika === 'number' ? parsed.winsAgainstSarika : 0,
      totalRaces: typeof parsed.totalRaces === 'number' ? parsed.totalRaces : 0,
      carColorId: validColor,
      carModelId: validModel,
      screenLayout: validScreenLayout,
      touchControlMode: validTouchMode,
      touchVisibilityMode: validVisibilityMode,
      steeringSide: validSteeringSide,
    };
  } catch {
    return { ...DEFAULT_RECORDS };
  }
}

export function saveRecords(records: SavedRecords): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
  } catch {
    // Ignore storage quota or private-mode restrictions
  }
}
