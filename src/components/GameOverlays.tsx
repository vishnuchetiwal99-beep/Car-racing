import React, { useState } from 'react';
import {
  Camera,
  Disc,
  Flag,
  Gamepad2,
  Maximize2,
  Play,
  RotateCcw,
  Settings,
  ShieldCheck,
  Smartphone,
  Trophy,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  CAR_FINISHES,
  HudSnapshot,
  RacerStanding,
  SavedRecords,
  ScreenLayoutMode,
  SteeringSide,
  SUPERCAR_MODELS,
  SupercarModelId,
  TouchControlMode,
  TouchVisibilityMode,
} from '../game/types';
import { formatRaceTime } from './RaceHud';

const LAYOUT_OPTIONS: Array<{
  id: ScreenLayoutMode;
  label: string;
  sublabel: string;
}> = [
  {
    id: 'half-screen',
    label: 'Half Screen',
    sublabel: 'Top 3D + Bottom Pad',
  },
  {
    id: 'landscape',
    label: 'Aada (Landscape)',
    sublabel: 'Wide Horizontal',
  },
  {
    id: 'fullscreen',
    label: 'Full Screen',
    sublabel: 'Floating Touch',
  },
];

interface StartMenuOverlayProps {
  records: SavedRecords;
  isMuted: boolean;
  onSelectScreenLayout: (mode: ScreenLayoutMode) => void;
  onSelectColor: (colorId: string) => void;
  onSelectModel: (modelId: SupercarModelId) => void;
  onToggleMute: () => void;
  onOpenSettings: () => void;
  onStartRace: () => void;
}

