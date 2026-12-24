import { useEffect, useMemo, useRef, useState } from 'react';
import { Bell, CheckSquare, CloudSnow, FileText, Luggage, Plus, ShieldCheck } from 'lucide-react';
import { animate, stagger } from 'animejs';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import type { TripPlan, WeatherForecastData } from '../types/trip';
import {
  buildCompanionNotifications,
  describeWeatherCode,
  getWeatherPackingAdditions,
} from '../utils/tripUtils';

gsap.registerPlugin(ScrollTrigger);

interface TripCompanionSectionProps {
  trip: TripPlan;
  onTogglePacked: (id: string) => void;
  onAddPackingItems: (labels: Array<{ label: string; category: TripPlan['packingList'][number]['category']; reason: string }>) => void;
  onToggleChecklist: (id: string) => void;
  onAddChecklistItem: (label: string, kind: TripPlan['checklist'][number]['kind']) => void;
  onNavigateSection: (sectionId: string) => void;
}

function EventsStringLights() {
  const svgRef = useRef<SVGSVGElement>(null);
  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    const bulbs = svg.querySelectorAll<SVGCircleElement>('.string-light-bulb');
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      bulbs.forEach((b) => (b.style.opacity = '1'));
      return;
    }
    bulbs.forEach((b) => (b.style.opacity = '0.16'));
    let anim: ReturnType<typeof animate> | null = null;
    const st = ScrollTrigger.create({
      trigger: svg,
      start: 'top 95%',
      once: true,
      onEnter: () => {
        anim = animate(bulbs, { opacity: [0.16, 1], duration: 220, delay: stagger(28), ease: 'outQuad' });
      },
    });
    return () => {
      st.kill();
      anim?.pause();
    };
  }, []);

  const xs = [60, 140, 220, 300, 380, 470, 560, 650, 740, 830, 920, 1010, 1100];
  const wy = (x: number) => 12 + Math.sin(((x % 400) / 400) * Math.PI) * 32;
  return (
    <svg ref={svgRef} viewBox="0 0 1200 68" preserveAspectRatio="none" fill="none" aria-hidden="true" className="pointer-events-none h-14 w-full">
      <path d="M0 12 Q 200 58 400 12 Q 600 58 800 12 Q 1000 58 1200 12" stroke="currentColor" strokeWidth="1.2" className="text-ink/25" />
      {xs.map((bx) => (
        <circle key={bx} cx={bx} cy={wy(bx) + 6} r="3.6" fill="currentColor" className="string-light-bulb text-gold" />
      ))}
    </svg>
  );
}

/**
 * Section G — Trip Companion (replaces WinterEventsBand, keeping the string lights motif)
 * Features:
 * 19: Live weather via Open-Meteo
 * 20: Weather-based activity suggestions
 * 22: Safety advisories & regional tips
 * 24: Auto-adjusted packing list
 * 36: Checklist & travel documents
 * 37: Notifications center (budget, opening hours, weather, pending docs)
 */
