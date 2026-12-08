from datetime import date, datetime, timedelta
from typing import Optional, List
import pandas as pd
from .database import db


class WatermarkManager:
  """Manages incremental synchronization watermarks for PSX and MUFAP."""

  @staticmethod
  async def get_psx_market_watermark() -> Optional[date]:
    """Returns the last successfully processed market date for PSX."""
    val = await db.fetchval("""
            SELECT lastupdated FROM stocks.stockmarketwatermark
            ORDER BY lastupdated DESC LIMIT 1;
        """)
    if isinstance(val, datetime):
      return val.date()
    return val

  @staticmethod
  async def update_psx_market_watermark(sync_date: date):
    """Updates the global PSX market watermark."""
    await db.execute(
        """
            INSERT INTO stocks.stockmarketwatermark (lastupdated)
            VALUES ($1);
        """,
        sync_date,
    )

  @staticmethod
  async def update_psx_symbol_watermark(symbol: str, last_updated: datetime):
    """Updates watermark for a specific PSX ticker."""
    await db.execute(
        """
            INSERT INTO stocks.stockmarketsymbolwatermark (symbol, lastupdated)
            VALUES ($1, $2);
        """,
        symbol,
        last_updated,
    )

  @staticmethod
  async def get_fund_watermark(
      mufap_amc_id: str, mufap_fund_id: str
  ) -> Optional[datetime]:
    """Returns the last synced timestamp for a mutual fund."""
    return await db.fetchval(
        """
            SELECT lastupdated FROM mutualfunds.fundwatermark
            WHERE mufapamcid = $1 AND mufapfundid = $2
            ORDER BY lastupdated DESC LIMIT 1;
        """,
        mufap_amc_id,
        mufap_fund_id,
    )

  @staticmethod
  async def update_fund_watermark(
      mufap_amc_id: str, mufap_fund_id: str, last_updated: datetime
  ):
    """Updates the watermark for a specific mutual fund."""
    await db.execute(
        """
            INSERT INTO mutualfunds.fundwatermark (mufapamcid, mufapfundid, lastupdated)
            VALUES ($1, $2, $3);
        """,
        mufap_amc_id,
        mufap_fund_id,
        last_updated,
    )

  @staticmethod
  def get_missing_weekdays(
      start_date: date, end_date: Optional[date] = None
  ) -> List[date]:
    """Returns all weekday dates between start_date + 1 and end_date (inclusive), excluding Sat/Sun."""
    if end_date is None:
      end_date = date.today()

    if start_date >= end_date:
      return []

    date_range = pd.date_range(
        start=start_date + timedelta(days=1), end=end_date, freq="D"
    )
    weekdays = date_range[date_range.dayofweek < 5]  # Monday (0) to Friday (4)
    return [d.date() for d in weekdays]
