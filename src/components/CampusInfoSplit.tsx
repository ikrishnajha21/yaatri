import { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { animate, stagger } from 'animejs';
import { BookMarked, Bus, Coffee, ShieldCheck } from 'lucide-react';
import { CAMPUS_FACILITIES } from '../data/campusData';
import type { CampusBuildingDef } from './CampusMap3D';

const CampusMap3D = lazy(() =>
  import('./CampusMap3D').then((m) => ({ default: m.CampusMap3D }))
);

interface CampusInfoSplitProps {
  onJumpToTimetable: () => void;
  onJumpToBuilding?: (buildingQuery: string) => void;
}

const FACILITY_ICONS = [BookMarked, Bus, Coffee, ShieldCheck];

const BUILDINGS: CampusBuildingDef[] = [
  {
    id: 'northgate',
    label: 'Northgate Pavilion',
    query: 'Northgate',
    sub: 'CS 301 · CS 410',
    shuttleEta: '3 min',
    hours: '07:00 – 22:30',
    note: 'Main lecture amphitheaters, heated vestibule, and Registrar Desk (Room 101).',
  },
  {
    id: 'bell',
    label: 'Bell Tower Wing',
    query: 'Bell Tower',
    sub: 'ARC 212 · Studio 108',
    shuttleEta: '6 min',
    hours: '07:30 – 23:00',
    note: 'Timber design studios, architectural lighting lab, and fireplace reading lounge.',
  },
  {
    id: 'library',
    label: 'Evergreen Library',
    query: 'Evergreen',
    sub: 'Open until 01:00',
    shuttleEta: '11 min',
    hours: '07:00 – 01:00',
    note: 'Quiet archives, literature seminars, extended finals hours, and warm tea cart.',
  },
  {
    id: 'conservatory',
    label: 'Conservatory & Labs',
    query: 'Conservatory',
    sub: 'Press · Kiln · Recital',
    shuttleEta: '8 min',
    hours: '08:00 – 22:00',
    note: 'Letterpress studio, glassblowing courtyard, and chamber brass recital hall.',
  },
];

/** Quiet snowy topographic map contour layer whose paths draw themselves with Anime.js */
function SnowyMapContours() {
  const svgRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const paths = Array.from(svg.querySelectorAll<SVGPathElement>('path.contour-draw'));
    paths.forEach((path) => {
      const length = path.getTotalLength();
      path.style.strokeDasharray = `${length}`;
      path.style.strokeDashoffset = `${length}`;
    });

    let anim: ReturnType<typeof animate> | null = null;
    const playDraw = () => {
      if (anim) return;
      anim = animate(paths, {
        strokeDashoffset: 0,
        duration: 1600,
        delay: stagger(120),
        ease: 'inOutSine',
      });
    };

    if (typeof IntersectionObserver === 'undefined') {
      playDraw();
      return () => anim?.pause();
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          playDraw();
          observer.disconnect();
        }
      },
      { threshold: 0.15 }
    );
    observer.observe(svg);

    return () => {
      observer.disconnect();
      anim?.pause();
    };
  }, []);

  return (
    <svg
      ref={svgRef}
      viewBox="0 0 1200 600"
      fill="none"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      className="h-full w-full text-ink/10"
    >
      <g stroke="currentColor" strokeWidth="1">
        <path className="contour-draw" d="M-40 120 C 200 80, 320 210, 540 160 S 940 60, 1240 140" />
        <path className="contour-draw" d="M-40 175 C 210 135, 340 250, 560 205 S 950 115, 1240 190" />
        <path className="contour-draw" d="M-40 230 C 220 190, 360 290, 580 250 S 960 170, 1240 245" />
        <path className="contour-draw" d="M-40 365 C 230 330, 390 430, 620 390 S 980 315, 1240 380" />
        <path className="contour-draw" d="M-40 425 C 240 395, 410 480, 650 445 S 1000 375, 1240 435" />
        <path className="contour-draw" d="M-40 485 C 250 460, 430 535, 680 500 S 1020 435, 1240 490" />
        <ellipse cx="960" cy="285" rx="150" ry="70" strokeDasharray="4 6" />
        <ellipse cx="260" cy="300" rx="190" ry="95" strokeDasharray="4 6" />
      </g>
    </svg>
  );
}

