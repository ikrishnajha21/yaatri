import { Suspense, lazy } from 'react';
import { BookOpen, Building2, Compass, FlaskConical, GraduationCap, Lamp, Layers, Sparkles, Users } from 'lucide-react';
import type { SessionType } from '../data/campusData';

const ProgramDiorama3D = lazy(() =>
  import('./ProgramDiorama3D').then((m) => ({ default: m.ProgramDiorama3D }))
);

interface ProgramsShowcaseProps {
  onSelectSessionFilter: (type: SessionType) => void;
}

/** Quiet architectural lit-window motif placed along outer section margins */
function LitWindowsBackdrop({ className }: { className: string }) {
  return (
    <svg
      viewBox="0 0 180 420"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      {[20, 155, 290].map((y, idx) => (
        <g key={y} transform={`translate(${idx % 2 === 0 ? 18 : 66}, ${y})`}>
          <path
            d="M0 92 V32 A32 32 0 0 1 64 32 V92 Z"
            fill="currentColor"
            className="text-gold/14"
          />
          <path
            d="M0 92 V32 A32 32 0 0 1 64 32 V92 Z"
            stroke="currentColor"
            strokeWidth="1.2"
            className="text-ink/16"
          />
          <line x1="32" y1="0" x2="32" y2="92" stroke="currentColor" strokeWidth="1" className="text-ink/14" />
          <line x1="0" y1="44" x2="64" y2="44" stroke="currentColor" strokeWidth="1" className="text-ink/14" />
          <line x1="0" y1="68" x2="64" y2="68" stroke="currentColor" strokeWidth="1" className="text-ink/14" />
          <line x1="-6" y1="92" x2="70" y2="92" stroke="currentColor" strokeWidth="1.4" className="text-ink/18" />
        </g>
      ))}
    </svg>
  );
}

