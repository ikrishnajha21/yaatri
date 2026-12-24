interface FestiveSectionDividerProps {
  variant?: 'star' | 'bell' | 'bauble' | 'holly';
}

/**
 * Heirloom matte gold & evergreen section divider with swaying holiday medallion
 * and quietly pulsing micro fairy-light dots. Pure canonical tokens.css colors.
 */
export function FestiveSectionDivider({ variant = 'star' }: FestiveSectionDividerProps) {
  return (
    <div
      aria-hidden="true"
      className="relative mx-auto flex max-w-7xl items-center justify-center gap-4 px-6 py-2 lg:px-10"
    >
      {/* Left evergreen swag hairline */}
      <div className="relative flex flex-1 items-center">
        <div className="h-px w-full bg-gold/45" />
        <svg
          viewBox="0 0 180 18"
          fill="none"
          className="pointer-events-none hidden h-4 w-44 shrink-0 sm:block"
        >
          <path
            d="M0 9 Q45 17 90 9 Q135 17 180 9"
            stroke="var(--color-forest)"
            strokeOpacity="0.45"
            strokeWidth="1.5"
          />
          {[22, 62, 118, 158].map((x, idx) => (
            <circle
              key={x}
              cx={x}
              cy={13}
              r="2.4"
              fill={idx % 2 === 0 ? 'var(--color-gold)' : 'var(--color-burgundy)'}
              style={{
                animation: `festiveBulbPulse 2.8s ease-in-out ${idx * 0.45}s infinite`,
              }}
            />
          ))}
        </svg>
      </div>

      {/* Central swaying ornament medallion */}
      <div
        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-gold/65 bg-ivory origin-top"
        style={{ animation: 'festiveOrnamentSway 5.2s ease-in-out infinite' }}
      >
        {variant === 'star' && (
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
            <path
              d="M12 2 L14.4 9.2 L22 12 L14.4 14.8 L12 22 L9.6 14.8 L2 12 L9.6 9.2 Z"
              fill="var(--color-gold)"
            />
            <circle cx="12" cy="12" r="2.2" fill="var(--color-ivory)" />
          </svg>
        )}
        {variant === 'bell' && (
          <svg width="19" height="19" viewBox="0 0 24 24" fill="none">
            <path
              d="M12 3 C8 3, 6 7, 6 12 L4 17 H20 L18 12 C18 7, 16 3, 12 3 Z"
              fill="var(--color-gold)"
              stroke="var(--color-ink)"
              strokeWidth="0.9"
            />
            <circle cx="12" cy="19.5" r="2" fill="var(--color-burgundy)" />
            <path d="M9 4 Q12 7 15 4" stroke="var(--color-burgundy)" strokeWidth="1.4" strokeLinecap="round" />
          </svg>
        )}
        {variant === 'bauble' && (
          <svg width="19" height="19" viewBox="0 0 24 24" fill="none">
            <rect x="9.5" y="2" width="5" height="3.2" rx="0.8" fill="var(--color-gold)" />
            <circle cx="12" cy="13.5" r="7.5" fill="var(--color-burgundy)" />
            <path d="M5.5 13.5 H18.5" stroke="var(--color-gold)" strokeWidth="1.4" />
            <circle cx="9.8" cy="10.2" r="1.4" fill="var(--color-ivory)" fillOpacity="0.65" />
          </svg>
        )}
        {variant === 'holly' && (
          <svg width="22" height="22" viewBox="0 0 28 28" fill="none">
            <path d="M14 14 C7 11, 4 6, 6 3 C10 5, 13 9, 14 14 Z" fill="var(--color-forest)" />
            <path d="M14 14 C21 11, 24 6, 22 3 C18 5, 15 9, 14 14 Z" fill="var(--color-deep-forest)" />
            <circle cx="14" cy="15.5" r="2.6" fill="var(--color-burgundy)" />
            <circle cx="11.2" cy="18" r="2.2" fill="var(--color-burgundy)" />
            <circle cx="16.8" cy="18" r="2.2" fill="var(--color-burgundy)" />
          </svg>
        )}
      </div>

      {/* Right evergreen swag hairline */}
      <div className="relative flex flex-1 items-center">
        <svg
          viewBox="0 0 180 18"
          fill="none"
          className="pointer-events-none hidden h-4 w-44 shrink-0 sm:block"
        >
          <path
            d="M0 9 Q45 17 90 9 Q135 17 180 9"
            stroke="var(--color-forest)"
            strokeOpacity="0.45"
            strokeWidth="1.5"
          />
          {[22, 62, 118, 158].map((x, idx) => (
            <circle
              key={x}
              cx={x}
              cy={13}
              r="2.4"
              fill={idx % 2 === 0 ? 'var(--color-burgundy)' : 'var(--color-gold)'}
              style={{
                animation: `festiveBulbPulse 2.8s ease-in-out ${idx * 0.45 + 0.25}s infinite`,
              }}
            />
          ))}
        </svg>
        <div className="h-px w-full bg-gold/45" />
      </div>
    </div>
  );
}
