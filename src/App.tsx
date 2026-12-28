import { useCallback, useEffect, useRef, useState } from 'react';
import {
  CountdownOverlay,
  FinishModal,
  PauseModal,
  SettingsModal,
  StartMenuOverlay,
} from './components/GameOverlays';
import { HalfScreenControlDeck, RaceHud } from './components/RaceHud';
import {
  hideBannerAd,
  initAdMob,
  isNativeAdMobAvailable,
  showBannerAd,
  showInterstitialAd,
  showRewardedAd,
} from './game/admob';
import { RaceEngine, TOTAL_LAPS } from './game/engine';
import { loadSavedRecords, saveRecords } from './game/storage';
import {
  ControlInputState,
  HudSnapshot,
  RacerStanding,
  SavedRecords,
  ScreenLayoutMode,
  SteeringSide,
  SUPERCAR_MODELS,
  SupercarModelId,
  TouchControlMode,
  TouchVisibilityMode,
} from './game/types';

const INITIAL_HUD: HudSnapshot = {
  phase: 'menu',
  speedKmh: 0,
  rpmRatio: 0.12,
  gear: 1,
  driftCharge: 0,
  isDrifting: false,
  isBoosting: false,
  lap: 1,
  totalLaps: TOTAL_LAPS,
  position: 4,
  totalRacers: 4,
  raceTimeMs: 0,
  currentLapMs: 0,
  bestLapMs: null,
  countdownValue: 3,
  hitFlash: 0,
  racers: [],
  cameraMode: 'chase',
  minimapPath: [],
  alertMessage: null,
  sarikaDeltaMeters: 0,
};

interface AndroidPlatformBridge {
  setLandscape?: (landscape: boolean) => void;
  exitApp?: () => void;
}

declare global {
  interface Window {
    AndroidPlatform?: AndroidPlatformBridge;
    __onAndroidBack?: () => boolean;
    __onAppBackground?: () => void;
    __onAppForeground?: () => void;
    __onAdMobRewardEarned?: () => void;
  }
}

