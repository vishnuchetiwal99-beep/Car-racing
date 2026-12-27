import React, { useEffect, useId, useRef, useState } from 'react';
import { CockpitTheme, getCockpitTheme } from './cockpitTheme';

interface HardwareButtonProps {
  ariaLabel: string;
  size?: 'compact' | 'deck';
  theme?: CockpitTheme;
  onPressStart: () => void;
  onPressEnd: () => void;
}

function usePressBinding(onPressStart: () => void, onPressEnd: () => void) {
  const [pressed, setPressed] = useState(false);
  const touchIdRef = useRef<number | null>(null);
  const mouseDownRef = useRef(false);
  const lastTouchMsRef = useRef(0);
  const onPressStartRef = useRef(onPressStart);
  const onPressEndRef = useRef(onPressEnd);
  onPressStartRef.current = onPressStart;
  onPressEndRef.current = onPressEnd;

  useEffect(() => {
    const releaseMouse = () => {
      if (!mouseDownRef.current) return;
      mouseDownRef.current = false;
      setPressed(false);
      onPressEndRef.current();
    };
    const onBlur = () => {
      if (touchIdRef.current !== null || mouseDownRef.current) {
        touchIdRef.current = null;
        mouseDownRef.current = false;
        setPressed(false);
        onPressEndRef.current();
      }
    };
    window.addEventListener('mouseup', releaseMouse);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('mouseup', releaseMouse);
      window.removeEventListener('blur', onBlur);
      if (touchIdRef.current !== null || mouseDownRef.current) {
        touchIdRef.current = null;
        mouseDownRef.current = false;
        onPressEndRef.current();
      }
    };
  }, []);

  const handlers = {
    onContextMenu: (e: React.MouseEvent<HTMLButtonElement>) => {
      e.preventDefault();
    },
    onTouchStart: (e: React.TouchEvent<HTMLButtonElement>) => {
      lastTouchMsRef.current = performance.now();
      if (touchIdRef.current !== null) return;
      const t = e.changedTouches[0];
      if (!t) return;
      touchIdRef.current = t.identifier;
      setPressed(true);
      onPressStartRef.current();
    },
    onTouchEnd: (e: React.TouchEvent<HTMLButtonElement>) => {
      if (touchIdRef.current === null) return;
      for (let i = 0; i < e.changedTouches.length; i++) {
        if (e.changedTouches[i].identifier === touchIdRef.current) {
          touchIdRef.current = null;
          setPressed(false);
          onPressEndRef.current();
          return;
        }
      }
    },
    onTouchCancel: (e: React.TouchEvent<HTMLButtonElement>) => {
      if (touchIdRef.current === null) return;
      for (let i = 0; i < e.changedTouches.length; i++) {
        if (e.changedTouches[i].identifier === touchIdRef.current) {
          touchIdRef.current = null;
          setPressed(false);
          onPressEndRef.current();
          return;
        }
      }
    },
    onMouseDown: (e: React.MouseEvent<HTMLButtonElement>) => {
      if (
        e.button !== 0 ||
        touchIdRef.current !== null ||
        performance.now() - lastTouchMsRef.current < 500
      ) {
        return;
      }
      e.preventDefault();
      mouseDownRef.current = true;
      setPressed(true);
      onPressStartRef.current();
    },
  };

  return { pressed, handlers };
}

/**
 * 3D Left / Right GT Carbon Steering Paddle (Car-Matched, Zero Text Labels)
 */
export const SteerPaddle3D: React.FC<
  HardwareButtonProps & { direction: 'left' | 'right' }
