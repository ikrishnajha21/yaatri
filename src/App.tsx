import { useCallback, useEffect, useRef, useState } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { INITIAL_SAMPLE_TRIP } from './data/sampleTrip';
import type {
  ExpenseEntry,
  ExploreEntry,
  ItineraryItem,
  ProposedChatAction,
  TripPlan,
  WishlistItem,
} from './types/trip';
import { AmbientSnowCanvas } from './components/AmbientSnowCanvas';
import { CampusHeader } from './components/CampusHeader';
import { HeroSection } from './components/HeroSection';
import type { LampScreenCoords } from './components/HeroCarouselScene';
import { PlanTripSection } from './components/PlanTripSection';
import { ItinerarySection } from './components/ItinerarySection';
import { TripMapSection } from './components/TripMapSection';
import { BudgetSection } from './components/BudgetSection';
import { CompareSection } from './components/CompareSection';
import { ExploreSection } from './components/ExploreSection';
import { TripCompanionSection } from './components/TripCompanionSection';
import { CampusFooter } from './components/CampusFooter';
import { MyTripDrawer } from './components/MyTripDrawer';
import { FilmPreviewModal } from './components/FilmPreviewModal';
import { CinematicLoader } from './components/CinematicLoader';
import { YaaTriChatWidget } from './components/YaaTriChatWidget';
import { FestiveBackgroundDecor } from './components/FestiveBackgroundDecor';
import { FestiveSectionDivider } from './components/FestiveSectionDivider';

gsap.registerPlugin(ScrollTrigger, useGSAP);

const TRIP_STORAGE_KEY = 'yaatri-active-trip-v1';
const SNOW_STORAGE_KEY = 'atharva-university-snow-enabled-v1';

function loadInitialTrip(): TripPlan {
  try {
    const raw = window.localStorage.getItem(TRIP_STORAGE_KEY);
    if (!raw) return INITIAL_SAMPLE_TRIP;
    const parsed = JSON.parse(raw) as TripPlan;
    if (parsed && Array.isArray(parsed.days) && parsed.days.length > 0 && parsed.budget) {
      return parsed;
    }
    return INITIAL_SAMPLE_TRIP;
  } catch {
    return INITIAL_SAMPLE_TRIP;
  }
}

function loadSnowEnabled(): boolean {
  try {
    const raw = window.localStorage.getItem(SNOW_STORAGE_KEY);
    if (raw === null) return true;
    return raw === 'true';
  } catch {
    return true;
  }
}

