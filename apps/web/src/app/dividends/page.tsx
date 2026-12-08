"use client";

import { useState } from "react";
import { CheckCircle2, XCircle } from "lucide-react";
import { calculateDividendTax } from "@finora/finance";

interface StagedDividend {
  queueId: number;
  symbol: string;
  securityName: string;
  holdingQty: number;
  ratePerShare: number;
  status: "PENDING_APPROVAL" | "APPROVED_AND_CREDITED" | "DISMISSED";
}

const INITIAL_QUEUE: StagedDividend[] = [
  { queueId: 1, symbol: "MEBL", securityName: "Meezan Bank Limited", holdingQty: 1500, ratePerShare: 7.0, status: "PENDING_APPROVAL" },
  { queueId: 2, symbol: "OGDC", securityName: "Oil & Gas Dev Co.", holdingQty: 2000, ratePerShare: 4.0, status: "PENDING_APPROVAL" },
];

export default function DividendsPage() {
  const [items, setItems] = useState<StagedDividend[]>(INITIAL_QUEUE);
  const [isFiler, setIsFiler] = useState(true);
  const [zakatExempt, setZakatExempt] = useState(false);

  const updateStatus = (id: number, status: StagedDividend["status"]) => {
    setItems((prev) => prev.map((it) => (it.queueId === id ? { ...it, status } : it)));
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white sm:text-3xl">
            1-Click Dividend Approval Inbox
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Review staged corporate payouts with automatic FBR WHT & CZ-50 Zakat math before crediting cash.
          </p>
        </div>

        <div className="flex gap-3 text-xs">
          <label className="flex items-center gap-2 rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-slate-200">
            <input type="checkbox" checked={isFiler} onChange={(e) => setIsFiler(e.target.checked)} className="accent-emerald-500" />
            Active Filer (15% WHT)
          </label>
          <label className="flex items-center gap-2 rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-slate-200">
            <input type="checkbox" checked={zakatExempt} onChange={(e) => setZakatExempt(e.target.checked)} className="accent-emerald-500" />
            CZ-50 Zakat Exempt
          </label>
        </div>
      </div>

      <div className="space-y-3">
        {items.map((item) => {
          const gross = item.holdingQty * item.ratePerShare;
          const tax = calculateDividendTax(gross, {
            jurisdiction: "PK",
            isFiler,
            zakatExempt,
          });

          return (
            <div
              key={item.queueId}
              className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-800 bg-slate-900/70 p-5 sm:flex-row sm:items-center"
            >
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-lg font-bold text-white">{item.symbol}</span>
                  <span className="text-xs text-slate-400">{item.securityName}</span>
                </div>
                <p className="mt-1 text-xs text-slate-300">
                  {item.holdingQty.toLocaleString()} shares × PKR {item.ratePerShare.toFixed(2)} ={" "}
                  <strong>Gross PKR {tax.grossAmount.toLocaleString()}</strong>
                </p>
                <p className="mt-0.5 text-xs text-slate-400">
                  WHT ({tax.whtRatePercent}%): -PKR {tax.whtAmount.toLocaleString()} • Zakat ({tax.zakatRatePercent}%): -PKR {tax.zakatAmount.toLocaleString()}
                </p>
              </div>

              <div className="flex items-center gap-3">
                <div className="text-right">
                  <div className="text-xs text-slate-400">Net Credit</div>
                  <div className="text-lg font-bold text-emerald-400">
                    PKR {tax.netAmount.toLocaleString()}
                  </div>
                </div>

                {item.status === "PENDING_APPROVAL" ? (
                  <div className="flex gap-2">
                    <button
                      onClick={() => updateStatus(item.queueId, "APPROVED_AND_CREDITED")}
                      className="inline-flex items-center gap-1 rounded-xl bg-emerald-500 px-3 py-2 text-xs font-semibold text-slate-950 hover:bg-emerald-400"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" /> Approve & Credit
                    </button>
                    <button
                      onClick={() => updateStatus(item.queueId, "DISMISSED")}
                      className="inline-flex items-center gap-1 rounded-xl border border-slate-700 px-3 py-2 text-xs text-slate-300 hover:bg-slate-800"
                    >
                      <XCircle className="h-3.5 w-3.5" /> Dismiss
                    </button>
                  </div>
                ) : (
                  <span
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                      item.status === "APPROVED_AND_CREDITED"
                        ? "bg-emerald-500/15 text-emerald-400"
                        : "bg-slate-800 text-slate-400"
                    }`}
                  >
                    {item.status.replaceAll("_", " ")}
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