> = ({
  direction,
  ariaLabel,
  size = 'deck',
  theme = getCockpitTheme('apex-v12'),
  onPressStart,
  onPressEnd,
}) => {
  const uid = useId().replace(/:/g, '');
  const { pressed, handlers } = usePressBinding(onPressStart, onPressEnd);
  const isLeft = direction === 'left';

  const sizeClass =
    size === 'deck'
      ? 'h-[82px] w-[82px] sm:h-[98px] sm:w-[98px]'
      : 'h-[72px] w-[72px] sm:h-[88px] sm:w-[88px] [@media(max-height:520px)]:h-[82px] [@media(max-height:520px)]:w-[82px]';

  return (
    <button
      type="button"
      aria-label={ariaLabel}
      {...handlers}
      className={`group relative flex shrink-0 ${sizeClass} items-center justify-center touch-none select-none cursor-pointer focus:outline-none`}
      style={{
        transform: pressed
          ? 'perspective(380px) rotateX(14deg) translateY(3px) scale(0.95)'
          : 'perspective(380px) rotateX(4deg) translateY(0px) scale(1)',
        transition: 'transform 70ms cubic-bezier(0.16, 1, 0.3, 1)',
      }}
    >
      <svg
        viewBox="0 0 100 100"
        className="h-full w-full overflow-visible drop-shadow-[0_8px_12px_rgba(0,0,0,0.68)]"
      >
        <defs>
          <linearGradient id={`padMetal-${uid}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={theme.paddleBevelStops[0]} />
            <stop offset="48%" stopColor={theme.paddleBevelStops[1]} />
            <stop offset="100%" stopColor={theme.paddleBevelStops[2]} />
          </linearGradient>
          <linearGradient id={`padFace-${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={pressed ? theme.pedalFaceStopsPressed[0] : theme.pedalFaceStops[0]} />
            <stop offset="100%" stopColor="#090c12" />
          </linearGradient>
          <pattern id={`padCarbon-${uid}`} width="6" height="6" patternUnits="userSpaceOnUse">
            <rect width="6" height="6" fill="#10151f" />
            <rect width="3" height="3" fill="#1d2432" />
            <rect x="3" y="3" width="3" height="3" fill="#171d29" />
          </pattern>
        </defs>

        {/* Extruded 3D bottom mounting block */}
        <path
          d={
            isLeft
              ? 'M 14 26 L 84 16 L 88 86 L 14 78 Z'
              : 'M 16 16 L 86 26 L 86 78 L 12 86 Z'
          }
          transform="translate(0, 6)"
          fill="#05080f"
          opacity="0.92"
        />

        {/* Car-Matched Machined Outer Bevel Shell */}
        <path
          d={
            isLeft
              ? 'M 12 22 Q 12 12 24 11 L 82 11 Q 90 11 90 21 L 90 79 Q 90 89 82 89 L 24 89 Q 12 88 12 78 Z'
              : 'M 10 21 Q 10 11 18 11 L 76 11 Q 88 12 88 22 L 88 78 Q 88 88 76 89 L 18 89 Q 10 89 10 79 Z'
          }
          fill={`url(#padMetal-${uid})`}
          stroke={pressed ? theme.paddleStrokePressed : 'rgba(255,255,255,0.24)'}
          strokeWidth={pressed ? '2.4' : '1.4'}
        />

        {/* Carbon Fiber Inner Pad Face */}
        <rect
          x="17"
          y="16"
          width="66"
          height="68"
          rx="13"
          fill={`url(#padCarbon-${uid})`}
          stroke={theme.accentCss}
          strokeOpacity={pressed ? '0.75' : '0.28'}
          strokeWidth="1"
        />
        <rect
          x="17"
          y="16"
          width="66"
          height="32"
          rx="13"
          fill={`url(#padFace-${uid})`}
          opacity="0.52"
        />

        {/* Knurled Grip Ridges */}
        <line
          x1="25"
          y1="24"
          x2="75"
          y2="24"
          stroke={theme.rimTopHighlight}
          strokeOpacity="0.4"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <line
          x1="25"
          y1="76"
          x2="75"
          y2="76"
          stroke="rgba(0,0,0,0.65)"
          strokeWidth="2.5"
          strokeLinecap="round"
        />

        {/* Corner Hex Bolts */}
        <circle cx="24" cy="24" r="2.2" fill={theme.driftBoltColor} />
        <circle cx="76" cy="24" r="2.2" fill={theme.driftBoltColor} />
        <circle cx="24" cy="76" r="2.2" fill="#475569" />
        <circle cx="76" cy="76" r="2.2" fill="#475569" />

        {/* Glowing LED Directional Chevron */}
        {isLeft ? (
          <path
            d="M 59 33 L 34 50 L 59 67 L 59 56 L 45 50 L 59 44 Z"
            fill={pressed ? theme.paddleChevronPressed : theme.paddleChevron}
            stroke="#ffffff"
            strokeOpacity={pressed ? '0.85' : '0.25'}
            strokeWidth={pressed ? '1.2' : '0.5'}
          />
        ) : (
          <path
            d="M 41 33 L 66 50 L 41 67 L 41 56 L 55 50 L 41 44 Z"
            fill={pressed ? theme.paddleChevronPressed : theme.paddleChevron}
            stroke="#ffffff"
            strokeOpacity={pressed ? '0.85' : '0.25'}
            strokeWidth={pressed ? '1.2' : '0.5'}
          />
        )}
      </svg>
    </button>
  );
};

/**
 * 3D Sculpted 6-Hole Gas / Accelerator Pedal (Car-Matched, Zero Text Labels)
 */
export const AcceleratorPedal3D: React.FC<HardwareButtonProps> = ({
  ariaLabel,
  size = 'deck',
  theme = getCockpitTheme('apex-v12'),
  onPressStart,
  onPressEnd,
}) => {
  const uid = useId().replace(/:/g, '');
  const { pressed, handlers } = usePressBinding(onPressStart, onPressEnd);

  const sizeClass =
    size === 'deck'
      ? 'h-[118px] w-[72px] sm:h-[146px] sm:w-[88px]'
      : 'h-[108px] w-[64px] sm:h-[132px] sm:w-[78px] [@media(max-height:520px)]:h-[122px] [@media(max-height:520px)]:w-[72px]';

  // 2 columns x 3 rows of deep recessed circular cutouts following the pedal's slight slant
  const holes = [
    { cx: 28, cy: 26 },
    { cx: 52, cy: 29 },
    { cx: 28, cy: 52 },
    { cx: 52, cy: 55 },
    { cx: 28, cy: 78 },
    { cx: 52, cy: 81 },
  ];

  const faceStops = pressed ? theme.pedalFaceStopsPressed : theme.pedalFaceStops;
  const isStealth = theme.wheelStyle === 'stealth-drl';
  const isSageGold = theme.wheelStyle === 'sage-gold';

  return (
    <button
      type="button"
      aria-label={ariaLabel}
      {...handlers}
      className={`relative flex shrink-0 ${sizeClass} items-center justify-center touch-none select-none cursor-pointer focus:outline-none`}
      style={{
        transform: pressed
          ? 'perspective(380px) rotateX(19deg) translateY(5px) scale(0.95)'
          : 'perspective(380px) rotateX(5deg) translateY(0px) scale(1)',
        transition: 'transform 70ms cubic-bezier(0.16, 1, 0.3, 1)',
      }}
    >
      <svg
        viewBox="0 0 80 132"
        className="h-full w-full overflow-visible drop-shadow-[0_12px_16px_rgba(0,0,0,0.85)]"
      >
        <defs>
          <linearGradient id={`gasBack-${uid}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={theme.pedalFrameStops[0]} />
            <stop offset="48%" stopColor={theme.pedalFrameStops[1]} />
            <stop offset="100%" stopColor={theme.pedalFrameStops[2]} />
          </linearGradient>

          <linearGradient id={`gasFace-${uid}`} x1="0.1" y1="0" x2="0.9" y2="1">
            <stop offset="0%" stopColor={faceStops[0]} />
            <stop offset="35%" stopColor={faceStops[1]} />
            <stop offset="100%" stopColor={faceStops[2]} />
          </linearGradient>

          <radialGradient id={`gasLip-${uid}`} cx="38%" cy="32%" r="68%">
            <stop offset="0%" stopColor={theme.pedalLipStops[0]} />
            <stop offset="60%" stopColor={theme.pedalLipStops[1]} />
            <stop offset="100%" stopColor={theme.pedalLipStops[2]} />
          </radialGradient>

          <radialGradient id={`gasHole-${uid}`} cx="50%" cy="46%" r="60%">
            <stop offset="0%" stopColor={theme.pedalHoleStops[0]} />
            <stop offset="72%" stopColor={theme.pedalHoleStops[1]} />
            <stop offset="100%" stopColor={theme.pedalHoleStops[2]} />
          </radialGradient>

          <linearGradient id={`gasRib-${uid}`} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor={theme.pedalRibStops[0]} />
            <stop offset="40%" stopColor={theme.pedalRibStops[1]} />
            <stop offset="72%" stopColor={theme.pedalRibStops[2]} />
            <stop offset="100%" stopColor={theme.pedalRibStops[3]} />
          </linearGradient>
        </defs>

        {/* Extruded 3D bottom-depth body shadow */}
        <path
          d="M 12 8 Q 12 4 17 5 L 65 13 Q 70 14 70 19 L 69 116 Q 69 121 64 122 L 18 128 Q 12 128 12 122 Z"
          transform="translate(0, 4)"
          fill="#050608"
        />

        {/* Car-Matched Metallic Outer Chamfered Frame */}
        <path
          d="M 11 7 Q 11 3 16 4 L 66 12 Q 71 13 71 18 L 70 116 Q 70 121 65 122 L 17 127 Q 11 127 11 121 Z"
          fill={`url(#gasBack-${uid})`}
          stroke={pressed ? theme.pedalFrameStrokePressed : theme.pedalFrameStroke}
          strokeWidth={pressed ? '1.9' : '1.25'}
        />

        {/* Main Sculpted Rubber / Carbon Pad Face */}
        <path
          d="M 14 10 Q 14 7 18 8 L 63 15 Q 67 16 67 20 L 66 113 Q 66 117 62 118 L 19 122 Q 14 122 14 118 Z"
          fill={`url(#gasFace-${uid})`}
          stroke="rgba(0,0,0,0.68)"
          strokeWidth="1"
        />

        {/* Solaris-GT Subtle Center Carbon Racing Stripe + Gold Edge */}
        {isSageGold && (
          <path
            d="M 35 12 L 45 14 L 44 95 L 34 95 Z"
            fill="rgba(0,0,0,0.34)"
            stroke="rgba(212,178,102,0.28)"
            strokeWidth="0.6"
          />
        )}

        {/* Subtle vertical cushion highlight spine */}
        <rect
          x="36"
          y="16"
          width="8"
          height="78"
          rx="4"
          fill="rgba(255,255,255,0.045)"
        />

        {/* Soft diagonal highlight across upper face */}
        <path
          d="M 15 11 L 65 19 L 65 36 L 15 28 Z"
          fill="rgba(255,255,255,0.045)"
        />

        {/* Car-matched micro top accent bar */}
        <path
          d="M 20 10.5 L 58 16.5"
          stroke={theme.accentCss}
          strokeWidth={isStealth ? '1.6' : '1.4'}
          strokeLinecap="round"
          opacity={pressed ? '1' : '0.72'}
        />

        {/* 6 Deep Recessed Circular Cutouts (2x3 Grid) */}
        {holes.map(({ cx, cy }, idx) => (
          <g key={idx}>
            <circle cx={cx} cy={cy} r="10.4" fill={`url(#gasLip-${uid})`} />
            <circle
              cx={cx}
              cy={cy}
              r="8.7"
              fill={`url(#gasHole-${uid})`}
              stroke="rgba(0,0,0,0.78)"
              strokeWidth="0.9"
            />
            <path
              d={`M ${cx - 6.2} ${cy + 4.8} A 7.8 7.8 0 0 0 ${cx + 6.4} ${cy + 4.2}`}
              fill="none"
              stroke={theme.pedalHoleCatchlight}
              strokeWidth={isStealth ? '1.5' : '1.2'}
              strokeLinecap="round"
            />
          </g>
        ))}

        {/* Bottom Angled/Stepped Car-Matched Grip Bars (2 Parallel Zigzag Ribs) */}
        <path
          d="M 17 104 L 31 104 L 39 97 L 63 97"
          fill="none"
          stroke="#050608"
          strokeWidth="4.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M 17 103.5 L 31 103.5 L 39 96.5 L 63 96.5"
          fill="none"
          stroke={`url(#gasRib-${uid})`}
          strokeWidth={isStealth ? '2.1' : '1.8'}
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        <path
          d="M 17 115 L 33 115 L 41 107.5 L 63 107.5"
          fill="none"
          stroke="#050608"
          strokeWidth="4.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M 17 114.5 L 33 114.5 L 41 107 L 63 107"
          fill="none"
          stroke={`url(#gasRib-${uid})`}
          strokeWidth={isStealth ? '2.1' : '1.8'}
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Lower Signature Accent Tab */}
        {theme.pedalBottomNotchColor && (
          <rect
            x="24"
            y="121.2"
            width="30"
            height="2.4"
            rx="1.2"
            fill={theme.pedalBottomNotchColor}
            opacity={pressed ? '1' : '0.8'}
          />
        )}
      </svg>
    </button>
  );
};

/**
 * 3D Sculpted 4-Hole Brake / Reverse Pedal (Car-Matched, Zero Text Labels)
 */
export const BrakePedal3D: React.FC<HardwareButtonProps> = ({
  ariaLabel,
  size = 'deck',
  theme = getCockpitTheme('apex-v12'),
  onPressStart,
  onPressEnd,
}) => {
  const uid = useId().replace(/:/g, '');
  const { pressed, handlers } = usePressBinding(onPressStart, onPressEnd);

  const sizeClass =
    size === 'deck'
      ? 'h-[80px] w-[76px] sm:h-[98px] sm:w-[92px]'
      : 'h-[76px] w-[72px] sm:h-[90px] sm:w-[84px] [@media(max-height:520px)]:h-[84px] [@media(max-height:520px)]:w-[78px]';

  const holes = [
    { cx: 31, cy: 36 },
    { cx: 69, cy: 36 },
    { cx: 31, cy: 61 },
    { cx: 69, cy: 61 },
  ];

  const faceStops = pressed ? theme.pedalFaceStopsPressed : theme.pedalFaceStops;
  const isStealth = theme.wheelStyle === 'stealth-drl';

  return (
    <button
      type="button"
      aria-label={ariaLabel}
      {...handlers}
      className={`relative flex shrink-0 ${sizeClass} items-center justify-center touch-none select-none cursor-pointer focus:outline-none`}
      style={{
        transform: pressed
          ? 'perspective(380px) rotateX(18deg) translateY(4px) scale(0.95)'
          : 'perspective(380px) rotateX(5deg) translateY(0px) scale(1)',
        transition: 'transform 70ms cubic-bezier(0.16, 1, 0.3, 1)',
      }}
    >
      <svg
        viewBox="0 0 100 96"
        className="h-full w-full overflow-visible drop-shadow-[0_11px_15px_rgba(0,0,0,0.85)]"
      >
        <defs>
          <linearGradient id={`brkBevel-${uid}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={theme.pedalFrameStops[0]} />
            <stop offset="50%" stopColor={theme.pedalFrameStops[1]} />
            <stop offset="100%" stopColor={theme.pedalFrameStops[2]} />
          </linearGradient>

          <linearGradient id={`brkFace-${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={faceStops[0]} />
            <stop offset="28%" stopColor={faceStops[1]} />
            <stop offset="100%" stopColor={faceStops[2]} />
          </linearGradient>

          <pattern
            id={`brkKnurl-${uid}`}
            width="10"
            height="10"
            patternUnits="userSpaceOnUse"
            patternTransform="rotate(45)"
          >
            <line x1="0" y1="0" x2="0" y2="10" stroke="rgba(255,255,255,0.038)" strokeWidth="1" />
            <line x1="0" y1="0" x2="10" y2="0" stroke="rgba(0,0,0,0.2)" strokeWidth="1" />
          </pattern>

          <radialGradient id={`brkLip-${uid}`} cx="40%" cy="32%" r="68%">
            <stop offset="0%" stopColor={theme.pedalLipStops[0]} />
            <stop offset="62%" stopColor={theme.pedalLipStops[1]} />
            <stop offset="100%" stopColor={theme.pedalLipStops[2]} />
          </radialGradient>

          <radialGradient id={`brkHole-${uid}`} cx="50%" cy="46%" r="60%">
            <stop offset="0%" stopColor={theme.pedalHoleStops[0]} />
            <stop offset="72%" stopColor={theme.pedalHoleStops[1]} />
            <stop offset="100%" stopColor={theme.pedalHoleStops[2]} />
          </radialGradient>

          <linearGradient id={`brkRib-${uid}`} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor={theme.pedalRibStops[0]} />
            <stop offset="38%" stopColor={theme.pedalRibStops[1]} />
            <stop offset="72%" stopColor={theme.pedalRibStops[2]} />
            <stop offset="100%" stopColor={theme.pedalRibStops[3]} />
          </linearGradient>
        </defs>

        {/* Extruded 3D bottom-depth shadow wall */}
        <path
          d="M 10 14 Q 10 10 14 10 L 86 10 Q 90 10 90 14 L 90 66 Q 90 73 84 79 L 74 87 Q 70 90 65 90 L 35 90 Q 30 90 26 87 L 16 79 Q 10 73 10 66 Z"
          transform="translate(0, 4)"
          fill="#050608"
        />

        {/* Car-Matched Metallic Outer Chamfered Shield Frame */}
        <path
          d="M 9 13 Q 9 9 13 9 L 87 9 Q 91 9 91 13 L 91 65 Q 91 72 85 78 L 75 86 Q 71 89 66 89 L 34 89 Q 29 89 25 86 L 15 78 Q 9 72 9 65 Z"
          fill={`url(#brkBevel-${uid})`}
          stroke={pressed ? theme.pedalFrameStrokePressed : theme.pedalFrameStroke}
          strokeWidth={pressed ? '1.9' : '1.25'}
        />

        {/* Inner Sculpted Rubber Pad */}
        <path
          d="M 13 13 L 87 13 L 87 64 Q 87 70 82 75 L 72 83 Q 69 85 65 85 L 35 85 Q 31 85 28 83 L 18 75 Q 13 70 13 64 Z"
          fill={`url(#brkFace-${uid})`}
          stroke="rgba(0,0,0,0.68)"
          strokeWidth="1"
        />

        {/* Subtle diamond grip texture on upper pad */}
        <path
          d="M 13 13 L 87 13 L 87 64 Q 87 70 82 75 L 72 83 Q 69 85 65 85 L 35 85 Q 31 85 28 83 L 18 75 Q 13 70 13 64 Z"
          fill={`url(#brkKnurl-${uid})`}
        />

        {/* Top Accent Trim Line */}
        <line
          x1="22"
          y1="15.5"
          x2="78"
          y2="15.5"
          stroke={theme.accentCss}
          strokeWidth={isStealth ? '1.6' : '1.4'}
          strokeLinecap="round"
          opacity={pressed ? '1' : '0.78'}
        />

        {/* Soft pillowed cushion ridge across center */}
        <ellipse cx="50" cy="48" rx="14" ry="20" fill="rgba(255,255,255,0.035)" />

        {/* 4 Deep Recessed Circular Cutouts (2x2 Grid) */}
        {holes.map(({ cx, cy }, idx) => (
          <g key={idx}>
            <circle cx={cx} cy={cy} r="11.6" fill={`url(#brkLip-${uid})`} />
            <circle
              cx={cx}
              cy={cy}
              r="9.7"
              fill={`url(#brkHole-${uid})`}
              stroke="rgba(0,0,0,0.78)"
              strokeWidth="0.9"
            />
            <path
              d={`M ${cx - 6.8} ${cy + 5.2} A 8.4 8.4 0 0 0 ${cx + 6.9} ${cy + 4.8}`}
              fill="none"
              stroke={theme.pedalHoleCatchlight}
              strokeWidth={isStealth ? '1.5' : '1.2'}
              strokeLinecap="round"
            />
          </g>
        ))}

        {/* Dual Horizontal Car-Matched Lower Grip Bars */}
        <rect x="27" y="71.5" width="46" height="3.2" rx="1.6" fill="#050608" />
        <rect x="27" y="71.5" width="46" height="1.6" rx="0.8" fill={`url(#brkRib-${uid})`} />

        <rect x="31" y="79" width="38" height="3.2" rx="1.6" fill="#050608" />
        <rect x="31" y="79" width="38" height="1.6" rx="0.8" fill={`url(#brkRib-${uid})`} />

        {/* Phantom-LM Twin Red Tow-Hook Style Tabs on Bottom Corners / Accent Notch */}
        {isStealth ? (
          <>
            <rect
              x="16"
              y="72"
              width="5.5"
              height="6"
              rx="1.8"
              fill="none"
              stroke="#ff3322"
              strokeWidth="1.7"
            />
            <rect
              x="78.5"
              y="72"
              width="5.5"
              height="6"
              rx="1.8"
              fill="none"
              stroke="#ff3322"
              strokeWidth="1.7"
            />
          </>
        ) : (
          theme.pedalBottomNotchColor && (
            <rect
              x="38"
              y="85.8"
              width="24"
              height="2"
              rx="1"
              fill={theme.pedalBottomNotchColor}
              opacity={pressed ? '1' : '0.82'}
            />
          )
        )}
      </svg>
    </button>
  );
};

/**
 * 3D Rally Carbon Handbrake / Drift Trigger (Car-Matched, Zero Text Labels)
 */
export const DriftLever3D: React.FC<HardwareButtonProps> = ({
  ariaLabel,
  size = 'deck',
  theme = getCockpitTheme('apex-v12'),
  onPressStart,
  onPressEnd,
}) => {
  const uid = useId().replace(/:/g, '');
  const { pressed, handlers } = usePressBinding(onPressStart, onPressEnd);

  const sizeClass =
    size === 'deck'
      ? 'h-[62px] w-[62px] sm:h-[102px] sm:w-[72px]'
      : 'h-[78px] w-[54px] sm:h-[94px] sm:w-[68px] [@media(max-height:520px)]:h-[86px] [@media(max-height:520px)]:w-[60px]';

  return (
    <button
      type="button"
      aria-label={ariaLabel}
      {...handlers}
      className={`relative flex shrink-0 ${sizeClass} items-center justify-center touch-none select-none cursor-pointer focus:outline-none`}
      style={{
        transform: pressed
          ? 'perspective(360px) rotateX(22deg) translateY(3px) scale(0.95)'
          : 'perspective(360px) rotateX(4deg) translateY(0px) scale(1)',
        transition: 'transform 70ms cubic-bezier(0.16, 1, 0.3, 1)',
      }}
    >
      <svg
        viewBox="0 0 80 110"
        className="h-full w-full overflow-visible drop-shadow-[0_9px_13px_rgba(0,0,0,0.72)]"
      >
        <defs>
          <linearGradient id={`drfBody-${uid}`} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor={theme.spokeBodyStops[0]} />
            <stop offset="45%" stopColor={theme.spokeBodyStops[1]} />
            <stop offset="100%" stopColor={theme.spokeBodyStops[2]} />
          </linearGradient>
          <linearGradient id={`drfCap-${uid}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={theme.driftCapStops[0]} />
            <stop offset="50%" stopColor={theme.driftCapStops[1]} />
            <stop offset="100%" stopColor={theme.driftCapStops[2]} />
          </linearGradient>
        </defs>

        {pressed && (
          <ellipse cx="40" cy="56" rx="30" ry="44" fill={theme.driftGlowRgba} />
        )}

        {/* Base Aluminum Bracket */}
        <rect x="14" y="64" width="52" height="36" rx="8" fill="#070a12" />
        <rect
          x="14"
          y="60"
          width="52"
          height="36"
          rx="8"
          fill={theme.spokeBodyStops[0]}
          stroke={pressed ? theme.accentCss : theme.hubStrokeColor}
          strokeWidth="1.4"
        />

        {/* 3D Cylindrical Knurled Drift Handle Grip */}
        <rect
          x="22"
          y="10"
          width="36"
          height="74"
          rx="14"
          fill={`url(#drfBody-${uid})`}
          stroke="rgba(255,255,255,0.22)"
          strokeWidth="1.3"
        />

        {/* Car-Matched Anodized Top Cap & Collar Ring */}
        <rect
          x="22"
          y="10"
          width="36"
          height="18"
          rx="10"
          fill={`url(#drfCap-${uid})`}
        />
        <rect x="20" y="25" width="40" height="5" rx="2.5" fill={theme.driftCollarColor} />

        {/* Grip Rib Rings */}
        <line x1="25" y1="38" x2="55" y2="38" stroke="#0b0f19" strokeWidth="2.5" />
        <line x1="25" y1="46" x2="55" y2="46" stroke="#0b0f19" strokeWidth="2.5" />
        <line x1="25" y1="54" x2="55" y2="54" stroke="#0b0f19" strokeWidth="2.5" />
        <line x1="25" y1="62" x2="55" y2="62" stroke="#0b0f19" strokeWidth="2.5" />

        {/* Nitro / Drift Lightning Bolt Crest */}
        <polygon
          points="42,70 33,82 39,82 37,92 47,79 41,79"
          fill={pressed ? '#FFFFFF' : theme.driftBoltColor}
        />
      </svg>
    </button>
  );
};

