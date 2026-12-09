"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  Sparkles,
  TrendingUp,
  ShieldCheck,
  GitCompare,
  Calculator,
  Lock,
  LogOut,
} from "lucide-react";
import { apiFetch, getToken, clearToken } from "@/lib/api";

interface LiveUser {
  customerId: number;
  fullName: string;
  email: string;
  baseCurrency: string;
  isFiler: boolean;
  isDemo: boolean;
}

interface DashboardSummary {
  cashBalance: number;
  portfolioCount: number;
}

interface LiveScanItem {
  symbol: string;
  name: string;
  isShariah: number;
  compositeScore: number;
  signal: string;
}

export default function DashboardPage() {
  const [user, setUser] = useState<LiveUser | null>(null);
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [picks, setPicks] = useState<LiveScanItem[]>([]);
  const [symbolCount, setSymbolCount] = useState<number | null>(null);
  const [checkedAuth, setCheckedAuth] = useState(false);

  useEffect(() => {
    const token = getToken();
    if (token) {
      Promise.all([
        apiFetch<LiveUser>("/api/v1/auth/me"),
        apiFetch<DashboardSummary>("/api/v1/analytics/dashboard/summary"),
        apiFetch<{ picks: LiveScanItem[] }>("/api/v1/scan/shortlist?minScore=60"),
        apiFetch<{ totalCount: number }>("/api/v1/markets/stocks?exchange=PSX&limit=1"),
      ])
        .then(([u, s, sc, mk]) => {
          setUser(u);
          setSummary(s);
          setPicks(sc.picks.slice(0, 4));
          setSymbolCount(mk.totalCount);
        })
        .catch(() => {
          clearToken();
          setUser(null);
        })
        .finally(() => setCheckedAuth(true));
    } else {
      apiFetch<{ totalCount: number }>("/api/v1/markets/stocks?exchange=PSX&limit=1")
        .then((mk) => setSymbolCount(mk.totalCount))
        .catch(() => {})
        .finally(() => setCheckedAuth(true));
    }
  }, []);

  const handleLogout = () => {
    clearToken();
    setUser(null);
    setSummary(null);
  };

  if (!checkedAuth) {
    return (
      <div className="py-16 text-center text-sm text-slate-400">
        Loading Finora...
      </div>
    );
  }

  // LOGGED-OUT VIEW: Feature Glimpse & Onboarding
  if (!user) {
    return (
      <div className="space-y-10 py-4">
        <section className="rounded-3xl border border-slate-800 bg-gradient-to-br from-slate-900 via-[#0d1526] to-slate-950 p-8 sm:p-12">
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-400">
            <Sparkles className="h-3.5 w-3.5" />
            {symbolCount ? `${symbolCount.toLocaleString()} Live PSX Equities` : "PSX + International Ready"}
          </div>
          <h1 className="mt-4 max-w-2xl text-3xl font-extrabold tracking-tight text-white sm:text-5xl">
            All Your Assets. One Wealth & Market Intelligence Platform.
          </h1>
          <p className="mt-4 max-w-2xl text-base text-slate-300">
            Track PSX &amp; global stocks, MUFAP mutual funds, 24K gold, and bank cash in one immutable ledger. Analyze fundamentals, compare returns against KSE-100 &amp; funds, and discover SCAN-scored opportunities.
          </p>

          <div className="mt-7 flex flex-wrap gap-3">
            <Link
              href="/login"
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-5 py-3 text-sm font-bold text-slate-950 transition hover:bg-emerald-400"
            >
              Sign In or Explore Demo Sandbox <ArrowUpRight className="h-4 w-4" />
            </Link>
            <Link
              href="/analyzer"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-900 px-5 py-3 text-sm font-semibold text-slate-200 hover:border-slate-600"
            >
              Preview Live PSX Market
            </Link>
          </div>
        </section>

        {/* Feature Glimpse Grid */}
        <section>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-bold text-white">What You Unlock After Sign In</h2>
            <span className="inline-flex items-center gap-1 text-xs text-slate-400">
              <Lock className="h-3.5 w-3.5 text-emerald-400" /> Private Tenant Isolation
            </span>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[
              {
                icon: TrendingUp,
                title: "Multi-Asset Portfolio & XIRR",
                desc: "Weighted average cost basis, realized/unrealized P&L, and annualized XIRR across stocks, mutual funds, gold, and cash.",
              },
              {
                icon: Sparkles,
                title: "SCAN Quantitative Stock Picks",
                desc: "Automated 5-pillar scoring (Value, Growth, Quality, Income, Momentum) with support/resistance targets.",
              },
              {
                icon: GitCompare,
                title: "Index vs. Portfolio vs. Funds",
                desc: "Benchmark your portfolio returns against KSE-100, KMI-30, and top MUFAP mutual funds with Alpha tracking.",
              },
              {
                icon: ShieldCheck,
                title: "Mutual Fund Look-Through",
                desc: "Inspect Top 10 fund holdings, reverse-search any ticker, and flag >15% single-stock concentration.",
              },
              {
                icon: Calculator,
                title: "FBR CGT, WHT & Zakat Engine",
                desc: "Automatic Section 37A capital gains schedules, 15%/30% filer WHT, CZ-50 Zakat, and 1-Click Dividend Inbox.",
              },
              {
                icon: Lock,
                title: "Clean 0.00 PKR Start",
                desc: "Real investor accounts start strictly at zero with private JWT auth — separate from the public demo sandbox.",
              },
            ].map((f) => {
              const Icon = f.icon;
              return (
                <div
                  key={f.title}
                  className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5"
                >
                  <Icon className="h-5 w-5 text-emerald-400" />
                  <h3 className="mt-3 font-semibold text-white">{f.title}</h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-400">{f.desc}</p>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    );
  }

  // LOGGED-IN VIEW: Live Personal Dashboard
  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
              Welcome, {user.fullName}
            </h1>
            {user.isDemo && (
              <span className="rounded-full bg-amber-500/15 px-2.5 py-0.5 text-xs font-semibold text-amber-300">
                Demo Sandbox
              </span>
            )}
          </div>
          <p className="mt-1 text-sm text-slate-400">
            Base Currency: {user.baseCurrency} • {user.isFiler ? "Active FBR Filer" : "Non-Filer"}
          </p>
        </div>

        <div className="flex gap-2">
          <Link
            href="/portfolio"
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-emerald-400"
          >
            Open Portfolio
          </Link>
          <button
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-slate-300 hover:border-slate-600"
          >
            <LogOut className="h-4 w-4" /> Sign Out
          </button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
          <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
            Liquid Cash Balance
          </p>
          <p className="mt-2 text-2xl font-bold text-white">
            {user.baseCurrency} {(summary?.cashBalance ?? 0).toLocaleString()}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
          <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
            Active Portfolios
          </p>
          <p className="mt-2 text-2xl font-bold text-emerald-400">
            {summary?.portfolioCount ?? 0}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
          <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
            Live PSX Symbols Tracked
          </p>
          <p className="mt-2 text-2xl font-bold text-white">
            {symbolCount !== null ? symbolCount.toLocaleString() : "1,000+"}
          </p>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-white">
            Live SCAN Quantitative Shortlist
          </h2>
          <Link href="/scan" className="text-xs font-medium text-emerald-400 hover:text-emerald-300">
            View all →
          </Link>
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {picks.map((item) => (
            <Link
              key={item.symbol}
              href="/analyzer"
              className="rounded-xl border border-slate-800 bg-slate-950/60 p-4 hover:border-emerald-500/40"
            >
              <div className="flex items-center justify-between">
                <span className="font-bold text-white">{item.symbol}</span>
                <span className="text-xs font-bold text-emerald-400">{item.compositeScore}/100</span>
              </div>
              <p className="mt-1 truncate text-xs text-slate-400">{item.name}</p>
              <p className="mt-2 text-[11px] font-semibold text-cyan-400">
                {item.signal.replace("_", " ")}
              </p>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
