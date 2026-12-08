import asyncio
import random
import httpx
from bs4 import BeautifulSoup
from datetime import datetime, date, timedelta
from typing import List, Dict, Any, Optional
from rich.console import Console
from rich.progress import Progress, SpinnerColumn, TextColumn, BarColumn, TaskProgressColumn

from ..core.config import settings
from ..core.database import db
from ..core.watermark import WatermarkManager

console = Console(highlight=False, legacy_windows=False)


class PsxHarvester:
  """Asynchronous market data harvester for Pakistan Stock Exchange (PSX DPS).

  Engineered with polite rate-limiting, jitter, retry backoff, and watermark
  checkpoints.
  """

  def __init__(self):
    self.headers = {
        "User-Agent": (
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36"
            " (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36"
        ),
        "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
        "Accept-Language": "en-US,en;q=0.9",
    }

  async def _polite_delay(self, base_delay: float):
    """Adds a small randomized jitter to prevent burst detection."""
    jitter = random.uniform(0.1, 0.4)
    await asyncio.sleep(base_delay + jitter)

  async def fetch_symbols(self) -> List[Dict[str, Any]]:
    """Fetches the latest active symbols list from PSX DPS API."""
    for attempt in range(settings.MAX_RETRIES):
      try:
        async with httpx.AsyncClient(
            headers=self.headers, timeout=30.0, follow_redirects=True
        ) as client:
          response = await client.get(settings.PSX_SYMBOLS_URL)
          if response.status_code == 200:
            return response.json()
          if response.status_code in (429, 503):
            wait_time = (settings.RETRY_BACKOFF_FACTOR**attempt) * 2
            console.log(
                f"[yellow]PSX rate limit ({response.status_code}). Backing off"
                f" for {wait_time:.1f}s...[/yellow]"
            )
            await asyncio.sleep(wait_time)
      except Exception as e:
        if attempt == settings.MAX_RETRIES - 1:
          console.log(f"[red]Failed to fetch PSX symbols: {e}[/red]")
          raise
        await asyncio.sleep(settings.RETRY_BACKOFF_FACTOR**attempt)
    return []

  async def sync_symbols(self) -> int:
    """Step 1 in Sequence: Synchronizes PSX symbols catalog into stocks.stockmarketsymbols."""
    console.log(
        "[bold cyan]Step 1/2: Fetching active PSX symbols directory...[/bold"
        " cyan]"
    )
    symbols_data = await self.fetch_symbols()

    existing_symbols_rows = await db.fetch(
        "SELECT symbol FROM stocks.stockmarketsymbols;"
    )
    existing_symbols = {r["symbol"] for r in existing_symbols_rows}

    to_insert = []
    for item in symbols_data:
      sym = item.get("symbol")
      if not sym or sym in existing_symbols:
        continue

      to_insert.append((
          sym,
          item.get("name", sym),
          item.get("sectorName"),
          1 if item.get("isETF") else 0,
          1 if item.get("isDebt") else 0,
          1 if item.get("isGEM") else 0,
      ))

    if to_insert:
      await db.executemany(
          """
                INSERT INTO stocks.stockmarketsymbols (
                    symbol, name, sectorname, isetf, isdebt, isgem
                ) VALUES ($1, $2, $3, $4, $5, $6)
                ON CONFLICT (exchangecode, symbol) DO NOTHING;
            """,
          to_insert,
      )
      console.log(
          f"[green]✓ Successfully synced {len(to_insert)} new PSX"
          " symbols.[/green]"
      )
      return len(to_insert)

    console.log(
        "[dim]PSX symbols directory is already up to date ("
        f"{len(existing_symbols)} symbols total).[/dim]"
    )
    return 0

  def _parse_stock_table(
      self, html_text: str, header: List[str]
  ) -> List[Dict[str, Any]]:
    """Parses DPS historical HTML table."""
    soup = BeautifulSoup(html_text, "html.parser")
    rows = soup.select("tr")
    records = []

    for row in rows:
      cols = [td.get_text(strip=True) for td in row.select("td")]
      if not cols or len(cols) < len(header):
        continue

      parsed = {}
      valid = True
      for key, val in zip(header, cols):
        if key == "_":
          continue
        if key == "date":
          try:
            parsed["date"] = datetime.strptime(val, "%b %d, %Y")
          except Exception:
            valid = False
            break
        elif key == "symbol":
          parsed["symbol"] = val
        else:
          try:
            parsed[key] = float(val.replace(",", ""))
          except Exception:
            parsed[key] = None

      if valid and parsed:
        records.append(parsed)

    return records

  async def fetch_stock_historical(
      self, client: httpx.AsyncClient, symbol: str
  ) -> List[Dict[str, Any]]:
    """Scrapes historical OHLCV data for a specific ticker with retry backoff."""
    data = {"symbol": symbol}
    for attempt in range(settings.MAX_RETRIES):
      try:
        response = await client.post(
            settings.PSX_HISTORICAL_URL, data=data, timeout=30.0
        )
        if response.status_code == 200:
          header = ["date", "open", "high", "low", "close", "volume"]
          return self._parse_stock_table(response.text, header)
        if response.status_code in (429, 503):
          wait_time = (settings.RETRY_BACKOFF_FACTOR**attempt) * 2
          console.log(
              f"[yellow]Rate limit for {symbol}. Pausing {wait_time:.1f}s...[/yellow]"
          )
          await asyncio.sleep(wait_time)
      except Exception as e:
        if attempt == settings.MAX_RETRIES - 1:
          console.log(f"[dim]Failed fetching history for {symbol}: {e}[/dim]")
          return []
        await asyncio.sleep(settings.RETRY_BACKOFF_FACTOR**attempt)
    return []

  async def fetch_all_stocks_by_date(
      self, client: httpx.AsyncClient, sync_date: date
  ) -> List[Dict[str, Any]]:
    """Scrapes market-wide OHLCV data for all tickers on a specific date."""
    data = {"date": str(sync_date)}
    for attempt in range(settings.MAX_RETRIES):
      try:
        response = await client.post(
            settings.PSX_HISTORICAL_URL, data=data, timeout=35.0
        )
        if response.status_code == 200:
          header = [
              "symbol",
              "_",
              "open",
              "high",
              "low",
              "close",
              "_",
              "_",
              "volume",
          ]
          records = self._parse_stock_table(response.text, header)
          for r in records:
            r["date"] = datetime.combine(sync_date, datetime.min.time())
          return records
        if response.status_code in (429, 503):
          wait_time = (settings.RETRY_BACKOFF_FACTOR**attempt) * 2
          console.log(
              f"[yellow]Rate limit on {sync_date}. Pausing {wait_time:.1f}s...[/yellow]"
          )
          await asyncio.sleep(wait_time)
      except Exception as e:
        if attempt == settings.MAX_RETRIES - 1:
          console.log(f"[dim]Failed fetching date {sync_date}: {e}[/dim]")
          return []
        await asyncio.sleep(settings.RETRY_BACKOFF_FACTOR**attempt)
    return []

  async def bootstrap_all_symbols(self) -> int:
    """Carefully structured initial bootstrap:

    1. Syncs all symbols.
    2. Identifies symbols not yet backfilled.
    3. Fetches full multi-year history per ticker with polite rate limiting.
    4. Checkpoints watermark after each ticker so it is fully resumable.
    """
    await self.sync_symbols()

    all_symbols_rows = await db.fetch(
        "SELECT symbol FROM stocks.stockmarketsymbols WHERE isactive = 1 ORDER"
        " BY symbol ASC;"
    )
    all_symbols = [r["symbol"] for r in all_symbols_rows]

    # Find already backfilled symbols
    synced_symbols_rows = await db.fetch(
        "SELECT DISTINCT symbol FROM stocks.stockmarketsymbolwatermark;"
    )
    synced_symbols = {r["symbol"] for r in synced_symbols_rows}

    pending_symbols = [s for s in all_symbols if s not in synced_symbols]

    if not pending_symbols:
      console.log(
          "[bold green]✓ All PSX symbols have already been historical"
          " backfilled.[/bold green]"
      )
      return 0

    console.log(
        f"[bold cyan]Step 2/2: Bootstrapping full history for"
        f" {len(pending_symbols)} pending symbols...[/bold cyan]"
    )
    console.log(
        f"[dim]Using polite delay of {settings.BOOTSTRAP_DELAY_SECONDS}s +"
        " jitter between requests to avoid blocking.[/dim]"
    )

    total_records = 0
    today_dt = datetime.combine(date.today(), datetime.min.time())

    async with httpx.AsyncClient(
        headers=self.headers, timeout=45.0, follow_redirects=True
    ) as client:
      with Progress(
          SpinnerColumn(),
          TextColumn("[progress.description]{task.description}"),
          BarColumn(),
          TaskProgressColumn(),
          console=console,
      ) as progress:
        task = progress.add_task(
            "[cyan]Backfilling PSX Symbols...", total=len(pending_symbols)
        )

        for sym in pending_symbols:
          progress.update(task, description=f"[cyan]Fetching [bold]{sym}[/bold]")
          records = await self.fetch_stock_historical(client, sym)

          if records:
            to_insert = [
                (
                    sym,
                    r["date"],
                    r.get("open"),
                    r.get("high"),
                    r.get("low"),
                    r.get("close"),
                    int(r["volume"]) if r.get("volume") is not None else None,
                )
                for r in records
            ]

            await db.executemany(
                """
                            INSERT INTO stocks.stockmarketdata (
                                symbol, date, open, high, low, close, volume
                            ) VALUES ($1, $2, $3, $4, $5, $6, $7)
                            ON CONFLICT (exchangecode, symbol, date) DO NOTHING;
                        """,
                to_insert,
            )
            total_records += len(to_insert)
            latest_date = max(r["date"] for r in records)
            await WatermarkManager.update_psx_symbol_watermark(sym, latest_date)
          else:
            # Mark empty/delisted symbol as checked today so it doesn't get re-queried indefinitely
            await WatermarkManager.update_psx_symbol_watermark(sym, today_dt)

          progress.advance(task)
          await self._polite_delay(settings.BOOTSTRAP_DELAY_SECONDS)

    # Update global watermark
    await WatermarkManager.update_psx_market_watermark(date.today())

    console.log(
        f"[bold green]✓ PSX Bootstrap Complete! Total records inserted:"
        f" {total_records}[/bold green]"
    )
    return total_records

  async def sync_daily(self) -> int:
    """Fast incremental EOD sync for missing market dates (single query per date)."""
    await self.sync_symbols()

    last_watermark = await WatermarkManager.get_psx_market_watermark()
    if not last_watermark:
      # If no watermark exists, fallback to bootstrap
      console.log(
          "[yellow]No PSX watermark detected. Running initial historical"
          " bootstrap...[/yellow]"
      )
      return await self.bootstrap_all_symbols()

    missing_dates = WatermarkManager.get_missing_weekdays(
        last_watermark, date.today()
    )
    if not missing_dates:
      console.log(
          f"[green]✓ PSX daily data is up to date (Last synced:"
          f" {last_watermark}).[/green]"
      )
      return 0

    console.log(
        f"[cyan]Syncing PSX daily data for {len(missing_dates)} missing dates:"
        f" {missing_dates}[/cyan]"
    )
    total_records = 0

    async with httpx.AsyncClient(
        headers=self.headers, timeout=45.0, follow_redirects=True
    ) as client:
      for sync_date in missing_dates:
        console.log(f"Processing PSX date: [bold]{sync_date}[/bold]...")
        records = await self.fetch_all_stocks_by_date(client, sync_date)

        if records:
          to_insert = [
              (
                  r["symbol"],
                  r["date"],
                  r.get("open"),
                  r.get("high"),
                  r.get("low"),
                  r.get("close"),
                  int(r["volume"]) if r.get("volume") is not None else None,
              )
              for r in records
          ]

          await db.executemany(
              """
                        INSERT INTO stocks.stockmarketdata (
                            symbol, date, open, high, low, close, volume
                        ) VALUES ($1, $2, $3, $4, $5, $6, $7)
                        ON CONFLICT (exchangecode, symbol, date) DO NOTHING;
                    """,
              to_insert,
          )
          total_records += len(to_insert)
          console.log(
              f"  [green]✓ Inserted {len(to_insert)} records for"
              f" {sync_date}[/green]"
          )

        await WatermarkManager.update_psx_market_watermark(sync_date)
        await self._polite_delay(settings.PSX_SCRAPE_DELAY_SECONDS)

    console.log(
        f"[bold green]✓ PSX Daily Sync Complete. Total records inserted:"
        f" {total_records}[/bold green]"
    )
    return total_records
