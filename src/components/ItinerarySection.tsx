import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Calendar,
  Clock,
  List,
  Plus,
  RefreshCw,
  Snowflake,
  ThumbsUp,
  Trash2,
} from 'lucide-react';
import type { ActivityCategory, ItineraryItem, TripDay, TripPlan } from '../types/trip';
import {
  checkOpeningHoursIssue,
  estimateTravelMinutes,
  formatClock12h,
  formatMoney,
  haversineKm,
  timeToMinutes,
} from '../utils/tripUtils';

interface ItinerarySectionProps {
  trip: TripPlan;
  snowEnabled: boolean;
  onToggleSnow: () => void;
  onAddItem: (dayNumber: number, item: Omit<ItineraryItem, 'id'>) => void;
  onUpdateItem: (dayNumber: number, item: ItineraryItem) => void;
  onDeleteItem: (dayNumber: number, itemId: string) => void;
  onMoveItem: (dayNumber: number, itemId: string, dir: -1 | 1) => void;
  onVoteItem: (dayNumber: number, itemId: string) => void;
  onReplaceDayItems: (dayNumber: number, items: ItineraryItem[], rationale: string) => void;
}

const GRID_START_HOUR = 8;
const GRID_END_HOUR = 22;
const HOUR_HEIGHT = 64;
const GRID_HEIGHT = (GRID_END_HOUR - GRID_START_HOUR) * HOUR_HEIGHT;

const CATEGORY_STYLE: Record<ActivityCategory, { bg: string; swatch: string }> = {
  Sightseeing: { bg: 'bg-forest', swatch: 'bg-forest' },
  Dining: { bg: 'bg-burgundy', swatch: 'bg-burgundy' },
  Experience: { bg: 'bg-deep-forest', swatch: 'bg-deep-forest' },
  Transit: { bg: 'bg-ink', swatch: 'bg-ink' },
  Stay: { bg: 'bg-forest', swatch: 'bg-forest' },
  'Hidden Gem': { bg: 'bg-deep-forest', swatch: 'bg-deep-forest' },
};

const CATEGORIES: ActivityCategory[] = [
  'Sightseeing',
  'Dining',
  'Experience',
  'Transit',
  'Stay',
  'Hidden Gem',
];

function computeOverlapLayout(items: ItineraryItem[]): Map<string, { col: number; totalCols: number }> {
  const layout = new Map<string, { col: number; totalCols: number }>();
  const sorted = [...items]
    .map((item) => {
      const start = Math.max(GRID_START_HOUR * 60, timeToMinutes(item.startTime));
      const end = Math.min(GRID_END_HOUR * 60, Math.max(start + 45, timeToMinutes(item.endTime)));
      return { id: item.id, start, end };
    })
    .sort((a, b) => a.start - b.start || a.end - b.end);

  const clusters: Array<Array<{ id: string; start: number; end: number; col: number }>> = [];
  for (const entry of sorted) {
    const lastCluster = clusters[clusters.length - 1];
    if (lastCluster && lastCluster.some((e) => entry.start < e.end)) {
      let col = 0;
      while (lastCluster.some((e) => e.col === col && entry.start < e.end)) col++;
      lastCluster.push({ ...entry, col });
    } else {
      clusters.push([{ ...entry, col: 0 }]);
    }
  }
  for (const cluster of clusters) {
    const totalCols = Math.max(1, ...cluster.map((e) => e.col + 1));
    for (const e of cluster) {
      layout.set(e.id, { col: e.col, totalCols });
    }
  }
  return layout;
}

function FrostSprig({ className }: { className: string }) {
  return (
    <svg viewBox="0 0 180 260" fill="none" aria-hidden="true" className={className}>
      <g stroke="currentColor" strokeWidth="0.9" strokeLinecap="round">
        <path d="M10 10 L95 95 M36 36 L68 24 M36 36 L24 68 M66 66 L104 54 M66 66 L54 104" />
        <path d="M4 115 L72 155 M32 132 L46 112 M32 132 L26 156" />
        <path d="M18 205 L90 228 M48 214 L62 194 M48 214 L42 238" />
      </g>
    </svg>
  );
}

/**
 * Section B — Itinerary (replaces TimetableSection, retaining grid & list views + frost edges)
 * Features:
 * 7: Day-wise plan
 * 11: Travel times between consecutive stops
 * 12: Editing (add, edit, delete, reorder items)
 * 13: Opening-hours scheduling conflict checks
 * 40: AI replanning (rain, fatigue, budget, or custom note)
 */
