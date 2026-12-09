"use client";

import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";

interface ComparisonPoint {
  date: string;
  indexedValue: number;
  returnPercent: number;
}

interface ComparisonSeriesItem {
  id: string;
  label: string;
  category: string;
  totalReturnPercent: number;
  annualizedReturnPercent?: number;
  alphaVsBenchmarkPercent?: number;
  points: ComparisonPoint[];
}

const COLORS: Record<string, string> = {
  KSE100: "#38bdf8",
  KMI30: "#a78bfa",
  "FUND-101": "#fbbf24",
  PORTFOLIO: "#34d399",
};

export default function ComparePage() {
  const [seriesList, setSeriesList] = useState<ComparisonSeriesItem[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>(["KSE100", "KMI30", "FUND-101"]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiFetch<{ series: ComparisonSeriesItem[] }>(
      "/api/v1/compare?benchmarks=KSE100,KMI30&fundIds=101"
    )
      .then((res) => {
        setSeriesList(res.series.filter((s) => s.points.length > 0));
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const toggle = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id)
        ? prev.length > 1
          ? prev.filter((x) => x !== id)
          : prev
        : [...prev, id]
    );
  };

  const activeSeries = seriesList.filter((s) => selectedIds.includes(s.id));
  const primaryDates = activeSeries[0]?.points.map((p) => p.date) ?? [];
  const allVals = activeSeries.flatMap((s) => s.points.map((p) => p.returnPercent));
  const minVal = Math.min(0, ...allVals);
  const maxVal = Math.max(10, ...allVals);

  const W = 720;
  const H = 260;
  const toX = (idx: number, total: number) =>
    40 + (idx / Math.max(1, total - 1)) * (W - 60);
  const toY = (val: number) =>
    H - 30 - ((val - minVal) / (maxVal - minVal || 1)) * (H - 50);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white sm:text-3xl">
          Index vs. Mutual Funds &amp; Benchmarks
        </h1>
        <p className="mt-1 text-sm text-slate-400">
          Live normalized cumulative % return &amp; Alpha comparison fetched from Finora API.
        </p>
      </div>

      {loading ? (
        <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-8 text-center text-sm text-slate-400">
          Loading comparison series from Supabase...
        </div>
      ) : activeSeries.length === 0 ? (
        <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-8 text-center text-sm text-slate-400">
          No benchmark or fund NAV history available yet. Run the market ingestion workflow to populate benchmark history.
        </div>
      ) : (
        <>
          <div className="flex flex-wrap gap-2">
            {seriesList.map((s) => {
              const active = selectedIds.includes(s.id);
              const color = COLORS[s.id] ?? "#34d399";
              return (
                <button
                  key={s.id}
                  onClick={() => toggle(s.id)}
                  className={`flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
                    active
                      ? "border-slate-600 bg-slate-800 text-white"
                      : "border-slate-800 bg-slate-950 text-slate-400"
                  }`}
                >
                  <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: color }} />
                  {s.label}
                </button>
              );
            })}
          </div>

          <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
            <svg viewBox={`0 0 ${W} ${H}`} className="w-full overflow-visible">
              {[0, 10, 20, 30].map((tick) => (
                <g key={tick}>
                  <line
                    x1={40}
                    y1={toY(tick)}
                    x2={W - 20}
                    y2={toY(tick)}
                    stroke="#1e293b"
                    strokeDasharray="4 4"
                  />
                  <text x={32} y={toY(tick) + 4} textAnchor="end" className="fill-slate-500 text-[10px]">
                    {tick}%
                  </text>
                </g>
              ))}

              {activeSeries.map((s) => {
                const color = COLORS[s.id] ?? "#34d399";
                const path = s.points
                  .map(
                    (p, i) =>
                      `${i === 0 ? "M" : "L"} ${toX(i, s.points.length).toFixed(1)} ${toY(p.returnPercent).toFixed(1)}`
                  )
                  .join(" ");
                return <path key={s.id} d={path} fill="none" stroke={color} strokeWidth={2.5} strokeLinecap="round" />;
              })}

              {primaryDates.length > 0 && (
                <>
                  <text x={40} y={H - 8} className="fill-slate-400 text-[10px]">
                    {primaryDates[0]}
                  </text>
                  <text x={W - 20} y={H - 8} textAnchor="end" className="fill-slate-400 text-[10px]">
                    {primaryDates[primaryDates.length - 1]}
                  </text>
                </>
              )}
            </svg>
          </div>

          <div className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/70">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-800 bg-slate-950/60 text-xs uppercase text-slate-400">
                <tr>
                  <th className="px-4 py-3">Series</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3 text-right">Total Return</th>
                  <th className="px-4 py-3 text-right">Alpha vs Primary</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {activeSeries.map((s) => (
                  <tr key={s.id}>
                    <td className="px-4 py-3 font-semibold text-white">{s.label}</td>
                    <td className="px-4 py-3 text-xs text-slate-400">{s.category}</td>
                    <td className="px-4 py-3 text-right font-semibold text-emerald-400">
                      {s.totalReturnPercent >= 0 ? "+" : ""}
                      {s.totalReturnPercent}%
                    </td>
                    <td className="px-4 py-3 text-right font-semibold text-cyan-400">
                      {s.alphaVsBenchmarkPercent !== undefined
                        ? `${s.alphaVsBenchmarkPercent >= 0 ? "+" : ""}${s.alphaVsBenchmarkPercent}%`
                        : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
