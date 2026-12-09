# OmniVest: Complete All-Platform Master Handoff & Specification

> **How to use this file in a new thread / project**: Attach or paste this single document (alongside `omnivest-codebase.zip` if needed) into your new AI/engineering thread. It contains **100% of the product requirements, database schemas, financial mathematics, Pakistani FBR tax rules, market data ingestion pipelines (PSX & MUFAP), API contracts, and cross-platform UI/UX blueprints** implemented in OmniVest.

---

## Table of Contents

1. [Project Overview & Non-Negotiable Guardrails](#1-project-overview--non-negotiable-guardrails)
2. [All-Platform Architecture Options](#2-all-platform-architecture-options)
3. [Complete Multi-Schema Database Specification (6 Schemas)](#3-complete-multi-schema-database-specification-6-schemas)
4. [All 12 Functional Modules (Feature-by-Feature)](#4-all-12-functional-modules-feature-by-feature)
5. [Financial Mathematics & Quantitative Algorithms](#5-financial-mathematics--quantitative-algorithms)
6. [Pakistani Regulatory & FBR Tax Rules Engine](#6-pakistani-regulatory--fbr-tax-rules-engine)
7. [Market Data Ingestion Engine (PSX & MUFAP)](#7-market-data-ingestion-engine-psx--mufap)
8. [Platform-Agnostic REST / JSON API Contracts](#8-platform-agnostic-rest--json-api-contracts)
9. [Cross-Platform UI/UX & Navigation Blueprint](#9-cross-platform-uiux--navigation-blueprint)
10. [Codebase Export Reference](#10-codebase-export-reference)

---

## 1. Project Overview & Non-Negotiable Guardrails

**OmniVest** is an open-source, multi-asset portfolio accounting, market intelligence, and Pakistani tax compliance platform covering **5 asset classes**:
1. **PSX Listed Equities & ETFs**
2. **MUFAP Mutual Funds**
3. **Government Fixed Income** (T-Bills, PIBs, Ijarah Sukuks)
4. **PMEX Commodities & Bullion** (24K Physical Gold & Silver)
5. **Cash & Bank Liquidity Accounts**

### Core Engineering Guardrails (Must Be Preserved)
1. **Immutable Transaction Ledger**: Never overwrite historical trades, fund transactions, or payouts to "fix" balances. All unit counts, cost bases, realized gains, and cash balances must be deterministically computed from the transaction ledger and approved distributions.
2. **Weighted Average Cost Basis**: All equities, mutual funds, and commodities use Weighted Average Cost Basis with proportional cost reduction on partial sales/redemptions.
3. **Strict Multi-Tenant Isolation**: Every portfolio query, holding calculation, dividend inbox item, tax report, and cash adjustment must be strictly scoped to the authenticated `customerId`.
4. **Demo Sandbox vs. Real User Separation (`isDemo`)**:
   - Only accounts explicitly flagged `isDemo = 1` (1 official sandbox account) may appear in the public quick-demo switcher.
   - Real registered users (`isDemo = 0`) are never exposed publicly and require Email/CNIC + Password (or biometric/token) authentication.
   - Newly registered real accounts start strictly at **0.00 PKR cash, 0 holdings, 0 stub data**.
5. **Zero Proprietary Cloud Lock-In**: Standard PostgreSQL 16+ and self-hostable services.

---

## 2. All-Platform Architecture Options

| Layer | Option A: Flutter (Mobile + Web + Desktop) | Option B: React Native (Expo) + Next.js | Option C: Kotlin Multiplatform (KMP) |
| :--- | :--- | :--- | :--- |
| **UI & Rendering** | Flutter Material 3 + Adaptive Breakpoints | React Native Paper / Tamagui / NativeWind | Compose Multiplatform |
| **State Management** | Riverpod 2.x / Bloc | TanStack Query + Zustand | Kotlin Coroutines + StateFlow |
| **Local Offline DB** | Drift (SQLite) / Isar | WatermelonDB / Expo SQLite | SQLDelight / Room KMP |
| **Financial Charts** | `fl_chart` + TradingView WebView | `victory-native` + `lightweight-charts` | Vico / Compose Canvas |
| **Backend API** | REST / GraphQL / tRPC over PostgreSQL 16 | REST / tRPC over PostgreSQL 16 | Ktor Backend / REST over PostgreSQL 16 |
| **Market Ingestion** | Python 3.14 Async Harvesters (PSX, MUFAP) | Python 3.14 Async Harvesters (PSX, MUFAP) | Python 3.14 Async Harvesters (PSX, MUFAP) |

---

## 3. Complete Multi-Schema Database Specification (6 Schemas)

PostgreSQL 16+ initialized with `search_path=common,stocks,mutualfunds,fixedincome,commodities,analytics,public`.

### 3.1 `common` Schema (Identity, Accounts & Cash)
- **`customers`**:
  - `customerId` (PK), `fullName`, `cnic` (unique 13-digit Pakistani CNIC), `email`, `phone`, `address`
  - `accountOpenDate`, `status` (`active` | `inactive`)
  - `isFiler` (`1` = Active FBR Filer, `0` = Non-Filer)
  - `zakatExempt` (`1` = Form CZ-50 Affidavit Filed, `0` = 2.5% Deducted)
  - `passwordHash`, `isDemo` (`1` = Public Sandbox, `0` = Private User), `isActive`
- **`portfolios`**:
  - `portfolioId` (PK), `customerId` (FK -> `customers`)
  - `portfolioName`, `portfolioDescription`
  - `portfolioType`: `EQUITIES` | `MUTUAL_FUNDS` | `FIXED_INCOME` | `COMMODITIES` | `BANK_SAVINGS` | `MULTI_ASSET`
  - `institutionName` (e.g., `AKD Securities`, `JS Global`, `Al Meezan Investments`, `Meezan Bank`, `National Savings`, `PMEX`)
  - `accountNumber` (CDC Sub-Account, AMC Folio, IBAN, etc.), `isActive`
- **`cash_accounts`**:
  - `cashAccountId` (PK), `portfolioId` (FK -> `portfolios`)
  - `accountName`, `currency` (default `PKR`), `balance` (`numeric(18,4)`), `isActive`

### 3.2 `stocks` Schema (PSX Equities, Results & Dividend Inbox)
- **`stockmarketsymbols`**: `stockMarketSymbolsId` (PK), `symbol` (unique), `name`, `sectorName`, `isEtf` (0/1), `isDebt` (0/1), `isGem` (0/1), `isActive`
- **`stockmarketdata`**: `stockMarketDataId` (PK), `symbol`, `date`, `open`, `high`, `low`, `close`, `volume` (indexed on `symbol, date`)
- **`trades`**: `tradeId` (PK), `portfolioId` (FK), `stockMarketSymbolsId` (FK), `tradeType` (`BUY` | `SELL`), `tradeDate`, `settlementDate`, `quantity`, `pricePerShare`, `brokerageFee`, `cdcFee`, `taxAmount`, `totalCharges`, `totalAmount`, `note`
- **`corporateactions`**: `corporateActionId` (PK), `stockMarketSymbolsId` (FK), `actionType` (`DIVIDEND` | `BONUS` | `STOCK_SPLIT`), `actionDate`, `rate`, `description`, `isProcessed`
- **`customerportfoliocorporateactions`**: `customerCorporateActionId` (PK), `portfolioId` (FK), `corporateActionId` (FK), `grossQuantity`, `withheldQuantity`, `netQuantity`, `grossAmount`, `taxAmount`, `netAmount`, `processedDate`
- **`taxes`**: `taxId` (PK), `actionType`, `taxRate`, `filer` (1/0)
- **`financial_results_announcements`**: `resultId` (PK), `stockMarketSymbolsId` (FK), `symbol`, `companyName`, `periodType` (`Q1` | `Q2` | `Q3` | `ANNUAL`), `fiscalYear`, `announcementDate`, `revenuePkrMillion`, `revenueGrowthYoYPercent`, `profitAfterTaxMillion`, `profitGrowthYoYPercent`, `epsPkr`, `epsPreviousYearPkr`, `cashDividendPerShare`, `bonusPercent`, `rightPercent`, `bookClosureStart`, `bookClosureEnd`, `exDate`, `rawSummaryText`
- **`dividend_approval_queue`**: `queueId` (PK), `portfolioId` (FK), `symbol`, `securityName`, `securityType` (`STOCK` | `MUTUAL_FUND`), `announcementDate`, `bookClosureDate`, `dividendRate`, `holdingQuantity`, `grossAmount`, `whtTaxRatePercent`, `whtAmount`, `zakatAmount`, `netAmount`, `status` (`PENDING_APPROVAL` | `APPROVED_AND_CREDITED` | `DISMISSED`), `approvedAt`, `creditedCashAccountId`
- **Watermarks**: `stockmarketwatermark` (`lastUpdated`), `stockmarketsymbolwatermark` (`symbol`, `lastUpdated`)

### 3.3 `mutualfunds` Schema (MUFAP Funds & Compositions)
- **`amc`**: `amcId` (PK), `name`, `mufapAmcId` (unique), `code`, `website`, `establishedDate`
- **`fund`**: `fundId` (PK), `name`, `mufapFundId`, `mufapAmcId`, `code`, `pricingMechanism`, `category`, `sector`, `inceptionDate`
- **`fundnav`**: `fundNavId` (PK), `mufapFundId`, `mufapAmcId`, `offer`, `repurchase`, `nav`, `validityDate`, `frontEndLoad`, `backEndLoad`, `contingent`, `market` (DB column `mareket`), `trustee` (indexed on `mufapFundId, mufapAmcId, validityDate`)
- **`transactions`**: `transactionId` (PK), `portfolioId` (FK), `fundId` (FK), `transactionType` (`PURCHASE` | `REDEMPTION`), `transactionDate`, `settlementDate`, `units`, `nav`, `frontEndLoad`, `backEndLoad`, `taxAmount`, `totalCharges`, `grossAmount`, `totalAmount`, `note`
- **`incomedistributions`**: `incomeDistributionId` (PK), `fundId` (FK), `distributionType` (`DIVIDEND` | `BONUS_UNITS`), `distributionDate`, `rate`, `description`, `isProcessed`
- **`customerportfoliodistributions`**: `customerDistributionId` (PK), `portfolioId` (FK), `incomeDistributionId` (FK), `grossUnits`, `withheldUnits`, `netUnits`, `grossAmount`, `taxAmount`, `netAmount`, `processedDate`
- **`taxes`**: `taxId` (PK), `actionType` (`DIVIDEND` | `BONUS_UNITS` | `REDEMPTION_GAIN`), `taxRate`, `filer`
- **`fund_compositions`**: `compositionId` (PK), `fundId` (FK), `symbol`, `name`, `entityType` (`MUTUAL_FUND` | `ETF`), `category`, `riskProfile` (`High` | `Medium` | `Low`), `reportMonth`, `aumPkrMillion`, `expenseRatioPercent`, `navPerUnit`, `topHoldings` (JSONB array: `{ symbol, name, weightPercent, sector }`), `sectorAllocations` (JSONB array: `{ sector, weightPercent }`), `assetAllocations` (JSONB object: `{ equitiesPct, fixedIncomePct, cashPct, otherPct }`), `fmrPdfUrl`, `benchmarkName`
- **Watermark**: `fundwatermark` (`mufapAmcId`, `mufapFundId`, `lastUpdated`)

### 3.4 `fixedincome` Schema (T-Bills, PIBs & Sukuks)
- **`instruments`**: `instrumentId` (PK), `symbol` (unique e.g. `PKR-TBILL-3M`, `PKR-PIB-5Y`), `name`, `instrumentType` (`TBILL` | `PIB_FIXED` | `PIB_FLOATER` | `SUKUK_IJARA`), `tenorMonths`, `couponRatePercent`, `couponFrequency` (`ZERO_COUPON` | `SEMI_ANNUAL` | `ANNUAL`), `faceValue`, `issueDate`, `maturityDate`, `currentCutoffYield`, `description`
- **`yield_history`**: `yieldId` (PK), `instrumentId` (FK), `yieldDate`, `cutoffYieldPercent`, `bidPrice`, `offerPrice`, `source` (`SBP_AUCTION` | `PKRV_BENCHMARK`)
- **`fixed_income_transactions`**: `transactionId` (PK), `portfolioId` (FK), `instrumentId` (FK), `transactionType` (`BUY` | `SELL` | `MATURITY_REDEMPTION`), `transactionDate`, `settlementDate`, `faceValueAmount`, `cleanPrice`, `accruedInterest`, `dirtyPrice`, `totalAmount`, `yieldAtPurchase`, `brokerageFee`, `taxAmount`, `note`
- **`coupon_payouts`**: `payoutId` (PK), `portfolioId` (FK), `instrumentId` (FK), `couponDate`, `grossCouponAmount`, `whtAmount`, `netCouponAmount`, `isReceived`

### 3.5 `commodities` Schema (PMEX Gold & Silver Bullion)
- **`contracts`**: `contractId` (PK), `symbol` (unique e.g. `GOLD-1TOLA`, `GOLD-10TOLA`, `GOLD-100G`, `GOLD-1OZ`, `SILVER-100OZ`), `name`, `commodityType` (`GOLD` | `SILVER` | `PLATINUM` | `CRUDE_OIL`), `unitOfMeasure` (`TOLA` | `GRAM` | `TROY_OUNCE` | `BARREL`), `contractSize`, `currency`, `lastPrice`, `dayChangePercent`, `description`
- **`price_history`**: `priceId` (PK), `contractId` (FK), `priceDate`, `openPrice`, `highPrice`, `lowPrice`, `closePrice`, `volume`
- **`commodity_trades`**: `tradeId` (PK), `portfolioId` (FK), `contractId` (FK), `tradeType` (`BUY` | `SELL`), `tradeDate`, `settlementDate`, `quantityContracts`, `pricePerContract`, `brokerageFee`, `taxAmount`, `totalCharges`, `totalAmount`, `note`

### 3.6 `analytics` Schema (Valuations & Market Benchmarks)
- **`daily_portfolio_valuations`**: `valuationId` (PK), `portfolioId` (FK), `valuationDate`, `equitiesValue`, `mutualFundsValue`, `fixedIncomeValue`, `cashValue`, `totalNetWorth`, `totalInvestedCost`, `unrealizedPnL`, `realizedPnLCumulative`, `dividendIncomeCumulative`
- **`market_benchmarks`**: `benchmarkId` (PK), `symbol` (`KSE100` | `KMI30` | `KSE30` | `ALLSHR`), `date`, `value`, `change`, `changePercent`, `volume`

---

## 4. All 12 Functional Modules (Feature-by-Feature)

1. **Authentication, Registration & Demo Sandbox (`/login`)**:
   - **Explore Demo**: 1-click sign-in strictly limited to `isDemo = 1`.
   - **Sign In**: Email or CNIC + Password (optional biometrics on mobile/desktop).
   - **Register**: Full Name, CNIC, Email, Phone, Password, Primary Portfolio Name, FBR `isFiler`, Form CZ-50 `zakatExempt` — creates clean `0.00 PKR` account with `isDemo = 0`.
2. **Self-Service Accounts & Institutional Categorization (`/portfolios`)**:
   - 6 Portfolio Types (`EQUITIES`, `MUTUAL_FUNDS`, `FIXED_INCOME`, `COMMODITIES`, `BANK_SAVINGS`, `MULTI_ASSET`).
   - 1-click Pakistani Institution Presets (*AKD Securities, JS Global, Arif Habib, Insight, KASB, Finqalab, Al Meezan, Al Habib AM, NBP Funds, UBL Funds, MCB Arif Habib, National Savings CDNS, SBP, PMEX Gold, ARY Gold, Meezan Bank, Bank Alfalah, HBL, Standard Chartered*).
   - Category filter tabs, Account/CDC/Folio number tracking, and inline **Deposit / Withdraw** Cash Balance Adjuster.
3. **Investor Profile & Pakistani Tax Declarations (`/profile`)**:
   - Edit personal details, toggle FBR Active Tax Filer status (15% vs 30% WHT), toggle Form CZ-50 Zakat exemption (0% vs 2.5%), update password, and sync live session.
4. **5-Asset Executive Dashboard (`/`)**:
   - Total Net Worth (PKR), Total Invested Cost, Unrealized P&L (PKR & %), Cumulative Dividends, Annualized XIRR (%), KSE-100 Benchmark Alpha chart, 5-Asset Allocation Donut, Pending Dividend Approval Banner, and Upcoming Corporate Action Alerts.
5. **PSX Equities Market & Holdings (`/markets/psx`, `/markets/psx/[symbol]`, `/portfolio/holdings`, `/portfolio/trades`)**:
   - Searchable symbol catalog with `ETF` / `DEBT` / `GEM` badges, interactive Candlestick + Volume charts, weighted average cost positions, and `BUY`/`SELL` trade recording with held-share validation and brokerage/CDC/tax fees.
6. **Mutual Funds (MUFAP) Market & Holdings (`/markets/mutualfunds`, `/markets/mutualfunds/[amcid]/[fundid]`, `/portfolio/fund-holdings`, `/portfolio/fund-transactions`)**:
   - AMC & fund catalog, category filters, historical NAV area charts, unit holdings, and `PURCHASE`/`REDEMPTION` ledger with front/back-end loads.
7. **ETF & Mutual Fund Compositions + Reverse Stock Search (`/markets/compositions`)**:
   - Top 10 holdings, sector & asset allocations, Risk Profile (`High`/`Medium`/`Low`), AUM, Expense Ratio, FMR PDF links, and **Reverse Stock Search** (enter a ticker like `MEBL` or `OGDC` to find every fund/ETF holding it and its % weight).
8. **Portfolio Look-Through Concentration Analyzer (`/portfolio/look-through`)**:
   - Combines direct PSX stock shares + indirect equity via mutual funds/ETFs (`fundMarketValue * stockWeightInFund`) to compute true single-stock concentration and >15% risk alerts.
9. **Financial Results Feed, Corporate Actions & 1-Click Dividend Approval Inbox (`/markets/results`, `/markets/announcements`, `/portfolio/dividends/inbox`, `/portfolio/payouts`)**:
   - Quarterly/Annual PSX earnings scorecards (Revenue YoY%, PAT YoY%, EPS, Dividend, Bonus, Right, Ex-Date).
   - Automated staging of dividend entitlements for held positions with pre-calculated Gross, FBR WHT (15%/30%), Zakat (2.5%/0%), and Net Credit.
   - **Approve & Credit Cash** atomically credits `common.cash_accounts.balance` and marks `APPROVED_AND_CREDITED`; **Dismiss** marks `DISMISSED`.
10. **Fixed Income & PMEX Commodities (`/markets/fixed-income`, `/portfolio/fixed-income`, `/markets/commodities`, `/portfolio/commodities`)**:
    - T-Bills (3M/6M/12M), PIBs (3Y/5Y/10Y), Sukuks with SBP cutoff yields, clean/dirty price, accrued interest, and coupon payouts.
    - PMEX 24K Gold (`1 Tola`, `10 Tola`, `100g`, `1oz`) & Silver (`100oz`) spot rates, Tolas/Grams held, and unrealized P&L.
11. **Quantitative Analytics, Multi-Asset Rebalancer & FBR Tax Statements (`/portfolio/rebalance`, `/portfolio/reports`)**:
    - Target model presets (*Conservative*, *Balanced*, *Aggressive*, or custom) with drift % and PKR `BUY`/`SELL`/`DEPOSIT` deltas.
    - Section 37A Capital Gains Tax schedules (`<365 days` vs `>=365 days`), Dividend WHT certificates, Zakat schedules, and printable/CSV export.
12. **CSV Portfolio Import & Data Harvester Console (`/portfolio/import`, `/settings/ingestion`)**:
    - Downloadable CSV templates (`trades.csv`, `mutual_funds.csv`, `cash_flows.csv`) with live preview and symbol/fund validation.
    - Live SSE terminal runner & watermark status viewer for market data harvesters.

---

## 5. Financial Mathematics & Quantitative Algorithms

- **Weighted Average Cost Basis**:
  - Buy: $Q_{\text{new}} = Q + q$, $\text{Cost}_{\text{new}} = \text{Cost} + (q \times p) + \text{fees}$, $\text{Avg} = \text{Cost}_{\text{new}} / Q_{\text{new}}$.
  - Sell: $\text{CostReduction} = (q_{\text{sold}} / Q) \times \text{Cost}$, $\text{RealizedGain} = (q_{\text{sold}} \times p_{\text{sell}} - \text{fees}) - \text{CostReduction}$.
- **Annualized XIRR**: Newton-Raphson solver on $f(r) = \sum \frac{C_i}{(1+r)^{(d_i-d_0)/365.25}} = 0$ (tolerance $10^{-7}$), with Bisection fallback on $[-0.99, 5.0]$ if $|f'(r)| < 10^{-12}$.
- **T-Bill Discount Price**: $\text{CleanPrice} = \frac{100}{1 + y \times (t / 365.25)}$.
- **PIB Accrued Interest (Actual/365)**: $\text{Accrued} = \text{FaceValue} \times \frac{c}{100} \times \frac{\text{DaysSinceCoupon}}{365.25}$, $\text{DirtyPrice} = \text{CleanPrice} + \text{Accrued}$.
- **Rebalancing**: $w_j = \frac{V_j}{W_{\text{total}}} \times 100$, $\Delta V_j = (\frac{T_j}{100} \times W_{\text{total}}) - V_j$.

---

## 6. Pakistani Regulatory & FBR Tax Rules Engine

| Tax / Levy | Active Filer (`isFiler = 1`) | Non-Filer (`isFiler = 0`) | Notes |
| :--- | :--- | :--- | :--- |
| **CGT (< 365 days, Sec 37A)** | `15.0%` | `30.0%` | Applied on positive realized gain |
| **CGT (>= 365 days, Sec 37A)** | `12.5%` | `25.0%` | Applied on positive realized gain |
| **Dividend WHT** | `15.0%` | `30.0%` | Applied on gross dividend |
| **Zakat** | `2.5%` (or `0%` if `zakatExempt = 1`) | `2.5%` (or `0%` if `zakatExempt = 1`) | Form CZ-50 affidavit exempts Zakat |

---

## 7. Market Data Ingestion Engine (PSX & MUFAP)

Located in `services/ingestion` (Python 3.14, `httpx.AsyncClient`, `BeautifulSoup4`, `asyncpg`, `Typer`).

### 7.1 PSX Equities Ingestion (`psx_harvester.py`)
- **Endpoints**:
  - `GET https://dps.psx.com.pk/symbols` (JSON array of active PSX tickers, sectors, `isETF`, `isDebt`, `isGEM`).
  - `POST https://dps.psx.com.pk/historical` (HTML table).
- **Initial Backfill (`bootstrap_all_symbols`)**:
  1. Calls `sync_symbols()` -> inserts missing tickers into `stocks.stockmarketsymbols`.
  2. Checks `stocks.stockmarketsymbolwatermark` to skip completed tickers (resumable).
  3. Sends `POST {"symbol": sym}`, parses HTML `<tr>/<td>` rows (`date`, `open`, `high`, `low`, `close`, `volume`), inserts into `stocks.stockmarketdata`, and checkpoints `stockmarketsymbolwatermark`.
- **Incremental Daily EOD Sync (`sync_daily`)**:
  1. Reads latest `lastupdated` from `stocks.stockmarketwatermark`.
  2. Computes missing weekdays (Mon–Fri) up to today (`WatermarkManager.get_missing_weekdays`).
  3. For each missing date, sends `POST {"date": "YYYY-MM-DD"}` to `/historical` (returns all symbols for that date in 1 request), parses columns `["symbol", "_", "open", "high", "low", "close", "_", "_", "volume"]`, inserts into `stocks.stockmarketdata`, and updates `stockmarketwatermark`.

### 7.2 MUFAP Mutual Funds Ingestion (`mufap_harvester.py`)
- **Endpoints**:
  - `POST https://www.mufap.com.pk/AMC/GetAMCList` -> returns JSON `data` with `AMCId`, `AMC_Desc` -> upserts `mutualfunds.amc`.
  - `POST https://www.mufap.com.pk/TopHolding/GetFundNameByAMC` with JSON `{"AMCId": amc_id}` -> upserts `mutualfunds.fund`.
  - `POST https://www.mufap.com.pk/Industry/IndustryStatDaily` with form data `{"tab": "3", "AMCId": amc_id, "fundId": fund_id, "datefrom": "YYYY-MM-DD", "datetill": "YYYY-MM-DD"}`.
- **NAV Parsing & Checkpointing**:
  - Parses HTML table into `offer`, `repurchase`, `nav`, `validitydate`, `frontendload`, `backendload`, `contingent`, `market`, `trustee`.
  - Inserts into `mutualfunds.fundnav` and checkpoints `(mufapamcid, mufapfundid, latest_date)` in `mutualfunds.fundwatermark`.
  - `bootstrap_all_funds` defaults to 5 years back; `sync_daily` runs from `last_watermark + 1 day` to today.

### 7.3 Anti-Blocking, CLI & Streaming
- **Anti-Blocking**: Chrome `User-Agent`, polite base delays (`0.5s` daily, `0.8s` bootstrap) + random jitter (`0.1s–0.4s`), and exponential backoff (`MAX_RETRIES = 4`, `RETRY_BACKOFF_FACTOR = 1.5`) on HTTP `429`/`503`.
- **CLI Commands** (`python src/main.py ...`): `bootstrap --market all|psx|mufap`, `sync --market all|psx|mufap`, `status`.
- **Web Integration**: `/api/ingestion/run` spawns the Python CLI and streams real-time stdout/stderr logs over SSE to `/settings/ingestion`.

---

## 8. Platform-Agnostic REST / JSON API Contracts

| Domain | Method & Endpoint | Purpose |
| :--- | :--- | :--- |
| **Auth** | `POST /api/v1/auth/login` | Email or CNIC + Password login |
| **Auth** | `POST /api/v1/auth/quick-demo` | Sign into `isDemo=1` sandbox account only |
| **Auth** | `POST /api/v1/auth/register` | Register user (`isDemo=0`, 0 PKR balance) |
| **Auth** | `GET /api/v1/auth/me` | Current user profile & tax flags |
| **Auth** | `POST /api/v1/auth/logout` | Invalidate session |
| **Profile** | `PATCH /api/v1/profile` | Update profile, `isFiler`, `zakatExempt`, password |
| **Accounts** | `GET /api/v1/portfolios` | List user-scoped portfolios & cash accounts |
| **Accounts** | `POST /api/v1/portfolios` | Create portfolio (`portfolioType`, `institutionName`, `accountNumber`, cash) |
| **Accounts** | `PATCH /api/v1/portfolios/:id` | Update portfolio metadata |
| **Accounts** | `DELETE /api/v1/portfolios/:id` | Soft-delete portfolio (`isActive = 0`) |
| **Accounts** | `POST /api/v1/portfolios/:id/cash-adjust` | Deposit or withdraw PKR cash |
| **Dashboard** | `GET /api/v1/dashboard/summary` | 5-asset net worth, P&L, XIRR, KSE-100 alpha, donut |
| **Holdings** | `GET /api/v1/portfolios/:id/holdings/stocks` | Weighted avg stock holdings & unrealized P&L |
| **Holdings** | `GET /api/v1/portfolios/:id/holdings/funds` | Mutual fund units, avg NAV & market value |
| **Holdings** | `GET /api/v1/portfolios/:id/holdings/fixed-income` | T-Bills & PIBs with clean/dirty price & accrued interest |
| **Holdings** | `GET /api/v1/portfolios/:id/holdings/commodities` | PMEX Gold/Silver holdings in Tolas & Grams |
| **Trades** | `POST /api/v1/trades/stocks` | Record `BUY`/`SELL` equity trade (validates held qty) |
| **Trades** | `POST /api/v1/trades/funds` | Record `PURCHASE`/`REDEMPTION` fund transaction |
| **Import** | `POST /api/v1/import/csv` | Validate & batch-import CSV trades/funds/cash flows |
| **Dividends** | `GET /api/v1/dividends/inbox` | List staged `dividend_approval_queue` items |
| **Dividends** | `POST /api/v1/dividends/:queueId/approve` | Atomically credit net cash & mark `APPROVED_AND_CREDITED` |
| **Dividends** | `POST /api/v1/dividends/:queueId/dismiss` | Mark queue item `DISMISSED` |
| **Analytics** | `GET /api/v1/analytics/look-through` | Direct + indirect single-stock exposure |
| **Analytics** | `GET /api/v1/analytics/rebalance` | Drift & PKR trade deltas vs target model |
| **Reports** | `GET /api/v1/reports/tax-statement` | Section 37A CGT, WHT & Zakat schedule |
| **Markets** | `GET /api/v1/markets/psx/symbols` | List PSX symbols, sectors, latest price & volume |
| **Markets** | `GET /api/v1/markets/psx/symbols/:symbol/history` | Daily OHLCV series for candlestick charts |
| **Markets** | `GET /api/v1/markets/funds` | List MUFAP AMCs, funds & latest NAVs |
| **Markets** | `GET /api/v1/markets/funds/:id/history` | Historical NAV curve |
| **Markets** | `GET /api/v1/markets/compositions` | ETF & Fund Top 10 holdings, sector/asset split & FMR URL |
| **Markets** | `GET /api/v1/markets/compositions/reverse-search` | `?symbol=MEBL` -> all funds holding that stock |
| **Markets** | `GET /api/v1/markets/results` | PSX financial results YoY scorecards & dividends |
| **Markets** | `GET /api/v1/markets/announcements` | Corporate actions & book closures |
| **Markets** | `GET /api/v1/markets/fixed-income` | Sovereign instruments & SBP auction yield curve |
| **Markets** | `GET /api/v1/markets/commodities` | PMEX Gold/Silver contracts & price history |
| **Ingestion** | `POST /api/v1/ingestion/run` | Trigger harvester (`psx`, `mufap`, `all`) with SSE stream |
| **Ingestion** | `GET /api/v1/ingestion/status` | Current watermarks & sync timestamps |

---

## 9. Cross-Platform UI/UX & Navigation Blueprint

- **Mobile (iOS / Android)**: 5-tab Bottom Navigation (`Home`, `Markets`, `Portfolio`, `Accounts`, `Profile`) + Drawer for secondary tools; bottom-sheet modals for Trades and Cash Adjust; touch-crosshair charts.
- **Tablet**: Persistent Navigation Rail + 2-column master-detail screener/chart views.
- **Web & Desktop**: Top Navigation Bar with `Markets` & `Portfolio` dropdowns + `My Accounts` + User Profile Chip (or Left Sidebar), multi-column Bento grids, printable FBR tax statements.
- **Semantic Badges**: Active Filer (`Emerald`), Non-Filer (`Amber`), Zakat Exempt (`Blue/Emerald`), Demo Sandbox (`Amber`), Personal Account (`Indigo`).

---

## 10. Codebase Export Reference

- **Full Clean Archive**: `omnivest-codebase.zip` (130 source files, 266.4 KB — excludes `node_modules`, `.next`, `.venv`, `.git`, `.env`, and legacy `to-analyze/` archives).
- **Key Source Directories**:
  - `apps/web/src/` — Next.js 15 App Router pages, Server Actions (`src/actions/`), auth (`src/lib/auth.ts`), UI components (`src/components/`).
  - `packages/db/src/` — Drizzle ORM schemas (`schema/`), migrations (`migrations/`), financial math & services (`services/`).
  - `services/ingestion/src/` — Python 3.14 async PSX & MUFAP harvesters (`harvesters/`), watermarking (`core/watermark.py`), CLI (`cli.py`).
  - `docs/` — Architecture, Database Schema, Financial Math, Features, and Platform Specs.
