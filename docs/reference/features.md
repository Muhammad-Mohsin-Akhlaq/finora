# OmniVest: Feature Catalog & Platform Capabilities

OmniVest provides a complete institutional-grade suite of investment tracking, quantitative intelligence, and tax compliance tools designed for Pakistani markets.

---

## 🏛️ 1. Multi-Asset Management (5 Asset Classes)

### A. PSX Listed Equities
- **1,012 Listed Stocks & ETFs**: Fully cataloged with real-time sector classifications, market capitalization, and volume.
- **TradingView Lightweight Charts**: Interactive daily candlestick and volume charts with dynamic date zooming and responsive crosshairs.
- **Weighted Average Cost Basis Ledger**: Proportional cost-basis reduction upon partial sales, tracking individual trade commissions and CDC fees.

### B. Mutual Funds (MUFAP)
- **552 Active Funds across 27 AMCs**: Shariah Compliant Equity, Money Market, Income Funds, Asset Allocation, and Sovereign Debt Funds.
- **Historical NAV Performance Curves**: Area charts visualizing NAV appreciation over customizable date ranges.
- **SIP & Unit Ledger**: Purchase, redemption, and automated dividend reinvestment tracking.

### C. Government Fixed Income (T-Bills & PIBs)
- **Treasury Bills (3M, 6M, 12M T-Bills)**: Zero-coupon sovereign discount pricing based on State Bank of Pakistan (SBP) primary cutoff yields.
- **Pakistan Investment Bonds (3Y, 5Y, 10Y PIBs & Ijarah Sukuks)**: Semi-annual coupon schedules, accrued coupon calculation (Actual/365 convention), and Yield-to-Maturity (YTM).

### D. PMEX Gold & Commodities Bullion
- **Pakistan Mercantile Exchange Contracts**: Physical 24K Gold (1 Tola, 10 Tola, 100g, 1oz) and Silver (100oz).
- **Physical Bullion Holdings**: Total weight tracked in Tolas and Grams, weighted average price per tola, and live mark-to-market against PMEX spot prices.

### E. Cash & Liquidity Accounts
- **Multi-Account Cash Tracking**: Primary PKR trading accounts, margin accounts, and emergency cash reserves with instant **Deposit / Withdraw** balance adjusters.

---

## 🔍 2. Deep Fund & ETF Intelligence

### A. ETF & Mutual Fund Compositions (`/markets/compositions`)
- **Top 10 Underlying Stock Holdings**: Breakdown of exact equities held by funds with weight percentages.
- **Asset & Sector Allocations**: Real-time breakdown across Equities, Debt, Cash, and Commercial Sectors.
- **Risk Tiers & Fund Metrics**: Clear badges for Risk Profile (*High*, *Medium*, *Low*), Total AUM in PKR, and Expense Ratios.
- **Fund Manager Reports (FMRs)**: 1-click links to download official monthly AMC PDF fact sheets.

### B. Reverse Stock Holding Search
- Search any PSX stock ticker (e.g. `OGDC`, `MEBL`, `SYS`, `LUCK`, `HUBC`) to instantly discover all mutual funds and ETFs holding it, their ranking in the fund, and their exact % portfolio weight.

### C. Portfolio Look-Through Concentration Analyzer (`/portfolio/look-through`)
- Merges direct equity holdings with indirect equity owned via mutual funds and ETFs to compute true single-stock exposure and portfolio concentration alerts (>15% risk flags).

---

## ⚡ 3. 1-Click Dividend Approval Inbox (`/portfolio/dividends/inbox`)

- **Automated Entitlement Staging**: Discovers announced corporate dividends for equities held in user portfolios at book closure.
- **Exact Tax & Zakat Math**: Computes Gross Dividend, FBR Withholding Tax (15% Filer / 30% Non-Filer), and Zakat deduction (2.5% or 0% for CZ-50 exempt investors).
- **1-Click Cash Credit**: Approving an entitlement atomically credits the net amount into the linked cash account and updates the dividend ledger.

---

## 📊 4. Market Results & Corporate Actions Hub

