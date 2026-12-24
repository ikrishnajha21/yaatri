import { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Hospital, MapPin, Navigation, Phone, Route, Search } from 'lucide-react';
import type { ItineraryItem, TripPlan } from '../types/trip';
import { optimizeDayOrder } from '../utils/tripUtils';
import { getPalette } from '../styles/tokens';

interface TripMapSectionProps {
  trip: TripPlan;
  onApplyRouteOrder: (dayNumber: number, orderedItems: ItineraryItem[]) => void;
}

interface NearbyPlace {
  id: string;
  name: string;
  category: string;
  lat: number;
  lon: number;
  address?: string;
  phone?: string;
  openingHours?: string;
}

/**
 * Section C — Map (replaces CampusInfoSplit)
 * Features:
 * 8: Route optimisation (nearest-neighbor + 2-opt, shows km saved)
 * 9: Live Leaflet + OpenStreetMap + OSRM route geometry
 * 21: Nearby places (Overpass API: cafes, restaurants, ATMs)
 * 38: Emergency services (Overpass API: hospitals, police, pharmacies + SOS numbers)
 */
export function TripMapSection({ trip, onApplyRouteOrder }: TripMapSectionProps) {
  const mapElRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);

  const [selectedDay, setSelectedDay] = useState<number>(trip.days[0]?.dayNumber ?? 1);
  const [routeMode, setRouteMode] = useState<'driving' | 'foot'>('driving');
  const [routeInfo, setRouteInfo] = useState<{ distanceKm: number; durationMin: number; source: string } | null>(null);
  const [routeCoords, setRouteCoords] = useState<Array<[number, number]>>([]);
  const [optMessage, setOptMessage] = useState('');

  const [nearbyCategory, setNearbyCategory] = useState<'cafe' | 'restaurant' | 'atm' | 'hospital' | 'police' | 'pharmacy' | null>(null);
  const [nearbyItems, setNearbyItems] = useState<NearbyPlace[]>([]);
  const [nearbyLoading, setNearbyLoading] = useState(false);
  const [nearbyError, setNearbyError] = useState('');

  const activeDay = useMemo(
    () => trip.days.find((d) => d.dayNumber === selectedDay) ?? trip.days[0],
    [trip.days, selectedDay]
  );

  // Sync selectedDay if trip changed
  useEffect(() => {
    if (!trip.days.some((d) => d.dayNumber === selectedDay)) {
      setSelectedDay(trip.days[0]?.dayNumber ?? 1);
    }
  }, [trip.days, selectedDay]);

  // Initialize Leaflet map once
  useEffect(() => {
    if (!mapElRef.current || mapInstanceRef.current) return;
    const center = activeDay?.items[0] || trip.destinationInfo[0] || { lat: 31.1048, lon: 77.1734 };
    const map = L.map(mapElRef.current, {
      center: [center.lat, center.lon],
      zoom: 12,
      scrollWheelZoom: false,
    });
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 18,
      attribution: '&copy; OpenStreetMap contributors',
    }).addTo(map);
    layerGroupRef.current = L.layerGroup().addTo(map);
    mapInstanceRef.current = map;

    const resizeTimer = window.setTimeout(() => map.invalidateSize(), 180);
    const ro =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => map.invalidateSize())
        : null;
    ro?.observe(mapElRef.current);

    return () => {
      window.clearTimeout(resizeTimer);
      ro?.disconnect();
      map.remove();
      mapInstanceRef.current = null;
      layerGroupRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Fetch OSRM route geometry when day or mode changes
  useEffect(() => {
    if (!activeDay || activeDay.items.length < 2) {
      setRouteCoords([]);
      setRouteInfo(null);
      return;
    }
    let cancelled = false;
    const coordsStr = activeDay.items.map((it) => `${it.lon},${it.lat}`).join(';');
    fetch(`/api/route?coords=${encodeURIComponent(coordsStr)}&mode=${routeMode}`)
      .then(async (res) => {
        if (!res.ok) throw new Error('fallback');
        return (await res.json()) as {
          routes?: Array<{ distance: number; duration: number; geometry?: { coordinates: Array<[number, number]> } }>;
        };
      })
      .then((data) => {
        if (cancelled) return;
        const route = data.routes?.[0];
        if (route?.geometry?.coordinates) {
          setRouteCoords(route.geometry.coordinates.map(([lon, lat]) => [lat, lon]));
          setRouteInfo({
            distanceKm: route.distance / 1000,
            durationMin: Math.round(route.duration / 60),
            source: 'OSRM live road route',
          });
        } else {
          throw new Error('empty');
        }
      })
      .catch(() => {
        if (cancelled) return;
        setRouteCoords(activeDay.items.map((it) => [it.lat, it.lon]));
        setRouteInfo({ distanceKm: 0, durationMin: 0, source: 'Direct stop sequence' });
      });
    return () => {
      cancelled = true;
    };
  }, [activeDay, routeMode]);

  // Draw markers and polyline on Leaflet layer group
  useEffect(() => {
    const map = mapInstanceRef.current;
    const group = layerGroupRef.current;
    if (!map || !group || !activeDay) return;

    group.clearLayers();
    const boundsPoints: Array<[number, number]> = [];

    const palette = getPalette();

    if (routeCoords.length >= 2) {
      L.polyline(routeCoords, {
        color: palette.forest,
        weight: 4,
        opacity: 0.85,
      }).addTo(group);
    }

    activeDay.items.forEach((item, idx) => {
      const latlng: [number, number] = [item.lat, item.lon];
      boundsPoints.push(latlng);
      const marker = L.circleMarker(latlng, {
        radius: 11,
        fillColor: idx === 0 ? palette.burgundy : palette.forest,
        color: palette.ivory,
        weight: 2,
        fillOpacity: 1,
      });
      marker.bindPopup(
        `<strong>${idx + 1}. ${item.title.replace(/[<>&]/g, '')}</strong><br/>${item.startTime}–${item.endTime} · ${item.location.replace(/[<>&]/g, '')}`
      );
      marker.addTo(group);
    });

    nearbyItems.forEach((place) => {
      const latlng: [number, number] = [place.lat, place.lon];
      boundsPoints.push(latlng);
      const isEmergency = ['hospital', 'police', 'pharmacy'].includes(place.category);
      const marker = L.circleMarker(latlng, {
        radius: 6,
        fillColor: isEmergency ? palette.burgundy : palette.gold,
        color: palette.ink,
        weight: 1.5,
        fillOpacity: 0.92,
      });
      marker.bindPopup(
        `<strong>${place.name.replace(/[<>&]/g, '')}</strong><br/>${place.category}${place.phone ? ` · ${place.phone.replace(/[<>&]/g, '')}` : ''}`
      );
      marker.addTo(group);
    });

    if (boundsPoints.length > 0) {
      map.fitBounds(L.latLngBounds(boundsPoints), { padding: [36, 36], maxZoom: 14 });
    }
  }, [activeDay, routeCoords, nearbyItems]);

  const handleOptimizeRoute = () => {
    if (!activeDay || activeDay.items.length < 3) {
      setOptMessage('Add at least 3 stops on this day to optimize the sequence.');
      return;
    }
    const result = optimizeDayOrder(activeDay.items);
    onApplyRouteOrder(activeDay.dayNumber, result.optimized);
    if (result.savedKm > 0.1) {
      setOptMessage(
        `Reordered Day ${activeDay.dayNumber} to save ~${result.savedKm.toFixed(1)} km (${result.beforeKm.toFixed(1)} km → ${result.afterKm.toFixed(1)} km straight-line).`
      );
    } else {
      setOptMessage(`Day ${activeDay.dayNumber} is already in an optimal sequence.`);
    }
  };

  const fetchNearby = async (cat: 'cafe' | 'restaurant' | 'atm' | 'hospital' | 'police' | 'pharmacy') => {
    setNearbyCategory(cat);
    const center = activeDay?.items[0] || trip.destinationInfo[0] || { lat: 31.1048, lon: 77.1734 };
    setNearbyLoading(true);
    setNearbyError('');
    try {
      const resp = await fetch(
        `/api/nearby?lat=${center.lat}&lon=${center.lon}&category=${cat}&radius=3500`
      );
      const data = (await resp.json()) as { items?: NearbyPlace[]; error?: string };
      if (!resp.ok) {
        setNearbyError(data.error || 'Overpass lookup failed.');
        setNearbyItems([]);
        return;
      }
      setNearbyItems(data.items || []);
    } catch {
      setNearbyError('Could not reach OpenStreetMap Overpass API right now.');
    } finally {
      setNearbyLoading(false);
    }
  };

  return (
    <section
      id="map"
      aria-labelledby="map-heading"
      className="relative overflow-x-clip border-t border-ink/10 py-20 text-ink lg:py-24"
    >
      <div className="relative z-10 mx-auto max-w-7xl px-6 lg:px-10">
        <div className="reveal-section flex flex-col justify-between gap-4 border-b border-ink/15 pb-7 lg:flex-row lg:items-end">
          <div>
            <p className="font-sans text-xs font-semibold text-forest">
              Leaflet · OpenStreetMap · OSRM · Overpass
            </p>
            <h2 id="map-heading" className="mt-2 font-display text-3xl font-normal text-ink sm:text-5xl">
              Live Route &amp; Nearby Services
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Select route day"
              value={selectedDay}
              onChange={(e) => setSelectedDay(Number(e.target.value))}
              className="h-9 cursor-pointer rounded-sm border border-ink/25 bg-ivory px-3 font-sans text-xs font-medium text-ink"
            >
              {trip.days.map((d) => (
                <option key={d.dayNumber} value={d.dayNumber}>
                  Day {d.dayNumber} · {d.city}
                </option>
              ))}
            </select>
            <select
              aria-label="Travel mode"
              value={routeMode}
              onChange={(e) => setRouteMode(e.target.value as 'driving' | 'foot')}
              className="h-9 cursor-pointer rounded-sm border border-ink/25 bg-ivory px-3 font-sans text-xs font-medium text-ink"
            >
              <option value="driving">Driving / Cab</option>
              <option value="foot">Walking</option>
            </select>
            <button
              type="button"
              onClick={handleOptimizeRoute}
              className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-sm bg-burgundy px-4 font-sans text-xs font-medium text-ivory hover:bg-burgundy/90 whitespace-nowrap"
            >
              <Route className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Optimize Order</span>
            </button>
          </div>
        </div>

        {optMessage && (
          <p className="mt-4 rounded-sm border border-forest/35 bg-forest/8 px-4 py-2 font-sans text-xs text-forest">
            {optMessage}
          </p>
        )}

        <div className="mt-7 grid grid-cols-1 gap-8 lg:grid-cols-[1.4fr_0.6fr]">
          {/* Interactive Leaflet Map */}
          <div className="matte-card overflow-hidden rounded-sm">
            <div ref={mapElRef} className="h-[430px] w-full bg-night/10" aria-label="Interactive OpenStreetMap route view" />
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-ink/12 bg-ivory px-4 py-2.5 font-sans text-xs text-ink/75">
              <span className="inline-flex items-center gap-1.5">
                <Navigation className="h-3.5 w-3.5 text-forest" aria-hidden="true" />
                {routeInfo?.distanceKm
                  ? `${routeInfo.distanceKm.toFixed(1)} km · ~${routeInfo.durationMin} min (${routeInfo.source})`
                  : routeInfo?.source || 'Showing mapped stops'}
              </span>
              <span>Attribution: OpenStreetMap · OSRM · Overpass</span>
            </div>
          </div>

          {/* Right Panel: Nearby Places & Emergency Services */}
          <div className="flex flex-col gap-5">
            <div className="matte-card rounded-sm p-5">
              <h3 className="flex items-center gap-2 font-display text-xl font-normal text-ink">
                <Search className="h-4 w-4 text-forest" aria-hidden="true" />
                <span>Nearby &amp; Emergency Lookup</span>
              </h3>
              <p className="mt-1 font-serif text-xs text-ink/70">
                Live OpenStreetMap Overpass query around Day {selectedDay}&apos;s starting pin (3.5 km radius).
              </p>

              <div className="mt-3 grid grid-cols-3 gap-1.5">
                {(['hospital', 'police', 'pharmacy', 'cafe', 'restaurant', 'atm'] as const).map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => fetchNearby(cat)}
                    aria-pressed={nearbyCategory === cat && nearbyItems.length > 0}
                    className={`cursor-pointer rounded-sm border px-2 py-1.5 font-sans text-[11px] font-medium capitalize transition-colors ${
                      nearbyCategory === cat
                        ? 'border-forest bg-forest text-ivory'
                        : 'border-ink/20 bg-ivory text-ink/80 hover:border-forest'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              <div className="mt-4 max-h-52 space-y-2 overflow-y-auto pr-1">
                {nearbyLoading && <p className="font-serif text-xs italic text-ink/65">Searching OpenStreetMap...</p>}
                {nearbyError && <p className="font-sans text-xs text-burgundy">{nearbyError}</p>}
                {!nearbyLoading && !nearbyError && nearbyItems.length === 0 && (
                  <p className="font-serif text-xs text-ink/65">Select a category above to query nearby pins.</p>
                )}
                {nearbyItems.map((place) => (
                  <div key={place.id} className="border-b border-ink/10 pb-2 text-xs">
                    <p className="font-sans font-semibold text-ink">{place.name}</p>
                    <p className="font-sans text-[11px] text-ink/65">
                      {place.address || `${place.lat.toFixed(4)}, ${place.lon.toFixed(4)}`}
                      {place.phone ? ` · ${place.phone}` : ''}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Emergency Helpline Reference (Feature 38) */}
            <div className="rounded-sm border border-gold/45 bg-deep-forest p-5 text-ivory">
              <h3 className="flex items-center gap-2 font-display text-xl font-normal text-ivory">
                <Hospital className="h-4 w-4 text-gold" aria-hidden="true" />
                <span>Emergency Numbers</span>
              </h3>
              <ul className="mt-3 space-y-2 font-sans text-xs tabular-nums">
                {trip.destinationInfo.map((d) => (
                  <li key={d.name} className="flex items-center justify-between gap-2 border-b border-ivory/15 pb-1.5 last:border-0">
                    <span className="inline-flex items-center gap-1.5 text-ivory/90">
                      <MapPin className="h-3 w-3 text-gold" aria-hidden="true" />
                      {d.name}
                    </span>
                    <span className="inline-flex items-center gap-2 text-gold">
                      <Phone className="h-3 w-3" aria-hidden="true" />
                      {d.emergencyPolice} / {d.emergencyMedical}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
