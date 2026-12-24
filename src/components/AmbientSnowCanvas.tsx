import { useEffect, useRef } from 'react';
import { colorWithAlpha, getDerivedPalette } from '../styles/tokens';

interface AmbientSnowCanvasProps {
  enabled: boolean;
}

interface Flake {
  depth: 0 | 1 | 2; // 0 far dust, 1 mid crisp, 2 near soft
  x: number;
  y: number;
  r: number;
  vy: number;
  driftPhase: number;
  driftAmp: number;
  alpha: number;
}

/**
 * Quiet 3-depth fine snowfall layered strictly behind reading content.
 * Rendered in subtle derived cool-slate / warm-gold tints so flakes softly register
 * on matte ivory without ever lowering text contrast.
 */
export function AmbientSnowCanvas({ enabled }: AmbientSnowCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !enabled) return;

    const prefersReducedMotion =
      window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const p = getDerivedPalette();
    const isMobile = window.innerWidth < 768;
    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, isMobile ? 1 : 1.5);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, width < 768 ? 1 : 1.5);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const counts: [number, number, number] = isMobile ? [24, 14, 6] : [48, 28, 12];
    const flakes: Flake[] = [];
    counts.forEach((cnt, depthIdx) => {
      const d = depthIdx as 0 | 1 | 2;
      for (let i = 0; i < cnt; i++) {
        flakes.push({
          depth: d,
          x: Math.random() * width,
          y: Math.random() * height,
          r:
            d === 0
              ? 0.9 + Math.random() * 0.7
              : d === 1
                ? 1.5 + Math.random() * 0.9
                : 2.3 + Math.random() * 1.1,
          vy:
            d === 0
              ? 11 + Math.random() * 9
              : d === 1
                ? 19 + Math.random() * 14
                : 29 + Math.random() * 16,
          driftPhase: Math.random() * Math.PI * 2,
          driftAmp: d === 0 ? 5 + Math.random() * 7 : d === 1 ? 12 + Math.random() * 12 : 18 + Math.random() * 16,
          alpha:
            d === 0
              ? 0.14 + Math.random() * 0.08
              : d === 1
                ? 0.18 + Math.random() * 0.1
                : 0.12 + Math.random() * 0.08,
        });
      }
    });

    const farColorBase = p.moonShadow;
    const midColorBase = p.slate;
    const nearColorBase = p.gold;

    let heroEndScrollY = 0;

    const refreshHeroBounds = () => {
      const heroEl = document.getElementById('top');
      heroEndScrollY = heroEl ? heroEl.offsetHeight : 0;
    };

    const computeTargetOpacity = () => {
      if (heroEndScrollY <= 0) return 1;
      const heroBottom = heroEndScrollY - window.scrollY;
      return Math.max(0, Math.min(1, 1 - heroBottom / (height * 0.45)));
    };

    refreshHeroBounds();
    let targetOpacity = computeTargetOpacity();

    const onScroll = () => {
      targetOpacity = computeTargetOpacity();
    };

    const onResize = () => {
      resize();
      refreshHeroBounds();
      targetOpacity = computeTargetOpacity();
    };

    const recheckTimer = window.setTimeout(onResize, 250);
    const lateRecheckTimer = window.setTimeout(onResize, 1000);
    window.addEventListener('resize', onResize, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('load', onResize, { passive: true });

    let rafId = 0;
    let lastTime = performance.now();
    let elapsed = 0;
    let smoothedOpacity = targetOpacity;
    let canvasCleared = false;

    const render = (now: number) => {
      rafId = window.requestAnimationFrame(render);
      if (document.hidden) {
        lastTime = now;
        return;
      }

      const dt = Math.min((now - lastTime) / 1000, 0.06);
      lastTime = now;
      elapsed += dt;

      smoothedOpacity += (targetOpacity - smoothedOpacity) * Math.min(1, dt * 10);

      if (smoothedOpacity < 0.015) {
        if (!canvasCleared) {
          ctx.clearRect(0, 0, width, height);
          canvasCleared = true;
        }
        return;
      }
      canvasCleared = false;
      ctx.clearRect(0, 0, width, height);

      const windGust = Math.sin(elapsed * 0.22) * 10;

      for (let i = 0; i < flakes.length; i++) {
        const f = flakes[i];
        const depthFactor = f.depth === 0 ? 0.4 : f.depth === 1 ? 0.85 : 1.3;
        f.y += f.vy * dt;
        f.x += windGust * depthFactor * dt * 0.35;

        if (f.y > height + 10) {
          f.y = -10;
          f.x = Math.random() * width;
        }
        if (f.x > width + 20) f.x = -16;
        if (f.x < -20) f.x = width + 16;

        const swayX = f.x + Math.sin(elapsed * 0.62 + f.driftPhase) * f.driftAmp;
        const finalAlpha = f.alpha * smoothedOpacity;

        if (f.depth === 0) {
          ctx.fillStyle = colorWithAlpha(farColorBase, finalAlpha);
        } else if (f.depth === 1) {
          ctx.fillStyle = colorWithAlpha(midColorBase, finalAlpha);
        } else {
          ctx.fillStyle = colorWithAlpha(nearColorBase, finalAlpha);
        }

        ctx.beginPath();
        ctx.arc(swayX, f.y, f.r, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    rafId = window.requestAnimationFrame(render);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(recheckTimer);
      window.clearTimeout(lateRecheckTimer);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('load', onResize);
    };
  }, [enabled]);

  if (!enabled) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-10 h-full w-full"
    />
  );
}
