import asyncio
import io
import random
import zipfile
from datetime import datetime, date, timedelta
from typing import List, Dict, Any, Tuple
import httpx
from rich.console import Console

from ..core.config import settings
from ..core.database import db
from ..core.watermark import WatermarkManager

console = Console(highlight=False, legacy_windows=False)

PSX_MKT_SUMMARY_URL = "https://dps.psx.com.pk/download/mkt_summary/{date_str}.Z"


class PsxHarvester:
  """Asynchronous market data harvester for Pakistan Stock Exchange (PSX DPS).

  Uses PSX's official daily market summary archive (mkt_summary/YYYY-MM-DD.Z)
  to ingest all listed symbols and real EOD OHLCV data.
  """

  def __init__(self):
    self.headers = {
        "User-Agent": (
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36"
            " (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36"
        ),
    }

  async def _polite_delay(self, base_delay: float):
    jitter = random.uniform(0.1, 0.35)
    await asyncio.sleep(base_delay + jitter)

  def _parse_mkt_summary_zip(
      self, content: bytes, sync_date: date
  ) -> Tuple[List[Dict[str, Any]], List[Dict[str, Any]]]:
    """Parses pipe-delimited PSX mkt_summary .Z archive into symbols and OHLCV records."""
    symbols: Dict[str, Dict[str, Any]] = {}
    records: List[Dict[str, Any]] = []

    with zipfile.ZipFile(io.BytesIO(content)) as zf:
      for name in zf.namelist():
        raw_text = zf.read(name).decode("utf-8", errors="ignore")
        for line in raw_text.splitlines():
          parts = line.strip().split("|")
          if len(parts) < 9:
            continue
          sym = parts[1].strip()
          sector_code = parts[2].strip()
          company_name = parts[3].strip()
          if not sym or not company_name:
            continue

          try:
            open_p = float(parts[4])
            high_p = float(parts[5])
            low_p = float(parts[6])
            close_p = float(parts[7])
            vol = int(float(parts[8])) if parts[8] else 0
          except ValueError:
            continue

          is_etf = 1 if sym.endswith("ETF") else 0
          symbols[sym] = {
              "symbol": sym,
              "name": company_name,
              "sectorName": sector_code,
              "isEtf": is_etf,
          }
          records.append({
              "symbol": sym,
              "date": sync_date,
              "open": open_p,
              "high": high_p,
              "low": low_p,
              "close": close_p,
              "volume": vol,
          })

    return list(symbols.values()), records

  async def fetch_day_summary(
      self, client: httpx.AsyncClient, sync_date: date
  ) -> Tuple[List[Dict[str, Any]], List[Dict[str, Any]]]:
    url = PSX_MKT_SUMMARY_URL.format(date_str=sync_date.strftime("%Y-%m-%d"))
    for attempt in range(settings.MAX_RETRIES):
      try:
        resp = await client.get(url, timeout=30.0)
        if resp.status_code == 200 and len(resp.content) > 100:
          return self._parse_mkt_summary_zip(resp.content, sync_date)
        if resp.status_code == 404:
          # Market holiday or weekend
          return [], []
        if resp.status_code in (429, 503):
          wait_time = (settings.RETRY_BACKOFF_FACTOR**attempt) * 2
          await asyncio.sleep(wait_time)
      except Exception as e:
        if attempt == settings.MAX_RETRIES - 1:
          console.log(f"[dim]Failed {sync_date}: {e}[/dim]")
          return [], []
        await asyncio.sleep(settings.RETRY_BACKOFF_FACTOR**attempt)
    return [], []

  async def bootstrap_all_symbols(self) -> int:
    """Backfills the last 30 days of official PSX mkt_summary files."""
    start_date = date.today() - timedelta(days=30)
    await WatermarkManager.update_psx_market_watermark(start_date)
    return await self.sync_daily()

  async def sync_daily(self) -> int:
    """Incremental EOD sync using PSX official mkt_summary/YYYY-MM-DD.Z files."""
    last_watermark = await WatermarkManager.get_psx_market_watermark()
    if not last_watermark:
      return await self.bootstrap_all_symbols()

    missing_dates = WatermarkManager.get_missing_weekdays(
        last_watermark, date.today()
    )
    if not missing_dates:
      console.log(
          f"[green]✓ PSX daily data is up to date (Last synced: {last_watermark}).[/green]"
      )
      return 0

    console.log(
        f"[cyan]Syncing official PSX EOD summaries for {len(missing_dates)} dates...[/cyan]"
    )
    total_records = 0

    async with httpx.AsyncClient(
        headers=self.headers, timeout=45.0, follow_redirects=True
    ) as client:
      for sync_date in missing_dates:
        symbols, records = await self.fetch_day_summary(client, sync_date)
        if symbols:
          await db.executemany(
              """
              INSERT INTO stocks.stockmarketsymbols (
                  exchangecode, symbol, name, sectorname, isetf
              ) VALUES ('PSX', $1, $2, $3, $4)
              ON CONFLICT (exchangecode, symbol) DO NOTHING;
              """,
              [
                  (s["symbol"], s["name"], s["sectorName"], s["isEtf"])
                  for s in symbols
              ],
          )

        if records:
          await db.executemany(
              """
              INSERT INTO stocks.stockmarketdata (
                  exchangecode, symbol, date, open, high, low, close, volume
              ) VALUES ('PSX', $1, $2, $3, $4, $5, $6, $7)
              ON CONFLICT (exchangecode, symbol, date) DO NOTHING;
              """,
              [
                  (
                      r["symbol"],
                      r["date"],
                      r["open"],
                      r["high"],
                      r["low"],
                      r["close"],
                      r["volume"],
                  )
                  for r in records
              ],
          )
          total_records += len(records)
          console.log(
              f"  [green]✓ {sync_date}: {len(records)} real PSX prices synced[/green]"
          )
        else:
          console.log(f"  [dim]- {sync_date}: market closed / no summary file[/dim]")

        await WatermarkManager.update_psx_market_watermark(sync_date)
        await self._polite_delay(settings.PSX_SCRAPE_DELAY_SECONDS)

    console.log(
        f"[bold green]✓ PSX Sync Complete. Total real records inserted: {total_records}[/bold green]"
    )
    return total_records
