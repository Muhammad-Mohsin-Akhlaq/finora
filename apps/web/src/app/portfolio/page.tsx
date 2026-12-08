"use client";

import { useState } from "react";
import { AlertTriangle, PlusCircle } from "lucide-react";

const DEMO_HOLDINGS = [
  { symbol: "MEBL", name: "Meezan Bank Limited", qty: 1500, avgCost: 212.32, price: 246.0 },
  { symbol: "OGDC", name: "Oil & Gas Dev Co.", qty: 2000, avgCost: 165.25, price: 198.5 },
  { symbol: "SYS", name: "Systems Limited", qty: 600, avgCost: 468.7, price: 512.0 },
];

const DEMO_LOOK_THROUGH = [
  { symbol: "MEBL", name: "Meezan Bank Limited", direct: 369000, indirect: 73840, total: 442840, weight: 32.1 },
  { symbol: "OGDC", name: "Oil & Gas Dev Co.", direct: 397000, indirect: 61360, total: 458360, weight: 33.2 },
  { symbol: "SYS", name: "Systems Limited", direct: 307200, indirect: 43680, total: 350880, weight: 25.4 },
  { symbol: "LUCK", name: "Lucky Cement Limited", direct: 0, indirect: 49920, total: 49920, weight: 3.6 },
];

export default function PortfolioPage() {
  const [holdings, setHoldings] = useState(DEMO_HOLDINGS);
  const [symbol, setSymbol] = useState("LUCK");
  const [qty, setQty] = useState(100);
  const [price, setPrice] = useState(985);

  const handleAddTrade = (e: React.FormEvent) => {
    e.preventDefault();
    setHoldings((prev) => {
      const idx = prev.findIndex((h) => h.symbol === symbol.toUpperCase());
      if (idx === -1) {
        return [
          ...prev,
          { symbol: symbol.toUpperCase(), name: symbol.toUpperCase(), qty, avgCost: price, price },
        ];
      }
      return prev.map((h, i) => {
        if (i !== idx) return h;
        const newQty = h.qty + qty;
        const newAvg = (h.qty * h.avgCost + qty * price) / newQty;
        return { ...h, qty: newQty, avgCost: Number(newAvg.toFixed(2)) };
      });
    });
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white sm:text-3xl">
          Portfolio Holdings & Look-Through Concentration
        </h1>
        <p className="mt-1 text-sm text-slate-400">
          Weighted average cost ledger + combined direct & mutual fund equity exposure.
        </p>
      </div>

      {/* Quick Trade Entry */}
      <form
        onSubmit={handleAddTrade}
        className="grid gap-3 rounded-2xl border border-slate-800 bg-slate-900/70 p-4 sm:grid-cols-4"
      >
        <input
          value={symbol}
          onChange={(e) => setSymbol(e.target.value)}
          placeholder="Ticker (e.g. LUCK)"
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
          value={price}
          onChange={(e) => setPrice(Number(e.target.value))}
          placeholder="Price (PKR)"
          className="rounded-xl border border-slate-800 bg-slate-950 px-3 py-2 text-sm text-white"
        />
        <button
          type="submit"
          className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-emerald-400"
        >
          <PlusCircle className="h-4 w-4" /> Record Buy Trade
        </button>
      </form>

      {/* Holdings Table */}
      <div className="overflow-x-auto rounded-2xl border border-slate-800 bg-slate-900/70">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-800 bg-slate-950/60 text-xs uppercase text-slate-400">
            <tr>
              <th className="px-4 py-3">Symbol</th>
              <th className="px-4 py-3 text-right">Qty</th>
              <th className="px-4 py-3 text-right">Avg Cost</th>
              <th className="px-4 py-3 text-right">Current Price</th>
              <th className="px-4 py-3 text-right">Market Value</th>
              <th className="px-4 py-3 text-right">Unrealized P&L</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800">
            {holdings.map((h) => {
              const val = h.qty * h.price;
              const cost = h.qty * h.avgCost;
              const pnl = val - cost;
              const pct = cost > 0 ? (pnl / cost) * 100 : 0;
              return (
                <tr key={h.symbol}>
                  <td className="px-4 py-3">
                    <div className="font-bold text-white">{h.symbol}</div>
                    <div className="text-xs text-slate-400">{h.name}</div>
                  </td>
                  <td className="px-4 py-3 text-right text-slate-200">{h.qty.toLocaleString()}</td>
                  <td className="px-4 py-3 text-right text-slate-300">{h.avgCost.toFixed(2)}</td>
                  <td className="px-4 py-3 text-right text-white">{h.price.toFixed(2)}</td>
                  <td className="px-4 py-3 text-right font-semibold text-white">
                    PKR {val.toLocaleString()}
                  </td>
                  <td className={`px-4 py-3 text-right font-semibold ${pnl >= 0 ? "text-emerald-400" : "text-rose-400"}`}>
                    {pnl >= 0 ? "+" : ""}
                    {pnl.toLocaleString()} ({pct.toFixed(1)}%)
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Look-Through Concentration Analyzer */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
        <h2 className="text-base font-bold text-white">
          Portfolio Look-Through Concentration (Direct + Mutual Funds)
        </h2>
        <p className="mt-1 text-xs text-slate-400">
          Flags single-stock concentration above 15% when combining direct shares and indirect mutual fund holdings.
        </p>

        <div className="mt-4 space-y-3">
          {DEMO_LOOK_THROUGH.map((item) => (
            <div
              key={item.symbol}
              className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-950/60 px-4 py-3 text-xs"
            >
              <div>
                <span className="text-sm font-bold text-white">{item.symbol}</span>
                <span className="ml-2 text-slate-400">
                  Direct: PKR {item.direct.toLocaleString()} + Funds: PKR {item.indirect.toLocaleString()}
                </span>
              </div>
              <div className="flex items-center gap-3">
                <span className="font-bold text-white">{item.weight}%</span>
                {item.weight > 15 && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-amber-400">
                    <AlertTriangle className="h-3 w-3" /> &gt;15% Concentration
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
