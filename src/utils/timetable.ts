import type { CampusCourse, DayOfWeek, Department, SessionType } from '../data/campusData';

export interface TimetableFilters {
  search: string;
  department: Department | 'All';
  type: SessionType | 'All';
  day: DayOfWeek | 'All';
  savedOnly: boolean;
}

export interface ScheduleConflict {
  day: DayOfWeek;
  a: CampusCourse;
  b: CampusCourse;
}

const DAY_ORDER: Record<DayOfWeek, number> = {
  Mon: 1,
  Tue: 2,
  Wed: 3,
  Thu: 4,
  Fri: 5,
};

/**
 * Converts a 24-hour "HH:MM" string into minutes past midnight.
 */
export function parseTimeToMinutes(time: string): number {
  const match = /^(\d{1,2}):(\d{2})$/.exec(time.trim());
  if (!match) {
    throw new Error(`Invalid time format: "${time}"`);
  }
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (hours < 0 || hours > 23 || minutes < 0 || minutes > 59) {
    throw new Error(`Time out of range: "${time}"`);
  }
  return hours * 60 + minutes;
}

/**
 * Formats a 24-hour "HH:MM" time string as concise 12-hour clock label (e.g. "9:00 AM").
 */
export function formatTime12h(time: string): string {
  const total = parseTimeToMinutes(time);
  const hours24 = Math.floor(total / 60);
  const minutes = total % 60;
  const suffix = hours24 >= 12 ? 'PM' : 'AM';
  const hours12 = hours24 % 12 === 0 ? 12 : hours24 % 12;
  return `${hours12}:${String(minutes).padStart(2, '0')} ${suffix}`;
}

/**
 * Returns the duration of a class session in minutes.
 */
export function durationMinutes(startTime: string, endTime: string): number {
  return Math.max(0, parseTimeToMinutes(endTime) - parseTimeToMinutes(startTime));
}

/**
 * Returns true if a course satisfies all active timetable filters.
 */
export function matchesCourseFilters(
  course: CampusCourse,
  filters: TimetableFilters,
  savedIds: ReadonlySet<string>
): boolean {
  if (filters.savedOnly && !savedIds.has(course.id)) return false;
  if (filters.department !== 'All' && course.department !== filters.department) {
    return false;
  }
  if (filters.type !== 'All' && course.type !== filters.type) return false;
  if (filters.day !== 'All' && course.day !== filters.day) return false;

  const q = filters.search.trim().toLowerCase();
  if (!q) return true;

  const haystack = [
    course.code,
    course.title,
    course.department,
    course.instructor,
    course.room,
    course.building,
    course.type,
  ]
    .join(' ')
    .toLowerCase();

  return haystack.includes(q);
}

/**
 * Filters and sorts courses chronologically by day and start time.
 */
export function filterCourses(
  courses: CampusCourse[],
  filters: TimetableFilters,
  savedIds: ReadonlySet<string>
): CampusCourse[] {
  return courses
    .filter((c) => matchesCourseFilters(c, filters, savedIds))
    .sort((a, b) => {
      const dayDiff = DAY_ORDER[a.day] - DAY_ORDER[b.day];
      if (dayDiff !== 0) return dayDiff;
      return parseTimeToMinutes(a.startTime) - parseTimeToMinutes(b.startTime);
    });
}

/**
 * Detects pairwise overlapping sessions on the same day.
 */
export function detectScheduleConflicts(courses: CampusCourse[]): ScheduleConflict[] {
  const conflicts: ScheduleConflict[] = [];
  for (let i = 0; i < courses.length; i++) {
    for (let j = i + 1; j < courses.length; j++) {
      const a = courses[i];
      const b = courses[j];
      if (a.day !== b.day) continue;
      const aStart = parseTimeToMinutes(a.startTime);
      const aEnd = parseTimeToMinutes(a.endTime);
      const bStart = parseTimeToMinutes(b.startTime);
      const bEnd = parseTimeToMinutes(b.endTime);
      if (aStart < bEnd && bStart < aEnd) {
        conflicts.push({ day: a.day, a, b });
      }
    }
  }
  return conflicts;
}

