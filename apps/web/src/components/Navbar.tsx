"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Sparkles,
  LineChart,
  PieChart,
  Calculator,
  GitCompare,
  Briefcase,
  BellRing,
  LogOut,
  UserCheck,
} from "lucide-react";
import { apiFetch, clearToken, getToken } from "@/lib/api";

const navItems = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/portfolio", label: "Portfolio", icon: Briefcase },
  { href: "/scan", label: "SCAN Picks", icon: Sparkles },
  { href: "/analyzer", label: "Analyzer", icon: LineChart },
  { href: "/compare", label: "Compare", icon: GitCompare },
  { href: "/funds", label: "Funds", icon: PieChart },
  { href: "/dividends", label: "Dividends", icon: BellRing },
  { href: "/calculators", label: "Tools", icon: Calculator },
];

interface NavUser {
  fullName: string;
  email: string;
  isFiler: boolean;
  isDemo: boolean;
}

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<NavUser | null>(null);

  const syncUser = () => {
    const token = getToken();
    if (!token) {
      setUser(null);
      return;
    }
    apiFetch<NavUser>("/api/v1/auth/me")
      .then((u) => setUser(u))
      .catch(() => {
        clearToken();
        setUser(null);
      });
  };

  useEffect(() => {
    syncUser();
    window.addEventListener("finora-auth-changed", syncUser);
    return () => window.removeEventListener("finora-auth-changed", syncUser);
  }, []);

  const handleLogout = () => {
    clearToken();
    setUser(null);
    router.push("/login");
  };

  return (
    <header className="sticky top-0 z-40 border-b border-slate-800/80 bg-[#090d16]/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6">
        <Link href="/" className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-400 to-cyan-500 font-bold text-slate-950 shadow-lg shadow-emerald-500/20">
            F
          </div>
          <div>
            <span className="text-lg font-bold tracking-tight text-white">
              Finora
            </span>
            <span className="ml-2 rounded-md bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-emerald-400">
              PSX + Global
            </span>
          </div>
        </Link>

        <nav className="hidden items-center gap-1 lg:flex">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-sm font-medium transition ${
                  active
                    ? "bg-slate-800 text-emerald-400"
                    : "text-slate-300 hover:bg-slate-800/60 hover:text-white"
                }`}
              >
                <Icon className="h-4 w-4" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          {user ? (
            <>
              <span
                className={`hidden rounded-full border px-2.5 py-1 text-xs font-medium sm:inline-flex ${
                  user.isFiler
                    ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                    : "border-amber-500/30 bg-amber-500/10 text-amber-300"
                }`}
              >
                {user.isFiler ? "Active Filer" : "Non-Filer"}
              </span>
              <Link
                href="/portfolio"
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:border-slate-600"
              >
                <UserCheck className="h-3.5 w-3.5 text-emerald-400" />
                <span className="max-w-[120px] truncate">{user.fullName}</span>
              </Link>
              <button
                onClick={handleLogout}
                title="Sign Out"
                className="inline-flex items-center gap-1 rounded-lg border border-slate-800 bg-slate-950 px-2.5 py-1.5 text-xs font-medium text-slate-300 hover:border-rose-500/40 hover:text-rose-300"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Sign Out</span>
              </button>
            </>
          ) : (
            <Link
              href="/login"
              className="rounded-lg bg-emerald-500 px-3.5 py-1.5 text-xs font-bold text-slate-950 transition hover:bg-emerald-400"
            >
              Sign In
            </Link>
          )}
        </div>
      </div>

      {/* Mobile/Tablet scrollable nav */}
      <div className="flex gap-1 overflow-x-auto border-t border-slate-800/60 px-3 py-2 lg:hidden">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium ${
                active
                  ? "bg-slate-800 text-emerald-400"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {item.label}
            </Link>
          );
        })}
      </div>
    </header>
  );
}
