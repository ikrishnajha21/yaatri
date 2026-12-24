import { useEffect } from 'react';
import { AlertTriangle, Download, Trash2, X } from 'lucide-react';
import { DAY_FULL_LABELS, type CampusCourse } from '../data/campusData';
import {
  calculateTotalCredits,
  detectScheduleConflicts,
  formatTime12h,
  generateIcsCalendar,
  sortCoursesChronologically,
} from '../utils/timetable';

interface MyScheduleDrawerProps {
  open: boolean;
  savedCourses: CampusCourse[];
  onClose: () => void;
  onSelectCourse: (course: CampusCourse) => void;
  onRemoveCourse: (courseId: string) => void;
  onClearAll: () => void;
}

export function MyScheduleDrawer({
  open,
  savedCourses,
  onClose,
  onSelectCourse,
  onRemoveCourse,
  onClearAll,
}: MyScheduleDrawerProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const sorted = sortCoursesChronologically(savedCourses);
  const totalCredits = calculateTotalCredits(savedCourses);
  const conflicts = detectScheduleConflicts(savedCourses);

  const handleExportIcs = () => {
    const ics = generateIcsCalendar(sorted);
    const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'atharva-university-winter-schedule.ics';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-night/65"
      role="dialog"
      aria-modal="true"
      aria-labelledby="schedule-drawer-title"
      onClick={onClose}
    >
      <div
        className="flex h-full w-full max-w-md flex-col border-l border-gold/40 bg-ivory text-ink"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between bg-forest px-6 py-6 text-ivory">
          <div>
            <p className="font-sans text-xs font-medium tabular-nums text-ivory/85">
              {savedCourses.length} {savedCourses.length === 1 ? 'class' : 'classes'} · {totalCredits} credits
            </p>
            <h2 id="schedule-drawer-title" className="mt-1 font-display text-3xl font-normal">
              My Schedule
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close my schedule"
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-sm text-ivory hover:bg-ivory/15"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          {conflicts.length > 0 && (
            <div className="mb-5 rounded-sm border border-burgundy/40 bg-burgundy/10 p-4 font-sans text-xs text-ink">
              <div className="flex items-start gap-2">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-burgundy" aria-hidden="true" />
                <div>
                  <p className="font-semibold text-burgundy">
                    {conflicts.length} {conflicts.length === 1 ? 'time conflict' : 'time conflicts'} found
                  </p>
                  <ul className="mt-1 space-y-1 font-serif text-ink/85">
                    {conflicts.map((conf) => (
                      <li key={`${conf.a.id}-${conf.b.id}`}>
                        {DAY_FULL_LABELS[conf.day]}: {conf.a.code} overlaps {conf.b.code}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          )}

          {sorted.length === 0 ? (
            <div className="py-12 text-center">
              <p className="font-display text-2xl font-normal text-ink">Your schedule is empty</p>
              <p className="mt-2 font-serif text-sm text-ink/75">
                Click any class on the timetable to inspect details and save it to your personal winter plan.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-ink/12">
              {sorted.map((course) => (
                <li key={course.id} className="flex items-start justify-between gap-3 py-4">
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onSelectCourse(course);
                    }}
                    className="min-w-0 cursor-pointer text-left"
                  >
                    <p className="font-sans text-xs font-medium tabular-nums text-forest">
                      {course.day} · {formatTime12h(course.startTime)} – {formatTime12h(course.endTime)}
                    </p>
                    <p className="mt-1 font-sans text-sm font-semibold text-ink">
                      {course.code} — {course.title}
                    </p>
                    <p className="mt-0.5 font-serif text-xs text-ink/75">
                      {course.room}, {course.building} · {course.credits} cr
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() => onRemoveCourse(course.id)}
                    aria-label={`Remove ${course.code} from schedule`}
                    className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-sm text-ink/65 transition-colors hover:bg-burgundy/12 hover:text-burgundy"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-ink/15 bg-ivory px-6 py-5">
          {savedCourses.length > 0 ? (
            <>
              <button
                type="button"
                onClick={onClearAll}
                className="cursor-pointer font-sans text-xs font-medium text-ink/75 hover:text-burgundy"
              >
                Clear All
              </button>
              <button
                type="button"
                onClick={handleExportIcs}
                className="inline-flex cursor-pointer items-center gap-2 rounded-sm bg-burgundy px-5 py-2.5 font-sans text-xs font-medium text-ivory transition-colors hover:bg-burgundy/90 whitespace-nowrap"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Export .ics</span>
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={onClose}
              className="ml-auto cursor-pointer rounded-sm bg-forest px-5 py-2.5 font-sans text-xs font-medium text-ivory hover:bg-deep-forest"
            >
              Browse Timetable
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
