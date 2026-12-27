import { CAR_FINISHES, SUPERCAR_MODELS, SupercarModelId } from '../game/types';

export interface CockpitTheme {
  modelId: SupercarModelId;
  // Shared HUD / Deck Accents
  accentCss: string;
  secondaryAccentCss: string;
  deckBorderCss: string;
  deckBgTopCss: string;
  deckBgBottomCss: string;
  ledBarCss: string;
  ledGlowRgba: string;

  // Steering Wheel Palette & Structural Accents
  wheelStyle: 'sto-track' | 'spider-gt' | 'stealth-drl' | 'sage-gold';
  rimBaseStops: [string, string, string, string];
  rimArchStops: [string, string, string, string, string];
  rimTopHighlight: string;
  centerMarkerColor: string;
  thumbSwellColor: string;
  spokeBodyStops: [string, string, string, string];
  spokeCrestHighlight: string;
  spokeAccentStroke: string;
  spokeTrimColor: string;
  hubDomeStops: [string, string, string, string];
  hubStrokeColor: string;
  hornCapStops: [string, string, string];
  hornRingStroke: string;
  hornEmblemColor: string;
  buttonBg: string;
  buttonBorder: string;
  buttonFace: string;
  lowerArchHighlight: string;

  // Shared Pedal Palette (6-Hole Gas & 4-Hole Brake)
  pedalFrameStops: [string, string, string];
  pedalFrameStroke: string;
  pedalFrameStrokePressed: string;
  pedalFaceStops: [string, string, string];
  pedalFaceStopsPressed: [string, string, string];
  pedalLipStops: [string, string, string];
  pedalHoleStops: [string, string, string];
  pedalHoleCatchlight: string;
  pedalRibStops: [string, string, string, string];
  pedalRibGlow?: string;
  pedalBottomNotchColor?: string;

  // Steering Paddle & Drift Lever
  paddleBevelStops: [string, string, string];
  paddleChevron: string;
  paddleChevronPressed: string;
  paddleStrokePressed: string;
  driftCapStops: [string, string, string];
  driftCollarColor: string;
  driftGlowRgba: string;
  driftBoltColor: string;
}

