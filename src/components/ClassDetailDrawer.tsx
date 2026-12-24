import { useEffect } from 'react';
import { AlertTriangle, Bookmark, BookmarkCheck, Clock, MapPin, User, X } from 'lucide-react';
import { DAY_FULL_LABELS, type CampusCourse } from '../data/campusData';
import { durationMinutes, formatTime12h, getConflictsForCourse } from '../utils/timetable';

interface ClassDetailDrawerProps {
  course: CampusCourse | null;
  isSaved: boolean;
  savedCourses: CampusCourse[];
  onClose: () => void;
  onToggleSave: (courseId: string) => void;
}

export function ClassDetailDrawer({
  course,
  isSaved,
  savedCourses,
  onClose,
  onToggleSave,
}: ClassDetailDrawerProps) {
  useEffect(() => {
    if (!course) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [course, onClose]);

  if (!course) return null;

  const conflicts = isSaved ? [] : getConflictsForCourse(course, savedCourses);
  const mins = durationMinutes(course.startTime, course.endTime);
  const isLabOrWorkshop = course.type === 'Lab' || course.type === 'Workshop';

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-night/65"
      role="dialog"
      aria-modal="true"
      aria-labelledby="class-drawer-title"
      onClick={onClose}
    >
      <div
        className="flex h-full w-full max-w-lg flex-col overflow-y-auto border-l border-gold/40 bg-ivory text-ink"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Colored Header Banner */}
        <div
          className={`px-7 py-6 text-ivory ${
            isLabOrWorkshop ? 'bg-burgundy' : 'bg-forest'
          }`}
        >
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="font-sans text-xs font-medium tabular-nums text-ivory/85">
                {course.code} · {course.department} · {course.type}
              </p>
              <h2
                id="class-drawer-title"
                className="mt-2 font-display text-3xl font-normal leading-tight text-ivory"
              >
                {course.title}
              </h2>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close class details"
              className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-sm text-ivory transition-colors hover:bg-ivory/15"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-6 p-7">
          {conflicts.length > 0 && (
            <div className="rounded-sm border border-burgundy/40 bg-burgundy/10 p-4 font-sans text-sm text-ink">
              <div className="flex items-start gap-2.5">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-burgundy" aria-hidden="true" />
                <div>
                  <p className="font-semibold text-burgundy">Schedule overlap detected</p>
                  <p className="mt-1 font-serif text-xs leading-relaxed text-ink/85">
                    Overlaps with{' '}
                    {conflicts.map((c) => `${c.code} (${c.startTime}–${c.endTime})`).join(', ')} on{' '}
                    {DAY_FULL_LABELS[course.day]}.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Key Info Grid */}
          <dl className="grid grid-cols-1 gap-4 border-b border-ink/15 pb-6 sm:grid-cols-2">
            <div className="flex items-start gap-3">
              <Clock className="mt-0.5 h-4 w-4 shrink-0 text-forest" aria-hidden="true" />
              <div>
                <dt className="font-sans text-xs text-ink/65">Schedule</dt>
                <dd className="mt-0.5 font-sans text-xs font-medium tabular-nums text-ink">
                  {DAY_FULL_LABELS[course.day]}
                  <br />
                  {formatTime12h(course.startTime)} – {formatTime12h(course.endTime)} ({mins}m)
                </dd>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-forest" aria-hidden="true" />
              <div>
                <dt className="font-sans text-xs text-ink/65">Location</dt>
                <dd className="mt-0.5 font-sans text-sm font-medium text-ink">
                  {course.room}
                  <br />
                  <span className="font-serif text-xs font-normal text-ink/75">{course.building}</span>
                </dd>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <User className="mt-0.5 h-4 w-4 shrink-0 text-forest" aria-hidden="true" />
              <div>
                <dt className="font-sans text-xs text-ink/65">Instructor</dt>
                <dd className="mt-0.5 font-sans text-sm font-medium text-ink">
                  {course.instructor}
                  <br />
                  <span className="font-serif text-xs font-normal text-ink/75">{course.instructorTitle}</span>
                </dd>
              </div>
            </div>

            <div>
              <dt className="font-sans text-xs text-ink/65">Credits &amp; Seats</dt>
              <dd className="mt-0.5 font-sans text-xs font-medium tabular-nums text-ink">
                {course.credits} {course.credits === 1 ? 'credit' : 'credits'}
                <br />
                {course.seatsAvailable} of {course.capacity} seats open
              </dd>
            </div>
          </dl>

          {/* Description */}
          <div>
            <h3 className="font-sans text-xs font-semibold text-forest">
              Course Overview
            </h3>
            <p className="mt-2 font-serif text-sm leading-relaxed text-ink/85">{course.description}</p>
          </div>

          {/* Syllabus Topics */}
          <div>
            <h3 className="font-sans text-xs font-semibold text-forest">
              Key Syllabus Topics
            </h3>
            <ul className="mt-3 space-y-2 font-serif text-sm text-ink/85">
              {course.syllabusTopics.map((topic, i) => (
                <li key={topic} className="flex items-baseline gap-3">
                  <span className="font-sans text-xs font-semibold tabular-nums text-burgundy">
                    0{i + 1}
                  </span>
                  <span>{topic}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Prerequisites & Winter Note */}
          <div className="space-y-3 border-t border-ink/15 pt-5 font-serif text-sm">
            <p>
              <span className="font-sans font-semibold text-ink">Prerequisites: </span>
              <span className="text-ink/80">{course.prerequisites}</span>
            </p>
            <p>
              <span className="font-sans font-semibold text-forest">Winter Note: </span>
              <span className="text-ink/80">{course.winterNote}</span>
            </p>
          </div>
        </div>

        {/* Sticky Footer Action */}
        <div className="flex items-center justify-between gap-4 border-t border-ink/15 bg-ivory px-7 py-5">
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer px-3 py-2 font-sans text-sm font-medium text-ink/75 hover:text-ink"
          >
            Close
          </button>
          <button
            type="button"
            onClick={() => onToggleSave(course.id)}
            className={`inline-flex cursor-pointer items-center gap-2 rounded-sm px-6 py-3 font-sans text-xs font-medium text-ivory transition-colors whitespace-nowrap ${
              isSaved
                ? 'bg-forest hover:bg-deep-forest'
                : 'bg-burgundy hover:bg-burgundy/90'
            }`}
          >
            {isSaved ? (
              <>
                <BookmarkCheck className="h-4 w-4" aria-hidden="true" />
                <span>Saved to My Schedule</span>
              </>
            ) : (
              <>
                <Bookmark className="h-4 w-4" aria-hidden="true" />
                <span>Save to My Schedule</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
