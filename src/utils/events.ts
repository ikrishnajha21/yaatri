import type { WinterEventItem } from '../data/campusData';

export interface SplitWinterEvents {
  upcoming: WinterEventItem[];
  past: WinterEventItem[];
}

/**
 * Splits winter events into Upcoming vs Past relative to a reference date (defaults to today).
 * Compares YYYY-MM-DD calendar strings so timezone offsets never misclassify same-day events.
 */
export function splitEventsByDate(
  events: readonly WinterEventItem[],
  referenceDate: Date = new Date()
): SplitWinterEvents {
  const year = referenceDate.getFullYear();
  const month = String(referenceDate.getMonth() + 1).padStart(2, '0');
  const day = String(referenceDate.getDate()).padStart(2, '0');
  const todayIso = `${year}-${month}-${day}`;

  const upcoming: WinterEventItem[] = [];
  const past: WinterEventItem[] = [];

  for (const evt of events) {
    const compareDate = evt.endDate ?? evt.startDate;
    if (compareDate < todayIso) {
      past.push(evt);
    } else {
      upcoming.push(evt);
    }
  }

  upcoming.sort((a, b) => a.startDate.localeCompare(b.startDate));
  past.sort((a, b) => b.startDate.localeCompare(a.startDate));

  return { upcoming, past };
}

export function formatAdventNumber(isoDate: string): string {
  const parts = isoDate.split('-');
  return parts[2] ?? '01';
}

export function formatMonthShort(isoDate: string): string {
  const monthIdx = Number(isoDate.split('-')[1] ?? '1') - 1;
  const labels = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
  return labels[monthIdx] ?? 'DEC';
}
