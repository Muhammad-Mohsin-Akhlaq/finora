import { Hono } from "hono";
import {
  db,
  portfolios,
  cashAccounts,
  trades,
  stockmarketsymbols,
  stockmarketdata,
  fundTransactions,
  fund,
  fundnav,
  fundCompositions,
  eq,
  and,
  inArray,
  asc,
  desc,
} from "@finora/db";
import { computeWeightedAveragePosition } from "@finora/finance";
import { requireAuth, type AuthPayload } from "../lib/auth";

type AppEnv = { Variables: { user: AuthPayload } };
export const analyticsRoutes = new Hono<AppEnv>();
analyticsRoutes.use("*", requireAuth);

// Portfolio Look-Through Concentration Analyzer (Direct Stocks + Indirect via Mutual Funds)
analyticsRoutes.get("/look-through", async (c) => {
  const user = c.get("user");
  const userPortfolios = await db
    .select({ portfolioId: portfolios.portfolioId })
    .from(portfolios)
    .where(and(eq(portfolios.customerId, user.customerId), eq(portfolios.isActive, 1)));

  const ids = userPortfolios.map((p) => p.portfolioId);
  if (ids.length === 0) return c.json({ totalEquityValue: 0, exposures: [] });

  // 1. Direct stock holdings value
  const txRows = await db
    .select({
      symbol: stockmarketsymbols.symbol,
      name: stockmarketsymbols.name,
      tradeType: trades.tradeType,
      quantity: trades.quantity,
      pricePerShare: trades.pricePerShare,
      brokerageFee: trades.brokerageFee,
    })
    .from(trades)
    .innerJoin(stockmarketsymbols, eq(trades.stockMarketSymbolsId, stockmarketsymbols.stockMarketSymbolsId))
    .where(inArray(trades.portfolioId, ids))
    .orderBy(asc(trades.tradeDate));

  const bySymbol = new Map<string, typeof txRows>();
  for (const r of txRows) {
    const arr = bySymbol.get(r.symbol) ?? [];
    arr.push(r);
    bySymbol.set(r.symbol, arr);
  }

  const exposureMap = new Map<
    string,
    { symbol: string; name: string; directValue: number; indirectValue: number }
  >();

  for (const [sym, list] of bySymbol.entries()) {
    const pos = computeWeightedAveragePosition(
      list.map((t) => ({
        type: t.tradeType === "SELL" ? "SELL" : "BUY",
        quantity: Number(t.quantity),
        pricePerUnit: Number(t.pricePerShare),
        fees: Number(t.brokerageFee ?? 0),
      }))
    );
    if (pos.quantity <= 0) continue;

    const [latest] = await db
      .select({ close: stockmarketdata.close })
      .from(stockmarketdata)
      .where(eq(stockmarketdata.symbol, sym))
      .orderBy(desc(stockmarketdata.date))
      .limit(1);

    const price = latest ? Number(latest.close) : pos.averageCost;
    const directValue = pos.quantity * price;
    exposureMap.set(sym, {
      symbol: sym,
      name: list[0]?.name ?? sym,
      directValue,
      indirectValue: 0,
    });
  }

  // 2. Indirect equity via Mutual Funds
  const fTxRows = await db
    .select({
      fundId: fund.fundId,
      mufapFundId: fund.mufapFundId,
      transactionType: fundTransactions.transactionType,
      units: fundTransactions.units,
      nav: fundTransactions.nav,
    })
    .from(fundTransactions)
    .innerJoin(fund, eq(fundTransactions.fundId, fund.fundId))
    .where(inArray(fundTransactions.portfolioId, ids));

  const unitsByFund = new Map<number, { mufapFundId: string; units: number }>();
  for (const ft of fTxRows) {
    const prev = unitsByFund.get(ft.fundId) ?? { mufapFundId: ft.mufapFundId, units: 0 };
    const delta = ft.transactionType === "REDEMPTION" ? -Number(ft.units) : Number(ft.units);
    prev.units += delta;
    unitsByFund.set(ft.fundId, prev);
  }

  for (const [fundId, info] of unitsByFund.entries()) {
    if (info.units <= 0) continue;
    const [latestNav] = await db
      .select({ nav: fundnav.nav })
      .from(fundnav)
      .where(eq(fundnav.mufapFundId, info.mufapFundId))
      .orderBy(desc(fundnav.validityDate))
      .limit(1);
    const fundVal = info.units * (latestNav ? Number(latestNav.nav) : 0);

    const [comp] = await db
      .select()
      .from(fundCompositions)
      .where(eq(fundCompositions.fundId, fundId))
      .limit(1);

    if (comp) {
      for (const h of comp.topHoldings) {
        const indirect = (fundVal * h.weightPercent) / 100;
        const curr = exposureMap.get(h.symbol) ?? {
          symbol: h.symbol,
          name: h.name,
          directValue: 0,
          indirectValue: 0,
        };
        curr.indirectValue += indirect;
        exposureMap.set(h.symbol, curr);
      }
    }
  }

  const all = Array.from(exposureMap.values());
  const totalExposure = all.reduce((acc, x) => acc + x.directValue + x.indirectValue, 0);

  const exposures = all
    .map((x) => {
      const total = x.directValue + x.indirectValue;
      const weightPercent = totalExposure > 0 ? (total / totalExposure) * 100 : 0;
      return {
        ...x,
        totalValue: Number(total.toFixed(2)),
        weightPercent: Number(weightPercent.toFixed(2)),
        concentrationAlert: weightPercent > 15,
      };
    })
    .sort((a, b) => b.totalValue - a.totalValue);

  return c.json({ totalExposure: Number(totalExposure.toFixed(2)), exposures });
});

// Dashboard Cash & Summary
analyticsRoutes.get("/dashboard/summary", async (c) => {
  const user = c.get("user");
  const userPortfolios = await db
    .select()
    .from(portfolios)
    .where(and(eq(portfolios.customerId, user.customerId), eq(portfolios.isActive, 1)));

  const ids = userPortfolios.map((p) => p.portfolioId);
  if (ids.length === 0) {
    return c.json({ cashBalance: 0, portfolioCount: 0 });
  }

  const cashRows = await db
    .select()
    .from(cashAccounts)
    .where(and(inArray(cashAccounts.portfolioId, ids), eq(cashAccounts.isActive, 1)));

  const cashBalance = cashRows.reduce((s, r) => s + Number(r.balance), 0);
  return c.json({
    cashBalance: Number(cashBalance.toFixed(2)),
    portfolioCount: userPortfolios.length,
  });
});
