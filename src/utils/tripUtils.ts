import type {
  CompanionNotification,
  ItineraryItem,
  PackingItem,
  TripPlan,
  WeatherForecastData,
} from '../types/trip';

/** Converts HH:MM to minutes past midnight safely. */
export function timeToMinutes(hhmm: string): number {
  const m = /^(\d{1,2}):(\d{2})$/.exec((hhmm || '').trim());
  if (!m) return 0;
  return Number(m[1]) * 60 + Number(m[2]);
}

/** Formats HH:MM into 12-hour readable time (e.g. "9:30 AM"). */
export function formatClock12h(hhmm: string): string {
  const total = timeToMinutes(hhmm);
  const h24 = Math.floor(total / 60) % 24;
  const mins = total % 60;
  const period = h24 >= 12 ? 'PM' : 'AM';
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h12}:${String(mins).padStart(2, '0')} ${period}`;
}

/** Formats currency in Indian Rupee style by default (or chosen target currency). */
export function formatMoney(amountInr: number, currency = 'INR', rateFromInr = 1): string {
  const value = amountInr * rateFromInr;
  try {
    return new Intl.NumberFormat(currency === 'INR' ? 'en-IN' : 'en-US', {
      style: 'currency',
      currency,
      maximumFractionDigits: currency === 'INR' ? 0 : 1,
    }).format(value);
  } catch {
    return `₹${Math.round(amountInr).toLocaleString('en-IN')}`;
  }
}

/** Great-circle distance in kilometers between two lat/lon points. */
export function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

/** Estimates travel duration (minutes) accounting for winding terrain & mode. */
export function estimateTravelMinutes(km: number, mode: 'drive' | 'walk' = 'drive'): number {
  if (km <= 0.1) return 2;
  const roadKm = km * 1.32;
  const speedKmh = mode === 'walk' ? 4.2 : km > 30 ? 36 : 24;
  return Math.max(4, Math.round((roadKm / speedKmh) * 60));
}

/** Computes total distance along an ordered list of stops. */
export function totalRouteKm(items: ItineraryItem[]): number {
  let sum = 0;
  for (let i = 1; i < items.length; i++) {
    sum += haversineKm(items[i - 1].lat, items[i - 1].lon, items[i].lat, items[i].lon);
  }
  return sum;
}

/**
 * Route optimization (Feature 8): nearest-neighbor greedy ordering followed by 2-opt swaps
 * keeping the first stop anchored so morning arrivals remain stable.
 */
export function optimizeDayOrder(items: ItineraryItem[]): {
  optimized: ItineraryItem[];
  beforeKm: number;
  afterKm: number;
  savedKm: number;
} {
  const beforeKm = totalRouteKm(items);
  if (items.length <= 2) {
    return { optimized: items, beforeKm, afterKm: beforeKm, savedKm: 0 };
  }

  const remaining = items.slice(1);
  const ordered: ItineraryItem[] = [items[0]];
  while (remaining.length > 0) {
    const last = ordered[ordered.length - 1];
    let bestIdx = 0;
    let bestDist = Infinity;
    for (let i = 0; i < remaining.length; i++) {
      const d = haversineKm(last.lat, last.lon, remaining[i].lat, remaining[i].lon);
      if (d < bestDist) {
        bestDist = d;
        bestIdx = i;
      }
    }
    ordered.push(remaining.splice(bestIdx, 1)[0]);
  }

  // 2-opt refinement (keep index 0 fixed)
  let improved = true;
  let guard = 0;
  while (improved && guard < 20) {
    improved = false;
    guard++;
    for (let i = 1; i < ordered.length - 1; i++) {
      for (let j = i + 1; j < ordered.length; j++) {
        const candidate = [
          ...ordered.slice(0, i),
          ...ordered.slice(i, j + 1).reverse(),
          ...ordered.slice(j + 1),
        ];
        if (totalRouteKm(candidate) + 0.05 < totalRouteKm(ordered)) {
          ordered.splice(0, ordered.length, ...candidate);
          improved = true;
        }
      }
    }
  }

  const afterKm = totalRouteKm(ordered);
  return {
    optimized: ordered,
    beforeKm,
    afterKm,
    savedKm: Math.max(0, beforeKm - afterKm),
  };
}

/** Opening-hours conflict check (Feature 13). */
export function checkOpeningHoursIssue(item: ItineraryItem): string | null {
  if (!item.openTime || !item.closeTime) return null;
  const start = timeToMinutes(item.startTime);
  const end = timeToMinutes(item.endTime);
  const open = timeToMinutes(item.openTime);
  const close = timeToMinutes(item.closeTime);
  if (close <= open) return null; // 24h or overnight
  if (start < open) {
    return `Starts before opening (${formatClock12h(item.openTime)})`;
  }
  if (end > close) {
    return `Ends after closing (${formatClock12h(item.closeTime)})`;
  }
  return null;
}

export interface SettlementTransfer {
  fromName: string;
  toName: string;
  amountInr: number;
}

/** Greedy minimum-transfer group expense splitter (Feature 17). */
export function computeExpenseSettlements(trip: TripPlan): {
  balances: Array<{ id: string; name: string; paid: number; share: number; net: number }>;
  transfers: SettlementTransfer[];
} {
  const paidMap = new Map<string, number>();
  const shareMap = new Map<string, number>();
  for (const m of trip.travelers) {
    paidMap.set(m.id, 0);
    shareMap.set(m.id, 0);
  }

  for (const ex of trip.expenses) {
    paidMap.set(ex.paidById, (paidMap.get(ex.paidById) ?? 0) + ex.amountInr);
    const participants = ex.splitAmongIds.length > 0 ? ex.splitAmongIds : trip.travelers.map((t) => t.id);
    if (participants.length === 0) continue;
    const each = ex.amountInr / participants.length;
    for (const pid of participants) {
      shareMap.set(pid, (shareMap.get(pid) ?? 0) + each);
    }
  }

  const balances = trip.travelers.map((m) => {
    const paid = paidMap.get(m.id) ?? 0;
    const share = shareMap.get(m.id) ?? 0;
    return { id: m.id, name: m.name, paid, share, net: paid - share };
  });

  const debtors = balances.filter((b) => b.net < -1).map((b) => ({ ...b })).sort((a, b) => a.net - b.net);
  const creditors = balances.filter((b) => b.net > 1).map((b) => ({ ...b })).sort((a, b) => b.net - a.net);

  const transfers: SettlementTransfer[] = [];
  let i = 0;
  let j = 0;
  while (i < debtors.length && j < creditors.length) {
    const owe = Math.abs(debtors[i].net);
    const due = creditors[j].net;
    const amt = Math.min(owe, due);
    if (amt >= 1) {
      transfers.push({
        fromName: debtors[i].name,
        toName: creditors[j].name,
        amountInr: Math.round(amt),
      });
    }
    debtors[i].net += amt;
    creditors[j].net -= amt;
    if (Math.abs(debtors[i].net) < 1) i++;
    if (creditors[j].net < 1) j++;
  }

  return { balances, transfers };
}

/** Computes budget dashboard totals and overrun flags (Features 14, 15, 16). */
export function computeBudgetSummary(trip: TripPlan) {
  const actualByCategory: Record<string, number> = {
    Flights: 0,
    Stays: 0,
    Food: 0,
    Activities: 0,
    Transit: 0,
    Other: 0,
  };
  for (const ex of trip.expenses) {
    actualByCategory[ex.category] = (actualByCategory[ex.category] ?? 0) + ex.amountInr;
  }

  const totalActual = trip.expenses.reduce((s, e) => s + e.amountInr, 0);
  const itineraryPlannedTotal = trip.days.reduce(
    (s, d) => s + d.items.reduce((ds, it) => ds + it.costInr, 0),
    0
  );
  const totalCap = trip.budget.totalInr;
  const remaining = totalCap - totalActual;
  const perTravelerActual = trip.travelers.length > 0 ? totalActual / trip.travelers.length : totalActual;
  const isOverBudget = totalActual > totalCap;
  const overrunPct = totalCap > 0 ? Math.round(((totalActual - totalCap) / totalCap) * 100) : 0;

  const categoryRows = [
    { name: 'Flights / Rail', cap: trip.budget.flightsInr, actual: actualByCategory.Flights },
    { name: 'Stays', cap: trip.budget.staysInr, actual: actualByCategory.Stays },
    { name: 'Food', cap: trip.budget.foodInr, actual: actualByCategory.Food },
    { name: 'Activities', cap: trip.budget.activitiesInr, actual: actualByCategory.Activities },
    { name: 'Local Transit', cap: trip.budget.localTransitInr, actual: actualByCategory.Transit + actualByCategory.Other },
  ];

  const overCategories = categoryRows.filter((r) => r.actual > r.cap && r.cap > 0);

  const dailySpend = trip.days.map((d) => ({
    day: `Day ${d.dayNumber}`,
    city: d.city,
    planned: d.items.reduce((s, it) => s + it.costInr, 0),
    logged: trip.expenses
      .filter((ex) => ex.dayNumber === d.dayNumber)
      .reduce((s, ex) => s + ex.amountInr, 0),
  }));

  return {
    totalActual,
    totalCap,
    remaining,
    perTravelerActual,
    itineraryPlannedTotal,
    isOverBudget,
    overrunPct,
    categoryRows,
    overCategories,
    dailySpend,
  };
}

/** Human-readable WMO weather code label. */
export function describeWeatherCode(code?: number): string {
  if (code === undefined) return 'Unavailable';
  if (code === 0) return 'Clear sky';
  if (code <= 3) return 'Partly cloudy';
  if (code <= 48) return 'Mountain mist / fog';
  if (code <= 57) return 'Light drizzle';
  if (code <= 67) return 'Rain showers';
  if (code <= 77) return 'Snowfall';
  if (code <= 82) return 'Heavy rain showers';
  if (code <= 86) return 'Snow showers';
  return 'Thunderstorm';
}

/** Auto-generates companion notifications based on live trip state (Feature 37). */
export function buildCompanionNotifications(
  trip: TripPlan,
  weather?: WeatherForecastData | null
): CompanionNotification[] {
  const notes: CompanionNotification[] = [];
  const budget = computeBudgetSummary(trip);

  if (budget.isOverBudget) {
    notes.push({
      id: 'nt-budget-total',
      severity: 'alert',
      title: 'Budget cap exceeded',
      detail: `Logged spend is ${formatMoney(budget.totalActual - budget.totalCap)} over your ${formatMoney(budget.totalCap)} limit.`,
      sectionId: 'budget',
    });
  } else if (budget.overCategories.length > 0) {
    notes.push({
      id: 'nt-budget-cat',
      severity: 'warning',
      title: `${budget.overCategories[0].name} over estimate`,
      detail: `Exceeded category estimate by ${formatMoney(budget.overCategories[0].actual - budget.overCategories[0].cap)}. Open Budget to rebalance.`,
      sectionId: 'budget',
    });
  }

  for (const day of trip.days) {
    for (const item of day.items) {
      const issue = checkOpeningHoursIssue(item);
      if (issue) {
        notes.push({
          id: `nt-hr-${item.id}`,
          severity: 'warning',
          title: `Opening hours check · Day ${day.dayNumber}`,
          detail: `${item.title}: ${issue}.`,
          sectionId: 'itinerary',
        });
      }
    }
  }

  const maxPrecip = Math.max(0, ...(weather?.daily?.precipitation_probability_max ?? []));
  const minTemp = weather?.daily?.temperature_2m_min?.length
    ? Math.min(...weather.daily.temperature_2m_min)
    : undefined;

  if (minTemp !== undefined && minTemp <= 3) {
    notes.push({
      id: 'nt-weather-cold',
      severity: 'info',
      title: `Sub-zero / frost alert (${Math.round(minTemp)}°C)`,
      detail: 'Pack thermal base layers and waterproof boots; watch for icy walkways after dusk.',
      sectionId: 'companion',
    });
  }
  if (maxPrecip >= 55) {
    notes.push({
      id: 'nt-weather-rain',
      severity: 'warning',
      title: `High rain/snow probability (${maxPrecip}%)`,
      detail: 'Consider swapping outdoor afternoon walks to indoor heritage cafés or museums.',
      sectionId: 'companion',
    });
  }

  const pendingDocs = trip.checklist.filter((c) => !c.done).length;
  if (pendingDocs > 0) {
    notes.push({
      id: 'nt-docs',
      severity: 'info',
      title: `${pendingDocs} travel document${pendingDocs === 1 ? '' : 's'} pending`,
      detail: 'Finish confirmations and offline downloads before departure.',
      sectionId: 'companion',
    });
  }

  return notes;
}

/** Suggests weather-aware additions for packing list without duplicates (Feature 24). */
export function getWeatherPackingAdditions(
  current: PackingItem[],
  weather?: WeatherForecastData | null
): PackingItem[] {
  const existing = new Set(current.map((p) => p.label.toLowerCase()));
  const additions: PackingItem[] = [];
  const minTemp = weather?.daily?.temperature_2m_min?.length
    ? Math.min(...weather.daily.temperature_2m_min)
    : 5;
  const maxPrecip = Math.max(0, ...(weather?.daily?.precipitation_probability_max ?? [0]));

  if (minTemp <= 4 && !existing.has('hand warmers & woollen socks')) {
    additions.push({
      id: `pk-wx-cold-${Date.now()}`,
      label: 'Hand warmers & woollen socks',
      category: 'Winter Gear',
      reason: `Forecast drops to ${Math.round(minTemp)}°C`,
      packed: false,
    });
  }
  if (maxPrecip >= 45 && !existing.has('compact waterproof shell / umbrella')) {
    additions.push({
      id: `pk-wx-rain-${Date.now() + 1}`,
      label: 'Compact waterproof shell / umbrella',
      category: 'Winter Gear',
      reason: `${maxPrecip}% chance of precipitation`,
      packed: false,
    });
  }
  return additions;
}

/** Converts days count between YYYY-MM-DD dates (inclusive). */
export function countTripDays(startDate: string, endDate: string): number {
  const s = Date.parse(startDate);
  const e = Date.parse(endDate);
  if (Number.isNaN(s) || Number.isNaN(e) || e < s) return 1;
  return Math.max(1, Math.min(21, Math.round((e - s) / 86400000) + 1));
}
