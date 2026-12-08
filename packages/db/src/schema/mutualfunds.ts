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
} from "drizzle-orm/pg-core";
import { portfolios } from "./common";

export const mutualfundsSchema = pgSchema("mutualfunds");

export const amc = mutualfundsSchema.table("amc", {
  amcId: bigserial("amcid", { mode: "number" }).primaryKey(),
  name: text("name").notNull(),
  mufapAmcId: integer("mufapamcid").unique().notNull(),
  code: text("code"),
  website: text("website"),
  establishedDate: date("establisheddate"),
});

export const fund = mutualfundsSchema.table("fund", {
  fundId: bigserial("fundid", { mode: "number" }).primaryKey(),
  name: text("name").notNull(),
  mufapFundId: integer("mufapfundid").notNull(),
  mufapAmcId: integer("mufapamcid").notNull(),
  code: text("code"),
  pricingMechanism: text("pricingmechanism"),
  category: text("category"),
  sector: text("sector"),
  currency: text("currency").default("PKR").notNull(),
  inceptionDate: date("inceptiondate"),
});

export const fundnav = mutualfundsSchema.table(
  "fundnav",
  {
    fundNavId: bigserial("fundnavid", { mode: "number" }).primaryKey(),
    mufapFundId: integer("mufapfundid").notNull(),
    mufapAmcId: integer("mufapamcid").notNull(),
    offer: numeric("offer", { precision: 18, scale: 4 }),
    repurchase: numeric("repurchase", { precision: 18, scale: 4 }),
    nav: numeric("nav", { precision: 18, scale: 4 }).notNull(),
    validityDate: date("validitydate").notNull(),
    frontEndLoad: numeric("frontendload", { precision: 8, scale: 4 }),
    backEndLoad: numeric("backendload", { precision: 8, scale: 4 }),
    contingent: numeric("contingent", { precision: 8, scale: 4 }),
    market: text("mareket"),
    trustee: text("trustee"),
  },
  (t) => [
    index("fundnav_fund_date_idx").on(t.mufapFundId, t.mufapAmcId, t.validityDate),
  ]
);

export const fundTransactions = mutualfundsSchema.table("transactions", {
  transactionId: bigserial("transactionid", { mode: "number" }).primaryKey(),
  portfolioId: bigint("portfolioid", { mode: "number" })
    .notNull()
    .references(() => portfolios.portfolioId),
  fundId: bigint("fundid", { mode: "number" })
    .notNull()
    .references(() => fund.fundId),
  transactionType: text("transactiontype").notNull(), // PURCHASE | REDEMPTION
  transactionDate: date("transactiondate").notNull(),
  settlementDate: date("settlementdate"),
  units: numeric("units", { precision: 18, scale: 4 }).notNull(),
  nav: numeric("nav", { precision: 18, scale: 4 }).notNull(),
  frontEndLoad: numeric("frontendload", { precision: 18, scale: 4 }).default("0"),
  backEndLoad: numeric("backendload", { precision: 18, scale: 4 }).default("0"),
  taxAmount: numeric("taxamount", { precision: 18, scale: 4 }).default("0"),
  totalCharges: numeric("totalcharges", { precision: 18, scale: 4 }).default("0"),
  grossAmount: numeric("grossamount", { precision: 18, scale: 4 }).notNull(),
  totalAmount: numeric("totalamount", { precision: 18, scale: 4 }).notNull(),
  note: text("note"),
  createdAt: timestamp("createdat").defaultNow(),
});

export interface FundHoldingItem {
  symbol: string;
  name: string;
  weightPercent: number;
  sector?: string;
}

export interface FundSectorAllocation {
  sector: string;
  weightPercent: number;
}

export interface FundAssetAllocation {
  equitiesPct: number;
  fixedIncomePct: number;
  cashPct: number;
  otherPct: number;
}

export const fundCompositions = mutualfundsSchema.table("fund_compositions", {
  compositionId: bigserial("compositionid", { mode: "number" }).primaryKey(),
  fundId: bigint("fundid", { mode: "number" }).references(() => fund.fundId),
  symbol: text("symbol").notNull(),
  name: text("name").notNull(),
  entityType: text("entitytype").default("MUTUAL_FUND").notNull(), // MUTUAL_FUND | ETF
  category: text("category").notNull(),
  riskProfile: text("riskprofile").default("Medium").notNull(),
  reportMonth: text("reportmonth").notNull(),
  aumPkrMillion: numeric("aumpkrmillion", { precision: 18, scale: 2 }),
  expenseRatioPercent: numeric("expenseratiopercent", { precision: 8, scale: 2 }),
  navPerUnit: numeric("navperunit", { precision: 18, scale: 4 }),
  topHoldings: jsonb("topholdings").$type<FundHoldingItem[]>().default([]).notNull(),
  sectorAllocations: jsonb("sectorallocations")
    .$type<FundSectorAllocation[]>()
    .default([])
    .notNull(),
  assetAllocations: jsonb("assetallocations").$type<FundAssetAllocation>(),
  fmrPdfUrl: text("fmrpdfurl"),
  benchmarkName: text("benchmarkname"),
});

export const fundwatermark = mutualfundsSchema.table("fundwatermark", {
  id: bigserial("id", { mode: "number" }).primaryKey(),
  mufapAmcId: integer("mufapamcid").notNull(),
  mufapFundId: integer("mufapfundid").notNull(),
  lastUpdated: date("lastupdated").notNull(),
});
