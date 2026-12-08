import {
  pgSchema,
  bigserial,
  bigint,
  text,
  date,
  numeric,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import { portfolios } from "./common";

export const analyticsSchema = pgSchema("analytics");

export const dailyPortfolioValuations = analyticsSchema.table(
  "daily_portfolio_valuations",
  {
    valuationId: bigserial("valuationid", { mode: "number" }).primaryKey(),
    portfolioId: bigint("portfolioid", { mode: "number" })
      .notNull()
      .references(() => portfolios.portfolioId),
    valuationDate: date("valuationdate").notNull(),
    equitiesValue: numeric("equitiesvalue", { precision: 18, scale: 4 }).default("0").notNull(),
    mutualFundsValue: numeric("mutualfundsvalue", { precision: 18, scale: 4 }).default("0").notNull(),
    fixedIncomeValue: numeric("fixedincomevalue", { precision: 18, scale: 4 }).default("0").notNull(),
    commoditiesValue: numeric("commoditiesvalue", { precision: 18, scale: 4 }).default("0").notNull(),
    cashValue: numeric("cashvalue", { precision: 18, scale: 4 }).default("0").notNull(),
    totalNetWorth: numeric("totalnetworth", { precision: 18, scale: 4 }).default("0").notNull(),
    totalInvestedCost: numeric("totalinvestedcost", { precision: 18, scale: 4 }).default("0").notNull(),
    unrealizedPnL: numeric("unrealizedpnl", { precision: 18, scale: 4 }).default("0").notNull(),
    realizedPnLCumulative: numeric("realizedpnlcumulative", { precision: 18, scale: 4 }).default("0").notNull(),
    dividendIncomeCumulative: numeric("dividendincomecumulative", { precision: 18, scale: 4 }).default("0").notNull(),
  },
  (t) => [uniqueIndex("daily_val_port_date_idx").on(t.portfolioId, t.valuationDate)]
);

export const marketBenchmarks = analyticsSchema.table(
  "market_benchmarks",
  {
    benchmarkId: bigserial("benchmarkid", { mode: "number" }).primaryKey(),
    exchangeCode: text("exchangecode").default("PSX").notNull(),
    symbol: text("symbol").notNull(), // KSE100, KMI30, KSE30, ALLSHR, SP500
    date: date("date").notNull(),
    value: numeric("value", { precision: 18, scale: 4 }).notNull(),
    change: numeric("change", { precision: 18, scale: 4 }).default("0"),
    changePercent: numeric("changepercent", { precision: 8, scale: 4 }).default("0"),
    volume: bigint("volume", { mode: "number" }).default(0),
  },
  (t) => [uniqueIndex("benchmark_sym_date_idx").on(t.symbol, t.date)]
);