export function CampusInfoSplit({ onJumpToTimetable, onJumpToBuilding }: CampusInfoSplitProps) {
  const [selectedId, setSelectedId] = useState<string>('northgate');
  const activeBuilding = BUILDINGS.find((b) => b.id === selectedId) ?? BUILDINGS[0];

  return (
    <section
      id="campus"
      aria-labelledby="campus-heading"
      className="relative overflow-x-clip border-t border-ink/10 py-20 lg:py-24"
    >
      {/* Quiet winter layer: snowy topographic map contour lines */}
      <div
        aria-hidden="true"
        className="winter-parallax-layer pointer-events-none absolute inset-0 overflow-hidden opacity-75"
      >
        <SnowyMapContours />
      </div>

      <div className="relative z-10 mx-auto max-w-7xl px-6 lg:px-10">
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-2 lg:gap-16">
          {/* Left Interactive Isometric 3D Map & Shuttle Loop */}
          <div className="reveal-card">
            <div className="matte-card relative overflow-hidden rounded-sm p-5 sm:p-6">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2 font-sans text-xs text-ink/75">
                <span className="font-semibold text-ink">Interactive 3D Campus Map</span>
                <span className="tabular-nums text-forest">
                  Click a building · Heated shuttle every 12 min
                </span>
              </div>

              <Suspense fallback={<div className="aspect-[16/10] w-full rounded-sm bg-night" />}>
                <CampusMap3D
                  buildings={BUILDINGS}
                  selectedId={selectedId}
                  onSelectBuilding={setSelectedId}
                />
              </Suspense>

              {/* Keyboard-accessible building selector row */}
              <div
                role="tablist"
                aria-label="Campus buildings"
                className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4"
              >
                {BUILDINGS.map((b) => {
                  const isActive = b.id === selectedId;
                  const shortTab =
                    b.id === 'northgate'
                      ? 'Northgate'
                      : b.id === 'bell'
                        ? 'Bell Tower'
                        : b.id === 'library'
                          ? 'Evergreen'
                          : 'Conservatory';
                  return (
                    <button
                      key={b.id}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      aria-label={b.label}
                      onClick={() => setSelectedId(b.id)}
                      className={`cursor-pointer rounded-sm border px-2.5 py-2 text-left font-sans transition-colors ${
                        isActive
                          ? 'border-gold bg-forest text-ivory'
                          : 'border-ink/18 bg-ivory text-ink hover:border-forest'
                      }`}
                    >
                      <span className="block text-[11px] font-semibold whitespace-nowrap">{shortTab}</span>
                      <span
                        className={`block text-[10px] tabular-nums ${
                          isActive ? 'text-ivory/85' : 'text-forest'
                        }`}
                      >
                        {b.shuttleEta}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Active Building Inspector Panel */}
              <div
                data-testid="building-inspector"
                className="mt-4 flex flex-col justify-between gap-3 border-t border-ink/14 pt-4 sm:flex-row sm:items-center"
              >
                <div>
                  <p className="font-sans text-[11px] font-medium tabular-nums text-forest">
                    Next Shuttle: {activeBuilding.shuttleEta} · Open {activeBuilding.hours}
                  </p>
                  <p className="mt-0.5 font-display text-lg font-normal text-ink">
                    {activeBuilding.label}
                  </p>
                  <p className="mt-0.5 font-serif text-xs text-ink/75">{activeBuilding.note}</p>
                </div>
                {onJumpToBuilding && (
                  <button
                    type="button"
                    onClick={() => onJumpToBuilding(activeBuilding.query)}
                    className="cursor-pointer rounded-sm bg-forest px-3.5 py-2 font-sans text-xs font-medium text-ivory transition-colors hover:bg-deep-forest whitespace-nowrap shrink-0"
                  >
                    View Classes
                  </button>
                )}
              </div>
            </div>

            <p className="mt-5 font-display text-xl italic text-forest">
              Stay warm between lectures. We handle the loop.
            </p>

            <div className="mt-6 grid grid-cols-2 gap-6 sm:grid-cols-4">
              {CAMPUS_FACILITIES.map((facility, idx) => {
                const Icon = FACILITY_ICONS[idx % FACILITY_ICONS.length];
                return (
                  <div key={facility.id}>
                    <Icon className="h-5 w-5 text-forest" aria-hidden="true" />
                    <p className="mt-2.5 font-sans text-sm font-semibold leading-snug text-ink">
                      {facility.title}
                    </p>
                    <p className="mt-1 font-sans text-[11px] tabular-nums text-ink/70">
                      {facility.hours}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right Narrative Copy */}
          <div className="reveal-section max-w-lg">
            <p className="font-sans text-xs font-semibold text-forest">
              A Brighter Kind of Semester
            </p>
            <h2
              id="campus-heading"
              className="mt-3 font-display text-4xl font-normal leading-[1.08] text-ink sm:text-5xl"
            >
              More Than Classes. A Living Winter Term.
            </h2>
            <p className="mt-5 font-serif text-sm leading-relaxed text-ink/80 sm:text-base">
              Navigating December deadlines should never mean trudging across snow in the dark or guessing which reading room stays open late. Every pavilion, lab, and shuttle stop at Atharva University stays connected and lit through midnight.
            </p>
            <p className="mt-4 font-serif text-sm leading-relaxed text-ink/75">
              Extended library hours run continuously during finals week, with warm cider carts outside Evergreen Hall and live shuttle departures aligned to every 90-minute lecture transition.
            </p>

            <button
              type="button"
              onClick={onJumpToTimetable}
              className="mt-8 cursor-pointer rounded-sm bg-burgundy px-6 py-3 font-sans text-xs font-medium text-ivory transition-colors duration-150 hover:bg-burgundy/90 whitespace-nowrap"
            >
              Explore Full Timetable →
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
