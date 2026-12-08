"use client";

import { useState } from "react";
import Link from "next/link";
import { Sparkles, CheckCircle2 } from "lucide-react";
import { SAMPLE_SCAN_PICKS } from "@/lib/sampleData";

export default function ScanPage() {
  const [minScore, setMinScore] = useState(50);
  const [shariahOnly, setShariahOnly] = useState(false);

  const filtered = SAMPLE_SCAN_PICKS.filter(
    (item) =>
      item.scan.compositeScore >= minScore &&
      (!shariahOnly || item.isShariah)
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-400">
            <Sparkles className="h-3.5 w-3.5" /> SCAN Quantitative Engine
          </div>
          <h1 className="mt-2 text-2xl font-bold text-white sm:text-3xl">
            Stock Suggestions & Shortlist
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Automated 5-pillar scoring (Value, Growth, Quality, Income, Momentum) with transparent reasoning and support/resistance zones.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2 rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs text-slate-300">
            <input
              type="checkbox"
              checked={shariahOnly}
              onChange={(e) => setShariahOnly(e.target.checked)}
              className="accent-emerald-500"
            />
            Shariah Only
          </label>
          <select
            value={minScore}
            onChange={(e) => setMinScore(Number(e.target.value))}
            className="rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs text-slate-200"
          >
            <option value={0}>All Scores</option>
            <option value={60}>Score 60+</option>
            <option value={75}>Score 75+ (Top Picks)</option>
          </select>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {filtered.map((item) => (
          <div
            key={item.symbol}
            className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5"
          >
            <div className="flex items-start justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <Link
                    href={`/analyzer?symbol=${item.symbol}`}
                    className="text-lg font-bold text-white hover:text-emerald-400"
                  >
                    {item.symbol}
                  </Link>
                  <span className="rounded bg-slate-800 px-2 py-0.5 text-[11px] text-slate-300">
                    {item.sectorName}
                  </span>
                  {item.isShariah && (
                    <span className="rounded bg-emerald-500/15 px-2 py-0.5 text-[11px] font-medium text-emerald-400">
                      Shariah
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-400">{item.name}</p>
              </div>
              <div className="text-right">
                <div className="text-xl font-bold text-emerald-400">
                  {item.scan.compositeScore}/100
                </div>
                <div className="text-[11px] font-semibold text-cyan-400">
                  {item.scan.signal.replace("_", " ")} • {item.scan.riskTier} RISK
                </div>
              </div>
            </div>

            {/* 5 Pillar Bars */}
            <div className="mt-4 grid grid-cols-5 gap-2 text-center">
              {(
                [
                  ["Value", item.scan.pillars.value],
                  ["Growth", item.scan.pillars.growth],
                  ["Quality", item.scan.pillars.quality],
                  ["Income", item.scan.pillars.income],
                  ["Momtm", item.scan.pillars.momentum],
                ] as const
              ).map(([label, val]) => (
                <div key={label} className="rounded-lg bg-slate-950/70 p-2">
                  <div className="text-[10px] text-slate-400">{label}</div>
                  <div className="mt-0.5 text-sm font-bold text-white">{val}</div>
                </div>
              ))}
            </div>

            {/* Why this stock */}
            <div className="mt-4 space-y-1.5">
              {item.scan.reasons.map((r) => (
                <div key={r} className="flex items-center gap-2 text-xs text-slate-300">
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                  <span>{r}</span>
                </div>
              ))}
            </div>

            <div className="mt-4 flex items-center justify-between border-t border-slate-800 pt-3 text-xs text-slate-400">
              <span>
                Price: <strong className="text-white">PKR {item.price.toFixed(2)}</strong>
              </span>
              <span>
                Support: <strong className="text-slate-200">{item.scan.supportLevel ?? "-"}</strong>{" "}
                | Target: <strong className="text-emerald-400">{item.scan.resistanceLevel ?? "-"}</strong>
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
