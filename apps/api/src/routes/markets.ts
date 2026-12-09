import { Hono } from "hono";
import {
  db,
  stockmarketsymbols,
  stockmarketdata,
  stockFundamentals,
  stockScanScores,
  fund,
  amc,
  fundnav,
  fundCompositions,
  eq,
  and,
  desc,
  sql,
} from "@finora/db";

export const marketRoutes = new Hono();

// List symbols (with optional exchange & search filter) + latest real EOD price
marketRoutes.get("/stocks", async (c) => {
  const exchange = c.req.query("exchange") ?? "PSX";
  const search = c.req.query("q")?.trim().toUpperCase();
  const limit = Math.min(Number(c.req.query("limit") ?? 100), 500);

  const latestQuotes = await db.execute(sql`
    SELECT DISTINCT ON (s.symbol)
      s.stockmarketsymbolsid AS "stockMarketSymbolsId",
      s.exchangecode AS "exchangeCode",
      s.symbol,
      s.name,
      s.sectorname AS "sectorName",
      s.isetf AS "isEtf",
      s.isshariah AS "isShariah",
      d.close AS "latestClose",
      d.open AS "latestOpen",
      d.high AS "latestHigh",
      d.low AS "latestLow",
      d.volume AS "latestVolume",
      d.date AS "latestDate"
    FROM stocks.stockmarketsymbols s
    LEFT JOIN stocks.stockmarketdata d
      ON d.exchangecode = s.exchangecode AND d.symbol = s.symbol
    WHERE s.exchangecode = ${exchange} AND s.isactive = 1
    ORDER BY s.symbol, d.date DESC
  `);

  const rows = latestQuotes.rows as Array<{
    stockMarketSymbolsId: number;
    exchangeCode: string;
    symbol: string;
    name: string;
    sectorName: string | null;
    isEtf: number;
    isShariah: number;
    latestClose: string | null;
    latestOpen: string | null;
    latestHigh: string | null;
    latestLow: string | null;
    latestVolume: number | null;
    latestDate: string | null;
  }>;

  const filtered = search
    ? rows.filter(
        (r) =>
          r.symbol.toUpperCase().includes(search) ||
          r.name.toUpperCase().includes(search)
      )
    : rows;

  return c.json({
    exchange,
    totalCount: filtered.length,
    symbols: filtered.slice(0, limit),
  });
});

// Sarmaaya-style Stock Analyzer Detail (Symbol + Fundamentals + SCAN Score + OHLCV)
marketRoutes.get("/stocks/:symbol/analyzer", async (c) => {
  const symbol = c.req.param("symbol").toUpperCase();
  const exchange = c.req.query("exchange") ?? "PSX";

  const [sym] = await db
    .select()
    .from(stockmarketsymbols)
    .where(and(eq(stockmarketsymbols.symbol, symbol), eq(stockmarketsymbols.exchangeCode, exchange)))
    .limit(1);

  if (!sym) return c.json({ error: `Symbol ${symbol} not found on ${exchange}` }, 404);

  const [fundamentals] = await db
    .select()
    .from(stockFundamentals)
    .where(eq(stockFundamentals.stockMarketSymbolsId, sym.stockMarketSymbolsId))
    .limit(1);

  const [scanScore] = await db
    .select()
    .from(stockScanScores)
    .where(eq(stockScanScores.stockMarketSymbolsId, sym.stockMarketSymbolsId))
    .limit(1);

  const history = await db
    .select()
    .from(stockmarketdata)
    .where(and(eq(stockmarketdata.symbol, symbol), eq(stockmarketdata.exchangeCode, exchange)))
    .orderBy(desc(stockmarketdata.date))
    .limit(250);

  return c.json({
    symbol: sym,
    fundamentals: fundamentals ?? null,
    scanScore: scanScore ?? null,
    history: history.reverse(),
  });
});

// Mutual Funds & AMCs
marketRoutes.get("/funds", async (c) => {
  const funds = await db.select().from(fund).limit(300);
  const amcs = await db.select().from(amc);
  return c.json({ amcs, funds });
});

// Mutual Fund NAV history
marketRoutes.get("/funds/:mufapFundId/history", async (c) => {
  const mufapFundId = Number(c.req.param("mufapFundId"));
  const navs = await db
    .select()
    .from(fundnav)
    .where(eq(fundnav.mufapFundId, mufapFundId))
    .orderBy(desc(fundnav.validityDate))
    .limit(365);

  return c.json({ mufapFundId, history: navs.reverse() });
});

// Mutual Fund & ETF Compositions + Reverse Stock Search (?symbol=OGDC)
marketRoutes.get("/compositions", async (c) => {
  const reverseSymbol = c.req.query("symbol")?.trim().toUpperCase();
  const rows = await db.select().from(fundCompositions);

  if (!reverseSymbol) {
    return c.json({ compositions: rows });
  }

  const matches = rows
    .map((comp) => {
      const hit = comp.topHoldings.find(
        (h) => h.symbol.toUpperCase() === reverseSymbol
      );
      if (!hit) return null;
      return {
        compositionId: comp.compositionId,
        fundName: comp.name,
        symbol: comp.symbol,
        category: comp.category,
        riskProfile: comp.riskProfile,
        weightPercent: hit.weightPercent,
        fmrPdfUrl: comp.fmrPdfUrl,
      };
    })
    .filter(Boolean);

  return c.json({ searchedSymbol: reverseSymbol, matches });
});