const DEFAULT_BASE_THEMES: Record<SupercarModelId, CockpitTheme> = {
  'apex-v12': {
    modelId: 'apex-v12',
    accentCss: '#ff5500',
    secondaryAccentCss: '#0c88d8',
    deckBorderCss: 'rgba(255, 85, 0, 0.5)',
    deckBgTopCss: '#0c1420',
    deckBgBottomCss: '#070b12',
    ledBarCss: '#ff5500',
    ledGlowRgba: 'rgba(12, 136, 216, 0.3)',

    wheelStyle: 'sto-track',
    rimBaseStops: ['#28323e', '#141922', '#0b0e14', '#050609'],
    rimArchStops: ['#074d7d', '#0b7ac4', '#13a1f7', '#0a70b5', '#06416a'],
    rimTopHighlight: 'rgba(186, 230, 253, 0.62)',
    centerMarkerColor: '#ff5500',
    thumbSwellColor: '#1d2734',
    spokeBodyStops: ['#222a36', '#141922', '#0b0f16', '#18202c'],
    spokeCrestHighlight: 'rgba(125, 211, 252, 0.28)',
    spokeAccentStroke: '#ff5500',
    spokeTrimColor: '#ff5500',
    hubDomeStops: ['#2d3848', '#1b222d', '#0f141c', '#07090e'],
    hubStrokeColor: 'rgba(255, 118, 48, 0.42)',
    hornCapStops: ['#1ea7fd', '#0c88d8', '#053b63'],
    hornRingStroke: '#ff5500',
    hornEmblemColor: '#ff6a1f',
    buttonBg: '#0e131b',
    buttonBorder: '#ff5500',
    buttonFace: '#1e2736',
    lowerArchHighlight: 'rgba(255, 102, 26, 0.48)',

    pedalFrameStops: ['#ff7a2b', '#d94500', '#5a1e04'],
    pedalFrameStroke: 'rgba(255, 148, 77, 0.72)',
    pedalFrameStrokePressed: '#7dd3fc',
    pedalFaceStops: ['#202834', '#131820', '#07090d'],
    pedalFaceStopsPressed: ['#2a3444', '#181f2a', '#090c11'],
    pedalLipStops: ['#354254', '#161d27', '#070a0f'],
    pedalHoleStops: ['#030508', '#071422', '#0c88d8'],
    pedalHoleCatchlight: 'rgba(255, 115, 45, 0.75)',
    pedalRibStops: ['#64748b', '#cbd5e1', '#f8fafc', '#475569'],
    pedalBottomNotchColor: '#ff5500',

    paddleBevelStops: ['#38bdf8', '#0c88d8', '#082f49'],
    paddleChevron: '#ff5500',
    paddleChevronPressed: '#fb923c',
    paddleStrokePressed: '#0c88d8',
    driftCapStops: ['#fb923c', '#ff5500', '#9a3412'],
    driftCollarColor: '#0c88d8',
    driftGlowRgba: 'rgba(255, 85, 0, 0.34)',
    driftBoltColor: '#38bdf8',
  },

  'stradale-spider': {
    modelId: 'stradale-spider',
    accentCss: '#f95b0c',
    secondaryAccentCss: '#cbd5e1',
    deckBorderCss: 'rgba(249, 91, 12, 0.5)',
    deckBgTopCss: '#16100e',
    deckBgBottomCss: '#090707',
    ledBarCss: '#f95b0c',
    ledGlowRgba: 'rgba(249, 91, 12, 0.32)',

    wheelStyle: 'spider-gt',
    rimBaseStops: ['#332c29', '#1a1615', '#0e0c0c', '#060506'],
    rimArchStops: ['#6d2305', '#c84208', '#ff6a1f', '#bd3c06', '#5c1d04'],
    rimTopHighlight: 'rgba(255, 224, 200, 0.58)',
    centerMarkerColor: '#f8fafc',
    thumbSwellColor: '#3c2419',
    spokeBodyStops: ['#2b2624', '#181514', '#0f0d0d', '#221c19'],
    spokeCrestHighlight: 'rgba(255, 195, 155, 0.28)',
    spokeAccentStroke: '#f95b0c',
    spokeTrimColor: '#f95b0c',
    hubDomeStops: ['#40322c', '#251c18', '#130e0c', '#080605'],
    hubStrokeColor: 'rgba(249, 91, 12, 0.5)',
    hornCapStops: ['#475569', '#1e2228', '#08090b'],
    hornRingStroke: '#f95b0c',
    hornEmblemColor: '#ff7a33',
    buttonBg: '#14100f',
    buttonBorder: '#f95b0c',
    buttonFace: '#2b201c',
    lowerArchHighlight: 'rgba(255, 130, 64, 0.45)',

    pedalFrameStops: ['#646b75', '#2c3138', '#0e1014'],
    pedalFrameStroke: 'rgba(249, 91, 12, 0.55)',
    pedalFrameStrokePressed: '#fb923c',
    pedalFaceStops: ['#2d2826', '#181514', '#070708'],
    pedalFaceStopsPressed: ['#3a312e', '#201b19', '#090809'],
    pedalLipStops: ['#4a352a', '#1b1614', '#080707'],
    pedalHoleStops: ['#040405', '#170a04', '#b43e05'],
    pedalHoleCatchlight: 'rgba(249, 91, 12, 0.85)',
    pedalRibStops: ['#6b7280', '#cbd5e1', '#e5e7eb', '#525866'],
    pedalBottomNotchColor: '#f95b0c',

    paddleBevelStops: ['#64748b', '#272c35', '#0f1218'],
    paddleChevron: '#f95b0c',
    paddleChevronPressed: '#fdba74',
    paddleStrokePressed: '#f95b0c',
    driftCapStops: ['#fdba74', '#f95b0c', '#9a3412'],
    driftCollarColor: '#1e293b',
    driftGlowRgba: 'rgba(249, 91, 12, 0.36)',
    driftBoltColor: '#fb923c',
  },

  'phantom-lm': {
    modelId: 'phantom-lm',
    accentCss: '#ff4d00',
    secondaryAccentCss: '#e2f4ff',
    deckBorderCss: 'rgba(255, 77, 0, 0.55)',
    deckBgTopCss: '#111419',
    deckBgBottomCss: '#06070a',
    ledBarCss: '#ff4d00',
    ledGlowRgba: 'rgba(255, 77, 0, 0.38)',

    wheelStyle: 'stealth-drl',
    rimBaseStops: ['#383e48', '#22262e', '#14171c', '#090b0f'],
    rimArchStops: ['#161a20', '#2b313b', '#3a424f', '#262c35', '#14181e'],
    rimTopHighlight: 'rgba(226, 244, 255, 0.72)',
    centerMarkerColor: '#e2f4ff',
    thumbSwellColor: '#2a303a',
    spokeBodyStops: ['#2c323b', '#1b1f26', '#101318', '#20252d'],
    spokeCrestHighlight: 'rgba(226, 244, 255, 0.35)',
    spokeAccentStroke: '#ff4d00',
    spokeTrimColor: '#e2f4ff',
    hubDomeStops: ['#343b46', '#1d222a', '#0f1217', '#07080b'],
    hubStrokeColor: 'rgba(255, 77, 0, 0.75)',
    hornCapStops: ['#ff6a1f', '#b83200', '#180904'],
    hornRingStroke: '#ff4d00',
    hornEmblemColor: '#e2f4ff',
    buttonBg: '#12161d',
    buttonBorder: '#ff3322',
    buttonFace: '#232933',
    lowerArchHighlight: 'rgba(226, 244, 255, 0.58)',

    pedalFrameStops: ['#454c57', '#20242c', '#0a0c10'],
    pedalFrameStroke: 'rgba(226, 244, 255, 0.62)',
    pedalFrameStrokePressed: '#ff4d00',
    pedalFaceStops: ['#262b33', '#15181e', '#080a0d'],
    pedalFaceStopsPressed: ['#313742', '#1b1f27', '#0a0d12'],
    pedalLipStops: ['#3d444f', '#191d24', '#080a0e'],
    pedalHoleStops: ['#050608', '#330f00', '#ff4d00'],
    pedalHoleCatchlight: 'rgba(255, 110, 32, 0.92)',
    pedalRibStops: ['#94a3b8', '#e2f4ff', '#ffffff', '#94a3b8'],
    pedalRibGlow: 'rgba(226, 244, 255, 0.55)',
    pedalBottomNotchColor: '#ef4444',

    paddleBevelStops: ['#4b5563', '#22262e', '#0d1015'],
    paddleChevron: '#e2f4ff',
    paddleChevronPressed: '#ff6a1f',
    paddleStrokePressed: '#ff4d00',
    driftCapStops: ['#ff8844', '#ff4d00', '#7c1d00'],
    driftCollarColor: '#dc2626',
    driftGlowRgba: 'rgba(255, 77, 0, 0.42)',
    driftBoltColor: '#e2f4ff',
  },

  'solaris-gt': {
    modelId: 'solaris-gt',
    accentCss: '#c9a65b',
    secondaryAccentCss: '#6f9478',
    deckBorderCss: 'rgba(201, 166, 91, 0.46)',
    deckBgTopCss: '#0f1612',
    deckBgBottomCss: '#070b09',
    ledBarCss: '#d4b266',
    ledGlowRgba: 'rgba(111, 148, 120, 0.34)',

    wheelStyle: 'sage-gold',
    rimBaseStops: ['#2a312c', '#161b18', '#0c0f0d', '#050706'],
    rimArchStops: ['#2f4a37', '#587b61', '#7ca486', '#52735b', '#2b4232'],
    rimTopHighlight: 'rgba(232, 215, 168, 0.56)',
    centerMarkerColor: '#d4b266',
    thumbSwellColor: '#252e28',
    spokeBodyStops: ['#252a27', '#151917', '#0c0e0d', '#1d221f'],
    spokeCrestHighlight: 'rgba(212, 178, 102, 0.34)',
    spokeAccentStroke: '#c9a65b',
    spokeTrimColor: '#c9a65b',
    hubDomeStops: ['#323834', '#1d211e', '#0f1210', '#070807'],
    hubStrokeColor: 'rgba(201, 166, 91, 0.55)',
    hornCapStops: ['#47524b', '#1b211d', '#080b09'],
    hornRingStroke: '#c9a65b',
    hornEmblemColor: '#e5c882',
    buttonBg: '#101412',
    buttonBorder: '#c9a65b',
    buttonFace: '#1e2521',
    lowerArchHighlight: 'rgba(201, 166, 91, 0.45)',

    pedalFrameStops: ['#dfc17d', '#9e7b35', '#423212'],
    pedalFrameStroke: 'rgba(232, 206, 145, 0.72)',
    pedalFrameStrokePressed: '#86b591',
    pedalFaceStops: ['#222924', '#131715', '#070908'],
    pedalFaceStopsPressed: ['#2c362f', '#191f1b', '#090c0a'],
    pedalLipStops: ['#3c453e', '#171c19', '#080a09'],
    pedalHoleStops: ['#040605', '#102116', '#567c60'],
    pedalHoleCatchlight: 'rgba(212, 178, 102, 0.78)',
    pedalRibStops: ['#8a6a2a', '#d4b266', '#f3e1a9', '#7d5f24'],
    pedalBottomNotchColor: '#c9a65b',

    paddleBevelStops: ['#d4b266', '#8d6c2c', '#2b200a'],
    paddleChevron: '#86b591',
    paddleChevronPressed: '#f3e1a9',
    paddleStrokePressed: '#c9a65b',
    driftCapStops: ['#f3e1a9', '#c9a65b', '#70521a'],
    driftCollarColor: '#4f7358',
    driftGlowRgba: 'rgba(201, 166, 91, 0.34)',
    driftBoltColor: '#d4b266',
  },
};

