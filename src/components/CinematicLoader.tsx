import { useEffect, useState } from 'react';

interface CinematicLoaderProps {
  visible: boolean;
  progress: number;
  /** Screen coordinates (%) matching the hero opening lamp for a seamless transition */
  lampPos?: { xPct: number; yPct: number };
}

const LOADER_STARS = [
  { x: 12, y: 18, r: 1.5, d: '0s' },
  { x: 24, y: 31, r: 1.1, d: '0.7s' },
  { x: 37, y: 12, r: 1.4, d: '1.2s' },
  { x: 64, y: 14, r: 1.6, d: '0.3s' },
  { x: 78, y: 26, r: 1.2, d: '1.5s' },
  { x: 89, y: 16, r: 1.5, d: '0.9s' },
  { x: 18, y: 74, r: 1.2, d: '0.5s' },
  { x: 83, y: 72, r: 1.3, d: '1.1s' },
  { x: 72, y: 82, r: 1.0, d: '0.2s' },
  { x: 30, y: 80, r: 1.4, d: '0.8s' },
];

/**
 * Themed Midnight Lanterns × YaaTri page loader using only canonical tokens.css colors:
 * - Floating winter paper lantern illustration with brass progress ring
 * - Subtle twinkling starfield and warm golden halo
 * - Bold YaaTri crest wordmark + Atharva University title
 * - Real load progress bar and concise contextual status phrase
 */