export function ProgramsShowcase({ onSelectSessionFilter }: ProgramsShowcaseProps) {
  return (
    <section
      id="programs"
      aria-labelledby="programs-heading"
      className="relative overflow-x-clip border-t border-ink/10 py-20 lg:py-24"
    >
      {/* Quiet winter layer: softly lit arched windows along outer edges */}
      <div
        aria-hidden="true"
        className="winter-parallax-layer pointer-events-none absolute inset-0 overflow-hidden"
      >
        <LitWindowsBackdrop className="absolute top-12 -left-4 hidden h-[420px] w-44 xl:block" />
        <LitWindowsBackdrop className="absolute top-20 -right-4 hidden h-[420px] w-44 -scale-x-100 xl:block" />
      </div>

      <div className="relative z-10 mx-auto max-w-7xl px-6 lg:px-10">
        {/* Editorial Split Header */}
        <div className="reveal-section flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div className="max-w-xl">
            <p className="font-sans text-xs font-semibold text-forest">
              A Balanced Winter Term
            </p>
            <h2
              id="programs-heading"
              className="mt-2 font-display text-4xl font-normal leading-[1.08] text-ink sm:text-5xl"
            >
              Made for your kind of learning.
            </h2>
          </div>
          <p className="max-w-sm font-serif text-sm leading-relaxed text-ink/75">
            From quiet morning auditorium lectures to hands-on evening studios, every session fits seamlessly into your week.
          </p>
        </div>

        {/* Twin Showcase Cards with Interactive 3D Dioramas */}
        <div className="mt-12 grid grid-cols-1 gap-8 lg:grid-cols-2">
          {/* Left Card — Lectures & Seminars (Forest Header) */}
          <article className="reveal-card matte-card flex flex-col overflow-hidden rounded-sm">
            <div className="relative aspect-[16/9] w-full overflow-hidden bg-night">
              <Suspense fallback={<div className="h-full w-full bg-night" />}>
                <ProgramDiorama3D
                  variant="lecture-hall"
                  label="Interactive 3D diorama of illuminated Northgate Lecture Hall courtyard in falling winter snow"
                />
              </Suspense>
            </div>

            <div className="relative border-t border-gold/45 bg-forest px-8 pt-10 pb-7 text-center text-ivory">
              <div
                aria-hidden="true"
                className="mx-auto -mt-16 mb-3 flex h-12 w-12 items-center justify-center rounded-full border-4 border-forest bg-deep-forest text-ivory"
              >
                <GraduationCap className="h-5 w-5" />
              </div>
              <h3 className="font-display text-3xl font-normal">Lectures &amp; Seminars</h3>
              <p className="mx-auto mt-2.5 max-w-md font-serif text-sm leading-relaxed text-ivory/85">
                Core foundations and small-group reading circles held in our historic Northgate and Evergreen halls.
              </p>
            </div>

            <div className="flex flex-1 flex-col justify-between bg-ivory p-8">
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <div className="flex items-start gap-3">
                  <BookOpen className="mt-0.5 h-4 w-4 shrink-0 text-forest" aria-hidden="true" />
                  <div>
                    <p className="font-sans text-sm font-semibold text-ink">Core Algorithms</p>
                    <p className="font-serif text-xs text-ink/72">Proofs &amp; structured theory</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Building2 className="mt-0.5 h-4 w-4 shrink-0 text-forest" aria-hidden="true" />
                  <div>
                    <p className="font-sans text-sm font-semibold text-ink">Nordic Architecture</p>
                    <p className="font-serif text-xs text-ink/72">Timber &amp; winter acoustics</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Users className="mt-0.5 h-4 w-4 shrink-0 text-forest" aria-hidden="true" />
                  <div>
                    <p className="font-sans text-sm font-semibold text-ink">Choral &amp; Folklore</p>
                    <p className="font-serif text-xs text-ink/72">Intimate reading seminars</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Compass className="mt-0.5 h-4 w-4 shrink-0 text-forest" aria-hidden="true" />
                  <div>
                    <p className="font-sans text-sm font-semibold text-ink">Evening Recitations</p>
                    <p className="font-serif text-xs text-ink/72">Guided exam preparation</p>
                  </div>
                </div>
              </div>

              <div className="mt-8 text-center">
                <button
                  type="button"
                  onClick={() => onSelectSessionFilter('Lecture')}
                  className="cursor-pointer rounded-sm bg-forest px-6 py-3 font-sans text-xs font-medium text-ivory transition-colors duration-150 hover:bg-deep-forest whitespace-nowrap"
                >
                  Filter Lectures →
                </button>
              </div>
            </div>
          </article>

          {/* Right Card — Labs & Winter Workshops (Burgundy Header) */}
          <article className="reveal-card matte-card flex flex-col overflow-hidden rounded-sm">
            <div className="relative aspect-[16/9] w-full overflow-hidden bg-night">
              <Suspense fallback={<div className="h-full w-full bg-night" />}>
                <ProgramDiorama3D
                  variant="conservatory-lab"
                  label="Interactive 3D diorama of the illuminated Conservatory and winter makerspace arcade with brass dome"
                />
              </Suspense>
            </div>

            <div className="relative border-t border-gold/45 bg-burgundy px-8 pt-10 pb-7 text-center text-ivory">
              <div
                aria-hidden="true"
                className="mx-auto -mt-16 mb-3 flex h-12 w-12 items-center justify-center rounded-full border-4 border-burgundy bg-ink text-ivory"
              >
                <FlaskConical className="h-5 w-5" />
              </div>
              <h3 className="font-display text-3xl font-normal">Labs &amp; Workshops</h3>
              <p className="mx-auto mt-2.5 max-w-md font-serif text-sm leading-relaxed text-ivory/88">
                Applied studio practice across GPU shader labs, courtyard lighting rigs, letterpress, and hot-shop glass.
              </p>
            </div>

            <div className="flex flex-1 flex-col justify-between bg-ivory p-8">
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <div className="flex items-start gap-3">
                  <Layers className="mt-0.5 h-4 w-4 shrink-0 text-burgundy" aria-hidden="true" />
                  <div>
                    <p className="font-sans text-sm font-semibold text-ink">WebGL &amp; Shaders</p>
                    <p className="font-serif text-xs text-ink/72">GPU rendering critiques</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Lamp className="mt-0.5 h-4 w-4 shrink-0 text-burgundy" aria-hidden="true" />
                  <div>
                    <p className="font-sans text-sm font-semibold text-ink">Facade Lighting</p>
                    <p className="font-serif text-xs text-ink/72">Courtyard winter schemes</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <FlaskConical className="mt-0.5 h-4 w-4 shrink-0 text-burgundy" aria-hidden="true" />
                  <div>
                    <p className="font-sans text-sm font-semibold text-ink">Forecasting Labs</p>
                    <p className="font-serif text-xs text-ink/72">Real weather notebooks</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-burgundy" aria-hidden="true" />
                  <div>
                    <p className="font-sans text-sm font-semibold text-ink">Letterpress &amp; Glass</p>
                    <p className="font-serif text-xs text-ink/72">Tactile seasonal craft</p>
                  </div>
                </div>
              </div>

              <div className="mt-8 text-center">
                <button
                  type="button"
                  onClick={() => onSelectSessionFilter('Lab')}
                  className="cursor-pointer rounded-sm bg-burgundy px-6 py-3 font-sans text-xs font-medium text-ivory transition-colors duration-150 hover:bg-burgundy/90 whitespace-nowrap"
                >
                  Filter Labs →
                </button>
              </div>
            </div>
          </article>
        </div>
      </div>
    </section>
  );
}
