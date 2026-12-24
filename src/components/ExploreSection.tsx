import { useState } from 'react';
import { Bookmark, Compass, Leaf, Plus, Utensils } from 'lucide-react';
import { EXPLORE_ENTRIES, YAATRI_IMAGES } from '../data/sampleTrip';
import type { ExploreEntry, TripPlan } from '../types/trip';
import { formatMoney } from '../utils/tripUtils';
import { EditorialImage } from './EditorialImage';

interface ExploreSectionProps {
  trip: TripPlan;
  onAddToItinerary: (entry: ExploreEntry) => void;
  onToggleWishlist: (entry: ExploreEntry) => void;
}

const FILTER_TABS: Array<{ id: ExploreEntry['kind'] | 'all'; label: string }> = [
  { id: 'all', label: 'All Curated' },
  { id: 'hidden_gem', label: 'Hidden Gems' },
  { id: 'alternative', label: 'Alternatives' },
  { id: 'restaurant', label: 'Restaurants' },
  { id: 'experience', label: 'Experiences' },
  { id: 'sustainable', label: 'Sustainable' },
];

/**
 * Section F — Explore (replaces ProgramsShowcase)
 * Features:
 * 5: Hidden gems
 * 6: Alternative destinations (quieter/lower-cost swaps)
 * 32: Restaurants
 * 33: Local experiences
 * 39: Sustainable travel tips & eco picks
 */