function tryLockLandscapeOrientation(enable: boolean): void {
  try {
    const androidPlatform =
      typeof window !== 'undefined' ? window.AndroidPlatform : undefined;
    if (androidPlatform?.setLandscape) {
      androidPlatform.setLandscape(enable);
      return;
    }

    const orientationApi = screen.orientation as ScreenOrientation & {
      lock?: (orientation: string) => Promise<void>;
      unlock?: () => void;
    };
    if (enable) {
      if (document.documentElement.requestFullscreen && !document.fullscreenElement) {
        document.documentElement
          .requestFullscreen()
          .then(() => orientationApi?.lock?.('landscape').catch(() => {}))
          .catch(() => {
            orientationApi?.lock?.('landscape').catch(() => {});
          });
      } else {
        orientationApi?.lock?.('landscape').catch(() => {});
      }
    } else {
      orientationApi?.unlock?.();
      if (document.fullscreenElement && document.exitFullscreen) {
        document.exitFullscreen().catch(() => {});
      }
    }
  } catch {
    // Graceful fallback: CSS rotated90 layout handles orientation automatically
  }
}

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<RaceEngine | null>(null);

  const [records, setRecords] = useState<SavedRecords>(() => loadSavedRecords());
  const recordsRef = useRef(records);
  recordsRef.current = records;

  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [isMuted, setIsMuted] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [contextLost, setContextLost] = useState(false);
  const [engineError, setEngineError] = useState<string | null>(null);
  const [isPortrait, setIsPortrait] = useState(() =>
    typeof window !== 'undefined' ? window.innerHeight > window.innerWidth : false
  );
  const [finishSummary, setFinishSummary] = useState<{
    standings: RacerStanding[];
    bestLapMs: number | null;
    totalRaceMs: number;
    isNewBestRace: boolean;
  } | null>(null);
  const [rewardNitroReady, setRewardNitroReady] = useState(false);
  const rewardNitroRef = useRef(false);
  rewardNitroRef.current = rewardNitroReady;

  const hasNativeOrientation =
    typeof window !== 'undefined' && Boolean(window.AndroidPlatform?.setLandscape);
  const rotated90 =
    records.screenLayout === 'landscape' && isPortrait && !hasNativeOrientation;
  const showHalfScreenDeck =
    records.screenLayout === 'half-screen' &&
    (hud.phase === 'countdown' || hud.phase === 'racing' || hud.phase === 'paused');

  useEffect(() => {
    const updateOrientation = () => {
      setIsPortrait(window.innerHeight > window.innerWidth);
      engineRef.current?.notifyResize();
    };
    window.addEventListener('resize', updateOrientation);
    window.visualViewport?.addEventListener('resize', updateOrientation);
    return () => {
      window.removeEventListener('resize', updateOrientation);
      window.visualViewport?.removeEventListener('resize', updateOrientation);
    };
  }, []);

  const handleRaceFinish = useCallback(
    (standings: RacerStanding[], playerBestLapMs: number | null, totalRaceMs: number) => {
      const prev = recordsRef.current;
      const playerPos = standings.find((s) => s.isPlayer)?.position ?? 4;
      const sarikaPos = standings.find((s) => s.isSarika)?.position ?? 1;
      const beatSarika = playerPos < sarikaPos;

      const isNewBestRace =
        prev.bestRaceMs === null || totalRaceMs < prev.bestRaceMs;
      const updated: SavedRecords = {
        ...prev,
        bestRaceMs: isNewBestRace ? totalRaceMs : prev.bestRaceMs,
        bestLapMs:
          playerBestLapMs !== null &&
          (prev.bestLapMs === null || playerBestLapMs < prev.bestLapMs)
            ? playerBestLapMs
            : prev.bestLapMs,
        winsAgainstSarika: prev.winsAgainstSarika + (beatSarika ? 1 : 0),
        totalRaces: prev.totalRaces + 1,
      };
      saveRecords(updated);
      setRecords(updated);
      setFinishSummary({
        standings,
        bestLapMs: playerBestLapMs,
        totalRaceMs,
        isNewBestRace,
      });
      void showInterstitialAd();
    },
    []
  );

  // Initialize Three.js RaceEngine once inside dedicated mountRef container
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let engine: RaceEngine | null = null;
    try {
      engine = new RaceEngine({
        container,
        initialColorId: recordsRef.current.carColorId,
        initialModelId: recordsRef.current.carModelId,
        onHudUpdate: setHud,
        onRaceFinish: handleRaceFinish,
        onContextLostChange: setContextLost,
      });
      engineRef.current = engine;
      setEngineError(null);
    } catch (err) {
      setEngineError(
        err instanceof Error
          ? err.message
          : '3D graphics could not start on this device.'
      );
    }

    return () => {
      engine?.dispose();
      engineRef.current = null;
    };
  }, [handleRaceFinish]);

  // Initialize native AdMob bridge and saved orientation once on launch
  useEffect(() => {
    void initAdMob();
    if (recordsRef.current.screenLayout === 'landscape') {
      tryLockLandscapeOrientation(true);
    }
  }, []);

  // Pause audio & racing cleanly when backgrounded, locked, or showing a full-screen ad
  useEffect(() => {
    const handleBackground = () => {
      engineRef.current?.pauseIfRacing();
      engineRef.current?.suspendAudio();
    };
    const handleForeground = () => {
      engineRef.current?.resumeAudio();
    };
    const handleVisibility = () => {
      if (document.hidden) {
        handleBackground();
      } else {
        handleForeground();
      }
    };
    window.__onAppBackground = handleBackground;
    window.__onAppForeground = handleForeground;
    window.__onAdMobRewardEarned = () => {
      setRewardNitroReady(true);
    };
    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('pagehide', handleBackground);
    return () => {
      delete window.__onAppBackground;
      delete window.__onAppForeground;
      delete window.__onAdMobRewardEarned;
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('pagehide', handleBackground);
    };
  }, []);

  // Keep banner ads strictly on non-driving screens so controls and road stay clear
  useEffect(() => {
    if (hud.phase === 'menu' || hud.phase === 'paused' || hud.phase === 'finished') {
      void showBannerAd();
    } else {
      void hideBannerAd();
    }
  }, [hud.phase]);

  // Keep WebGL viewport synchronized after layout shifts (Half Screen <-> Aada <-> Full)
  useEffect(() => {
    const rafId = requestAnimationFrame(() => {
      engineRef.current?.notifyResize();
    });
    return () => cancelAnimationFrame(rafId);
  }, [records.screenLayout, hud.phase, rotated90]);

  // Single-player keyboard bindings: both WASD and Arrow keys drive Player 1
  useEffect(() => {
    const handleKey = (e: KeyboardEvent, pressed: boolean) => {
      const engine = engineRef.current;
      if (!engine) return;

      const code = e.code;
      if (
        code === 'ArrowUp' ||
        code === 'ArrowDown' ||
        code === 'ArrowLeft' ||
        code === 'ArrowRight' ||
        code === 'Space'
      ) {
        e.preventDefault();
      }

      if (code === 'KeyW' || code === 'ArrowUp') {
        engine.setInput({ forward: pressed });
      } else if (code === 'KeyS' || code === 'ArrowDown') {
        engine.setInput({ backward: pressed });
      } else if (code === 'KeyA' || code === 'ArrowLeft') {
        engine.setInput({ left: pressed });
      } else if (code === 'KeyD' || code === 'ArrowRight') {
        engine.setInput({ right: pressed });
      } else if (code === 'Space') {
        engine.setInput({ drift: pressed });
      } else if (pressed && !e.repeat) {
        if (code === 'KeyC') {
          engine.cycleCameraMode();
        } else if (code === 'KeyR') {
          engine.recoverPlayerToTrack();
        } else if (code === 'KeyP' || code === 'Escape') {
          engine.togglePause();
        } else if (code === 'KeyM') {
          const next = !engine.isAudioMuted();
          engine.setAudioMuted(next);
          setIsMuted(next);
        }
      }
    };

    const onDown = (e: KeyboardEvent) => handleKey(e, true);
    const onUp = (e: KeyboardEvent) => handleKey(e, false);
    const onBlur = () => {
      engineRef.current?.setInput({
        forward: false,
        backward: false,
        left: false,
        right: false,
        drift: false,
        analogSteer: 0,
      });
    };

    window.addEventListener('keydown', onDown);
    window.addEventListener('keyup', onUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onDown);
      window.removeEventListener('keyup', onUp);
      window.removeEventListener('blur', onBlur);
    };
  }, []);

  const handleSelectColor = useCallback((colorId: string) => {
    engineRef.current?.setPlayerPaint(colorId);
    setRecords((prev) => {
      const next = { ...prev, carColorId: colorId };
      saveRecords(next);
      return next;
    });
  }, []);

  const handleSelectModel = useCallback((modelId: SupercarModelId) => {
    const spec = SUPERCAR_MODELS.find((m) => m.id === modelId);
    const defaultColor = spec?.defaultColorId ?? 'sky-orange';
    engineRef.current?.setPlayerModel(modelId);
    engineRef.current?.setPlayerPaint(defaultColor);
    setRecords((prev) => {
      const next = { ...prev, carModelId: modelId, carColorId: defaultColor };
      saveRecords(next);
      return next;
    });
  }, []);

  const handleSelectScreenLayout = useCallback((screenLayout: ScreenLayoutMode) => {
    tryLockLandscapeOrientation(screenLayout === 'landscape');
    setRecords((prev) => {
      const next = { ...prev, screenLayout };
      saveRecords(next);
      return next;
    });
  }, []);

  const handleToggleMute = useCallback(() => {
    const engine = engineRef.current;
    if (!engine) return;
    const next = !engine.isAudioMuted();
    engine.setAudioMuted(next);
    setIsMuted(next);
  }, []);

  const handleStartRace = useCallback(() => {
    setFinishSummary(null);
    void hideBannerAd();
    if (recordsRef.current.screenLayout === 'landscape') {
      tryLockLandscapeOrientation(true);
    }
    engineRef.current?.startRace();
    if (rewardNitroRef.current) {
      setRewardNitroReady(false);
      engineRef.current?.grantFullNitroStart();
    }
  }, []);

  const handleWatchRewardedAd = useCallback(() => {
    void showRewardedAd();
  }, []);

  const handleTogglePause = useCallback(() => {
    engineRef.current?.togglePause();
  }, []);

  const handleCycleCamera = useCallback(() => {
    engineRef.current?.cycleCameraMode();
  }, []);

  const handleRecover = useCallback(() => {
    engineRef.current?.recoverPlayerToTrack();
  }, []);

  const handleBackToMenu = useCallback(() => {
    setFinishSummary(null);
    engineRef.current?.returnToMenu();
  }, []);

  const handleTouchInput = useCallback((patch: Partial<ControlInputState>) => {
    engineRef.current?.setInput(patch);
  }, []);

  const handleSelectTouchMode = useCallback((touchControlMode: TouchControlMode) => {
    setRecords((prev) => {
      const next = { ...prev, touchControlMode };
      saveRecords(next);
      return next;
    });
  }, []);

  const handleSelectVisibilityMode = useCallback(
    (touchVisibilityMode: TouchVisibilityMode) => {
      setRecords((prev) => {
        const next = { ...prev, touchVisibilityMode };
        saveRecords(next);
        return next;
      });
    },
    []
  );

  const handleSelectSteeringSide = useCallback((steeringSide: SteeringSide) => {
    setRecords((prev) => {
      const next = { ...prev, steeringSide };
      saveRecords(next);
      return next;
    });
  }, []);

  const handleToggleSteeringSide = useCallback(() => {
    setRecords((prev) => {
      const steeringSide: SteeringSide =
        prev.steeringSide === 'left' ? 'right' : 'left';
      const next = { ...prev, steeringSide };
      saveRecords(next);
      return next;
    });
  }, []);

  const handleOpenSettings = useCallback(() => {
    const engine = engineRef.current;
    engine?.setInput({
      forward: false,
      backward: false,
      left: false,
      right: false,
      drift: false,
      analogSteer: 0,
    });
    if (hud.phase === 'racing') {
      engine?.togglePause();
    }
    setSettingsOpen(true);
  }, [hud.phase]);

  // Handle Android hardware Back button cleanly instead of closing the app mid-race
  useEffect(() => {
    window.__onAndroidBack = () => {
      if (settingsOpen) {
        setSettingsOpen(false);
        return true;
      }
      if (hud.phase === 'racing' || hud.phase === 'paused') {
        engineRef.current?.togglePause();
        return true;
      }
      if (hud.phase === 'finished') {
        setFinishSummary(null);
        engineRef.current?.returnToMenu();
        return true;
      }
      return false;
    };
    return () => {
      delete window.__onAndroidBack;
    };
  }, [settingsOpen, hud.phase]);

  return (
    <div
      className={
        rotated90
          ? 'fixed top-0 left-[100dvw] h-[100dvw] w-[100dvh] origin-top-left rotate-90 overflow-hidden bg-[#0d121c]'
          : 'relative h-full w-full overflow-hidden bg-[#0d121c]'
      }
    >
      {/* Single stable flex-col tree so mountRef never unmounts when toggling Half Screen / Aada / Full */}
      <div className="flex h-full w-full flex-col">
        {/* Top / Full WebGL 3D Road & Car Viewport */}
        <div className="relative min-h-0 flex-1 w-full">
          <div ref={mountRef} className="h-full w-full" />

          {(hud.phase === 'countdown' || hud.phase === 'racing') && (
            <RaceHud
              hud={hud}
              isMuted={isMuted}
              screenLayout={records.screenLayout}
              rotated90={rotated90}
              touchControlMode={records.touchControlMode}
              touchVisibilityMode={records.touchVisibilityMode}
              steeringSide={records.steeringSide}
              carModelId={records.carModelId}
              carColorId={records.carColorId}
              onToggleMute={handleToggleMute}
              onCycleCamera={handleCycleCamera}
              onTogglePause={handleTogglePause}
              onOpenSettings={handleOpenSettings}
              onRecover={handleRecover}
              onSelectScreenLayout={handleSelectScreenLayout}
              onTouchInput={handleTouchInput}
            />
          )}
        </div>

        {/* Dedicated Bottom Cockpit Control Pad in Half-Screen Mode */}
        {showHalfScreenDeck && (
          <HalfScreenControlDeck
            hud={hud}
            touchControlMode={records.touchControlMode}
            steeringSide={records.steeringSide}
            carModelId={records.carModelId}
            carColorId={records.carColorId}
            onToggleSteeringSide={handleToggleSteeringSide}
            onTouchInput={handleTouchInput}
          />
        )}
      </div>

      {(contextLost || engineError) && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-[#0d121c]/95 p-6 text-center">
          <div className="max-w-sm rounded-2xl border border-white/15 bg-slate-900 p-6">
            <h2 className="font-display text-xl font-bold text-white">
              {engineError ? '3D Graphics Unavailable' : '3D Graphics Context Paused'}
            </h2>
            <p className="mt-2 text-sm text-slate-300">
              {engineError ??
                'WebGL rendering was interrupted by the device. Tap Reload to resume racing.'}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-4 rounded-xl bg-amber-500 px-5 py-2.5 text-sm font-bold text-slate-950"
            >
              Reload Game
            </button>
          </div>
        </div>
      )}

      {hud.phase === 'menu' && (
        <StartMenuOverlay
          records={records}
          isMuted={isMuted}
          onSelectScreenLayout={handleSelectScreenLayout}
          onSelectColor={handleSelectColor}
          onSelectModel={handleSelectModel}
          onToggleMute={handleToggleMute}
          onOpenSettings={handleOpenSettings}
          onStartRace={handleStartRace}
        />
      )}

      {hud.phase === 'countdown' && <CountdownOverlay value={hud.countdownValue} />}

      {hud.phase === 'paused' && (
        <PauseModal
          isMuted={isMuted}
          cameraMode={hud.cameraMode}
          touchControlMode={records.touchControlMode}
          onResume={handleTogglePause}
          onRestart={handleStartRace}
          onCycleCamera={handleCycleCamera}
          onToggleMute={handleToggleMute}
          onOpenSettings={handleOpenSettings}
          onQuitToMenu={handleBackToMenu}
        />
      )}

      {settingsOpen && (
        <SettingsModal
          screenLayout={records.screenLayout}
          touchControlMode={records.touchControlMode}
          touchVisibilityMode={records.touchVisibilityMode}
          steeringSide={records.steeringSide}
          cameraMode={hud.cameraMode}
          isMuted={isMuted}
          onSelectScreenLayout={handleSelectScreenLayout}
          onSelectTouchMode={handleSelectTouchMode}
          onSelectVisibilityMode={handleSelectVisibilityMode}
          onSelectSteeringSide={handleSelectSteeringSide}
          onCycleCamera={handleCycleCamera}
          onToggleMute={handleToggleMute}
          onClose={() => setSettingsOpen(false)}
        />
      )}

      {hud.phase === 'finished' && finishSummary && (
        <FinishModal
          standings={finishSummary.standings}
          bestLapMs={finishSummary.bestLapMs}
          totalRaceMs={finishSummary.totalRaceMs}
          isNewBestRace={finishSummary.isNewBestRace}
          showRewardedButton={isNativeAdMobAvailable()}
          rewardEarned={rewardNitroReady}
          onWatchRewardedAd={handleWatchRewardedAd}
          onRaceAgain={handleStartRace}
          onBackToMenu={handleBackToMenu}
        />
      )}
    </div>
  );
}
