import test from 'node:test';
import assert from 'node:assert/strict';
import { INITIAL_SAMPLE_TRIP } from '../data/sampleTrip';
import {
  buildCompanionNotifications,
  checkOpeningHoursIssue,
  computeBudgetSummary,
  computeExpenseSettlements,
  optimizeDayOrder,
} from './tripUtils';

test('detects opening-hours conflict on Viceregal Lodge (starts 09:30, opens 10:00)', () => {
  const lodge = INITIAL_SAMPLE_TRIP.days[1].items[0];
  const issue = checkOpeningHoursIssue(lodge);
  assert.ok(issue && issue.includes('10:00 AM'));
});

test('computes minimum-transfer group expense settlements accurately', () => {
  const { balances, transfers } = computeExpenseSettlements(INITIAL_SAMPLE_TRIP);
  const totalNet = balances.reduce((s, b) => s + b.net, 0);
  assert.ok(Math.abs(totalNet) < 1);
  assert.ok(transfers.length > 0);
});

test('computes budget summary and flags overrun when cap is lowered', () => {
  const summary = computeBudgetSummary({
    ...INITIAL_SAMPLE_TRIP,
    budget: { ...INITIAL_SAMPLE_TRIP.budget, totalInr: 20000 },
  });
  assert.equal(summary.isOverBudget, true);
  assert.ok(summary.overrunPct > 0);
});

test('optimizes multi-stop day route without increasing distance', () => {
  const dayItems = [
    INITIAL_SAMPLE_TRIP.days[0].items[0],
    INITIAL_SAMPLE_TRIP.days[1].items[3],
    INITIAL_SAMPLE_TRIP.days[0].items[1],
    INITIAL_SAMPLE_TRIP.days[0].items[2],
  ];
  const res = optimizeDayOrder(dayItems);
  assert.equal(res.optimized.length, dayItems.length);
  assert.ok(res.afterKm <= res.beforeKm + 0.01);
});

test('generates live notifications for opening-hour issues and pending documents', () => {
  const notes = buildCompanionNotifications(INITIAL_SAMPLE_TRIP, null);
  assert.ok(notes.some((n) => n.sectionId === 'itinerary'));
  assert.ok(notes.some((n) => n.sectionId === 'companion'));
});
