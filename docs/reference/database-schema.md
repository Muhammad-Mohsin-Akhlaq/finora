# OmniVest: PostgreSQL Multi-Schema Database Specification

OmniVest utilizes a normalized multi-schema PostgreSQL 16 relational database managed via **Drizzle ORM**.

---

## 1. Schema Overview

| Schema Name | Purpose | Primary Tables |
| :--- | :--- | :--- |
| `common` | Core entity accounts, customer tax statuses, and liquidity | `customers`, `portfolios`, `cash_accounts` |
| `stocks` | PSX listed equities, daily OHLCV prices, trade ledger, and corporate actions | `stockmarketsymbols`, `stockmarketdata`, `trades`, `corporateactions`, `customerportfoliocorporateactions`, `taxes`, `stockmarketwatermark` |
| `mutualfunds` | MUFAP asset managers, funds, daily NAV history, and unit transactions | `amc`, `fund`, `fundnav`, `transactions`, `incomedistributions`, `customerportfoliodistributions`, `taxes`, `fundwatermark` |
| `fixedincome` | SBP Treasury Bills, PIBs, Sukuks, PKRV yield history, and coupon schedules | `instruments`, `yield_history`, `fixed_income_transactions`, `coupon_payouts` |
| `commodities` | PMEX physical bullion contracts, spot prices, and commodity trades | `contracts`, `price_history`, `commodity_trades` |
| `analytics` | Historical daily valuations, benchmarks, and portfolio metrics | `daily_portfolio_valuations`, `market_benchmarks` |

---

## 2. Table Definitions & Key Columns

### A. `common` Schema
- **`customers`**: `customerid` (PK), `fullname`, `cnic` (UNIQUE), `email`, `phone`, `isfiler` (1=Filer, 0=Non-Filer), `zakatexempt` (1=Exempt, 0=2.5% Deducted).
- **`portfolios`**: `portfolioid` (PK), `customerid` (FK $\to$ `customers`), `portfolioname`, `portfoliodescription`.
- **`cash_accounts`**: `cashaccountid` (PK), `portfolioid` (FK $\to$ `portfolios`), `accountname`, `currency` (PKR), `balance`.

### B. `stocks` Schema
- **`stockmarketsymbols`**: `stockmarketsymbolsid` (PK), `symbol` (e.g. `OGDC`), `name`, `sectorname`, `isactive`.
- **`stockmarketdata`**: `stockmarketdataid` (PK), `symbol`, `date`, `open`, `high`, `low`, `close`, `volume`. Indexed on `(symbol, date DESC)`.
- **`trades`**: `tradeid` (PK), `portfolioid` (FK), `stockmarketsymbolsid` (FK), `tradetype` (`BUY`|`SELL`), `tradedate`, `quantity`, `pricepershare`, `brokeragefee`, `cdcfee`, `taxamount`, `totalamount`.
- **`corporateactions`**: `corporateactionid` (PK), `stockmarketsymbolsid` (FK), `actiontype` (`DIVIDEND`|`BONUS`|`STOCK_SPLIT`), `actiondate`, `rate`.
- **`customerportfoliocorporateactions`**: `customercorporateactionid` (PK), `portfolioid` (FK), `corporateactionid` (FK), `grossamount`, `taxamount`, `netamount`.

### C. `mutualfunds` Schema
- **`amc`**: `amcid` (PK), `mufapamcid`, `name`.
- **`fund`**: `fundid` (PK), `mufapfundid`, `mufapamcid`, `fundname`, `categoryname`, `fundtype`.
- **`fundnav`**: `navid` (PK), `mufapfundid`, `mufapamcid`, `validitydate`, `nav`. Indexed on `(mufapfundid, mufapamcid, validitydate DESC)`.
- **`transactions`**: `transactionid` (PK), `portfolioid` (FK), `fundid` (FK), `transactiontype` (`PURCHASE`|`REDEMPTION`), `transactiondate`, `units`, `nav`, `totalamount`.
- **`incomedistributions`**: `incomedistributionid` (PK), `fundid` (FK), `distributiontype` (`DIVIDEND`|`BONUS_UNITS`), `distributiondate`, `rate`.

### D. `fixedincome` Schema
- **`instruments`**: `instrumentid` (PK), `symbol` (e.g. `PKR-TBILL-3M`, `PKR-PIB-5Y`), `name`, `instrumenttype` (`TBILL`|`PIB_FIXED`|`SUKUK_IJARA`), `tenormonths`, `couponratepercent`, `couponfrequency`, `facevalue`, `currentcutoffyield`.
- **`yield_history`**: `yieldid` (PK), `instrumentid` (FK), `yielddate`, `cutoffyieldpercent`, `source`.
- **`fixed_income_transactions`**: `transactionid` (PK), `portfolioid` (FK), `instrumentid` (FK), `transactiontype` (`BUY`|`SELL`|`MATURITY_REDEMPTION`), `transactiondate`, `facevalueamount`, `cleanprice`, `accruedinterest`, `dirtyprice`, `totalamount`.
- **`coupon_payouts`**: `payoutid` (PK), `portfolioid` (FK), `instrumentid` (FK), `coupondate`, `grosscouponamount`, `whtamount`, `netcouponamount`.

### E. `commodities` Schema
- **`contracts`**: `contractid` (PK), `symbol` (e.g. `GOLD-1TOLA`, `GOLD-10TOLA`, `GOLD-100G`, `GOLD-1OZ`), `name`, `commoditytype` (`GOLD`|`SILVER`), `unitofmeasure`, `contractsize`, `lastprice`, `daychangepercent`.
- **`price_history`**: `priceid` (PK), `contractid` (FK), `pricedate`, `openprice`, `highprice`, `lowprice`, `closeprice`, `volume`.
- **`commodity_trades`**: `tradeid` (PK), `portfolioid` (FK), `contractid` (FK), `tradetype` (`BUY`|`SELL`), `tradedate`, `quantitycontracts`, `pricepercontract`, `totalamount`.

### F. `analytics` Schema
- **`daily_portfolio_valuations`**: `valuationid` (PK), `portfolioid` (FK), `valuationdate`, `equitiesvalue`, `mutualfundsvalue`, `fixedincomevalue`, `cashvalue`, `totalnetworth`, `totalinvestedcost`, `unrealizedpnl`.
- **`market_benchmarks`**: `benchmarkid` (PK), `symbol` (`KSE100`, `KMI30`), `date`, `value`, `changepercent`, `volume`.