export const StartMenuOverlay: React.FC<StartMenuOverlayProps> = ({
  records,
  isMuted,
  onSelectScreenLayout,
  onSelectColor,
  onSelectModel,
  onToggleMute,
  onOpenSettings,
  onStartRace,
}) => {
  return (
    <div className="pointer-events-none absolute inset-0 z-20 flex items-end justify-start menu-safe-pad">
      <div className="pointer-events-auto max-h-full w-full max-w-[404px] [@media(max-height:520px)]:max-w-[390px] overflow-y-auto touch-pan-y rounded-2xl border border-white/14 bg-[#0d121c]/90 p-4 sm:p-5 [@media(max-height:520px)]:p-3 shadow-2xl">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs [@media(max-height:520px)]:text-[10px] font-medium tracking-wide text-amber-400">
              Sunny Alpine Valley · 3-Lap Circuit
            </p>
            <h1 className="font-display mt-1 [@media(max-height:520px)]:mt-0.5 text-2xl font-bold tracking-tight text-white text-balance sm:text-4xl [@media(max-height:520px)]:text-xl">
              Car Racing Test
            </h1>
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={onOpenSettings}
              aria-label="Open Settings"
              title="Settings (Screen Layout & Steering)"
              className="flex h-10 w-10 [@media(max-height:520px)]:h-8 [@media(max-height:520px)]:w-8 items-center justify-center rounded-lg border border-white/12 bg-white/5 text-slate-200 transition-colors hover:bg-white/12 cursor-pointer"
            >
              <Settings className="h-4 w-4 text-amber-400" />
            </button>
            <button
              type="button"
              onClick={onToggleMute}
              aria-label={isMuted ? 'Unmute Audio' : 'Mute Audio'}
              className="flex h-10 w-10 [@media(max-height:520px)]:h-8 [@media(max-height:520px)]:w-8 items-center justify-center rounded-lg border border-white/12 bg-white/5 text-slate-200 transition-colors hover:bg-white/12 cursor-pointer"
            >
              {isMuted ? (
                <VolumeX className="h-4 w-4 text-slate-400" />
              ) : (
                <Volume2 className="h-4 w-4 text-emerald-400" />
              )}
            </button>
          </div>
        </div>

        <p className="mt-2 [@media(max-height:520px)]:hidden text-xs sm:text-sm leading-relaxed text-slate-300">
          Carve through pine-lined switchbacks, dodge boulders and barriers, and out-drift{' '}
          <strong className="font-semibold text-red-400">Sarika</strong> to claim 1st place.
        </p>

        {/* Phone Screen Layout Mode: Aada (Landscape) / Full Screen */}
        <div className="mt-3.5 [@media(max-height:520px)]:mt-2 border-t border-white/10 pt-3 [@media(max-height:520px)]:pt-2">
          <div className="flex items-center justify-between text-xs [@media(max-height:520px)]:text-[10px] text-slate-300">
            <span className="font-medium text-slate-200">Phone Screen View</span>
            <span className="text-[11px] [@media(max-height:520px)]:text-[10px] text-amber-400">
              {LAYOUT_OPTIONS.find((o) => o.id === records.screenLayout)?.sublabel}
            </span>
          </div>
          <div className="mt-2 [@media(max-height:520px)]:mt-1.5 grid grid-cols-2 gap-1.5">
            {LAYOUT_OPTIONS.filter((opt) => opt.id !== 'half-screen').map((opt) => {
              const active = records.screenLayout === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onSelectScreenLayout(opt.id)}
                  className={`flex flex-col [@media(max-height:520px)]:flex-row items-center justify-center gap-1 [@media(max-height:520px)]:gap-1.5 rounded-xl border px-2 py-2 [@media(max-height:520px)]:py-1 text-center transition-colors cursor-pointer ${
                    active
                      ? 'border-amber-400 bg-amber-500/18 text-white'
                      : 'border-white/12 bg-white/[0.04] text-slate-300 hover:bg-white/[0.08]'
                  }`}
                >
                  {opt.id === 'landscape' && (
                    <Smartphone
                      className={`h-4 w-4 [@media(max-height:520px)]:h-3.5 [@media(max-height:520px)]:w-3.5 rotate-90 ${active ? 'text-amber-400' : 'text-slate-400'}`}
                    />
                  )}
                  {opt.id === 'fullscreen' && (
                    <Maximize2
                      className={`h-4 w-4 [@media(max-height:520px)]:h-3.5 [@media(max-height:520px)]:w-3.5 ${active ? 'text-amber-400' : 'text-slate-400'}`}
                    />
                  )}
                  <span className="text-[11px] font-bold leading-tight">{opt.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Supercar Model Selector */}
        <div className="mt-3.5 [@media(max-height:520px)]:mt-2 border-t border-white/10 pt-3 [@media(max-height:520px)]:pt-2">
          <div className="flex items-center justify-between text-xs [@media(max-height:520px)]:text-[10px] text-slate-300">
            <span className="font-medium text-slate-200">Choose Supercar</span>
            <span className="text-slate-400">
              {SUPERCAR_MODELS.find((m) => m.id === records.carModelId)?.topSpeedKmhLabel}
            </span>
          </div>
          <div className="mt-2 [@media(max-height:520px)]:mt-1.5 grid grid-cols-2 gap-2 [@media(max-height:520px)]:gap-1.5">
            {SUPERCAR_MODELS.map((model) => {
              const active = model.id === records.carModelId;
              return (
                <button
                  key={model.id}
                  type="button"
                  onClick={() => onSelectModel(model.id)}
                  className={`rounded-lg border px-3 py-1.5 [@media(max-height:520px)]:px-2 [@media(max-height:520px)]:py-1 text-left transition-colors cursor-pointer ${
                    active
                      ? 'border-amber-400 bg-amber-500/16 text-white'
                      : 'border-white/12 bg-white/[0.04] text-slate-300 hover:border-white/25 hover:bg-white/[0.08]'
                  }`}
                >
                  <div className="font-display text-xs [@media(max-height:520px)]:text-[11px] font-bold tracking-wide truncate">
                    {model.name}
                  </div>
                  <div className="mt-0.5 [@media(max-height:520px)]:hidden text-[10px] text-slate-400 truncate">
                    {model.archetype}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Paint Finish Selector */}
        <div className="mt-3 [@media(max-height:520px)]:mt-2 border-t border-white/10 pt-3 [@media(max-height:520px)]:pt-2">
          <div className="flex items-center justify-between text-xs [@media(max-height:520px)]:text-[10px] text-slate-300">
            <span className="font-medium text-slate-200">Paint Finish</span>
            <span className="text-slate-400">
              {CAR_FINISHES.find((f) => f.id === records.carColorId)?.name}
            </span>
          </div>
          <div className="mt-2 [@media(max-height:520px)]:mt-1.5 flex flex-wrap items-center gap-2 [@media(max-height:520px)]:gap-1.5">
            {CAR_FINISHES.map((finish) => {
              const active = finish.id === records.carColorId;
              return (
                <button
                  key={finish.id}
                  type="button"
                  onClick={() => onSelectColor(finish.id)}
                  title={finish.name}
                  className={`h-8 w-8 [@media(max-height:520px)]:h-6 [@media(max-height:520px)]:w-6 rounded-lg border-2 transition-transform cursor-pointer ${
                    active
                      ? 'scale-110 border-white shadow-md'
                      : 'border-white/20 hover:scale-105'
                  }`}
                  style={{ backgroundColor: finish.css }}
                />
              );
            })}
          </div>
        </div>

        {/* Clean Unboxed Personal Records */}
        <div className="mt-3.5 [@media(max-height:520px)]:hidden flex flex-wrap items-center gap-x-2.5 gap-y-1 border-t border-white/10 pt-3 text-xs text-slate-400 tabular-nums">
          <span>
            Best Race{' '}
            <strong className="font-semibold text-slate-200">
              {formatRaceTime(records.bestRaceMs)}
            </strong>
          </span>
          <span aria-hidden="true">·</span>
          <span>
            Best Lap{' '}
            <strong className="font-semibold text-slate-200">
              {formatRaceTime(records.bestLapMs)}
            </strong>
          </span>
          <span aria-hidden="true">·</span>
          <span>
            Wins{' '}
            <strong className="font-semibold text-amber-400">
              {records.winsAgainstSarika}
            </strong>
          </span>
        </div>

        {/* Phone Steering Setting Quick Access */}
        <button
          type="button"
          onClick={onOpenSettings}
          className="mt-3 [@media(max-height:520px)]:mt-2 flex w-full items-center justify-between rounded-xl border border-white/12 bg-white/[0.04] px-3 py-2 [@media(max-height:520px)]:px-2.5 [@media(max-height:520px)]:py-1.5 text-left transition-colors hover:border-amber-400/50 hover:bg-white/[0.08] cursor-pointer"
        >
          <span className="flex items-center gap-2 text-xs [@media(max-height:520px)]:text-[11px] text-slate-200">
            <Smartphone className="h-4 w-4 [@media(max-height:520px)]:h-3.5 [@media(max-height:520px)]:w-3.5 text-amber-400" />
            <span>
              Steering:{' '}
              <strong className="font-semibold text-white">
                {records.touchControlMode === 'handle' ? '3D Handle' : '3D Paddles'} ·{' '}
                {records.steeringSide === 'right' ? 'Right' : 'Left'}
              </strong>
            </span>
          </span>
          <span className="text-[11px] [@media(max-height:520px)]:text-[10px] font-semibold text-amber-400">Settings</span>
        </button>

        {/* Controls Quick Reference */}
        <div className="mt-2 hidden sm:block [@media(max-height:520px)]:hidden text-[11px] text-slate-400">
          Drive <strong className="text-slate-200">WASD / Arrows</strong> · Drift{' '}
          <strong className="text-amber-400">Space</strong> · Cam{' '}
          <strong className="text-slate-200">C</strong>
        </div>

        <button
          type="button"
          onClick={onStartRace}
          className="mt-3.5 [@media(max-height:520px)]:mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-amber-500 px-5 py-3 [@media(max-height:520px)]:py-2 text-sm [@media(max-height:520px)]:text-xs font-bold text-slate-950 transition-colors hover:bg-amber-400 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Play className="h-4 w-4 fill-current" />
          <span>Start Race</span>
        </button>
      </div>
    </div>
  );
};

interface CountdownOverlayProps {
  value: number;
}

export const CountdownOverlay: React.FC<CountdownOverlayProps> = ({ value }) => {
  return (
    <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center">
      <div className="rounded-2xl border border-white/15 bg-[#0d121c]/82 px-10 py-6 text-center shadow-2xl">
        <div className="text-xs font-semibold tracking-widest text-amber-400 uppercase">
          Get Ready
        </div>
        <div className="font-display tabular-nums mt-1 text-7xl font-bold text-white">
          {value}
        </div>
      </div>
    </div>
  );
};

interface PauseModalProps {
  isMuted: boolean;
  cameraMode: HudSnapshot['cameraMode'];
  touchControlMode: TouchControlMode;
  onResume: () => void;
  onRestart: () => void;
  onCycleCamera: () => void;
  onToggleMute: () => void;
  onOpenSettings: () => void;
  onQuitToMenu: () => void;
}

export const PauseModal: React.FC<PauseModalProps> = ({
  isMuted,
  cameraMode,
  touchControlMode,
  onResume,
  onRestart,
  onCycleCamera,
  onToggleMute,
  onOpenSettings,
  onQuitToMenu,
}) => {
  return (
    <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/55 p-4 [@media(max-height:520px)]:p-2">
      <div className="max-h-full w-full max-w-sm overflow-y-auto touch-pan-y rounded-2xl border border-white/15 bg-[#0d121c]/95 p-5 sm:p-6 [@media(max-height:520px)]:p-3.5 shadow-2xl">
        <h2 className="font-display text-2xl [@media(max-height:520px)]:text-xl font-bold text-white">Race Paused</h2>
        <p className="mt-1 [@media(max-height:520px)]:hidden text-xs text-slate-400">
          Sarika and the pack are waiting on the mountain pass.
        </p>

        <div className="mt-5 [@media(max-height:520px)]:mt-3 flex flex-col gap-2.5 [@media(max-height:520px)]:gap-2">
          <button
            type="button"
            onClick={onResume}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-amber-500 px-4 py-2.5 text-sm font-bold text-slate-950 transition-colors hover:bg-amber-400 cursor-pointer"
          >
            <Play className="h-4 w-4 fill-current" />
            <span>Resume Race</span>
          </button>

          <button
            type="button"
            onClick={onRestart}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/12 bg-white/5 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-white/12 cursor-pointer"
          >
            <RotateCcw className="h-4 w-4" />
            <span>Restart Race</span>
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            className="flex w-full items-center justify-between rounded-xl border border-white/12 bg-white/5 px-4 py-2.5 text-xs font-semibold text-slate-200 transition-colors hover:bg-white/12 cursor-pointer"
          >
            <span className="flex items-center gap-2">
              <Settings className="h-4 w-4 text-amber-400" />
              <span>Settings</span>
            </span>
            <span className="text-amber-300">
              {touchControlMode === 'handle' ? 'Handle' : 'Buttons'}
            </span>
          </button>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={onCycleCamera}
              className="rounded-xl border border-white/12 bg-white/5 px-3 py-2 text-xs font-semibold text-slate-200 transition-colors hover:bg-white/12 capitalize cursor-pointer"
            >
              Cam: {cameraMode}
            </button>
            <button
              type="button"
              onClick={onToggleMute}
              className="rounded-xl border border-white/12 bg-white/5 px-3 py-2 text-xs font-semibold text-slate-200 transition-colors hover:bg-white/12 cursor-pointer"
            >
              Audio: {isMuted ? 'Muted' : 'On'}
            </button>
          </div>

          <button
            type="button"
            onClick={onQuitToMenu}
            className="mt-1 rounded-xl px-4 py-2 text-xs font-medium text-slate-400 transition-colors hover:bg-white/5 hover:text-white cursor-pointer"
          >
            Back to Starting Grid
          </button>
        </div>
      </div>
    </div>
  );
};

interface SettingsModalProps {
  screenLayout: ScreenLayoutMode;
  touchControlMode: TouchControlMode;
  touchVisibilityMode: TouchVisibilityMode;
  steeringSide: SteeringSide;
  cameraMode: HudSnapshot['cameraMode'];
  isMuted: boolean;
  onSelectScreenLayout: (mode: ScreenLayoutMode) => void;
  onSelectTouchMode: (mode: TouchControlMode) => void;
  onSelectVisibilityMode: (mode: TouchVisibilityMode) => void;
  onSelectSteeringSide: (side: SteeringSide) => void;
  onCycleCamera: () => void;
  onToggleMute: () => void;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  screenLayout,
  touchControlMode,
  touchVisibilityMode,
  steeringSide,
  cameraMode,
  isMuted,
  onSelectScreenLayout,
  onSelectTouchMode,
  onSelectVisibilityMode,
  onSelectSteeringSide,
  onCycleCamera,
  onToggleMute,
  onClose,
}) => {
  const [showPrivacy, setShowPrivacy] = useState(false);

  return (
    <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/65 p-4 [@media(max-height:520px)]:p-2">
      <div className="max-h-full w-full max-w-md overflow-y-auto touch-pan-y rounded-2xl border border-white/15 bg-[#0d121c]/95 p-5 sm:p-6 [@media(max-height:520px)]:p-3.5 shadow-2xl">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Settings className="h-5 w-5 text-amber-400" />
            <h2 className="font-display text-xl [@media(max-height:520px)]:text-lg font-bold text-white">Game Settings</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Settings"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/12 bg-white/5 text-slate-300 transition-colors hover:bg-white/12 hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Phone Screen Layout Mode */}
        <div className="mt-4">
          <div className="text-xs font-semibold uppercase tracking-wider text-slate-300">
            Phone Screen Layout
          </div>
          <p className="mt-1 text-xs text-slate-400">
            Choose Aada (Landscape) or Full Screen view.
          </p>
          <div className="mt-2.5 grid grid-cols-2 gap-2">
            {LAYOUT_OPTIONS.filter((opt) => opt.id !== 'half-screen').map((opt) => {
              const active = screenLayout === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onSelectScreenLayout(opt.id)}
                  className={`flex flex-col items-center justify-center gap-1 rounded-xl border px-2.5 py-2.5 text-center transition-colors cursor-pointer ${
                    active
                      ? 'border-amber-400 bg-amber-500/18 text-white'
                      : 'border-white/12 bg-white/[0.04] text-slate-300 hover:bg-white/[0.08]'
                  }`}
                >
                  {opt.id === 'landscape' && (
                    <Smartphone
                      className={`h-4 w-4 rotate-90 ${active ? 'text-amber-400' : 'text-slate-400'}`}
                    />
                  )}
                  {opt.id === 'fullscreen' && (
                    <Maximize2
                      className={`h-4 w-4 ${active ? 'text-amber-400' : 'text-slate-400'}`}
                    />
                  )}
                  <span className="text-xs font-bold leading-tight">{opt.label}</span>
                  <span className="text-[10px] text-slate-400 leading-tight">{opt.sublabel}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Phone Steering Mode: Buttons vs Steering Handle */}
        <div className="mt-4 border-t border-white/10 pt-4">
          <div className="text-xs font-semibold uppercase tracking-wider text-slate-300">
            Phone Steering Style
          </div>
          <p className="mt-1 text-xs text-slate-400">
            Choose Left/Right buttons or a rotating Steering Wheel Handle.
          </p>

          <div className="mt-3 grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => onSelectTouchMode('buttons')}
              className={`flex flex-col items-start rounded-xl border p-3.5 text-left transition-colors cursor-pointer ${
                touchControlMode === 'buttons'
                  ? 'border-amber-400 bg-amber-500/16 text-white'
                  : 'border-white/12 bg-white/[0.04] text-slate-300 hover:border-white/25 hover:bg-white/[0.08]'
              }`}
            >
              <div className="flex w-full items-center justify-between">
                <Gamepad2
                  className={`h-5 w-5 ${
                    touchControlMode === 'buttons' ? 'text-amber-400' : 'text-slate-400'
                  }`}
                />
                {touchControlMode === 'buttons' && (
                  <span className="text-[10px] font-bold uppercase text-amber-400">Active</span>
                )}
              </div>
              <div className="font-display mt-2 text-sm font-bold">Buttons</div>
              <div className="mt-0.5 text-[11px] text-slate-400">
                3D Left / Right steering paddles
              </div>
            </button>

            <button
              type="button"
              onClick={() => onSelectTouchMode('handle')}
              className={`flex flex-col items-start rounded-xl border p-3.5 text-left transition-colors cursor-pointer ${
                touchControlMode === 'handle'
                  ? 'border-amber-400 bg-amber-500/16 text-white'
                  : 'border-white/12 bg-white/[0.04] text-slate-300 hover:border-white/25 hover:bg-white/[0.08]'
              }`}
            >
              <div className="flex w-full items-center justify-between">
                <Disc
                  className={`h-5 w-5 ${
                    touchControlMode === 'handle' ? 'text-amber-400' : 'text-slate-400'
                  }`}
                />
                {touchControlMode === 'handle' && (
                  <span className="text-[10px] font-bold uppercase text-amber-400">Active</span>
                )}
              </div>
              <div className="font-display mt-2 text-sm font-bold">Steering Handle</div>
              <div className="mt-0.5 text-[11px] text-slate-400">
                3D rotating GT steering wheel
              </div>
            </button>
          </div>
        </div>

        {/* Steering Position: Left Side vs Right Side */}
        <div className="mt-4 border-t border-white/10 pt-4">
          <div className="text-xs font-semibold uppercase tracking-wider text-slate-300">
            Handle / Steering Side
          </div>
          <p className="mt-1 text-xs text-slate-400">
            Place steering on Left or Right side (pedals move to the opposite side).
          </p>
          <div className="mt-2 grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => onSelectSteeringSide('left')}
              className={`rounded-xl border px-3 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                steeringSide === 'left'
                  ? 'border-amber-400 bg-amber-500/16 text-white'
                  : 'border-white/12 bg-white/[0.04] text-slate-300 hover:bg-white/[0.08]'
              }`}
            >
              Left Side
            </button>
            <button
              type="button"
              onClick={() => onSelectSteeringSide('right')}
              className={`rounded-xl border px-3 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                steeringSide === 'right'
                  ? 'border-amber-400 bg-amber-500/16 text-white'
                  : 'border-white/12 bg-white/[0.04] text-slate-300 hover:bg-white/[0.08]'
              }`}
            >
              Right Side
            </button>
          </div>
        </div>

        {/* On-Screen Touch Overlay Display Mode (applies to Landscape & Full Screen) */}
        {screenLayout !== 'half-screen' && (
          <div className="mt-4 border-t border-white/10 pt-4">
            <div className="text-xs font-semibold uppercase tracking-wider text-slate-300">
              On-Screen Controls
            </div>
            <div className="mt-2 grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => onSelectVisibilityMode('auto')}
                className={`rounded-xl border px-3 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                  touchVisibilityMode === 'auto'
                    ? 'border-amber-400 bg-amber-500/16 text-white'
                    : 'border-white/12 bg-white/[0.04] text-slate-300 hover:bg-white/[0.08]'
                }`}
              >
                Auto (Phone / Touch)
              </button>
              <button
                type="button"
                onClick={() => onSelectVisibilityMode('always')}
                className={`rounded-xl border px-3 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                  touchVisibilityMode === 'always'
                    ? 'border-amber-400 bg-amber-500/16 text-white'
                    : 'border-white/12 bg-white/[0.04] text-slate-300 hover:bg-white/[0.08]'
                }`}
              >
                Always Show
              </button>
            </div>
          </div>
        )}

        {/* Camera & Sound Quick Controls */}
        <div className="mt-4 grid grid-cols-2 gap-2.5 border-t border-white/10 pt-4">
          <button
            type="button"
            onClick={onCycleCamera}
            className="flex items-center justify-center gap-2 rounded-xl border border-white/12 bg-white/5 px-3 py-2.5 text-xs font-semibold text-slate-200 transition-colors hover:bg-white/12 capitalize cursor-pointer"
          >
            <Camera className="h-4 w-4 text-amber-400" />
            <span>Cam: {cameraMode}</span>
          </button>
          <button
            type="button"
            onClick={onToggleMute}
            className="flex items-center justify-center gap-2 rounded-xl border border-white/12 bg-white/5 px-3 py-2.5 text-xs font-semibold text-slate-200 transition-colors hover:bg-white/12 cursor-pointer"
          >
            {isMuted ? (
              <VolumeX className="h-4 w-4 text-slate-400" />
            ) : (
              <Volume2 className="h-4 w-4 text-emerald-400" />
            )}
            <span>Audio: {isMuted ? 'Muted' : 'On'}</span>
          </button>
        </div>

        {/* Privacy & App Info Disclosure (App Store Data Safety / Policy transparency) */}
        <div className="mt-4 border-t border-white/10 pt-4">
          <button
            type="button"
            onClick={() => setShowPrivacy((v) => !v)}
            className="flex w-full items-center justify-between rounded-xl border border-white/12 bg-white/[0.04] px-3 py-2.5 text-xs font-semibold text-slate-200 transition-colors hover:bg-white/[0.08] cursor-pointer"
          >
            <span className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-emerald-400" />
              <span>Privacy &amp; App Info</span>
            </span>
            <span className="text-[11px] text-slate-400">
              {showPrivacy ? 'Hide' : 'View'}
            </span>
          </button>

          {showPrivacy && (
            <div className="mt-2.5 rounded-xl border border-white/10 bg-black/30 p-3 text-[11px] leading-relaxed text-slate-300 space-y-1.5">
              <div className="font-semibold text-white">
                Car Racing Test · <span className="text-slate-400 font-normal">com.carracingtest.app</span>
              </div>
              <p>
                Game records, best lap times, and car preferences are saved locally on your device only.
                This app does not request camera, microphone, contacts, SMS, or GPS location permissions.
              </p>
              <p>
                Ads are served via Google AdMob, which may use your device Advertising ID and basic
                diagnostics under Google&apos;s Privacy Policy and AdMob terms.
              </p>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={onClose}
          className="mt-5 w-full rounded-xl bg-amber-500 px-4 py-2.5 text-sm font-bold text-slate-950 transition-colors hover:bg-amber-400 cursor-pointer"
        >
          Done
        </button>
      </div>
    </div>
  );
};

interface FinishModalProps {
  standings: RacerStanding[];
  bestLapMs: number | null;
  totalRaceMs: number;
  isNewBestRace: boolean;
  showRewardedButton?: boolean;
  rewardEarned?: boolean;
  onWatchRewardedAd?: () => void;
  onRaceAgain: () => void;
  onBackToMenu: () => void;
}

export const FinishModal: React.FC<FinishModalProps> = ({
  standings,
  bestLapMs,
  totalRaceMs,
  isNewBestRace,
  showRewardedButton = false,
  rewardEarned = false,
  onWatchRewardedAd,
  onRaceAgain,
  onBackToMenu,
}) => {
  const player = standings.find((s) => s.isPlayer);
  const sarika = standings.find((s) => s.isSarika);
  const beatSarika = (player?.position ?? 4) < (sarika?.position ?? 1);
  const wonFirst = player?.position === 1;

  const headline = wonFirst
    ? '1st Place Victory!'
    : beatSarika
    ? `Finished #${player?.position} — Beat Sarika!`
    : `Finished #${player?.position} — Sarika P${sarika?.position}`;

  return (
    <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/50 p-4 [@media(max-height:520px)]:p-2">
      <div className="max-h-full w-full max-w-md overflow-y-auto touch-pan-y rounded-2xl border border-white/15 bg-[#0d121c]/95 p-5 sm:p-6 [@media(max-height:520px)]:p-3.5 shadow-2xl">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            {wonFirst ? (
              <Trophy className="h-6 w-6 [@media(max-height:520px)]:h-5 [@media(max-height:520px)]:w-5 text-amber-400" />
            ) : (
              <Flag className="h-6 w-6 [@media(max-height:520px)]:h-5 [@media(max-height:520px)]:w-5 text-slate-300" />
            )}
            <h2 className="font-display text-2xl [@media(max-height:520px)]:text-lg font-bold text-white">{headline}</h2>
          </div>
        </div>

        <div className="mt-2 [@media(max-height:520px)]:mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-300 tabular-nums">
          <span>
            Total Time <strong className="text-white">{formatRaceTime(totalRaceMs)}</strong>
          </span>
          <span aria-hidden="true" className="text-slate-600">·</span>
          <span>
            Best Lap <strong className="text-amber-300">{formatRaceTime(bestLapMs)}</strong>
          </span>
          {isNewBestRace && (
            <>
              <span aria-hidden="true" className="text-slate-600">·</span>
              <strong className="text-emerald-400">New Personal Best</strong>
            </>
          )}
        </div>

        {/* Standings Table */}
        <div className="mt-4 [@media(max-height:520px)]:mt-2.5 overflow-hidden rounded-xl border border-white/10 bg-white/[0.03]">
          {standings.map((r) => (
            <div
              key={r.id}
              className={`flex items-center justify-between border-b border-white/8 px-4 py-2.5 [@media(max-height:520px)]:px-3 [@media(max-height:520px)]:py-1.5 text-sm [@media(max-height:520px)]:text-xs last:border-b-0 ${
                r.isPlayer ? 'bg-amber-500/12' : ''
              }`}
            >
              <div className="flex items-center gap-3">
                <span className="font-display tabular-nums w-5 text-center font-bold text-slate-400">
                  {r.position}
                </span>
                <span
                  className="inline-block h-2.5 w-2.5 rounded-xs"
                  style={{ backgroundColor: r.colorCss }}
                />
                <span
                  className={`font-medium ${
                    r.isPlayer
                      ? 'text-amber-300 font-semibold'
                      : r.isSarika
                      ? 'text-red-300 font-semibold'
                      : 'text-slate-200'
                  }`}
                >
                  {r.name}
                  {r.isSarika ? ' (Rival)' : ''}
                </span>
              </div>
              <span className="font-display tabular-nums text-xs font-semibold text-slate-300">
                {formatRaceTime(r.finishTimeMs)}
              </span>
            </div>
          ))}
        </div>

        {showRewardedButton && onWatchRewardedAd && (
          rewardEarned ? (
            <div className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl border border-emerald-400/50 bg-emerald-500/20 px-4 py-2 text-xs font-semibold text-emerald-300">
              <span>Full Nitro Ready for Next Race!</span>
            </div>
          ) : (
            <button
              type="button"
              onClick={onWatchRewardedAd}
              className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl border border-emerald-400/40 bg-emerald-500/15 px-4 py-2 text-xs font-semibold text-emerald-300 transition-colors hover:bg-emerald-500/25 cursor-pointer"
            >
              <span>Watch Ad: Full Nitro Next Race</span>
            </button>
          )
        )}

        <div className="mt-5 flex items-center gap-3">
          <button
            type="button"
            onClick={onRaceAgain}
            className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-amber-500 px-4 py-2.5 text-sm font-bold text-slate-950 transition-colors hover:bg-amber-400 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="h-4 w-4" />
            <span>Race Again</span>
          </button>
          <button
            type="button"
            onClick={onBackToMenu}
            className="rounded-xl border border-white/12 bg-white/5 px-4 py-2.5 text-sm font-semibold text-slate-200 transition-colors hover:bg-white/12 whitespace-nowrap shrink-0 cursor-pointer"
          >
            Garage
          </button>
        </div>
      </div>
    </div>
  );
};
