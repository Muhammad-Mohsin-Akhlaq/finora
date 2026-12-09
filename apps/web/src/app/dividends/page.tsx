"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { CheckCircle2, XCircle, Lock } from "lucide-react";
import { apiFetch, getToken } from "@/lib/api";

interface DividendQueueItem {
  queueId: number;
  symbol: string;
  securityName: string;
  holdingQuantity: string;
  dividendRate: string;
  grossAmount: string;
  whtTaxRatePercent: string;
  whtAmount: string;
  zakatAmount: string;
  netAmount: string;
  status: string;
}

export default function DividendsPage() {
  const [hasToken, setHasToken] = useState<boolean | null>(null);
  const [items, setItems] = useState<DividendQueueItem[]>([]);
  const [loading, setLoading] = useState(true);

  const loadInbox = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiFetch<{ items: DividendQueueItem[] }>("/api/v1/dividends/inbox");
      setItems(res.items);
    } catch {
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const token = getToken();
    if (!token) {
      setHasToken(false);
      setLoading(false);
      return;
    }
    setHasToken(true);
    loadInbox();
  }, [loadInbox]);

  const handleAction = async (queueId: number, action: "approve" | "dismiss") => {
    await apiFetch(`/api/v1/dividends/${queueId}/${action}`, { method: "POST" });
    await loadInbox();
  };

  if (hasToken === false) {
    return (
      <div className="mx-auto max-w-lg py-16 text-center">
        <div className="rounded-3xl border border-slate-800 bg-slate-900/70 p-8">
          <Lock className="mx-auto h-8 w-8 text-emerald-400" />
          <h1 className="mt-4 text-2xl font-bold text-white">
            Sign In to View Your Dividend Inbox
          </h1>
          <p className="mt-2 text-sm text-slate-400">
            Review staged dividend entitlements and credit net payouts directly into your linked cash account.
          </p>
          <Link
            href="/login"
            className="mt-6 inline-block rounded-xl bg-emerald-500 px-6 py-3 text-sm font-bold text-slate-950 hover:bg-emerald-400"
          >
            Sign In or Explore Demo Sandbox
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white sm:text-3xl">
          1-Click Dividend Approval Inbox
        </h1>
        <p className="mt-1 text-sm text-slate-400">
          Live staged corporate payouts with FBR WHT &amp; CZ-50 Zakat math. Approving atomically credits your cash account.
        </p>
      </div>

      {loading ? (
        <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-8 text-center text-sm text-slate-400">
          Loading dividend inbox from Supabase...
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-8 text-center text-sm text-slate-400">
          No staged dividends in your inbox right now.
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((item) => (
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
                  {Number(item.holdingQuantity).toLocaleString()} shares × PKR {Number(item.dividendRate).toFixed(2)} ={" "}
                  <strong>Gross PKR {Number(item.grossAmount).toLocaleString()}</strong>
                </p>
                <p className="mt-0.5 text-xs text-slate-400">
                  WHT ({item.whtTaxRatePercent}%): -PKR {Number(item.whtAmount).toLocaleString()} • Zakat: -PKR {Number(item.zakatAmount).toLocaleString()}
                </p>
              </div>

              <div className="flex items-center gap-3">
                <div className="text-right">
                  <div className="text-xs text-slate-400">Net Credit</div>
                  <div className="text-lg font-bold text-emerald-400">
                    PKR {Number(item.netAmount).toLocaleString()}
                  </div>
                </div>

                {item.status === "PENDING_APPROVAL" ? (
                  <div className="flex gap-2">
                    <button
                      onClick={() => handleAction(item.queueId, "approve")}
                      className="inline-flex items-center gap-1 rounded-xl bg-emerald-500 px-3 py-2 text-xs font-semibold text-slate-950 hover:bg-emerald-400"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" /> Approve &amp; Credit
                    </button>
                    <button
                      onClick={() => handleAction(item.queueId, "dismiss")}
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
          ))}
        </div>
      )}
    </div>
  );
}
