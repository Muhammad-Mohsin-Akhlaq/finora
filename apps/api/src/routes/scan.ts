import { Hono } from "hono";
import { db, stockmarketsymbols, stockScanScores, eq, desc } from "@finora/db";
import { scoreStockForScan } from "@finora/finance";

export const scanRoutes = new Hono();

// SCAN Shortlist: Top scored stocks across PSX / Global markets
scanRoutes.get("/shortlist", async (c) => {
  const minScore = Number(c.req.query("minScore") ?? 60);

  const rows = await db
    .select({
      symbol: stockmarketsymbols.symbol,
      name: stockmarketsymbols.name,
      exchangeCode: stockmarketsymbols.exchangeCode,
      sectorName: stockmarketsymbols.sectorName,
      isShariah: stockmarketsymbols.isShariah,
      compositeScore: stockScanScores.compositeScore,
      signal: stockScanScores.signal,
      riskTier: stockScanScores.riskTier,
      valueScore: stockScanScores.valueScore,
      growthScore: stockScanScores.growthScore,
      qualityScore: stockScanScores.qualityScore,
      incomeScore: stockScanScores.incomeScore,
      momentumScore: stockScanScores.momentumScore,
      reasons: stockScanScores.reasons,
      supportLevel: stockScanScores.supportLevel,
      resistanceLevel: stockScanScores.resistanceLevel,
    })
    .from(stockScanScores)
    .innerJoin(
      stockmarketsymbols,
      eq(stockScanScores.stockMarketSymbolsId, stockmarketsymbols.stockMarketSymbolsId)
    )
    .orderBy(desc(stockScanScores.compositeScore))
    .limit(50);

  const filtered = rows.filter((r) => r.compositeScore >= minScore);
  return c.json({ count: filtered.length, picks: filtered });
});

// Ad-hoc SCAN analyzer endpoint for live scoring
scanRoutes.post("/analyze", async (c) => {
  const body = await c.req.json();
  const result = scoreStockForScan(body);
  return c.json(result);
});
