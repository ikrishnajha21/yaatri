import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, CheckCircle2, ChevronDown, Star } from 'lucide-react';
import { animate, stagger } from 'animejs';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { WINTER_EVENTS, type WinterEventItem } from '../data/campusData';
import { formatAdventNumber, formatMonthShort, splitEventsByDate } from '../utils/events';

gsap.registerPlugin(ScrollTrigger);

const INTERESTED_STORAGE_KEY = 'atharva-university-events-interested-v1';

function loadInterested(): string[] {
  try {
    const raw = window.localStorage.getItem(INTERESTED_STORAGE_KEY);
    if (!raw) return ['evt-lighting'];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return ['evt-lighting'];
  }
}

/** Delicate overhead winter string lights that switch on one by one with Anime.js on arrival */
function EventsStringLights() {
  const svgRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;

    const bulbs = svg.querySelectorAll<SVGCircleElement>('.string-light-bulb');
    const cores = svg.querySelectorAll<SVGCircleElement>('.string-light-core');
    const prefersReduced =
      window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      bulbs.forEach((b) => (b.style.opacity = '1'));
      cores.forEach((c) => (c.style.opacity = '1'));
      return;
    }

    bulbs.forEach((b) => (b.style.opacity = '0.16'));
    cores.forEach((c) => (c.style.opacity = '0.1'));

    let bulbAnim: ReturnType<typeof animate> | null = null;
    let coreAnim: ReturnType<typeof animate> | null = null;

    const st = ScrollTrigger.create({
      trigger: svg,
      start: 'top 86%',
      once: true,
      onEnter: () => {
        bulbAnim = animate(bulbs, {
          opacity: [0.16, 1],
          duration: 420,
          delay: stagger(110),
          ease: 'outQuad',
        });
        coreAnim = animate(cores, {
          opacity: [0.1, 1],
          duration: 360,
          delay: stagger(110, { start: 40 }),
          ease: 'outQuad',
        });
      },
    });

    return () => {
      st.kill();
      bulbAnim?.pause();
      coreAnim?.pause();
    };
  }, []);

  const bulbXPositions = [
    55, 125, 195, 265, 335, 425, 500, 575, 650, 725, 825, 900, 975, 1050, 1125,
  ];
  const getWireY = (x: number) => {
    if (x <= 390) {
      const t = x / 390;
      return 12 + Math.sin(t * Math.PI) * 34;
    }
    if (x <= 790) {
      const t = (x - 390) / 400;
      return 12 + Math.sin(t * Math.PI) * 38;
    }
    const t = (x - 790) / 410;
    return 12 + Math.sin(t * Math.PI) * 34;
  };

  return (
    <svg
      ref={svgRef}
      viewBox="0 0 1200 72"
      preserveAspectRatio="none"
      fill="none"
      aria-hidden="true"
      className="pointer-events-none h-14 w-full sm:h-16"
    >
      <path
        d="M0 12 Q 195 62 390 12 Q 590 68 790 12 Q 995 62 1200 12"
        stroke="currentColor"
        strokeWidth="1.2"
        className="text-ink/25"
      />
      {bulbXPositions.map((bx) => {
        const by = getWireY(bx);
        return (
          <g key={bx}>
            <line
              x1={bx}
              y1={by - 1}
              x2={bx}
              y2={by + 6}
              stroke="currentColor"
              strokeWidth="1"
              className="text-ink/35"
            />
            <circle
              cx={bx}
              cy={by + 9}
              r="3.8"
              fill="currentColor"
              className="string-light-bulb text-gold"
            />
            <circle
              cx={bx}
              cy={by + 9}
              r="1.4"
              fill="currentColor"
              className="string-light-core text-ivory"
            />
          </g>
        );
      })}
    </svg>
  );
}

interface AdventDoorCardProps {
  evt: WinterEventItem;
  isPast: boolean;
  isOpen: boolean;
  going: boolean;
  onToggleOpen: (id: string) => void;
  onToggleInterested: (id: string, e: React.MouseEvent<HTMLButtonElement>) => void;
}