export default function App() {
  const rootRef = useRef<HTMLDivElement>(null);
  const heroScrollProgressRef = useRef(0);

  const [trip, setTrip] = useState<TripPlan>(loadInitialTrip);
  const [snowEnabled, setSnowEnabled] = useState<boolean>(loadSnowEnabled);
  const [myTripOpen, setMyTripOpen] = useState(false);
  const [filmModalOpen, setFilmModalOpen] = useState(false);
  const [loaderProgress, setLoaderProgress] = useState(0.15);
  const [loaderVisible, setLoaderVisible] = useState(true);
  const [introComplete, setIntroComplete] = useState(false);
  const [lampPos, setLampPos] = useState<LampScreenCoords>({ xPct: 50, yPct: 56 });
  const [toast, setToast] = useState('');

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast((prev) => (prev === msg ? '' : prev)), 3200);
  }, []);

  // Load shared trip from ?trip=<id> URL parameter if present
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const shareId = params.get('trip');
    if (!shareId || !/^[a-zA-Z0-9_-]{8,32}$/.test(shareId)) return;

    fetch(`/api/trips/${shareId}`)
      .then(async (res) => {
        if (!res.ok) throw new Error('missing');
        return (await res.json()) as { trip?: TripPlan };
      })
      .then((data) => {
        if (data.trip && Array.isArray(data.trip.days)) {
          setTrip({ ...data.trip, shareId });
          showToast(`Loaded shared trip: ${data.trip.title}`);
        }
      })
      .catch(() => {
        showToast('Shared trip link could not be loaded; showing your local trip.');
      });
  }, [showToast]);

  // Persist connected trip and snow toggle locally
  useEffect(() => {
    try {
      window.localStorage.setItem(TRIP_STORAGE_KEY, JSON.stringify(trip));
    } catch {
      // Ignore storage quota errors
    }
  }, [trip]);

  useEffect(() => {
    try {
      window.localStorage.setItem(SNOW_STORAGE_KEY, String(snowEnabled));
    } catch {
      // Ignore storage quota errors
    }
  }, [snowEnabled]);

  // Safety fallback so the loader can never remain stuck
  useEffect(() => {
    const safetyTimer = window.setTimeout(() => {
      setLoaderProgress(1);
      setLoaderVisible(false);
    }, 4500);
    return () => window.clearTimeout(safetyTimer);
  }, []);

  // GSAP ScrollTrigger transitions and subtle parallax
  useGSAP(
    () => {
      const prefersReducedMotion =
        window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (prefersReducedMotion) return;

      gsap.to('.scroll-progress-bar', {
        scaleX: 1,
        ease: 'none',
        scrollTrigger: {
          trigger: document.body,
          start: 'top top',
          end: 'bottom bottom',
          scrub: true,
        },
      });

      gsap.utils.toArray<HTMLElement>('.winter-parallax-layer').forEach((layer) => {
        gsap.fromTo(
          layer,
          { yPercent: -5 },
          {
            yPercent: 5,
            ease: 'none',
            scrollTrigger: {
              trigger: layer.parentElement ?? layer,
              start: 'top bottom',
              end: 'bottom top',
              scrub: true,
            },
          }
        );
      });

      gsap.utils.toArray<HTMLElement>('.reveal-section').forEach((el) => {
        gsap.from(el, {
          y: 12,
          opacity: 0,
          duration: 0.32,
          ease: 'power2.out',
          immediateRender: false,
          scrollTrigger: {
            trigger: el,
            start: 'top 96%',
            once: true,
          },
        });
      });
    },
    { scope: rootRef }
  );

  const scrollToSection = useCallback((targetId: string) => {
    const prefersReduced =
      window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const behavior: ScrollBehavior = prefersReduced ? 'auto' : 'smooth';
    if (targetId === 'top') {
      window.scrollTo({ top: 0, behavior });
      return;
    }
    const el = document.getElementById(targetId);
    el?.scrollIntoView({ behavior, block: 'start' });
  }, []);

  const handleSceneReady = useCallback(() => {
    setLoaderProgress(1);
    window.setTimeout(() => setLoaderVisible(false), 120);
  }, []);

  const handleSceneProgress = useCallback((fraction: number) => {
    setLoaderProgress((prev) => Math.max(prev, Math.min(1, fraction)));
  }, []);

  // --- Connected Trip Mutators ---
  const handleAddItem = useCallback((dayNumber: number, item: Omit<ItineraryItem, 'id'>) => {
    setTrip((prev) => ({
      ...prev,
      days: prev.days.map((d) =>
        d.dayNumber === dayNumber
          ? { ...d, items: [...d.items, { ...item, id: `it-${Date.now()}-${Math.random().toString(36).slice(2, 6)}` }] }
          : d
      ),
    }));
  }, []);

  const handleUpdateItem = useCallback((dayNumber: number, updated: ItineraryItem) => {
    setTrip((prev) => ({
      ...prev,
      days: prev.days.map((d) =>
        d.dayNumber === dayNumber
          ? { ...d, items: d.items.map((it) => (it.id === updated.id ? updated : it)) }
          : d
      ),
    }));
  }, []);

  const handleDeleteItem = useCallback((dayNumber: number, itemId: string) => {
    setTrip((prev) => ({
      ...prev,
      days: prev.days.map((d) =>
        d.dayNumber === dayNumber ? { ...d, items: d.items.filter((it) => it.id !== itemId) } : d
      ),
    }));
  }, []);

  const handleMoveItem = useCallback((dayNumber: number, itemId: string, dir: -1 | 1) => {
    setTrip((prev) => ({
      ...prev,
      days: prev.days.map((d) => {
        if (d.dayNumber !== dayNumber) return d;
        const idx = d.items.findIndex((i) => i.id === itemId);
        const target = idx + dir;
        if (idx < 0 || target < 0 || target >= d.items.length) return d;
        const next = [...d.items];
        const [moved] = next.splice(idx, 1);
        next.splice(target, 0, moved);
        return { ...d, items: next };
      }),
    }));
  }, []);

  const handleVoteItem = useCallback((dayNumber: number, itemId: string) => {
    setTrip((prev) => {
      const voter = prev.travelers[0]?.id ?? 'tr-1';
      return {
        ...prev,
        days: prev.days.map((d) =>
          d.dayNumber === dayNumber
            ? {
                ...d,
                items: d.items.map((it) => {
                  if (it.id !== itemId) return it;
                  const votes = it.votes ?? [];
                  const has = votes.includes(voter);
                  return {
                    ...it,
                    votes: has ? votes.filter((v) => v !== voter) : [...votes, voter],
                  };
                }),
              }
            : d
        ),
      };
    });
  }, []);

  const handleReplaceDayItems = useCallback(
    (dayNumber: number, items: ItineraryItem[], rationale: string) => {
      setTrip((prev) => ({
        ...prev,
        days: prev.days.map((d) => (d.dayNumber === dayNumber ? { ...d, items } : d)),
      }));
      showToast(`Day ${dayNumber} replanned: ${rationale}`);
    },
    [showToast]
  );

  const handleApplyRouteOrder = useCallback((dayNumber: number, orderedItems: ItineraryItem[]) => {
    setTrip((prev) => ({
      ...prev,
      days: prev.days.map((d) => (d.dayNumber === dayNumber ? { ...d, items: orderedItems } : d)),
    }));
  }, []);

  const handleAddExpense = useCallback((entry: Omit<ExpenseEntry, 'id'>) => {
    setTrip((prev) => ({
      ...prev,
      expenses: [...prev.expenses, { ...entry, id: `ex-${Date.now()}` }],
    }));
  }, []);

  const handleDeleteExpense = useCallback((expenseId: string) => {
    setTrip((prev) => ({
      ...prev,
      expenses: prev.expenses.filter((e) => e.id !== expenseId),
    }));
  }, []);

  const handleApplyChatAction = useCallback(
    (action: ProposedChatAction) => {
      if (action.type === 'remove_item' && action.targetItemId) {
        setTrip((prev) => ({
          ...prev,
          days: prev.days.map((d) => ({
            ...d,
            items: d.items.filter((i) => i.id !== action.targetItemId),
          })),
        }));
        showToast(`Removed stop: ${action.summary}`);
        return;
      }
      if (action.type === 'reschedule_item' && action.targetItemId) {
        setTrip((prev) => {
          let movedItem: ItineraryItem | null = null;
          const strippedDays = prev.days.map((d) => {
            const found = d.items.find((i) => i.id === action.targetItemId);
            if (found) {
              movedItem = {
                ...found,
                startTime: action.newStartTime || found.startTime,
                endTime: action.newEndTime || found.endTime,
              };
            }
            return { ...d, items: d.items.filter((i) => i.id !== action.targetItemId) };
          });
          if (!movedItem) return prev;
          const targetDay = action.targetDay || prev.days[0].dayNumber;
          return {
            ...prev,
            days: strippedDays.map((d) =>
              d.dayNumber === targetDay ? { ...d, items: [...d.items, movedItem!] } : d
            ),
          };
        });
        showToast(`Rescheduled: ${action.summary}`);
        return;
      }
      if (action.type === 'add_item' && action.newItem) {
        const n = action.newItem;
        const targetDay = n.dayNumber || 1;
        const refCoords = trip.destinationInfo[0] || { lat: 31.1048, lon: 77.1734 };
        handleAddItem(targetDay, {
          title: n.title,
          category: n.category,
          startTime: n.startTime || '15:00',
          endTime: n.endTime || '16:30',
          openTime: n.openTime || '09:00',
          closeTime: n.closeTime || '19:00',
          location: n.location || trip.destinations[0] || 'City Center',
          lat: n.lat ?? refCoords.lat,
          lon: n.lon ?? refCoords.lon,
          costInr: n.costInr || 0,
          indoor: n.indoor ?? true,
          description: n.description || 'Added via YaaTri AI concierge.',
          travelTip: 'Confirm timings locally before visiting.',
          ecoScore: 'Low Carbon',
          votes: [],
        });
        showToast(`Added "${n.title}" to Day ${targetDay}`);
      }
    },
    [handleAddItem, showToast, trip.destinationInfo, trip.destinations]
  );

  const handleAddExploreToItinerary = useCallback(
    (entry: ExploreEntry) => {
      handleAddItem(trip.days[0]?.dayNumber ?? 1, {
        title: entry.title,
        category: entry.kind === 'restaurant' ? 'Dining' : entry.kind === 'hidden_gem' ? 'Hidden Gem' : 'Experience',
        startTime: '15:00',
        endTime: '16:30',
        openTime: entry.openTime,
        closeTime: entry.closeTime,
        location: entry.city,
        lat: entry.lat,
        lon: entry.lon,
        costInr: entry.costInr,
        indoor: entry.indoor,
        description: entry.description,
        travelTip: entry.tagline,
        ecoScore: entry.ecoScore,
        votes: [],
      });
    },
    [handleAddItem, trip.days]
  );

  const handleToggleWishlist = useCallback((entry: ExploreEntry) => {
    setTrip((prev) => {
      const exists = prev.wishlist.some((w) => w.title === entry.title);
      if (exists) {
        return { ...prev, wishlist: prev.wishlist.filter((w) => w.title !== entry.title) };
      }
      const next: WishlistItem = {
        id: `wl-${Date.now()}`,
        title: entry.title,
        city: entry.city,
        category: entry.kind === 'restaurant' ? 'Dining' : entry.kind === 'hidden_gem' ? 'Hidden Gem' : 'Experience',
        costInr: entry.costInr,
        lat: entry.lat,
        lon: entry.lon,
        description: entry.description,
        indoor: entry.indoor,
        imageUrl: entry.imageUrl,
        imageCredit: entry.imageCredit,
      };
      return { ...prev, wishlist: [...prev.wishlist, next] };
    });
  }, []);

  const totalStopsCount = trip.days.reduce((s, d) => s + d.items.length, 0);

  return (
    <div ref={rootRef} className="reading-surface relative min-h-screen bg-ivory text-ink">
      <CinematicLoader visible={loaderVisible} progress={loaderProgress} lampPos={lampPos} />

      <CampusHeader
        savedCount={totalStopsCount}
        onOpenSchedule={() => setMyTripOpen(true)}
        onNavigate={scrollToSection}
      />

      {/* Locked Hero + ONLY the 2 allowed additions (YaaTri subtitle + post-intro bottom-right chat button) */}
      <HeroSection
        scrollProgressRef={heroScrollProgressRef}
        snowEnabled={snowEnabled}
        loaderVisible={loaderVisible}
        onLampScreenPos={setLampPos}
        onExploreTimetable={() => scrollToSection('plan')}
        onSceneReady={handleSceneReady}
        onSceneProgress={handleSceneProgress}
        onIntroComplete={() => setIntroComplete(true)}
      />

      {/* Reading sections wrapped with 3-depth fine snow & festive Christmas motifs layered strictly BEHIND content */}
      <div className="relative bg-ivory">
        <AmbientSnowCanvas enabled={snowEnabled} />
        <FestiveBackgroundDecor enabled={snowEnabled} />

        <main className="relative z-20">
          <PlanTripSection
            trip={trip}
            onTripGenerated={(next) => {
              setTrip(next);
              showToast(`Connected all sections to "${next.title}"`);
            }}
            onResetSample={() => {
              setTrip(INITIAL_SAMPLE_TRIP);
              showToast('Loaded sample winter trip: Shimla & Manali');
            }}
            onJumpToItinerary={() => scrollToSection('itinerary')}
          />

          <FestiveSectionDivider variant="star" />

          <ItinerarySection
            trip={trip}
            snowEnabled={snowEnabled}
            onToggleSnow={() => setSnowEnabled((p) => !p)}
            onAddItem={handleAddItem}
            onUpdateItem={handleUpdateItem}
            onDeleteItem={handleDeleteItem}
            onMoveItem={handleMoveItem}
            onVoteItem={handleVoteItem}
            onReplaceDayItems={handleReplaceDayItems}
          />

          <FestiveSectionDivider variant="bell" />

          <TripMapSection
            trip={trip}
            onApplyRouteOrder={handleApplyRouteOrder}
          />

          <FestiveSectionDivider variant="bauble" />

          <BudgetSection
            trip={trip}
            onUpdateBudgetCap={(nextCap) =>
              setTrip((prev) => ({ ...prev, budget: { ...prev.budget, totalInr: nextCap } }))
            }
            onAddExpense={handleAddExpense}
            onDeleteExpense={handleDeleteExpense}
          />

          <FestiveSectionDivider variant="holly" />

          <CompareSection
            onAddExpenseFromSample={(title, category, amountInr) => {
              handleAddExpense({
                title,
                category,
                amountInr,
                paidById: trip.travelers[0]?.id ?? 'tr-1',
                splitAmongIds: trip.travelers.map((t) => t.id),
                dayNumber: 1,
              });
            }}
            onSelectDestinationPreset={(name) => {
              const stops = name.split('&').map((s) => s.trim()).filter(Boolean);
              setTrip((prev) => ({ ...prev, destinations: stops }));
              scrollToSection('plan');
              showToast(`Selected ${name} — adjust dates and click Generate AI Itinerary.`);
            }}
          />

          <FestiveSectionDivider variant="star" />

          <ExploreSection
            trip={trip}
            onAddToItinerary={handleAddExploreToItinerary}
            onToggleWishlist={handleToggleWishlist}
          />

          <FestiveSectionDivider variant="bell" />

          <TripCompanionSection
            trip={trip}
            onTogglePacked={(id) =>
              setTrip((prev) => ({
                ...prev,
                packingList: prev.packingList.map((p) => (p.id === id ? { ...p, packed: !p.packed } : p)),
              }))
            }
            onAddPackingItems={(items) =>
              setTrip((prev) => ({
                ...prev,
                packingList: [
                  ...prev.packingList,
                  ...items.map((it, idx) => ({ ...it, id: `pk-${Date.now()}-${idx}`, packed: false })),
                ],
              }))
            }
            onToggleChecklist={(id) =>
              setTrip((prev) => ({
                ...prev,
                checklist: prev.checklist.map((c) => (c.id === id ? { ...c, done: !c.done } : c)),
              }))
            }
            onAddChecklistItem={(label, kind) =>
              setTrip((prev) => ({
                ...prev,
                checklist: [...prev.checklist, { id: `ck-${Date.now()}`, label, kind, done: false }],
              }))
            }
            onNavigateSection={scrollToSection}
          />
        </main>
      </div>

      <div className="relative z-30">
        <CampusFooter
          onNavigate={scrollToSection}
          onOpenSchedule={() => setMyTripOpen(true)}
          onOpenFilmPreview={() => setFilmModalOpen(true)}
          tripSummary={{
            title: trip.title,
            days: trip.days.length,
            stops: totalStopsCount,
            travelers: trip.travelers.length,
            budgetInr: trip.budget.totalInr,
          }}
          snowEnabled={snowEnabled}
          onToggleSnow={() => setSnowEnabled((p) => !p)}
        />
      </div>

      {/* Drawers & Modals */}
      <MyTripDrawer
        open={myTripOpen}
        trip={trip}
        onClose={() => setMyTripOpen(false)}
        onAddTraveler={(name) =>
          setTrip((prev) => ({
            ...prev,
            travelers: [...prev.travelers, { id: `tr-${Date.now()}`, name, role: 'Member' }],
          }))
        }
        onRemoveTraveler={(id) =>
          setTrip((prev) => {
            if (prev.travelers.length <= 1) return prev;
            const remaining = prev.travelers.filter((t) => t.id !== id);
            const fallbackId = remaining[0]?.id ?? 'tr-1';
            const fallbackSplit = remaining.map((t) => t.id);
            return {
              ...prev,
              travelers: remaining,
              expenses: prev.expenses.map((ex) => {
                const nextSplit = ex.splitAmongIds.filter((sid) => sid !== id);
                return {
                  ...ex,
                  paidById: ex.paidById === id ? fallbackId : ex.paidById,
                  splitAmongIds: nextSplit.length > 0 ? nextSplit : fallbackSplit,
                };
              }),
            };
          })
        }
        onPromoteWishlistItem={(item) => {
          handleAddItem(trip.days[0]?.dayNumber ?? 1, {
            title: item.title,
            category: item.category,
            startTime: '15:30',
            endTime: '17:00',
            openTime: '09:00',
            closeTime: '19:00',
            location: item.city,
            lat: item.lat,
            lon: item.lon,
            costInr: item.costInr,
            indoor: item.indoor,
            description: item.description,
            travelTip: 'Promoted from wishlist',
            ecoScore: 'Low Carbon',
            votes: [],
          });
          setTrip((prev) => ({ ...prev, wishlist: prev.wishlist.filter((w) => w.id !== item.id) }));
          showToast(`Moved "${item.title}" into Day 1.`);
        }}
        onRemoveWishlistItem={(id) =>
          setTrip((prev) => ({ ...prev, wishlist: prev.wishlist.filter((w) => w.id !== id) }))
        }
        onShareIdCreated={(shareId) => setTrip((prev) => ({ ...prev, shareId }))}
      />

      <FilmPreviewModal open={filmModalOpen} onClose={() => setFilmModalOpen(false)} />

      {/* Allowed Addition 2: Bottom-right AI assistant button appearing after hero intro */}
      <YaaTriChatWidget
        visible={introComplete}
        trip={trip}
        onApplyAction={handleApplyChatAction}
      />

      {/* Quiet Confirmation Toast */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-4 left-1/2 z-[60] -translate-x-1/2 rounded-sm border border-gold/55 bg-deep-forest px-5 py-2.5 font-sans text-xs font-medium text-ivory shadow-lg"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
