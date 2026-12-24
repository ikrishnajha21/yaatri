import { useEffect, useRef, useState } from 'react';
import { Check, MessageSquare, Send, X } from 'lucide-react';
import type { ProposedChatAction, TripPlan } from '../types/trip';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  proposedAction?: ProposedChatAction | null;
  actionStatus?: 'pending' | 'applied' | 'dismissed';
}

interface YaaTriChatWidgetProps {
  visible: boolean;
  trip: TripPlan;
  onApplyAction: (action: ProposedChatAction) => void;
}

const STARTER_PROMPTS = [
  'Suggest a quiet café swap for Day 1',
  'Move Viceregal Lodge after 10:00 AM',
  'Add a souvenir craft stop on Day 2',
];

/**
 * Floating YaaTri AI assistant button + chat drawer (Feature 2).
 * Appears ONLY after the hero intro completes, positioned cleanly in the bottom-right corner
 * without covering the hero title or carousel model.
 * All trip edits require explicit user confirmation via Confirm / Cancel.
 */
export function YaaTriChatWidget({ visible, trip, onApplyAction }: YaaTriChatWidgetProps) {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      text: `Namaste — I am YaaTri, your concierge for "${trip.title}". Ask me to add, remove, or reschedule any stop and I will ask for your confirmation before editing.`,
    },
  ]);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMessages((prev) =>
      prev.map((m) =>
        m.id === 'welcome'
          ? {
              ...m,
              text: `Namaste — I am YaaTri, your concierge for "${trip.title}". Ask me to add, remove, or reschedule any stop and I will ask for your confirmation before editing.`,
            }
          : m
      )
    );
  }, [trip.title]);

  useEffect(() => {
    if (open) {
      endRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  const sendMessage = async (rawText: string) => {
    const trimmed = rawText.trim();
    if (!trimmed || sending) return;
    setErrorMsg('');
    setInput('');

    const userMsg: ChatMessage = { id: `u-${Date.now()}`, role: 'user', text: trimmed };
    const nextHistory = [...messages, userMsg].slice(-10);
    setMessages((prev) => [...prev, userMsg]);
    setSending(true);

    try {
      const tripContext = {
        title: trip.title,
        destinations: trip.destinations,
        startDate: trip.startDate,
        endDate: trip.endDate,
        season: trip.season,
        budgetCapInr: trip.budget.totalInr,
        travelersCount: trip.travelers.length,
        days: trip.days.map((d) => ({
          dayNumber: d.dayNumber,
          date: d.date,
          city: d.city,
          items: d.items.map((it) => ({
            id: it.id,
            title: it.title,
            category: it.category,
            startTime: it.startTime,
            endTime: it.endTime,
            openTime: it.openTime,
            closeTime: it.closeTime,
            location: it.location,
            costInr: it.costInr,
            indoor: it.indoor,
          })),
        })),
      };

      const resp = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: trimmed,
          history: nextHistory.map((m) => ({ role: m.role, text: m.text })),
          tripContext,
        }),
      });

      const data = (await resp.json()) as {
        reply?: string;
        proposedAction?: ProposedChatAction | null;
        error?: string;
      };

      if (!resp.ok) {
        setErrorMsg(data.error || 'Could not reach YaaTri assistant right now.');
        return;
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          text: data.reply || 'Here is what I found for your itinerary.',
          proposedAction: data.proposedAction ?? null,
          actionStatus: data.proposedAction ? 'pending' : undefined,
        },
      ]);
    } catch {
      setErrorMsg('Network error reaching the AI assistant. Please try again.');
    } finally {
      setSending(false);
    }
  };

  const handleConfirm = (msgId: string, action: ProposedChatAction) => {
    if (
      (action.type === 'remove_item' || action.type === 'reschedule_item') &&
      action.targetItemId
    ) {
      const exists = trip.days.some((d) => d.items.some((i) => i.id === action.targetItemId));
      if (!exists) {
        setErrorMsg('That stop is no longer in your itinerary.');
        setMessages((prev) =>
          prev.map((m) => (m.id === msgId ? { ...m, actionStatus: 'dismissed' } : m))
        );
        return;
      }
    }
    onApplyAction(action);
    setMessages((prev) =>
      prev.map((m) => (m.id === msgId ? { ...m, actionStatus: 'applied' } : m))
    );
  };

  const handleDismiss = (msgId: string) => {
    setMessages((prev) =>
      prev.map((m) => (m.id === msgId ? { ...m, actionStatus: 'dismissed' } : m))
    );
  };

  if (!visible && !open) return null;

  return (
    <div className="fixed right-4 bottom-4 z-50 sm:right-6 sm:bottom-6">
      {!open ? (
        <button
          type="button"
          data-testid="yaatri-chat-toggle"
          onClick={() => setOpen(true)}
          aria-label="Open YaaTri AI travel assistant"
          className="inline-flex cursor-pointer items-center gap-2 rounded-sm border border-gold/55 bg-deep-forest px-4 py-2.5 font-sans text-xs font-medium text-ivory shadow-lg transition-colors hover:bg-burgundy whitespace-nowrap"
        >
          <MessageSquare className="h-4 w-4 text-gold" aria-hidden="true" />
          <span>Ask YaaTri</span>
        </button>
      ) : (
        <div
          role="dialog"
          aria-modal="false"
          aria-label="YaaTri AI travel assistant"
          className="flex h-[min(520px,80vh)] w-[min(370px,calc(100vw-2rem))] flex-col overflow-hidden rounded-sm border border-gold/55 bg-ivory text-ink shadow-2xl"
        >
          {/* Forest Header */}
          <div className="flex items-center justify-between border-b border-gold/40 bg-forest px-4 py-3 text-ivory">
            <div>
              <p className="font-display text-lg font-normal leading-tight text-ivory">YaaTri Concierge</p>
              <p className="font-sans text-[11px] text-ivory/80 truncate max-w-[260px]">
                Connected · {trip.title}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close YaaTri assistant"
              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-sm text-ivory hover:bg-ivory/15"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Messages */}
          <div className="flex-1 space-y-3 overflow-y-auto px-4 py-4">
            {messages.map((m) => (
              <div key={m.id} className={m.role === 'user' ? 'flex justify-end' : 'flex flex-col items-start'}>
                <div
                  className={`max-w-[88%] rounded-sm px-3.5 py-2.5 font-serif text-sm leading-relaxed ${
                    m.role === 'user'
                      ? 'bg-forest text-ivory'
                      : 'border border-ink/15 bg-ivory text-ink'
                  }`}
                >
                  {m.text}
                </div>

                {m.proposedAction && (
                  <div className="mt-2 w-full max-w-[92%] rounded-sm border border-gold/60 bg-deep-forest/5 p-3 font-sans text-xs text-ink">
                    <p className="font-semibold text-forest">
                      Confirm change · {m.proposedAction.type.replace('_', ' ')}
                    </p>
                    <p className="mt-1 font-serif text-xs text-ink/85">{m.proposedAction.summary}</p>
                    {m.actionStatus === 'pending' && (
                      <div className="mt-2.5 flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleConfirm(m.id, m.proposedAction!)}
                          className="inline-flex cursor-pointer items-center gap-1 rounded-sm bg-burgundy px-3 py-1.5 text-[11px] font-medium text-ivory hover:bg-burgundy/90"
                        >
                          <Check className="h-3 w-3" aria-hidden="true" />
                          <span>Confirm</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDismiss(m.id)}
                          className="cursor-pointer rounded-sm border border-ink/25 px-3 py-1.5 text-[11px] font-medium text-ink/80 hover:bg-ink/5"
                        >
                          Cancel
                        </button>
                      </div>
                    )}
                    {m.actionStatus === 'applied' && (
                      <p className="mt-2 text-[11px] font-medium text-forest">Applied to your itinerary.</p>
                    )}
                    {m.actionStatus === 'dismissed' && (
                      <p className="mt-2 text-[11px] text-ink/60">Cancelled — itinerary unchanged.</p>
                    )}
                  </div>
                )}
              </div>
            ))}

            {sending && (
              <p className="font-serif text-xs italic text-ink/65">Consulting your itinerary...</p>
            )}
            {errorMsg && (
              <p role="alert" className="rounded-sm border border-burgundy/40 bg-burgundy/10 px-3 py-2 font-sans text-xs text-burgundy">
                {errorMsg}
              </p>
            )}
            <div ref={endRef} />
          </div>

          {/* Starter Prompts */}
          {messages.length <= 2 && (
            <div className="flex flex-wrap gap-1.5 border-t border-ink/10 px-4 py-2">
              {STARTER_PROMPTS.map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => sendMessage(p)}
                  className="cursor-pointer rounded-sm border border-ink/18 px-2.5 py-1 font-sans text-[11px] text-forest transition-colors hover:border-gold hover:text-burgundy"
                >
                  {p}
                </button>
              ))}
            </div>
          )}

          {/* Input */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage(input);
            }}
            className="flex items-center gap-2 border-t border-ink/15 bg-ivory px-3 py-2.5"
          >
            <label htmlFor="yaatri-chat-input" className="sr-only">
              Ask YaaTri about your trip
            </label>
            <input
              id="yaatri-chat-input"
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Add, move, or ask about a stop..."
              className="h-9 flex-1 rounded-sm border border-ink/25 bg-ivory px-3 font-sans text-xs text-ink placeholder:text-ink/50 focus:border-forest focus:outline-none"
            />
            <button
              type="submit"
              disabled={sending || !input.trim()}
              aria-label="Send message"
              className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-sm bg-burgundy text-ivory transition-colors hover:bg-burgundy/90 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Send className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
