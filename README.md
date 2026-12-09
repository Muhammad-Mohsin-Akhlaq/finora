# Finora — All-in-One Multi-Asset Wealth, Stock Analyzer & SCAN Platform

Finora is a **$0/month free-tier hostable** investment portfolio tracker, stock analyzer, and quantitative market intelligence platform built for **Android, iOS, and Web** — starting with **Pakistan Stock Exchange (PSX)** and **MUFAP Mutual Funds**, and designed for international markets (`exchanges`, `fx_rates`, pluggable `taxJurisdiction`).

---

## Live Production Endpoints (Free Tier)
* **Web App (Vercel)**: `https://finora-web-iota.vercel.app`
* **API (Vercel Serverless Hono)**: `https://finora-api-theta.vercel.app`
* **Database**: Supabase PostgreSQL 16 (6 isolated schemas)
* **Daily Market Sync**: GitHub Actions ([ingest-daily.yml](.github/workflows/ingest-daily.yml))

---

## Monorepo Structure
```text
finora/
├── apps/
│   ├── api/                 # Hono TypeScript REST API (JWT auth, SCAN, Analyzer, Holdings, Dividends, Compare)
│   ├── web/                 # Next.js 15 App Router Web App (Tailwind v4)
│   └── mobile/              # Expo React Native App (Android & iOS)
├── packages/
│   ├── db/                  # Drizzle ORM 6-schema PostgreSQL 16 models & seed
│   ├── finance/             # Weighted Avg Cost, XIRR, FBR Sec 37A CGT/Zakat, SCAN Scorer, Calculators
│   └── types/               # Shared TypeScript domain interfaces
├── services/
│   └── ingestion/           # Python async PSX (mkt_summary .Z) & MUFAP harvesters
├── docker/                  # Local PostgreSQL 16 + Redis Docker Compose
└── docs/                    # Architecture & reference specifications
```

---

## Key Features
1. **Multi-Asset Portfolio Ledger**: Immutable transaction ledger with Weighted Average Cost Basis across PSX Equities, MUFAP Mutual Funds, PMEX 24K Gold, and Cash/Bank accounts.
2. **SCAN Quantitative Stock Shortlist (`/scan`)**: 5-pillar automated scoring (Value, Growth, Quality, Income, Momentum) with transparent reasoning and support/target levels.
3. **Live PSX Stock Analyzer & Screener (`/analyzer`)**: Search across 1,000+ PSX equities with official EOD OHLCV prices and fundamental ratios.
4. **Index vs. Portfolio vs. Mutual Funds (`/compare`)**: Normalized cumulative return and Alpha comparison against `KSE-100`, `KMI-30`, and MUFAP funds.
5. **Mutual Fund Compositions & Look-Through (`/funds`, `/portfolio`)**: Top 10 holdings, Reverse Stock Search, and `>15%` single-stock concentration alerts.
6. **1-Click Dividend Approval Inbox (`/dividends`)**: Automated FBR WHT (15% Filer / 30% Non-Filer) and CZ-50 Zakat math with atomic cash crediting.
7. **Financial & Tax Calculators (`/calculators`)**: SIP Compounding, ROI/CAGR, PSX Brokerage/SST/CDC Deductions, FBR Section 37A CGT, and Zakat.

---

## Local Development
```bash
cp .env.example .env
docker compose -f docker/docker-compose.yml up -d
pnpm install
pnpm db:push && pnpm db:seed
pnpm --filter @finora/api dev
pnpm --filter @finora/web dev
pnpm --filter @finora/mobile start
```

See [DEPLOYMENT.md](./DEPLOYMENT.md) for the complete $0/month cloud deployment guide.
