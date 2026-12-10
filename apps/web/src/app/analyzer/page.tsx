"use client";

import { useEffect, useState } from "react";
import { Search } from "lucide-react";
import { apiFetch } from "@/lib/api";

interface StockListItem {
  symbol: string;
  name: string;
  exchangeCode: string;
  sectorName: string | null;
  isShariah: number;
  latestClose: string | null;
  latestVolume: number | null;
  latestDate: string | null;
}

interface AnalyzerResponse {
  symbol: {
    symbol: string;
    name: string;
    exchangeCode: string;
    sectorName: string | null;
    isShariah: number;
  };
  fundamentals: {
    peRatio: string | null;
    pbRatio: string | null;
    roePercent: string | null;
    dividendYieldPercent: string | null;
    debtToEquity: string | null;
    revenueGrowthYoYPercent: string | null;
    profitGrowthYoYPercent: string | null;
    epsTtm: string | null;
  } | null;
  scanScore: {
    compositeScore: number;
    signal: string;
    riskTier: string;
    supportLevel: string | null;
    resistanceLevel: string | null;
  } | null;
  history: Array<{
    date: string;
    open: string;
    high: string;
    low: string;
    close: string;
    volume: number;
  }>;
}

export default function AnalyzerPage() {
  const [query, setQuery] = useState("");
  const [stocks, setStocks] = useState<StockListItem[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [selectedSymbol, setSelectedSymbol] = useState("MEBL");
  const [detail, setDetail] = useState<AnalyzerResponse | null>(null);
  const [loadingList, setLoadingList] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    setLoadingList(true);
    setError("");
    const qParam = query.trim() ? `&q=${encodeURIComponent(query.trim())}` : "";
    apiFetch<{ totalCount: number; symbols: StockListItem[] }>(
      `/api/v1/markets/stocks?exchange=PSX&limit=80${qParam}`
    )
      .then((res) => {
        if (!active) return;
        setStocks(res.symbols);
        setTotalCount(res.totalCount);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : "Failed to load PSX symbols");
      })
      .finally(() => {
        if (active) setLoadingList(false);
      });
    return () => {
      active = false;
    };
  }, [query]);

  useEffect(() => {
    let active = true;
    apiFetch<AnalyzerResponse>(`/api/v1/markets/stocks/${selectedSymbol}/analyzer`)
      .then((res) => {
        if (active) setDetail(res);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : "Failed to load stock detail");
      });
    return () => {
      active = false;
    };
  }, [selectedSymbol]);

  const latestBar = detail?.history[detail.history.length - 1];
  const prevBar = detail?.history[detail.history.length - 2];
  const latestPrice = latestBar ? Number(latestBar.close) : null;
  const dayChangePct =
    latestBar && prevBar && Number(prevBar.close) > 0
      ? ((Number(latestBar.close) - Number(prevBar.close)) / Number(prevBar.close)) * 100
      : null;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white sm:text-3xl">
          Live PSX Stock Analyzer & Screener
        </h1>
        <p className="mt-1 text-sm text-slate-400">
          Search across {totalCount || "1,000+"} real PSX equities with official EOD OHLCV prices, fundamentals, and SCAN scores.
        </p>
      </div>

      {/* Search Bar */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4">
        <div className="relative max-w-lg">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search any PSX ticker or company (e.g. MEBL, OGDC, FFC, ENGRO, ABL)"
            className="w-full rounded-xl border border-slate-800 bg-slate-950 py-2 pl-9 pr-3 text-sm text-white outline-none focus:border-emerald-500"
          />
        </div>
      </div>

      {error && (
        <div className="rounded-2xl border border-rose-500/40 bg-rose-500/10 p-4 text-sm text-rose-300">
          {error}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Live Screener List */}
        <div className="max-h-[560px] overflow-y-auto rounded-2xl border border-slate-800 bg-slate-900/70 p-4 lg:col-span-1">
          <h2 className="mb-3 text-sm font-semibold text-slate-300">
            PSX Equities ({loadingList ? "Loading..." : `${stocks.length} of ${totalCount}`})
          </h2>
          <div className="space-y-2">
            {stocks.map((s) => (
              <button
                key={s.symbol}
                onClick={() => setSelectedSymbol(s.symbol)}
                className={`flex w-full items-center justify-between rounded-xl border p-3 text-left transition ${
                  selectedSymbol === s.symbol
                    ? "border-emerald-500/60 bg-emerald-500/10"
                    : "border-slate-800 bg-slate-950/60 hover:border-slate-700"
                }`}
              >
                <div className="min-w-0 pr-2">
                  <div className="font-bold text-white">{s.symbol}</div>
                  <div className="truncate text-[11px] text-slate-400">{s.name}</div>
                </div>
                <div className="shrink-0 text-right">
                  <div className="text-sm font-semibold text-white">
                    {s.latestClose ? `PKR ${Number(s.latestClose).toFixed(2)}` : "—"}
                  </div>
                  <div className="text-[10px] text-slate-400">
                    {s.latestDate ?? "No EOD"}
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Deep Analyzer Panel */}
        <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6 lg:col-span-2">
          {detail ? (
            <>
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-800 pb-4">
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-2xl font-bold text-white">{detail.symbol.symbol}</h2>
                    <span className="rounded bg-slate-800 px-2 py-0.5 text-xs text-slate-300">
                      {detail.symbol.exchangeCode}
                    </span>
                    {detail.symbol.isShariah === 1 && (
                      <span className="rounded bg-emerald-500/15 px-2 py-0.5 text-xs font-medium text-emerald-400">
                        KMI-30 Shariah
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 text-sm text-slate-400">
                    {detail.symbol.name} {detail.symbol.sectorName ? `• ${detail.symbol.sectorName}` : ""}
                  </p>
                </div>
                <div className="text-right">
                  <div className="text-2xl font-bold text-white">
                    {latestPrice !== null ? `PKR ${latestPrice.toFixed(2)}` : "—"}
                  </div>
                  {dayChangePct !== null && (
                    <div className={`text-xs font-semibold ${dayChangePct >= 0 ? "text-emerald-400" : "text-rose-400"}`}>
                      {dayChangePct >= 0 ? "+" : ""}
                      {dayChangePct.toFixed(2)}% ({latestBar?.date})
                    </div>
                  )}
                </div>
              </div>

              {/* Fundamentals */}
              {detail.fundamentals && (
                <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {[
                    ["P/E Ratio", detail.fundamentals.peRatio ? `${detail.fundamentals.peRatio}x` : "—"],
                    ["P/B Ratio", detail.fundamentals.pbRatio ? `${detail.fundamentals.pbRatio}x` : "—"],
                    ["ROE", detail.fundamentals.roePercent ? `${detail.fundamentals.roePercent}%` : "—"],
                    ["Div Yield", detail.fundamentals.dividendYieldPercent ? `${detail.fundamentals.dividendYieldPercent}%` : "—"],
                    ["EPS (TTM)", detail.fundamentals.epsTtm ? `PKR ${detail.fundamentals.epsTtm}` : "—"],
                    ["Debt/Equity", detail.fundamentals.debtToEquity ?? "—"],
                    ["Rev YoY", detail.fundamentals.revenueGrowthYoYPercent ? `+${detail.fundamentals.revenueGrowthYoYPercent}%` : "—"],
                    ["SCAN Score", detail.scanScore ? `${detail.scanScore.compositeScore}/100` : "—"],
                  ].map(([label, val]) => (
                    <div key={label} className="rounded-xl border border-slate-800 bg-slate-950/60 p-3">
                      <div className="text-[11px] text-slate-400">{label}</div>
                      <div className="mt-1 text-base font-bold text-white">{val}</div>
                    </div>
                  ))}
                </div>
              )}

              {/* Recent Official PSX EOD Sessions */}
              <div className="mt-6">
                <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Recent Official PSX EOD Sessions ({detail.history.length} bars)
                </h3>
                <div className="max-h-60 overflow-y-auto rounded-xl border border-slate-800">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-950 text-slate-400">
                      <tr>
                        <th className="px-3 py-2">Date</th>
                        <th className="px-3 py-2 text-right">Open</th>
                        <th className="px-3 py-2 text-right">High</th>
                        <th className="px-3 py-2 text-right">Low</th>
                        <th className="px-3 py-2 text-right">Close</th>
                        <th className="px-3 py-2 text-right">Volume</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800">
                      {[...detail.history].reverse().slice(0, 15).map((bar) => (
                        <tr key={bar.date}>
                          <td className="px-3 py-2 text-slate-300">{bar.date}</td>
                          <td className="px-3 py-2 text-right text-slate-300">{Number(bar.open).toFixed(2)}</td>
                          <td className="px-3 py-2 text-right text-slate-300">{Number(bar.high).toFixed(2)}</td>
                          <td className="px-3 py-2 text-right text-slate-300">{Number(bar.low).toFixed(2)}</td>
                          <td className="px-3 py-2 text-right font-semibold text-white">{Number(bar.close).toFixed(2)}</td>
                          <td className="px-3 py-2 text-right text-slate-400">{Number(bar.volume).toLocaleString()}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          ) : (
            <div className="py-12 text-center text-sm text-slate-400">
              Loading {selectedSymbol} data from Finora API...
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
