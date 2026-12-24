import { useEffect, useState } from 'react';
import { Compass, Menu, X } from 'lucide-react';

interface CampusHeaderProps {
  savedCount: number;
  onOpenSchedule: () => void;
  onNavigate: (targetId: string) => void;
}

const NAV_ITEMS = [
  { id: 'plan', label: 'Plan Trip' },
  { id: 'itinerary', label: 'Itinerary' },
  { id: 'map', label: 'Map' },
  { id: 'budget', label: 'Budget' },
  { id: 'explore', label: 'Explore' },
];

export function CampusHeader({ savedCount, onOpenSchedule, onNavigate }: CampusHeaderProps) {
  const [visible, setVisible] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    let raf = 0;
    let heroEndScrollY = 480;
    let lastVisible = false;

    const measureHero = () => {
      const heroEl = document.getElementById('top');
      heroEndScrollY = heroEl ? heroEl.offsetHeight : 480;
    };

    const evaluate = () => {
      raf = 0;
      const shouldShow = heroEndScrollY - window.scrollY <= 80;
      if (shouldShow !== lastVisible) {
        lastVisible = shouldShow;
        setVisible(shouldShow);
        if (!shouldShow) setMobileOpen(false);
      }
    };

    const onScroll = () => {
      if (!raf) raf = window.requestAnimationFrame(evaluate);
    };

    const onResize = () => {
      measureHero();
      evaluate();
    };

    measureHero();
    evaluate();
    const recheckTimer = window.setTimeout(onResize, 250);
    const lateRecheckTimer = window.setTimeout(onResize, 1000);
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize, { passive: true });
    window.addEventListener('load', onResize, { passive: true });
    return () => {
      if (raf) window.cancelAnimationFrame(raf);
      window.clearTimeout(recheckTimer);
      window.clearTimeout(lateRecheckTimer);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('load', onResize);
    };
  }, []);

  const handleLinkClick = (e: React.MouseEvent<HTMLAnchorElement>, id: string) => {
    e.preventDefault();
    setMobileOpen(false);
    onNavigate(id);
  };

  return (
    <header
      aria-hidden={!visible}
      className={`fixed inset-x-0 top-0 z-50 border-b border-gold/40 bg-forest text-ivory transition-[transform,opacity] duration-150 ease-out will-change-transform ${
        visible
          ? 'translate-y-0 opacity-100 pointer-events-auto'
          : '-translate-y-full opacity-0 pointer-events-none'
      }`}
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-2 px-4 sm:gap-8 sm:px-6 lg:px-10">
        {/* Zone 1: Bold high-contrast YaaTri crest wordmark */}
        <a
          href="#top"
          tabIndex={visible ? 0 : -1}
          onClick={(e) => handleLinkClick(e, 'top')}
          className="inline-flex items-center gap-1.5 rounded-sm border border-gold/80 bg-ivory px-3 py-1 font-sans text-base font-extrabold tracking-[0.04em] text-night whitespace-nowrap shrink-0 transition-colors hover:bg-gold sm:text-[17px]"
        >
          <span className="h-1.5 w-1.5 rounded-full bg-burgundy" aria-hidden="true" />
          <span>YaaTri</span>
        </a>

        {/* Zone 2: 5 concise single-line text links */}
        <nav
          aria-label="Primary navigation"
          className="hidden items-center gap-7 md:flex"
        >
          {NAV_ITEMS.map((item) => (
            <a
              key={item.id}
              href={`#${item.id}`}
              tabIndex={visible ? 0 : -1}
              onClick={(e) => handleLinkClick(e, item.id)}
              className="nav-link-underline font-sans text-sm font-medium text-ivory/90 transition-colors hover:text-ivory whitespace-nowrap shrink-0"
            >
              {item.label}
            </a>
          ))}
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
          <button
            type="button"
            tabIndex={visible ? 0 : -1}
            data-testid="header-schedule-btn"
            onClick={onOpenSchedule}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-sm border border-gold/35 bg-burgundy px-3 py-2 font-sans text-xs font-medium text-ivory transition-colors duration-150 hover:bg-burgundy/90 whitespace-nowrap shrink-0 sm:gap-2 sm:px-4"
          >
            <Compass className="h-3.5 w-3.5" aria-hidden="true" />
            <span>
              <span className="hidden sm:inline">My </span>Trip
            </span>
            <span
              data-testid="header-saved-count"
              className="font-sans tabular-nums text-ivory/90"
            >
              ({savedCount})
            </span>
          </button>

          <button
            type="button"
            tabIndex={visible ? 0 : -1}
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-sm text-ivory md:hidden"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && visible && (
        <nav
          aria-label="Mobile navigation"
          className="border-t border-gold/30 bg-deep-forest px-6 py-4 md:hidden"
        >
          <div className="flex flex-col gap-1">
            {NAV_ITEMS.map((item) => (
              <a
                key={item.id}
                href={`#${item.id}`}
                onClick={(e) => handleLinkClick(e, item.id)}
                className="block rounded-sm py-3 font-sans text-sm font-medium text-ivory transition-colors hover:text-gold"
              >
                {item.label}
              </a>
            ))}
          </div>
        </nav>
      )}

      {/* GSAP ScrollTrigger gold hairline progress bar */}
      <div
        aria-hidden="true"
        className="scroll-progress-bar pointer-events-none absolute inset-x-0 bottom-0 h-[2px] origin-left scale-x-0 bg-gold"
      />
    </header>
  );
}
