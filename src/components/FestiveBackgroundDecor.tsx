interface FestiveBackgroundDecorProps {
  enabled: boolean;
}

const DRIFT_MOTIFS = [
  { left: '4%', size: 22, delay: '0s', dur: '17s', kind: 'snowflake' as const },
  { left: '12%', size: 12, delay: '-4s', dur: '14s', kind: 'star' as const },
  { left: '21%', size: 18, delay: '-8s', dur: '20s', kind: 'snowflake' as const },
  { left: '34%', size: 10, delay: '-2s', dur: '15s', kind: 'berry' as const },
  { left: '48%', size: 14, delay: '-11s', dur: '19s', kind: 'star' as const },
  { left: '61%', size: 20, delay: '-6s', dur: '18s', kind: 'snowflake' as const },
  { left: '74%', size: 11, delay: '-9s', dur: '16s', kind: 'star' as const },
  { left: '84%', size: 19, delay: '-3s', dur: '21s', kind: 'snowflake' as const },
  { left: '93%', size: 13, delay: '-13s', dur: '15s', kind: 'berry' as const },
  { left: '7%', size: 11, delay: '-10s', dur: '16s', kind: 'star' as const },
  { left: '28%', size: 15, delay: '-5s', dur: '22s', kind: 'holly' as const },
  { left: '68%', size: 15, delay: '-1s', dur: '23s', kind: 'holly' as const },
  { left: '89%', size: 12, delay: '-7s', dur: '17s', kind: 'star' as const },
  { left: '53%', size: 18, delay: '-12s', dur: '21s', kind: 'snowflake' as const },
];

const SIDE_ORNAMENTS = [
  { side: 'left' as const, top: '12%', cord: 58, color: 'burgundy', delay: '0s' },
  { side: 'left' as const, top: '38%', cord: 74, color: 'gold', delay: '-1.4s' },
  { side: 'left' as const, top: '66%', cord: 52, color: 'forest', delay: '-0.8s' },
  { side: 'right' as const, top: '18%', cord: 68, color: 'gold', delay: '-0.6s' },
  { side: 'right' as const, top: '46%', cord: 56, color: 'burgundy', delay: '-1.8s' },
  { side: 'right' as const, top: '76%', cord: 64, color: 'forest', delay: '-1.1s' },
];

function BotanicalSnowflake({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <g stroke="var(--color-forest)" strokeOpacity="0.24" strokeWidth="1.2" strokeLinecap="round">
        <path d="M12 2 V22 M2 12 H22 M4.9 4.9 L19.1 19.1 M19.1 4.9 L4.9 19.1" />
        <path d="M12 5 L9.5 3 M12 5 L14.5 3 M12 19 L9.5 21 M12 19 L14.5 21" />
        <path d="M5 12 L3 9.5 M5 12 L3 14.5 M19 12 L21 9.5 M19 12 L21 14.5" />
      </g>
    </svg>
  );
}

function FourPointStar({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M12 2 L14.2 9.8 L22 12 L14.2 14.2 L12 22 L9.8 14.2 L2 12 L9.8 9.8 Z"
        fill="var(--color-gold)"
        fillOpacity="0.32"
      />
    </svg>
  );
}

function HollySprig({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 28 28" fill="none" aria-hidden="true">
      <path
        d="M14 14 C8 11, 5 6, 7 3 C11 5, 13 8, 14 14 Z"
        fill="var(--color-forest)"
        fillOpacity="0.22"
      />
      <path
        d="M14 14 C20 11, 23 6, 21 3 C17 5, 15 8, 14 14 Z"
        fill="var(--color-deep-forest)"
        fillOpacity="0.2"
      />
      <circle cx="14" cy="15" r="2.2" fill="var(--color-burgundy)" fillOpacity="0.32" />
      <circle cx="11.6" cy="17.2" r="1.9" fill="var(--color-burgundy)" fillOpacity="0.28" />
      <circle cx="16.4" cy="17.2" r="1.9" fill="var(--color-burgundy)" fillOpacity="0.28" />
    </svg>
  );
}

/**
 * Subtle, joyful Christmas celebration background layer for reading sections.
 * Sits strictly behind content (z-[5], pointer-events-none) so matte ivory cards
 * and ink typography remain sharp and effortless to read.
 */
export function FestiveBackgroundDecor({ enabled }: FestiveBackgroundDecorProps) {
  if (!enabled) return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[5] overflow-hidden"
    >
      {/* Slowly drifting botanical snowflakes, golden stars, and holly motifs */}
      {DRIFT_MOTIFS.map((m, i) => (
        <div
          key={i}
          className="absolute -top-8 will-change-transform"
          style={{
            left: m.left,
            animation: `festiveFloatDown ${m.dur} linear ${m.delay} infinite`,
          }}
        >
          <div style={{ animation: `festiveGentleSway ${6 + (i % 4)}s ease-in-out ${m.delay} infinite` }}>
            {m.kind === 'snowflake' && <BotanicalSnowflake size={m.size} />}
            {m.kind === 'star' && <FourPointStar size={m.size} />}
            {m.kind === 'holly' && <HollySprig size={m.size} />}
            {m.kind === 'berry' && (
              <span
                className="block rounded-full bg-burgundy/25"
                style={{ width: m.size * 0.65, height: m.size * 0.65 }}
              />
            )}
          </div>
        </div>
      ))}

      {/* Quiet side-margin hanging ornaments (visible on wide desktop margins only) */}
      {SIDE_ORNAMENTS.map((o, i) => {
        const fill =
          o.color === 'burgundy'
            ? 'var(--color-burgundy)'
            : o.color === 'gold'
              ? 'var(--color-gold)'
              : 'var(--color-forest)';
        return (
          <div
            key={i}
            className={`hidden 2xl:flex absolute flex-col items-center origin-top opacity-45 ${
              o.side === 'left' ? 'left-5' : 'right-5'
            }`}
            style={{
              top: o.top,
              animation: `festiveOrnamentSway 4.8s ease-in-out ${o.delay} infinite`,
            }}
          >
            <div className="w-px bg-gold/60" style={{ height: `${o.cord}px` }} />
            <svg width="26" height="30" viewBox="0 0 26 30" fill="none">
              <rect x="9.5" y="1" width="7" height="4" rx="1" fill="var(--color-gold)" />
              <circle cx="13" cy="17" r="10.5" fill={fill} fillOpacity="0.3" stroke={fill} strokeWidth="1.2" />
              <path
                d="M4.5 17 H21.5"
                stroke="var(--color-gold)"
                strokeWidth="1.2"
                strokeOpacity="0.65"
              />
              <circle cx="13" cy="12.5" r="2" fill="var(--color-ivory)" fillOpacity="0.5" />
            </svg>
          </div>
        );
      })}
    </div>
  );
}