function AdventDoorCard({
  evt,
  isPast,
  isOpen,
  going,
  onToggleOpen,
  onToggleInterested,
}: AdventDoorCardProps) {
  const month = formatMonthShort(evt.startDate);
  const numeral = formatAdventNumber(evt.startDate);
  const doorTone = isPast
    ? 'bg-ink text-ivory border-ivory/20'
    : 'bg-forest text-ivory border-gold/45';

  return (
    <article
      data-event-id={evt.id}
      data-event-status={isPast ? 'past' : 'upcoming'}
      className="advent-door-item relative"
    >
      <span
        aria-hidden="true"
        className={`absolute top-7 -left-[21px] h-2.5 w-2.5 rounded-full border ${
          isPast ? 'border-ink/40 bg-ivory' : 'border-gold bg-burgundy'
        }`}
      />

      {/* Advent Double-Door Frame */}
      <div
        className={`advent-perspective matte-card relative overflow-hidden rounded-sm ${
          isPast ? 'opacity-80' : 'border-ink/18'
        } ${isOpen ? 'advent-open' : ''}`}
      >
        {/* Interior Reveal Content */}
        <div className="grid grid-cols-1 gap-4 bg-ivory p-5 sm:grid-cols-[120px_1fr_auto] sm:items-start sm:gap-5 sm:p-6">
          <div>
            <div className="font-sans text-xs font-medium tabular-nums text-ink/80">
              {evt.dateLabel}
            </div>
            {isPast ? (
              <span className="mt-1.5 inline-block border border-ink/25 px-1.5 py-0.5 font-sans text-[11px] font-medium text-ink/70">
                Passed
              </span>
            ) : (
              <span className="mt-1.5 inline-block border border-forest/40 px-1.5 py-0.5 font-sans text-[11px] font-medium text-forest">
                Upcoming
              </span>
            )}
          </div>

          <div>
            <h4 className="font-display text-xl font-normal leading-snug text-ink">
              {evt.title}
            </h4>
            <p className="mt-1 font-sans text-xs font-medium text-forest">
              {evt.category} · {evt.location}
            </p>
            <p className="mt-2 font-serif text-sm leading-relaxed text-ink/80">{evt.summary}</p>
          </div>

          <div className="flex items-center gap-2 sm:flex-col sm:items-end">
            {!isPast && (
              <button
                type="button"
                onClick={(e) => onToggleInterested(evt.id, e)}
                aria-pressed={going}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-sm px-3 py-1.5 font-sans text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  going
                    ? 'bg-forest text-ivory'
                    : 'bg-burgundy text-ivory hover:bg-burgundy/90'
                }`}
              >
                {going ? (
                  <>
                    <Check className="h-3 w-3" aria-hidden="true" />
                    <span>Going</span>
                  </>
                ) : (
                  <>
                    <Star className="h-3 w-3" aria-hidden="true" />
                    <span>Remind Me</span>
                  </>
                )}
              </button>
            )}

            <button
              type="button"
              onClick={() => onToggleOpen(evt.id)}
              aria-expanded={isOpen}
              aria-label={isOpen ? `Close door for ${evt.title}` : `Open door for ${evt.title}`}
              className="inline-flex cursor-pointer items-center gap-1 rounded-sm px-2 py-1 font-sans text-xs font-medium text-ink/70 transition-colors hover:text-burgundy"
            >
              <span>{isOpen ? 'Close' : 'Open'}</span>
              <ChevronDown
                className={`h-3 w-3 transition-transform duration-300 ${isOpen ? 'rotate-180' : ''}`}
                aria-hidden="true"
              />
            </button>
          </div>
        </div>

        {/* Left Brass-Hinged Shutter Door */}
        <button
          type="button"
          tabIndex={isOpen ? -1 : 0}
          aria-hidden={isOpen}
          onClick={() => onToggleOpen(evt.id)}
          className={`advent-door-left pointer-events-auto absolute inset-y-0 left-0 flex w-1/2 cursor-pointer flex-col items-end justify-center border-r pr-4 text-right ${doorTone} ${
            isOpen ? 'pointer-events-none' : ''
          }`}
        >
          <span className="font-sans text-xs font-medium text-ivory/80">
            {month}
          </span>
          <span className="mt-0.5 font-display text-4xl font-normal text-ivory">
            {numeral}
          </span>
        </button>

        {/* Right Brass-Hinged Shutter Door */}
        <button
          type="button"
          tabIndex={isOpen ? -1 : 0}
          aria-hidden={isOpen}
          onClick={() => onToggleOpen(evt.id)}
          className={`advent-door-right pointer-events-auto absolute inset-y-0 right-0 flex w-1/2 cursor-pointer flex-col items-start justify-center border-l pl-4 text-left ${doorTone} ${
            isOpen ? 'pointer-events-none' : ''
          }`}
        >
          <span className="font-sans text-xs font-medium text-ivory/80">
            {isPast ? 'Archive' : 'Open door'}
          </span>
          <span className="mt-1 line-clamp-1 max-w-[160px] font-serif text-sm text-ivory">
            {evt.category}
          </span>
        </button>
      </div>
    </article>
  );
}

export function WinterEventsBand() {
  const sectionRef = useRef<HTMLElement>(null);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [interestedIds, setInterestedIds] = useState<string[]>(loadInterested);

  const { upcoming, past } = useMemo(() => splitEventsByDate(WINTER_EVENTS), []);

  const [openIds, setOpenIds] = useState<Set<string>>(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      return new Set(WINTER_EVENTS.map((e) => e.id));
    }
    return new Set();
  });

  useEffect(() => {
    try {
      window.localStorage.setItem(INTERESTED_STORAGE_KEY, JSON.stringify(interestedIds));
    } catch {
      // Ignore quota errors
    }
  }, [interestedIds]);

  // GSAP ScrollTrigger opens advent doors smoothly as each enters view
  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const triggers: ScrollTrigger[] = [];
    const items = section.querySelectorAll<HTMLElement>('.advent-door-item');

    items.forEach((item) => {
      const id = item.dataset.eventId;
      if (!id) return;
      const st = ScrollTrigger.create({
        trigger: item,
        start: 'top 84%',
        onEnter: () => {
          setOpenIds((prev) => {
            if (prev.has(id)) return prev;
            const next = new Set(prev);
            next.add(id);
            return next;
          });
        },
        onLeaveBack: () => {
          setOpenIds((prev) => {
            if (!prev.has(id)) return prev;
            const next = new Set(prev);
            next.delete(id);
            return next;
          });
        },
      });
      triggers.push(st);
    });

    return () => {
      triggers.forEach((t) => t.kill());
    };
  }, []);

  const toggleOpen = (id: string) => {
    setOpenIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleInterested = (eventId: string, e: React.MouseEvent<HTMLButtonElement>) => {
    const btn = e.currentTarget;
    setInterestedIds((prev) =>
      prev.includes(eventId) ? prev.filter((id) => id !== eventId) : [...prev, eventId]
    );
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      animate(btn, {
        scale: [0.94, 1.06, 1],
        duration: 300,
        ease: 'outBack',
      });
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    const trimmedEmail = email.trim();

    if (!trimmedName) {
      setError('Please enter your name.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError('Please enter a valid campus or personal email address.');
      return;
    }

    setError('');
    setSubmitted(true);
  };

  return (
    <section
      ref={sectionRef}
      id="events"
      aria-labelledby="events-heading"
      className="relative overflow-x-clip border-t border-ink/10 pb-20 text-ink lg:pb-24"
    >
      {/* Quiet winter layer: delicate overhead string lights festoon animated with Anime.js */}
      <div className="mb-10 w-full overflow-hidden">
        <EventsStringLights />
      </div>

      <div className="mx-auto max-w-7xl px-6 lg:px-10">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-[1.25fr_0.75fr] lg:items-start lg:gap-14">
          {/* Left: Advent-style Date-Separated Timeline */}
          <div className="reveal-section">
            <p className="font-sans text-xs font-semibold text-forest">
              Advent Calendar · Winter Term
            </p>
            <h2
              id="events-heading"
              className="mt-2 font-display text-4xl font-normal leading-[1.08] text-ink sm:text-5xl"
            >
              Winter Events &amp; Exam Calendar
            </h2>
            <p className="mt-3 max-w-xl font-serif text-sm text-ink/75">
              Scroll to swing open each date&apos;s cabinet doors, or select any door directly. Upcoming milestones appear first; concluded December gatherings rest below.
            </p>

            <div className="relative mt-9 pl-6">
              {/* Background hairline track */}
              <div
                aria-hidden="true"
                className="absolute top-0 bottom-0 left-1.5 w-[2px] bg-ink/15"
              />
              {/* GSAP scrubbed gold timeline draw line */}
              <div
                aria-hidden="true"
                className="events-timeline-fill absolute top-0 bottom-0 left-1.5 w-[2px] origin-top scale-y-0 bg-gold"
              />

              {/* Upcoming Events Group */}
              <div data-testid="events-upcoming-group">
                <h3 className="mb-3 font-sans text-xs font-semibold text-forest tabular-nums">
                  Upcoming ({upcoming.length})
                </h3>
                {upcoming.length > 0 ? (
                  <div className="space-y-4">
                    {upcoming.map((evt) => (
                      <AdventDoorCard
                        key={evt.id}
                        evt={evt}
                        isPast={false}
                        isOpen={openIds.has(evt.id)}
                        going={interestedIds.includes(evt.id)}
                        onToggleOpen={toggleOpen}
                        onToggleInterested={toggleInterested}
                      />
                    ))}
                  </div>
                ) : (
                  <p className="matte-card rounded-sm p-4 font-serif text-sm text-ink/75">
                    No upcoming events remain this term.
                  </p>
                )}
              </div>

              {/* Past Events Group */}
              {past.length > 0 && (
                <div data-testid="events-past-group" className="mt-10">
                  <h3 className="mb-3 font-sans text-xs font-semibold text-ink/70 tabular-nums">
                    Past Events ({past.length})
                  </h3>
                  <div className="space-y-4">
                    {past.map((evt) => (
                      <AdventDoorCard
                        key={evt.id}
                        evt={evt}
                        isPast={true}
                        isOpen={openIds.has(evt.id)}
                        going={interestedIds.includes(evt.id)}
                        onToggleOpen={toggleOpen}
                        onToggleInterested={toggleInterested}
                      />
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Right: RSVP & Weather Alerts Form */}
          <div className="reveal-card rounded-sm border border-gold/45 bg-deep-forest p-7 text-ivory sm:p-8 lg:sticky lg:top-24">
            <h3 className="font-display text-2xl font-normal text-ivory">
              Receive Term Alerts
            </h3>
            <p className="mt-2 font-serif text-sm leading-relaxed text-ivory/82">
              Get instant notices for snow-day room shifts, exam seating postings, and evening courtyard gatherings.
            </p>

            {submitted ? (
              <div
                data-testid="rsvp-confirmation"
                className="mt-6 rounded-sm border border-gold/45 bg-forest p-5 text-ivory"
              >
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-gold" aria-hidden="true" />
                  <div>
                    <p className="font-sans text-sm font-semibold">You are on the list, {name.trim()}.</p>
                    <p className="mt-1 font-serif text-xs leading-relaxed text-ivory/85">
                      Winter timetable alerts and event reminders will be sent to {email.trim()}.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setSubmitted(false);
                        setName('');
                        setEmail('');
                      }}
                      className="mt-3 cursor-pointer font-sans text-xs font-medium text-ivory underline hover:text-gold"
                    >
                      Register another email
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
                <div>
                  <label htmlFor="rsvp-name" className="block font-sans text-xs font-medium text-ivory">
                    Full Name
                  </label>
                  <input
                    id="rsvp-name"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Clara Lindholm"
                    className="mt-1.5 h-11 w-full rounded-sm border border-ivory/30 bg-ivory px-3.5 font-sans text-sm text-ink placeholder:text-ink/50 focus:border-gold focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="rsvp-email" className="block font-sans text-xs font-medium text-ivory">
                    Email Address
                  </label>
                  <input
                    id="rsvp-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="student@atharvauniversity.edu"
                    className="mt-1.5 h-11 w-full rounded-sm border border-ivory/30 bg-ivory px-3.5 font-sans text-sm text-ink placeholder:text-ink/50 focus:border-gold focus:outline-none"
                  />
                </div>

                {error && (
                  <p role="alert" className="font-sans text-xs font-medium text-ivory">
                    {error}
                  </p>
                )}

                <button
                  type="submit"
                  className="h-11 w-full cursor-pointer rounded-sm bg-burgundy font-sans text-xs font-medium text-ivory transition-colors duration-150 hover:bg-burgundy/90"
                >
                  Subscribe to Updates
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
