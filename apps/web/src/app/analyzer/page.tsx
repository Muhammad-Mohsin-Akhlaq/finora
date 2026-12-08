"use client";

import { useState } from "react";
import { Search } from "lucide-react";
import { SAMPLE_SCAN_PICKS } from "@/lib/sampleData";

export default function AnalyzerPage() {
  const [query, setQuery] = useState("");
  const [maxPe, setMaxPe] = useState(25);
  const [minYield, setMinYield] = useState(0);
  const [selectedSymbol, setSelectedSymbol] = useState(SAMPLE_SCAN_PICKS[0]!.symbol);

  const screened = SAMPLE_SCAN_PICKS.filter(
    (s) =>
      (s.symbol.toLowerCase().includes(query.toLowerCase()) ||
        s.name.toLowerCase().includes(query.toLowerCase())) &&
      s.peRatio <= maxPe &&
      s.dividendYieldPercent >= minYield
  );

  const active =
    SAMPLE_SCAN_PICKS.find((s) => s.symbol === selectedSymbol) ??
    SAMPLE_SCAN_PICKS[0]!;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white sm:text-3xl">
          Stock Analyzer & Screener
        </h1>
        <p className="mt-1 text-sm text-slate-400">
          Screen PSX companies by valuation, ROE, dividend yield, and inspect deep fundamentals.
        </p>
      </div>

      {/* Screener Filters */}
      <div className="grid gap-3 rounded-2xl border border-slate-800 bg-slate-900/70 p-4 sm:grid-cols-3">
        <div className="relative">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search symbol or company (e.g. MEBL)"
            className="w-full rounded-xl border border-slate-800 bg-slate-950 py-2 pl-9 pr-3 text-sm text-white outline-none focus:border-emerald-500"
          />
        </div>
        <label className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-950 px-3 py-2 text-xs text-slate-300">
          <span>Max P/E: {maxPe}x</span>
          <input
            type="range"
            min={3}
            max={25}
            value={maxPe}
            onChange={(e) => setMaxPe(Number(e.target.value))}
            className="accent-emerald-500"
          />
        </label>
        <label className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-950 px-3 py-2 text-xs text-slate-300">
          <span>Min Div Yield: {minYield}%</span>
          <input
            type="range"
            min={0}
            max={12}
            step={1}
            value={minYield}
            onChange={(e) => setMinYield(Number(e.target.value))}
            className="accent-emerald-500"
          />
        </label>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Screener Table */}
        <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4 lg:col-span-1">
          <h2 className="mb-3 text-sm font-semibold text-slate-300">
            Screened Equities ({screened.length})
          </h2>
          <div className="space-y-2">
            {screened.map((s) => (
              <button
                key={s.symbol}
                onClick={() => setSelectedSymbol(s.symbol)}
                className={`flex w-full items-center justify-between rounded-xl border p-3 text-left transition ${
                  active.symbol === s.symbol
                    ? "border-emerald-500/60 bg-emerald-500/10"
                    : "border-slate-800 bg-slate-950/60 hover:border-slate-700"
                }`}
              >
                <div>
                  <div className="font-bold text-white">{s.symbol}</div>
                  <div className="text-[11px] text-slate-400">{s.sectorName}</div>
                </div>
                <div className="text-right">
                  <div className="text-sm font-semibold text-white">
                    {s.price.toFixed(2)}
                  </div>
                  <div className="text-[11px] text-emerald-400">
                    P/E {s.peRatio}x • DY {s.dividendYieldPercent}%
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Deep Analyzer Panel */}
        <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6 lg:col-span-2">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-800 pb-4">
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-2xl font-bold text-white">{active.symbol}</h2>
                <span className="rounded bg-slate-800 px-2 py-0.5 text-xs text-slate-300">
                  {active.exchangeCode}
                </span>
                {active.isShariah && (
                  <span className="rounded bg-emerald-500/15 px-2 py-0.5 text-xs font-medium text-emerald-400">
                    KMI-30 Shariah
                  </span>
                )}
              </div>
              <p className="mt-0.5 text-sm text-slate-400">
                {active.name} • {active.sectorName}
              </p>
            </div>
            <div className="text-right">
              <div className="text-2xl font-bold text-white">
                PKR {active.price.toFixed(2)}
              </div>
              <div className="text-xs font-semibold text-emerald-400">
                SCAN Score: {active.scan.compositeScore}/100 ({active.scan.signal.replace("_", " ")})
              </div>
            </div>
          </div>

          {/* Fundamental Metrics Grid */}
          <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              ["P/E Ratio", `${active.peRatio.toFixed(1)}x`],
              ["P/B Ratio", `${active.pbRatio.toFixed(2)}x`],
              ["ROE", `${active.roePercent.toFixed(1)}%`],
              ["Dividend Yield", `${active.dividendYieldPercent.toFixed(1)}%`],
              ["Debt / Equity", `${active.debtToEquity.toFixed(2)}`],
              ["Revenue YoY", `+${active.revenueGrowthYoYPercent.toFixed(1)}%`],
              ["PAT Growth YoY", `+${active.profitGrowthYoYPercent.toFixed(1)}%`],
              ["RSI (14)", `${active.rsi14}`],
            ].map(([label, val]) => (
              <div
                key={label}
                className="rounded-xl border border-slate-800 bg-slate-950/60 p-3"
              >
                <div className="text-[11px] text-slate-400">{label}</div>
                <div className="mt-1 text-base font-bold text-white">{val}</div>
              </div>
            ))}
          </div>

          {/* Technical Trend */}
          <div className="mt-5 rounded-xl border border-slate-800 bg-slate-950/60 p-4">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Moving Averages & SCAN Signals
            </h3>
            <div className="mt-3 flex flex-wrap gap-4 text-sm">
              <span className="text-slate-300">
                50-DMA: <strong className="text-white">{active.sma50}</strong>{" "}
                <span className={active.price > active.sma50 ? "text-emerald-400" : "text-rose-400"}>
                  ({active.price > active.sma50 ? "Above" : "Below"})
                </span>
              </span>
              <span className="text-slate-300">
                200-DMA: <strong className="text-white">{active.sma200}</strong>{" "}
                <span className={active.price > active.sma200 ? "text-emerald-400" : "text-rose-400"}>
                  ({active.price > active.sma200 ? "Bullish" : "Bearish"})
                </span>
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
