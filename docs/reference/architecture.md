# OmniVest: System Architecture & Design Specification

OmniVest is an open-source, modular, multi-asset portfolio management and quantitative market intelligence platform engineered specifically for the Pakistani financial ecosystem. It provides unified tracking, cost-basis accounting, return calculations (XIRR/TWR), and FBR tax compliance across **5 distinct asset classes**:
1. **Equities (PSX)**
2. **Mutual Funds (MUFAP)**
3. **Government Fixed Income (T-Bills & PIBs)**
4. **Commodities & Bullion (PMEX Gold & Silver)**
5. **Cash & Bank Liquidity Accounts**

---

## 1. High-Level Monorepo Topology

```
OmniVest/
├── apps/
│   └── web/                   # Next.js 15 App Router, React 19, Tailwind CSS v4, shadcn/ui, Recharts
├── services/
│   └── ingestion/             # Python 3.14 Async Market Scrapers (PSX, MUFAP, SBP, PMEX) & CLI
├── packages/
│   ├── db/                    # Drizzle ORM multi-schema models, migrations, SQL math engines
│   ├── types/                 # Shared TypeScript financial models & DTOs
│   └── config/                # Shared ESLint, Prettier, and TypeScript configurations
├── docs/                      # Architectural specifications, database schema, and mathematical proofs
└── docker/                    # Docker Compose definitions for PostgreSQL 16 & Adminer GUI
```

---

## 2. Multi-Schema Relational Database Architecture

PostgreSQL 16 is structured into 6 isolated schemas under a single database:

```mermaid
graph TD
    subgraph PostgreSQL 16 Multi-Schema Layout
        common["common Schema<br/>• customers<br/>• portfolios<br/>• cash_accounts"]
        stocks["stocks Schema<br/>• stockmarketsymbols<br/>• stockmarketdata (OHLCV)<br/>• trades<br/>• corporateactions<br/>• taxes"]
        mutualfunds["mutualfunds Schema<br/>• amc<br/>• fund<br/>• fundnav<br/>• transactions<br/>• incomedistributions"]
        fixedincome["fixedincome Schema<br/>• instruments (T-Bills/PIBs)<br/>• yield_history<br/>• fixed_income_transactions<br/>• coupon_payouts"]
        commodities["commodities Schema<br/>• contracts (PMEX Gold/Silver)<br/>• price_history<br/>• commodity_trades"]
        analytics["analytics Schema<br/>• daily_portfolio_valuations<br/>• market_benchmarks (KSE100)"]
    end

    common --> stocks
    common --> mutualfunds
    common --> fixedincome
    common --> commodities
    common --> analytics
```

### Connection Pool Configuration
To seamlessly execute multi-schema joins across tables without un-awaited `SET search_path` warnings, the database pool initializes with startup parameters:
```typescript
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  options: "-c search_path=common,stocks,mutualfunds,fixedincome,commodities,analytics,public",
});
```

---

## 3. Asynchronous Market Ingestion Service (`services/ingestion`)

- **Python 3.14 Async Architecture**: Uses `asyncpg` connection pools and `httpx.AsyncClient` with HTTP/2 pipelining.
- **Watermarking Engine**: Maintains strict checkpoints in `stocks.stockmarketwatermark` and `mutualfunds.fundwatermark` to prevent duplicate network roundtrips and enable resumed syncing.
- **Anti-Scraping Resilience**:
  - Rotating User-Agents and browser-like TLS fingerprints.
  - Adaptive jitter delay (1.0s to 3.0s) between page extractions.
  - Exponential backoff retry handler (3 attempts with randomized delay).
- **Live SSE Log Streaming**: Web interface at `/settings/ingestion` connects to Next.js API routes that stream real-time JSON terminal events directly from Python subprocesses over Server-Sent Events (SSE).

---

## 4. Frontend Web Architecture (`apps/web`)

- **Next.js 15 App Router**: Server Components by default for fast initial render and SEO.
- **React 19 Hooks**: Client components isolated for interactive widgets (dropdown selectors, CSV file dropzones, TradingView lightweight candlestick canvases, and multi-asset rebalance sliders).
- **Tailwind CSS v4 Engine**: Monorepo scanning configured via `@source` directives in `globals.css` with zero CSS bloat.
- **Data Visualizations**:
  - `TradingView Lightweight Charts` for PSX OHLCV candlestick time series and volume bars.
  - `Recharts` for 5-Asset Allocation Donut, KSE-100 Alpha Benchmark Curve, and Mutual Fund NAV historical curves.