export function ItinerarySection({
  trip,
  snowEnabled,
  onToggleSnow,
  onAddItem,
  onUpdateItem,
  onDeleteItem,
  onMoveItem,
  onVoteItem,
  onReplaceDayItems,
}: ItinerarySectionProps) {
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [selectedDay, setSelectedDay] = useState<number>(trip.days[0]?.dayNumber ?? 1);
  const [editing, setEditing] = useState<{ dayNumber: number; item: ItineraryItem | null } | null>(null);
  const [replanOpen, setReplanOpen] = useState(false);
  const [replanReason, setReplanReason] = useState('Heavy snow/rain expected — switch outdoor walks indoors');
  const [replanning, setReplanning] = useState(false);
  const [replanStatus, setReplanStatus] = useState('');

  useEffect(() => {
    if (!trip.days.some((d) => d.dayNumber === selectedDay)) {
      setSelectedDay(trip.days[0]?.dayNumber ?? 1);
    }
  }, [trip.days, selectedDay]);

  // Form state for add/edit modal
  const [formTitle, setFormTitle] = useState('');
  const [formCat, setFormCat] = useState<ActivityCategory>('Sightseeing');
  const [formStart, setFormStart] = useState('11:00');
  const [formEnd, setFormEnd] = useState('12:30');
  const [formOpen, setFormOpen] = useState('09:00');
  const [formClose, setFormClose] = useState('18:00');
  const [formLoc, setFormLoc] = useState('');
  const [formCost, setFormCost] = useState(500);
  const [formIndoor, setFormIndoor] = useState(true);
  const [formDesc, setFormDesc] = useState('');

  const openEditor = (dayNumber: number, item: ItineraryItem | null) => {
    setEditing({ dayNumber, item });
    if (item) {
      setFormTitle(item.title);
      setFormCat(item.category);
      setFormStart(item.startTime);
      setFormEnd(item.endTime);
      setFormOpen(item.openTime);
      setFormClose(item.closeTime);
      setFormLoc(item.location);
      setFormCost(item.costInr);
      setFormIndoor(item.indoor);
      setFormDesc(item.description);
    } else {
      const refDay = trip.days.find((d) => d.dayNumber === dayNumber);
      setFormTitle('');
      setFormCat('Experience');
      setFormStart('14:00');
      setFormEnd('15:30');
      setFormOpen('09:00');
      setFormClose('19:00');
      setFormLoc(refDay?.city || trip.destinations[0] || '');
      setFormCost(600);
      setFormIndoor(true);
      setFormDesc('');
    }
  };

  const handleSaveEditor = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing || !formTitle.trim()) return;
    const refDay = trip.days.find((d) => d.dayNumber === editing.dayNumber);
    const refCoords = refDay?.items[0] || trip.destinationInfo[0] || { lat: 31.1048, lon: 77.1734 };

    if (editing.item) {
      onUpdateItem(editing.dayNumber, {
        ...editing.item,
        title: formTitle.trim(),
        category: formCat,
        startTime: formStart,
        endTime: formEnd,
        openTime: formOpen,
        closeTime: formClose,
        location: formLoc.trim() || editing.item.location,
        costInr: Math.max(0, Number(formCost) || 0),
        indoor: formIndoor,
        description: formDesc.trim(),
      });
    } else {
      onAddItem(editing.dayNumber, {
        title: formTitle.trim(),
        category: formCat,
        startTime: formStart,
        endTime: formEnd,
        openTime: formOpen,
        closeTime: formClose,
        location: formLoc.trim() || refDay?.city || 'City Center',
        lat: refCoords.lat + (Math.random() - 0.5) * 0.02,
        lon: refCoords.lon + (Math.random() - 0.5) * 0.02,
        costInr: Math.max(0, Number(formCost) || 0),
        indoor: formIndoor,
        description: formDesc.trim() || 'Added manually to your itinerary.',
        travelTip: 'Double-check local hours before heading out.',
        ecoScore: formIndoor ? 'Low Carbon' : 'Moderate',
        votes: [],
      });
    }
    setEditing(null);
  };

  const handleReplan = async () => {
    if (!replanReason.trim()) return;
    setReplanning(true);
    setReplanStatus('');
    try {
      const resp = await fetch('/api/ai/replan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          reason: replanReason.trim(),
          targetDay: selectedDay,
          tripSummary: {
            title: trip.title,
            season: trip.season,
            days: trip.days.map((d) => ({
              dayNumber: d.dayNumber,
              city: d.city,
              items: d.items.map((i) => ({
                title: i.title,
                category: i.category,
                startTime: i.startTime,
                endTime: i.endTime,
                indoor: i.indoor,
                costInr: i.costInr,
              })),
            })),
          },
        }),
      });
      const data = (await resp.json()) as {
        rationale?: string;
        targetDay?: number;
        items?: Array<Omit<ItineraryItem, 'id' | 'ecoScore'>>;
        error?: string;
      };
      if (!resp.ok || !data.items) {
        setReplanStatus(data.error || 'Could not replan right now.');
        return;
      }
      const nextItems: ItineraryItem[] = data.items.map((it, idx) => ({
        ...it,
        id: `rp-${data.targetDay || selectedDay}-${idx}-${Date.now()}`,
        ecoScore: it.indoor ? 'Low Carbon' : 'Moderate',
        votes: [],
      }));
      onReplaceDayItems(data.targetDay || selectedDay, nextItems, data.rationale || 'Day updated.');
      setReplanStatus(`Replanned Day ${data.targetDay || selectedDay}: ${data.rationale}`);
      setReplanOpen(false);
    } catch {
      setReplanStatus('Network error contacting the AI replanner.');
    } finally {
      setReplanning(false);
    }
  };

  const hoursIssuesCount = useMemo(
    () =>
      trip.days.reduce(
        (sum, d) => sum + d.items.filter((it) => Boolean(checkOpeningHoursIssue(it))).length,
        0
      ),
    [trip.days]
  );

  const hourMarks = Array.from(
    { length: GRID_END_HOUR - GRID_START_HOUR + 1 },
    (_, i) => GRID_START_HOUR + i
  );

  const activeMobileDay: TripDay | undefined =
    trip.days.find((d) => d.dayNumber === selectedDay) ?? trip.days[0];

  return (
    <section
      id="itinerary"
      aria-labelledby="itinerary-heading"
      className="relative overflow-x-clip py-20 text-ink lg:py-24"
    >
      {/* Quiet winter layer: delicate frost sprigs at outer edges only */}
      <div
        aria-hidden="true"
        className="winter-parallax-layer pointer-events-none absolute inset-0 overflow-hidden"
      >
        <FrostSprig className="absolute top-6 -left-6 h-72 w-48 text-forest/15" />
        <FrostSprig className="absolute top-12 -right-6 h-72 w-48 -scale-x-100 text-forest/15" />
      </div>

      <div className="relative z-10 mx-auto max-w-7xl px-6 lg:px-10">
        {/* Header */}
        <div className="reveal-section flex flex-col justify-between gap-6 border-b border-ink/15 pb-8 lg:flex-row lg:items-end">
          <div className="max-w-2xl">
            <p className="font-sans text-xs font-semibold text-forest">
              Day-Wise Schedule · Travel Times &amp; Hours Check
            </p>
            <h2
              id="itinerary-heading"
              className="mt-2 font-display text-3xl font-normal text-ink sm:text-5xl"
            >
              {trip.title}
            </h2>
            <p className="mt-2 font-serif text-sm text-ink/75">{trip.summary}</p>
          </div>

          <div className="flex flex-wrap items-center gap-3 font-sans text-xs text-ink/80">
            {hoursIssuesCount > 0 && (
              <span className="inline-flex items-center gap-1.5 font-medium text-burgundy">
                <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                {hoursIssuesCount} opening-hour {hoursIssuesCount === 1 ? 'warning' : 'warnings'}
              </span>
            )}
            <button
              type="button"
              onClick={onToggleSnow}
              aria-pressed={snowEnabled}
              className="inline-flex cursor-pointer items-center gap-1.5 font-medium text-forest hover:text-burgundy whitespace-nowrap"
            >
              <Snowflake className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{snowEnabled ? 'Snow On' : 'Snow Off'}</span>
            </button>
          </div>
        </div>

        {/* Toolbar */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => openEditor(selectedDay, null)}
              className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-sm bg-burgundy px-4 font-sans text-xs font-medium text-ivory hover:bg-burgundy/90 whitespace-nowrap"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Add Activity</span>
            </button>

            <button
              type="button"
              onClick={() => setReplanOpen((p) => !p)}
              className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-sm border border-forest bg-ivory px-4 font-sans text-xs font-medium text-forest transition-colors hover:bg-forest hover:text-ivory whitespace-nowrap"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>AI Replan Day {selectedDay}</span>
            </button>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden items-center gap-1 rounded-sm border border-ink/18 bg-ivory p-1 lg:flex">
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                aria-pressed={viewMode === 'grid'}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-sm px-2.5 py-1.5 font-sans text-xs font-medium whitespace-nowrap ${
                  viewMode === 'grid' ? 'bg-forest text-ivory' : 'text-ink/75 hover:text-ink'
                }`}
              >
                <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Day Grid</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('list')}
                aria-pressed={viewMode === 'list'}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-sm px-2.5 py-1.5 font-sans text-xs font-medium whitespace-nowrap ${
                  viewMode === 'list' ? 'bg-forest text-ivory' : 'text-ink/75 hover:text-ink'
                }`}
              >
                <List className="h-3.5 w-3.5" aria-hidden="true" />
                <span>List View</span>
              </button>
            </div>
          </div>
        </div>

        {/* AI Replan Drawer Inline */}
        {replanOpen && (
          <div className="matte-card mt-4 rounded-sm border-t-2 border-t-gold p-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
              <div className="flex-1">
                <label htmlFor="replan-reason" className="block font-sans text-xs font-semibold text-forest">
                  Why replan Day {selectedDay}?
                </label>
                <input
                  id="replan-reason"
                  type="text"
                  value={replanReason}
                  onChange={(e) => setReplanReason(e.target.value)}
                  className="mt-1.5 h-10 w-full rounded-sm border border-ink/25 bg-ivory px-3 font-sans text-sm text-ink focus:border-forest focus:outline-none"
                />
              </div>
              <button
                type="button"
                disabled={replanning}
                onClick={handleReplan}
                className="h-10 cursor-pointer rounded-sm bg-forest px-5 font-sans text-xs font-medium text-ivory hover:bg-deep-forest disabled:opacity-60 whitespace-nowrap"
              >
                {replanning ? 'Replanning...' : 'Apply AI Replan'}
              </button>
            </div>
          </div>
        )}

        {replanStatus && (
          <p className="mt-4 rounded-sm border border-gold/60 bg-gold/10 px-4 py-2.5 font-sans text-xs text-ink">
            {replanStatus}
          </p>
        )}

        {/* DESKTOP GRID VIEW */}
        {viewMode === 'grid' && (
          <div className="mt-7 hidden rounded-sm border border-ink/18 bg-ivory lg:block">
            <div
              className="sticky top-16 z-30 grid rounded-t-sm border-b border-gold/45 bg-forest text-ivory"
              style={{
                gridTemplateColumns: `68px repeat(${trip.days.length}, minmax(0, 1fr))`,
              }}
            >
              <div className="py-3.5 text-center font-sans text-xs font-medium text-ivory/85">
                Time
              </div>
              {trip.days.map((d) => {
                const isActive = selectedDay === d.dayNumber;
                return (
                  <button
                    key={d.dayNumber}
                    type="button"
                    onClick={() => setSelectedDay(d.dayNumber)}
                    className={`cursor-pointer border-l border-ivory/15 px-3.5 py-3 text-left transition-colors ${
                      isActive ? 'bg-deep-forest' : 'hover:bg-deep-forest/50'
                    }`}
                  >
                    <p className="font-display text-lg font-normal text-ivory">
                      Day {d.dayNumber} · {d.city}
                    </p>
                    <p className="font-sans text-[11px] tabular-nums text-ivory/80">
                      {d.date} · {d.items.length} stops
                    </p>
                  </button>
                );
              })}
            </div>

            <div
              className="relative grid"
              style={{
                gridTemplateColumns: `68px repeat(${trip.days.length}, minmax(0, 1fr))`,
                minHeight: `${GRID_HEIGHT}px`,
              }}
            >
              <div className="relative border-r border-ink/12">
                {hourMarks.slice(0, -1).map((h, i) => (
                  <div
                    key={h}
                    className="absolute right-2 font-sans text-[11px] tabular-nums text-ink/60"
                    style={{ top: `${i * HOUR_HEIGHT + 6}px` }}
                  >
                    {String(h).padStart(2, '0')}:00
                  </div>
                ))}
              </div>

              {trip.days.map((day) => (
                <div
                  key={day.dayNumber}
                  className="relative border-l border-ink/12 first:border-l-0"
                  style={{ minHeight: `${GRID_HEIGHT}px` }}
                >
                  {hourMarks.slice(1).map((h, i) => (
                    <div
                      key={h}
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-0 border-t border-ink/10"
                      style={{ top: `${(i + 1) * HOUR_HEIGHT}px` }}
                    />
                  ))}

                  {(() => {
                    const overlap = computeOverlapLayout(day.items);
                    return day.items.map((item) => {
                      const startMin = Math.max(GRID_START_HOUR * 60, timeToMinutes(item.startTime));
                      const endMin = Math.min(GRID_END_HOUR * 60, Math.max(startMin + 45, timeToMinutes(item.endTime)));
                      const topPx = ((startMin - GRID_START_HOUR * 60) / 60) * HOUR_HEIGHT + 2;
                      const heightPx = Math.max(66, ((endMin - startMin) / 60) * HOUR_HEIGHT - 4);
                      const hoursWarn = checkOpeningHoursIssue(item);
                      const style = CATEGORY_STYLE[item.category];
                      const slot = overlap.get(item.id) ?? { col: 0, totalCols: 1 };
                      const widthPct = 100 / slot.totalCols;
                      const leftPct = slot.col * widthPct;

                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => openEditor(day.dayNumber, item)}
                          style={{
                            top: `${topPx}px`,
                            minHeight: `${heightPx}px`,
                            left: `calc(${leftPct}% + 4px)`,
                            width: `calc(${widthPct}% - 8px)`,
                          }}
                          className={`session-block absolute z-20 flex cursor-pointer flex-col justify-between rounded-sm border px-2.5 py-2 text-left text-ivory hover:z-30 ${style.bg} ${
                            hoursWarn ? 'border-gold outline-1 outline-gold' : 'border-ivory/20'
                          }`}
                        >
                          <div>
                            <div className="flex items-center justify-between gap-1 font-sans text-[10px] tabular-nums text-ivory/85">
                              <span>{item.startTime}–{item.endTime}</span>
                              <span>{formatMoney(item.costInr)}</span>
                            </div>
                            <p className="mt-0.5 line-clamp-2 font-sans text-xs font-semibold leading-snug text-ivory">
                              {item.title}
                            </p>
                          </div>
                          <div className="mt-1 flex items-center justify-between gap-1 font-sans text-[10px] text-ivory/80">
                            <span className="truncate">{item.category}</span>
                            {hoursWarn && (
                              <AlertTriangle className="h-3 w-3 shrink-0 text-gold" aria-label={hoursWarn} />
                            )}
                          </div>
                        </button>
                      );
                    });
                  })()}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* DESKTOP LIST VIEW (or always visible below tabs on mobile) */}
        <div className={viewMode === 'list' ? 'mt-7 block' : 'mt-7 block lg:hidden'}>
          <div className="mb-5 flex gap-1 overflow-x-auto rounded-sm border border-ink/18 bg-ivory p-1">
            {trip.days.map((d) => {
              const active = d.dayNumber === selectedDay;
              return (
                <button
                  key={d.dayNumber}
                  type="button"
                  onClick={() => setSelectedDay(d.dayNumber)}
                  className={`cursor-pointer rounded-sm px-3.5 py-2 font-sans text-xs font-medium whitespace-nowrap shrink-0 ${
                    active ? 'bg-forest text-ivory' : 'text-ink/75 hover:text-ink'
                  }`}
                >
                  Day {d.dayNumber} · {d.city}
                </button>
              );
            })}
          </div>

          {(viewMode === 'list' ? trip.days : activeMobileDay ? [activeMobileDay] : []).map((day) => (
            <div key={day.dayNumber} className="matte-card mb-6 overflow-hidden rounded-sm">
              <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-gold/40 bg-forest px-5 py-3.5 text-ivory">
                <h3 className="font-display text-xl font-normal">
                  Day {day.dayNumber}: {day.city} — {day.theme}
                </h3>
                <span className="font-sans text-xs tabular-nums text-ivory/80">{day.date}</span>
              </div>

              <div className="divide-y divide-ink/12">
                {day.items.map((item, idx) => {
                  const prev = idx > 0 ? day.items[idx - 1] : null;
                  const legKm = prev ? haversineKm(prev.lat, prev.lon, item.lat, item.lon) : 0;
                  const legMins = prev ? estimateTravelMinutes(legKm, legKm < 2.2 ? 'walk' : 'drive') : 0;
                  const warn = checkOpeningHoursIssue(item);
                  const voteCount = item.votes?.length ?? 0;

                  return (
                    <div key={item.id} className="px-5 py-4">
                      {prev && (
                        <p className="mb-2 flex items-center gap-1.5 font-sans text-[11px] tabular-nums text-forest">
                          <Clock className="h-3 w-3" aria-hidden="true" />
                          <span>
                            Travel from previous: ~{legMins} min ({legKm.toFixed(1)} km{' '}
                            {legKm < 2.2 ? 'walk' : 'drive'})
                          </span>
                        </p>
                      )}
                      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2 font-sans text-xs tabular-nums text-ink/70">
                            <span className="font-semibold text-forest">
                              {formatClock12h(item.startTime)} – {formatClock12h(item.endTime)}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>{item.category}</span>
                            <span aria-hidden="true">·</span>
                            <span>Hours {item.openTime}–{item.closeTime}</span>
                            <span aria-hidden="true">·</span>
                            <span className="font-medium text-burgundy">{formatMoney(item.costInr)}</span>
                          </div>
                          <h4 className="mt-1 font-display text-xl font-normal text-ink">{item.title}</h4>
                          <p className="mt-0.5 font-serif text-sm text-ink/80">{item.description}</p>
                          <p className="mt-1 font-sans text-xs text-ink/65">
                            {item.location} · {item.indoor ? 'Indoor' : 'Outdoor'} · {item.ecoScore}
                          </p>
                          {warn && (
                            <p className="mt-1.5 inline-flex items-center gap-1.5 font-sans text-xs font-medium text-burgundy">
                              <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                              {warn}
                            </p>
                          )}
                        </div>

                        <div className="flex shrink-0 items-center gap-1">
                          <button
                            type="button"
                            onClick={() => onVoteItem(day.dayNumber, item.id)}
                            aria-label={`Upvote ${item.title}`}
                            className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-sm border border-ink/20 px-2 font-sans text-xs tabular-nums text-ink/80 hover:border-gold hover:text-forest"
                          >
                            <ThumbsUp className="h-3 w-3" aria-hidden="true" />
                            <span>{voteCount}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onMoveItem(day.dayNumber, item.id, -1)}
                            disabled={idx === 0}
                            aria-label="Move earlier"
                            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-sm border border-ink/15 text-ink/70 hover:text-forest disabled:opacity-35"
                          >
                            <ArrowUp className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onMoveItem(day.dayNumber, item.id, 1)}
                            disabled={idx === day.items.length - 1}
                            aria-label="Move later"
                            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-sm border border-ink/15 text-ink/70 hover:text-forest disabled:opacity-35"
                          >
                            <ArrowDown className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditor(day.dayNumber, item)}
                            className="h-8 cursor-pointer rounded-sm border border-forest/40 px-2.5 font-sans text-xs font-medium text-forest hover:bg-forest hover:text-ivory"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteItem(day.dayNumber, item.id)}
                            aria-label={`Delete ${item.title}`}
                            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-sm text-ink/60 hover:bg-burgundy/10 hover:text-burgundy"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Add / Edit Item Modal */}
      {editing && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-night/70 p-4"
          role="dialog"
          aria-modal="true"
          aria-label={editing.item ? 'Edit activity' : 'Add activity'}
          onClick={() => setEditing(null)}
        >
          <form
            onSubmit={handleSaveEditor}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-sm border border-gold/55 bg-ivory p-6 text-ink"
          >
            <h3 className="font-display text-2xl font-normal text-ink">
              {editing.item ? 'Edit Activity' : `Add Activity · Day ${editing.dayNumber}`}
            </h3>

            <div className="mt-4 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label htmlFor="ed-title" className="block font-sans text-xs font-medium text-ink/80">Title</label>
                <input
                  id="ed-title"
                  required
                  type="text"
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  className="mt-1 h-10 w-full rounded-sm border border-ink/25 bg-ivory px-3 font-sans text-sm text-ink focus:border-forest focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="ed-cat" className="block font-sans text-xs font-medium text-ink/80">Category</label>
                <select
                  id="ed-cat"
                  value={formCat}
                  onChange={(e) => setFormCat(e.target.value as ActivityCategory)}
                  className="mt-1 h-10 w-full rounded-sm border border-ink/25 bg-ivory px-3 font-sans text-xs text-ink"
                >
                  {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>

              <div>
                <label htmlFor="ed-cost" className="block font-sans text-xs font-medium text-ink/80">Cost (INR)</label>
                <input
                  id="ed-cost"
                  type="number"
                  min={0}
                  value={formCost}
                  onChange={(e) => setFormCost(Number(e.target.value))}
                  className="mt-1 h-10 w-full rounded-sm border border-ink/25 bg-ivory px-3 font-sans text-sm tabular-nums text-ink"
                />
              </div>

              <div>
                <label htmlFor="ed-start" className="block font-sans text-xs font-medium text-ink/80">Start Time</label>
                <input
                  id="ed-start"
                  type="time"
                  value={formStart}
                  onChange={(e) => setFormStart(e.target.value)}
                  className="mt-1 h-10 w-full rounded-sm border border-ink/25 bg-ivory px-3 font-sans text-xs tabular-nums text-ink"
                />
              </div>

              <div>
                <label htmlFor="ed-end" className="block font-sans text-xs font-medium text-ink/80">End Time</label>
                <input
                  id="ed-end"
                  type="time"
                  value={formEnd}
                  onChange={(e) => setFormEnd(e.target.value)}
                  className="mt-1 h-10 w-full rounded-sm border border-ink/25 bg-ivory px-3 font-sans text-xs tabular-nums text-ink"
                />
              </div>

              <div>
                <label htmlFor="ed-open" className="block font-sans text-xs font-medium text-ink/80">Venue Opens</label>
                <input
                  id="ed-open"
                  type="time"
                  value={formOpen}
                  onChange={(e) => setFormOpen(e.target.value)}
                  className="mt-1 h-10 w-full rounded-sm border border-ink/25 bg-ivory px-3 font-sans text-xs tabular-nums text-ink"
                />
              </div>

              <div>
                <label htmlFor="ed-close" className="block font-sans text-xs font-medium text-ink/80">Venue Closes</label>
                <input
                  id="ed-close"
                  type="time"
                  value={formClose}
                  onChange={(e) => setFormClose(e.target.value)}
                  className="mt-1 h-10 w-full rounded-sm border border-ink/25 bg-ivory px-3 font-sans text-xs tabular-nums text-ink"
                />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="ed-loc" className="block font-sans text-xs font-medium text-ink/80">Location</label>
                <input
                  id="ed-loc"
                  type="text"
                  value={formLoc}
                  onChange={(e) => setFormLoc(e.target.value)}
                  className="mt-1 h-10 w-full rounded-sm border border-ink/25 bg-ivory px-3 font-sans text-sm text-ink"
                />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="ed-desc" className="block font-sans text-xs font-medium text-ink/80">Notes</label>
                <textarea
                  id="ed-desc"
                  rows={2}
                  value={formDesc}
                  onChange={(e) => setFormDesc(e.target.value)}
                  className="mt-1 w-full rounded-sm border border-ink/25 bg-ivory p-2.5 font-serif text-sm text-ink"
                />
              </div>

              <label className="flex items-center gap-2 font-sans text-xs text-ink/80 sm:col-span-2">
                <input
                  type="checkbox"
                  checked={formIndoor}
                  onChange={(e) => setFormIndoor(e.target.checked)}
                />
                Indoor / weather-sheltered activity
              </label>
            </div>

            <div className="mt-5 flex items-center justify-between gap-3 border-t border-ink/12 pt-4">
              {editing.item ? (
                <button
                  type="button"
                  onClick={() => {
                    onDeleteItem(editing.dayNumber, editing.item!.id);
                    setEditing(null);
                  }}
                  className="cursor-pointer font-sans text-xs font-medium text-burgundy hover:underline"
                >
                  Delete
                </button>
              ) : (
                <span />
              )}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setEditing(null)}
                  className="cursor-pointer rounded-sm border border-ink/25 px-4 py-2 font-sans text-xs font-medium text-ink/80"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="cursor-pointer rounded-sm bg-burgundy px-5 py-2 font-sans text-xs font-medium text-ivory hover:bg-burgundy/90"
                >
                  Save Changes
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </section>
  );
}
