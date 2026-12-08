import { Hono } from "hono";
import { z } from "zod";
import {
  db,
  portfolios,
  trades,
  stockmarketsymbols,
  stockmarketdata,
  cashAccounts,
  eq,
  and,
  asc,
  desc,
} from "@finora/db";
import { computeWeightedAveragePosition } from "@finora/finance";
import { requireAuth, type AuthPayload } from "../lib/auth";

type AppEnv = { Variables: { user: AuthPayload } };
export const holdingsRoutes = new Hono<AppEnv>();
holdingsRoutes.use("*", requireAuth);

// Get weighted average stock holdings for a user's portfolio
holdingsRoutes.get("/portfolios/:id/holdings/stocks", async (c) => {
  const user = c.get("user");
  const portfolioId = Number(c.req.param("id"));

  const [owned] = await db
    .select()
    .from(portfolios)
    .where(and(eq(portfolios.portfolioId, portfolioId), eq(portfolios.customerId, user.customerId)))
    .limit(1);

  if (!owned) return c.json({ error: "Portfolio not found" }, 404);

  const txRows = await db
    .select({
      tradeId: trades.tradeId,
      symbolId: stockmarketsymbols.stockMarketSymbolsId,
      symbol: stockmarketsymbols.symbol,
      name: stockmarketsymbols.name,
      exchangeCode: stockmarketsymbols.exchangeCode,
      sectorName: stockmarketsymbols.sectorName,
      currency: stockmarketsymbols.currency,
      tradeType: trades.tradeType,
      quantity: trades.quantity,
      pricePerShare: trades.pricePerShare,
      brokerageFee: trades.brokerageFee,
      cdcFee: trades.cdcFee,
      taxAmount: trades.taxAmount,
    })
    .from(trades)
    .innerJoin(stockmarketsymbols, eq(trades.stockMarketSymbolsId, stockmarketsymbols.stockMarketSymbolsId))
    .where(eq(trades.portfolioId, portfolioId))
    .orderBy(asc(trades.tradeDate), asc(trades.tradeId));

  const grouped = new Map<number, typeof txRows>();
  for (const r of txRows) {
    const list = grouped.get(r.symbolId) ?? [];
    list.push(r);
    grouped.set(r.symbolId, list);
  }

  const holdings = [];
  for (const [symbolId, list] of grouped.entries()) {
    const first = list[0];
    if (!first) continue;

    const pos = computeWeightedAveragePosition(
      list.map((t) => ({
        type: t.tradeType === "SELL" ? "SELL" : "BUY",
        quantity: Number(t.quantity),
        pricePerUnit: Number(t.pricePerShare),
        fees: Number(t.brokerageFee ?? 0) + Number(t.cdcFee ?? 0) + Number(t.taxAmount ?? 0),
      }))
    );

    if (pos.quantity <= 0) continue;

    const [latestPriceRow] = await db
      .select({ close: stockmarketdata.close })
      .from(stockmarketdata)
      .where(eq(stockmarketdata.symbol, first.symbol))
      .orderBy(desc(stockmarketdata.date))
      .limit(1);

    const currentPrice = latestPriceRow ? Number(latestPriceRow.close) : pos.averageCost;
    const currentValue = pos.quantity * currentPrice;
    const unrealizedPnL = currentValue - pos.totalCost;
    const unrealizedPnLPercentage =
      pos.totalCost > 0 ? (unrealizedPnL / pos.totalCost) * 100 : 0;

    holdings.push({
      symbolId,
      symbol: first.symbol,
      name: first.name,
      exchangeCode: first.exchangeCode,
      sectorName: first.sectorName,
      currency: first.currency,
      quantity: Number(pos.quantity.toFixed(4)),
      averageCost: Number(pos.averageCost.toFixed(2)),
      currentPrice: Number(currentPrice.toFixed(2)),
      totalCost: Number(pos.totalCost.toFixed(2)),
      currentValue: Number(currentValue.toFixed(2)),
      unrealizedPnL: Number(unrealizedPnL.toFixed(2)),
      unrealizedPnLPercentage: Number(unrealizedPnLPercentage.toFixed(2)),
      realizedPnL: Number(pos.realizedPnL.toFixed(2)),
    });
  }

  return c.json({ portfolioId, holdings });
});

const tradeSchema = z.object({
  portfolioId: z.number().int().positive(),
  symbol: z.string().min(1),
  tradeType: z.enum(["BUY", "SELL"]),
  tradeDate: z.string(),
  quantity: z.number().positive(),
  pricePerShare: z.number().positive(),
  brokerageFee: z.number().nonnegative().default(0),
  note: z.string().optional(),
});

// Record BUY/SELL equity trade into immutable ledger
holdingsRoutes.post("/trades/stocks", async (c) => {
  const user = c.get("user");
  const parsed = tradeSchema.safeParse(await c.req.json());
  if (!parsed.success) return c.json({ error: parsed.error.flatten() }, 400);
  const d = parsed.data;

  const [owned] = await db
    .select()
    .from(portfolios)
    .where(and(eq(portfolios.portfolioId, d.portfolioId), eq(portfolios.customerId, user.customerId)))
    .limit(1);
  if (!owned) return c.json({ error: "Portfolio not found" }, 404);

  const [sym] = await db
    .select()
    .from(stockmarketsymbols)
    .where(eq(stockmarketsymbols.symbol, d.symbol.toUpperCase()))
    .limit(1);
  if (!sym) return c.json({ error: `Symbol ${d.symbol} not found` }, 404);

  const gross = d.quantity * d.pricePerShare;
  const totalAmount = d.tradeType === "BUY" ? gross + d.brokerageFee : gross - d.brokerageFee;

  const [inserted] = await db
    .insert(trades)
    .values({
      portfolioId: d.portfolioId,
      stockMarketSymbolsId: sym.stockMarketSymbolsId,
      tradeType: d.tradeType,
      tradeDate: d.tradeDate,
      quantity: d.quantity.toFixed(4),
      pricePerShare: d.pricePerShare.toFixed(4),
      brokerageFee: d.brokerageFee.toFixed(4),
      totalCharges: d.brokerageFee.toFixed(4),
      totalAmount: totalAmount.toFixed(4),
      note: d.note ?? null,
    })
    .returning();

  return c.json({ trade: inserted }, 201);
});
