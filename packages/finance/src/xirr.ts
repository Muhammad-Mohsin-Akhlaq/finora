export interface CashFlow {
  date: Date;
  amount: number; // Negative = outflow (buy/deposit), Positive = inflow (sell/dividend/ending value)
}

/**
 * Annualized XIRR using Newton-Raphson with Bisection fallback.
 */
export function calculateXIRR(cashFlows: CashFlow[]): number | null {
  if (cashFlows.length < 2) return null;

  const sorted = [...cashFlows].sort((a, b) => a.date.getTime() - b.date.getTime());
  const firstFlow = sorted[0];
  if (!firstFlow) return null;

  const hasPositive = sorted.some((c) => c.amount > 0);
  const hasNegative = sorted.some((c) => c.amount < 0);
  if (!hasPositive || !hasNegative) return null;

  const d0 = firstFlow.date.getTime();
  const MS_PER_YEAR = 365.25 * 24 * 60 * 60 * 1000;

  const npv = (rate: number): number => {
    let sum = 0;
    for (const cf of sorted) {
      const t = (cf.date.getTime() - d0) / MS_PER_YEAR;
      sum += cf.amount / Math.pow(1 + rate, t);
    }
    return sum;
  };

  const dNpv = (rate: number): number => {
    let sum = 0;
    for (const cf of sorted) {
      const t = (cf.date.getTime() - d0) / MS_PER_YEAR;
      if (t === 0) continue;
      sum -= (t * cf.amount) / Math.pow(1 + rate, t + 1);
    }
    return sum;
  };

  // 1. Newton-Raphson
  let guess = 0.12;
  for (let i = 0; i < 100; i++) {
    const f = npv(guess);
    if (Math.abs(f) < 1e-7) return guess;
    const df = dNpv(guess);
    if (Math.abs(df) < 1e-12) break;
    const next = guess - f / df;
    if (next <= -0.999 || next > 100 || Number.isNaN(next)) break;
    if (Math.abs(next - guess) < 1e-7) return next;
    guess = next;
  }

  // 2. Bisection fallback on [-0.99, 5.0]
  let low = -0.99;
  let high = 5.0;
  let fLow = npv(low);
  let fHigh = npv(high);
  if (fLow * fHigh > 0) return null;

  for (let i = 0; i < 120; i++) {
    const mid = (low + high) / 2;
    const fMid = npv(mid);
    if (Math.abs(fMid) < 1e-7 || (high - low) / 2 < 1e-7) return mid;
    if (fLow * fMid <= 0) {
      high = mid;
      fHigh = fMid;
    } else {
      low = mid;
      fLow = fMid;
    }
  }
  return (low + high) / 2;
}
