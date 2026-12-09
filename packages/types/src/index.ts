// ==============================================================================
// Finora Shared Domain Interfaces & Types (Multi-Market, Multi-Currency, SCAN)
// ==============================================================================

export type AssetClass =
  | "EQUITY"
  | "MUTUAL_FUND"
  | "FIXED_INCOME"
  | "COMMODITY"
  | "CASH";

export type PortfolioType =
  | "EQUITIES"
  | "MUTUAL_FUNDS"
  | "FIXED_INCOME"
  | "COMMODITIES"
  | "BANK_SAVINGS"
  | "MULTI_ASSET";

export type TaxJurisdiction = "PK" | "US" | "AE" | "UK" | "NONE";

export type CurrencyCode = "PKR" | "USD" | "AED" | "GBP" | "EUR" | string;

export interface ExchangeInfo {
  exchangeCode: string; // e.g. PSX, NASDAQ, NYSE, DFM, LSE
  name: string;
  country: string;
  currency: CurrencyCode;
  timezone: string;
  isActive: boolean;
}

export interface CustomerProfile {
  customerId: number;
  fullName: string;
  cnic?: string | null; // Optional for international users
  email: string;
  phone?: string | null;
  address?: string | null;
  baseCurrency: CurrencyCode;
  taxJurisdiction: TaxJurisdiction;
  isFiler: boolean;
  zakatExempt: boolean;
  isDemo: boolean;
  status: "active" | "inactive";
  accountOpenDate: string;
}

export interface PortfolioSummary {
  portfolioId: number;
  customerId: number;
  portfolioName: string;
  portfolioType: PortfolioType;
  institutionName?: string | null;
  accountNumber?: string | null;
  baseCurrency: CurrencyCode;
  totalCost: number;
  currentValue: number;
  unrealizedPnL: number;
  unrealizedPnLPercentage: number;
  dividendIncome: number;
}

export interface StockHolding {
  symbolId: number;
  exchangeCode: string;
  symbol: string;
  name: string;
  sectorName?: string | null;
  currency: CurrencyCode;
  quantity: number;
  averageCost: number;
  currentPrice: number;
  totalCost: number;
  currentValue: number;
  currentValueInBase: number;
  dividendIncome: number;
  unrealizedPnL: number;
  unrealizedPnLPercentage: number;
}

export interface MutualFundHolding {
  fundId: number;
  mufapFundId: string;
  fundName: string;
  amcName: string;
  category: string;
  currency: CurrencyCode;
  units: number;
  averageCost: number;
  currentNav: number;
  totalCost: number;
  currentValue: number;
  distributedIncome: number;
  unrealizedPnL: number;
  unrealizedPnLPercentage: number;
}

export interface CommodityHolding {
  contractId: number;
  symbol: string;
  name: string;
  commodityType: string;
  unitOfMeasure: string;
  currency: CurrencyCode;
  quantityContracts: number;
  totalWeightInGrams: number;
  totalWeightInTolas: number;
  averageCost: number;
  currentPrice: number;
  totalCost: number;
  currentValue: number;
  unrealizedPnL: number;
  unrealizedPnLPercentage: number;
}

export interface CumulativeNetWorthSnapshot {
  date: string;
  equitiesValue: number;
  mutualFundsValue: number;
  fixedIncomeValue: number;
  commoditiesValue: number;
  cashValue: number;
  totalNetWorth: number;
  totalInvestedCost: number;
}

// --- Stock Analyzer & SCAN Quantitative Scoring ---

export interface StockFundamentalsInput {
  symbol: string;
  exchangeCode: string;
  price: number;
  peRatio?: number | null;
  pbRatio?: number | null;
  sectorAvgPe?: number | null;
  roePercent?: number | null;
  debtToEquity?: number | null;
  dividendYieldPercent?: number | null;
  revenueGrowthYoYPercent?: number | null;
  profitGrowthYoYPercent?: number | null;
  rsi14?: number | null;
  sma50?: number | null;
  sma200?: number | null;
  volumeRatio20d?: number | null; // current volume / 20d avg volume
}

export interface ScanPillarScores {
  value: number; // 0-100
  growth: number; // 0-100
  quality: number; // 0-100
  income: number; // 0-100
  momentum: number; // 0-100
}

export type ScanSignal = "STRONG_BUY" | "ACCUMULATE" | "HOLD" | "WATCH" | "CAUTIOUS";

export interface ScanAnalysisResult {
  symbol: string;
  exchangeCode: string;
  compositeScore: number; // 0-100
  signal: ScanSignal;
  riskTier: "LOW" | "MEDIUM" | "HIGH";
  pillars: ScanPillarScores;
  reasons: string[];
  supportLevel?: number;
  resistanceLevel?: number;
}

// --- Cross-Asset & Benchmark Comparison ---

export interface TimeSeriesPoint {
  date: string;
  value: number;
}

export interface ComparisonSeries {
  id: string;
  label: string;
  category: "PORTFOLIO" | "INDEX" | "MUTUAL_FUND" | "STOCK";
  totalReturnPercent: number;
  annualizedReturnPercent?: number;
  alphaVsBenchmarkPercent?: number;
  points: { date: string; indexedValue: number; returnPercent: number }[];
}
