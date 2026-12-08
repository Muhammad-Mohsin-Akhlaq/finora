"use client";

import { useState } from "react";
import {
  calculateROI,
  calculateSIP,
  calculatePSXTradeDeductions,
  calculateZakat,
  calculateCapitalGainsTax,
} from "@finora/finance";

export default function CalculatorsPage() {
  // SIP
  const [sipMonthly, setSipMonthly] = useState(25000);
  const [sipReturn, setSipReturn] = useState(18);
  const [sipYears, setSipYears] = useState(10);
  const sipRes = calculateSIP(sipMonthly, sipReturn, sipYears);

  // ROI
  const [roiInit, setRoiInit] = useState(500000);
  const [roiFinal, setRoiFinal] = useState(825000);
  const [roiYears, setRoiYears] = useState(2);
  const roiRes = calculateROI(roiInit, roiFinal, roiYears);

  // PSX Deductions
  const [qty, setQty] = useState(1000);
  const [price, setPrice] = useState(246);
  const dedRes = calculatePSXTradeDeductions(qty, price);

  // CGT & Zakat
  const [gain, setGain] = useState(150000);
  const [days, setDays] = useState(180);
  const [isFiler, setIsFiler] = useState(true);
  const cgtRes = calculateCapitalGainsTax(gain, days, {
    jurisdiction: "PK",
    isFiler,
    zakatExempt: false,
  });
  const zakatRes = calculateZakat(2255000, false);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white sm:text-3xl">
          Smart Financial & Tax Calculators
        </h1>
        <p className="mt-1 text-sm text-slate-400">
          Powered by @finora/finance — SIP compounding, ROI/CAGR, PSX brokerage deductions, FBR Section 37A CGT & Zakat.
        </p>
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        {/* SIP Calculator */}
        <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
          <h2 className="text-lg font-bold text-white">SIP Compounding Calculator</h2>
          <div className="mt-4 grid grid-cols-3 gap-3 text-xs">
            <label className="space-y-1">
              <span className="text-slate-400">Monthly (PKR)</span>
              <input
                type="number"
                value={sipMonthly}
                onChange={(e) => setSipMonthly(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-800 bg-slate-950 px-2.5 py-2 text-white"
              />
            </label>
            <label className="space-y-1">
              <span className="text-slate-400">Annual %</span>
              <input
                type="number"
                value={sipReturn}
                onChange={(e) => setSipReturn(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-800 bg-slate-950 px-2.5 py-2 text-white"
              />
            </label>
            <label className="space-y-1">
              <span className="text-slate-400">Years</span>
              <input
                type="number"
                value={sipYears}
                onChange={(e) => setSipYears(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-800 bg-slate-950 px-2.5 py-2 text-white"
              />
            </label>
          </div>
          <div className="mt-4 rounded-xl bg-slate-950/70 p-4 text-sm">
            <div className="flex justify-between text-slate-300">
              <span>Total Invested:</span>
              <strong>PKR {sipRes.totalInvested.toLocaleString()}</strong>
            </div>
            <div className="mt-1 flex justify-between text-emerald-400">
              <span>Future Value:</span>
              <strong>PKR {sipRes.futureValue.toLocaleString()}</strong>
            </div>
          </div>
        </div>

        {/* ROI Calculator */}
        <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
          <h2 className="text-lg font-bold text-white">ROI & CAGR Calculator</h2>
          <div className="mt-4 grid grid-cols-3 gap-3 text-xs">
            <label className="space-y-1">
              <span className="text-slate-400">Initial</span>
              <input
                type="number"
                value={roiInit}
                onChange={(e) => setRoiInit(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-800 bg-slate-950 px-2.5 py-2 text-white"
              />
            </label>
            <label className="space-y-1">
              <span className="text-slate-400">Final</span>
              <input
                type="number"
                value={roiFinal}
                onChange={(e) => setRoiFinal(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-800 bg-slate-950 px-2.5 py-2 text-white"
              />
            </label>
            <label className="space-y-1">
              <span className="text-slate-400">Years</span>
              <input
                type="number"
                value={roiYears}
                onChange={(e) => setRoiYears(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-800 bg-slate-950 px-2.5 py-2 text-white"
              />
            </label>
          </div>
          <div className="mt-4 rounded-xl bg-slate-950/70 p-4 text-sm">
            <div className="flex justify-between text-slate-300">
              <span>Total ROI:</span>
              <strong className="text-emerald-400">{roiRes.roiPercent}%</strong>
            </div>
            <div className="mt-1 flex justify-between text-cyan-400">
              <span>Annualized CAGR:</span>
              <strong>{roiRes.cagrPercent ?? 0}%</strong>
            </div>
          </div>
        </div>

        {/* PSX Trade Deduction Calculator */}
        <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
          <h2 className="text-lg font-bold text-white">PSX Brokerage & CDC Calculator</h2>
          <div className="mt-4 grid grid-cols-2 gap-3 text-xs">
            <label className="space-y-1">
              <span className="text-slate-400">Shares</span>
              <input
                type="number"
                value={qty}
                onChange={(e) => setQty(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-800 bg-slate-950 px-2.5 py-2 text-white"
              />
            </label>
            <label className="space-y-1">
              <span className="text-slate-400">Price (PKR)</span>
              <input
                type="number"
                value={price}
                onChange={(e) => setPrice(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-800 bg-slate-950 px-2.5 py-2 text-white"
              />
            </label>
          </div>
          <div className="mt-4 rounded-xl bg-slate-950/70 p-4 text-sm">
            <div className="flex justify-between text-slate-300">
              <span>Brokerage + SST + CDC:</span>
              <strong className="text-amber-400">PKR {dedRes.totalCharges.toLocaleString()}</strong>
            </div>
            <div className="mt-1 flex justify-between text-white">
              <span>Total Cost (incl. fees):</span>
              <strong>PKR {dedRes.effectiveCostWithFees.toLocaleString()}</strong>
            </div>
          </div>
        </div>

        {/* FBR Section 37A CGT & Zakat */}
        <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
          <h2 className="text-lg font-bold text-white">FBR Sec 37A CGT & Zakat</h2>
          <div className="mt-4 grid grid-cols-3 gap-3 text-xs">
            <label className="space-y-1">
              <span className="text-slate-400">Realized Gain</span>
              <input
                type="number"
                value={gain}
                onChange={(e) => setGain(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-800 bg-slate-950 px-2.5 py-2 text-white"
              />
            </label>
            <label className="space-y-1">
              <span className="text-slate-400">Holding Days</span>
              <input
                type="number"
                value={days}
                onChange={(e) => setDays(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-800 bg-slate-950 px-2.5 py-2 text-white"
              />
            </label>
            <label className="flex items-end gap-2 pb-2 text-slate-300">
              <input
                type="checkbox"
                checked={isFiler}
                onChange={(e) => setIsFiler(e.target.checked)}
                className="accent-emerald-500"
              />
              Filer
            </label>
          </div>
          <div className="mt-4 rounded-xl bg-slate-950/70 p-4 text-sm">
            <div className="flex justify-between text-slate-300">
              <span>CGT ({cgtRes.cgtRatePercent}%):</span>
              <strong className="text-rose-400">PKR {cgtRes.taxAmount.toLocaleString()}</strong>
            </div>
            <div className="mt-1 flex justify-between text-slate-400">
              <span>Est. 2.5% Zakat (on PKR 2.25M):</span>
              <strong>PKR {zakatRes.zakatDue.toLocaleString()}</strong>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
