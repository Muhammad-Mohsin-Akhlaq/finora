"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Sparkles, TrendingUp, ShieldCheck, Coins } from "lucide-react";
import { apiFetch } from "@/lib/api";

interface LiveScanItem {
  symbol: string;
  name: string;
  isShariah: number;
  compositeScore: number;
  signal: string;
}

const assetAllocation = [
  { label: "PSX Equities", value: 1094200, pct: 48.5, color: "bg-emerald-400" },
  { label: "MUFAP Mutual Funds", value: 520000, pct: 23.1, color: "bg-cyan-400" },
  { label: "24K Gold (PMEX)", value: 276500, pct: 12.3, color: "bg-amber-400" },
  { label: "Cash & Banks", value: 364300, pct: 16.1, color: "bg-indigo-400" },
];

export default function DashboardPage() {
  const [picks, setPicks] = useState<LiveScanItem[]>([]);
  const [symbolCount, setSymbolCount] = useState<number | null>(null);
  const totalNetWorth = assetAllocation.reduce((a, b) => a + b.value, 0);

  useEffect(() => {
    apiFetch<{ picks: LiveScanItem[] }>("/api/v1/scan/shortlist?minScore=60")
      .then((res) => setPicks(res.picks.slice(0, 4)))
      .catch(() => {});

    apiFetch<{ totalCount: number }>("/api/v1/markets/stocks?exchange=PSX&limit=1")
      .then((res) => setSymbolCount(res.totalCount))
      .catch(() => {});
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
            Wealth & Market Command Center
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Unified multi-asset portfolio across PSX Equities, Mutual Funds, Gold, and Cash.
          </p>
        </div>
        <div className="flex gap-2">
          <Link
            href="/scan"
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400"
          >
            <Sparkles className="h-4 w-4" />
            Explore SCAN Picks
          </Link>
          <Link
            href="/compare"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-4 py-2 text-sm font-medium text-slate-200 transition hover:border-slate-600"
          >
            Compare vs KSE-100
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
          <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
            Total Net Worth (Demo)
          </p>
          <p className="mt-2 text-2xl font-bold text-white">
            PKR {totalNetWorth.toLocaleString()}
          </p>
          <p className="mt-1 text-xs font-medium text-emerald-400">
            Sign in on /login for personal portfolio
          </p>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
          <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
            Annualized XIRR
          </p>
          <p className="mt-2 text-2xl font-bold text-emerald-400">31.4%</p>
          <p className="mt-1 text-xs text-slate-400">+6.2% Alpha vs KSE-100</p>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
          <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
            Dividend Income (YTD)
          </p>
          <p className="mt-2 text-2xl font-bold text-white">PKR 68,450</p>
          <p className="mt-1 text-xs text-cyan-400">Net after 15% Filer WHT</p>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
          <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
            Live PSX Symbols Tracked
          </p>
          <p className="mt-2 text-2xl font-bold text-white">
            {symbolCount !== null ? symbolCount.toLocaleString() : "1,000+"}
          </p>
          <p className="mt-1 text-xs text-emerald-400">
            Synced daily via GitHub Actions
          </p>
        </div>
      </div>

      {/* Allocation + Top SCAN Picks */}
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-white">Multi-Asset Allocation</h2>
            <Coins className="h-4 w-4 text-amber-400" />
          </div>
          <div className="mt-4 flex h-3 overflow-hidden rounded-full bg-slate-800">
            {assetAllocation.map((a) => (
              <div key={a.label} className={a.color} style={{ width: `${a.pct}%` }} />
            ))}
          </div>
          <div className="mt-5 space-y-3">
            {assetAllocation.map((a) => (
              <div key={a.label} className="flex items-center justify-between text-sm">
                <div className="flex items-center gap-2">
                  <span className={`h-2.5 w-2.5 rounded-full ${a.color}`} />
                  <span className="text-slate-300">{a.label}</span>
                </div>
                <div className="text-right">
                  <span className="font-semibold text-white">PKR {a.value.toLocaleString()}</span>
                  <span className="ml-2 text-xs text-slate-400">{a.pct}%</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5 lg:col-span-2">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-white">
                Live SCAN Quantitative Shortlist
              </h2>
              <p className="text-xs text-slate-400">
                Fetched live from Finora API & Supabase
              </p>
            </div>
            <Link
              href="/scan"
              className="inline-flex items-center gap-1 text-xs font-medium text-emerald-400 hover:text-emerald-300"
            >
              View all <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {picks.map((item) => (
              <Link
                key={item.symbol}
                href="/analyzer"
                className="rounded-xl border border-slate-800 bg-slate-950/60 p-4 transition hover:border-emerald-500/40"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-white">{item.symbol}</span>
                      {item.isShariah === 1 && (
                        <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-medium text-emerald-400">
                          Shariah
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-400">{item.name}</p>
                  </div>
                  <span className="rounded-lg bg-emerald-500/15 px-2 py-1 text-xs font-bold text-emerald-400">
                    {item.compositeScore}/100
                  </span>
                </div>
                <div className="mt-3 text-xs font-semibold text-cyan-400">
                  {item.signal.replace("_", " ")}
                </div>
              </Link>
            ))}
          </div>
        </div>
      </div>

      {/* Quick Feature Links */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Link
          href="/analyzer"
          className="rounded-2xl border border-slate-800 bg-slate-900/50 p-4 transition hover:border-slate-700"
        >
          <TrendingUp className="h-5 w-5 text-cyan-400" />
          <h3 className="mt-2 font-semibold text-white">Live Stock Analyzer</h3>
          <p className="mt-1 text-xs text-slate-400">
            Search 1,000+ PSX companies with real EOD OHLCV prices & fundamentals.
          </p>
        </Link>
        <Link
          href="/funds"
          className="rounded-2xl border border-slate-800 bg-slate-900/50 p-4 transition hover:border-slate-700"
        >
          <ShieldCheck className="h-5 w-5 text-emerald-400" />
          <h3 className="mt-2 font-semibold text-white">Mutual Fund Compositions</h3>
          <p className="mt-1 text-xs text-slate-400">
            Inspect Top 10 holdings, AUM, expense ratios, and reverse-search any stock.
          </p>
        </Link>
        <Link
          href="/calculators"
          className="rounded-2xl border border-slate-800 bg-slate-900/50 p-4 transition hover:border-slate-700"
        >
          <Sparkles className="h-5 w-5 text-amber-400" />
          <h3 className="mt-2 font-semibold text-white">ROI, SIP, CGT & Zakat Tools</h3>
          <p className="mt-1 text-xs text-slate-400">
            Calculate PSX brokerage deductions, FBR Section 37A CGT, SIP, and Zakat.
          </p>
        </Link>
      </div>
    </div>
  );
}
