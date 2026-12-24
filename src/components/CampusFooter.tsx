import { Suspense, lazy } from 'react';
import { ArrowUp, Compass, Film, PhoneCall, Snowflake } from 'lucide-react';
import { formatMoney } from '../utils/tripUtils';

const FooterVillageScene = lazy(() =>
  import('./FooterVillageScene').then((m) => ({ default: m.FooterVillageScene }))
);

interface FooterTripSummary {
  title: string;
  days: number;
  stops: number;
  travelers: number;
  budgetInr: number;
}

interface CampusFooterProps {
  onNavigate: (targetId: string) => void;
  onOpenSchedule: () => void;
  onOpenFilmPreview?: () => void;
  tripSummary?: FooterTripSummary;
  snowEnabled?: boolean;
  onToggleSnow?: () => void;
}

export function CampusFooter({
  onNavigate,
  onOpenSchedule,
  onOpenFilmPreview,
  tripSummary,
  snowEnabled,
  onToggleSnow,
}: CampusFooterProps) {
  const handleLink = (e: React.MouseEvent<HTMLAnchorElement>, id: string) => {
    e.preventDefault();
    onNavigate(id);
  };

  return (
    <footer className="relative overflow-hidden border-t border-gold/55 bg-deep-forest text-ivory">
      {/* Unobstructed night village horizon band with chimney smoke and lit tree */}
      <div
        aria-hidden="true"
        className="relative h-56 w-full overflow-hidden border-b border-gold/40 bg-night sm:h-72 lg:h-80"
      >
        <Suspense fallback={<div className="h-full w-full bg-night" />}>
          <FooterVillageScene />
        </Suspense>
        {/* Subtle bottom fade into matte deep-forest footer base */}
        <div
          className="pointer-events-none absolute inset-x-0 bottom-0 h-16"
          style={{
            background:
              'linear-gradient(to bottom, transparent, color-mix(in srgb, var(--color-deep-forest) 88%, transparent))',
          }}
        />
      </div>

      {/* Solid matte base — crisp contrast for every link and note */}
      <div className="relative bg-deep-forest">
        <div className="mx-auto max-w-7xl px-6 pt-12 pb-10 lg:px-10">
          {/* Active Trip Quick Strip */}
          {tripSummary && (
            <div className="mb-10 flex flex-col items-start justify-between gap-4 rounded-sm border border-gold/35 bg-forest/55 px-5 py-4 sm:flex-row sm:items-center">
              <div className="min-w-0">
                <p className="font-sans text-[11px] font-semibold text-gold">
                  Active Journey Ready for Export
                </p>
                <p className="mt-0.5 truncate font-display text-xl font-normal text-ivory sm:text-2xl">
                  {tripSummary.title}
                </p>
                <p className="mt-0.5 font-sans text-xs tabular-nums text-ivory/82">
                  {tripSummary.days} days · {tripSummary.stops} stops · {tripSummary.travelers} travelers · Cap {formatMoney(tripSummary.budgetInr)}
                </p>
              </div>
              <button
                type="button"
                onClick={onOpenSchedule}
                className="inline-flex cursor-pointer items-center gap-2 rounded-sm bg-burgundy px-4 py-2.5 font-sans text-xs font-medium text-ivory transition-colors hover:bg-burgundy/90 whitespace-nowrap shrink-0"
              >
                <Compass className="h-3.5 w-3.5 text-gold" aria-hidden="true" />
                <span>Open My Trip &amp; PDF</span>
              </button>
            </div>
          )}

          {/* Closing Headline & Return to Carousel */}
          <div className="mb-12 flex flex-col items-start justify-between gap-6 border-b border-ivory/18 pb-10 sm:flex-row sm:items-end">
            <div className="max-w-lg">
              <p className="font-sans text-xs font-semibold text-gold">
                Safe Travels from Atharva University
              </p>
              <p className="mt-2 font-display text-3xl font-normal leading-tight text-ivory sm:text-4xl">
                Lanterns stay lit until the last journey home.
              </p>
            </div>

            <button
              type="button"
              onClick={() => onNavigate('top')}
              data-testid="return-to-carousel"
              className="inline-flex cursor-pointer items-center gap-2 rounded-sm border border-gold/65 bg-forest px-5 py-3 font-sans text-xs font-semibold text-ivory transition-colors hover:bg-gold hover:text-night whitespace-nowrap shrink-0"
            >
              <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Return to the carousel</span>
            </button>
          </div>

          {/* 4-Column Footer Grid */}
          <div className="grid grid-cols-1 gap-10 pb-12 sm:grid-cols-2 lg:grid-cols-4">
            {/* Brand column */}
            <div>
              <p className="inline-flex items-center gap-2 rounded-sm border border-gold/80 bg-ivory px-3.5 py-1 font-sans text-lg font-extrabold tracking-[0.04em] text-night">
                <span className="h-1.5 w-1.5 rounded-full bg-burgundy" aria-hidden="true" />
                <span>YaaTri</span>
              </p>
              <p className="mt-4 max-w-xs font-serif text-sm leading-relaxed text-ivory/86">
                PS 02: Elves&apos; Vacation — AI winter itineraries, live OpenStreetMap routes, weather forecasts, INR budgeting, and shareable travel guides.
              </p>
              {onToggleSnow && (
                <button
                  type="button"
                  onClick={onToggleSnow}
                  className="mt-4 inline-flex cursor-pointer items-center gap-1.5 rounded-sm border border-ivory/25 px-3 py-1.5 font-sans text-xs text-ivory/90 transition-colors hover:border-gold hover:text-gold"
                >
                  <Snowflake className="h-3.5 w-3.5 text-gold" aria-hidden="true" />
                  <span>Ambient Snow: {snowEnabled ? 'On' : 'Off'}</span>
                </button>
              )}
            </div>

            {/* Planner links */}
            <div>
              <h3 className="font-sans text-xs font-semibold text-gold">
                Planner
              </h3>
              <ul className="mt-4 space-y-2.5 font-sans text-sm text-ivory/90">
                <li>
                  <a href="#plan" onClick={(e) => handleLink(e, 'plan')} className="nav-link-underline hover:text-ivory">
                    Plan Trip
                  </a>
                </li>
                <li>
                  <a href="#itinerary" onClick={(e) => handleLink(e, 'itinerary')} className="nav-link-underline hover:text-ivory">
                    Day-Wise Itinerary
                  </a>
                </li>
                <li>
                  <a href="#map" onClick={(e) => handleLink(e, 'map')} className="nav-link-underline hover:text-ivory">
                    Route Map
                  </a>
                </li>
                <li>
                  <button type="button" onClick={onOpenSchedule} className="nav-link-underline cursor-pointer hover:text-ivory">
                    My Trip &amp; PDF Guide
                  </button>
                </li>
              </ul>
            </div>

            {/* Tools links */}
            <div>
              <h3 className="font-sans text-xs font-semibold text-gold">
                Tools &amp; Companion
              </h3>
              <ul className="mt-4 space-y-2.5 font-sans text-sm text-ivory/90">
                <li>
                  <a href="#budget" onClick={(e) => handleLink(e, 'budget')} className="nav-link-underline hover:text-ivory">
                    Budget &amp; FX Splitter
                  </a>
                </li>
                <li>
                  <a href="#compare" onClick={(e) => handleLink(e, 'compare')} className="nav-link-underline hover:text-ivory">
                    Compare Options
                  </a>
                </li>
                <li>
                  <a href="#explore" onClick={(e) => handleLink(e, 'explore')} className="nav-link-underline hover:text-ivory">
                    Explore Gems
                  </a>
                </li>
                <li>
                  <a href="#companion" onClick={(e) => handleLink(e, 'companion')} className="nav-link-underline hover:text-ivory">
                    Weather &amp; Packing
                  </a>
                </li>
                {onOpenFilmPreview && (
                  <li>
                    <button
                      type="button"
                      onClick={onOpenFilmPreview}
                      className="inline-flex cursor-pointer items-center gap-1.5 text-ivory/90 transition-colors hover:text-gold"
                    >
                      <Film className="h-3.5 w-3.5 text-gold" aria-hidden="true" />
                      <span>Winter Film</span>
                    </button>
                  </li>
                )}
              </ul>
            </div>

            {/* Live data & emergency quick reference */}
            <div>
              <h3 className="font-sans text-xs font-semibold text-gold">
                Live Data &amp; Safety
              </h3>
              <ul className="mt-4 space-y-2 font-sans text-xs leading-relaxed text-ivory/88">
                <li>Weather · Open-Meteo live forecast</li>
                <li>Currency · Frankfurter FX rates</li>
                <li>Maps · OpenStreetMap, OSRM &amp; Overpass</li>
                <li>Comparison fares labelled as Sample price</li>
              </ul>
              <div className="mt-4 border-t border-ivory/15 pt-3 font-sans text-xs tabular-nums text-ivory/88">
                <p className="inline-flex items-center gap-1.5 font-semibold text-gold">
                  <PhoneCall className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Emergency (India)</span>
                </p>
                <p className="mt-1">National 112 · Police 100 · Medical 108</p>
              </div>
            </div>
          </div>

          {/* Bottom divider & copyright */}
          <div className="flex flex-col items-center justify-between gap-2 border-t border-ivory/15 pt-6 font-sans text-xs text-ivory/80 sm:flex-row">
            <p>© 2026 YaaTri · Atharva University Hackathon (PS 02: Elves&apos; Vacation).</p>
            <p className="tabular-nums">Default Currency · INR (₹) · Midnight Lanterns Edition</p>
          </div>
        </div>
      </div>
    </footer>
  );
}
