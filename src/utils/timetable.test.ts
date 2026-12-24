import test from 'node:test';
import assert from 'node:assert/strict';
import { CAMPUS_COURSES } from '../data/campusData';
import {
  calculateTotalCredits,
  detectScheduleConflicts,
  durationMinutes,
  filterCourses,
  formatTime12h,
  generateIcsCalendar,
  getConflictsForCourse,
  getNextUpcomingCourse,
  parseTimeToMinutes,
} from './timetable';

test('parseTimeToMinutes and formatTime12h handle valid times accurately', () => {
  assert.equal(parseTimeToMinutes('09:30'), 570);
  assert.equal(parseTimeToMinutes('14:05'), 845);
  assert.equal(formatTime12h('00:15'), '12:15 AM');
  assert.equal(parseTimeToMinutes('12:00'), 720);
  assert.equal(formatTime12h('12:00'), '12:00 PM');
  assert.equal(formatTime12h('16:30'), '4:30 PM');
  assert.equal(durationMinutes('09:00', '10:30'), 90);
});

test('filterCourses combines search, department, type, day, and savedOnly', () => {
  const saved = new Set(['cs-301-mon', 'art-118-tue']);

  const csOnly = filterCourses(
    CAMPUS_COURSES,
    { search: '', department: 'Computer Science', type: 'All', day: 'All', savedOnly: false },
    saved
  );
  assert.ok(csOnly.length >= 4);
  assert.ok(csOnly.every((c) => c.department === 'Computer Science'));

  const searched = filterCourses(
    CAMPUS_COURSES,
    { search: 'shaders', department: 'All', type: 'All', day: 'All', savedOnly: false },
    saved
  );
  assert.equal(searched.length, 1);
  assert.equal(searched[0].code, 'CS 410');

  const savedOnly = filterCourses(
    CAMPUS_COURSES,
    { search: '', department: 'All', type: 'All', day: 'All', savedOnly: true },
    saved
  );
  assert.equal(savedOnly.length, 2);
});

test('detectScheduleConflicts flags overlapping classes on the same day only', () => {
  // Tue: LIT 145 (09:30–11:00) overlaps DS 220 (10:30–12:00)
  const lit = CAMPUS_COURSES.find((c) => c.id === 'lit-145-tue')!;
  const ds = CAMPUS_COURSES.find((c) => c.id === 'ds-220-tue')!;
  const art = CAMPUS_COURSES.find((c) => c.id === 'art-118-tue')!;

  const conflicts = detectScheduleConflicts([lit, ds, art]);
  assert.equal(conflicts.length, 1);
  assert.equal(conflicts[0].day, 'Tue');
  assert.equal(getConflictsForCourse(lit, [ds, art]).length, 1);
  assert.equal(getConflictsForCourse(art, [lit, ds]).length, 0);
});

test('calculateTotalCredits and getNextUpcomingCourse compute expected results', () => {
  const sample = CAMPUS_COURSES.slice(0, 3); // 4 + 3 + 1 = 8 credits
  assert.equal(calculateTotalCredits(sample), 8);

  const next = getNextUpcomingCourse(sample, 'Mon', 600); // 10:00 AM Monday
  assert.equal(next?.id, 'arc-212-mon'); // 11:00 AM Monday

  const wrap = getNextUpcomingCourse(sample, 'Fri', 1000);
  assert.equal(wrap?.id, 'cs-301-mon');
});

test('generateIcsCalendar outputs valid RFC 5545 structure', () => {
  const subset = CAMPUS_COURSES.filter((c) => c.id === 'cs-301-mon' || c.id === 'arc-212-mon');
  const ics = generateIcsCalendar(subset);
  assert.ok(ics.startsWith('BEGIN:VCALENDAR'));
  assert.ok(ics.includes('RRULE:FREQ=WEEKLY;BYDAY=MO;COUNT=10'));
  assert.ok(ics.includes('SUMMARY:CS 301 - Design & Analysis of Algorithms'));
  assert.ok(ics.endsWith('END:VCALENDAR'));
});
