import bcrypt from "bcryptjs";
import {
  db,
  pool,
  exchanges,
  fxRates,
  customers,
  portfolios,
  cashAccounts,
  stockmarketsymbols,
  stockmarketdata,
  stockFundamentals,
  stockScanScores,
  trades,
  amc,
  fund,
  fundnav,
  fundTransactions,
  fundCompositions,
  commodityContracts,
  commodityTrades,
  marketBenchmarks,
  eq,
} from "./index";
import { scoreStockForScan } from "@finora/finance";

async function main() {
  console.log("Seeding Finora database...");

  // 1. Exchanges (Multi-market ready)
  await db
    .insert(exchanges)
    .values([
      { exchangeCode: "PSX", name: "Pakistan Stock Exchange", country: "PK", currency: "PKR", timezone: "Asia/Karachi" },
      { exchangeCode: "NASDAQ", name: "NASDAQ Stock Market", country: "US", currency: "USD", timezone: "America/New_York" },
      { exchangeCode: "NYSE", name: "New York Stock Exchange", country: "US", currency: "USD", timezone: "America/New_York" },
    ])
    .onConflictDoNothing();

  // 2. FX Rates
  await db
    .insert(fxRates)
    .values([
      { baseCurrency: "USD", quoteCurrency: "PKR", rateDate: "2026-12-08", rate: "278.500000" },
      { baseCurrency: "AED", quoteCurrency: "PKR", rateDate: "2026-12-08", rate: "75.830000" },
    ])
    .onConflictDoNothing();

  // 3. PSX Stocks + Fundamentals + SCAN Scores + 60-day Price History
  const sampleStocks = [
    { symbol: "OGDC", name: "Oil & Gas Development Company", sector: "Oil & Gas Exploration", shariah: 1, price: 198.5, pe: 4.8, pb: 0.72, eps: 41.3, divYield: 7.5, roe: 18.2, debtEq: 0.05, revGrowth: 16.4, patGrowth: 24.1, rsi: 56, sma50: 186.0, sma200: 162.0 },
    { symbol: "MEBL", name: "Meezan Bank Limited", sector: "Commercial Banks", shariah: 1, price: 246.0, pe: 4.6, pb: 1.75, eps: 53.5, divYield: 11.4, roe: 38.5, debtEq: 0.12, revGrowth: 28.2, patGrowth: 31.0, rsi: 59, sma50: 234.0, sma200: 210.0 },
    { symbol: "SYS", name: "Systems Limited", sector: "Technology & Communication", shariah: 1, price: 512.0, pe: 14.2, pb: 3.1, eps: 36.1, divYield: 1.4, roe: 23.4, debtEq: 0.22, revGrowth: 32.0, patGrowth: 26.5, rsi: 52, sma50: 495.0, sma200: 440.0 },
    { symbol: "LUCK", name: "Lucky Cement Limited", sector: "Cement", shariah: 1, price: 985.0, pe: 6.9, pb: 1.15, eps: 142.7, divYield: 2.1, roe: 21.0, debtEq: 0.31, revGrowth: 18.5, patGrowth: 28.9, rsi: 61, sma50: 930.0, sma200: 845.0 },
    { symbol: "HUBC", name: "The Hub Power Company", sector: "Power Generation", shariah: 1, price: 124.5, pe: 3.9, pb: 0.88, eps: 31.9, divYield: 12.8, roe: 24.5, debtEq: 0.65, revGrowth: 11.2, patGrowth: 15.0, rsi: 48, sma50: 128.0, sma200: 132.0 },
    { symbol: "EFERT", name: "Engro Fertilizers Limited", sector: "Fertilizer", shariah: 1, price: 204.0, pe: 8.8, pb: 4.1, eps: 23.2, divYield: 10.5, roe: 46.0, debtEq: 0.25, revGrowth: 22.0, patGrowth: 19.8, rsi: 55, sma50: 196.0, sma200: 175.0 },
  ];

  const symbolMap = new Map<string, number>();

  for (const s of sampleStocks) {
    const [inserted] = await db
      .insert(stockmarketsymbols)
      .values({
        exchangeCode: "PSX",
        symbol: s.symbol,
        name: s.name,
        sectorName: s.sector,
        currency: "PKR",
        isShariah: s.shariah,
        isActive: 1,
      })
      .onConflictDoNothing()
      .returning();

    let symId = inserted?.stockMarketSymbolsId;
    if (!symId) {
      const [existing] = await db
        .select()
        .from(stockmarketsymbols)
        .where(eq(stockmarketsymbols.symbol, s.symbol))
        .limit(1);
      symId = existing?.stockMarketSymbolsId;
    }
    if (!symId) continue;
    symbolMap.set(s.symbol, symId);

    await db
      .insert(stockFundamentals)
      .values({
        stockMarketSymbolsId: symId,
        peRatio: s.pe.toFixed(2),
        pbRatio: s.pb.toFixed(2),
        epsTtm: s.eps.toFixed(2),
        dividendYieldPercent: s.divYield.toFixed(2),
        roePercent: s.roe.toFixed(2),
        debtToEquity: s.debtEq.toFixed(2),
        revenueGrowthYoYPercent: s.revGrowth.toFixed(2),
        profitGrowthYoYPercent: s.patGrowth.toFixed(2),
        high52W: (s.price * 1.12).toFixed(4),
        low52W: (s.price * 0.74).toFixed(4),
      })
      .onConflictDoNothing();

    const scan = scoreStockForScan({
      symbol: s.symbol,
      exchangeCode: "PSX",
      price: s.price,
      peRatio: s.pe,
      pbRatio: s.pb,
      sectorAvgPe: 7.5,
      roePercent: s.roe,
      debtToEquity: s.debtEq,
      dividendYieldPercent: s.divYield,
      revenueGrowthYoYPercent: s.revGrowth,
      profitGrowthYoYPercent: s.patGrowth,
      rsi14: s.rsi,
      sma50: s.sma50,
      sma200: s.sma200,
      volumeRatio20d: 1.6,
    });

    await db
      .insert(stockScanScores)
      .values({
        stockMarketSymbolsId: symId,
        compositeScore: scan.compositeScore,
        signal: scan.signal,
        riskTier: scan.riskTier,
        valueScore: scan.pillars.value,
        growthScore: scan.pillars.growth,
        qualityScore: scan.pillars.quality,
        incomeScore: scan.pillars.income,
        momentumScore: scan.pillars.momentum,
        reasons: scan.reasons,
        supportLevel: scan.supportLevel?.toFixed(4) ?? null,
        resistanceLevel: scan.resistanceLevel?.toFixed(4) ?? null,
      })
      .onConflictDoNothing();

    // Seed 30 days of OHLCV
    const ohlcvRows = [];
    for (let i = 29; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dateStr = d.toISOString().slice(0, 10);
      const drift = 1 - i * 0.003 + Math.sin(i * 0.5) * 0.012;
      const close = s.price * drift;
      ohlcvRows.push({
        exchangeCode: "PSX",
        symbol: s.symbol,
        date: dateStr,
        open: (close * 0.992).toFixed(4),
        high: (close * 1.015).toFixed(4),
        low: (close * 0.985).toFixed(4),
        close: close.toFixed(4),
        volume: Math.round(850000 + Math.abs(Math.cos(i)) * 1200000),
      });
    }
    await db.insert(stockmarketdata).values(ohlcvRows).onConflictDoNothing();
  }

  // 4. Market Benchmarks (KSE100 & KMI30)
  const benchRows = [];
  for (let i = 29; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const dateStr = d.toISOString().slice(0, 10);
    const kseVal = 92000 * (1 + (29 - i) * 0.0045 + Math.sin(i * 0.4) * 0.008);
    const kmiVal = 141000 * (1 + (29 - i) * 0.0052 + Math.cos(i * 0.4) * 0.009);
    benchRows.push(
      { exchangeCode: "PSX", symbol: "KSE100", date: dateStr, value: kseVal.toFixed(4), volume: 245000000 },
      { exchangeCode: "PSX", symbol: "KMI30", date: dateStr, value: kmiVal.toFixed(4), volume: 132000000 }
    );
  }
  await db.insert(marketBenchmarks).values(benchRows).onConflictDoNothing();

  // 5. Mutual Funds (Al Meezan & UBL Funds) + Compositions
  await db
    .insert(amc)
    .values([
      { name: "Al Meezan Investment Management", mufapAmcId: "1", code: "ALMEEZAN" },
      { name: "UBL Fund Managers", mufapAmcId: "2", code: "UBLFUNDS" },
    ])
    .onConflictDoNothing();

  const [mebFund] = await db
    .insert(fund)
    .values({
      name: "Al Meezan Mutual Fund",
      mufapFundId: "101",
      mufapAmcId: "1",
      code: "AMMF",
      category: "Shariah Compliant Equity",
      currency: "PKR",
    })
    .onConflictDoNothing()
    .returning();

  const navRows = [];
  for (let i = 29; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const nav = 24.5 * (1 + (29 - i) * 0.0048 + Math.sin(i * 0.3) * 0.007);
    navRows.push({
      mufapFundId: "101",
      mufapAmcId: "1",
      nav: nav.toFixed(4),
      offer: (nav * 1.02).toFixed(4),
      repurchase: nav.toFixed(4),
      validityDate: d.toISOString().slice(0, 10),
    });
  }
  await db.insert(fundnav).values(navRows).onConflictDoNothing();

  await db
    .insert(fundCompositions)
    .values({
      fundId: mebFund?.fundId ?? null,
      symbol: "AMMF",
      name: "Al Meezan Mutual Fund",
      entityType: "MUTUAL_FUND",
      category: "Shariah Compliant Equity",
      riskProfile: "High",
      reportMonth: "2026-11",
      aumPkrMillion: "8450.00",
      expenseRatioPercent: "2.35",
      navPerUnit: "28.1200",
      topHoldings: [
        { symbol: "MEBL", name: "Meezan Bank Limited", weightPercent: 14.2, sector: "Commercial Banks" },
        { symbol: "OGDC", name: "Oil & Gas Dev Co.", weightPercent: 11.8, sector: "Oil & Gas Exploration" },
        { symbol: "LUCK", name: "Lucky Cement Limited", weightPercent: 9.6, sector: "Cement" },
        { symbol: "SYS", name: "Systems Limited", weightPercent: 8.4, sector: "Technology" },
        { symbol: "EFERT", name: "Engro Fertilizers", weightPercent: 7.1, sector: "Fertilizer" },
      ],
      sectorAllocations: [
        { sector: "Oil & Gas Exploration", weightPercent: 24.5 },
        { sector: "Commercial Banks", weightPercent: 21.0 },
        { sector: "Cement", weightPercent: 16.5 },
        { sector: "Technology", weightPercent: 12.0 },
        { sector: "Fertilizer", weightPercent: 10.5 },
      ],
      assetAllocations: { equitiesPct: 91.5, fixedIncomePct: 0, cashPct: 8.5, otherPct: 0 },
      benchmarkName: "KMI-30",
    })
    .onConflictDoNothing();

  // 6. PMEX Gold Contract
  await db
    .insert(commodityContracts)
    .values({
      symbol: "GOLD-1TOLA",
      name: "24K Physical Gold (1 Tola)",
      commodityType: "GOLD",
      unitOfMeasure: "TOLA",
      contractSize: "1.0000",
      currency: "PKR",
      lastPrice: "276500.0000",
      dayChangePercent: "0.85",
    })
    .onConflictDoNothing();

  // 7. Official Demo Sandbox Account (isDemo = 1)
  const demoEmail = "demo@finora.app";
  const existingDemo = await db
    .select()
    .from(customers)
    .where(eq(customers.email, demoEmail))
    .limit(1);

  if (existingDemo.length === 0) {
    const passwordHash = await bcrypt.hash("demo1234", 10);
    const [demoUser] = await db
      .insert(customers)
      .values({
        fullName: "Ayan Raza (Demo Investor)",
        email: demoEmail,
        cnic: "42101-1234567-1",
        baseCurrency: "PKR",
        taxJurisdiction: "PK",
        isFiler: 1,
        zakatExempt: 0,
        passwordHash,
        isDemo: 1,
      })
      .returning();

    if (demoUser) {
      const [eqPort] = await db
        .insert(portfolios)
        .values({
          customerId: demoUser.customerId,
          portfolioName: "AKD PSX Equities",
          portfolioType: "EQUITIES",
          institutionName: "AKD Securities",
          accountNumber: "CDC-04821",
          baseCurrency: "PKR",
        })
        .returning();

      if (eqPort) {
        await db.insert(cashAccounts).values({
          portfolioId: eqPort.portfolioId,
          accountName: "AKD Trading Cash",
          currency: "PKR",
          balance: "385000.0000",
        });

        const meblId = symbolMap.get("MEBL");
        const ogdcId = symbolMap.get("OGDC");
        const sysId = symbolMap.get("SYS");
        if (meblId && ogdcId && sysId) {
          await db.insert(trades).values([
            { portfolioId: eqPort.portfolioId, stockMarketSymbolsId: meblId, tradeType: "BUY", tradeDate: "2026-06-15", quantity: "1500", pricePerShare: "212.00", brokerageFee: "477.00", totalAmount: "318477.00" },
            { portfolioId: eqPort.portfolioId, stockMarketSymbolsId: ogdcId, tradeType: "BUY", tradeDate: "2026-07-10", quantity: "2000", pricePerShare: "165.00", brokerageFee: "495.00", totalAmount: "330495.00" },
            { portfolioId: eqPort.portfolioId, stockMarketSymbolsId: sysId, tradeType: "BUY", tradeDate: "2026-08-20", quantity: "600", pricePerShare: "468.00", brokerageFee: "421.00", totalAmount: "281221.00" },
          ]);
        }
      }
    }
  }

  console.log("Finora seed complete.");
  await pool.end();
}

main().catch((err) => {
  console.error("Seed error:", err);
  process.exit(1);
});
