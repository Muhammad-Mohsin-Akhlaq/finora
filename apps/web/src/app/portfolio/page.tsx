"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { AlertTriangle, PlusCircle, Lock } from "lucide-react";
import { apiFetch, getToken } from "@/lib/api";

interface PortfolioItem {
  portfolioId: number;
  portfolioName: string;
  portfolioType: string;
  institutionName: string | null;
  baseCurrency: string;
  cashAccounts: Array<{
    cashAccountId: number;
    accountName: string;
    currency: string;
    balance: string;
  }>;
}

interface HoldingItem {
  symbolId: number;
  symbol: string;
  name: string;
  quantity: number;
  averageCost: number;
  currentPrice: number;
  totalCost: number;
  currentValue: number;
  unrealizedPnL: number;
  unrealizedPnLPercentage: number;
}

interface LookThroughItem {
  symbol: string;
  name: string;
  directValue: number;
  indirectValue: number;
  totalValue: number;
  weightPercent: number;
  concentrationAlert: boolean;
}

export default function PortfolioPage() {
  const [hasToken, setHasToken] = useState<boolean | null>(null);
  const [portfolios, setPortfolios] = useState<PortfolioItem[]>([]);
  const [selectedPortfolioId, setSelectedPortfolioId] = useState<number | null>(null);
  const [holdings, setHoldings] = useState<HoldingItem[]>([]);
  const [lookThrough, setLookThrough] = useState<LookThroughItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [tradeError, setTradeError] = useState("");

  // Trade form
  const [symbol, setSymbol] = useState("MEBL");
  const [qty, setQty] = useState(100);
  const [price, setPrice] = useState(246);
  const [submitting, setSubmitting] = useState(false);

  const loadPortfolioData = useCallback(async () => {
    setLoading(true);
    try {
      const pRes = await apiFetch<{ portfolios: PortfolioItem[] }>("/api/v1/portfolios");
      setPortfolios(pRes.portfolios);
      const firstId = selectedPortfolioId ?? pRes.portfolios[0]?.portfolioId ?? null;
      setSelectedPortfolioId(firstId);

      if (firstId) {
        const [hRes, ltRes] = await Promise.all([
          apiFetch<{ holdings: HoldingItem[] }>(`/api/v1/portfolios/${firstId}/holdings/stocks`),
          apiFetch<{ exposures: LookThroughItem[] }>("/api/v1/analytics/look-through"),
        ]);
        setHoldings(hRes.holdings);
        setLookThrough(ltRes.exposures);
      } else {
        setHoldings([]);
        setLookThrough([]);
      }
    } catch {
      setHoldings([]);
    } finally {
      setLoading(false);
    }
  }, [selectedPortfolioId]);

  useEffect(() => {
    const token = getToken();
    if (!token) {
      setHasToken(false);
      setLoading(false);
      return;
    }
    setHasToken(true);
    loadPortfolioData();
  }, [loadPortfolioData]);

  const handleAddTrade = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPortfolioId) return;
    setTradeError("");
    setSubmitting(true);
    try {
      await apiFetch("/api/v1/trades/stocks", {
        method: "POST",
        body: JSON.stringify({
          portfolioId: selectedPortfolioId,
          symbol: symbol.trim().toUpperCase(),
          tradeType: "BUY",
          tradeDate: new Date().toISOString().slice(0, 10),
          quantity: Number(qty),
          pricePerShare: Number(price),
        }),
      });
      await loadPortfolioData();
    } catch (err) {
      setTradeError(err instanceof Error ? err.message : "Failed to record trade");
    } finally {
      setSubmitting(false);
    }
  };

  if (hasToken === false) {
    return (
      <div className="mx-auto max-w-lg py-16 text-center">
        <div className="rounded-3xl border border-slate-800 bg-slate-900/70 p-8">
          <Lock className="mx-auto h-8 w-8 text-emerald-400" />
          <h1 className="mt-4 text-2xl font-bold text-white">
            Sign In to Access Your Portfolio
          </h1>
          <p className="mt-2 text-sm text-slate-400">
            Your holdings, trades, cash balances, and look-through analytics are strictly isolated to your authenticated account.
          </p>
          <Link
            href="/login"
            className="mt-6 inline-block rounded-xl bg-emerald-500 px-6 py-3 text-sm font-bold text-slate-950 hover:bg-emerald-400"
          >
            Sign In or Explore Demo Sandbox
          </Link>
        </div>
      </div>
    );
  }

  const activePortfolio = portfolios.find((p) => p.portfolioId === selectedPortfolioId);
  const cashBalance = activePortfolio?.cashAccounts.reduce(
    (sum, c) => sum + Number(c.balance),
    0
  ) ?? 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white sm:text-3xl">
            Live Portfolio Holdings &amp; Look-Through
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Deterministic weighted average cost ledger from Supabase.
          </p>
        </div>

        {portfolios.length > 0 && (
          <div className="flex items-center gap-3">
            <select
              value={selectedPortfolioId ?? ""}
              onChange={(e) => setSelectedPortfolioId(Number(e.target.value))}
              className="rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs text-white"
            >
              {portfolios.map((p) => (
                <option key={p.portfolioId} value={p.portfolioId}>
                  {p.portfolioName}
                </option>
              ))}
            </select>
            <div className="rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs text-slate-300">
              Cash: <strong className="text-emerald-400">PKR {cashBalance.toLocaleString()}</strong>
            </div>
          </div>
        )}
      </div>

      {/* Record Trade Form */}
      <form
        onSubmit={handleAddTrade}
        className="grid gap-3 rounded-2xl border border-slate-800 bg-slate-900/70 p-4 sm:grid-cols-4"
      >
        <input
          value={symbol}
          onChange={(e) => setSymbol(e.target.value)}
          placeholder="Ticker (e.g. MEBL, OGDC)"
          className="rounded-xl border border-slate-800 bg-slate-950 px-3 py-2 text-sm text-white"
        />
        <input
          type="number"
          value={qty}
          onChange={(e) => setQty(Number(e.target.value))}
          placeholder="Quantity"
          className="rounded-xl border border-slate-800 bg-slate-950 px-3 py-2 text-sm text-white"
        />
        <input
          type="number"
          step="0.01"
          value={price}
          onChange={(e) => setPrice(Number(e.target.value))}
          placeholder="Price (PKR)"
          className="rounded-xl border border-slate-800 bg-slate-950 px-3 py-2 text-sm text-white"
        />
        <button
          type="submit"
          disabled={submitting || !selectedPortfolioId}
          className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-emerald-400 disabled:opacity-50"
        >
          <PlusCircle className="h-4 w-4" /> {submitting ? "Saving..." : "Record Buy Trade"}
        </button>
      </form>
      {tradeError && (
        <p className="text-xs text-rose-400">{tradeError}</p>
      )}

      {/* Live Holdings Table */}
      <div className="overflow-x-auto rounded-2xl border border-slate-800 bg-slate-900/70">
        {loading ? (
          <div className="p-8 text-center text-sm text-slate-400">
            Loading live holdings from Finora API...
          </div>
        ) : holdings.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-400">
            No stock holdings in this portfolio yet. Record a trade above to start!
          </div>
        ) : (
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-800 bg-slate-950/60 text-xs uppercase text-slate-400">
              <tr>
                <th className="px-4 py-3">Symbol</th>
                <th className="px-4 py-3 text-right">Qty</th>
                <th className="px-4 py-3 text-right">Avg Cost</th>
                <th className="px-4 py-3 text-right">Live Price</th>
                <th className="px-4 py-3 text-right">Market Value</th>
                <th className="px-4 py-3 text-right">Unrealized P&amp;L</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {holdings.map((h) => (
                <tr key={h.symbol}>
                  <td className="px-4 py-3">
                    <div className="font-bold text-white">{h.symbol}</div>
                    <div className="text-xs text-slate-400">{h.name}</div>
                  </td>
                  <td className="px-4 py-3 text-right text-slate-200">{h.quantity.toLocaleString()}</td>
                  <td className="px-4 py-3 text-right text-slate-300">{h.averageCost.toFixed(2)}</td>
                  <td className="px-4 py-3 text-right text-white">{h.currentPrice.toFixed(2)}</td>
                  <td className="px-4 py-3 text-right font-semibold text-white">
                    PKR {h.currentValue.toLocaleString()}
                  </td>
                  <td className={`px-4 py-3 text-right font-semibold ${h.unrealizedPnL >= 0 ? "text-emerald-400" : "text-rose-400"}`}>
                    {h.unrealizedPnL >= 0 ? "+" : ""}
                    {h.unrealizedPnL.toLocaleString()} ({h.unrealizedPnLPercentage.toFixed(1)}%)
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Live Look-Through Concentration Analyzer */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
        <h2 className="text-base font-bold text-white">
          Portfolio Look-Through Concentration (Direct + Mutual Funds)
        </h2>
        <p className="mt-1 text-xs text-slate-400">
          Flags single-stock concentration above 15% when combining direct shares and indirect mutual fund holdings.
        </p>

        <div className="mt-4 space-y-3">
          {lookThrough.length === 0 ? (
            <p className="text-xs text-slate-400">No equity concentration data yet.</p>
          ) : (
            lookThrough.map((item) => (
              <div
                key={item.symbol}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-950/60 px-4 py-3 text-xs"
              >
                <div>
                  <span className="text-sm font-bold text-white">{item.symbol}</span>
                  <span className="ml-2 text-slate-400">
                    Direct: PKR {item.directValue.toLocaleString()} + Funds: PKR {item.indirectValue.toLocaleString()}
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-bold text-white">{item.weightPercent}%</span>
                  {item.concentrationAlert && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-amber-400">
                      <AlertTriangle className="h-3 w-3" /> &gt;15% Concentration
                    </span>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
