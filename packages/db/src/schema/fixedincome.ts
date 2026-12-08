import {
  pgSchema,
  bigserial,
  bigint,
  text,
  date,
  integer,
  numeric,
  timestamp,
} from "drizzle-orm/pg-core";
import { portfolios } from "./common";

export const fixedincomeSchema = pgSchema("fixedincome");

export const fixedIncomeInstruments = fixedincomeSchema.table("instruments", {
  instrumentId: bigserial("instrumentid", { mode: "number" }).primaryKey(),
  symbol: text("symbol").unique().notNull(),
  name: text("name").notNull(),
  instrumentType: text("instrumenttype").notNull(), // TBILL | PIB_FIXED | PIB_FLOATER | SUKUK_IJARA
  currency: text("currency").default("PKR").notNull(),
  tenorMonths: integer("tenormonths").notNull(),
  couponRatePercent: numeric("couponratepercent", { precision: 8, scale: 4 }),
  couponFrequency: text("couponfrequency").default("ZERO_COUPON").notNull(),
  faceValue: numeric("facevalue", { precision: 18, scale: 2 }).default("100").notNull(),
  issueDate: date("issuedate"),
  maturityDate: date("maturitydate"),
  currentCutoffYield: numeric("currentcutoffyield", { precision: 8, scale: 4 }),
  description: text("description"),
});

export const yieldHistory = fixedincomeSchema.table("yield_history", {
  yieldId: bigserial("yieldid", { mode: "number" }).primaryKey(),
  instrumentId: bigint("instrumentid", { mode: "number" })
    .notNull()
    .references(() => fixedIncomeInstruments.instrumentId),
  yieldDate: date("yielddate").notNull(),
  cutoffYieldPercent: numeric("cutoffyieldpercent", { precision: 8, scale: 4 }).notNull(),
  bidPrice: numeric("bidprice", { precision: 12, scale: 4 }),
  offerPrice: numeric("offerprice", { precision: 12, scale: 4 }),
  source: text("source").default("SBP_AUCTION"),
});

export const fixedIncomeTransactions = fixedincomeSchema.table(
  "fixed_income_transactions",
  {
    transactionId: bigserial("transactionid", { mode: "number" }).primaryKey(),
    portfolioId: bigint("portfolioid", { mode: "number" })
      .notNull()
      .references(() => portfolios.portfolioId),
    instrumentId: bigint("instrumentid", { mode: "number" })
      .notNull()
      .references(() => fixedIncomeInstruments.instrumentId),
    transactionType: text("transactiontype").notNull(), // BUY | SELL | MATURITY_REDEMPTION
    transactionDate: date("transactiondate").notNull(),
    settlementDate: date("settlementdate"),
    faceValueAmount: numeric("facevalueamount", { precision: 18, scale: 2 }).notNull(),
    cleanPrice: numeric("cleanprice", { precision: 12, scale: 4 }).notNull(),
    accruedInterest: numeric("accruedinterest", { precision: 18, scale: 4 }).default("0"),
    dirtyPrice: numeric("dirtyprice", { precision: 12, scale: 4 }).notNull(),
    totalAmount: numeric("totalamount", { precision: 18, scale: 4 }).notNull(),
    yieldAtPurchase: numeric("yieldatpurchase", { precision: 8, scale: 4 }),
    brokerageFee: numeric("brokeragefee", { precision: 18, scale: 4 }).default("0"),
    taxAmount: numeric("taxamount", { precision: 18, scale: 4 }).default("0"),
    note: text("note"),
    createdAt: timestamp("createdat").defaultNow(),
  }
);
