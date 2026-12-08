"use client";

import { useState } from "react";
import { Search } from "lucide-react";
import { SAMPLE_FUND_COMPOSITIONS } from "@/lib/sampleData";

export default function FundsPage() {
  const [reverseTicker, setReverseTicker] = useState("");

  const tickerUpper = reverseTicker.trim().toUpperCase();
  const reverseMatches = tickerUpper
    ? SAMPLE_FUND_COMPOSITIONS.map((f) => {
        const hit = f.topHoldings.find((h) => h.symbol === tickerUpper);
        return hit ? { fund: f, weight: hit.weightPercent } : null;
      }).filter(Boolean)
    : [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white sm:text-3xl">
          Mutual Fund Compositions & Reverse Search
        </h1>
        <p className="mt-1 text-sm text-slate-400">
          Inspect Top 10 stock holdings, AUM, expense ratios, and discover which funds hold any PSX ticker.
        </p>
      </div>

      {/* Reverse Stock Search */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
        <h2 className="text-sm font-semibold text-white">
          Reverse Stock Search (Find Funds Holding a Stock)
        </h2>
        <div className="relative mt-3 max-w-md">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            value={reverseTicker}
            onChange={(e) => setReverseTicker(e.target.value)}
            placeholder="Enter ticker (e.g. MEBL, OGDC, LUCK)"
            className="w-full rounded-xl border border-slate-800 bg-slate-950 py-2 pl-9 pr-3 text-sm text-white outline-none focus:border-emerald-500"
          />
        </div>

        {tickerUpper && (
          <div className="mt-4">
            {reverseMatches.length === 0 ? (
              <p className="text-xs text-slate-400">
                No tracked funds currently report {tickerUpper} in top holdings.
              </p>
            ) : (
              <div className="grid gap-2 sm:grid-cols-2">
                {reverseMatches.map((m) => (
                  <div
                    key={m!.fund.symbol}
                    className="flex items-center justify-between rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm"
                  >
                    <div>
                      <div className="font-semibold text-white">{m!.fund.name}</div>
                      <div className="text-xs text-slate-300">{m!.fund.amc}</div>
                    </div>
                    <span className="font-bold text-emerald-400">{m!.weight}% weight</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Fund Composition Cards */}
      <div className="grid gap-5 lg:grid-cols-3">
        {SAMPLE_FUND_COMPOSITIONS.map((f) => (
          <div
            key={f.symbol}
            className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5"
          >
            <div className="flex items-start justify-between">
              <div>
                <span className="text-xs font-semibold text-cyan-400">
                  {f.category}
                </span>
                <h3 className="mt-0.5 text-lg font-bold text-white">{f.name}</h3>
                <p className="text-xs text-slate-400">{f.amc}</p>
              </div>
              <span className="rounded-lg bg-slate-800 px-2 py-1 text-xs font-semibold text-emerald-400">
                +{f.return1YPercent}% 1Y
              </span>
            </div>

            <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl bg-slate-950/70 p-3 text-center text-xs">
              <div>
                <div className="text-slate-400">NAV</div>
                <div className="mt-0.5 font-bold text-white">{f.navPerUnit}</div>
              </div>
              <div>
                <div className="text-slate-400">AUM (M)</div>
                <div className="mt-0.5 font-bold text-white">
                  {f.aumPkrMillion.toLocaleString()}
                </div>
              </div>
              <div>
                <div className="text-slate-400">Exp. Ratio</div>
                <div className="mt-0.5 font-bold text-white">{f.expenseRatioPercent}%</div>
              </div>
            </div>

            <div className="mt-4">
              <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Top Holdings
              </div>
              <div className="mt-2 space-y-2">
                {f.topHoldings.map((h) => (
                  <div key={h.symbol} className="flex items-center justify-between text-xs">
                    <span className="text-slate-200">
                      <strong className="text-white">{h.symbol}</strong> — {h.name}
                    </span>
                    <span className="font-semibold text-emerald-400">
                      {h.weightPercent}%
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
