import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Bookmark,
  BookmarkCheck,
  Calendar,
  Clock,
  List,
  RotateCcw,
  Snowflake,
} from 'lucide-react';
import { animate, stagger } from 'animejs';
import {
  DAY_FULL_LABELS,
  DAYS_OF_WEEK,
  DEPARTMENTS,
  SESSION_TYPES,
  type CampusCourse,
  type DayOfWeek,
  type Department,
  type SessionType,
} from '../data/campusData';
import {
  filterCourses,
  formatTime12h,
  getNextUpcomingCourse,
  parseTimeToMinutes,
  type TimetableFilters,
} from '../utils/timetable';
import { launchOrnamentToSchedule } from '../utils/ornamentFlight';

interface TimetableSectionProps {
  courses: CampusCourse[];
  filters: TimetableFilters;
  savedIds: ReadonlySet<string>;
  snowEnabled: boolean;
  onFiltersChange: (patch: Partial<TimetableFilters>) => void;
  onResetFilters: () => void;
  onSelectCourse: (course: CampusCourse) => void;
  onToggleSave: (courseId: string) => void;
  onToggleSnow: () => void;
}

const GRID_START_HOUR = 8;
const GRID_END_HOUR = 19; // 8:00 AM to 7:00 PM
const HOUR_HEIGHT = 82;
const GRID_HEIGHT = (GRID_END_HOUR - GRID_START_HOUR) * HOUR_HEIGHT;

const SESSION_STYLE: Record<
  SessionType,
  { bg: string; border: string; accent: string; swatch: string }
> = {
  Lecture: {
    bg: 'bg-forest',
    border: 'border-deep-forest',
    accent: 'text-ivory/85',
    swatch: 'bg-forest',
  },
  Seminar: {
    bg: 'bg-deep-forest',
    border: 'border-gold/40',
    accent: 'text-ivory/85',
    swatch: 'bg-deep-forest',
  },
  Lab: {
    bg: 'bg-burgundy',
    border: 'border-burgundy',
    accent: 'text-ivory/90',
    swatch: 'bg-burgundy',
  },
  Workshop: {
    bg: 'bg-ink',
    border: 'border-gold/45',
    accent: 'text-ivory/85',
    swatch: 'bg-ink',
  },
};

interface DayCluster {
  startMin: number;
  endMin: number;
  courses: CampusCourse[];
}

function groupOverlappingClusters(dayCourses: CampusCourse[]): DayCluster[] {
  const sorted = [...dayCourses].sort(
    (a, b) => parseTimeToMinutes(a.startTime) - parseTimeToMinutes(b.startTime)
  );
  const clusters: DayCluster[] = [];

  for (const c of sorted) {
    const startMin = parseTimeToMinutes(c.startTime);
    const endMin = parseTimeToMinutes(c.endTime);
    const prev = clusters[clusters.length - 1];
    if (!prev || startMin >= prev.endMin) {
      clusters.push({ startMin, endMin, courses: [c] });
    } else {
      prev.courses.push(c);
      prev.endMin = Math.max(prev.endMin, endMin);
    }
  }
  return clusters;
}

/** Delicate crystalline frost SVG placed strictly along the outer edges */
function FrostSprig({ className }: { className: string }) {
  return (
    <svg
      viewBox="0 0 180 260"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <g stroke="currentColor" strokeWidth="0.9" strokeLinecap="round">
        <path d="M10 10 L95 95 M36 36 L68 24 M36 36 L24 68 M66 66 L104 54 M66 66 L54 104" />
        <path d="M10 10 L52 14 M10 10 L14 52" />
        <path d="M95 95 L138 110 M95 95 L110 138 M120 120 L152 108 M120 120 L108 152" />
        <path d="M4 115 L72 155 M32 132 L46 112 M32 132 L26 156 M56 146 L74 128 M56 146 L52 172" />
        <path d="M18 205 L90 228 M48 214 L62 194 M48 214 L42 238" />
        <circle cx="95" cy="95" r="2.2" fill="currentColor" opacity="0.5" />
        <circle cx="72" cy="155" r="1.8" fill="currentColor" opacity="0.4" />
        <circle cx="90" cy="228" r="1.6" fill="currentColor" opacity="0.4" />
      </g>
    </svg>
  );
}

