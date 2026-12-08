import {
  pgSchema,
  bigserial,
  bigint,
  text,
  date,
  integer,
  numeric,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";

export const commonSchema = pgSchema("common");

export const exchanges = commonSchema.table("exchanges", {
  exchangeId: bigserial("exchangeid", { mode: "number" }).primaryKey(),
  exchangeCode: text("exchangecode").unique().notNull(), // PSX, NASDAQ, NYSE, LSE, DFM
  name: text("name").notNull(),
  country: text("country").notNull(),
  currency: text("currency").default("PKR").notNull(),
  timezone: text("timezone").default("Asia/Karachi").notNull(),
  isActive: integer("isactive").default(1).notNull(),
});

export const fxRates = commonSchema.table(
  "fx_rates",
  {
    fxRateId: bigserial("fxrateid", { mode: "number" }).primaryKey(),
    baseCurrency: text("basecurrency").notNull(), // e.g. USD
    quoteCurrency: text("quotecurrency").notNull(), // e.g. PKR
    rateDate: date("ratedate").notNull(),
    rate: numeric("rate", { precision: 18, scale: 6 }).notNull(),
    source: text("source").default("EXCHANGERATE_API"),
  },
  (t) => [
    uniqueIndex("fx_rates_pair_date_idx").on(
      t.baseCurrency,
      t.quoteCurrency,
      t.rateDate
    ),
  ]
);

export const customers = commonSchema.table("customers", {
  customerId: bigserial("customerid", { mode: "number" }).primaryKey(),
  fullName: text("fullname").notNull(),
  cnic: text("cnic").unique(), // Optional for international users
  email: text("email").unique().notNull(),
  phone: text("phone"),
  address: text("address"),
  baseCurrency: text("basecurrency").default("PKR").notNull(),
  taxJurisdiction: text("taxjurisdiction").default("PK").notNull(), // PK, US, AE, UK, NONE
  accountOpenDate: date("accountopendate").defaultNow(),
  status: text("status").default("active"),
  isFiler: integer("isfiler").default(0), // 1 = Active Filer, 0 = Non-Filer
  zakatExempt: integer("zakatexempt").default(0), // 1 = Exempt (CZ-50), 0 = 2.5%
  passwordHash: text("password_hash"),
  isDemo: integer("is_demo").default(0), // 1 = Public Sandbox, 0 = Private User
  createdAt: timestamp("createdat").defaultNow(),
  updatedAt: timestamp("updatedat").defaultNow(),
  createdBy: text("createdby").default("system"),
  updatedBy: text("updatedby").default("system"),
  isActive: integer("isactive").default(1),
});

export const portfolios = commonSchema.table("portfolios", {
  portfolioId: bigserial("portfolioid", { mode: "number" }).primaryKey(),
  customerId: bigint("customerid", { mode: "number" })
    .notNull()
    .references(() => customers.customerId),
  portfolioName: text("portfolioname").notNull(),
  portfolioDescription: text("portfoliodescription"),
  portfolioType: text("portfoliotype").default("MULTI_ASSET"),
  institutionName: text("institutionname"),
  accountNumber: text("accountnumber"),
  baseCurrency: text("basecurrency").default("PKR").notNull(),
  createdAt: timestamp("createdat").defaultNow(),
  updatedAt: timestamp("updatedat").defaultNow(),
  createdBy: text("createdby").default("system"),
  updatedBy: text("updatedby").default("system"),
  isActive: integer("isactive").default(1),
});

export const cashAccounts = commonSchema.table("cash_accounts", {
  cashAccountId: bigserial("cashaccountid", { mode: "number" }).primaryKey(),
  portfolioId: bigint("portfolioid", { mode: "number" })
    .notNull()
    .references(() => portfolios.portfolioId),
  accountName: text("accountname").notNull(),
  currency: text("currency").default("PKR").notNull(),
  balance: numeric("balance", { precision: 18, scale: 4 }).default("0").notNull(),
  createdAt: timestamp("createdat").defaultNow(),
  updatedAt: timestamp("updatedat").defaultNow(),
  createdBy: text("createdby").default("system"),
  updatedBy: text("updatedby").default("system"),
  isActive: integer("isactive").default(1),
});

export const customersRelations = relations(customers, ({ many }) => ({
  portfolios: many(portfolios),
}));

export const portfoliosRelations = relations(portfolios, ({ one, many }) => ({
  customer: one(customers, {
    fields: [portfolios.customerId],
    references: [customers.customerId],
  }),
  cashAccounts: many(cashAccounts),
}));

export const cashAccountsRelations = relations(cashAccounts, ({ one }) => ({
  portfolio: one(portfolios, {
    fields: [cashAccounts.portfolioId],
    references: [portfolios.portfolioId],
  }),
}));
