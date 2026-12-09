# OmniVest: All-Platform Product Requirements & System Specification

> **Target Platforms**: Cross-Platform (Web, iOS, Android, Desktop — e.g., Flutter, React Native + Expo, Kotlin Multiplatform, or Next.js + Capacitor/Tauri)  
> **Version**: 2.0.0 (Complete Feature Export)  
> **Domain**: Pakistani Multi-Asset Portfolio Accounting, Market Intelligence & FBR Tax Compliance

---

## Table of Contents

1. [Product Vision & Non-Negotiable Guardrails](#1-product-vision--non-negotiable-guardrails)
2. [Recommended All-Platform Architecture](#2-recommended-all-platform-architecture)
3. [Complete Multi-Schema Data Model](#3-complete-multi-schema-data-model)
4. [Feature-by-Feature Functional Requirements (All 12 Modules)](#4-feature-by-feature-functional-requirements-all-12-modules)
5. [Financial Mathematics & Quantitative Engines](#5-financial-mathematics--quantitative-engines)
6. [Pakistani Regulatory & FBR Tax Rules Engine](#6-pakistani-regulatory--fbr-tax-rules-engine)
7. [Platform-Agnostic API & Action Contracts](#7-platform-agnostic-api--action-contracts)
8. [Market Data Ingestion & Watermarking Pipeline](#8-market-data-ingestion--watermarking-pipeline)
9. [Cross-Platform UI/UX & Navigation Blueprint](#9-cross-platform-uiux--navigation-blueprint)

---

## 1. Product Vision & Non-Negotiable Guardrails

**OmniVest** is an open-source, multi-asset portfolio accounting and market intelligence platform built for the Pakistani financial ecosystem (PSX, MUFAP, SBP, PMEX, FBR, CDC). Any new cross-platform implementation must preserve these core engineering guardrails:

1. **Immutable Transaction Ledger**:
   - Historical trades, fund transactions, fixed-income purchases, commodity trades, and corporate actions are never overwritten to "fix" balances.
   - All unit counts, holdings, realized gains, and cash balances must be deterministically derived from the transaction ledger and approved corporate distributions.
2. **Weighted Average Cost Basis Standard**:
   - All equities, mutual funds, and commodities use Weighted Average Cost Basis with proportional cost reduction on partial sales/redemptions.
3. **Strict Multi-Tenant Isolation**:
   - Every portfolio query, holding calculation, dividend inbox item, tax report, and cash adjustment must be strictly scoped to the authenticated `customerId`.
4. **Demo Sandbox vs. Real User Separation (`isDemo`)**:
   - Only accounts explicitly flagged `isDemo = true` (1 official sandbox account) may appear on the public quick-demo switcher.
   - Real registered users (`isDemo = false`) are never exposed publicly and require Email/CNIC + Password (or biometric/token) authentication.
   - Newly registered real accounts start strictly at **0.00 PKR cash, 0 holdings, 0 stub data**.
5. **Zero Proprietary Cloud Lock-In**:
   - Backend and database run on standard PostgreSQL 16+ and containerized services.

---

## 2. Recommended All-Platform Architecture

To ship simultaneously on **Web, iOS, Android, and Desktop (Windows/macOS/Linux)** from a single codebase:

| Layer | Option A (Flutter) | Option B (React Native + Expo + Next.js/Web) | Option C (Kotlin Multiplatform) |
| :--- | :--- | :--- | :--- |
| **UI & Rendering** | Flutter Material 3 + Adaptive Breakpoints | React Native Paper / Tamagui / NativeWind | Compose Multiplatform |
| **State Management** | Riverpod 2.x / Bloc | TanStack Query + Zustand | Kotlin Coroutines + StateFlow |
| **Local Offline DB** | Drift (SQLite) / Isar | WatermelonDB / Expo SQLite | SQLDelight / Room KMP |
| **Financial Charts** | `fl_chart` + TradingView WebView | `victory-native` + `lightweight-charts` | Vico / Compose Canvas |
| **Backend API** | REST / GraphQL / tRPC over PostgreSQL 16 | REST / tRPC over PostgreSQL 16 | Ktor Backend / REST over PostgreSQL 16 |
| **Background Ingestion** | Python 3.14 Async Harvesters (PSX, MUFAP) | Python 3.14 Async Harvesters (PSX, MUFAP) | Python 3.14 Async Harvesters (PSX, MUFAP) |

---

## 3. Complete Multi-Schema Data Model

The relational database is organized into **6 isolated schemas** (`common`, `stocks`, `mutualfunds`, `fixedincome`, `commodities`, `analytics`).

### 3.1 `common` Schema (Identity, Accounts & Cash)
- **`customers`**:
  - `customerId` (PK), `fullName`, `cnic` (unique 13-digit Pakistani ID), `email`, `phone`, `address`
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
  - `accountName`, `currency` (default `PKR`), `balance` (numeric 18,4), `isActive`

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
- **`fundnav`**: `fundNavId` (PK), `mufapFundId`, `mufapAmcId`, `offer`, `repurchase`, `nav`, `validityDate`, `frontEndLoad`, `backEndLoad`, `contingent`, `market`, `trustee` (indexed on `mufapFundId, mufapAmcId, validityDate`)
- **`transactions`**: `transactionId` (PK), `portfolioId` (FK), `fundId` (FK), `transactionType` (`PURCHASE` | `REDEMPTION`), `transactionDate`, `settlementDate`, `units`, `nav`, `frontEndLoad`, `backEndLoad`, `taxAmount`, `totalCharges`, `grossAmount`, `totalAmount`, `note`
- **`incomedistributions`**: `incomeDistributionId` (PK), `fundId` (FK), `distributionType` (`DIVIDEND` | `BONUS_UNITS`), `distributionDate`, `rate`, `description`, `isProcessed`
- **`customerportfoliodistributions`**: `customerDistributionId` (PK), `portfolioId` (FK), `incomeDistributionId` (FK), `grossUnits`, `withheldUnits`, `netUnits`, `grossAmount`, `taxAmount`, `netAmount`, `processedDate`
- **`taxes`**: `taxId` (PK), `actionType` (`DIVIDEND` | `BONUS_UNITS` | `REDEMPTION_GAIN`), `taxRate`, `filer`
- **`fund_compositions`**: `compositionId` (PK), `fundId` (FK), `symbol`, `name`, `entityType` (`MUTUAL_FUND` | `ETF`), `category`, `riskProfile` (`High` | `Medium` | `Low`), `reportMonth` (e.g. `2026-08`), `aumPkrMillion`, `expenseRatioPercent`, `navPerUnit`, `topHoldings` (JSONB array: `{ symbol, name, weightPercent, sector }`), `sectorAllocations` (JSONB array: `{ sector, weightPercent }`), `assetAllocations` (JSONB object: `{ equitiesPct, fixedIncomePct, cashPct, otherPct }`), `fmrPdfUrl`, `benchmarkName`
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

## 4. Feature-by-Feature Functional Requirements (All 12 Modules)

### Module 1: Authentication, Registration & Demo Sandbox
- **Explore Demo Tab**: Displays only the single official demo account (`isDemo = 1`). 1-click sign-in loads the pre-populated sandbox without exposing any real user data.
- **Sign In Tab**: Authenticates via Email or 13-digit CNIC + Password. On mobile/desktop, support optional Biometric unlock (FaceID/Fingerprint/Windows Hello) backed by secure token storage.
- **Register Tab**: Captures Full Name, CNIC (unique validation), Email, Phone, Password, Primary Portfolio Name, FBR Active Taxpayer flag (`isFiler`), and Form CZ-50 Zakat Exemption flag (`zakatExempt`). Automatically provisions 1 portfolio and 1 cash account starting strictly at `0.00 PKR`.
- **Visual Account Mode Badge**: Header/profile menu distinguishes `Demo Sandbox` (amber badge, "Exit Demo / Sign In") from `Personal Account` (indigo badge).

### Module 2: Self-Service Accounts & Institutional Categorization
- Authenticated users manage their own accounts directly (no global customer directory).
- **6 Portfolio Types**:
  1. `EQUITIES`: PSX Stock Brokerage (CDC Sub-Account) — Presets: *AKD Securities, JS Global, Arif Habib Limited, Insight Securities, KASB, Finqalab*
  2. `MUTUAL_FUNDS`: Mutual Fund Folio (AMC Account) — Presets: *Al Meezan Investments, Al Habib Asset Management, NBP Funds, UBL Fund Managers, MCB Arif Habib*
  3. `FIXED_INCOME`: Fixed Income / Sovereign Paper — Presets: *National Savings (CDNS), State Bank of Pakistan, Commercial Bank Primary Dealers*
  4. `COMMODITIES`: PMEX Bullion Vault — Presets: *PMEX Gold Brokerage, ARY Gold Vault*
  5. `BANK_SAVINGS`: Bank Savings / Cash Account — Presets: *Meezan Bank, Bank Alfalah, Habib Bank Limited (HBL), Standard Chartered*
  6. `MULTI_ASSET`: Unified Multi-Asset Wealth Portfolio
- **Category Filter Tabs**: Filter accounts by `All` or any of the 6 types.
- **Inline Cash Balance Adjuster**: Modal/sheet on every account card to execute instant **Deposit** or **Withdraw** adjustments on the linked `cash_accounts` row (validates withdrawal <= current balance).
- **Account Actions**: Edit metadata (`portfolioName`, `portfolioType`, `institutionName`, `accountNumber`, `portfolioDescription`), soft-delete (`isActive = 0`), and deep-link shortcuts (*View Holdings*, *Trade*, *Tax Reports*).

### Module 3: Investor Profile & Pakistani Tax Declarations
- View and edit Full Name, Email, Phone, Residential Address (CNIC displayed as verified identity).
- Toggle **FBR Active Tax Filer Status** (15% vs 30% WHT) and **Form CZ-50 Zakat Exemption** (0% vs 2.5% Zakat).
- Optional Password Update.
- Updates persist to `common.customers` and immediately synchronize the active user session.

### Module 4: 5-Asset Executive Dashboard
- Aggregates across all active portfolios belonging to `customerId` (or filtered by a selected portfolio):
  - **Total Net Worth (PKR)** = Equities + Mutual Funds + Fixed Income + Commodities + Liquid Cash.
  - **Total Invested Cost & Unrealized P&L (PKR & %)**.
  - **Cumulative Dividend Income**.
  - **Annualized XIRR (%)** & **KSE-100 Benchmark Alpha Comparison Chart**.
  - **5-Asset Allocation Donut Chart**.
  - **Pending Dividend Approval Banner**: Alerts if `dividend_approval_queue` has `PENDING_APPROVAL` items with total net claimable PKR.
  - **Upcoming Corporate Action Alerts**: Cross-references held stocks/funds against upcoming book closures and predicts gross/net dividend cash receipts.

### Module 5: PSX Equities Market & Holdings
- **Market Screener**: Searchable/filterable list of PSX symbols with sector tags, `ETF` / `DEBT` / `GEM` badges, latest close price, day change, and volume.
- **Stock Detail View**: Interactive **Candlestick + Volume Chart** (zoomable time ranges), OHLCV stats, and corporate action history.
- **Stock Holdings Ledger**: Live positions derived from `stocks.trades` with Quantity, Weighted Average Cost, Current Price, Total Cost, Market Value, and Unrealized P&L.
- **Record Trade Form**: `BUY` / `SELL` with symbol picker, trade date, quantity, price per share, brokerage fee, CDC fee, tax amount, and notes. Enforces sufficient held shares before allowing `SELL`.

### Module 6: Mutual Funds (MUFAP) Market & Holdings
- **Funds Screener**: Catalog of AMCs and mutual funds with category filters (Shariah Equity, Money Market, Income, Asset Allocation), latest NAV, offer/repurchase prices, and loads.
- **Fund Detail View**: Historical **NAV Area Performance Chart** over selectable timeframes + trustee & pricing details.
- **Fund Holdings & Transactions**: Unit balances, weighted average NAV cost, current value, and `PURCHASE` / `REDEMPTION` recording with front-end/back-end load and tax tracking.

### Module 7: ETF & Mutual Fund Compositions + Reverse Stock Search
- **Compositions Explorer**: Displays ETFs and Medium/High-risk Mutual Funds with Risk Profile badge (`High` / `Medium` / `Low`), report month, AUM (PKR Million), Expense Ratio (%), Benchmark name, and **FMR PDF Download Link**.
- **Visual Breakdown**: Top 10 underlying stock holdings with % weights, Sector Allocation chart, and Asset Allocation split (Equities % / Fixed Income % / Cash % / Other %).
- **Reverse Stock Holding Search**: Query any PSX ticker (e.g. `OGDC`, `MEBL`, `SYS`, `LUCK`, `HUBC`) to list every mutual fund and ETF holding that stock, its rank, and its % portfolio weight.

### Module 8: Portfolio Look-Through Concentration Analyzer
- Combines **Direct PSX Share Ownership** + **Indirect Ownership via Mutual Funds/ETFs** (`userFundMarketValue * stockWeightInFund`).
- Computes total PKR exposure and % of total equity/net worth per underlying company.
- Raises **Concentration Risk Alerts** when combined single-stock exposure exceeds a threshold (e.g., 15%).

### Module 9: Financial Results Feed, Corporate Actions & 1-Click Dividend Approval Inbox
- **Financial Results Feed**: Quarterly (`Q1`, `Q2`, `Q3`) and `ANNUAL` PSX earnings scorecards showing Revenue (PKR M) + YoY %, Profit After Tax (PKR M) + YoY %, EPS vs Prior Year EPS, Cash Dividend/share, Bonus %, Right %, Book Closure dates, and Ex-Date.
- **Corporate Actions Hub**: Filterable calendar of PSX dividends, bonus issues, stock splits, and book closures.
- **1-Click Dividend Approval Inbox**:
  - Automatically stages `PENDING_APPROVAL` entitlements for stocks held by the user's portfolios.
  - Displays Holding Quantity, Dividend Rate/Share, Gross Amount, FBR WHT (15% Filer / 30% Non-Filer), Zakat (2.5% or 0% if CZ-50 exempt), and **Net Credit Amount**.
  - **Approve & Credit Cash**: Atomically updates status to `APPROVED_AND_CREDITED`, records `approvedAt` and `creditedCashAccountId`, and increments `common.cash_accounts.balance` by `netAmount`.
  - **Dismiss**: Marks status as `DISMISSED` without crediting cash.
- **Payouts & Corporate Action Processor**: Processes stock dividends, bonus shares, and mutual fund income distributions into `customerportfoliocorporateactions` and `customerportfoliodistributions`.

### Module 10: Fixed Income & PMEX Commodities
- **Fixed Income Market & Holdings**: Tracks 3M/6M/12M T-Bills, 3Y/5Y/10Y PIBs, and Ijarah Sukuks with SBP cutoff yields, clean price, accrued interest, dirty price, face value held, and coupon payout ledger.
- **PMEX Commodities Market & Holdings**: Tracks 24K Gold (`GOLD-1TOLA`, `GOLD-10TOLA`, `GOLD-100G`, `GOLD-1OZ`) and Silver (`SILVER-100OZ`) spot rates, historical prices, total Tolas & Grams held, weighted average cost per tola, and unrealized P&L.

### Module 11: Quantitative Analytics, Rebalancer & FBR Tax Statements
- **Multi-Asset Rebalancer**: Compares current weights across the 5 asset classes against target presets (*Conservative Income*, *Balanced Growth*, *Aggressive Equity*, or custom targets). Outputs exact drift % and PKR `BUY` / `SELL` / `DEPOSIT` deltas.
- **FBR Tax & Capital Gains Statements**:
  - Evaluates every disposal under **Section 37A of the Income Tax Ordinance, 2001** (Short-Term `< 365 days` vs Long-Term `>= 365 days`).
  - Lists Dividend WHT certificates and Zakat deduction schedules.
  - Supports printable PDF layout and CSV export.

### Module 12: CSV Portfolio Import & Data Harvester Control
- **CSV Import Engine**: Downloadable templates (`trades.csv`, `mutual_funds.csv`, `cash_flows.csv`), drag-and-drop / paste input, live tabular preview, and validation against known PSX symbols and MUFAP funds before batch insertion.
- **Data Harvester Console**: Triggers and monitors market data sync jobs (`PSX`, `MUFAP`, `ALL`) with real-time streaming logs (SSE/WebSocket) and watermark status inspection.

---

## 5. Financial Mathematics & Quantitative Engines

### 5.1 Weighted Average Cost Basis
- **Buy / Acquisition**:
  $$\text{New Quantity} = Q_{\text{total}} + Q_{\text{new}}$$
  $$\text{New Cost Basis} = \text{Cost}_{\text{total}} + (Q_{\text{new}} \times P_{\text{new}}) + C_{\text{fees}}$$
  $$\text{Avg Cost} = \frac{\text{New Cost Basis}}{\text{New Quantity}}$$
- **Sell / Redemption**:
  $$\text{Cost Reduction} = \left(\frac{Q_{\text{sold}}}{Q_{\text{total}}}\right) \times \text{Cost}_{\text{total}}$$
  $$\text{Realized Gain/Loss} = (Q_{\text{sold}} \times P_{\text{sell}} - C_{\text{sell\_fees}}) - \text{Cost Reduction}$$

### 5.2 Annualized XIRR (Newton-Raphson + Bisection Fallback)
Given cash flows $\{(d_i, C_i)\}_{i=1}^n$ where inflows to portfolio (deposits/buys) are $C_i < 0$ and outflows/terminal value are $C_i > 0$:
$$f(r) = \sum_{i=1}^n \frac{C_i}{(1 + r)^{\frac{d_i - d_0}{365.25}}} = 0, \qquad f'(r) = -\sum_{i=1}^n \left(\frac{d_i - d_0}{365.25}\right)\frac{C_i}{(1 + r)^{\frac{d_i - d_0}{365.25} + 1}}$$
- Iterate $r_{k+1} = r_k - \frac{f(r_k)}{f'(r_k)}$ until $|f(r)| < 10^{-7}$ or $|r_{k+1} - r_k| < 10^{-7}$.
- Trigger **Bisection Search** on $[-0.99, 5.0]$ if $|f'(r)| < 10^{-12}$ or divergence occurs.

### 5.3 Fixed Income Sovereign Pricing
- **T-Bills (Zero-Coupon Discount)**: $\text{Clean Price per 100} = \frac{100}{1 + y \times (t / 365.25)}$
- **PIBs (Accrued Coupon, Actual/365)**: $\text{Accrued} = \text{Face Value} \times \frac{c}{100} \times \frac{\text{Days Since Last Coupon}}{365.25}$, $\text{Dirty Price} = \text{Clean Price} + \text{Accrued}$

### 5.4 Multi-Asset Rebalancing
- Current weight $w_j = \frac{V_j}{W_{\text{total}}} \times 100$, Drift $\Delta_{\text{drift},j} = w_j - T_j$, Delta PKR $\Delta V_j = \left(\frac{T_j}{100} \times W_{\text{total}}\right) - V_j$.

---

## 6. Pakistani Regulatory & FBR Tax Rules Engine

1. **Section 37A Capital Gains Tax (PSX Equities)**:
   - **Active Filer**: `15.0%` if holding period $< 365$ days; `12.5%` if $\ge 365$ days.
   - **Non-Filer**: `30.0%` if holding period $< 365$ days; `25.0%` if $\ge 365$ days.
2. **Dividend Withholding Tax (WHT)**:
   - **Active Filer**: `15.0%` of gross dividend.
   - **Non-Filer**: `30.0%` of gross dividend.
3. **Zakat Deduction (Zakat & Ushr Ordinance, 1980)**:
   - `2.5%` of gross dividend if `zakatExempt == 0`; `0.0%` if `zakatExempt == 1` (Form CZ-50 affidavit).

---

## 7. Platform-Agnostic API & Action Contracts

Expose a unified REST/JSON API (or GraphQL/tRPC) with bearer/cookie session authentication:

| Domain | Method & Endpoint | Purpose |
| :--- | :--- | :--- |
| **Auth** | `POST /api/v1/auth/login` | Authenticate by Email or CNIC + Password |
| **Auth** | `POST /api/v1/auth/quick-demo` | Sign into `isDemo=1` sandbox account only |
| **Auth** | `POST /api/v1/auth/register` | Register investor (`isDemo=0`, 0 PKR starting balance) |
| **Auth** | `GET /api/v1/auth/me` | Return current authenticated user & tax flags |
| **Auth** | `POST /api/v1/auth/logout` | Clear session |
| **Profile** | `PATCH /api/v1/profile` | Update name, email, phone, address, `isFiler`, `zakatExempt`, password |
| **Accounts** | `GET /api/v1/portfolios` | List active portfolios & cash accounts scoped to `customerId` |
| **Accounts** | `POST /api/v1/portfolios` | Create portfolio (`portfolioType`, `institutionName`, `accountNumber`, initial cash) |
| **Accounts** | `PATCH /api/v1/portfolios/:id` | Update portfolio metadata |
| **Accounts** | `DELETE /api/v1/portfolios/:id` | Soft-delete portfolio (`isActive = 0`) |
| **Accounts** | `POST /api/v1/portfolios/:id/cash-adjust` | Deposit or withdraw PKR cash balance |
| **Dashboard** | `GET /api/v1/dashboard/summary` | 5-asset net worth, P&L, XIRR, KSE-100 alpha, allocation donut |
| **Holdings** | `GET /api/v1/portfolios/:id/holdings/stocks` | Weighted average stock holdings & unrealized P&L |
| **Holdings** | `GET /api/v1/portfolios/:id/holdings/funds` | Mutual fund units, avg NAV & market value |
| **Holdings** | `GET /api/v1/portfolios/:id/holdings/fixed-income` | T-Bills & PIBs with clean/dirty price & accrued interest |
| **Holdings** | `GET /api/v1/portfolios/:id/holdings/commodities` | PMEX Gold/Silver holdings in Tolas & Grams |
| **Trades** | `POST /api/v1/trades/stocks` | Record `BUY` / `SELL` equity trade (validates held qty on sell) |
| **Trades** | `POST /api/v1/trades/funds` | Record `PURCHASE` / `REDEMPTION` mutual fund transaction |
| **Import** | `POST /api/v1/import/csv` | Batch import validated CSV trades, fund txns, or cash flows |
| **Dividends** | `GET /api/v1/dividends/inbox` | List staged `dividend_approval_queue` items for user |
| **Dividends** | `POST /api/v1/dividends/:queueId/approve` | Atomically credit net PKR cash & mark `APPROVED_AND_CREDITED` |
| **Dividends** | `POST /api/v1/dividends/:queueId/dismiss` | Mark queue item `DISMISSED` |
| **Analytics** | `GET /api/v1/analytics/look-through` | Direct + indirect stock concentration across all holdings |
| **Analytics** | `GET /api/v1/analytics/rebalance` | Drift & PKR trade deltas vs target allocation model |
| **Reports** | `GET /api/v1/reports/tax-statement` | Section 37A CGT, WHT & Zakat schedule |
| **Markets** | `GET /api/v1/markets/psx/symbols` | List PSX symbols, sectors, latest price & volume |
| **Markets** | `GET /api/v1/markets/psx/symbols/:symbol/history` | Daily OHLCV series for candlestick charts |
| **Markets** | `GET /api/v1/markets/funds` | List MUFAP AMCs, funds & latest NAVs |
| **Markets** | `GET /api/v1/markets/funds/:id/history` | Historical NAV curve |
| **Markets** | `GET /api/v1/markets/compositions` | ETF & Fund Top 10 holdings, sector/asset split & FMR URL |
| **Markets** | `GET /api/v1/markets/compositions/reverse-search` | Query `?symbol=MEBL` to find all funds holding a stock |
| **Markets** | `GET /api/v1/markets/results` | PSX financial results YoY scorecards & dividend declarations |
| **Markets** | `GET /api/v1/markets/announcements` | Corporate actions & book closure calendar |
| **Markets** | `GET /api/v1/markets/fixed-income` | Sovereign instruments & SBP auction yield curve |
| **Markets** | `GET /api/v1/markets/commodities` | PMEX Gold/Silver contracts & price history |
| **Ingestion** | `POST /api/v1/ingestion/run` | Trigger Python harvester (`psx`, `mufap`, `all`) with SSE stream |
| **Ingestion** | `GET /api/v1/ingestion/status` | Read current watermarks & last sync timestamps |

---

## 8. Market Data Ingestion & Watermarking Pipeline

For the new project's backend data pipeline (`services/ingestion`):
- **Async HTTP & DB**: Python 3.14+ with `httpx.AsyncClient` and `asyncpg` connection pooling.
- **Deterministic Watermarking**:
  - `stocks.stockmarketwatermark` & `stocks.stockmarketsymbolwatermark` track last synced dates per symbol/market to avoid redundant scrapes.
  - `mutualfunds.fundwatermark` tracks last synced NAV validity dates per AMC/fund.
- **Anti-Blocking Resilience**:
  - Rotating User-Agents, randomized jitter delays (`1.0s - 3.0s`), and exponential backoff retries.
- **CLI & Streaming**: Supports `sync`, `bootstrap`, and `status` commands, emitting structured log lines consumable by Web/Desktop/Mobile admin consoles via SSE or WebSockets.

---

## 9. Cross-Platform UI/UX & Navigation Blueprint

Adapt the navigation shell per form factor while keeping identical feature parity:

| Form Factor | Navigation Shell | Chart & Table Behavior |
| :--- | :--- | :--- |
| **Mobile (iOS / Android)** | 5-tab Bottom Navigation (`Home`, `Markets`, `Portfolio`, `Accounts`, `Profile`) + Drawer for secondary tools | Vertical stacked KPI cards, swipeable asset tabs, bottom-sheet modals for Trades/Cash Adjust, touch crosshair charts |
| **Tablet (iPad / Android Tablet)** | Persistent Collapsible Navigation Rail + 2-column master-detail layouts | Side-by-side Screener + Candlestick/NAV Detail pane |
| **Web & Desktop (Win/Mac/Linux)** | Top Navigation Bar with `Markets` & `Portfolio` dropdowns + `My Accounts` + User Profile Chip (or Left Sidebar) | Multi-column Bento grids, full-width financial tables, printable FBR tax statement views |

### Core Design Tokens
- **Tax Status Semantics**: Active Filer (`Emerald` / `#059669`), Non-Filer (`Amber` / `#D97706`), Zakat Exempt (`Blue/Emerald`).
- **Account Mode Semantics**: Demo Sandbox (`Amber` badge), Personal Account (`Indigo` badge).
- **Currency Formatting**: `PKR` / `₨` with Pakistani/standard grouping (`1,250,400.00`), 4-decimal precision for mutual fund NAVs and unit quantities.