export function TimetableSection({
  courses,
  filters,
  savedIds,
  snowEnabled,
  onFiltersChange,
  onResetFilters,
  onSelectCourse,
  onToggleSave,
  onToggleSnow,
}: TimetableSectionProps) {
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [mobileDay, setMobileDay] = useState<DayOfWeek>('Mon');
  const itemsContainerRef = useRef<HTMLDivElement>(null);

  const filtered = useMemo(
    () => filterCourses(courses, filters, savedIds),
    [courses, filters, savedIds]
  );

  const nextClass = useMemo(() => {
    const now = new Date();
    const jsDay = now.getDay();
    const weekdayMap: Partial<Record<number, DayOfWeek>> = {
      1: 'Mon',
      2: 'Tue',
      3: 'Wed',
      4: 'Thu',
      5: 'Fri',
    };
    const currentDay = weekdayMap[jsDay] ?? 'Mon';
    const currentMinutes = weekdayMap[jsDay] ? now.getHours() * 60 + now.getMinutes() : 520;
    return getNextUpcomingCourse(courses, currentDay, currentMinutes);
  }, [courses]);

  // Subtle Anime.js filter transition
  useEffect(() => {
    const container = itemsContainerRef.current;
    if (!container) return;
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const nodes = container.querySelectorAll<HTMLElement>('.timetable-item');
    if (nodes.length === 0) return;

    const anim = animate(nodes, {
      opacity: [0.45, 1],
      translateY: [8, 0],
      duration: 320,
      delay: stagger(16, { start: 10 }),
      ease: 'outCubic',
    });

    return () => {
      anim.pause();
    };
  }, [filters, viewMode, mobileDay]);

  const handleSaveWithOrnament = (courseId: string, e: React.MouseEvent<HTMLButtonElement>) => {
    const isAdding = !savedIds.has(courseId);
    if (isAdding) {
      launchOrnamentToSchedule(e.currentTarget.getBoundingClientRect());
    }
    onToggleSave(courseId);
  };

  const visibleDays = filters.day === 'All' ? DAYS_OF_WEEK : [filters.day];
  const hasActiveFilters =
    filters.search.trim() !== '' ||
    filters.department !== 'All' ||
    filters.type !== 'All' ||
    filters.day !== 'All' ||
    filters.savedOnly;

  const hourMarks = Array.from(
    { length: GRID_END_HOUR - GRID_START_HOUR + 1 },
    (_, i) => GRID_START_HOUR + i
  );

  const mobileDayCourses = useMemo(
    () => filtered.filter((c) => c.day === (filters.day === 'All' ? mobileDay : filters.day)),
    [filtered, filters.day, mobileDay]
  );

  return (
    <section
      id="timetable"
      aria-labelledby="timetable-heading"
      className="relative overflow-x-clip py-20 text-ink lg:py-24"
    >
      {/* Quiet winter layer: delicate frost sprigs at outer edges only */}
      <div
        aria-hidden="true"
        className="winter-parallax-layer pointer-events-none absolute inset-0 overflow-hidden"
      >
        <FrostSprig className="absolute top-6 -left-6 h-72 w-48 text-forest/15" />
        <FrostSprig className="absolute top-12 -right-6 h-72 w-48 -scale-x-100 text-forest/15" />
        <FrostSprig className="absolute bottom-10 -left-8 h-64 w-44 -scale-y-100 text-night/12" />
        <FrostSprig className="absolute bottom-8 -right-8 h-64 w-44 -scale-x-100 -scale-y-100 text-night/12" />
      </div>

      <div className="relative z-10 mx-auto max-w-7xl px-6 lg:px-10">
        {/* Editorial Section Header */}
        <div className="reveal-section flex flex-col justify-between gap-6 border-b border-ink/15 pb-8 lg:flex-row lg:items-end">
          <div className="max-w-2xl">
            <p className="font-sans text-xs font-semibold text-forest">
              Weekly Class Schedule
            </p>
            <h2
              id="timetable-heading"
              className="mt-2 font-display text-3xl font-normal text-ink sm:text-5xl"
            >
              Winter Term Timetable
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-4 font-sans text-xs text-ink/75">
            <p data-testid="timetable-match-count" className="tabular-nums">
              {filtered.length} of {courses.length} classes shown
            </p>
            <span aria-hidden="true" className="text-gold">·</span>
            <button
              type="button"
              onClick={onToggleSnow}
              aria-pressed={snowEnabled}
              className="inline-flex cursor-pointer items-center gap-1.5 font-sans text-xs font-medium text-forest transition-colors hover:text-burgundy whitespace-nowrap shrink-0"
            >
              <Snowflake className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{snowEnabled ? 'Snow On' : 'Snow Off'}</span>
            </button>
          </div>
        </div>

        {/* Clean Faceted Filter Toolbar (Single source of truth for Department filter) */}
        <div className="mt-7 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div
            role="group"
            aria-label="Filter by session type"
            className="flex max-w-full flex-nowrap items-center gap-1 overflow-x-auto rounded-sm border border-ink/18 bg-ivory p-1"
          >
            {(['All', ...SESSION_TYPES] as const).map((typeOption) => {
              const active = filters.type === typeOption;
              return (
                <button
                  key={typeOption}
                  type="button"
                  onClick={() => onFiltersChange({ type: typeOption })}
                  aria-pressed={active}
                  className={`cursor-pointer rounded-sm px-3.5 py-2 font-sans text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-burgundy text-ivory'
                      : 'text-ink/80 hover:text-forest'
                  }`}
                >
                  {typeOption === 'All' ? 'All Sessions' : `${typeOption}s`}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <label htmlFor="toolbar-dept" className="sr-only">
              Filter department
            </label>
            <select
              id="toolbar-dept"
              value={filters.department}
              onChange={(e) =>
                onFiltersChange({ department: e.target.value as Department | 'All' })
              }
              className="h-9 cursor-pointer rounded-sm border border-ink/25 bg-ivory px-3 font-sans text-xs font-medium text-ink focus:border-forest focus:outline-none"
            >
              <option value="All">All Departments</option>
              {DEPARTMENTS.map((dept) => (
                <option key={dept} value={dept}>
                  {dept}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => onFiltersChange({ savedOnly: !filters.savedOnly })}
              aria-pressed={filters.savedOnly}
              className={`inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-sm border px-3 font-sans text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                filters.savedOnly
                  ? 'border-burgundy bg-burgundy text-ivory'
                  : 'border-ink/25 bg-ivory text-ink hover:border-forest'
              }`}
            >
              <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Saved Only</span>
            </button>

            <div className="hidden items-center gap-1 rounded-sm border border-ink/18 bg-ivory p-1 lg:flex">
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                aria-pressed={viewMode === 'grid'}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-sm px-2.5 py-1.5 font-sans text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  viewMode === 'grid'
                    ? 'bg-forest text-ivory'
                    : 'text-ink/75 hover:text-ink'
                }`}
              >
                <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Week Grid</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('list')}
                aria-pressed={viewMode === 'list'}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-sm px-2.5 py-1.5 font-sans text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  viewMode === 'list'
                    ? 'bg-forest text-ivory'
                    : 'text-ink/75 hover:text-ink'
                }`}
              >
                <List className="h-3.5 w-3.5" aria-hidden="true" />
                <span>List View</span>
              </button>
            </div>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={onResetFilters}
                className="inline-flex h-9 cursor-pointer items-center gap-1 px-2 font-sans text-xs font-medium text-burgundy hover:underline whitespace-nowrap shrink-0"
              >
                <RotateCcw className="h-3 w-3" aria-hidden="true" />
                <span>Reset</span>
              </button>
            )}
          </div>
        </div>

        {/* Color Legend & Next Up */}
        <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-2 font-sans text-xs text-ink/80">
          {SESSION_TYPES.map((t) => (
            <span key={t} className="inline-flex items-center gap-2">
              <span className={`h-2.5 w-2.5 rounded-[1px] ${SESSION_STYLE[t].swatch}`} aria-hidden="true" />
              {t}
            </span>
          ))}

          {nextClass && (
            <button
              type="button"
              onClick={() => onSelectCourse(nextClass)}
              data-testid="next-up-shortcut"
              className="group ml-auto inline-flex cursor-pointer items-center gap-2 font-sans text-xs font-medium text-ink transition-colors hover:text-burgundy"
            >
              <Clock className="h-3.5 w-3.5 text-forest" aria-hidden="true" />
              <span className="text-ink/70">Next up:</span>
              <span className="font-semibold tabular-nums text-forest group-hover:text-burgundy">
                {nextClass.code}
              </span>
              <span className="hidden text-ink/70 sm:inline tabular-nums">
                · {nextClass.day} {formatTime12h(nextClass.startTime)}
              </span>
              <ArrowRight
                className="h-3 w-3 text-forest transition-transform group-hover:translate-x-0.5 group-hover:text-burgundy"
                aria-hidden="true"
              />
            </button>
          )}
        </div>

        {/* Empty State */}
        {filtered.length === 0 ? (
          <div className="matte-card mt-10 rounded-sm px-6 py-16 text-center">
            <h3 className="font-display text-2xl font-normal text-ink">
              No matching classes found
            </h3>
            <p className="mx-auto mt-2 max-w-md font-serif text-sm text-ink/75">
              Try clearing your search phrase, switching departments, or disabling Saved Only to see the full winter timetable.
            </p>
            <button
              type="button"
              onClick={onResetFilters}
              className="mt-6 cursor-pointer rounded-sm bg-burgundy px-5 py-2.5 font-sans text-xs font-medium text-ivory transition-colors hover:bg-burgundy/90"
            >
              Reset All Filters
            </button>
          </div>
        ) : (
          <div ref={itemsContainerRef}>
            {/* DESKTOP WEEK GRID VIEW — No overflow-hidden so sticky day headers lock cleanly below forest navbar */}
            {viewMode === 'grid' && (
              <div className="mt-8 hidden rounded-sm border border-ink/18 bg-ivory lg:block">
                <div
                  data-testid="sticky-day-headers"
                  className="sticky top-16 z-30 grid rounded-t-sm border-b border-gold/45 bg-forest text-ivory"
                  style={{
                    gridTemplateColumns: `72px repeat(${visibleDays.length}, minmax(0, 1fr))`,
                  }}
                >
                  <div className="py-3.5 text-center font-sans text-xs font-medium text-ivory/85">
                    Time
                  </div>
                  {visibleDays.map((day) => {
                    const count = filtered.filter((c) => c.day === day).length;
                    return (
                      <div
                        key={day}
                        className="border-l border-ivory/15 px-4 py-3.5 text-left"
                      >
                        <div className="flex items-baseline justify-between gap-2">
                          <span className="font-display text-lg font-normal text-ivory">
                            {DAY_FULL_LABELS[day]}
                          </span>
                          <span className="font-sans text-[11px] tabular-nums text-ivory/80">
                            {count} {count === 1 ? 'class' : 'classes'}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Time Axis & Class Blocks */}
                <div
                  className="relative grid"
                  style={{
                    gridTemplateColumns: `72px repeat(${visibleDays.length}, minmax(0, 1fr))`,
                    minHeight: `${GRID_HEIGHT}px`,
                  }}
                >
                  {/* Hour Labels */}
                  <div className="relative border-r border-ink/12 bg-ivory">
                    {hourMarks.slice(0, -1).map((hour, idx) => (
                      <div
                        key={hour}
                        className="absolute right-2.5 font-sans text-[11px] tabular-nums text-ink/65"
                        style={{ top: `${idx * HOUR_HEIGHT + 6}px` }}
                      >
                        {String(hour).padStart(2, '0')}:00
                      </div>
                    ))}
                  </div>

                  {/* Day Columns */}
                  {visibleDays.map((day) => {
                    const clusters = groupOverlappingClusters(filtered.filter((c) => c.day === day));
                    return (
                      <div
                        key={day}
                        className="relative border-l border-ink/12 first:border-l-0"
                        style={{ minHeight: `${GRID_HEIGHT}px` }}
                      >
                        {/* Horizontal hour guide lines */}
                        {hourMarks.slice(1).map((hour, idx) => (
                          <div
                            key={hour}
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-x-0 border-t border-ink/10"
                            style={{ top: `${(idx + 1) * HOUR_HEIGHT}px` }}
                          />
                        ))}

                        {/* Subtle gold reference hairline (10:15 AM) */}
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-x-0 z-10 border-t border-gold/65"
                          style={{ top: `${(10.25 - GRID_START_HOUR) * HOUR_HEIGHT}px` }}
                        />

                        {clusters.map((cluster) => {
                          const topPx =
                            ((cluster.startMin - GRID_START_HOUR * 60) / 60) * HOUR_HEIGHT + 3;
                          const spanPx =
                            ((cluster.endMin - cluster.startMin) / 60) * HOUR_HEIGHT - 6;
                          const isOverlap = cluster.courses.length > 1;

                          return (
                            <div
                              key={`${day}-${cluster.startMin}-${cluster.courses[0].id}`}
                              style={{
                                top: `${topPx}px`,
                                minHeight: isOverlap ? undefined : `${spanPx}px`,
                              }}
                              className={`absolute inset-x-1.5 z-20 flex flex-col gap-1.5 ${
                                isOverlap
                                  ? 'rounded-sm border border-gold/60 bg-ivory p-1.5 hover:z-40'
                                  : 'hover:z-30'
                              }`}
                            >
                              {isOverlap && (
                                <span className="font-sans text-[10px] font-semibold text-burgundy">
                                  Overlapping slot · {cluster.courses.length} classes
                                </span>
                              )}

                              {cluster.courses.map((course) => {
                                const styleSet = SESSION_STYLE[course.type];
                                const isSaved = savedIds.has(course.id);
                                const soloHeight = isOverlap ? undefined : Math.max(spanPx, 92);

                                return (
                                  <button
                                    key={course.id}
                                    type="button"
                                    onClick={() => onSelectCourse(course)}
                                    style={soloHeight ? { minHeight: `${soloHeight}px` } : undefined}
                                    className={`timetable-item session-block group flex w-full cursor-pointer flex-col justify-between rounded-sm border px-2.5 py-2 text-left font-sans text-ivory ${styleSet.bg} ${styleSet.border} ${
                                      isSaved ? 'outline-2 outline-offset-1 outline-gold' : ''
                                    }`}
                                  >
                                    <div>
                                      <div className="flex items-center justify-between gap-1.5">
                                        <span className={`text-[11px] font-medium tabular-nums ${styleSet.accent}`}>
                                          {course.code}
                                        </span>
                                        {isSaved && (
                                          <BookmarkCheck
                                            className="h-3.5 w-3.5 shrink-0 text-gold"
                                            aria-label="Saved"
                                          />
                                        )}
                                      </div>
                                      <p className="mt-1 text-xs font-semibold leading-snug text-ivory">
                                        {course.title}
                                      </p>
                                    </div>

                                    <p className="mt-1.5 text-[10px] leading-tight tabular-nums text-ivory/85">
                                      {course.startTime}–{course.endTime} · {course.room}
                                    </p>
                                  </button>
                                );
                              })}
                            </div>
                          );
                        })}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* DESKTOP LIST VIEW */}
            {viewMode === 'list' && (
              <div className="matte-card mt-8 hidden overflow-hidden rounded-sm lg:block">
                <table className="w-full text-left font-sans text-sm">
                  <thead className="border-b border-gold/45 bg-forest text-xs font-medium text-ivory">
                    <tr>
                      <th className="px-5 py-3.5">Day &amp; Time</th>
                      <th className="px-5 py-3.5">Course</th>
                      <th className="px-5 py-3.5">Session</th>
                      <th className="px-5 py-3.5">Location</th>
                      <th className="px-5 py-3.5">Instructor</th>
                      <th className="px-5 py-3.5 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-ink/12">
                    {filtered.map((course) => {
                      const isSaved = savedIds.has(course.id);
                      return (
                        <tr
                          key={course.id}
                          className="timetable-item transition-colors hover:bg-forest/5"
                        >
                          <td className="px-5 py-4 text-xs tabular-nums text-ink whitespace-nowrap">
                            {course.day} · {formatTime12h(course.startTime)} – {formatTime12h(course.endTime)}
                          </td>
                          <td className="px-5 py-4">
                            <button
                              type="button"
                              onClick={() => onSelectCourse(course)}
                              className="cursor-pointer text-left hover:text-burgundy"
                            >
                              <span className="text-xs font-semibold tabular-nums text-forest">{course.code}</span>
                              <span className="ml-2 font-medium text-ink">{course.title}</span>
                            </button>
                          </td>
                          <td className="px-5 py-4 text-xs text-ink/75">
                            {course.type} · {course.department}
                          </td>
                          <td className="px-5 py-4 text-xs text-ink/85">
                            {course.room} · {course.building}
                          </td>
                          <td className="px-5 py-4 text-xs text-ink/75">
                            {course.instructor}
                          </td>
                          <td className="px-5 py-4 text-right">
                            <button
                              type="button"
                              onClick={(e) => handleSaveWithOrnament(course.id, e)}
                              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-sm px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                                isSaved
                                  ? 'bg-forest text-ivory'
                                  : 'bg-burgundy text-ivory hover:bg-burgundy/90'
                              }`}
                            >
                              {isSaved ? 'Saved' : 'Save'}
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}

            {/* MOBILE & TABLET SINGLE-DAY STACK */}
            <div className="mt-7 lg:hidden">
              {filters.day === 'All' && (
                <div
                  role="tablist"
                  aria-label="Select weekday"
                  className="mb-5 flex gap-1 overflow-x-auto rounded-sm border border-ink/18 bg-ivory p-1"
                >
                  {DAYS_OF_WEEK.map((d) => {
                    const active = mobileDay === d;
                    return (
                      <button
                        key={d}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => setMobileDay(d)}
                        className={`flex-1 cursor-pointer rounded-sm px-3 py-2 font-sans text-xs font-medium transition-colors whitespace-nowrap ${
                          active
                            ? 'bg-forest text-ivory'
                            : 'text-ink/75 hover:text-ink'
                        }`}
                      >
                        {d}
                      </button>
                    );
                  })}
                </div>
              )}

              <div className="space-y-3">
                {mobileDayCourses.length === 0 ? (
                  <p className="matte-card rounded-sm p-6 text-center font-serif text-sm text-ink/75">
                    No classes scheduled on {DAY_FULL_LABELS[filters.day === 'All' ? mobileDay : filters.day]} with current filters.
                  </p>
                ) : (
                  mobileDayCourses.map((course) => {
                    const isSaved = savedIds.has(course.id);
                    const styleSet = SESSION_STYLE[course.type];
                    return (
                      <div
                        key={course.id}
                        className={`timetable-item session-block rounded-sm border p-4 text-ivory ${styleSet.bg} ${styleSet.border}`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <button
                            type="button"
                            onClick={() => onSelectCourse(course)}
                            className="min-w-0 cursor-pointer text-left"
                          >
                            <p className={`font-sans text-xs tabular-nums ${styleSet.accent}`}>
                              {course.code} · {formatTime12h(course.startTime)} – {formatTime12h(course.endTime)}
                            </p>
                            <h3 className="mt-1 font-display text-lg font-normal text-ivory">
                              {course.title}
                            </h3>
                            <p className="mt-1 font-sans text-xs text-ivory/85">
                              {course.type} · {course.room}, {course.building} · {course.instructor}
                            </p>
                          </button>
                          <button
                            type="button"
                            onClick={(e) => handleSaveWithOrnament(course.id, e)}
                            aria-label={isSaved ? `Remove ${course.code} from schedule` : `Save ${course.code} to schedule`}
                            className={`flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-sm border transition-colors ${
                              isSaved
                                ? 'border-gold bg-gold text-ink'
                                : 'border-ivory/35 text-ivory hover:border-gold'
                            }`}
                          >
                            {isSaved ? <BookmarkCheck className="h-4 w-4" /> : <Bookmark className="h-4 w-4" />}
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
