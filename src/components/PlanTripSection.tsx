import { useEffect, useState } from 'react';
import { Calendar, Plus, RotateCcw, Sparkles, Trash2 } from 'lucide-react';
import { DEFAULT_INTEREST_OPTIONS, SEASON_PRESETS } from '../data/sampleTrip';
import type { Season, TravelPace, TravelStyle, TripPlan } from '../types/trip';
import { countTripDays, formatMoney } from '../utils/tripUtils';

interface PlanTripSectionProps {
  trip: TripPlan;
  onTripGenerated: (trip: TripPlan) => void;
  onResetSample: () => void;
  onJumpToItinerary: () => void;
}

const TRAVEL_STYLES: TravelStyle[] = [
  'Festive Christmas',
  'Snow & Mountains',
  'Heritage & Culture',
  'Food & Markets',
  'Eco & Slow Travel',
];

const PACES: TravelPace[] = ['Relaxed', 'Balanced', 'Packed'];

/**
 * Section A — Plan Trip (replaces QuickFinderBar / class search)
 * Features:
 * 1: AI trip generator (calls /api/ai/plan-trip via server-side Gemini Interactions API)
 * 4: Personalised recommendations (style, pace, interests, dietary)
 * 10: Multi-destination planner (add, remove, reorder stops)
 * 29: Travel dates (start/end date pickers + auto day count)
 * 31: Seasons (Winter/Spring/Monsoon/Autumn presets)
 */