/**
 * Checks if adding a candidate course would overlap any currently saved courses.
 */
export function getConflictsForCourse(
  candidate: CampusCourse,
  savedCourses: CampusCourse[]
): CampusCourse[] {
  const cStart = parseTimeToMinutes(candidate.startTime);
  const cEnd = parseTimeToMinutes(candidate.endTime);
  return savedCourses.filter((existing) => {
    if (existing.id === candidate.id || existing.day !== candidate.day) return false;
    const eStart = parseTimeToMinutes(existing.startTime);
    const eEnd = parseTimeToMinutes(existing.endTime);
    return cStart < eEnd && eStart < cEnd;
  });
}

/**
 * Sums total credits for a list of saved courses.
 */
export function calculateTotalCredits(courses: CampusCourse[]): number {
  return courses.reduce((sum, course) => sum + course.credits, 0);
}

/**
 * Sorts courses by weekday then start time.
 */
export function sortCoursesChronologically(courses: CampusCourse[]): CampusCourse[] {
  return [...courses].sort((a, b) => {
    const dayDiff = DAY_ORDER[a.day] - DAY_ORDER[b.day];
    if (dayDiff !== 0) return dayDiff;
    return parseTimeToMinutes(a.startTime) - parseTimeToMinutes(b.startTime);
  });
}

/**
 * Finds the next upcoming session relative to a weekday and minute offset.
 */
export function getNextUpcomingCourse(
  courses: CampusCourse[],
  currentDay: DayOfWeek,
  currentMinutes: number
): CampusCourse | null {
  if (courses.length === 0) return null;
  const sorted = sortCoursesChronologically(courses);
  const nowDayIdx = DAY_ORDER[currentDay];

  const sameOrLater = sorted.find((c) => {
    const d = DAY_ORDER[c.day];
    return d > nowDayIdx || (d === nowDayIdx && parseTimeToMinutes(c.startTime) >= currentMinutes);
  });

  return sameOrLater ?? sorted[0];
}

const ICS_DAY_CODES: Record<DayOfWeek, string> = {
  Mon: 'MO',
  Tue: 'TU',
  Wed: 'WE',
  Thu: 'TH',
  Fri: 'FR',
};

// First Monday of Winter Term 2027 reference dates for exported weekly recurring events
const ICS_FIRST_DATE: Record<DayOfWeek, string> = {
  Mon: '20261221',
  Tue: '20261222',
  Wed: '20261223',
  Thu: '20261224',
  Fri: '20261225',
};

/**
 * Generates an RFC 5545 compliant iCalendar (.ics) string for saved classes.
 */
export function generateIcsCalendar(courses: CampusCourse[]): string {
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Atharva University//Winter Term Timetable//EN',
    'CALSCALE:GREGORIAN',
    'X-WR-CALNAME:Atharva University Winter Schedule',
  ];

  const sorted = sortCoursesChronologically(courses);
  for (const c of sorted) {
    const date = ICS_FIRST_DATE[c.day];
    const start = c.startTime.replace(':', '') + '00';
    const end = c.endTime.replace(':', '') + '00';
    const safeSummary = `${c.code} - ${c.title}`.replace(/[,;]/g, ' ');
    const safeLocation = `${c.room}, ${c.building}`.replace(/[,;]/g, ' ');
    lines.push(
      'BEGIN:VEVENT',
      `UID:${c.id}@atharvauniversity.edu`,
      `DTSTART:${date}T${start}`,
      `DTEND:${date}T${end}`,
      `RRULE:FREQ=WEEKLY;BYDAY=${ICS_DAY_CODES[c.day]};COUNT=10`,
      `SUMMARY:${safeSummary}`,
      `LOCATION:${safeLocation}`,
      `DESCRIPTION:${c.type} with ${c.instructor} (${c.credits} credits)`,
      'END:VEVENT'
    );
  }

  lines.push('END:VCALENDAR');
  return lines.join('\r\n');
}
