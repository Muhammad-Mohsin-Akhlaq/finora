import {
  pgSchema,
  bigserial,
  bigint,
  text,
  date,
  integer,
  numeric,
  timestamp,
  jsonb,
  index,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import { portfolios, cashAccounts } from "./common";

export const stocksSchema = pgSchema("stocks");

export const stockmarketsymbols = stocksSchema.table(
  "stockmarketsymbols",
  {
    stockMarketSymbolsId: bigserial("stockmarketsymbolsid", {
      mode: "number",
    }).primaryKey(),
    exchangeCode: text("exchangecode").default("PSX").notNull(),
    symbol: text("symbol").notNull(),
    name: text("name").notNull(),
    sectorName: text("sectorname"),
    currency: text("currency").default("PKR").notNull(),
    isEtf: integer("isetf").default(0),
    isDebt: integer("isdebt").default(0),
    isGem: integer("isgem").default(0),
    isShariah: integer("isshariah").default(0),
    isActive: integer("isactive").default(1),
  },
  (t) => [uniqueIndex("stocks_exchange_symbol_idx").on(t.exchangeCode, t.symbol)]
);

export const stockmarketdata = stocksSchema.table(
  "stockmarketdata",
  {
    stockMarketDataId: bigserial("stockmarketdataid", {
      mode: "number",
    }).primaryKey(),
    exchangeCode: text("exchangecode").default("PSX").notNull(),
    symbol: text("symbol").notNull(),
    date: date("date").notNull(),
    open: numeric("open", { precision: 18, scale: 4 }).notNull(),
    high: numeric("high", { precision: 18, scale: 4 }).notNull(),
    low: numeric("low", { precision: 18, scale: 4 }).notNull(),
    close: numeric("close", { precision: 18, scale: 4 }).notNull(),
    volume: bigint("volume", { mode: "number" }).default(0).notNull(),
  },
  (t) => [
    uniqueIndex("stockmarketdata_ex_sym_date_idx").on(
      t.exchangeCode,
      t.symbol,
      t.date
    ),
    index("stockmarketdata_sym_date_idx").on(t.symbol, t.date),
  ]
);

// Sarmaaya-style Stock Analyzer Fundamentals
export const stockFundamentals = stocksSchema.table("stock_fundamentals", {
  fundamentalId: bigserial("fundamentalid", { mode: "number" }).primaryKey(),
  stockMarketSymbolsId: bigint("stockmarketsymbolsid", { mode: "number" })
    .unique()
    .notNull()
    .references(() => stockmarketsymbols.stockMarketSymbolsId),
  marketCapMillion: numeric("marketcapmillion", { precision: 18, scale: 2 }),
  peRatio: numeric("peratio", { precision: 10, scale: 2 }),
  pbRatio: numeric("pbratio", { precision: 10, scale: 2 }),
  epsTtm: numeric("epsttm", { precision: 12, scale: 2 }),
  dividendYieldPercent: numeric("dividendyieldpercent", {
    precision: 8,
    scale: 2,
  }),
  roePercent: numeric("roepercent", { precision: 8, scale: 2 }),
  roaPercent: numeric("roapercent", { precision: 8, scale: 2 }),
  debtToEquity: numeric("debttoequity", { precision: 10, scale: 2 }),
  revenueGrowthYoYPercent: numeric("revenuegrowthyoypercent", {
    precision: 8,
    scale: 2,
  }),
  profitGrowthYoYPercent: numeric("profitgrowthyoypercent", {
    precision: 8,
    scale: 2,
  }),
  high52W: numeric("high52w", { precision: 18, scale: 4 }),
  low52W: numeric("low52w", { precision: 18, scale: 4 }),
  updatedAt: timestamp("updatedat").defaultNow(),
});

// SCAN-style Quantitative Stock Suggestions & Scores
export const stockScanScores = stocksSchema.table("stock_scan_scores", {
  scanScoreId: bigserial("scanscoreid", { mode: "number" }).primaryKey(),
  stockMarketSymbolsId: bigint("stockmarketsymbolsid", { mode: "number" })
    .unique()
    .notNull()
    .references(() => stockmarketsymbols.stockMarketSymbolsId),
  compositeScore: integer("compositescore").notNull(),
  signal: text("signal").notNull(), // STRONG_BUY | ACCUMULATE | HOLD | WATCH | CAUTIOUS
  riskTier: text("risktier").notNull(), // LOW | MEDIUM | HIGH
  valueScore: integer("valuescore").notNull(),
  growthScore: integer("growthscore").notNull(),
  qualityScore: integer("qualityscore").notNull(),
  incomeScore: integer("incomescore").notNull(),
  momentumScore: integer("momentumscore").notNull(),
  reasons: jsonb("reasons").$type<string[]>().default([]).notNull(),
  supportLevel: numeric("supportlevel", { precision: 18, scale: 4 }),
  resistanceLevel: numeric("resistancelevel", { precision: 18, scale: 4 }),
  scoredAt: timestamp("scoredat").defaultNow(),
});

export const trades = stocksSchema.table("trades", {
  tradeId: bigserial("tradeid", { mode: "number" }).primaryKey(),
  portfolioId: bigint("portfolioid", { mode: "number" })
    .notNull()
    .references(() => portfolios.portfolioId),
  stockMarketSymbolsId: bigint("stockmarketsymbolsid", { mode: "number" })
    .notNull()
    .references(() => stockmarketsymbols.stockMarketSymbolsId),
  tradeType: text("tradetype").notNull(), // BUY | SELL
  tradeDate: date("tradedate").notNull(),
  settlementDate: date("settlementdate"),
  quantity: numeric("quantity", { precision: 18, scale: 4 }).notNull(),
  pricePerShare: numeric("pricepershare", { precision: 18, scale: 4 }).notNull(),
  brokerageFee: numeric("brokeragefee", { precision: 18, scale: 4 }).default("0"),
  cdcFee: numeric("cdcfee", { precision: 18, scale: 4 }).default("0"),
  taxAmount: numeric("taxamount", { precision: 18, scale: 4 }).default("0"),
  totalCharges: numeric("totalcharges", { precision: 18, scale: 4 }).default("0"),
  totalAmount: numeric("totalamount", { precision: 18, scale: 4 }).notNull(),
  note: text("note"),
  createdAt: timestamp("createdat").defaultNow(),
});

export const corporateactions = stocksSchema.table("corporateactions", {
  corporateActionId: bigserial("corporateactionid", {
    mode: "number",
  }).primaryKey(),
  stockMarketSymbolsId: bigint("stockmarketsymbolsid", { mode: "number" })
    .notNull()
    .references(() => stockmarketsymbols.stockMarketSymbolsId),
  actionType: text("actiontype").notNull(), // DIVIDEND | BONUS | STOCK_SPLIT
  actionDate: date("actiondate").notNull(),
  rate: numeric("rate", { precision: 18, scale: 4 }).notNull(),
  description: text("description"),
  isProcessed: integer("isprocessed").default(0),
});

export const dividendApprovalQueue = stocksSchema.table(
  "dividend_approval_queue",
  {
    queueId: bigserial("queueid", { mode: "number" }).primaryKey(),
    portfolioId: bigint("portfolioid", { mode: "number" })
      .notNull()
      .references(() => portfolios.portfolioId),
    symbol: text("symbol").notNull(),
    securityName: text("securityname").notNull(),
    securityType: text("securitytype").default("STOCK").notNull(),
    announcementDate: date("announcementdate").notNull(),
    bookClosureDate: date("bookclosuredate"),
    dividendRate: numeric("dividendrate", { precision: 18, scale: 4 }).notNull(),
    holdingQuantity: numeric("holdingquantity", {
      precision: 18,
      scale: 4,
    }).notNull(),
    grossAmount: numeric("grossamount", { precision: 18, scale: 4 }).notNull(),
    whtTaxRatePercent: numeric("whttaxratepercent", {
      precision: 8,
      scale: 2,
    }).notNull(),
    whtAmount: numeric("whtamount", { precision: 18, scale: 4 }).notNull(),
    zakatAmount: numeric("zakatamount", { precision: 18, scale: 4 })
      .default("0")
      .notNull(),
    netAmount: numeric("netamount", { precision: 18, scale: 4 }).notNull(),
    status: text("status").default("PENDING_APPROVAL").notNull(),
    approvedAt: timestamp("approvedat"),
    creditedCashAccountId: bigint("creditedcashaccountid", {
      mode: "number",
    }).references(() => cashAccounts.cashAccountId),
  }
);

export const financialResultsAnnouncements = stocksSchema.table(
  "financial_results_announcements",
  {
    resultId: bigserial("resultid", { mode: "number" }).primaryKey(),
    stockMarketSymbolsId: bigint("stockmarketsymbolsid", { mode: "number" })
      .notNull()
      .references(() => stockmarketsymbols.stockMarketSymbolsId),
    symbol: text("symbol").notNull(),
    companyName: text("companyname").notNull(),
    periodType: text("periodtype").notNull(),
    fiscalYear: text("fiscalyear").notNull(),
    announcementDate: date("announcementdate").notNull(),
    revenuePkrMillion: numeric("revenuepkrmillion", { precision: 18, scale: 2 }),
    revenueGrowthYoYPercent: numeric("revenuegrowthyoypercent", {
      precision: 8,
      scale: 2,
    }),
    profitAfterTaxMillion: numeric("profitaftertaxmillion", {
      precision: 18,
      scale: 2,
    }),
    profitGrowthYoYPercent: numeric("profitgrowthyoypercent", {
      precision: 8,
      scale: 2,
    }),
    epsPkr: numeric("epspkr", { precision: 12, scale: 2 }),
    epsPreviousYearPkr: numeric("epspreviousyearpkr", {
      precision: 12,
      scale: 2,
    }),
    cashDividendPerShare: numeric("cashdividendpershare", {
      precision: 12,
      scale: 2,
    }),
    bonusPercent: numeric("bonuspercent", { precision: 8, scale: 2 }),
    rightPercent: numeric("rightpercent", { precision: 8, scale: 2 }),
    bookClosureStart: date("bookclosurestart"),
    bookClosureEnd: date("bookclosureend"),
    exDate: date("exdate"),
    rawSummaryText: text("rawsummarytext"),
  }
);

export const stockmarketwatermark = stocksSchema.table("stockmarketwatermark", {
  id: bigserial("id", { mode: "number" }).primaryKey(),
  exchangeCode: text("exchangecode").default("PSX").notNull(),
  lastUpdated: date("lastupdated").notNull(),
});

export const stockmarketsymbolwatermark = stocksSchema.table(
  "stockmarketsymbolwatermark",
  {
    id: bigserial("id", { mode: "number" }).primaryKey(),
    symbol: text("symbol").unique().notNull(),
    lastUpdated: date("lastupdated").notNull(),
  }
);