function hexToRgb(hex: number): [number, number, number] {
  return [(hex >> 16) & 255, (hex >> 8) & 255, hex & 255];
}

function mixHex(hex: number, target: number, amount: number): string {
  const [r1, g1, b1] = hexToRgb(hex);
  const [r2, g2, b2] = hexToRgb(target);
  const r = Math.round(r1 + (r2 - r1) * amount);
  const g = Math.round(g1 + (g2 - g1) * amount);
  const b = Math.round(b1 + (b2 - b1) * amount);
  return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
}

/**
 * Returns the bespoke cockpit theme matching the selected supercar model.
 * When the player picks a custom paint swatch other than the model's signature
 * default, the arch & secondary accent subtly harmonize with the chosen paint
 * while preserving the model's distinct wheel/pedal silhouette and trim.
 */
export function getCockpitTheme(
  modelId: SupercarModelId,
  colorId?: string
): CockpitTheme {
  const base = DEFAULT_BASE_THEMES[modelId] ?? DEFAULT_BASE_THEMES['apex-v12'];
  const modelSpec = SUPERCAR_MODELS.find((m) => m.id === modelId);
  if (!colorId || !modelSpec || colorId === modelSpec.defaultColorId) {
    return base;
  }

  const finish = CAR_FINISHES.find((f) => f.id === colorId);
  if (!finish) return base;

  const paintDark = mixHex(finish.hex, 0x05070b, 0.52);
  const paintMid = mixHex(finish.hex, 0x05070b, 0.14);
  const paintLight = mixHex(finish.hex, 0xffffff, 0.24);
  const stripeCss = `#${finish.stripeHex.toString(16).padStart(6, '0')}`;
  const accent =
    modelId === 'phantom-lm'
      ? base.accentCss
      : finish.stripeHex === 0x0f172a || finish.stripeHex === 0x11161e || finish.stripeHex === 0x14181f
      ? finish.css
      : stripeCss;

  return {
    ...base,
    accentCss: accent,
    secondaryAccentCss: finish.css,
    rimArchStops: [paintDark, paintMid, paintLight, paintMid, paintDark],
    centerMarkerColor: accent,
    deckBorderCss: `${accent}80`,
    ledBarCss: accent,
  };
}