- **PSX Financial Results Feed (`/markets/results`)**: Earnings scorecards displaying YoY Revenue and Profit-After-Tax (PAT) growth %, EPS current vs prior year, cash dividends, bonus shares, and ex-dates.
- **Corporate Actions Hub (`/markets/announcements`)**: Tracks upcoming book closures, dividend ex-dates, and rights issues across all listed companies.

---

## 📈 5. Quantitative Analytics & Return Engines

### A. Annualized XIRR (Money-Weighted Return)
- Solves for the internal rate of return across irregular, non-periodic cash flows (deposits, buys, sales, dividend payouts, and terminal net worth) using the **Newton-Raphson algorithm** with a **Bisection search fallback**.

### B. KSE-100 Benchmark Alpha Comparison
- Real-time comparison of cumulative portfolio percentage returns against the **PSX KSE-100 Benchmark Index** with calculated Alpha (Excess Return).

### C. Multi-Asset Allocation & Rebalancing Tool (`/portfolio/rebalance`)
- Compares current portfolio weights against target model allocations (Balanced, Aggressive Growth, Conservative Income).
- Calculates exact drift percentages and generates recommended PKR trade deltas (`BUY`, `SELL`, `DEPOSIT`) to restore target weights.

---

## ⚖️ 6. Pakistani Tax Compliance (FBR Schedules)

### A. Capital Gains Tax Statements (`/portfolio/reports`)
- Evaluates holding period for every disposal under **Section 37A of the Income Tax Ordinance, 2001**.
- Differentiates **Short-Term (< 1 Year)** vs **Long-Term ($\ge$ 1 Year)** holdings.
- Applies FBR tax rates:
  - **Active Tax Filer**: 15% Short-Term / 12.5% Long-Term
  - **Non-Filer**: 30% Short-Term / 25% Long-Term

### B. Dividend Withholding Tax & Zakat Deductions
- Tracks 15% Filer / 30% Non-Filer withholding tax on dividend distributions.
- Calculates 2.5% Zakat deduction on qualifying payouts (with CZ-50 affidavit exemption tracking).

---

## 🔐 7. Authentication, Multi-Tenancy & Account Management

### A. Authentication Portal & Sandbox (`/login`)
- **1-Click Demo Sandbox**: Pre-loaded with realistic PSX equities, mutual funds, gold, and cash for zero-friction evaluation.
- **Password Sign-In**: Private Email/CNIC + Password sign-in for real registered users.
- **Investor Registration**: Onboarding capturing FBR Tax Status (Active Filer vs Non-Filer) and Form CZ-50 Zakat Exemption, automatically creating a clean 0 PKR account.

### B. Self-Service Account Architecture (`/portfolios`)
- **Institutional Categorization**:
  - *PSX Stock Brokerages*: AKD Securities, JS Global, Arif Habib, Insight, KASB, Finqalab, etc.
  - *Mutual Fund Folios*: Al Meezan Investments, Al Habib AM, NBP Funds, UBL Funds, MCB Arif Habib, etc.
  - *Fixed Income / Sovereign Paper*: National Savings (CDNS), State Bank of Pakistan.
  - *Commodities*: PMEX Gold Brokerage.
  - *Bank Savings*: Meezan Bank, Bank Alfalah, HBL, Standard Chartered.
- **Category Filter Tabs & 1-Click Presets**: Quick filtering by asset class and institution quick-fill buttons.
- **Liquid Cash Adjuster**: Instant deposit/withdrawal balance adjustment.

### C. Investor Profile & Tax Declarations (`/profile`)
- Manage personal details (CNIC, email, phone, residential address).
- Update FBR Active Filer status and Form CZ-50 Zakat exemption declaration.
- Password change and security controls.

---

## 📥 8. Portfolio Data Import Engine (`/portfolio/import`)

- **1-Click Downloadable CSV Templates**:
  - `trades.csv` (PSX Trades Ledger)
  - `mutual_funds.csv` (Mutual Fund Transactions)
  - `cash_flows.csv` (Cash Deposits/Withdrawals)
- **Drag & Drop Dropzone & Text Paste**: Live tabular preview with instant row validation against 1,012 PSX symbols and 552 funds before insertion into the immutable ledger.
