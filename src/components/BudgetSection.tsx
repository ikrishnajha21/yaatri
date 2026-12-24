import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Plus,
  RefreshCw,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { ExpenseEntry, TripPlan } from '../types/trip';
import {
  computeBudgetSummary,
  computeExpenseSettlements,
  formatMoney,
} from '../utils/tripUtils';

interface BudgetSectionProps {
  trip: TripPlan;
  onUpdateBudgetCap: (nextCap: number) => void;
  onAddExpense: (entry: Omit<ExpenseEntry, 'id'>) => void;
  onDeleteExpense: (expenseId: string) => void;
}

const FX_OPTIONS = ['INR', 'USD', 'EUR', 'GBP', 'JPY', 'CHF', 'SGD', 'AED', 'THB'];

/**
 * Section D — Budget & Group Splitter
 * Features:
 * 3: AI budget optimiser (/api/ai/optimize-budget)
 * 14: Cost estimator (category & per-traveler)
 * 15: Dashboard (Recharts bar comparison chart)
 * 16: Overrun alerts (explicit warning text when over cap)
 * 17: Group splitter (debt-simplified settlement transfers)
 * 18: Live currency converter via Frankfurter API
 */
export function BudgetSection({
  trip,
  onUpdateBudgetCap,
  onAddExpense,
  onDeleteExpense,
}: BudgetSectionProps) {
  const [displayCurrency, setDisplayCurrency] = useState('INR');
  const [rates, setRates] = useState<Record<string, number>>({ INR: 1 });
  const [fxMeta, setFxMeta] = useState('Default INR');

  // Expense form
  const [exTitle, setExTitle] = useState('');
  const [exCat, setExCat] = useState<ExpenseEntry['category']>('Food');
  const [exAmount, setExAmount] = useState(1200);
  const [exPaidBy, setExPaidBy] = useState(trip.travelers[0]?.id ?? 'tr-1');

  // AI Optimizer state
  const [optTarget, setOptTarget] = useState(Math.round(trip.budget.totalInr * 0.85));
  const [optLoading, setOptLoading] = useState(false);
  const [optError, setOptError] = useState('');
  const [optResult, setOptResult] = useState<{
    summary: string;
    totalEstimatedSavingsInr: number;
    recommendations: Array<{ category: string; suggestion: string; savingsInr: number; tradeoff: string }>;
  } | null>(null);

  useEffect(() => {
    if (!trip.travelers.some((t) => t.id === exPaidBy)) {
      setExPaidBy(trip.travelers[0]?.id ?? 'tr-1');
    }
  }, [trip.travelers, exPaidBy]);

  useEffect(() => {
    setOptTarget(Math.round(trip.budget.totalInr * 0.85));
  }, [trip.id, trip.budget.totalInr]);

  useEffect(() => {
    fetch('/api/currency?base=INR')
      .then(async (res) => {
        if (!res.ok) throw new Error('fx');
        return (await res.json()) as { rates?: Record<string, number>; date?: string };
      })
      .then((data) => {
        if (data.rates) {
          setRates({ INR: 1, ...data.rates });
          setFxMeta(`Live Frankfurter FX · ${data.date || 'today'}`);
        }
      })
      .catch(() => {
        setFxMeta('FX offline — displaying INR');
      });
  }, []);

  const rate = rates[displayCurrency] ?? 1;
  const summary = useMemo(() => computeBudgetSummary(trip), [trip]);
  const settlements = useMemo(() => computeExpenseSettlements(trip), [trip]);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const numeric = Number(exAmount);
    if (!exTitle.trim() || !Number.isFinite(numeric) || numeric <= 0) return;
    onAddExpense({
      title: exTitle.trim(),
      category: exCat,
      amountInr: Math.round(numeric),
      paidById: exPaidBy || trip.travelers[0]?.id || 'tr-1',
      splitAmongIds: trip.travelers.map((t) => t.id),
      dayNumber: 1,
    });
    setExTitle('');
  };

  const handleOptimize = async () => {
    setOptLoading(true);
    setOptError('');
    try {
      const resp = await fetch('/api/ai/optimize-budget', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          targetBudgetInr: optTarget,
          tripSummary: {
            title: trip.title,
            currentActualInr: summary.totalActual,
            categoryRows: summary.categoryRows,
            travelers: trip.travelers.length,
          },
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        setOptError(data.error || 'Could not run budget optimizer.');
        return;
      }
      setOptResult(data);
    } catch {
      setOptError('Network error reaching AI budget optimizer.');
    } finally {
      setOptLoading(false);
    }
  };

  return (
    <section
      id="budget"
      aria-labelledby="budget-heading"
      className="relative border-t border-ink/10 py-20 text-ink lg:py-24"
    >
      <div className="mx-auto max-w-7xl px-6 lg:px-10">
        {/* Header */}
        <div className="reveal-section flex flex-col justify-between gap-5 border-b border-ink/15 pb-7 lg:flex-row lg:items-end">
          <div>
            <p className="font-sans text-xs font-semibold text-forest">
              Connected Cost Estimator · Live Frankfurter FX
            </p>
            <h2 id="budget-heading" className="mt-2 font-display text-3xl font-normal text-ink sm:text-5xl">
              Budget &amp; Group Splitter
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-3 font-sans text-xs">
            <label htmlFor="fx-select" className="text-ink/70">Display currency</label>
            <select
              id="fx-select"
              value={displayCurrency}
              onChange={(e) => setDisplayCurrency(e.target.value)}
              className="h-9 cursor-pointer rounded-sm border border-ink/25 bg-ivory px-3 font-sans text-xs font-medium text-ink"
            >
              {FX_OPTIONS.map((code) => (
                <option key={code} value={code} disabled={code !== 'INR' && !rates[code]}>
                  {code}
                </option>
              ))}
            </select>
            <span className="inline-flex items-center gap-1 text-ink/65">
              <RefreshCw className="h-3 w-3 text-forest" aria-hidden="true" />
              {fxMeta}
            </span>
          </div>
        </div>

        {/* Overrun Alert Banner (Feature 16) */}
        {(summary.isOverBudget || summary.overCategories.length > 0) && (
          <div
            role="alert"
            className="mt-6 flex items-start gap-3 rounded-sm border border-burgundy/50 bg-burgundy/10 px-5 py-4 font-sans text-sm text-ink"
          >
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-burgundy" aria-hidden="true" />
            <div>
              <p className="font-semibold text-burgundy">
                {summary.isOverBudget
                  ? `Budget overrun: ${summary.overrunPct}% over cap (${formatMoney(summary.totalActual - summary.totalCap, displayCurrency, rate)} over)`
                  : `Category warning: ${summary.overCategories.map((c) => c.name).join(', ')} exceeded estimate`}
              </p>
              <p className="mt-0.5 font-serif text-xs text-ink/80">
                Use the AI Budget Optimizer below to discover concrete savings swaps or adjust your target cap.
              </p>
            </div>
          </div>
        )}

        {/* Top KPI Row */}
        <div className="mt-7 grid grid-cols-2 gap-4 lg:grid-cols-4">
          <div className="matte-card rounded-sm p-5">
            <p className="font-sans text-xs text-ink/65">Total Budget Cap</p>
            <p className="mt-1 font-display text-2xl font-normal tabular-nums text-ink">
              {formatMoney(summary.totalCap, displayCurrency, rate)}
            </p>
            <input
              aria-label="Adjust total budget cap INR"
              type="number"
              step={1000}
              min={2000}
              value={trip.budget.totalInr}
              onChange={(e) => onUpdateBudgetCap(Math.max(2000, Number(e.target.value) || 2000))}
              className="mt-2 h-8 w-full rounded-sm border border-ink/20 bg-ivory px-2 font-sans text-xs tabular-nums text-ink"
            />
          </div>
          <div className="matte-card rounded-sm p-5">
            <p className="font-sans text-xs text-ink/65">Logged Spend</p>
            <p className="mt-1 font-display text-2xl font-normal tabular-nums text-forest">
              {formatMoney(summary.totalActual, displayCurrency, rate)}
            </p>
            <p className="mt-2 font-sans text-[11px] tabular-nums text-ink/65">
              Itinerary estimate: {formatMoney(summary.itineraryPlannedTotal, displayCurrency, rate)}
            </p>
          </div>
          <div className="matte-card rounded-sm p-5">
            <p className="font-sans text-xs text-ink/65">Remaining</p>
            <p
              className={`mt-1 font-display text-2xl font-normal tabular-nums ${
                summary.remaining < 0 ? 'text-burgundy' : 'text-forest'
              }`}
            >
              {formatMoney(summary.remaining, displayCurrency, rate)}
            </p>
            <p className="mt-2 font-sans text-[11px] text-ink/65">
              {summary.remaining < 0 ? 'Over limit' : 'Within budget'}
            </p>
          </div>
          <div className="matte-card rounded-sm p-5">
            <p className="font-sans text-xs text-ink/65">Per Traveler ({trip.travelers.length})</p>
            <p className="mt-1 font-display text-2xl font-normal tabular-nums text-ink">
              {formatMoney(summary.perTravelerActual, displayCurrency, rate)}
            </p>
            <p className="mt-2 font-sans text-[11px] text-ink/65">Equal split baseline</p>
          </div>
        </div>

        {/* Chart + Group Splitter */}
        <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-[1.25fr_0.75fr]">
          {/* Recharts Dashboard (Feature 15) */}
          <div className="matte-card rounded-sm p-6">
            <h3 className="font-display text-2xl font-normal text-ink">Category Cap vs. Logged Spend</h3>
            <p className="mt-1 font-serif text-xs text-ink/70">Values displayed in {displayCurrency} (base INR)</p>
            <div className="mt-5 h-[280px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={summary.categoryRows.map((r) => ({
                    ...r,
                    capConv: Math.round(r.cap * rate),
                    actualConv: Math.round(r.actual * rate),
                  }))}
                  margin={{ top: 8, right: 12, left: 0, bottom: 8 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--color-ink)" strokeOpacity={0.12} />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: 'var(--color-ink)' }} />
                  <YAxis tick={{ fontSize: 11, fill: 'var(--color-ink)' }} />
                  <Tooltip
                    formatter={(val) => formatMoney(Number(val ?? 0), displayCurrency, 1)}
                    contentStyle={{
                      backgroundColor: 'var(--color-ivory)',
                      border: '1px solid var(--color-gold)',
                      borderRadius: '2px',
                      color: 'var(--color-ink)',
                      fontSize: '12px',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Bar dataKey="capConv" name={`Estimate (${displayCurrency})`} fill="var(--color-gold)" radius={[2, 2, 0, 0]} />
                  <Bar dataKey="actualConv" name={`Logged (${displayCurrency})`} fill="var(--color-forest)" radius={[2, 2, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Group Splitter (Feature 17) */}
          <div className="matte-card rounded-sm p-6">
            <h3 className="font-display text-2xl font-normal text-ink">Group Expense Splitter</h3>
            <p className="mt-1 font-serif text-xs text-ink/70">Minimum-transfer settlement across {trip.travelers.length} travelers.</p>

            <div className="mt-4 divide-y divide-ink/12 font-sans text-xs">
              {settlements.balances.map((b) => (
                <div key={b.id} className="flex items-center justify-between py-2.5 tabular-nums">
                  <span className="font-medium text-ink">{b.name}</span>
                  <span className={b.net >= 0 ? 'text-forest font-semibold' : 'text-burgundy font-semibold'}>
                    {b.net >= 0 ? 'Gets back ' : 'Owes '}
                    {formatMoney(Math.abs(b.net), displayCurrency, rate)}
                  </span>
                </div>
              ))}
            </div>

            <div className="mt-4 border-t border-ink/12 pt-4">
              <p className="font-sans text-xs font-semibold text-forest">Suggested Settlements</p>
              {settlements.transfers.length === 0 ? (
                <p className="mt-1 font-serif text-xs text-ink/70">Everyone is settled up.</p>
              ) : (
                <ul className="mt-2 space-y-2 font-sans text-xs tabular-nums">
                  {settlements.transfers.map((t, i) => (
                    <li key={i} className="flex items-center justify-between rounded-sm bg-forest/6 px-3 py-2">
                      <span className="inline-flex items-center gap-1.5 text-ink">
                        <strong>{t.fromName}</strong>
                        <ArrowRight className="h-3 w-3 text-forest" aria-hidden="true" />
                        <strong>{t.toName}</strong>
                      </span>
                      <span className="font-semibold text-burgundy">
                        {formatMoney(t.amountInr, displayCurrency, rate)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>

        {/* Add Expense + Expense Log + AI Budget Optimizer */}
        <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-2">
          <div className="matte-card rounded-sm p-6">
            <h3 className="font-display text-2xl font-normal text-ink">Expense Ledger</h3>
            <form onSubmit={handleAdd} className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-[1.4fr_0.8fr_0.8fr_auto]">
              <input
                type="text"
                placeholder="e.g. Ridge hot chocolate"
                value={exTitle}
                onChange={(e) => setExTitle(e.target.value)}
                className="h-9 rounded-sm border border-ink/25 bg-ivory px-3 font-sans text-xs text-ink"
              />
              <select
                aria-label="Expense category"
                value={exCat}
                onChange={(e) => setExCat(e.target.value as ExpenseEntry['category'])}
                className="h-9 rounded-sm border border-ink/25 bg-ivory px-2 font-sans text-xs text-ink"
              >
                {(['Flights', 'Stays', 'Food', 'Activities', 'Transit', 'Other'] as const).map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
              <input
                type="number"
                min={1}
                aria-label="Expense amount INR"
                value={exAmount}
                onChange={(e) => setExAmount(Math.max(0, Number(e.target.value) || 0))}
                className="h-9 rounded-sm border border-ink/25 bg-ivory px-2 font-sans text-xs tabular-nums text-ink"
              />
              <button
                type="submit"
                className="inline-flex h-9 cursor-pointer items-center justify-center gap-1 rounded-sm bg-forest px-3 font-sans text-xs font-medium text-ivory hover:bg-deep-forest whitespace-nowrap"
              >
                <Plus className="h-3.5 w-3.5" /> Add
              </button>
            </form>
            <div className="mt-2 flex items-center gap-2 font-sans text-[11px] text-ink/70">
              <span>Paid by:</span>
              <select
                aria-label="Paid by traveler"
                value={exPaidBy}
                onChange={(e) => setExPaidBy(e.target.value)}
                className="rounded-sm border border-ink/20 bg-ivory px-2 py-0.5 text-ink"
              >
                {trip.travelers.map((t) => (
                  <option key={t.id} value={t.id}>{t.name}</option>
                ))}
              </select>
            </div>

            <ul className="mt-4 divide-y divide-ink/12 font-sans text-xs">
              {trip.expenses.map((ex) => {
                const payer = trip.travelers.find((t) => t.id === ex.paidById)?.name ?? 'Group';
                return (
                  <li key={ex.id} className="flex items-center justify-between gap-2 py-2.5">
                    <div>
                      <p className="font-medium text-ink">{ex.title}</p>
                      <p className="text-[11px] text-ink/65">{ex.category} · Paid by {payer}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold tabular-nums text-ink">
                        {formatMoney(ex.amountInr, displayCurrency, rate)}
                      </span>
                      <button
                        type="button"
                        onClick={() => onDeleteExpense(ex.id)}
                        aria-label={`Remove expense ${ex.title}`}
                        className="cursor-pointer text-ink/50 hover:text-burgundy"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>

          {/* AI Budget Optimizer (Feature 3) */}
          <div className="rounded-sm border border-gold/45 bg-deep-forest p-6 text-ivory">
            <h3 className="flex items-center gap-2 font-display text-2xl font-normal text-ivory">
              <Sparkles className="h-4 w-4 text-gold" aria-hidden="true" />
              <span>AI Budget Optimizer</span>
            </h3>
            <p className="mt-1 font-serif text-xs text-ivory/82">
              Pick a target INR budget and Gemini will identify concrete, realistic savings swaps.
            </p>

            <div className="mt-4 flex flex-wrap items-center gap-3">
              <input
                type="number"
                step={1000}
                min={2000}
                aria-label="Target budget INR"
                value={optTarget}
                onChange={(e) => setOptTarget(Math.max(2000, Number(e.target.value) || 2000))}
                className="h-10 w-36 rounded-sm border border-ivory/30 bg-ivory px-3 font-sans text-sm tabular-nums text-ink"
              />
              <button
                type="button"
                disabled={optLoading}
                onClick={handleOptimize}
                className="h-10 cursor-pointer rounded-sm bg-burgundy px-5 font-sans text-xs font-medium text-ivory hover:bg-burgundy/90 disabled:opacity-60 whitespace-nowrap"
              >
                {optLoading ? 'Analyzing...' : 'Optimize to Target'}
              </button>
            </div>

            {optError && (
              <p className="mt-4 rounded-sm border border-ivory/30 bg-burgundy/40 px-3 py-2 font-sans text-xs text-ivory">
                {optError}
              </p>
            )}

            {optResult && (
              <div className="mt-5 space-y-3 border-t border-ivory/15 pt-4">
                <p className="font-serif text-sm text-ivory/90">{optResult.summary}</p>
                <p className="font-sans text-xs font-semibold tabular-nums text-gold">
                  Estimated total savings: {formatMoney(optResult.totalEstimatedSavingsInr, displayCurrency, rate)}
                </p>
                <ul className="space-y-2">
                  {optResult.recommendations.map((rec, i) => (
                    <li key={i} className="rounded-sm bg-forest/70 px-3.5 py-2.5 font-sans text-xs">
                      <div className="flex justify-between gap-2 font-semibold text-ivory">
                        <span>{rec.category}</span>
                        <span className="tabular-nums text-gold">-{formatMoney(rec.savingsInr, displayCurrency, rate)}</span>
                      </div>
                      <p className="mt-1 font-serif text-ivory/88">{rec.suggestion}</p>
                      <p className="mt-0.5 text-[11px] text-ivory/70">Trade-off: {rec.tradeoff}</p>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
