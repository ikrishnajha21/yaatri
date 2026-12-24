import test from 'node:test';
import assert from 'node:assert/strict';
import { WINTER_EVENTS } from '../data/campusData';
import { formatAdventNumber, formatMonthShort, splitEventsByDate } from './events';

test('splitEventsByDate separates Dec 2026 past events from Jan 2027 upcoming exams on 2026-12-23', () => {
  const ref = new Date(2026, 11, 23); // Dec 23, 2026
  const { upcoming, past } = splitEventsByDate(WINTER_EVENTS, ref);

  assert.equal(upcoming.length, 1);
  assert.equal(upcoming[0].id, 'evt-exams');
  assert.equal(past.length, 3);
  assert.deepEqual(
    past.map((e) => e.id),
    ['evt-showcase', 'evt-finals-workshop', 'evt-lighting']
  );
});

test('splitEventsByDate treats multi-day event as upcoming until after its endDate', () => {
  const duringExams = new Date(2027, 0, 10); // Jan 10, 2027
  const { upcoming, past } = splitEventsByDate(WINTER_EVENTS, duringExams);
  assert.equal(upcoming.length, 1);
  assert.equal(upcoming[0].id, 'evt-exams');
  assert.equal(past.length, 3);

  const afterExams = new Date(2027, 0, 13); // Jan 13, 2027
  const after = splitEventsByDate(WINTER_EVENTS, afterExams);
  assert.equal(after.upcoming.length, 0);
  assert.equal(after.past.length, 4);
});

test('formatAdventNumber and formatMonthShort parse ISO dates accurately', () => {
  assert.equal(formatAdventNumber('2026-12-18'), '18');
  assert.equal(formatMonthShort('2026-12-18'), 'DEC');
  assert.equal(formatAdventNumber('2027-01-06'), '06');
  assert.equal(formatMonthShort('2027-01-06'), 'JAN');
});