export function CinematicLoader({ visible, progress }: CinematicLoaderProps) {
  const clamped = Math.max(0, Math.min(1, progress));
  const pct = Math.round(clamped * 100);
  const [rendered, setRendered] = useState(visible);

  useEffect(() => {
    if (visible) {
      setRendered(true);
      return;
    }
    const timer = window.setTimeout(() => setRendered(false), 360);
    return () => window.clearTimeout(timer);
  }, [visible]);

  if (!rendered) return null;

  const ringRadius = 64;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const dashOffset = ringCircumference * (1 - clamped);

  const statusText =
    pct < 40
      ? 'Lighting the midnight lanterns…'
      : pct < 85
        ? 'Preparing your winter journey…'
        : 'Welcome to YaaTri';

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={`Loading YaaTri — ${pct}%`}
      aria-hidden={!visible}
      className={`fixed inset-0 z-[70] flex flex-col items-center justify-center overflow-hidden bg-night text-ivory transition-opacity duration-300 ease-out ${
        visible ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
      }`}
    >
      {/* Subtle twinkling starfield */}
      <svg
        viewBox="0 0 100 100"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full opacity-55"
      >
        {LOADER_STARS.map((s, idx) => (
          <circle
            key={idx}
            cx={s.x}
            cy={s.y}
            r={s.r * 0.22}
            fill="var(--color-ivory)"
            style={{
              animation: `loaderStarTwinkle 2.6s ease-in-out ${s.d} infinite`,
            }}
          />
        ))}
      </svg>

      {/* Soft warm radial glow centered behind lantern */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute h-80 w-80 rounded-full sm:h-96 sm:w-96"
        style={{
          background:
            'radial-gradient(circle, color-mix(in srgb, var(--color-gold) 22%, transparent) 0%, color-mix(in srgb, var(--color-forest) 16%, transparent) 42%, transparent 72%)',
        }}
      />

      {/* Center lantern emblem + brass progress ring */}
      <div className="relative flex flex-col items-center px-6 text-center">
        <div className="relative flex h-36 w-36 items-center justify-center sm:h-40 sm:w-40">
          {/* Circular brass progress ring */}
          <svg
            viewBox="0 0 148 148"
            className="absolute inset-0 h-full w-full -rotate-90"
            aria-hidden="true"
          >
            <circle
              cx="74"
              cy="74"
              r={ringRadius}
              fill="none"
              stroke="var(--color-ivory)"
              strokeOpacity="0.14"
              strokeWidth="1.5"
            />
            <circle
              cx="74"
              cy="74"
              r={ringRadius}
              fill="none"
              stroke="var(--color-gold)"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeDasharray={ringCircumference}
              strokeDashoffset={dashOffset}
              style={{ transition: 'stroke-dashoffset 220ms ease-out' }}
            />
          </svg>

          {/* Gently floating paper lantern illustration */}
          <svg
            width="64"
            height="80"
            viewBox="0 0 64 80"
            fill="none"
            aria-hidden="true"
            className="relative"
            style={{ animation: 'loaderLanternFloat 2.8s ease-in-out infinite' }}
          >
            {/* Top ring & wire */}
            <path
              d="M24 14 H40"
              stroke="var(--color-gold)"
              strokeWidth="1.6"
              strokeLinecap="round"
            />
            <path
              d="M26 14 L22 20 M38 14 L42 20"
              stroke="var(--color-gold)"
              strokeWidth="1.1"
              strokeOpacity="0.8"
            />
            {/* Paper lantern body */}
            <path
              d="M17 24 C17 19, 47 19, 47 24 L43 56 C42 60, 22 60, 21 56 Z"
              fill="var(--color-gold)"
              fillOpacity={0.18 + clamped * 0.34}
              stroke="var(--color-gold)"
              strokeWidth="1.5"
            />
            {/* Warm vertical ribs */}
            <path
              d="M27 20 C26 32, 26 44, 27 59 M37 20 C38 32, 38 44, 37 59"
              stroke="var(--color-ivory)"
              strokeOpacity="0.35"
              strokeWidth="0.9"
            />
            {/* Horizontal bands */}
            <path
              d="M19 35 H45 M20 47 H44"
              stroke="var(--color-gold)"
              strokeOpacity="0.45"
              strokeWidth="0.9"
            />
            {/* Inner candle glow core */}
            <ellipse
              cx="32"
              cy="44"
              rx="6.5"
              ry="8.5"
              fill="var(--color-ivory)"
              fillOpacity={0.35 + clamped * 0.55}
              className="loader-lamp-breathe"
            />
            <ellipse
              cx="32"
              cy="46"
              rx="3"
              ry="4.5"
              fill="var(--color-gold)"
              fillOpacity="0.95"
            />
            {/* Bottom brass rim & tassel */}
            <path
              d="M24 59 H40"
              stroke="var(--color-gold)"
              strokeWidth="2"
              strokeLinecap="round"
            />
            <path
              d="M32 60 V71"
              stroke="var(--color-burgundy)"
              strokeWidth="2"
              strokeLinecap="round"
            />
            <circle cx="32" cy="72" r="2.2" fill="var(--color-gold)" />
          </svg>
        </div>

        {/* Brand wordmark matching hero crest */}
        <p className="mt-5 font-display text-2xl font-normal tracking-[0.02em] text-ivory sm:text-3xl">
          Atharva University
        </p>
        <p className="mt-2 inline-flex items-center gap-2 rounded-sm border border-gold bg-ivory px-4 py-1 font-sans text-base font-extrabold tracking-[0.06em] text-night">
          <span className="h-1.5 w-1.5 rounded-full bg-burgundy" aria-hidden="true" />
          <span>YaaTri</span>
          <span className="h-1.5 w-1.5 rounded-full bg-burgundy" aria-hidden="true" />
        </p>

        {/* Hairline gold progress bar */}
        <div className="mt-6 h-[2px] w-48 overflow-hidden rounded-full bg-ivory/15 sm:w-56">
          <div
            className="h-full origin-left bg-gold transition-transform duration-200 ease-out"
            style={{ transform: `scaleX(${clamped})` }}
          />
        </div>

        <p className="mt-3 font-sans text-xs text-ivory/80">
          {statusText}{' '}
          <span className="ml-1 tabular-nums font-semibold text-gold">{pct}%</span>
        </p>
      </div>
    </div>
  );
}
