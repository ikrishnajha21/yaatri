import { useState } from 'react';
import { Hotel, Leaf, Plane, TrainFront } from 'lucide-react';
import {
  COMPARE_DESTINATIONS,
  SAMPLE_FLIGHTS,
  SAMPLE_HOTELS,
  SAMPLE_TRANSPORT_MODES,
  YAATRI_IMAGES,
} from '../data/sampleTrip';
import { formatMoney } from '../utils/tripUtils';
import { EditorialImage } from './EditorialImage';

interface CompareSectionProps {
  onAddExpenseFromSample: (title: string, category: 'Flights' | 'Stays' | 'Transit', amountInr: number) => void;
  onSelectDestinationPreset: (name: string) => void;
}

type TabId = 'flights' | 'hotels' | 'transport' | 'destinations';

/**
 * Section E — Compare
 * Features (all non-live pricing explicitly labelled "Sample price"):
 * 26: Flights comparison
 * 27: Hotels comparison
 * 28: Transport modes (with CO₂ estimate)
 * 30: Destinations comparison table
 */
export function CompareSection({
  onAddExpenseFromSample,
  onSelectDestinationPreset,
}: CompareSectionProps) {
  const [tab, setTab] = useState<TabId>('flights');
  const [feedback, setFeedback] = useState('');

  const logSample = (label: string, cat: 'Flights' | 'Stays' | 'Transit', amount: number) => {
    onAddExpenseFromSample(label, cat, amount);
    setFeedback(`Added "${label}" (${formatMoney(amount)}) to your Budget ledger.`);
  };

  return (
    <section
      id="compare"
      aria-labelledby="compare-heading"
      className="relative border-t border-ink/10 py-20 text-ink lg:py-24"
    >
      <div className="mx-auto max-w-7xl px-6 lg:px-10">
        <div className="reveal-section flex flex-col justify-between gap-5 border-b border-ink/15 pb-7 lg:flex-row lg:items-end">
          <div>
            <p className="font-sans text-xs font-semibold text-forest">
              Side-by-Side Choices · Sample Price Benchmarks
            </p>
            <h2 id="compare-heading" className="mt-2 font-display text-3xl font-normal text-ink sm:text-5xl">
              Compare Flights, Stays &amp; Routes
            </h2>
          </div>

          <div
            role="tablist"
            aria-label="Comparison categories"
            className="flex max-w-full flex-nowrap gap-1 overflow-x-auto rounded-sm border border-ink/18 bg-ivory p-1"
          >
            {([
              { id: 'flights', label: 'Flights', icon: Plane },
              { id: 'hotels', label: 'Hotels', icon: Hotel },
              { id: 'transport', label: 'Transport', icon: TrainFront },
              { id: 'destinations', label: 'Destinations', icon: Leaf },
            ] as const).map((t) => {
              const Icon = t.icon;
              const active = tab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => {
                    setTab(t.id);
                    setFeedback('');
                  }}
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded-sm px-3.5 py-2 font-sans text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                    active ? 'bg-forest text-ivory' : 'text-ink/80 hover:text-forest'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <p className="mt-4 font-serif text-xs text-ink/70">
          Prices shown below are illustrative <strong>Sample price</strong> estimates in INR — not live booking inventory.
        </p>

        {feedback && (
          <p className="mt-3 rounded-sm border border-forest/35 bg-forest/8 px-4 py-2 font-sans text-xs text-forest">
            {feedback}
          </p>
        )}

        {/* Flights (Feature 26) */}
        {tab === 'flights' && (
          <div className="matte-card mt-6 overflow-x-auto rounded-sm">
            <table className="w-full min-w-[680px] text-left font-sans text-sm">
              <thead className="border-b border-gold/40 bg-forest text-xs font-medium text-ivory">
                <tr>
                  <th className="px-5 py-3.5">Carrier</th>
                  <th className="px-5 py-3.5">Route</th>
                  <th className="px-5 py-3.5">Schedule</th>
                  <th className="px-5 py-3.5">Details</th>
                  <th className="px-5 py-3.5 text-right">Sample Price</th>
                  <th className="px-5 py-3.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink/12">
                {SAMPLE_FLIGHTS.map((fl) => (
                  <tr key={fl.id} className="hover:bg-forest/4">
                    <td className="px-5 py-4 font-semibold text-ink">{fl.airline}</td>
                    <td className="px-5 py-4 text-xs text-ink/85">{fl.route}</td>
                    <td className="px-5 py-4 text-xs tabular-nums text-ink/80">{fl.time} ({fl.duration})</td>
                    <td className="px-5 py-4 text-xs text-ink/70">{fl.stops} · {fl.note}</td>
                    <td className="px-5 py-4 text-right font-semibold tabular-nums text-burgundy">
                      {formatMoney(fl.priceInr)}
                      <span className="block text-[10px] font-normal text-ink/60">Sample price</span>
                    </td>
                    <td className="px-5 py-4 text-right">
                      <button
                        type="button"
                        onClick={() => logSample(`${fl.airline} ${fl.route}`, 'Flights', fl.priceInr)}
                        className="cursor-pointer rounded-sm bg-burgundy px-3 py-1.5 text-xs font-medium text-ivory hover:bg-burgundy/90 whitespace-nowrap"
                      >
                        Add to Budget
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Hotels (Feature 27) */}
        {tab === 'hotels' && (
          <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {SAMPLE_HOTELS.map((ht) => (
              <article key={ht.id} className="matte-card flex flex-col overflow-hidden rounded-sm">
                <EditorialImage
                  src={ht.image.src}
                  alt={ht.name}
                  credit={ht.image.credit}
                  className="aspect-[4/3] w-full"
                />
                <div className="flex flex-1 flex-col justify-between p-5">
                  <div>
                    <p className="font-sans text-[11px] text-forest">
                      {ht.city} · {ht.tier} · {ht.rating}★
                    </p>
                    <h3 className="mt-1 font-display text-xl font-normal text-ink">{ht.name}</h3>
                    <p className="mt-1.5 font-serif text-xs text-ink/75">{ht.perks}</p>
                  </div>
                  <div className="mt-4 flex items-end justify-between border-t border-ink/12 pt-3">
                    <div>
                      <p className="font-sans text-sm font-semibold tabular-nums text-burgundy">
                        {formatMoney(ht.pricePerNightInr)}/night
                      </p>
                      <p className="font-sans text-[10px] text-ink/60">{ht.note}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => logSample(`Stay: ${ht.name} (2n)`, 'Stays', ht.pricePerNightInr * 2)}
                      className="cursor-pointer rounded-sm bg-forest px-3 py-1.5 font-sans text-xs font-medium text-ivory hover:bg-deep-forest whitespace-nowrap"
                    >
                      Use Stay
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}

        {/* Transport Modes (Feature 28) */}
        {tab === 'transport' && (
          <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-[1fr_1.4fr]">
            <EditorialImage
              src={YAATRI_IMAGES.mountainTrain.src}
              alt="Heritage mountain train crossing a snowy stone viaduct"
              credit={YAATRI_IMAGES.mountainTrain.credit}
              className="aspect-[16/10] w-full rounded-sm lg:h-full"
            />
            <div className="matte-card overflow-x-auto rounded-sm">
              <table className="w-full min-w-[520px] text-left font-sans text-xs">
                <thead className="border-b border-gold/40 bg-forest text-ivory">
                  <tr>
                    <th className="px-4 py-3">Mode</th>
                    <th className="px-4 py-3">Duration</th>
                    <th className="px-4 py-3">CO₂ / pax</th>
                    <th className="px-4 py-3 text-right">Sample Price</th>
                    <th className="px-4 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ink/12">
                  {SAMPLE_TRANSPORT_MODES.map((tm) => (
                    <tr key={tm.id}>
                      <td className="px-4 py-3.5">
                        <p className="font-semibold text-ink">{tm.mode}</p>
                        <p className="text-[11px] text-ink/65">{tm.bestFor}</p>
                      </td>
                      <td className="px-4 py-3.5 tabular-nums text-ink/80">{tm.duration}</td>
                      <td className="px-4 py-3.5 tabular-nums text-forest font-medium">{tm.co2Kg} kg</td>
                      <td className="px-4 py-3.5 text-right font-semibold tabular-nums text-burgundy">
                        {formatMoney(tm.costInr)}
                        <span className="block text-[10px] font-normal text-ink/60">Sample price</span>
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <button
                          type="button"
                          onClick={() => logSample(`Transit: ${tm.mode}`, 'Transit', tm.costInr)}
                          className="cursor-pointer rounded-sm bg-burgundy px-3 py-1.5 font-medium text-ivory hover:bg-burgundy/90 whitespace-nowrap"
                        >
                          Select
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Destinations (Feature 30) */}
        {tab === 'destinations' && (
          <div className="matte-card mt-6 overflow-x-auto rounded-sm">
            <table className="w-full min-w-[680px] text-left font-sans text-xs">
              <thead className="border-b border-gold/40 bg-forest text-ivory">
                <tr>
                  <th className="px-5 py-3.5">Destination</th>
                  <th className="px-5 py-3.5">Winter Temp</th>
                  <th className="px-5 py-3.5">Crowd</th>
                  <th className="px-5 py-3.5">Avg / Day (Sample)</th>
                  <th className="px-5 py-3.5">Highlight</th>
                  <th className="px-5 py-3.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink/12">
                {COMPARE_DESTINATIONS.map((dst) => (
                  <tr key={dst.id} className="hover:bg-forest/4">
                    <td className="px-5 py-4">
                      <p className="font-display text-lg text-ink">{dst.name}</p>
                      <p className="text-[11px] text-ink/65">{dst.country}</p>
                    </td>
                    <td className="px-5 py-4 tabular-nums text-ink/85">{dst.tempC}</td>
                    <td className="px-5 py-4 text-ink/80">{dst.crowdLevel}</td>
                    <td className="px-5 py-4 font-semibold tabular-nums text-burgundy">
                      {formatMoney(dst.avgBudgetPerDayInr)}
                    </td>
                    <td className="px-5 py-4 font-serif text-ink/80">{dst.highlight}</td>
                    <td className="px-5 py-4 text-right">
                      <button
                        type="button"
                        onClick={() => onSelectDestinationPreset(dst.name)}
                        className="cursor-pointer rounded-sm bg-forest px-3 py-1.5 font-medium text-ivory hover:bg-deep-forest whitespace-nowrap"
                      >
                        Plan Here
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}
