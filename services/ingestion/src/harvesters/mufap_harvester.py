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


class MufapHarvester:
  """Asynchronous market data harvester for Mutual Funds Association of Pakistan (MUFAP).

  Engineered with polite rate-limiting, jitter, retry backoff, and watermark
  checkpoints.
  """

  def __init__(self):
    self.headers = {
        "User-Agent": (
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36"
            " (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36"
        ),
        "Accept": "application/json, text/html, */*",
        "Accept-Language": "en-US,en;q=0.9",
    }

  async def _polite_delay(self, base_delay: float):
    """Adds a small randomized jitter to avoid burst detection."""
    jitter = random.uniform(0.1, 0.4)
    await asyncio.sleep(base_delay + jitter)

  async def fetch_amc_list(self) -> List[Dict[str, Any]]:
    """Fetches all Asset Management Companies from MUFAP with retry backoff."""
    for attempt in range(settings.MAX_RETRIES):
      try:
        async with httpx.AsyncClient(
            headers=self.headers, timeout=30.0, follow_redirects=True
        ) as client:
          response = await client.post(
              settings.MUFAP_AMC_LIST_URL,
              headers={"content-length": "0"},
              timeout=30.0,
          )
          if response.status_code == 200:
            data = response.json()
            return data.get("data", [])
          if response.status_code in (429, 503):
            wait_time = (settings.RETRY_BACKOFF_FACTOR**attempt) * 2
            console.log(
                f"[yellow]MUFAP rate limit ({response.status_code}). Backing off"
                f" for {wait_time:.1f}s...[/yellow]"
            )
            await asyncio.sleep(wait_time)
      except Exception as e:
        if attempt == settings.MAX_RETRIES - 1:
          console.log(f"[red]Failed to fetch MUFAP AMC list: {e}[/red]")
          raise
        await asyncio.sleep(settings.RETRY_BACKOFF_FACTOR**attempt)
    return []

  async def sync_amcs(self) -> int:
    """Step 1 in Sequence: Syncs AMC directory into mutualfunds.amc."""
    console.log(
        "[bold cyan]Step 1/3: Fetching MUFAP AMC directory...[/bold cyan]"
    )
    amc_list = await self.fetch_amc_list()
    if not amc_list:
      return 0

    existing_rows = await db.fetch("SELECT mufapamcid FROM mutualfunds.amc;")
    existing_amc_ids = {r["mufapamcid"] for r in existing_rows}

    to_insert = []
    for item in amc_list:
      mufap_id = str(item.get("AMCId"))
      if mufap_id in existing_amc_ids:
        continue
      name = item.get("AMC_Desc", "").strip()
      to_insert.append((name, mufap_id))

    if to_insert:
      await db.executemany(
          """
                INSERT INTO mutualfunds.amc (name, mufapamcid)
                VALUES ($1, $2)
                ON CONFLICT (mufapamcid) DO NOTHING;
            """,
          to_insert,
      )
      console.log(
          f"[green]✓ Successfully synced {len(to_insert)} new AMCs.[/green]"
      )
      return len(to_insert)

    console.log(
        "[dim]MUFAP AMC directory is up to date ("
        f"{len(existing_amc_ids)} AMCs total).[/dim]"
    )
    return 0

  async def fetch_funds_for_amc(
      self, client: httpx.AsyncClient, amc_id: str
  ) -> List[Dict[str, Any]]:
    """Fetches all funds for a specific AMC with retry backoff."""
    payload = {"AMCId": amc_id}
    for attempt in range(settings.MAX_RETRIES):
      try:
        response = await client.post(
            settings.MUFAP_AMC_FUNDS_URL,
            json=payload,
            headers={"content-type": "application/json"},
            timeout=30.0,
        )
        if response.status_code == 200:
          data = response.json()
          return data.get("data", [])
        if response.status_code in (429, 503):
          wait_time = (settings.RETRY_BACKOFF_FACTOR**attempt) * 2
          await asyncio.sleep(wait_time)
      except Exception:
        if attempt == settings.MAX_RETRIES - 1:
          return []
        await asyncio.sleep(settings.RETRY_BACKOFF_FACTOR**attempt)
    return []

  async def sync_funds(self) -> int:
    """Step 2 in Sequence: Syncs funds catalog for all active AMCs."""
    await self.sync_amcs()
    console.log(
        "[bold cyan]Step 2/3: Syncing funds catalog for all AMCs...[/bold cyan]"
    )

    amc_rows = await db.fetch(
        "SELECT mufapamcid, name FROM mutualfunds.amc WHERE isactive = 1 ORDER"
        " BY name ASC;"
    )
    existing_funds_rows = await db.fetch(
        "SELECT mufapfundid, mufapamcid FROM mutualfunds.fund;"
    )
    existing_fund_keys = {
        (r["mufapfundid"], r["mufapamcid"]) for r in existing_funds_rows
    }

    total_new_funds = 0

    async with httpx.AsyncClient(
        headers=self.headers, timeout=30.0, follow_redirects=True
    ) as client:
      for amc in amc_rows:
        amc_id = amc["mufapamcid"]
        funds = await self.fetch_funds_for_amc(client, amc_id)

        to_insert = []
        for f in funds:
          fund_id = str(f.get("FundID"))
          if (fund_id, amc_id) in existing_fund_keys:
            continue

          name = (f.get("Fund_Desc") or "").strip()
          category = (f.get("Cat_Desc") or "").strip()
          pricing = (f.get("PricingMechanism") or "").strip()

          to_insert.append((name, fund_id, amc_id, pricing, category))

        if to_insert:
          await db.executemany(
              """
                        INSERT INTO mutualfunds.fund (
                            name, mufapfundid, mufapamcid, pricingmechanism, category
                        ) VALUES ($1, $2, $3, $4, $5);
                    """,
              to_insert,
          )
          total_new_funds += len(to_insert)

        await self._polite_delay(settings.MUFAP_SCRAPE_DELAY_SECONDS)

    console.log(
        f"[green]✓ Fund catalog sync complete. Added {total_new_funds} new"
        f" funds ({len(existing_fund_keys) + total_new_funds} total).[/green]"
    )
    return total_new_funds

  def _parse_nav_table(self, html_text: str) -> List[Dict[str, Any]]:
    """Parses MUFAP daily stats NAV HTML table."""
    soup = BeautifulSoup(html_text, "html.parser")
    rows = soup.select("tr")
    header_keys = [
        "Sector",
        "AMC",
        "Fund",
        "Category",
        "Inception Date",
        "offer",
        "repurchase",
        "nav",
        "validitydate",
        "frontendload",
        "backendload",
        "contingent",
        "market",
        "trustee",
    ]

    records = []
    for row in rows:
      cols = [td.get_text(strip=True) for td in row.select("td")]
      if not cols or len(cols) < len(header_keys):
        continue

      parsed = {}
      try:
        parsed["offer"] = (
            float(cols[5].replace(",", "")) if cols[5] else None
        )
        parsed["repurchase"] = (
            float(cols[6].replace(",", "")) if cols[6] else None
        )
        parsed["nav"] = float(cols[7].replace(",", ""))
        parsed["validitydate"] = datetime.strptime(
            cols[8], "%b %d, %Y"
        ).date()
        parsed["frontendload"] = (
            float(cols[9].replace(",", "")) if cols[9] else 0.0
        )
        parsed["backendload"] = (
            float(cols[10].replace(",", "")) if cols[10] else 0.0
        )
        parsed["contingent"] = (
            float(cols[11].replace(",", "")) if cols[11] else 0.0
        )
        parsed["market"] = (
            float(cols[12].replace(",", "")) if cols[12] else None
        )
        parsed["trustee"] = cols[13] if len(cols) > 13 else None
        records.append(parsed)
      except Exception:
        continue

    return records

  async def fetch_fund_nav_history(
      self,
      client: httpx.AsyncClient,
      amc_id: str,
      fund_id: str,
      start_date: date,
      end_date: date,
  ) -> List[Dict[str, Any]]:
    """Fetches daily NAV records for a fund over a date range with retry backoff."""
    payload = {
        "tab": "3",
        "AMCId": amc_id,
        "fundId": fund_id,
        "datefrom": str(start_date),
        "datetill": str(end_date),
    }
    for attempt in range(settings.MAX_RETRIES):
      try:
        response = await client.post(
            settings.MUFAP_DAILY_STATS_URL, data=payload, timeout=35.0
        )
        if response.status_code == 200:
          return self._parse_nav_table(response.text)
        if response.status_code in (429, 503):
          wait_time = (settings.RETRY_BACKOFF_FACTOR**attempt) * 2
          await asyncio.sleep(wait_time)
      except Exception:
        if attempt == settings.MAX_RETRIES - 1:
          return []
        await asyncio.sleep(settings.RETRY_BACKOFF_FACTOR**attempt)
    return []

  async def bootstrap_all_funds(
      self, default_start_years_back: int = 5
  ) -> int:
    """Step 3 in Sequence: Safe initial bootstrap of historical NAVs for all funds."""
    await self.sync_funds()

    funds_rows = await db.fetch(
        "SELECT fundid, mufapfundid, mufapamcid, name FROM mutualfunds.fund"
        " WHERE isactive = 1 ORDER BY name ASC;"
    )
    console.log(
        f"[bold cyan]Step 3/3: Bootstrapping NAV history for {len(funds_rows)}"
        " mutual funds...[/bold cyan]"
    )
    console.log(
        f"[dim]Using polite delay of {settings.BOOTSTRAP_DELAY_SECONDS}s +"
        " jitter between requests to prevent blocking.[/dim]"
    )

    today = date.today()
    default_start = today - timedelta(days=default_start_years_back * 365)
    total_nav_records = 0
    today_dt = datetime.combine(today, datetime.min.time())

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
            "[cyan]Backfilling Mutual Funds...", total=len(funds_rows)
        )

        for f in funds_rows:
          amc_id = f["mufapamcid"]
          fund_id = f["mufapfundid"]
          fund_name = f["name"]

          last_watermark = await WatermarkManager.get_fund_watermark(
              amc_id, fund_id
          )
          start_date = (
              last_watermark.date() + timedelta(days=1)
              if last_watermark
              else default_start
          )

          if start_date >= today:
            progress.advance(task)
            continue

          progress.update(
              task,
              description=(
                  f"[cyan]Fetching [bold]{fund_name[:35]}[/bold] ({start_date}"
                  f" to {today})"
              ),
          )
          records = await self.fetch_fund_nav_history(
              client, amc_id, fund_id, start_date, today
          )

          if records:
            to_insert = [
                (
                    fund_id,
                    amc_id,
                    r.get("offer"),
                    r.get("repurchase"),
                    r["nav"],
                    r["validitydate"],
                    r.get("frontendload", 0),
                    r.get("backendload", 0),
                    r.get("contingent", 0),
                    r.get("market"),
                    r.get("trustee"),
                )
                for r in records
            ]

            await db.executemany(
                """
                            INSERT INTO mutualfunds.fundnav (
                                mufapfundid, mufapamcid, offer, repurchase, nav,
                                validitydate, frontendload, backendload, contingent,
                                mareket, trustee
                            ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11);
                        """,
                to_insert,
            )

            latest_date = max(r["validitydate"] for r in records)
            await WatermarkManager.update_fund_watermark(
                amc_id,
                fund_id,
                datetime.combine(latest_date, datetime.min.time()),
            )
            total_nav_records += len(to_insert)
          else:
            # Checkpoint as checked so it can resume efficiently
            await WatermarkManager.update_fund_watermark(
                amc_id, fund_id, today_dt
            )

          progress.advance(task)
          await self._polite_delay(settings.BOOTSTRAP_DELAY_SECONDS)

    console.log(
        f"[bold green]✓ MUFAP Bootstrap Complete. Total NAV records inserted:"
        f" {total_nav_records}[/bold green]"
    )
    return total_nav_records

  async def sync_daily(self) -> int:
    """Incremental NAV sync for recent days."""
    return await self.bootstrap_all_funds(default_start_years_back=0)