export function TripCompanionSection({
  trip,
  onTogglePacked,
  onAddPackingItems,
  onToggleChecklist,
  onAddChecklistItem,
  onNavigateSection,
}: TripCompanionSectionProps) {
  const [weather, setWeather] = useState<WeatherForecastData | null>(null);
  const [weatherError, setWeatherError] = useState('');
  const [newPack, setNewPack] = useState('');
  const [newDoc, setNewDoc] = useState('');
  const [newDocKind, setNewDocKind] = useState<TripPlan['checklist'][number]['kind']>('Document');

  const primaryDest = trip.destinationInfo[0] ?? { lat: 31.1048, lon: 77.1734, name: trip.destinations[0] || 'Destination' };

  useEffect(() => {
    let cancelled = false;
    setWeatherError('');
    fetch(`/api/weather?lat=${primaryDest.lat}&lon=${primaryDest.lon}`)
      .then(async (res) => {
        if (!res.ok) throw new Error('wx');
        return (await res.json()) as WeatherForecastData;
      })
      .then((data) => {
        if (!cancelled) setWeather(data);
      })
      .catch(() => {
        if (!cancelled) setWeatherError('Live Open-Meteo forecast temporarily unavailable.');
      });
    return () => {
      cancelled = true;
    };
  }, [primaryDest.lat, primaryDest.lon]);

  const notifications = useMemo(() => buildCompanionNotifications(trip, weather), [trip, weather]);
  const weatherPackingAdditions = useMemo(
    () => getWeatherPackingAdditions(trip.packingList, weather),
    [trip.packingList, weather]
  );

  const weatherActivities = useMemo(() => {
    const precip = weather?.daily?.precipitation_probability_max?.[0] ?? 0;
    const minT = weather?.daily?.temperature_2m_min?.[0] ?? 5;
    if (precip >= 45) {
      return [
        'Swap open ridge walks for the State Museum Pahari gallery or heritage library lounge.',
        'Book an extended hearth lunch with regional soup and artisan coffee.',
        'Visit indoor handloom cooperatives or wood-craft workshops.',
      ];
    }
    if (minT <= 2) {
      return [
        'Schedule sunny valley sightseeing between 11:00 and 15:00 when light warms trails.',
        'Shift evening walks indoors to candlelit cafés or thermal springs after 17:00.',
        'Keep camera and phone batteries inside coat pockets between viewpoints.',
      ];
    }
    return [
      'Ideal clear windows for Solang Valley, ridge viewpoints, and orchard walks.',
      'Golden-hour heritage photography around Christ Church and Naggar Castle.',
      'Enjoy outdoor Christmas lights between 17:00 and 19:00 with a light jacket.',
    ];
  }, [weather]);

  return (
    <section
      id="companion"
      aria-labelledby="companion-heading"
      className="relative overflow-x-clip border-t border-ink/10 pb-20 text-ink lg:pb-24"
    >
      <div className="mb-8 w-full overflow-hidden">
        <EventsStringLights />
      </div>

      <div className="mx-auto max-w-7xl px-6 lg:px-10">
        <div className="reveal-section flex flex-col justify-between gap-4 border-b border-ink/15 pb-7 lg:flex-row lg:items-end">
          <div>
            <p className="font-sans text-xs font-semibold text-forest">
              Open-Meteo Weather · Packing · Documents · Safety
            </p>
            <h2 id="companion-heading" className="mt-2 font-display text-4xl font-normal text-ink sm:text-5xl">
              Trip Companion
            </h2>
          </div>
          <p className="max-w-sm font-serif text-sm text-ink/75">{trip.weatherNote}</p>
        </div>

        {/* Row 1: Weather + Weather Activities + Notifications */}
        <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-3">
          {/* Weather (Feature 19) */}
          <div className="matte-card rounded-sm p-6">
            <h3 className="flex items-center gap-2 font-display text-2xl font-normal text-ink">
              <CloudSnow className="h-5 w-5 text-forest" aria-hidden="true" />
              <span>Weather · {primaryDest.name}</span>
            </h3>
            {weather?.current ? (
              <>
                <div className="mt-4 flex items-baseline gap-3">
                  <span className="font-display text-4xl tabular-nums text-forest">
                    {Math.round(weather.current.temperature_2m)}°C
                  </span>
                  <span className="font-sans text-xs text-ink/75">
                    {describeWeatherCode(weather.current.weather_code)} · Feels {Math.round(weather.current.apparent_temperature)}°C
                  </span>
                </div>
                <p className="mt-1 font-sans text-[11px] tabular-nums text-ink/65">
                  Humidity {weather.current.relative_humidity_2m}% · Wind {Math.round(weather.current.wind_speed_10m)} km/h
                </p>
                <div className="mt-4 divide-y divide-ink/10 font-sans text-xs">
                  {(weather.daily?.time ?? []).slice(0, 5).map((dateStr, i) => (
                    <div key={dateStr} className="flex items-center justify-between py-2 tabular-nums">
                      <span className="text-ink/80">{dateStr}</span>
                      <span className="text-ink/65">{weather.daily?.precipitation_probability_max[i] ?? 0}% precip</span>
                      <span className="font-semibold text-ink">
                        {Math.round(weather.daily?.temperature_2m_min[i] ?? 0)}° / {Math.round(weather.daily?.temperature_2m_max[i] ?? 0)}°
                      </span>
                    </div>
                  ))}
                </div>
                <p className="mt-3 font-sans text-[10px] text-ink/55">Source: Open-Meteo live forecast</p>
              </>
            ) : (
              <p className="mt-4 font-serif text-sm text-ink/70">
                {weatherError || 'Loading live Open-Meteo forecast...'}
              </p>
            )}
          </div>

          {/* Weather-Based Activities (Feature 20) & Safety (Feature 22) */}
          <div className="matte-card rounded-sm p-6">
            <h3 className="flex items-center gap-2 font-display text-2xl font-normal text-ink">
              <ShieldCheck className="h-5 w-5 text-forest" aria-hidden="true" />
              <span>Weather Ideas &amp; Safety</span>
            </h3>
            <ul className="mt-4 space-y-2.5 font-serif text-sm text-ink/82">
              {weatherActivities.map((idea, i) => (
                <li key={i} className="border-b border-ink/10 pb-2 last:border-0">
                  {idea}
                </li>
              ))}
            </ul>
            <div className="mt-4 border-t border-ink/12 pt-4 space-y-2">
              {trip.destinationInfo.map((d) => (
                <p key={d.name} className="font-sans text-xs leading-relaxed text-ink/80">
                  <strong className="text-forest">{d.name}:</strong> {d.safetyNote}
                </p>
              ))}
            </div>
          </div>

          {/* Notifications Center (Feature 37) */}
          <div className="rounded-sm border border-gold/45 bg-deep-forest p-6 text-ivory">
            <h3 className="flex items-center gap-2 font-display text-2xl font-normal text-ivory">
              <Bell className="h-5 w-5 text-gold" aria-hidden="true" />
              <span>Trip Alerts ({notifications.length})</span>
            </h3>
            <ul className="mt-4 space-y-3">
              {notifications.length === 0 ? (
                <li className="font-serif text-sm text-ivory/80">All checks look calm — ready to travel.</li>
              ) : (
                notifications.map((n) => (
                  <li key={n.id} className="rounded-sm bg-forest/70 px-3.5 py-2.5">
                    <p className="font-sans text-xs font-semibold text-gold">{n.title}</p>
                    <p className="mt-0.5 font-serif text-xs text-ivory/88">{n.detail}</p>
                    <button
                      type="button"
                      onClick={() => onNavigateSection(n.sectionId)}
                      className="mt-1.5 cursor-pointer font-sans text-[11px] font-medium text-ivory underline hover:text-gold"
                    >
                      Review section →
                    </button>
                  </li>
                ))
              )}
            </ul>
          </div>
        </div>

        {/* Row 2: Packing List (24) & Document Checklist (36) */}
        <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-2">
          <div className="matte-card rounded-sm p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="flex items-center gap-2 font-display text-2xl font-normal text-ink">
                <Luggage className="h-5 w-5 text-forest" aria-hidden="true" />
                <span>Packing List</span>
              </h3>
              <span className="font-sans text-xs tabular-nums text-ink/65">
                {trip.packingList.filter((p) => p.packed).length} / {trip.packingList.length} packed
              </span>
            </div>

            {weatherPackingAdditions.length > 0 && (
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-sm border border-gold/50 bg-gold/10 px-3.5 py-2 font-sans text-xs">
                <span className="text-ink">
                  Weather suggests adding {weatherPackingAdditions.length} cold/rain {weatherPackingAdditions.length === 1 ? 'item' : 'items'}.
                </span>
                <button
                  type="button"
                  onClick={() =>
                    onAddPackingItems(
                      weatherPackingAdditions.map((a) => ({
                        label: a.label,
                        category: a.category,
                        reason: a.reason,
                      }))
                    )
                  }
                  className="cursor-pointer font-semibold text-burgundy hover:underline"
                >
                  Auto-add
                </button>
              </div>
            )}

            <ul className="mt-4 divide-y divide-ink/10">
              {trip.packingList.map((item) => (
                <li key={item.id} className="flex items-start gap-3 py-2.5">
                  <input
                    type="checkbox"
                    checked={item.packed}
                    onChange={() => onTogglePacked(item.id)}
                    className="mt-1"
                    id={`pack-${item.id}`}
                  />
                  <label htmlFor={`pack-${item.id}`} className="flex-1 cursor-pointer">
                    <span className={`block font-sans text-sm ${item.packed ? 'line-through text-ink/50' : 'text-ink'}`}>
                      {item.label}
                    </span>
                    <span className="block font-serif text-xs text-ink/65">{item.category} · {item.reason}</span>
                  </label>
                </li>
              ))}
            </ul>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!newPack.trim()) return;
                onAddPackingItems([{ label: newPack.trim(), category: 'Clothing', reason: 'Added manually' }]);
                setNewPack('');
              }}
              className="mt-4 flex gap-2"
            >
              <input
                type="text"
                placeholder="Add packing item..."
                value={newPack}
                onChange={(e) => setNewPack(e.target.value)}
                className="h-9 flex-1 rounded-sm border border-ink/25 bg-ivory px-3 font-sans text-xs text-ink"
              />
              <button type="submit" className="inline-flex h-9 cursor-pointer items-center gap-1 rounded-sm bg-forest px-3 font-sans text-xs font-medium text-ivory">
                <Plus className="h-3.5 w-3.5" /> Add
              </button>
            </form>
          </div>

          <div className="matte-card rounded-sm p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="flex items-center gap-2 font-display text-2xl font-normal text-ink">
                <FileText className="h-5 w-5 text-forest" aria-hidden="true" />
                <span>Documents &amp; Checklist</span>
              </h3>
              <span className="font-sans text-xs tabular-nums text-ink/65">
                {trip.checklist.filter((c) => c.done).length} / {trip.checklist.length} done
              </span>
            </div>

            <ul className="mt-4 divide-y divide-ink/10">
              {trip.checklist.map((item) => (
                <li key={item.id} className="flex items-start gap-3 py-2.5">
                  <input
                    type="checkbox"
                    checked={item.done}
                    onChange={() => onToggleChecklist(item.id)}
                    className="mt-1"
                    id={`doc-${item.id}`}
                  />
                  <label htmlFor={`doc-${item.id}`} className="flex-1 cursor-pointer">
                    <span className={`block font-sans text-sm ${item.done ? 'line-through text-ink/50' : 'text-ink'}`}>
                      {item.label}
                    </span>
                    <span className="block font-serif text-xs text-ink/65">
                      {item.kind}{item.note ? ` · ${item.note}` : ''}
                    </span>
                  </label>
                </li>
              ))}
            </ul>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!newDoc.trim()) return;
                onAddChecklistItem(newDoc.trim(), newDocKind);
                setNewDoc('');
              }}
              className="mt-4 flex flex-wrap gap-2"
            >
              <input
                type="text"
                placeholder="Add booking or document..."
                value={newDoc}
                onChange={(e) => setNewDoc(e.target.value)}
                className="h-9 flex-1 min-w-[160px] rounded-sm border border-ink/25 bg-ivory px-3 font-sans text-xs text-ink"
              />
              <select
                aria-label="Document kind"
                value={newDocKind}
                onChange={(e) => setNewDocKind(e.target.value as TripPlan['checklist'][number]['kind'])}
                className="h-9 rounded-sm border border-ink/25 bg-ivory px-2 font-sans text-xs text-ink"
              >
                <option value="Document">Document</option>
                <option value="Booking">Booking</option>
                <option value="Safety">Safety</option>
                <option value="Task">Task</option>
              </select>
              <button type="submit" className="inline-flex h-9 cursor-pointer items-center gap-1 rounded-sm bg-burgundy px-3 font-sans text-xs font-medium text-ivory">
                <CheckSquare className="h-3.5 w-3.5" /> Add
              </button>
            </form>
          </div>
        </div>
      </div>
    </section>
  );
}
