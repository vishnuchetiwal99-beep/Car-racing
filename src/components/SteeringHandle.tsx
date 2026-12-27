import React, { memo, useCallback, useEffect, useId, useRef, useState } from 'react';
import { CockpitTheme, getCockpitTheme } from './cockpitTheme';

interface SteeringHandleProps {
  onSteerChange: (steerValue: number) => void;
  compact?: boolean;
  rotated90?: boolean;
  theme?: CockpitTheme;
}

const MAX_WHEEL_DEG = 135;
const DEADZONE_DEG = 4.0;
const TURBINE_TICKS = Array.from({ length: 12 }, (_, i) => i * 30);

/**
 * Memoized static SVG artwork so dragging the steering wheel never re-renders
 * gradients, patterns, or paths on every touch frame.
 */
const WheelArtwork = memo<{ theme: CockpitTheme }>(({ theme }) => {
  const uid = useId().replace(/:/g, '');
  const leatherRimId = `leatherRim-${uid}`;
  const archGradId = `archGrad-${uid}`;
  const spokeBodyId = `spokeBody-${uid}`;
  const hubDomeId = `hubDome-${uid}`;
  const hornCapId = `hornCap-${uid}`;
  const rimHighlightId = `rimHi-${uid}`;
  const carbonPatId = `wheelCarbon-${uid}`;

  const isStealth = theme.wheelStyle === 'stealth-drl';
  const isSto = theme.wheelStyle === 'sto-track';
  const isSpider = theme.wheelStyle === 'spider-gt';
  const isSageGold = theme.wheelStyle === 'sage-gold';

  return (
    <svg viewBox="0 0 160 160" className="h-full w-full block">
      <defs>
        <linearGradient id={leatherRimId} x1="0.15" y1="0" x2="0.85" y2="1">
          <stop offset="0%" stopColor={theme.rimBaseStops[0]} />
          <stop offset="28%" stopColor={theme.rimBaseStops[1]} />
          <stop offset="72%" stopColor={theme.rimBaseStops[2]} />
          <stop offset="100%" stopColor={theme.rimBaseStops[3]} />
        </linearGradient>

        <linearGradient id={archGradId} x1="0" y1="0" x2="1" y2="0.12">
          <stop offset="0%" stopColor={theme.rimArchStops[0]} />
          <stop offset="22%" stopColor={theme.rimArchStops[1]} />
          <stop offset="50%" stopColor={theme.rimArchStops[2]} />
          <stop offset="78%" stopColor={theme.rimArchStops[3]} />
          <stop offset="100%" stopColor={theme.rimArchStops[4]} />
        </linearGradient>

        <linearGradient id={spokeBodyId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={theme.spokeBodyStops[0]} />
          <stop offset="35%" stopColor={theme.spokeBodyStops[1]} />
          <stop offset="75%" stopColor={theme.spokeBodyStops[2]} />
          <stop offset="100%" stopColor={theme.spokeBodyStops[3]} />
        </linearGradient>

        <radialGradient id={hubDomeId} cx="46%" cy="32%" r="65%">
          <stop offset="0%" stopColor={theme.hubDomeStops[0]} />
          <stop offset="34%" stopColor={theme.hubDomeStops[1]} />
          <stop offset="74%" stopColor={theme.hubDomeStops[2]} />
          <stop offset="100%" stopColor={theme.hubDomeStops[3]} />
        </radialGradient>

        <radialGradient id={hornCapId} cx="38%" cy="30%" r="68%">
          <stop offset="0%" stopColor={theme.hornCapStops[0]} />
          <stop offset="42%" stopColor={theme.hornCapStops[1]} />
          <stop offset="100%" stopColor={theme.hornCapStops[2]} />
        </radialGradient>

        <linearGradient id={rimHighlightId} x1="0.2" y1="0" x2="0.8" y2="1">
          <stop offset="0%" stopColor={theme.rimTopHighlight} />
          <stop offset="45%" stopColor="rgba(255,255,255,0.16)" />
          <stop offset="80%" stopColor="rgba(255,255,255,0.06)" />
          <stop offset="100%" stopColor="rgba(255,255,255,0.22)" />
        </linearGradient>

        <pattern id={carbonPatId} width="6" height="6" patternUnits="userSpaceOnUse">
          <rect width="6" height="6" fill="#0d1118" />
          <rect width="3" height="3" fill="#1a212e" />
          <rect x="3" y="3" width="3" height="3" fill="#151b26" />
        </pattern>
      </defs>

      {/* Soft Built-in Depth Shadow (no expensive CSS filter repaint during drag) */}
      <circle
        cx="80"
        cy="82.5"
        r="62"
        fill="none"
        stroke="rgba(0,0,0,0.58)"
        strokeWidth="20"
      />

      {/* Main Thick Ergonomic Sculpted Rim */}
      <circle
        cx="80"
        cy="80"
        r="61.5"
        fill="none"
        stroke={`url(#${leatherRimId})`}
        strokeWidth="17.5"
      />

      {/* Ergonomic Thumb Bolster Contour Swells */}
      <path
        d="M 22.5 57.5 C 26 52 30.5 55 28.5 64 C 26.5 72 22.5 72 19.5 69 Z"
        fill={theme.thumbSwellColor}
      />
      <path
        d="M 137.5 57.5 C 134 52 129.5 55 131.5 64 C 133.5 72 137.5 72 140.5 69 Z"
        fill={theme.thumbSwellColor}
      />

      {/* Car-Matched Sculpted Top Arch */}
      <path
        d="M 33.5 40 A 61.5 61.5 0 0 1 126.5 40"
        fill="none"
        stroke={`url(#${archGradId})`}
        strokeWidth="16.5"
        strokeLinecap="round"
      />

      {/* Solaris-GT Signature: Black Carbon Center Arch Stripe with Satin-Gold Pinstripes */}
      {isSageGold && (
        <>
          <path
            d="M 65 20.5 A 61.5 61.5 0 0 1 95 20.5"
            fill="none"
            stroke="#12161b"
            strokeWidth="15.5"
            strokeLinecap="butt"
          />
          <path d="M 65 13.5 L 65 27.5" stroke={theme.spokeTrimColor} strokeWidth="1.8" />
          <path d="M 95 13.5 L 95 27.5" stroke={theme.spokeTrimColor} strokeWidth="1.8" />
          <path
            d="M 39 40.5 A 55 55 0 0 1 121 40.5"
            fill="none"
            stroke="rgba(212,178,102,0.55)"
            strokeWidth="1.2"
            strokeLinecap="round"
          />
        </>
      )}

      {/* Phantom-LM Signature: Razor Icy-White DRL Upper Rim Blades */}
      {isStealth && (
        <>
          <path
            d="M 37 36 A 60 60 0 0 1 65 20.5"
            fill="none"
            stroke="#e2f4ff"
            strokeWidth="2.4"
            strokeLinecap="round"
            opacity="0.92"
          />
          <path
            d="M 95 20.5 A 60 60 0 0 1 123 36"
            fill="none"
            stroke="#e2f4ff"
            strokeWidth="2.4"
            strokeLinecap="round"
            opacity="0.92"
          />
        </>
      )}

      {/* 12-O'Clock Racing Center Marker */}
      <path
        d="M 76.2 10.6 L 83.8 10.6 L 83 26.8 L 77 26.8 Z"
        fill={theme.centerMarkerColor}
        stroke="rgba(0,0,0,0.45)"
        strokeWidth="0.7"
      />
      {isSto && (
        <>
          <line x1="74" y1="11.2" x2="74" y2="26.4" stroke="#0c88d8" strokeWidth="1.4" />
          <line x1="86" y1="11.2" x2="86" y2="26.4" stroke="#0c88d8" strokeWidth="1.4" />
        </>
      )}

      {/* Subtle Top Tubular Lacquer Highlight Line */}
      <path
        d="M 41 31.5 A 62 62 0 0 1 119 31.5"
        fill="none"
        stroke={theme.rimTopHighlight}
        strokeWidth="2.2"
        strokeLinecap="round"
        opacity="0.65"
      />

      {/* Soft Specular Outer Rim Bevel */}
      <circle
        cx="80"
        cy="80"
        r="68.5"
        fill="none"
        stroke={`url(#${rimHighlightId})`}
        strokeWidth="1.25"
      />

      {/* Subtle Inner Shadow Lip Inside Rim */}
      <circle
        cx="80"
        cy="80"
        r="53"
        fill="none"
        stroke="rgba(0,0,0,0.68)"
        strokeWidth="2.2"
      />

      {/* Lower Rim Trim Arc */}
      {(isSto || isSpider) && (
        <path
          d="M 40 127.5 A 61.5 61.5 0 0 0 120 127.5"
          fill="none"
          stroke={theme.spokeTrimColor}
          strokeWidth="3.2"
          strokeLinecap="round"
          opacity="0.88"
        />
      )}

      {/* Continuous Sculpted 3-Spoke Body */}
      <path
        d="M 19 67
           Q 33 70 49 69
           Q 61 55 80 55
           Q 99 55 111 69
           Q 127 70 141 67
           L 140 87
           Q 122 93 107 97
           Q 95 107 91 121
           Q 91 133 106 138
           L 99 144
           Q 80 132 80 120
           Q 80 132 61 144
           L 54 138
           Q 69 133 69 121
           Q 65 107 53 97
           Q 38 93 20 87 Z"
        fill={`url(#${spokeBodyId})`}
        stroke="#060608"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />

      {/* Carbon Insert on Lower Y-Spoke for STO Track & Solaris Coupe */}
      {(isSto || isSageGold) && (
        <path
          d="M 59 98 Q 70 107 72 121 Q 80 112 88 121 Q 90 107 101 98 L 98 136 Q 80 124 80 117 Q 80 124 62 136 Z"
          fill={`url(#${carbonPatId})`}
          opacity="0.72"
        />
      )}

      {/* Sculpted Accent Crest Along Lower-Center V-Split Bridge */}
      <path
        d="M 55 96 Q 68 106 72 121 Q 80 112 88 121 Q 92 106 105 96"
        fill="none"
        stroke={theme.spokeAccentStroke}
        strokeWidth={isStealth ? '1.8' : '1.6'}
        strokeLinecap="round"
        opacity={isSpider ? '0.78' : '0.92'}
      />
      <path
        d="M 60 66 Q 80 56 100 66"
        fill="none"
        stroke={theme.spokeCrestHighlight}
        strokeWidth="2"
        strokeLinecap="round"
      />

      {/* Phantom-LM Signature: Glowing Y-Chevron Spoke DRLs & Twin Red Tow-Hook Tabs */}
      {isStealth && (
        <>
          <path
            d="M 24 72 L 32 80 L 24 85"
            fill="none"
            stroke="#e2f4ff"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M 136 72 L 128 80 L 136 85"
            fill="none"
            stroke="#e2f4ff"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <rect
            x="61"
            y="133.5"
            width="5.5"
            height="7.5"
            rx="2.2"
            fill="none"
            stroke="#ff3322"
            strokeWidth="2"
          />
          <rect
            x="93.5"
            y="133.5"
            width="5.5"
            height="7.5"
            rx="2.2"
            fill="none"
            stroke="#ff3322"
            strokeWidth="2"
          />
        </>
      )}

      {/* Solaris-GT Signature: Satin-Gold Lower Spoke Pinstripes */}
      {isSageGold && (
        <>
          <path
            d="M 57 137 L 68 126"
            stroke={theme.spokeTrimColor}
            strokeWidth="1.6"
            strokeLinecap="round"
          />
          <path
            d="M 103 137 L 92 126"
            stroke={theme.spokeTrimColor}
            strokeWidth="1.6"
            strokeLinecap="round"
          />
        </>
      )}

      {/* Left Multi-Function Spoke Button Cluster */}
      <g>
        <path
          d="M 33 73 L 52 74 L 50 89 L 32 86 Z"
          fill={theme.buttonBg}
          stroke={theme.buttonBorder}
          strokeWidth="1.05"
        />
        <path
          d="M 34.5 75 L 39.5 75.3 L 38.8 84.5 L 33.8 83.6 Z"
          fill={theme.buttonFace}
          stroke="rgba(255,255,255,0.16)"
          strokeWidth="0.6"
        />
        <path
          d="M 41 75.4 L 45.8 75.7 L 44.8 85.4 L 40 84.7 Z"
          fill={theme.buttonFace}
          stroke="rgba(255,255,255,0.14)"
          strokeWidth="0.6"
        />
        <path
          d="M 47.2 75.8 L 51 76 L 49.8 86 L 46 85.6 Z"
          fill={theme.buttonFace}
          stroke="rgba(255,255,255,0.16)"
          strokeWidth="0.6"
        />
      </g>

      {/* Right Multi-Function Spoke Button Cluster */}
      <g>
        <path
          d="M 127 73 L 108 74 L 110 89 L 128 86 Z"
          fill={theme.buttonBg}
          stroke={theme.buttonBorder}
          strokeWidth="1.05"
        />
        <path
          d="M 125.5 75 L 120.5 75.3 L 121.2 84.5 L 126.2 83.6 Z"
          fill={theme.buttonFace}
          stroke="rgba(255,255,255,0.16)"
          strokeWidth="0.6"
        />
        <path
          d="M 119 75.4 L 114.2 75.7 L 115.2 85.4 L 120 84.7 Z"
          fill={theme.buttonFace}
          stroke="rgba(255,255,255,0.14)"
          strokeWidth="0.6"
        />
        <path
          d="M 112.8 75.8 L 109 76 L 110.2 86 L 114 85.6 Z"
          fill={theme.buttonFace}
          stroke="rgba(255,255,255,0.16)"
          strokeWidth="0.6"
        />
      </g>

      {/* Wide Domed Central Airbag Hub */}
      <ellipse cx="80" cy="84" rx="29" ry="26.5" fill="#080606" />
      <ellipse
        cx="80"
        cy="83"
        rx="27.2"
        ry="24.8"
        fill={`url(#${hubDomeId})`}
        stroke={theme.hubStrokeColor}
        strokeWidth={isStealth ? '1.45' : '1.15'}
      />
      <ellipse cx="79" cy="72" rx="17" ry="8.5" fill="rgba(255,255,255,0.065)" />

      {/* Phantom-LM Illuminated Turbine Ticks */}
      {isStealth && (
        <g>
          {TURBINE_TICKS.map((deg) => (
            <line
              key={deg}
              x1="80"
              y1="67.5"
              x2="80"
              y2="71.2"
              stroke="#ff5500"
              strokeWidth="1.9"
              strokeLinecap="round"
              transform={`rotate(${deg} 80 82)`}
              opacity="0.92"
            />
          ))}
        </g>
      )}

      {/* Glossy Circular Center Horn Emblem Cap */}
      <circle
        cx="80"
        cy="82"
        r="10.4"
        fill="#0a0808"
        stroke={theme.hornRingStroke}
        strokeWidth="1.5"
      />
      <circle cx="80" cy="81.6" r="8.2" fill={`url(#${hornCapId})`} />

      {isSto && (
        <polygon
          points="80,76 85.2,81.6 80,87.2 74.8,81.6"
          fill="none"
          stroke={theme.hornEmblemColor}
          strokeWidth="1.35"
        />
      )}
      {isSpider && (
        <polygon
          points="80,76.5 85.5,85 74.5,85"
          fill="none"
          stroke={theme.hornEmblemColor}
          strokeWidth="1.35"
          strokeLinejoin="round"
        />
      )}
      {isStealth && (
        <path
          d="M 80 76.5 L 80 81.8 M 80 81.8 L 75.5 85.2 M 80 81.8 L 84.5 85.2"
          fill="none"
          stroke={theme.hornEmblemColor}
          strokeWidth="1.6"
          strokeLinecap="round"
        />
      )}
      {isSageGold && (
        <polygon
          points="80,75.8 85,78.7 85,84.5 80,87.4 75,84.5 75,78.7"
          fill="none"
          stroke={theme.hornEmblemColor}
          strokeWidth="1.3"
        />
      )}

      <ellipse cx="78.2" cy="78.2" rx="3.2" ry="1.5" fill="rgba(255,255,255,0.28)" />

      {/* Subtle Lower-Rim Gloss Highlight */}
      <path
        d="M 54 137 A 62 62 0 0 0 106 137"
        fill="none"
        stroke={theme.lowerArchHighlight}
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  );
});

WheelArtwork.displayName = 'WheelArtwork';

export const SteeringHandle: React.FC<SteeringHandleProps> = ({
  onSteerChange,
  compact = false,
  rotated90 = false,
  theme = getCockpitTheme('apex-v12'),
}) => {
  const wheelRef = useRef<HTMLDivElement | null>(null);
  const wheelVisualRef = useRef<HTMLDivElement | null>(null);
  const barLeftRef = useRef<HTMLDivElement | null>(null);
  const barRightRef = useRef<HTMLDivElement | null>(null);

  // Store latest callback/orientation in refs so active touch listeners never detach mid-turn
  const onSteerChangeRef = useRef(onSteerChange);
  onSteerChangeRef.current = onSteerChange;
  const rotated90Ref = useRef(rotated90);
  rotated90Ref.current = rotated90;

  // Active grab tracking: null when idle, number for touch.identifier, 'mouse' for desktop drag
  const activeTouchIdRef = useRef<number | null>(null);
  const isMouseDraggingRef = useRef<boolean>(false);
  const lastTouchTimeRef = useRef<number>(0);
  const activeModeRef = useRef<'rotational' | 'linear'>('rotational');
  const lastFingerAngleRef = useRef<number>(0);
  const lastLocalXRef = useRef<number>(0);
  const targetAngleRef = useRef<number>(0);
  const displayAngleRef = useRef<number>(0);
  const rafRef = useRef<number | null>(null);
  const lastFrameRef = useRef<number>(0);
  const [isDragging, setIsDragging] = useState(false);

  const applyVisualAngle = useCallback((deg: number) => {
    if (wheelVisualRef.current) {
      wheelVisualRef.current.style.transform = `translate3d(0,0,0) rotate(${deg.toFixed(1)}deg)`;
    }
    const ratio = Math.min(1, Math.abs(deg) / MAX_WHEEL_DEG);
    const pct = `${(ratio * 50).toFixed(1)}%`;
    if (barLeftRef.current) {
      barLeftRef.current.style.width = deg < 0 ? pct : '0%';
    }
    if (barRightRef.current) {
      barRightRef.current.style.width = deg > 0 ? pct : '0%';
    }
  }, []);

  const ensureWheelAnimation = useCallback(() => {
    if (rafRef.current !== null) return;
    lastFrameRef.current = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastFrameRef.current) / 1000));
      lastFrameRef.current = now;

      const isHeld = activeTouchIdRef.current !== null || isMouseDraggingRef.current;
      const target = targetAngleRef.current;
      const cur = displayAngleRef.current;
      // Snappy tight follow while finger is holding the wheel; soft return when released
      const rate = isHeld ? 26 : 9.5;
      const next = cur + (target - cur) * (1 - Math.exp(-rate * dt));

      if (Math.abs(target - next) < 0.15) {
        displayAngleRef.current = target;
        applyVisualAngle(target);
        rafRef.current = null;
        return;
      }

      displayAngleRef.current = next;
      applyVisualAngle(next);
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
  }, [applyVisualAngle]);

  const emitSteerFromAngle = useCallback((deg: number) => {
    const absDeg = Math.abs(deg);
    if (absDeg <= DEADZONE_DEG) {
      onSteerChangeRef.current(0);
      return;
    }
    const linear = (absDeg - DEADZONE_DEG) / (MAX_WHEEL_DEG - DEADZONE_DEG);
    const softCurved = Math.pow(Math.min(1, linear), 1.35);
    // Positive game steer = turn LEFT, Negative = turn RIGHT
    onSteerChangeRef.current(-Math.sign(deg) * softCurved);
  }, []);

  const toLocalXY = useCallback((clientX: number, clientY: number, rect: DOMRect) => {
    const dx = clientX - (rect.left + rect.width * 0.5);
    const dy = clientY - (rect.top + rect.height * 0.5);
    if (rotated90Ref.current) {
      return { x: dy, y: -dx };
    }
    return { x: dx, y: dy };
  }, []);

  const startGrab = useCallback(
    (clientX: number, clientY: number) => {
      const rect = wheelRef.current?.getBoundingClientRect();
      if (!rect) return;
      const { x, y } = toLocalXY(clientX, clientY, rect);
      const dist = Math.hypot(x, y);
      // If user touches near outer rim, rotate 1:1 with finger angle around center.
      // If user touches dead-center hub, fall back smoothly to horizontal drag.
      if (dist >= 16) {
        activeModeRef.current = 'rotational';
        lastFingerAngleRef.current = Math.atan2(y, x);
      } else {
        activeModeRef.current = 'linear';
        lastLocalXRef.current = x;
      }
      setIsDragging(true);
      ensureWheelAnimation();
    },
    [ensureWheelAnimation, toLocalXY]
  );

  const moveGrab = useCallback(
    (clientX: number, clientY: number) => {
      const rect = wheelRef.current?.getBoundingClientRect();
      if (!rect) return;
      const { x, y } = toLocalXY(clientX, clientY, rect);
      const dist = Math.hypot(x, y);

      let nextDeg = targetAngleRef.current;

      if (activeModeRef.current === 'linear') {
        const span = Math.max(60, rotated90Ref.current ? rect.height : rect.width);
        const dx = x - lastLocalXRef.current;
        lastLocalXRef.current = x;
        nextDeg += (dx / (span * 0.46)) * MAX_WHEEL_DEG;
        // Once finger moves out onto the rim, seamlessly switch to natural circular rotation
        if (dist >= 22) {
          activeModeRef.current = 'rotational';
          lastFingerAngleRef.current = Math.atan2(y, x);
        }
      } else {
        // Hold previous angle steadily if finger briefly passes right over the center pin
        if (dist < 10) return;
        const curAngle = Math.atan2(y, x);
        let deltaRad = curAngle - lastFingerAngleRef.current;
        if (deltaRad > Math.PI) deltaRad -= Math.PI * 2;
        if (deltaRad < -Math.PI) deltaRad += Math.PI * 2;
        lastFingerAngleRef.current = curAngle;

        // Ignore impossible single-frame glitch jumps (> 110°)
        if (Math.abs(deltaRad) < 1.92) {
          nextDeg += (deltaRad * 180) / Math.PI;
        }
      }

      const clamped = Math.max(-MAX_WHEEL_DEG, Math.min(MAX_WHEEL_DEG, nextDeg));
      targetAngleRef.current = clamped;
      ensureWheelAnimation();
      emitSteerFromAngle(clamped);
    },
    [emitSteerFromAngle, ensureWheelAnimation, toLocalXY]
  );

  const endGrab = useCallback(() => {
    if (activeTouchIdRef.current !== null) {
      lastTouchTimeRef.current = performance.now();
    }
    activeTouchIdRef.current = null;
    isMouseDraggingRef.current = false;
    targetAngleRef.current = 0;
    setIsDragging(false);
    ensureWheelAnimation();
    onSteerChangeRef.current(0);
  }, [ensureWheelAnimation]);

  // Attach global window listeners once so the wheel NEVER drops grip when finger
  // moves outside the wheel or while the other thumb presses Gas/Brake/Drift
  useEffect(() => {
    const onTouchMove = (e: TouchEvent) => {
      const id = activeTouchIdRef.current;
      if (id === null) return;
      for (let i = 0; i < e.touches.length; i++) {
        const t = e.touches[i];
        if (t.identifier === id) {
          e.preventDefault();
          moveGrab(t.clientX, t.clientY);
          return;
        }
      }
      // Our tracked finger is no longer on the screen at all -> cleanly release
      endGrab();
    };

    const onTouchEnd = (e: TouchEvent) => {
      const id = activeTouchIdRef.current;
      if (id === null) return;
      for (let i = 0; i < e.changedTouches.length; i++) {
        if (e.changedTouches[i].identifier === id) {
          endGrab();
          return;
        }
      }
    };

    const onMouseMove = (e: MouseEvent) => {
      if (!isMouseDraggingRef.current) return;
      e.preventDefault();
      moveGrab(e.clientX, e.clientY);
    };

    const onMouseUp = () => {
      if (!isMouseDraggingRef.current) return;
      endGrab();
    };

    const onWindowBlur = () => {
      if (activeTouchIdRef.current !== null || isMouseDraggingRef.current) {
        endGrab();
      }
    };

    window.addEventListener('touchmove', onTouchMove, { passive: false });
    window.addEventListener('touchend', onTouchEnd);
    window.addEventListener('touchcancel', onTouchEnd);
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
    window.addEventListener('blur', onWindowBlur);

    return () => {
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('touchend', onTouchEnd);
      window.removeEventListener('touchcancel', onTouchEnd);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
      window.removeEventListener('blur', onWindowBlur);
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      onSteerChangeRef.current(0);
    };
  }, [endGrab, moveGrab]);

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    lastTouchTimeRef.current = performance.now();
    if (activeTouchIdRef.current !== null) return;
    const t = e.changedTouches[0];
    if (!t) return;
    activeTouchIdRef.current = t.identifier;
    startGrab(t.clientX, t.clientY);
  };

  const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    if (
      e.button !== 0 ||
      activeTouchIdRef.current !== null ||
      performance.now() - lastTouchTimeRef.current < 500
    ) {
      return;
    }
    e.preventDefault();
    isMouseDraggingRef.current = true;
    startGrab(e.clientX, e.clientY);
  };

  return (
    <div className="flex shrink-0 flex-col items-center gap-1 select-none touch-none">
      {/* Clean Car-Matched LED Steering Angle Bar */}
      <div
        className={`relative h-2 ${
          compact ? 'w-22' : 'w-26'
        } overflow-hidden rounded-full bg-slate-950/95 border border-white/15 shadow-inner`}
      >
        <div
          className="absolute top-0 bottom-0 left-1/2 w-0.5 -translate-x-1/2"
          style={{ backgroundColor: theme.centerMarkerColor, opacity: 0.78 }}
        />
        <div
          ref={barLeftRef}
          className="absolute top-0 bottom-0 right-1/2 rounded-l-full"
          style={{ width: '0%', backgroundColor: theme.ledBarCss }}
        />
        <div
          ref={barRightRef}
          className="absolute top-0 bottom-0 left-1/2 rounded-r-full"
          style={{ width: '0%', backgroundColor: theme.ledBarCss }}
        />
      </div>

      {/* Interactive Circular Steering Wheel (Tracks finger continuously until lifted) */}
      <div
        ref={wheelRef}
        role="slider"
        aria-label="Steering Handle"
        aria-valuemin={-100}
        aria-valuemax={100}
        aria-valuenow={0}
        onContextMenu={(e) => e.preventDefault()}
        onTouchStart={handleTouchStart}
        onMouseDown={handleMouseDown}
        className={`relative flex shrink-0 ${
          compact
            ? 'h-[144px] w-[144px] sm:h-[180px] sm:w-[180px] [@media(max-height:520px)]:h-[160px] [@media(max-height:520px)]:w-[160px]'
            : 'h-[152px] w-[152px] sm:h-[196px] sm:w-[196px] [@media(max-height:520px)]:h-[176px] [@media(max-height:520px)]:w-[176px]'
        } items-center justify-center rounded-full touch-none select-none cursor-grab active:cursor-grabbing`}
      >
        {/* Subtle Base Dish */}
        <div
          className="pointer-events-none absolute inset-1.5 sm:inset-2 rounded-full border transition-colors"
          style={{
            borderColor: isDragging ? theme.accentCss : 'rgba(255,255,255,0.12)',
            backgroundColor: 'rgba(5,7,11,0.34)',
            boxShadow: isDragging
              ? `0 0 22px ${theme.ledGlowRgba}`
              : '0 8px 22px rgba(0,0,0,0.58)',
          }}
        />

        {/* Pure GPU-Composited Rotating Wheel */}
        <div
          ref={wheelVisualRef}
          className={`pointer-events-none shrink-0 will-change-transform ${
            compact
              ? 'h-[138px] w-[138px] sm:h-[172px] sm:w-[172px] [@media(max-height:520px)]:h-[152px] [@media(max-height:520px)]:w-[152px]'
              : 'h-[146px] w-[146px] sm:h-[188px] sm:w-[188px] [@media(max-height:520px)]:h-[168px] [@media(max-height:520px)]:w-[168px]'
          }`}
          style={{
            transform: 'translate3d(0,0,0) rotate(0deg)',
          }}
        >
          <WheelArtwork theme={theme} />
        </div>
      </div>
    </div>
  );
};
