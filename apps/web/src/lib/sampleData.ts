import { scoreStockForScan } from "@finora/finance";

export interface MarketStockItem {
  symbol: string;
  name: string;
  exchangeCode: string;
  sectorName: string;
  isShariah: boolean;
  price: number;
  changePercent: number;
  peRatio: number;
  pbRatio: number;
  roePercent: number;
  debtToEquity: number;
  dividendYieldPercent: number;
  revenueGrowthYoYPercent: number;
  profitGrowthYoYPercent: number;
  rsi14: number;
  sma50: number;
  sma200: number;
}

export const SAMPLE_PSX_STOCKS: MarketStockItem[] = [
  { symbol: "MEBL", name: "Meezan Bank Limited", exchangeCode: "PSX", sectorName: "Commercial Banks", isShariah: true, price: 246.0, changePercent: 2.15, peRatio: 4.6, pbRatio: 1.75, roePercent: 38.5, debtToEquity: 0.12, dividendYieldPercent: 11.4, revenueGrowthYoYPercent: 28.2, profitGrowthYoYPercent: 31.0, rsi14: 59, sma50: 234, sma200: 210 },
  { symbol: "OGDC", name: "Oil & Gas Development Co.", exchangeCode: "PSX", sectorName: "Oil & Gas Exploration", isShariah: true, price: 198.5, changePercent: 1.42, peRatio: 4.8, pbRatio: 0.72, roePercent: 18.2, debtToEquity: 0.05, dividendYieldPercent: 7.5, revenueGrowthYoYPercent: 16.4, profitGrowthYoYPercent: 24.1, rsi14: 56, sma50: 186, sma200: 162 },
  { symbol: "LUCK", name: "Lucky Cement Limited", exchangeCode: "PSX", sectorName: "Cement", isShariah: true, price: 985.0, changePercent: 0.95, peRatio: 6.9, pbRatio: 1.15, roePercent: 21.0, debtToEquity: 0.31, dividendYieldPercent: 2.1, revenueGrowthYoYPercent: 18.5, profitGrowthYoYPercent: 28.9, rsi14: 61, sma50: 930, sma200: 845 },
  { symbol: "EFERT", name: "Engro Fertilizers Limited", exchangeCode: "PSX", sectorName: "Fertilizer", isShariah: true, price: 204.0, changePercent: -0.35, peRatio: 8.8, pbRatio: 4.1, roePercent: 46.0, debtToEquity: 0.25, dividendYieldPercent: 10.5, revenueGrowthYoYPercent: 22.0, profitGrowthYoYPercent: 19.8, rsi14: 55, sma50: 196, sma200: 175 },
  { symbol: "SYS", name: "Systems Limited", exchangeCode: "PSX", sectorName: "Technology", isShariah: true, price: 512.0, changePercent: 1.85, peRatio: 14.2, pbRatio: 3.1, roePercent: 23.4, debtToEquity: 0.22, dividendYieldPercent: 1.4, revenueGrowthYoYPercent: 32.0, profitGrowthYoYPercent: 26.5, rsi14: 52, sma50: 495, sma200: 440 },
  { symbol: "HUBC", name: "The Hub Power Company", exchangeCode: "PSX", sectorName: "Power Generation", isShariah: true, price: 124.5, changePercent: -0.8, peRatio: 3.9, pbRatio: 0.88, roePercent: 24.5, debtToEquity: 0.65, dividendYieldPercent: 12.8, revenueGrowthYoYPercent: 11.2, profitGrowthYoYPercent: 15.0, rsi14: 48, sma50: 128, sma200: 132 },
];

export const SAMPLE_SCAN_PICKS = SAMPLE_PSX_STOCKS.map((s) => ({
  ...s,
  scan: scoreStockForScan({
    ...s,
    sectorAvgPe: 7.5,
    volumeRatio20d: 1.55,
  }),
})).sort((a, b) => b.scan.compositeScore - a.scan.compositeScore);

export const SAMPLE_FUND_COMPOSITIONS = [
  {
    symbol: "AMMF",
    name: "Al Meezan Mutual Fund",
    amc: "Al Meezan Investments",
    category: "Shariah Compliant Equity",
    riskProfile: "High",
    aumPkrMillion: 8450,
    expenseRatioPercent: 2.35,
    navPerUnit: 28.12,
    return1YPercent: 36.4,
    benchmarkName: "KMI-30",
    topHoldings: [
      { symbol: "MEBL", name: "Meezan Bank Limited", weightPercent: 14.2, sector: "Commercial Banks" },
      { symbol: "OGDC", name: "Oil & Gas Dev Co.", weightPercent: 11.8, sector: "Oil & Gas" },
      { symbol: "LUCK", name: "Lucky Cement Limited", weightPercent: 9.6, sector: "Cement" },
      { symbol: "SYS", name: "Systems Limited", weightPercent: 8.4, sector: "Technology" },
      { symbol: "EFERT", name: "Engro Fertilizers", weightPercent: 7.1, sector: "Fertilizer" },
    ],
    assetAllocations: { equitiesPct: 91.5, fixedIncomePct: 0, cashPct: 8.5 },
  },
  {
    symbol: "UBLSF",
    name: "UBL Stock Advantage Fund",
    amc: "UBL Fund Managers",
    category: "Conventional Equity",
    riskProfile: "High",
    aumPkrMillion: 6120,
    expenseRatioPercent: 2.5,
    navPerUnit: 114.65,
    return1YPercent: 33.1,
    benchmarkName: "KSE-100",
    topHoldings: [
      { symbol: "OGDC", name: "Oil & Gas Dev Co.", weightPercent: 12.5, sector: "Oil & Gas" },
      { symbol: "HUBC", name: "Hub Power Company", weightPercent: 10.4, sector: "Power" },
      { symbol: "LUCK", name: "Lucky Cement Limited", weightPercent: 9.1, sector: "Cement" },
      { symbol: "MEBL", name: "Meezan Bank Limited", weightPercent: 8.8, sector: "Commercial Banks" },
    ],
    assetAllocations: { equitiesPct: 89.0, fixedIncomePct: 0, cashPct: 11.0 },
  },
  {
    symbol: "MCF",
    name: "Meezan Cash Fund",
    amc: "Al Meezan Investments",
    category: "Shariah Money Market",
    riskProfile: "Low",
    aumPkrMillion: 34200,
    expenseRatioPercent: 0.85,
    navPerUnit: 52.4,
    return1YPercent: 18.2,
    benchmarkName: "3M PKRV",
    topHoldings: [
      { symbol: "GOP-SUKUK", name: "GoP Ijarah Sukuk", weightPercent: 48.0, sector: "Sovereign" },
      { symbol: "BANK-TDR", name: "Islamic Bank Placements", weightPercent: 44.0, sector: "Money Market" },
    ],
    assetAllocations: { equitiesPct: 0, fixedIncomePct: 56.0, cashPct: 44.0 },
  },
];
