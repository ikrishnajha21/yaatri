import { useEffect, useState } from 'react';
import {
  Bookmark,
  Check,
  Copy,
  Download,
  Plus,
  Share2,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { YAATRI_IMAGES } from '../data/sampleTrip';
import type { TripPlan, WishlistItem } from '../types/trip';
import { downloadTripPdfGuide } from '../utils/pdfGuide';
import { formatMoney } from '../utils/tripUtils';
import { EditorialImage } from './EditorialImage';

interface MyTripDrawerProps {
  open: boolean;
  trip: TripPlan;
  onClose: () => void;
  onAddTraveler: (name: string) => void;
  onRemoveTraveler: (id: string) => void;
  onPromoteWishlistItem: (item: WishlistItem) => void;
  onRemoveWishlistItem: (id: string) => void;
  onShareIdCreated: (shareId: string) => void;
}

/**
 * Section H — My Trip Drawer (replaces MyScheduleDrawer)
 * Features:
 * 23: Group planning (add/remove travelers, roles)
 * 25: PDF Guide export (jsPDF download)
 * 34: Share links (/api/trips/share + copyable link)
 * 35: Wishlist (move saved places straight into itinerary)
 */
export function MyTripDrawer({
  open,
  trip,
  onClose,
  onAddTraveler,
  onRemoveTraveler,
  onPromoteWishlistItem,
  onRemoveWishlistItem,
  onShareIdCreated,
}: MyTripDrawerProps) {
  const [newMember, setNewMember] = useState('');
  const [sharing, setSharing] = useState(false);
  const [shareUrl, setShareUrl] = useState(
    trip.shareId ? `${window.location.origin}/?trip=${trip.shareId}` : ''
  );
  const [copied, setCopied] = useState(false);
  const [shareError, setShareError] = useState('');

  useEffect(() => {
    setShareUrl(trip.shareId ? `${window.location.origin}/?trip=${trip.shareId}` : '');
    setShareError('');
    setCopied(false);
  }, [trip.id, trip.shareId]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const totalStops = trip.days.reduce((s, d) => s + d.items.length, 0);

  const handleCreateShareLink = async () => {
    setSharing(true);
    setShareError('');
    try {
      const resp = await fetch('/api/trips/share', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ trip }),
      });
      const data = (await resp.json()) as { id?: string; sharePath?: string; error?: string };
      if (!resp.ok || !data.id) {
        setShareError(data.error || 'Could not create share link.');
        return;
      }
      onShareIdCreated(data.id);
      const url = `${window.location.origin}/${data.sharePath?.replace(/^\//, '') || `?trip=${data.id}`}`;
      setShareUrl(url);
    } catch {
      setShareError('Network error creating share link.');
    } finally {
      setSharing(false);
    }
  };

  const handleCopy = async () => {
    if (!shareUrl) return;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setShareError('Copy manually from the box below.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-night/65"
      role="dialog"
      aria-modal="true"
      aria-labelledby="mytrip-drawer-title"
      onClick={onClose}
    >
      <div
        className="flex h-full w-full max-w-md flex-col border-l border-gold/40 bg-ivory text-ink"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between bg-forest px-6 py-6 text-ivory">
          <div>
            <p className="font-sans text-xs font-medium tabular-nums text-ivory/85">
              {trip.days.length} days · {totalStops} stops · {trip.travelers.length} travelers
            </p>
            <h2 id="mytrip-drawer-title" className="mt-1 font-display text-3xl font-normal">
              My Trip
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close my trip"
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-sm text-ivory hover:bg-ivory/15"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 space-y-7 overflow-y-auto p-6">
          {/* Group Planning (Feature 23) */}
          <section>
            <h3 className="flex items-center gap-2 font-sans text-xs font-semibold text-forest">
              <Users className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Group Travelers ({trip.travelers.length})</span>
            </h3>
            <ul className="mt-2.5 divide-y divide-ink/12 font-sans text-xs">
              {trip.travelers.map((m) => (
                <li key={m.id} className="flex items-center justify-between py-2">
                  <div>
                    <span className="font-semibold text-ink">{m.name}</span>
                    <span className="ml-2 text-ink/60">{m.role}</span>
                  </div>
                  {trip.travelers.length > 1 && m.role !== 'Organizer' && (
                    <button
                      type="button"
                      onClick={() => onRemoveTraveler(m.id)}
                      aria-label={`Remove ${m.name}`}
                      className="cursor-pointer text-ink/50 hover:text-burgundy"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </li>
              ))}
            </ul>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!newMember.trim()) return;
                onAddTraveler(newMember.trim());
                setNewMember('');
              }}
              className="mt-3 flex gap-2"
            >
              <input
                type="text"
                placeholder="Invite traveler name..."
                value={newMember}
                onChange={(e) => setNewMember(e.target.value)}
                className="h-9 flex-1 rounded-sm border border-ink/25 bg-ivory px-3 font-sans text-xs text-ink"
              />
              <button
                type="submit"
                className="inline-flex h-9 cursor-pointer items-center gap-1 rounded-sm bg-forest px-3 font-sans text-xs font-medium text-ivory"
              >
                <Plus className="h-3.5 w-3.5" /> Add
              </button>
            </form>
          </section>

          {/* Share Link (Feature 34) */}
          <section className="border-t border-ink/12 pt-5">
            <h3 className="flex items-center gap-2 font-sans text-xs font-semibold text-forest">
              <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Shareable Trip Link</span>
            </h3>
            <p className="mt-1 font-serif text-xs text-ink/75">
              Save a snapshot link anyone in your group can open to load this trip.
            </p>
            <button
              type="button"
              disabled={sharing}
              onClick={handleCreateShareLink}
              className="mt-3 inline-flex cursor-pointer items-center gap-2 rounded-sm border border-forest px-4 py-2 font-sans text-xs font-medium text-forest hover:bg-forest hover:text-ivory disabled:opacity-60"
            >
              <Share2 className="h-3.5 w-3.5" />
              <span>{sharing ? 'Creating link...' : shareUrl ? 'Refresh Share Link' : 'Create Share Link'}</span>
            </button>
            {shareUrl && (
              <div className="mt-2.5 flex items-center gap-2">
                <input
                  readOnly
                  value={shareUrl}
                  aria-label="Share URL"
                  className="h-9 flex-1 rounded-sm border border-ink/25 bg-ivory px-2.5 font-sans text-[11px] text-ink"
                />
                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex h-9 cursor-pointer items-center gap-1 rounded-sm bg-burgundy px-3 font-sans text-xs font-medium text-ivory"
                >
                  {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                  <span>{copied ? 'Copied' : 'Copy'}</span>
                </button>
              </div>
            )}
            {shareError && <p className="mt-2 font-sans text-xs text-burgundy">{shareError}</p>}
          </section>

          {/* Wishlist (Feature 35) */}
          <section className="border-t border-ink/12 pt-5">
            <h3 className="flex items-center gap-2 font-sans text-xs font-semibold text-forest">
              <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Saved Wishlist ({trip.wishlist.length})</span>
            </h3>
            {trip.wishlist.length === 0 ? (
              <div className="mt-3 overflow-hidden rounded-sm border border-ink/12">
                <EditorialImage
                  src={YAATRI_IMAGES.journalEmpty.src}
                  alt="Travel journal waiting for saved places"
                  className="aspect-[16/9] w-full"
                />
                <p className="p-3 text-center font-serif text-xs text-ink/70">
                  Save hidden gems or cafés from Explore to build your wishlist.
                </p>
              </div>
            ) : (
              <ul className="mt-3 divide-y divide-ink/12">
                {trip.wishlist.map((w) => (
                  <li key={w.id} className="flex items-start justify-between gap-3 py-3">
                    <div className="min-w-0">
                      <p className="font-sans text-xs font-semibold text-ink">{w.title}</p>
                      <p className="font-serif text-xs text-ink/70">
                        {w.city} · {w.category} · {formatMoney(w.costInr)}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onPromoteWishlistItem(w)}
                        className="cursor-pointer rounded-sm bg-forest px-2.5 py-1 font-sans text-[11px] font-medium text-ivory hover:bg-deep-forest whitespace-nowrap"
                      >
                        Add to Day 1
                      </button>
                      <button
                        type="button"
                        onClick={() => onRemoveWishlistItem(w.id)}
                        aria-label={`Remove ${w.title} from wishlist`}
                        className="cursor-pointer p-1 text-ink/50 hover:text-burgundy"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        {/* Footer Action: PDF Travel Guide (Feature 25) */}
        <div className="flex items-center justify-between gap-3 border-t border-ink/15 bg-ivory px-6 py-5">
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer font-sans text-xs font-medium text-ink/75 hover:text-ink"
          >
            Close
          </button>
          <button
            type="button"
            data-testid="download-pdf-btn"
            onClick={() => downloadTripPdfGuide(trip)}
            className="inline-flex cursor-pointer items-center gap-2 rounded-sm bg-burgundy px-5 py-2.5 font-sans text-xs font-medium text-ivory transition-colors hover:bg-burgundy/90 whitespace-nowrap"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Download PDF Guide</span>
          </button>
        </div>
      </div>
    </div>
  );
}
