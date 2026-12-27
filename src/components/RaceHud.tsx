import React, { useCallback, useEffect, useState } from 'react';
import {
  ArrowLeftRight,
  Camera,
  ChevronDown,
  ChevronUp,
  Maximize2,
  Pause,
  RotateCcw,
  Settings,
  Smartphone,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  ControlInputState,
  HudSnapshot,
  ScreenLayoutMode,
  SteeringSide,
  SupercarModelId,
  TouchControlMode,
  TouchVisibilityMode,
} from '../game/types';
import {
  AcceleratorPedal3D,
  BrakePedal3D,
  DriftLever3D,
  SteerPaddle3D,
} from './CockpitControls';
import { getCockpitTheme } from './cockpitTheme';
import { SteeringHandle } from './SteeringHandle';

export function formatRaceTime(ms: number | null): string {
  if (ms === null || !Number.isFinite(ms) || ms < 0) return '--:--.--';
  const totalSec = Math.floor(ms / 1000);
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  const hundredths = Math.floor((ms % 1000) / 10);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${String(
    hundredths
  ).padStart(2, '0')}`;
}

function ordinalSuffix(pos: number): string {
  if (pos === 1) return 'ST';
  if (pos === 2) return 'ND';
  if (pos === 3) return 'RD';
  return 'TH';
}

interface RaceHudProps {
  hud: HudSnapshot;
  isMuted: boolean;
  screenLayout: ScreenLayoutMode;
  rotated90: boolean;
  touchControlMode: TouchControlMode;
  touchVisibilityMode: TouchVisibilityMode;
  steeringSide: SteeringSide;
  carModelId: SupercarModelId;
  carColorId: string;
  onToggleMute: () => void;
  onCycleCamera: () => void;
  onTogglePause: () => void;
  onOpenSettings: () => void;
  onRecover: () => void;
  onSelectScreenLayout: (mode: ScreenLayoutMode) => void;
  onTouchInput: (patch: Partial<ControlInputState>) => void;
}

export const RaceHud: React.FC<RaceHudProps> = ({
  hud,
  isMuted,
  screenLayout,
  rotated90,
  touchControlMode,
  touchVisibilityMode,
  steeringSide,
  carModelId,
  carColorId,
  onToggleMute,
  onCycleCamera,
  onTogglePause,
  onOpenSettings,
  onRecover,
  onSelectScreenLayout,
  onTouchInput,
}) => {
  const cockpitTheme = getCockpitTheme(carModelId, carColorId);
  const [hintsCollapsed, setHintsCollapsed] = useState(false);
  const [isTouchDevice, setIsTouchDevice] = useState(false);

  useEffect(() => {
    const checkTouch = () => {
      const coarse =
        typeof window.matchMedia === 'function' &&
        window.matchMedia('(pointer: coarse)').matches;
      setIsTouchDevice(
        coarse || navigator.maxTouchPoints > 0 || 'ontouchstart' in window
      );
    };
    checkTouch();
    window.addEventListener('resize', checkTouch);
    return () => window.removeEventListener('resize', checkTouch);
  }, []);

  const isHalfScreen = screenLayout === 'half-screen';
  const showFloatingTouch =
    !isHalfScreen && (touchVisibilityMode === 'always' || isTouchDevice);
  const touchContainerClass = showFloatingTouch ? 'flex' : isHalfScreen ? 'hidden' : 'flex lg:hidden';

  const handleSteerValue = useCallback(
    (analogSteer: number) => {
      onTouchInput({ analogSteer });
    },
    [onTouchInput]
  );

  const sarikaAhead = hud.sarikaDeltaMeters < 0;
  const sarikaGapAbs = Math.abs(hud.sarikaDeltaMeters);

  // Build SVG polyline points for minimap
  const mapPathPoints = hud.minimapPath
    .map((pt) => `${(pt.x * 116 + 10).toFixed(1)},${(pt.z * 116 + 10).toFixed(1)}`)
    .join(' ');

  return (
    <div className="pointer-events-none absolute inset-0 z-10">
      {/* Subtle red impact vignette on obstacle hit */}
      {hud.hitFlash > 0.02 && (
        <div
          className="pointer-events-none absolute inset-0 border-[6px] border-red-500/70 transition-opacity duration-75"
          style={{ opacity: Math.min(0.85, hud.hitFlash) }}
        />
      )}

      {/* Top Row: Independently anchored so it can NEVER push bottom controls off-screen */}
      <div
        className={`pointer-events-none absolute top-0 left-0 right-0 flex items-start justify-between gap-2 sm:gap-4 ${
          isHalfScreen
            ? 'p-2.5 sm:p-4 pl-[max(0.625rem,env(safe-area-inset-left))] pr-[max(0.625rem,env(safe-area-inset-right))]'
            : 'p-2.5 sm:p-5 [@media(max-height:520px)]:p-2 pl-[max(0.625rem,env(safe-area-inset-left))] pr-[max(0.625rem,env(safe-area-inset-right))]'
        }`}
      >
        {/* Top-Left: Position, Lap, Timers & Sarika Delta */}
        <div
          className={`pointer-events-auto rounded-xl border border-white/12 bg-[#0d121c]/88 shadow-lg ${
            isHalfScreen
              ? 'px-3 py-2 sm:px-4 sm:py-2.5'
              : 'px-3.5 py-2.5 sm:px-4 sm:py-3 [@media(max-height:520px)]:px-2.5 [@media(max-height:520px)]:py-1.5'
          }`}
        >
          <div className={`flex items-baseline ${isHalfScreen ? 'gap-3.5' : 'gap-4 sm:gap-5 [@media(max-height:520px)]:gap-3'}`}>
            <div>
              <div className="text-[10px] sm:text-[11px] font-medium tracking-wide text-slate-400">
                Position
              </div>
              <div
                className={`font-display tabular-nums leading-none font-bold text-white ${
                  isHalfScreen ? 'text-2xl sm:text-3xl' : 'text-2xl sm:text-3xl [@media(max-height:520px)]:text-xl'
                }`}
              >
                {hud.position}
                <span className="ml-0.5 text-xs sm:text-sm font-semibold text-amber-400">
                  {ordinalSuffix(hud.position)}
                </span>
                <span className="ml-1 text-xs sm:text-sm font-medium text-slate-400">
                  /{hud.totalRacers}
                </span>
              </div>
            </div>

            <div className="h-7 w-px bg-white/10" />

            <div>
              <div className="text-[10px] sm:text-[11px] font-medium tracking-wide text-slate-400">
                Lap
              </div>
              <div
                className={`font-display tabular-nums leading-none font-bold text-white ${
                  isHalfScreen ? 'text-2xl sm:text-3xl' : 'text-2xl sm:text-3xl [@media(max-height:520px)]:text-xl'
                }`}
              >
                {hud.lap}
                <span className="ml-1 text-xs sm:text-sm font-medium text-slate-400">
                  /{hud.totalLaps}
                </span>
              </div>
            </div>
          </div>

          <div className="mt-1.5 sm:mt-2 flex flex-wrap items-center gap-x-2 gap-y-0.5 border-t border-white/10 pt-1.5 text-[11px] sm:text-xs text-slate-300 tabular-nums">
            <span>
              <strong className="font-semibold text-white">{formatRaceTime(hud.raceTimeMs)}</strong>
            </span>
            <span aria-hidden="true" className="text-slate-600">·</span>
            <span>
              Best{' '}
              <strong className="font-semibold text-amber-300">
                {formatRaceTime(hud.bestLapMs)}
              </strong>
            </span>
          </div>

          <div className="mt-1 flex items-center gap-1.5 text-[11px] sm:text-xs tabular-nums">
            <span className="inline-block h-2 w-2 rounded-xs bg-red-500" />
            <span className="text-slate-300">
              Sarika:{' '}
              <strong className={sarikaAhead ? 'text-red-400' : 'text-emerald-400'}>
                {sarikaGapAbs === 0
                  ? 'Even'
                  : sarikaAhead
                  ? `${sarikaGapAbs}m ahead`
                  : `${sarikaGapAbs}m behind`}
              </strong>
            </span>
          </div>
        </div>

        {/* Center-Top Callout Banner (transient race events) */}
        {hud.alertMessage && (
          <div className="hidden sm:flex items-center rounded-lg border border-amber-400/40 bg-[#0d121c]/90 px-3.5 py-1.5 shadow-lg">
            <span className="font-display text-xs sm:text-sm font-bold tracking-wider text-amber-400">
              {hud.alertMessage}
            </span>
          </div>
        )}

        {/* Top-Right: Compact Action Buttons + Track Minimap (side-by-side on short landscape phones to leave full space for Steering Handle) */}
        <div className="pointer-events-auto flex flex-col items-end gap-2 [@media(max-height:520px)]:flex-row-reverse [@media(max-height:520px)]:items-start">
          <div className="flex items-center gap-1 rounded-xl border border-white/12 bg-[#0d121c]/88 p-1 sm:p-1.5 shadow-lg">
            <button
              type="button"
              onClick={onCycleCamera}
              title="Switch Camera (C)"
              className="flex h-8 sm:h-9 items-center gap-1 rounded-lg px-2 text-xs font-medium text-slate-200 transition-colors hover:bg-white/10 hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Camera className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-amber-400" />
              <span className="hidden md:inline capitalize">{hud.cameraMode}</span>
            </button>
            <button
              type="button"
              onClick={onRecover}
              title="Recover to Track (R)"
              className="flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-lg text-slate-200 transition-colors hover:bg-white/10 hover:text-white cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            </button>
            <button
              type="button"
              onClick={() =>
                onSelectScreenLayout(
                  screenLayout === 'landscape' ? 'fullscreen' : 'landscape'
                )
              }
              title={
                screenLayout === 'landscape'
                  ? 'Switch to Full Screen'
                  : 'Switch to Aada (Landscape)'
              }
              className={`flex h-8 sm:h-9 items-center gap-1 rounded-lg px-2 text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                screenLayout === 'landscape'
                  ? 'bg-amber-500/20 text-amber-300'
                  : 'text-slate-200 hover:bg-white/10 hover:text-white'
              }`}
            >
              {screenLayout === 'landscape' ? (
                <>
                  <Maximize2 className="h-3.5 w-3.5 text-amber-400" />
                  <span className="hidden sm:inline">Full</span>
                </>
              ) : (
                <>
                  <Smartphone className="h-3.5 w-3.5 rotate-90 text-amber-400" />
                  <span className="hidden sm:inline">Aada</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={onOpenSettings}
              title="Settings (Screen Layout / Steering)"
              className="flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-lg text-slate-200 transition-colors hover:bg-white/10 hover:text-white cursor-pointer"
            >
              <Settings className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-amber-400" />
            </button>
            <button
              type="button"
              onClick={onToggleMute}
              title={isMuted ? 'Unmute Audio (M)' : 'Mute Audio (M)'}
              className="hidden sm:flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-lg text-slate-200 transition-colors hover:bg-white/10 hover:text-white cursor-pointer"
            >
              {isMuted ? (
                <VolumeX className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-slate-400" />
              ) : (
                <Volume2 className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-emerald-400" />
              )}
            </button>
            <button
              type="button"
              onClick={onTogglePause}
              title="Pause Race (P)"
              className="flex h-8 sm:h-9 items-center gap-1 rounded-lg bg-white/10 px-2.5 text-xs font-semibold text-white transition-colors hover:bg-white/20 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Pause className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Pause</span>
            </button>
          </div>

          {/* Live Alpine Track Minimap (only over 3D view when NOT in Half-Screen — Half-Screen shows minimap in bottom deck) */}
          {!isHalfScreen && (
            <div className="hidden sm:block shrink-0 rounded-xl border border-white/12 bg-[#0d121c]/88 p-2 [@media(max-height:520px)]:p-1.5 shadow-lg">
              <svg
                className="block h-[116px] w-[116px] [@media(max-height:520px)]:h-[72px] [@media(max-height:520px)]:w-[72px]"
                viewBox="0 0 136 136"
                aria-label="Track Minimap"
              >
                <polygon
                  points={mapPathPoints}
                  fill="none"
                  stroke="#475569"
                  strokeWidth="7"
                  strokeLinejoin="round"
                />
                <polygon
                  points={mapPathPoints}
                  fill="none"
                  stroke="#cbd5e1"
                  strokeWidth="2.5"
                  strokeLinejoin="round"
                />
                {hud.racers.map((r) => {
                  const cx = r.mapX * 116 + 10;
                  const cy = r.mapZ * 116 + 10;
                  return (
                    <circle
                      key={r.id}
                      cx={cx}
                      cy={cy}
                      r={r.isPlayer ? 5.2 : r.isSarika ? 4.8 : 3.6}
                      fill={r.isPlayer ? '#F59E0B' : r.isSarika ? '#EF4444' : r.colorCss}
                      stroke="#0f172a"
                      strokeWidth="1.5"
                    />
                  );
                })}
              </svg>
              <div className="mt-1 [@media(max-height:520px)]:mt-0.5 flex items-center justify-between px-1 text-[10px] [@media(max-height:520px)]:text-[9px] text-slate-400">
                <span className="flex items-center gap-1">
                  <span className="inline-block h-2 w-2 [@media(max-height:520px)]:h-1.5 [@media(max-height:520px)]:w-1.5 rounded-full bg-amber-400" />
                  You
                </span>
                <span className="flex items-center gap-1">
                  <span className="inline-block h-2 w-2 [@media(max-height:520px)]:h-1.5 [@media(max-height:520px)]:w-1.5 rounded-full bg-red-500" />
                  Sarika
                </span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Bottom Row Over 3D Canvas — ONLY rendered in Landscape / Full Screen modes */}
      {!isHalfScreen && (() => {
        const isRightSteering = steeringSide === 'right';

        const steeringNode = (
          <div className={`pointer-events-auto items-end ${touchContainerClass}`}>
            {touchControlMode === 'handle' ? (
              <SteeringHandle
                rotated90={rotated90}
                theme={cockpitTheme}
                onSteerChange={handleSteerValue}
              />
            ) : (
              <div className="flex items-center gap-2.5 touch-none select-none">
                <SteerPaddle3D
                  direction="left"
                  size="compact"
                  theme={cockpitTheme}
                  ariaLabel="Steer Left"
                  onPressStart={() => onTouchInput({ left: true })}
                  onPressEnd={() => onTouchInput({ left: false })}
                />
                <SteerPaddle3D
                  direction="right"
                  size="compact"
                  theme={cockpitTheme}
                  ariaLabel="Steer Right"
                  onPressStart={() => onTouchInput({ right: true })}
                  onPressEnd={() => onTouchInput({ right: false })}
                />
              </div>
            )}
          </div>
        );

        const pedalsAndSpeedNode = (
          <div
            className={`flex flex-col gap-2 sm:items-end sm:gap-3 ${
              isRightSteering
                ? 'items-start sm:flex-row-reverse'
                : 'items-end sm:flex-row'
            }`}
          >
            <div
              className={`pointer-events-auto order-2 sm:order-1 items-end gap-1.5 sm:gap-2.5 touch-none select-none ${touchContainerClass} ${
                isRightSteering ? 'flex-row-reverse' : 'flex-row'
              }`}
            >
              <BrakePedal3D
                size="compact"
                theme={cockpitTheme}
                ariaLabel="Brake and Reverse"
                onPressStart={() => onTouchInput({ backward: true })}
                onPressEnd={() => onTouchInput({ backward: false })}
              />
              <DriftLever3D
                size="compact"
                theme={cockpitTheme}
                ariaLabel="Drift Boost"
                onPressStart={() => onTouchInput({ drift: true, forward: true })}
                onPressEnd={() => onTouchInput({ drift: false })}
              />
              <AcceleratorPedal3D
                size="compact"
                theme={cockpitTheme}
                ariaLabel="Accelerate"
                onPressStart={() => onTouchInput({ forward: true })}
                onPressEnd={() => onTouchInput({ forward: false })}
              />
            </div>

            <div className="pointer-events-auto order-1 sm:order-2 shrink-0 min-w-[132px] sm:min-w-[190px] [@media(max-height:520px)]:min-w-[144px] rounded-xl border border-white/12 bg-[#0d121c]/88 px-2.5 py-1.5 sm:px-4 sm:py-3 [@media(max-height:520px)]:px-3 [@media(max-height:520px)]:py-2 shadow-lg">
              <div className="flex items-end justify-between gap-3 sm:gap-4 [@media(max-height:520px)]:gap-2.5">
                <div>
                  <div className="font-display tabular-nums text-2xl sm:text-4xl [@media(max-height:520px)]:text-3xl leading-none font-bold text-white">
                    {hud.speedKmh}
                  </div>
                  <div className="mt-0.5 sm:mt-1 text-[10px] sm:text-[11px] font-medium tracking-wider text-slate-400">
                    KM/H
                  </div>
                </div>

                <div className="text-right">
                  <div className="text-[10px] sm:text-[11px] font-medium text-slate-400">Gear</div>
                  <div
                    className="font-display tabular-nums text-lg sm:text-2xl [@media(max-height:520px)]:text-xl leading-none font-bold"
                    style={{ color: cockpitTheme.accentCss }}
                  >
                    {hud.gear}
                  </div>
                </div>
              </div>

              {/* RPM Bar */}
              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                <div
                  className="h-full transition-all duration-75"
                  style={{
                    width: `${Math.round(hud.rpmRatio * 100)}%`,
                    backgroundColor:
                      hud.rpmRatio > 0.85
                        ? '#EF4444'
                        : hud.isBoosting
                        ? '#38BDF8'
                        : '#F59E0B',
                  }}
                />
              </div>

              {/* Drift Boost Gauge */}
              <div className="mt-1.5 flex items-center justify-between text-[10px] sm:text-[11px] text-slate-400">
                <span>
                  {hud.isBoosting
                    ? 'Nitro Boost'
                    : hud.isDrifting
                    ? 'Charging'
                    : 'Drift Boost'}
                </span>
                <span className="tabular-nums font-semibold text-slate-200">
                  {hud.isBoosting ? 'MAX' : `${hud.driftCharge}%`}
                </span>
              </div>
              <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                <div
                  className="h-full transition-all duration-75"
                  style={{
                    width: `${hud.isBoosting ? 100 : hud.driftCharge}%`,
                    backgroundColor: hud.isBoosting
                      ? '#38BDF8'
                      : hud.driftCharge >= 35
                      ? '#10B981'
                      : '#F59E0B',
                  }}
                />
              </div>
            </div>
          </div>
        );

        const hintsNode = !showFloatingTouch && (
          <div className="pointer-events-auto hidden lg:flex flex-col items-start">
            <button
              type="button"
              onClick={() => setHintsCollapsed((v) => !v)}
              className="mb-1 flex items-center gap-1 rounded-t-lg border border-b-0 border-white/12 bg-[#0d121c]/85 px-2.5 py-1 text-[11px] font-medium text-slate-300 hover:text-white cursor-pointer"
            >
              {hintsCollapsed ? (
                <>
                  <ChevronUp className="h-3 w-3" />
                  <span>Controls</span>
                </>
              ) : (
                <>
                  <ChevronDown className="h-3 w-3" />
                  <span>Hide Controls</span>
                </>
              )}
            </button>
            {!hintsCollapsed && (
              <div className="flex items-center gap-3 rounded-lg rounded-tl-none border border-white/12 bg-[#0d121c]/85 px-3.5 py-2 text-xs text-slate-300">
                <span>
                  <strong className="font-semibold text-white">W A S D / Arrows</strong> Drive
                </span>
                <span aria-hidden="true" className="text-slate-600">·</span>
                <span>
                  <strong className="font-semibold text-amber-400">Space</strong> Drift Boost
                </span>
                <span aria-hidden="true" className="text-slate-600">·</span>
                <span>
                  <strong className="font-semibold text-white">C</strong> Camera
                </span>
                <span aria-hidden="true" className="text-slate-600">·</span>
                <span>
                  <strong className="font-semibold text-white">R</strong> Reset
                </span>
              </div>
            )}
          </div>
        );

        return (
          <div className="pointer-events-none absolute bottom-0 left-0 right-0 flex items-end justify-between gap-2 sm:gap-4 p-2.5 sm:p-5 [@media(max-height:520px)]:px-3 [@media(max-height:520px)]:pb-2 pl-[max(0.75rem,env(safe-area-inset-left))] pr-[max(0.75rem,env(safe-area-inset-right))]">
            {isRightSteering ? pedalsAndSpeedNode : steeringNode}
            {hintsNode}
            {isRightSteering ? steeringNode : pedalsAndSpeedNode}
          </div>
        );
      })()}
    </div>
  );
};

// -----------------------------------------------------------------------------
// DEDICATED HALF-SCREEN BOTTOM COCKPIT CONTROL DECK
// Sits cleanly below the 3D canvas so thumbs never obscure the road view
// -----------------------------------------------------------------------------
interface HalfScreenControlDeckProps {
  hud: HudSnapshot;
  touchControlMode: TouchControlMode;
  steeringSide: SteeringSide;
  carModelId: SupercarModelId;
  carColorId: string;
  onToggleSteeringSide: () => void;
  onTouchInput: (patch: Partial<ControlInputState>) => void;
}

export const HalfScreenControlDeck: React.FC<HalfScreenControlDeckProps> = ({
  hud,
  touchControlMode,
  steeringSide,
  carModelId,
  carColorId,
  onToggleSteeringSide,
  onTouchInput,
}) => {
  const cockpitTheme = getCockpitTheme(carModelId, carColorId);
  const handleSteerValue = useCallback(
    (analogSteer: number) => {
      onTouchInput({ analogSteer });
    },
    [onTouchInput]
  );

  const isRightSteering = steeringSide === 'right';

  const mapPathPoints = hud.minimapPath
    .map((pt) => `${(pt.x * 116 + 10).toFixed(1)},${(pt.z * 116 + 10).toFixed(1)}`)
    .join(' ');

  return (
    <div
      className="flex h-[45%] min-h-[264px] max-h-[358px] w-full shrink-0 flex-col border-t-2 select-none touch-none"
      style={{
        borderTopColor: cockpitTheme.deckBorderCss,
        background: `linear-gradient(180deg, ${cockpitTheme.deckBgTopCss} 0%, ${cockpitTheme.deckBgBottomCss} 100%)`,
      }}
    >
      {/* Top Telemetry & Minimap Strip */}
      <div className="flex items-center justify-between gap-3 border-b border-white/10 bg-black/25 px-3 py-1.5 sm:px-6">
        {/* Speed + Gear */}
        <div className="flex items-baseline gap-2.5">
          <div className="font-display tabular-nums text-2xl sm:text-3xl leading-none font-bold text-white">
            {hud.speedKmh}
          </div>
          <span className="text-[10px] font-semibold tracking-wider text-slate-400">KM/H</span>
          <div className="h-4 w-px bg-white/12" />
          <span className="text-[11px] font-medium text-slate-400">
            G
            <strong
              className="ml-0.5 font-display text-base"
              style={{ color: cockpitTheme.accentCss }}
            >
              {hud.gear}
            </strong>
          </span>
        </div>

        {/* Center RPM & Drift Boost Bars */}
        <div className="flex max-w-[230px] flex-1 flex-col gap-1">
          <div className="flex items-center gap-2">
            <span className="w-8 text-[9px] font-semibold uppercase tracking-wider text-slate-400">
              RPM
            </span>
            <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-800">
              <div
                className="h-full transition-all duration-75"
                style={{
                  width: `${Math.round(hud.rpmRatio * 100)}%`,
                  backgroundColor:
                    hud.rpmRatio > 0.85
                      ? '#EF4444'
                      : hud.isBoosting
                      ? '#38BDF8'
                      : '#F59E0B',
                }}
              />
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-8 text-[9px] font-semibold uppercase tracking-wider text-slate-400">
              {hud.isBoosting ? 'BST' : 'DRF'}
            </span>
            <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-800">
              <div
                className="h-full transition-all duration-75"
                style={{
                  width: `${hud.isBoosting ? 100 : hud.driftCharge}%`,
                  backgroundColor: hud.isBoosting
                    ? '#38BDF8'
                    : hud.driftCharge >= 35
                    ? '#10B981'
                    : '#F59E0B',
                }}
              />
            </div>
          </div>
        </div>

        {/* Quick Left/Right Steering Side Swap + Compact Live Minimap */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onToggleSteeringSide}
            aria-label="Swap Steering Left or Right"
            title={
              isRightSteering
                ? 'Steering on Right (Tap to move Left)'
                : 'Steering on Left (Tap to move Right)'
            }
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/12 bg-[#141c2c] text-amber-400 transition-colors hover:bg-white/12 cursor-pointer"
          >
            <ArrowLeftRight className="h-4 w-4" />
          </button>

          <div className="flex items-center rounded-lg border border-white/10 bg-[#080c14] p-1">
            <svg width="44" height="44" viewBox="0 0 136 136" aria-label="Track Minimap">
              <polygon
                points={mapPathPoints}
                fill="none"
                stroke="#475569"
                strokeWidth="10"
                strokeLinejoin="round"
              />
              <polygon
                points={mapPathPoints}
                fill="none"
                stroke="#cbd5e1"
                strokeWidth="3.5"
                strokeLinejoin="round"
              />
              {hud.racers.map((r) => {
                const cx = r.mapX * 116 + 10;
                const cy = r.mapZ * 116 + 10;
                return (
                  <circle
                    key={r.id}
                    cx={cx}
                    cy={cy}
                    r={r.isPlayer ? 7.5 : r.isSarika ? 6.5 : 4.8}
                    fill={r.isPlayer ? '#F59E0B' : r.isSarika ? '#EF4444' : r.colorCss}
                    stroke="#0f172a"
                    strokeWidth="2"
                  />
                );
              })}
            </svg>
          </div>
        </div>
      </div>

      {/* Main Dedicated Thumb Zone: Swaps Steering & Pedals cleanly between Left and Right */}
      <div className="flex flex-1 min-h-0 items-center justify-between gap-2 px-2.5 py-2 sm:px-8">
        {(() => {
          const deckSteering = (
            <div className="flex shrink-0 items-center justify-center">
              {touchControlMode === 'handle' ? (
                <SteeringHandle
                  compact
                  theme={cockpitTheme}
                  onSteerChange={handleSteerValue}
                />
              ) : (
                <div className="flex items-center gap-2 sm:gap-3.5 touch-none select-none">
                  <SteerPaddle3D
                    direction="left"
                    size="deck"
                    theme={cockpitTheme}
                    ariaLabel="Steer Left"
                    onPressStart={() => onTouchInput({ left: true })}
                    onPressEnd={() => onTouchInput({ left: false })}
                  />
                  <SteerPaddle3D
                    direction="right"
                    size="deck"
                    theme={cockpitTheme}
                    ariaLabel="Steer Right"
                    onPressStart={() => onTouchInput({ right: true })}
                    onPressEnd={() => onTouchInput({ right: false })}
                  />
                </div>
              )}
            </div>
          );

          const deckPedals = (
            <div
              className={`flex shrink-0 flex-col gap-1.5 sm:flex-row sm:items-end sm:gap-4 touch-none select-none ${
                isRightSteering
                  ? 'items-start sm:flex-row-reverse'
                  : 'items-end sm:flex-row'
              }`}
            >
              {/* Drift lever sits neatly above pedals on narrow phones so Brake & Gas stay huge! */}
              <div className="flex w-full justify-center sm:hidden">
                <DriftLever3D
                  size="deck"
                  theme={cockpitTheme}
                  ariaLabel="Drift Boost"
                  onPressStart={() => onTouchInput({ drift: true, forward: true })}
                  onPressEnd={() => onTouchInput({ drift: false })}
                />
              </div>

              <div
                className={`flex items-end gap-2 sm:gap-4 ${
                  isRightSteering ? 'flex-row-reverse' : 'flex-row'
                }`}
              >
                <BrakePedal3D
                  size="deck"
                  theme={cockpitTheme}
                  ariaLabel="Brake and Reverse"
                  onPressStart={() => onTouchInput({ backward: true })}
                  onPressEnd={() => onTouchInput({ backward: false })}
                />
                <div className="hidden sm:flex">
                  <DriftLever3D
                    size="deck"
                    theme={cockpitTheme}
                    ariaLabel="Drift Boost"
                    onPressStart={() => onTouchInput({ drift: true, forward: true })}
                    onPressEnd={() => onTouchInput({ drift: false })}
                  />
                </div>
                <AcceleratorPedal3D
                  size="deck"
                  theme={cockpitTheme}
                  ariaLabel="Accelerate"
                  onPressStart={() => onTouchInput({ forward: true })}
                  onPressEnd={() => onTouchInput({ forward: false })}
                />
              </div>
            </div>
          );

          return (
            <>
              {isRightSteering ? deckPedals : deckSteering}

              {/* Desktop Subtle Reference (hidden on phone widths) */}
              <div className="hidden lg:flex flex-col items-center text-center text-xs text-slate-400">
                <span>
                  <strong className="text-slate-200">WASD / Arrows</strong> Drive ·{' '}
                  <strong className="text-amber-400">Space</strong> Drift
                </span>
                <span className="mt-1 text-[11px] text-slate-500">
                  Half-Screen Control Pad — unobstructed 3D road view above
                </span>
              </div>

              {isRightSteering ? deckSteering : deckPedals}
            </>
          );
        })()}
      </div>
    </div>
  );
};
