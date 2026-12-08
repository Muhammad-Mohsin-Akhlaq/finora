import type {
  ScanAnalysisResult,
  ScanPillarScores,
  ScanSignal,
  StockFundamentalsInput,
} from "@finora/types";

const clamp = (val: number, min = 0, max = 100) =>
  Math.max(min, Math.min(max, Math.round(val)));

/**
 * SCAN-style Quantitative Stock Analyzer & Suggestion Scorer.
 * Evaluates Value, Growth, Quality, Income, and Momentum pillars (0-100)
 * and produces a transparent composite score, signal, and reasoning.
 */
export function scoreStockForScan(
  input: StockFundamentalsInput
): ScanAnalysisResult {
  const reasons: string[] = [];

  // 1. Value Pillar (P/E, P/B, vs sector average)
  let valueScore = 50;
  if (input.peRatio != null && input.peRatio > 0) {
    if (input.peRatio < 6) {
      valueScore += 30;
      reasons.push(`Deep value P/E of ${input.peRatio.toFixed(1)}x`);
    } else if (input.peRatio < 10) {
      valueScore += 18;
      reasons.push(`Attractive P/E of ${input.peRatio.toFixed(1)}x`);
    } else if (input.peRatio > 22) {
      valueScore -= 20;
    }
    if (input.sectorAvgPe && input.peRatio < input.sectorAvgPe * 0.85) {
      valueScore += 10;
      reasons.push("Trading at >15% discount to sector P/E");
    }
  }
  if (input.pbRatio != null && input.pbRatio > 0 && input.pbRatio < 1.2) {
    valueScore += 12;
  }

  // 2. Growth Pillar (Revenue & PAT YoY)
  let growthScore = 50;
  if (input.profitGrowthYoYPercent != null) {
    if (input.profitGrowthYoYPercent >= 25) {
      growthScore += 30;
      reasons.push(
        `Strong earnings growth (+${input.profitGrowthYoYPercent.toFixed(1)}% YoY)`
      );
    } else if (input.profitGrowthYoYPercent >= 10) {
      growthScore += 15;
    } else if (input.profitGrowthYoYPercent < 0) {
      growthScore -= 20;
    }
  }
  if (input.revenueGrowthYoYPercent != null) {
    if (input.revenueGrowthYoYPercent >= 15) growthScore += 15;
    else if (input.revenueGrowthYoYPercent < 0) growthScore -= 10;
  }

  // 3. Quality Pillar (ROE & Debt/Equity)
  let qualityScore = 50;
  if (input.roePercent != null) {
    if (input.roePercent >= 20) {
      qualityScore += 28;
      reasons.push(`High ROE of ${input.roePercent.toFixed(1)}%`);
    } else if (input.roePercent >= 12) {
      qualityScore += 12;
    } else if (input.roePercent < 5) {
      qualityScore -= 20;
    }
  }
  if (input.debtToEquity != null) {
    if (input.debtToEquity <= 0.4) qualityScore += 15;
    else if (input.debtToEquity > 1.5) qualityScore -= 20;
  }

  // 4. Income Pillar (Dividend Yield)
  let incomeScore = 40;
  if (input.dividendYieldPercent != null) {
    if (input.dividendYieldPercent >= 10) {
      incomeScore += 45;
      reasons.push(
        `High dividend yield of ${input.dividendYieldPercent.toFixed(1)}%`
      );
    } else if (input.dividendYieldPercent >= 6) {
      incomeScore += 30;
      reasons.push(
        `Solid dividend yield of ${input.dividendYieldPercent.toFixed(1)}%`
      );
    } else if (input.dividendYieldPercent >= 3) {
      incomeScore += 15;
    }
  }

  // 5. Momentum Pillar (RSI & Moving Averages & Volume)
  let momentumScore = 50;
  if (input.sma50 != null && input.price > input.sma50) {
    momentumScore += 15;
    reasons.push("Price trading above 50-day SMA");
  } else if (input.sma50 != null && input.price < input.sma50) {
    momentumScore -= 10;
  }
  if (input.sma200 != null && input.price > input.sma200) {
    momentumScore += 15;
  }
  if (input.rsi14 != null) {
    if (input.rsi14 >= 45 && input.rsi14 <= 65) {
      momentumScore += 12;
    } else if (input.rsi14 < 32) {
      momentumScore += 8;
      reasons.push(`Oversold RSI (${input.rsi14.toFixed(0)})`);
    } else if (input.rsi14 > 75) {
      momentumScore -= 15;
    }
  }
  if (input.volumeRatio20d != null && input.volumeRatio20d > 1.5) {
    momentumScore += 8;
  }

  const pillars: ScanPillarScores = {
    value: clamp(valueScore),
    growth: clamp(growthScore),
    quality: clamp(qualityScore),
    income: clamp(incomeScore),
    momentum: clamp(momentumScore),
  };

  const compositeScore = clamp(
    pillars.value * 0.25 +
      pillars.growth * 0.2 +
      pillars.quality * 0.2 +
      pillars.income * 0.15 +
      pillars.momentum * 0.2
  );

  let signal: ScanSignal = "HOLD";
  if (compositeScore >= 80) signal = "STRONG_BUY";
  else if (compositeScore >= 68) signal = "ACCUMULATE";
  else if (compositeScore >= 52) signal = "HOLD";
  else if (compositeScore >= 40) signal = "WATCH";
  else signal = "CAUTIOUS";

  const riskTier: "LOW" | "MEDIUM" | "HIGH" =
    pillars.quality >= 70 && (input.debtToEquity ?? 0.5) <= 0.8
      ? "LOW"
      : pillars.quality >= 45
        ? "MEDIUM"
        : "HIGH";

  if (reasons.length === 0) {
    reasons.push("Balanced fundamentals across valuation and momentum");
  }

  return {
    symbol: input.symbol,
    exchangeCode: input.exchangeCode,
    compositeScore,
    signal,
    riskTier,
    pillars,
    reasons: reasons.slice(0, 4),
    supportLevel: input.sma50
      ? Number((input.sma50 * 0.97).toFixed(2))
      : undefined,
    resistanceLevel: Number((input.price * 1.08).toFixed(2)),
  };
}
