import type { ComparisonSeries, TimeSeriesPoint } from "@finora/types";

/**
 * Normalizes any price/NAV/portfolio series to base 100 at the start date
 * so users can compare My Portfolio vs KSE-100 vs KMI-30 vs Mutual Funds on one chart.
 */
export function buildNormalizedComparisonSeries(
  params: {
    id: string;
    label: string;
    category: ComparisonSeries["category"];
    rawPoints: TimeSeriesPoint[];
  },
  benchmarkTotalReturnPercent?: number
): ComparisonSeries {
  const sorted = [...params.rawPoints].sort((a, b) =>
    a.date.localeCompare(b.date)
  );
  const first = sorted[0];
  const last = sorted[sorted.length - 1];

  if (!first || !last || first.value <= 0) {
    return {
      id: params.id,
      label: params.label,
      category: params.category,
      totalReturnPercent: 0,
      points: [],
    };
  }

  const base = first.value;
  const points = sorted.map((p) => {
    const indexedValue = (p.value / base) * 100;
    const returnPercent = ((p.value - base) / base) * 100;
    return {
      date: p.date,
      indexedValue: Number(indexedValue.toFixed(2)),
      returnPercent: Number(returnPercent.toFixed(2)),
    };
  });

  const totalReturnPercent = Number(
    (((last.value - base) / base) * 100).toFixed(2)
  );

  const days =
    (new Date(last.date).getTime() - new Date(first.date).getTime()) /
    (1000 * 60 * 60 * 24);
  const annualizedReturnPercent =
    days >= 30
      ? Number(
          (
            (Math.pow(last.value / base, 365.25 / days) - 1) *
            100
          ).toFixed(2)
        )
      : undefined;

  const alphaVsBenchmarkPercent =
    benchmarkTotalReturnPercent !== undefined
      ? Number((totalReturnPercent - benchmarkTotalReturnPercent).toFixed(2))
      : undefined;

  return {
    id: params.id,
    label: params.label,
    category: params.category,
    totalReturnPercent,
    annualizedReturnPercent,
    alphaVsBenchmarkPercent,
    points,
  };
}
