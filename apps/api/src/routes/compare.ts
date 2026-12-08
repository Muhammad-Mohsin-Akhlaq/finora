import { Hono } from "hono";
import { db, marketBenchmarks, fundnav, eq, desc } from "@finora/db";
import { buildNormalizedComparisonSeries } from "@finora/finance";

export const compareRoutes = new Hono();

/**
 * Compare Index vs Index vs Mutual Fund (and Portfolio when authenticated)
 * Example: GET /api/v1/compare?benchmarks=KSE100,KMI30&fundIds=12
 */
compareRoutes.get("/", async (c) => {
  const benchmarksParam = c.req.query("benchmarks") ?? "KSE100,KMI30";
  const fundIdsParam = c.req.query("fundIds") ?? "";

  const benchmarkSymbols = benchmarksParam
    .split(",")
    .map((s) => s.trim().toUpperCase())
    .filter(Boolean);

  const fundIds = fundIdsParam
    .split(",")
    .map((s) => Number(s.trim()))
    .filter((n) => Number.isFinite(n) && n > 0);

  const series = [];
  let primaryBenchmarkReturn: number | undefined;

  for (const sym of benchmarkSymbols) {
    const rows = await db
      .select()
      .from(marketBenchmarks)
      .where(eq(marketBenchmarks.symbol, sym))
      .orderBy(desc(marketBenchmarks.date))
      .limit(365);

    const ordered = rows.reverse().map((r) => ({
      date: r.date,
      value: Number(r.value),
    }));

    const built = buildNormalizedComparisonSeries(
      {
        id: sym,
        label: sym,
        category: "INDEX",
        rawPoints: ordered,
      },
      primaryBenchmarkReturn
    );
    if (primaryBenchmarkReturn === undefined) {
      primaryBenchmarkReturn = built.totalReturnPercent;
    }
    series.push(built);
  }

  for (const fid of fundIds) {
    const rows = await db
      .select()
      .from(fundnav)
      .where(eq(fundnav.mufapFundId, fid))
      .orderBy(desc(fundnav.validityDate))
      .limit(365);

    const ordered = rows.reverse().map((r) => ({
      date: r.validityDate,
      value: Number(r.nav),
    }));

    series.push(
      buildNormalizedComparisonSeries(
        {
          id: `FUND-${fid}`,
          label: `Mutual Fund #${fid}`,
          category: "MUTUAL_FUND",
          rawPoints: ordered,
        },
        primaryBenchmarkReturn
      )
    );
  }

  return c.json({ series });
});