export function ExploreSection({
  trip,
  onAddToItinerary,
  onToggleWishlist,
}: ExploreSectionProps) {
  const [filter, setFilter] = useState<ExploreEntry['kind'] | 'all'>('all');
  const [addedNotice, setAddedNotice] = useState('');

  const items = filter === 'all' ? EXPLORE_ENTRIES : EXPLORE_ENTRIES.filter((e) => e.kind === filter);
  const wishSet = new Set(trip.wishlist.map((w) => w.title));

  return (
    <section
      id="explore"
      aria-labelledby="explore-heading"
      className="relative overflow-x-clip border-t border-ink/10 py-20 text-ink lg:py-24"
    >
      <div className="mx-auto max-w-7xl px-6 lg:px-10">
        <div className="reveal-section flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div className="max-w-xl">
            <p className="font-sans text-xs font-semibold text-forest">
              Curated Winter Guide · Warm Editorial Photography
            </p>
            <h2 id="explore-heading" className="mt-2 font-display text-4xl font-normal leading-[1.08] text-ink sm:text-5xl">
              Beyond the Usual Trail
            </h2>
          </div>
          <p className="max-w-sm font-serif text-sm leading-relaxed text-ink/75">
            Discover quiet cedar hamlets, hearth kitchens, artisan cooperatives, and low-carbon swaps — add any card straight to your itinerary or wishlist.
          </p>
        </div>

        {/* Filter Bar */}
        <div className="mt-8 flex max-w-full flex-nowrap gap-1 overflow-x-auto rounded-sm border border-ink/18 bg-ivory p-1 sm:w-fit">
          {FILTER_TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setFilter(t.id)}
              aria-pressed={filter === t.id}
              className={`cursor-pointer rounded-sm px-3.5 py-2 font-sans text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                filter === t.id ? 'bg-burgundy text-ivory' : 'text-ink/80 hover:text-forest'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {addedNotice && (
          <p className="mt-4 rounded-sm border border-forest/35 bg-forest/8 px-4 py-2 font-sans text-xs text-forest">
            {addedNotice}
          </p>
        )}

        {/* Featured Editorial Duo */}
        <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-2">
          <article className="matte-card overflow-hidden rounded-sm">
            <EditorialImage
              src={YAATRI_IMAGES.alpineVillage.src}
              alt="Snow-covered mountain village glowing softly at twilight"
              credit={YAATRI_IMAGES.alpineVillage.credit}
              className="aspect-[16/9] w-full"
            />
            <div className="border-t border-gold/45 bg-forest px-7 py-5 text-ivory">
              <p className="font-sans text-[11px] text-gold">Hidden Gems &amp; Quiet Alternatives</p>
              <h3 className="mt-1 font-display text-2xl font-normal">Serene Valleys, Honest Spending</h3>
              <p className="mt-1.5 font-serif text-sm text-ivory/85">
                Swap peak-season gridlock for Naggar stone trails, Mashobra ridge mist, and Tirthan cedar lodges.
              </p>
            </div>
          </article>

          <article className="matte-card overflow-hidden rounded-sm">
            <EditorialImage
              src={YAATRI_IMAGES.winterDining.src}
              alt="Winter dinner table with spiced soup, sourdough, and beeswax candles"
              credit={YAATRI_IMAGES.winterDining.credit}
              className="aspect-[16/9] w-full"
            />
            <div className="border-t border-gold/45 bg-burgundy px-7 py-5 text-ivory">
              <p className="font-sans text-[11px] text-gold">Seasonal Kitchens &amp; Local Craft</p>
              <h3 className="mt-1 font-display text-2xl font-normal">Hearths, Tea &amp; Handloom</h3>
              <p className="mt-1.5 font-serif text-sm text-ivory/88">
                Every dining and craft pick keeps winter warmth local while noting indoor shelter and opening hours.
              </p>
            </div>
          </article>
        </div>

        {/* Curated Grid */}
        <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((entry) => {
            const wished = wishSet.has(entry.title);
            return (
              <article key={entry.id} className="matte-card flex flex-col overflow-hidden rounded-sm">
                <EditorialImage
                  src={entry.imageUrl}
                  alt={entry.title}
                  credit={entry.imageCredit}
                  className="aspect-[4/3] w-full"
                />
                <div className="flex flex-1 flex-col justify-between p-5">
                  <div>
                    <p className="font-sans text-[11px] text-forest">
                      {entry.city} · {entry.kind.replace('_', ' ')} · {entry.ecoScore}
                    </p>
                    <h3 className="mt-1 font-display text-2xl font-normal text-ink">{entry.title}</h3>
                    {entry.insteadOf && (
                      <p className="mt-1 inline-flex items-center gap-1 font-sans text-[11px] font-medium text-burgundy">
                        <Compass className="h-3 w-3" aria-hidden="true" />
                        Quieter alternative to {entry.insteadOf}
                      </p>
                    )}
                    <p className="mt-2 font-serif text-sm leading-relaxed text-ink/80">{entry.description}</p>
                    <p className="mt-2 font-sans text-[11px] tabular-nums text-ink/65">
                      Best {entry.bestTime} · Hours {entry.openTime}–{entry.closeTime} · {formatMoney(entry.costInr)}
                    </p>
                  </div>
                  <div className="mt-5 flex items-center justify-between gap-2 border-t border-ink/12 pt-3.5">
                    <button
                      type="button"
                      onClick={() => {
                        onAddToItinerary(entry);
                        setAddedNotice(`Added "${entry.title}" to Day 1 of your itinerary.`);
                      }}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-sm bg-burgundy px-3.5 py-2 font-sans text-xs font-medium text-ivory hover:bg-burgundy/90 whitespace-nowrap"
                    >
                      <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Add to Itinerary</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onToggleWishlist(entry)}
                      aria-pressed={wished}
                      className={`inline-flex cursor-pointer items-center gap-1 rounded-sm border px-3 py-2 font-sans text-xs font-medium whitespace-nowrap ${
                        wished
                          ? 'border-forest bg-forest text-ivory'
                          : 'border-ink/20 text-ink/80 hover:border-forest'
                      }`}
                    >
                      <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{wished ? 'Saved' : 'Wishlist'}</span>
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>

        {/* Sustainable Travel Strip (Feature 39) */}
        <div className="mt-10 rounded-sm border border-gold/45 bg-deep-forest p-7 text-ivory">
          <h3 className="flex items-center gap-2 font-display text-2xl font-normal text-ivory">
            <Leaf className="h-5 w-5 text-gold" aria-hidden="true" />
            <span>Sustainable Winter Travel Notes</span>
          </h3>
          <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
            {trip.ecoTips.map((tip, i) => (
              <p key={i} className="font-serif text-sm leading-relaxed text-ivory/88">
                <Utensils className="mr-1.5 inline h-3.5 w-3.5 text-gold" aria-hidden="true" />
                {tip}
              </p>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
