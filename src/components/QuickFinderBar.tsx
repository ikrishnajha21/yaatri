import { Search } from 'lucide-react';
import { DAYS_OF_WEEK, type DayOfWeek } from '../data/campusData';

interface QuickFinderBarProps {
  search: string;
  day: DayOfWeek | 'All';
  onSearchChange: (val: string) => void;
  onDayChange: (val: DayOfWeek | 'All') => void;
  onSubmit: () => void;
}

/**
 * Quick class finder directly above the timetable.
 * Department filtering lives solely in TimetableSection (#toolbar-dept).
 */
export function QuickFinderBar({
  search,
  day,
  onSearchChange,
  onDayChange,
  onSubmit,
}: QuickFinderBarProps) {
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit();
  };

  return (
    <div className="quick-finder-card relative mx-auto max-w-6xl px-4 pt-12 sm:px-6 lg:px-8">
      <form
        onSubmit={handleSubmit}
        aria-label="Quick class finder"
        className="rounded-sm border border-ink/15 border-t-2 border-t-gold bg-ivory p-6 sm:p-7"
      >
        <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-display text-2xl font-normal text-ink sm:text-[1.75rem]">
            Find Your Class This Week
          </h2>
          <p className="font-serif text-sm text-ink/75">
            Search lectures, labs, rooms, or pick a day
          </p>
        </div>

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-[1.8fr_0.9fr_auto]">
          <div>
            <label htmlFor="quick-search" className="sr-only">
              Search course, instructor, or room
            </label>
            <div className="relative">
              <Search
                className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-forest"
                aria-hidden="true"
              />
              <input
                id="quick-search"
                type="text"
                value={search}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Course code, title, professor, or hall..."
                className="h-11 w-full rounded-sm border border-ink/25 bg-ivory pr-3.5 pl-10 font-sans text-sm text-ink placeholder:text-ink/55 transition-colors focus:border-forest focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label htmlFor="quick-day" className="sr-only">
              Day of week
            </label>
            <select
              id="quick-day"
              value={day}
              onChange={(e) => onDayChange(e.target.value as DayOfWeek | 'All')}
              className="h-11 w-full cursor-pointer rounded-sm border border-ink/25 bg-ivory px-3.5 font-sans text-sm text-ink transition-colors focus:border-forest focus:outline-none"
            >
              <option value="All">All Days</option>
              {DAYS_OF_WEEK.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>

          <button
            type="submit"
            className="h-11 cursor-pointer rounded-sm bg-burgundy px-7 font-sans text-sm font-medium text-ivory transition-colors duration-150 hover:bg-burgundy/90 whitespace-nowrap shrink-0"
          >
            Search
          </button>
        </div>
      </form>
    </div>
  );
}
