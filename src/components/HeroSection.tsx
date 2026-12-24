import { useEffect, useRef, useState } from 'react';
import { HeroCarouselScene, type LampScreenCoords } from './HeroCarouselScene';

interface HeroSectionProps {
  scrollProgressRef: React.MutableRefObject<number>;
  snowEnabled: boolean;
  loaderVisible: boolean;
  onLampScreenPos?: (coords: LampScreenCoords) => void;
  onExploreTimetable: () => void;
  onSceneReady: () => void;
  onSceneProgress: (fraction: number) => void;
  onIntroComplete?: () => void;
}

/**
 * Pure, uncluttered cinematic hero using native CSS sticky positioning:
 * - Zero GSAP pin-spacer mutation, zero wheel lag, silky native trackpad/mouse scrolling
 * - Locked 3D scene, Midnight Lanterns world, camera, lighting, intro, and "Atharva University"
 * - Bold, high-contrast "YaaTri" mark directly below "Atharva University"
 * - Keyboard-only skip link for accessibility
 */
export function HeroSection({
  scrollProgressRef,
  snowEnabled,
  loaderVisible,
  onLampScreenPos,
  onExploreTimetable,
  onSceneReady,
  onSceneProgress,
  onIntroComplete,
}: HeroSectionProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const titleWrapRef = useRef<HTMLDivElement>(null);
  const openingActiveRef = useRef(false);
  const dragVelocityRef = useRef(0);
  const skyClickRef = useRef<((ndcX: number, ndcY: number) => boolean) | null>(null);
  const isDraggingRef = useRef(false);
  const downPosRef = useRef({ x: 0, y: 0 });
  const lastDragXRef = useRef(0);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [introDone, setIntroDone] = useState(false);

  useEffect(() => {
    const prefersReduced =
      window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    setReducedMotion(prefersReduced);
    if (prefersReduced) {
      scrollProgressRef.current = 1.0;
      openingActiveRef.current = true;
      onIntroComplete?.();
    } else {
      scrollProgressRef.current = 0;
    }
  }, [scrollProgressRef, onIntroComplete]);

  // Begin the 5s opening sequence the instant the loader starts dissolving
  useEffect(() => {
    if (!loaderVisible) {
      openingActiveRef.current = true;
    }
  }, [loaderVisible]);

  // Native compositor-friendly scroll progress through the sticky 5-stage hero track
  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    let maxScroll = Math.max(1, track.offsetHeight - window.innerHeight);

    const updateProgress = () => {
      const p = Math.max(0, Math.min(1, window.scrollY / maxScroll));
      scrollProgressRef.current = p;
    };

    const handleResize = () => {
      maxScroll = Math.max(1, track.offsetHeight - window.innerHeight);
      updateProgress();
    };

    handleResize();
    window.addEventListener('scroll', updateProgress, { passive: true });
    window.addEventListener('resize', handleResize, { passive: true });

    const ro =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => handleResize()) : null;
    ro?.observe(track);

    return () => {
      window.removeEventListener('scroll', updateProgress);
      window.removeEventListener('resize', handleResize);
      ro?.disconnect();
    };
  }, [scrollProgressRef]);

  const handleStagePointerDown = (e: React.PointerEvent<HTMLElement>) => {
    const target = e.target as HTMLElement;
    if (target.closest('a, button')) return;
    isDraggingRef.current = true;
    downPosRef.current = { x: e.clientX, y: e.clientY };
    lastDragXRef.current = e.clientX;
  };

  const handleStagePointerMove = (e: React.PointerEvent<HTMLElement>) => {
    if (!isDraggingRef.current) return;
    const dx = e.clientX - lastDragXRef.current;
    lastDragXRef.current = e.clientX;
    dragVelocityRef.current = Math.max(-4.5, Math.min(4.5, dragVelocityRef.current + dx * 0.02));
  };

  const handleStagePointerUp = (e: React.PointerEvent<HTMLElement>) => {
    if (isDraggingRef.current && introDone) {
      const moved = Math.hypot(e.clientX - downPosRef.current.x, e.clientY - downPosRef.current.y);
      if (moved < 6) {
        const rect = e.currentTarget.getBoundingClientRect();
        const ndcX = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        const ndcY = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        skyClickRef.current?.(ndcX, ndcY);
      }
    }
    isDraggingRef.current = false;
  };

  const handleStagePointerLeave = () => {
    isDraggingRef.current = false;
  };

  return (
    <div
      ref={trackRef}
      id="top"
      data-testid="hero-section"
      className="relative h-[185svh] w-full bg-night"
    >
      <section
        aria-label="Atharva University winter carousel"
        onPointerDown={handleStagePointerDown}
        onPointerMove={handleStagePointerMove}
        onPointerUp={handleStagePointerUp}
        onPointerLeave={handleStagePointerLeave}
        className="sticky top-0 flex h-[100svh] w-full select-none flex-col items-center justify-start overflow-hidden bg-night sm:cursor-grab active:sm:cursor-grabbing"
      >
        {/* Keyboard-only skip link */}
        <a
          href="#plan"
          onClick={(e) => {
            e.preventDefault();
            onExploreTimetable();
          }}
          className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[60] focus:bg-burgundy focus:px-4 focus:py-2 focus:font-sans focus:text-sm focus:font-medium focus:text-ivory focus:outline-2 focus:outline-gold"
        >
          Skip to trip planner
        </a>

        {/* Full-viewport 3D carousel scene */}
        <HeroCarouselScene
          scrollProgressRef={scrollProgressRef}
          openingActiveRef={openingActiveRef}
          titleWrapRef={titleWrapRef}
          snowEnabled={snowEnabled}
          dragVelocityRef={dragVelocityRef}
          skyClickRef={skyClickRef}
          onIntroDone={() => {
            setIntroDone(true);
            onIntroComplete?.();
          }}
          onLampScreenPos={onLampScreenPos}
          onReady={onSceneReady}
          onProgress={onSceneProgress}
        />

        {/* Heirloom outer-corner evergreen garlands, holly berries & swaying ornaments */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-[15] overflow-hidden">
          {/* Top-left evergreen pine bough & swaying burgundy bauble */}
          <svg
            viewBox="0 0 260 190"
            fill="none"
            className="absolute -top-2 -left-2 h-32 w-44 opacity-95 sm:h-44 sm:w-64 lg:h-48 lg:w-72"
          >
            {/* Pine swag branches */}
            <path d="M-8 10 Q75 18 148 64 Q195 92 238 44" stroke="var(--color-deep-forest)" strokeWidth="14" strokeLinecap="round" />
            <path d="M-8 10 Q72 22 146 66 Q192 94 236 46" stroke="var(--color-forest)" strokeWidth="8" strokeLinecap="round" strokeDasharray="6 4" />
            <path d="M12 -4 Q32 62 72 118" stroke="var(--color-deep-forest)" strokeWidth="11" strokeLinecap="round" />
            <path d="M12 -4 Q34 60 72 114" stroke="var(--color-forest)" strokeWidth="6" strokeLinecap="round" strokeDasharray="5 4" />
            {/* Gold tinsel filament */}
            <path d="M-4 18 Q76 32 148 74 Q194 100 232 54" stroke="var(--color-gold)" strokeWidth="1.6" strokeOpacity="0.85" />
            {/* Tiny warm micro fairy lights */}
            {[
              [42, 22], [86, 38], [126, 60], [168, 76], [208, 62], [44, 72], [62, 102],
            ].map(([cx, cy], idx) => (
              <g key={idx} style={{ animation: `festiveBulbPulse ${2.4 + (idx % 3) * 0.4}s ease-in-out ${idx * 0.35}s infinite` }}>
                <circle cx={cx} cy={cy} r="5.5" fill="var(--color-gold)" fillOpacity="0.28" />
                <circle cx={cx} cy={cy} r="2.6" fill="var(--color-ivory)" />
              </g>
            ))}
            {/* Burgundy velvet ribbon bow & holly berries */}
            <g transform="translate(88, 34)">
              <path d="M0 0 C-14 -12, -26 -2, -16 8 C-10 12, -4 6, 0 0 Z" fill="var(--color-burgundy)" stroke="var(--color-gold)" strokeWidth="0.9" />
              <path d="M0 0 C14 -12, 26 -2, 16 8 C10 12, 4 6, 0 0 Z" fill="var(--color-burgundy)" stroke="var(--color-gold)" strokeWidth="0.9" />
              <path d="M-2 3 L-10 26 M2 3 L12 24" stroke="var(--color-burgundy)" strokeWidth="3.5" strokeLinecap="round" />
              <circle cx="0" cy="1" r="4" fill="var(--color-gold)" />
            </g>
            {/* Holly berry clusters */}
            <circle cx="152" cy="64" r="3.4" fill="var(--color-burgundy)" />
            <circle cx="158" cy="69" r="3.1" fill="var(--color-burgundy)" />
            <circle cx="148" cy="70" r="2.8" fill="var(--color-burgundy)" />
            {/* Swaying brass bell & burgundy bauble */}
            <g style={{ transformOrigin: '54px 44px', animation: 'festiveOrnamentSway 4.6s ease-in-out infinite' }}>
              <line x1="54" y1="44" x2="54" y2="112" stroke="var(--color-gold)" strokeWidth="1.2" />
              <rect x="49" y="109" width="10" height="5" rx="1" fill="var(--color-gold)" />
              <circle cx="54" cy="126" r="13" fill="var(--color-burgundy)" stroke="var(--color-gold)" strokeWidth="1.4" />
              <path d="M41.5 126 H66.5" stroke="var(--color-gold)" strokeWidth="1.6" />
              <circle cx="49" cy="120" r="2.8" fill="var(--color-ivory)" fillOpacity="0.65" />
            </g>
            <g style={{ transformOrigin: '134px 66px', animation: 'festiveOrnamentSway 5.4s ease-in-out -1.4s infinite' }}>
              <line x1="134" y1="66" x2="134" y2="114" stroke="var(--color-gold)" strokeWidth="1.1" />
              <path d="M134 112 L136.6 119.5 L144.5 121.5 L136.6 123.5 L134 131 L131.4 123.5 L123.5 121.5 L131.4 119.5 Z" fill="var(--color-gold)" />
              <circle cx="134" cy="121.5" r="2" fill="var(--color-ivory)" />
            </g>
          </svg>

          {/* Top-right mirrored evergreen pine bough & swaying gold bauble */}
          <svg
            viewBox="0 0 260 190"
            fill="none"
            className="absolute -top-2 -right-2 h-32 w-44 -scale-x-100 opacity-95 sm:h-44 sm:w-64 lg:h-48 lg:w-72"
          >
            <path d="M-8 10 Q75 18 148 64 Q195 92 238 44" stroke="var(--color-deep-forest)" strokeWidth="14" strokeLinecap="round" />
            <path d="M-8 10 Q72 22 146 66 Q192 94 236 46" stroke="var(--color-forest)" strokeWidth="8" strokeLinecap="round" strokeDasharray="6 4" />
            <path d="M12 -4 Q32 62 72 118" stroke="var(--color-deep-forest)" strokeWidth="11" strokeLinecap="round" />
            <path d="M12 -4 Q34 60 72 114" stroke="var(--color-forest)" strokeWidth="6" strokeLinecap="round" strokeDasharray="5 4" />
            <path d="M-4 18 Q76 32 148 74 Q194 100 232 54" stroke="var(--color-gold)" strokeWidth="1.6" strokeOpacity="0.85" />
            {[
              [42, 22], [86, 38], [126, 60], [168, 76], [208, 62], [44, 72], [62, 102],
            ].map(([cx, cy], idx) => (
              <g key={idx} style={{ animation: `festiveBulbPulse ${2.5 + (idx % 3) * 0.35}s ease-in-out ${idx * 0.4 + 0.2}s infinite` }}>
                <circle cx={cx} cy={cy} r="5.5" fill="var(--color-gold)" fillOpacity="0.28" />
                <circle cx={cx} cy={cy} r="2.6" fill="var(--color-ivory)" />
              </g>
            ))}
            <g transform="translate(88, 34)">
              <path d="M0 0 C-14 -12, -26 -2, -16 8 C-10 12, -4 6, 0 0 Z" fill="var(--color-burgundy)" stroke="var(--color-gold)" strokeWidth="0.9" />
              <path d="M0 0 C14 -12, 26 -2, 16 8 C10 12, 4 6, 0 0 Z" fill="var(--color-burgundy)" stroke="var(--color-gold)" strokeWidth="0.9" />
              <path d="M-2 3 L-10 26 M2 3 L12 24" stroke="var(--color-burgundy)" strokeWidth="3.5" strokeLinecap="round" />
              <circle cx="0" cy="1" r="4" fill="var(--color-gold)" />
            </g>
            <circle cx="152" cy="64" r="3.4" fill="var(--color-burgundy)" />
            <circle cx="158" cy="69" r="3.1" fill="var(--color-burgundy)" />
            <circle cx="148" cy="70" r="2.8" fill="var(--color-burgundy)" />
            <g style={{ transformOrigin: '54px 44px', animation: 'festiveOrnamentSway 5.1s ease-in-out -0.9s infinite' }}>
              <line x1="54" y1="44" x2="54" y2="108" stroke="var(--color-gold)" strokeWidth="1.2" />
              <rect x="49" y="105" width="10" height="5" rx="1" fill="var(--color-forest)" />
              <circle cx="54" cy="122" r="12.5" fill="var(--color-gold)" stroke="var(--color-ivory)" strokeWidth="1.1" />
              <path d="M42 122 H66" stroke="var(--color-burgundy)" strokeWidth="1.8" />
              <circle cx="49" cy="116.5" r="2.6" fill="var(--color-ivory)" fillOpacity="0.72" />
            </g>
            <g style={{ transformOrigin: '134px 66px', animation: 'festiveOrnamentSway 4.8s ease-in-out -2.1s infinite' }}>
              <line x1="134" y1="66" x2="134" y2="112" stroke="var(--color-gold)" strokeWidth="1.1" />
              <path d="M134 110 C127 110, 125 117, 125 123 L121.5 130 H146.5 L143 123 C143 117, 141 110, 134 110 Z" fill="var(--color-gold)" stroke="var(--color-ink)" strokeWidth="1" />
              <circle cx="134" cy="133" r="2.6" fill="var(--color-burgundy)" />
            </g>
          </svg>

          {/* Subtle bottom-left holly sprig grounding the hero frame */}
          <svg viewBox="0 0 120 72" fill="none" className="absolute bottom-2 left-2 hidden h-14 w-24 opacity-85 sm:block">
            <path d="M6 66 Q42 54 94 60" stroke="var(--color-deep-forest)" strokeWidth="6" strokeLinecap="round" />
            <path d="M16 62 C18 42, 34 32, 42 28 C44 42, 34 54, 16 62 Z" fill="var(--color-forest)" />
            <path d="M44 60 C54 44, 72 38, 86 42 C74 52, 60 60, 44 60 Z" fill="var(--color-deep-forest)" />
            <circle cx="42" cy="54" r="4.2" fill="var(--color-burgundy)" />
            <circle cx="50" cy="58" r="3.8" fill="var(--color-burgundy)" />
            <circle cx="38" cy="61" r="3.5" fill="var(--color-burgundy)" />
          </svg>
        </div>

        {/* Wordmark settles strictly in open night sky ABOVE the carousel spire */}
        <div
          ref={titleWrapRef}
          style={{ opacity: reducedMotion ? 1 : 0 }}
          className="pointer-events-none relative z-20 mx-auto w-full px-6 pt-[6svh] text-center will-change-transform sm:pt-[7.5svh]"
        >
          <h1
            className="font-display font-normal leading-[1.04] tracking-[0.015em] text-ivory"
            style={{
              fontSize: 'clamp(2.35rem, 5.4vw, 4.75rem)',
              textShadow: '0 2px 18px color-mix(in srgb, var(--color-night) 92%, transparent)',
            }}
          >
            Atharva University
          </h1>

          {/* Bold, dark-ink, high-contrast "YaaTri" mark directly beneath the title */}
          <div className="mt-3 flex justify-center">
            <p className="inline-flex items-center gap-2 rounded-sm border-2 border-gold bg-ivory px-5 py-1.5 font-sans text-lg font-extrabold tracking-[0.06em] text-night shadow-[0_6px_24px_color-mix(in_srgb,var(--color-night)_85%,transparent)] sm:px-6 sm:py-1.5 sm:text-xl">
              <span className="h-2 w-2 rounded-full bg-burgundy" aria-hidden="true" />
              <span>YaaTri</span>
              <span className="h-2 w-2 rounded-full bg-burgundy" aria-hidden="true" />
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
