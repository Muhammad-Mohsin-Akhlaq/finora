import asyncio
import sys
import typer
from rich.console import Console
from rich.table import Table

# Ensure UTF-8 output encoding on Windows
if sys.platform == "win32":
  try:
    sys.stdout.reconfigure(encoding="utf-8")
    sys.stderr.reconfigure(encoding="utf-8")
  except Exception:
    pass

from .core.database import db
from .core.config import settings
from .harvesters.psx_harvester import PsxHarvester
from .harvesters.mufap_harvester import MufapHarvester
from .harvesters.market_extras_harvester import MarketExtrasHarvester

app = typer.Typer(
    help="OmniVest Data Ingestion & Market Harvester Engine",
    add_completion=False,
)
console = Console(highlight=False, legacy_windows=False)


@app.command()
def bootstrap(
    market: str = typer.Option(
        "all",
        "--market",
        "-m",
        help="Market to bootstrap: 'all', 'psx', or 'mufap'",
    ),
    delay: float = typer.Option(
        None,
        "--delay",
        "-d",
        help="Override scrape delay in seconds between requests",
    ),
):
  """Run the safe, ordered initial bootstrap for PSX and MUFAP market data.

  This command executes the exact sequence:
  1. PSX: Fetches symbols catalog -> Fetches historical OHLCV per ticker with polite rate limiting & watermark checkpoints.
  2. MUFAP: Fetches AMC directory -> Fetches Fund catalogs per AMC -> Fetches historical NAV time-series.

  Resumable: If interrupted (Ctrl+C), re-running this command automatically skips completed symbols/funds.
  """
  if delay is not None:
    settings.BOOTSTRAP_DELAY_SECONDS = delay

  async def _run():
    await db.connect()
    try:
      console.rule("[bold green]OmniVest Private Data Bootstrap[/bold green]")
      console.print(
          "[dim]Cloning market data directly from public endpoints into your"
          " local PostgreSQL instance.[/dim]\n"
      )

      if market.lower() in ("all", "psx"):
        console.rule("[bold cyan]Phase 1: PSX Equities Bootstrap[/bold cyan]")
        psx = PsxHarvester()
        await psx.bootstrap_all_symbols()

      if market.lower() in ("all", "mufap"):
        console.rule(
            "[bold cyan]Phase 2: MUFAP Mutual Funds Bootstrap[/bold cyan]"
        )
        mufap = MufapHarvester()
        await mufap.bootstrap_all_funds()

      console.rule(
          "[bold green]✓ Bootstrap Completed Successfully[/bold green]"
      )
    finally:
      await db.disconnect()

  asyncio.run(_run())


@app.command()
def sync(
    market: str = typer.Option(
        "all",
        "--market",
        "-m",
        help="Market to sync: 'all', 'psx', or 'mufap'",
    ),
):
  """Run fast incremental daily EOD sync for missing dates up to today."""

  async def _run():
    await db.connect()
    try:
      if market.lower() in ("all", "psx"):
        console.rule("[bold cyan]Syncing PSX Market Daily Data[/bold cyan]")
        psx = PsxHarvester()
        await psx.sync_daily()
        extras = MarketExtrasHarvester()
        await extras.sync_fx_rates()
        await extras.compute_all_scan_scores()

      if market.lower() in ("all", "mufap"):
        console.rule("[bold cyan]Syncing MUFAP Mutual Funds Daily NAVs[/bold cyan]")
        mufap = MufapHarvester()
        await mufap.sync_daily()
    finally:
      await db.disconnect()

  asyncio.run(_run())


@app.command()
def status():
  """Display current market data synchronization status and checkpoints."""

  async def _run():
    await db.connect()
    try:
      psx_symbols_count = await db.fetchval(
          "SELECT COUNT(*) FROM stocks.stockmarketsymbols WHERE isactive = 1;"
      )
      psx_synced_symbols = await db.fetchval(
          "SELECT COUNT(DISTINCT symbol) FROM"
          " stocks.stockmarketsymbolwatermark;"
      )
      psx_data_count = await db.fetchval(
          "SELECT COUNT(*) FROM stocks.stockmarketdata;"
      )
      last_psx_date = await db.fetchval(
          "SELECT MAX(date) FROM stocks.stockmarketdata;"
      )

      mufap_amc_count = await db.fetchval(
          "SELECT COUNT(*) FROM mutualfunds.amc WHERE isactive = 1;"
      )
      mufap_fund_count = await db.fetchval(
          "SELECT COUNT(*) FROM mutualfunds.fund WHERE isactive = 1;"
      )
      mufap_synced_funds = await db.fetchval(
          "SELECT COUNT(DISTINCT (mufapamcid, mufapfundid)) FROM"
          " mutualfunds.fundwatermark;"
      )
      mufap_nav_count = await db.fetchval(
          "SELECT COUNT(*) FROM mutualfunds.fundnav;"
      )
      last_nav_date = await db.fetchval(
          "SELECT MAX(validitydate) FROM mutualfunds.fundnav;"
      )

      table = Table(
          title="OmniVest Local Market Intelligence Status", show_header=True
      )
      table.add_column("Market / Domain", style="cyan", no_wrap=True)
      table.add_column("Catalog / Directory", style="magenta")
      table.add_column("Backfilled / Synced", style="blue")
      table.add_column("Total Data Points", style="green")
      table.add_column("Latest Timestamp", style="yellow")

      table.add_row(
          "PSX Equities",
          f"{psx_symbols_count or 0} Symbols",
          f"{psx_synced_symbols or 0} / {psx_symbols_count or 0} Tickers",
          f"{psx_data_count or 0:,} OHLCV Bars",
          str(last_psx_date) if last_psx_date else "None",
      )
      table.add_row(
          "MUFAP Mutual Funds",
          f"{mufap_fund_count or 0} Funds ({mufap_amc_count or 0} AMCs)",
          f"{mufap_synced_funds or 0} / {mufap_fund_count or 0} Funds",
          f"{mufap_nav_count or 0:,} NAV Records",
          str(last_nav_date) if last_nav_date else "None",
      )

      console.print(table)
    finally:
      await db.disconnect()

  asyncio.run(_run())


if __name__ == "__main__":
  app()
