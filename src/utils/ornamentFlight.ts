import { animate } from 'animejs';
import { getPalette } from '../styles/tokens';

/**
 * Launches a small antique-gold ornament bead along an arc from a save button
 * to the navbar's "My Schedule" button using Anime.js. Respects prefers-reduced-motion.
 */
export function launchOrnamentToSchedule(originRect?: DOMRect | null): void {
  if (typeof window === 'undefined' || !originRect) return;
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const targetEl = document.querySelector<HTMLElement>('[data-testid="header-schedule-btn"]');
  if (!targetEl) return;
  const targetRect = targetEl.getBoundingClientRect();

  const { gold, burgundy } = getPalette();

  const startX = originRect.left + originRect.width / 2;
  const startY = originRect.top + originRect.height / 2;
  const endX = targetRect.left + targetRect.width / 2;
  const endY = targetRect.top + targetRect.height / 2;

  const orb = document.createElement('span');
  orb.setAttribute('aria-hidden', 'true');
  orb.style.position = 'fixed';
  orb.style.left = `${startX}px`;
  orb.style.top = `${startY}px`;
  orb.style.width = '10px';
  orb.style.height = '10px';
  orb.style.marginLeft = '-5px';
  orb.style.marginTop = '-5px';
  orb.style.borderRadius = '9999px';
  orb.style.pointerEvents = 'none';
  orb.style.zIndex = '90';
  orb.style.backgroundColor = gold;
  orb.style.border = `1.5px solid ${burgundy}`;
  document.body.appendChild(orb);

  const dx = endX - startX;
  const dy = endY - startY;

  animate(orb, {
    translateX: [0, dx],
    translateY: [0, dy - 36, dy],
    scale: [1, 1.2, 0.55],
    opacity: [1, 1, 0],
    duration: 620,
    ease: 'inOutCubic',
    onComplete: () => {
      orb.remove();
      animate(targetEl, {
        scale: [1, 1.05, 1],
        duration: 280,
        ease: 'outBack',
      });
    },
  });
}
