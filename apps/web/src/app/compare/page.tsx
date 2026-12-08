"use client";

import { useState } from "react";
import { buildNormalizedComparisonSeries } from "@finora/finance";

const DATES = ["2026-07-01", "2026-08-01", "2026-09-01", "2026-10-01", "2026-11-01", "2026-12-01"];

const RAW_SERIES = {
  PORTFOLIO: {
    id: "PORTFOLIO",
    label: "My Portfolio",
    category: "PORTFOLIO" as const,
    color: "#34d399",
    rawPoints: [1000000, 1045000, 1082000, 1140000, 1195000, 1265000].map((v, i) => ({
      date: DATES[i]!,
      value: v,
    })),
  },
  KSE100: {
    id: "KSE100",
    label: "KSE-100 Index",
    category: "INDEX" as const,
    color: "#38bdf8",
    rawPoints: [78500, 80100, 82400, 86900, 91200, 95400].map((v, i) => ({
      date: DATES[i]!,
      value: v,
    })),
  },
  KMI30: {
    id: "KMI30",
    label: "KMI-30 Islamic",
    category: "INDEX" as const,
    color: "#a78bfa",
    rawPoints: [124000, 127500, 130100, 136000, 141200, 149000].map((v, i) => ({
      date: DATES[i]!,
      value: v,
    })),
  },
  AMMF: {
    id: "AMMF",
    label: "Al Meezan Mutual Fund",
    category: "MUTUAL_FUND" as const,
    color: "#fbbf24",
    rawPoints: [22.1, 22.9, 23.5, 24.8, 26.2, 27.6].map((v, i) => ({
      date: DATES[i]!,
      value: v,
    })),
  },
};

export default function ComparePage() {
  const [selectedIds, setSelectedIds] = useState<string[]>([
    "PORTFOLIO",
    "KSE100",
    "AMMF",
  ]);

  const toggle = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id)
        ? prev.length > 1
          ? prev.filter((x) => x !== id)
          : prev
        : [...prev, id]
    );
  };

  const kseSeries = buildNormalizedComparisonSeries(RAW_SERIES.KSE100);
  const activeSeries = selectedIds.map((id) => {
    const raw = RAW_SERIES[id as keyof typeof RAW_SERIES];
    return {
      color: raw.color,
      ...buildNormalizedComparisonSeries(raw, kseSeries.totalReturnPercent),
    };
  });

  // SVG chart scaling
  const allVals = activeSeries.flatMap((s) => s.points.map((p) => p.returnPercent));
  const minVal = Math.min(0, ...allVals);
  const maxVal = Math.max(10, ...allVals);
  const W = 720;
  const H = 260;

  const toX = (idx: number) => 40 + (idx / (DATES.length - 1)) * (W - 60);
  const toY = (val: number) =>
    H - 30 - ((val - minVal) / (maxVal - minVal || 1)) * (H - 50);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white sm:text-3xl">
          Index vs. My Portfolio vs. Mutual Funds
        </h1>
        <p className="mt-1 text-sm text-slate-400">
          Normalized cumulative % return & Alpha comparison across your portfolio, PSX benchmarks, and MUFAP funds.
        </p>
      </div>

      {/* Series Selector Pills */}
      <div className="flex flex-wrap gap-2">
        {Object.values(RAW_SERIES).map((s) => {
          const active = selectedIds.includes(s.id);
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
              <span
                className="h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: s.color }}
              />
              {s.label}
            </button>
          );
        })}
      </div>

      {/* SVG Multi-Line Chart */}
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
              <text
                x={32}
                y={toY(tick) + 4}
                textAnchor="end"
                className="fill-slate-500 text-[10px]"
              >
                {tick}%
              </text>
            </g>
          ))}

          {activeSeries.map((s) => {
            const path = s.points
              .map(
                (p, i) =>
                  `${i === 0 ? "M" : "L"} ${toX(i).toFixed(1)} ${toY(p.returnPercent).toFixed(1)}`
              )
              .join(" ");
            return (
              <g key={s.id}>
                <path
                  d={path}
                  fill="none"
                  stroke={s.color}
                  strokeWidth={2.5}
                  strokeLinecap="round"
                />
                {s.points.map((p, i) => (
                  <circle
                    key={p.date}
                    cx={toX(i)}
                    cy={toY(p.returnPercent)}
                    r={3.5}
                    fill={s.color}
                  />
                ))}
              </g>
            );
          })}

          {DATES.map((d, i) => (
            <text
              key={d}
              x={toX(i)}
              y={H - 8}
              textAnchor="middle"
              className="fill-slate-400 text-[10px]"
            >
              {d.slice(0, 7)}
            </text>
          ))}
        </svg>
      </div>

      {/* Alpha & Return Summary Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/70">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-800 bg-slate-950/60 text-xs uppercase text-slate-400">
            <tr>
              <th className="px-4 py-3">Series</th>
              <th className="px-4 py-3">Category</th>
              <th className="px-4 py-3 text-right">Total Return</th>
              <th className="px-4 py-3 text-right">Alpha vs KSE-100</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800">
            {activeSeries.map((s) => (
              <tr key={s.id}>
                <td className="px-4 py-3 font-semibold text-white">
                  <span
                    className="mr-2 inline-block h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: s.color }}
                  />
                  {s.label}
                </td>
                <td className="px-4 py-3 text-xs text-slate-400">{s.category}</td>
                <td className="px-4 py-3 text-right font-semibold text-emerald-400">
                  +{s.totalReturnPercent}%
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
    </div>
  );
}
