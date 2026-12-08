import {
  pgSchema,
  bigserial,
  bigint,
  text,
  date,
  numeric,
  timestamp,
} from "drizzle-orm/pg-core";
import { portfolios } from "./common";

export const commoditiesSchema = pgSchema("commodities");

export const commodityContracts = commoditiesSchema.table("contracts", {
  contractId: bigserial("contractid", { mode: "number" }).primaryKey(),
  symbol: text("symbol").unique().notNull(), // GOLD-1TOLA, GOLD-10TOLA, GOLD-100G, GOLD-1OZ, SILVER-100OZ
  name: text("name").notNull(),
  commodityType: text("commoditytype").notNull(), // GOLD | SILVER | PLATINUM | CRUDE_OIL
  unitOfMeasure: text("unitofmeasure").notNull(), // TOLA | GRAM | TROY_OUNCE | BARREL
  contractSize: numeric("contractsize", { precision: 12, scale: 4 }).default("1").notNull(),
  currency: text("currency").default("PKR").notNull(),
  lastPrice: numeric("lastprice", { precision: 18, scale: 4 }),
  dayChangePercent: numeric("daychangepercent", { precision: 8, scale: 2 }),
  description: text("description"),
});

export const commodityPriceHistory = commoditiesSchema.table("price_history", {
  priceId: bigserial("priceid", { mode: "number" }).primaryKey(),
  contractId: bigint("contractid", { mode: "number" })
    .notNull()
    .references(() => commodityContracts.contractId),
  priceDate: date("pricedate").notNull(),
  openPrice: numeric("openprice", { precision: 18, scale: 4 }).notNull(),
  highPrice: numeric("highprice", { precision: 18, scale: 4 }).notNull(),
  lowPrice: numeric("lowprice", { precision: 18, scale: 4 }).notNull(),
  closePrice: numeric("closeprice", { precision: 18, scale: 4 }).notNull(),
  volume: numeric("volume", { precision: 18, scale: 2 }).default("0"),
});

export const commodityTrades = commoditiesSchema.table("commodity_trades", {
  tradeId: bigserial("tradeid", { mode: "number" }).primaryKey(),
  portfolioId: bigint("portfolioid", { mode: "number" })
    .notNull()
    .references(() => portfolios.portfolioId),
  contractId: bigint("contractid", { mode: "number" })
    .notNull()
    .references(() => commodityContracts.contractId),
  tradeType: text("tradetype").notNull(), // BUY | SELL
  tradeDate: date("tradedate").notNull(),
  settlementDate: date("settlementdate"),
  quantityContracts: numeric("quantitycontracts", { precision: 18, scale: 4 }).notNull(),
  pricePerContract: numeric("pricepercontract", { precision: 18, scale: 4 }).notNull(),
  brokerageFee: numeric("brokeragefee", { precision: 18, scale: 4 }).default("0"),
  taxAmount: numeric("taxamount", { precision: 18, scale: 4 }).default("0"),
  totalCharges: numeric("totalcharges", { precision: 18, scale: 4 }).default("0"),
  totalAmount: numeric("totalamount", { precision: 18, scale: 4 }).notNull(),
  note: text("note"),
  createdAt: timestamp("createdat").defaultNow(),
});