export function PlanTripSection({
  trip,
  onTripGenerated,
  onResetSample,
  onJumpToItinerary,
}: PlanTripSectionProps) {
  const [destinations, setDestinations] = useState<string[]>(trip.destinations);
  const [newStop, setNewStop] = useState('');
  const [originCity, setOriginCity] = useState(trip.originCity);
  const [startDate, setStartDate] = useState(trip.startDate);
  const [endDate, setEndDate] = useState(trip.endDate);
  const [season, setSeason] = useState<Season>(trip.season);
  const [pace, setPace] = useState<TravelPace>(trip.pace);
  const [style, setStyle] = useState<TravelStyle>(trip.style);
  const [travelersCount, setTravelersCount] = useState(trip.travelers.length);
  const [budgetInr, setBudgetInr] = useState(trip.budget.totalInr);
  const [interests, setInterests] = useState<string[]>(trip.interests);
  const [dietary, setDietary] = useState(trip.dietary);

  const [generating, setGenerating] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [statusMsg, setStatusMsg] = useState('');

  const dayCount = countTripDays(startDate, endDate);

  const destKey = trip.destinations.join('|');
  useEffect(() => {
    setDestinations(trip.destinations);
    setOriginCity(trip.originCity);
    setStartDate(trip.startDate);
    setEndDate(trip.endDate);
    setSeason(trip.season);
    setPace(trip.pace);
    setStyle(trip.style);
    setTravelersCount(Math.max(1, trip.travelers.length));
    setBudgetInr(trip.budget.totalInr);
    setInterests(trip.interests);
    setDietary(trip.dietary);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [trip.id, destKey]);

  const addDestination = () => {
    const clean = newStop.trim();
    if (!clean) return;
    if (destinations.length >= 6) {
      setErrorMsg('Up to 6 destinations supported in one multi-city trip.');
      return;
    }
    if (!destinations.some((d) => d.toLowerCase() === clean.toLowerCase())) {
      setDestinations((prev) => [...prev, clean]);
    }
    setNewStop('');
    setErrorMsg('');
  };

  const removeDestination = (idx: number) => {
    if (destinations.length <= 1) return;
    setDestinations((prev) => prev.filter((_, i) => i !== idx));
  };

  const moveStop = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= destinations.length) return;
    setDestinations((prev) => {
      const next = [...prev];
      const [item] = next.splice(idx, 1);
      next.splice(target, 0, item);
      return next;
    });
  };

  const toggleInterest = (label: string) => {
    setInterests((prev) =>
      prev.includes(label) ? prev.filter((x) => x !== label) : [...prev, label]
    );
  };

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (destinations.length === 0) {
      setErrorMsg('Add at least one destination to plan your trip.');
      return;
    }
    if (Date.parse(endDate) < Date.parse(startDate)) {
      setErrorMsg('End date must be on or after the start date.');
      return;
    }
    setErrorMsg('');
    setStatusMsg('');
    setGenerating(true);

    try {
      const resp = await fetch('/api/ai/plan-trip', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          destinations,
          originCity: originCity.trim() || 'New Delhi',
          startDate,
          endDate,
          travelers: travelersCount,
          budgetInr,
          season,
          pace,
          style,
          interests,
          dietary,
        }),
      });
      const data = (await resp.json()) as {
        trip?: {
          title: string;
          summary: string;
          destinationInfo: TripPlan['destinationInfo'];
          days: Array<{
            dayNumber: number;
            date: string;
            city: string;
            theme: string;
            items: Array<{
              title: string;
              category: TripPlan['days'][number]['items'][number]['category'];
              startTime: string;
              endTime: string;
              openTime: string;
              closeTime: string;
              location: string;
              lat: number;
              lon: number;
              costInr: number;
              indoor: boolean;
              description: string;
              travelTip: string;
              ecoScore: TripPlan['days'][number]['items'][number]['ecoScore'];
            }>;
          }>;
          budgetEstimates: {
            flightsInr: number;
            staysInr: number;
            foodInr: number;
            activitiesInr: number;
            localTransitInr: number;
          };
          packingSuggestions: Array<{
            label: string;
            category: TripPlan['packingList'][number]['category'];
            reason: string;
          }>;
          ecoTips: string[];
          weatherNote: string;
        };
        error?: string;
      };

      if (!resp.ok || !data.trip) {
        setErrorMsg(data.error || 'Could not generate your trip right now.');
        return;
      }

      const raw = data.trip;
      const memberList = Array.from({ length: travelersCount }, (_, i) => ({
        id: `tr-${i + 1}`,
        name: trip.travelers[i]?.name || `Traveler ${i + 1}`,
        role: i === 0 ? ('Organizer' as const) : ('Member' as const),
      }));

      const nextTrip: TripPlan = {
        id: `yaatri-ai-${Date.now()}`,
        title: raw.title,
        summary: raw.summary,
        originCity: originCity.trim() || 'New Delhi',
        destinations: [...destinations],
        destinationInfo: raw.destinationInfo,
        startDate,
        endDate,
        season,
        pace,
        style,
        interests,
        dietary,
        days: raw.days.map((d) => ({
          ...d,
          items: d.items.map((it, idx) => ({
            ...it,
            id: `ai-${d.dayNumber}-${idx}-${Date.now()}`,
            votes: [],
          })),
        })),
        budget: {
          totalInr: budgetInr,
          ...raw.budgetEstimates,
        },
        travelers: memberList,
        expenses: [
          {
            id: `ex-ai-1-${Date.now()}`,
            title: 'Estimated Flights / Rail Pool',
            category: 'Flights',
            amountInr: Math.round(raw.budgetEstimates.flightsInr),
            paidById: memberList[0].id,
            splitAmongIds: memberList.map((m) => m.id),
            dayNumber: 1,
          },
          {
            id: `ex-ai-2-${Date.now()}`,
            title: 'Estimated Accommodation',
            category: 'Stays',
            amountInr: Math.round(raw.budgetEstimates.staysInr),
            paidById: memberList[0].id,
            splitAmongIds: memberList.map((m) => m.id),
            dayNumber: 1,
          },
        ],
        packingList: raw.packingSuggestions.map((p, idx) => ({
          id: `pk-ai-${idx}-${Date.now()}`,
          ...p,
          packed: false,
        })),
        checklist: trip.checklist,
        wishlist: trip.wishlist,
        ecoTips: raw.ecoTips,
        weatherNote: raw.weatherNote,
        source: 'ai',
      };

      onTripGenerated(nextTrip);
      setStatusMsg(`Generated "${nextTrip.title}" across ${nextTrip.days.length} days. All sections updated.`);
      onJumpToItinerary();
    } catch {
      setErrorMsg('Network error reaching the AI planner server.');
    } finally {
      setGenerating(false);
    }
  };

  return (
    <section
      id="plan"
      aria-labelledby="plan-heading"
      className="relative mx-auto max-w-6xl px-4 pt-12 sm:px-6 lg:px-8"
    >
      <form
        onSubmit={handleGenerate}
        aria-label="AI Trip Planner"
        className="rounded-sm border border-ink/15 border-t-2 border-t-gold bg-ivory p-6 sm:p-8"
      >
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-ink/12 pb-5">
          <div>
            <p className="font-sans text-xs font-semibold text-forest">
              PS 02: Elves&apos; Vacation · Connected AI Planner
            </p>
            <h2
              id="plan-heading"
              className="mt-1 font-display text-3xl font-normal text-ink sm:text-4xl"
            >
              Plan Your Winter Journey
            </h2>
          </div>
          <div className="flex items-center gap-3 font-sans text-xs text-ink/75">
            <span className="tabular-nums">
              {dayCount} {dayCount === 1 ? 'day' : 'days'} · {destinations.length}{' '}
              {destinations.length === 1 ? 'stop' : 'stops'} · Default INR
            </span>
            <button
              type="button"
              onClick={onResetSample}
              className="inline-flex cursor-pointer items-center gap-1 font-medium text-forest hover:text-burgundy whitespace-nowrap"
            >
              <RotateCcw className="h-3 w-3" aria-hidden="true" />
              <span>Sample Trip</span>
            </button>
          </div>
        </div>

        {/* Row 1: Multi-destination planner (Feature 10) */}
        <div className="mb-5">
          <label htmlFor="add-stop-input" className="block font-sans text-xs font-semibold text-ink">
            Multi-Destination Route
          </label>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            {destinations.map((dest, idx) => (
              <div
                key={`${dest}-${idx}`}
                className="inline-flex items-center gap-1.5 rounded-sm border border-forest/35 bg-forest/8 px-3 py-1.5 font-sans text-xs font-medium text-ink"
              >
                <span className="tabular-nums text-forest">{idx + 1}.</span>
                <span>{dest}</span>
                {idx > 0 && (
                  <button
                    type="button"
                    onClick={() => moveStop(idx, -1)}
                    aria-label={`Move ${dest} earlier`}
                    className="cursor-pointer px-0.5 text-ink/60 hover:text-forest"
                  >
                    ↑
                  </button>
                )}
                {idx < destinations.length - 1 && (
                  <button
                    type="button"
                    onClick={() => moveStop(idx, 1)}
                    aria-label={`Move ${dest} later`}
                    className="cursor-pointer px-0.5 text-ink/60 hover:text-forest"
                  >
                    ↓
                  </button>
                )}
                {destinations.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeDestination(idx)}
                    aria-label={`Remove ${dest}`}
                    className="ml-0.5 cursor-pointer text-ink/55 hover:text-burgundy"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                )}
              </div>
            ))}
          </div>
          <div className="mt-2.5 flex flex-col gap-2 sm:flex-row">
            <input
              id="add-stop-input"
              type="text"
              value={newStop}
              onChange={(e) => setNewStop(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  addDestination();
                }
              }}
              placeholder="Add another city (e.g., Dharamshala, Darjeeling, Kyoto)..."
              className="h-10 flex-1 rounded-sm border border-ink/25 bg-ivory px-3.5 font-sans text-sm text-ink placeholder:text-ink/50 focus:border-forest focus:outline-none"
            />
            <button
              type="button"
              onClick={addDestination}
              className="inline-flex h-10 cursor-pointer items-center justify-center gap-1.5 rounded-sm border border-forest bg-ivory px-4 font-sans text-xs font-medium text-forest transition-colors hover:bg-forest hover:text-ivory whitespace-nowrap"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Add Stop</span>
            </button>
          </div>
        </div>

        {/* Row 2: Origin, Dates (29), Travelers, Budget */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <div>
            <label htmlFor="plan-origin" className="block font-sans text-xs font-medium text-ink/80">
              Departing From
            </label>
            <input
              id="plan-origin"
              type="text"
              value={originCity}
              onChange={(e) => setOriginCity(e.target.value)}
              className="mt-1.5 h-10 w-full rounded-sm border border-ink/25 bg-ivory px-3 font-sans text-sm text-ink focus:border-forest focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="plan-start" className="block font-sans text-xs font-medium text-ink/80">
              Start Date
            </label>
            <div className="relative mt-1.5">
              <input
                id="plan-start"
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="h-10 w-full rounded-sm border border-ink/25 bg-ivory px-3 font-sans text-xs tabular-nums text-ink focus:border-forest focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label htmlFor="plan-end" className="block font-sans text-xs font-medium text-ink/80">
              End Date
            </label>
            <div className="relative mt-1.5">
              <input
                id="plan-end"
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="h-10 w-full rounded-sm border border-ink/25 bg-ivory px-3 font-sans text-xs tabular-nums text-ink focus:border-forest focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label htmlFor="plan-travelers" className="block font-sans text-xs font-medium text-ink/80">
              Travelers
            </label>
            <input
              id="plan-travelers"
              type="number"
              min={1}
              max={16}
              value={travelersCount}
              onChange={(e) => setTravelersCount(Math.max(1, Math.min(16, Number(e.target.value) || 1)))}
              className="mt-1.5 h-10 w-full rounded-sm border border-ink/25 bg-ivory px-3 font-sans text-sm tabular-nums text-ink focus:border-forest focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="plan-budget" className="block font-sans text-xs font-medium text-ink/80">
              Budget Cap (INR)
            </label>
            <input
              id="plan-budget"
              type="number"
              min={2000}
              step={1000}
              value={budgetInr}
              onChange={(e) => setBudgetInr(Math.max(2000, Number(e.target.value) || 2000))}
              className="mt-1.5 h-10 w-full rounded-sm border border-ink/25 bg-ivory px-3 font-sans text-sm tabular-nums text-ink focus:border-forest focus:outline-none"
            />
          </div>
        </div>

        {/* Row 3: Seasons (Feature 31) */}
        <div className="mt-5">
          <p className="font-sans text-xs font-semibold text-ink">Season &amp; Atmosphere</p>
          <div className="mt-2 grid grid-cols-2 gap-2 lg:grid-cols-4">
            {SEASON_PRESETS.map((preset) => {
              const active = season === preset.season;
              return (
                <button
                  key={preset.season}
                  type="button"
                  onClick={() => setSeason(preset.season)}
                  aria-pressed={active}
                  className={`cursor-pointer rounded-sm border p-3 text-left transition-colors ${
                    active
                      ? 'border-gold bg-forest text-ivory'
                      : 'border-ink/18 bg-ivory text-ink hover:border-forest'
                  }`}
                >
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="font-sans text-xs font-semibold">{preset.season}</span>
                    <span className={`font-sans text-[11px] tabular-nums ${active ? 'text-ivory/80' : 'text-ink/60'}`}>
                      {preset.months}
                    </span>
                  </div>
                  <p className={`mt-1 font-serif text-xs leading-snug ${active ? 'text-ivory/85' : 'text-ink/70'}`}>
                    {preset.summary}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Row 4: Personalised Recommendations (Feature 4) */}
        <div className="mt-5 grid grid-cols-1 gap-4 lg:grid-cols-3">
          <div>
            <label htmlFor="plan-style" className="block font-sans text-xs font-medium text-ink/80">
              Travel Style
            </label>
            <select
              id="plan-style"
              value={style}
              onChange={(e) => setStyle(e.target.value as TravelStyle)}
              className="mt-1.5 h-10 w-full cursor-pointer rounded-sm border border-ink/25 bg-ivory px-3 font-sans text-xs text-ink focus:border-forest focus:outline-none"
            >
              {TRAVEL_STYLES.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="plan-pace" className="block font-sans text-xs font-medium text-ink/80">
              Daily Pace
            </label>
            <div className="mt-1.5 flex h-10 gap-1 rounded-sm border border-ink/20 bg-ivory p-1">
              {PACES.map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPace(p)}
                  aria-pressed={pace === p}
                  className={`flex-1 cursor-pointer rounded-sm font-sans text-xs font-medium transition-colors ${
                    pace === p ? 'bg-forest text-ivory' : 'text-ink/75 hover:text-ink'
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label htmlFor="plan-dietary" className="block font-sans text-xs font-medium text-ink/80">
              Dietary Preference
            </label>
            <input
              id="plan-dietary"
              type="text"
              value={dietary}
              onChange={(e) => setDietary(e.target.value)}
              placeholder="Vegetarian, Vegan, Jain, Flexible..."
              className="mt-1.5 h-10 w-full rounded-sm border border-ink/25 bg-ivory px-3 font-sans text-sm text-ink focus:border-forest focus:outline-none"
            />
          </div>
        </div>

        <div className="mt-4">
          <p className="font-sans text-xs font-medium text-ink/80">Personalised Interests</p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {DEFAULT_INTEREST_OPTIONS.map((opt) => {
              const active = interests.includes(opt);
              return (
                <button
                  key={opt}
                  type="button"
                  onClick={() => toggleInterest(opt)}
                  aria-pressed={active}
                  className={`cursor-pointer rounded-sm border px-2.5 py-1 font-sans text-xs transition-colors ${
                    active
                      ? 'border-burgundy bg-burgundy text-ivory'
                      : 'border-ink/20 bg-ivory text-ink/80 hover:border-forest'
                  }`}
                >
                  {opt}
                </button>
              );
            })}
          </div>
        </div>

        {errorMsg && (
          <p role="alert" className="mt-4 rounded-sm border border-burgundy/40 bg-burgundy/10 px-4 py-2.5 font-sans text-xs font-medium text-burgundy">
            {errorMsg}
          </p>
        )}
        {statusMsg && (
          <p className="mt-4 rounded-sm border border-forest/40 bg-forest/8 px-4 py-2.5 font-sans text-xs font-medium text-forest">
            {statusMsg}
          </p>
        )}

        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-ink/12 pt-5">
          <p className="font-serif text-xs text-ink/75">
            Estimated per traveler: <span className="font-sans font-semibold tabular-nums text-forest">{formatMoney(budgetInr / Math.max(1, travelersCount))}</span>
            {' '}· Generates live itinerary, map pins, budget, weather &amp; packing list together.
          </p>

          <button
            type="submit"
            disabled={generating}
            data-testid="generate-trip-btn"
            className="inline-flex h-11 cursor-pointer items-center gap-2 rounded-sm bg-burgundy px-7 font-sans text-sm font-medium text-ivory transition-colors hover:bg-burgundy/90 disabled:cursor-wait disabled:opacity-65 whitespace-nowrap"
          >
            <Sparkles className="h-4 w-4 text-gold" aria-hidden="true" />
            <span>{generating ? 'Generating Trip...' : 'Generate AI Itinerary'}</span>
          </button>
        </div>

        {/* Active trip quick strip */}
        <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-1 font-sans text-xs text-ink/70">
          <span className="inline-flex items-center gap-1.5 text-forest font-medium">
            <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
            Active: {trip.title}
          </span>
          <span aria-hidden="true" className="text-gold">·</span>
          <span className="tabular-nums">{trip.days.length} days planned</span>
          <span aria-hidden="true" className="text-gold">·</span>
          <span>Source: {trip.source === 'ai' ? 'Gemini AI' : 'Sample trip'}</span>
        </div>
      </form>
    </section>
  );
}
