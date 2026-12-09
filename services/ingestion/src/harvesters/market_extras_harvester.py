from datetime import date
import math
import httpx
from rich.console import Console

from ..core.database import db

console = Console(highlight=False, legacy_windows=False)


class MarketExtrasHarvester:
  """Ingests free FX rates (USD/AED/GBP -> PKR) and computes live SCAN scores
  across all active PSX equities from their real OHLCV price history.
  """

  async def sync_fx_rates(self) -> int:
    url = "https://open.er-api.com/v6/latest/USD"
    try:
      async with httpx.AsyncClient(timeout=20.0) as client:
        resp = await client.get(url)
        if resp.status_code != 200:
          console.log(f"[yellow]FX API returned {resp.status_code}[/yellow]")
          return 0
        data = resp.json()
        rates = data.get("rates", {})
        pkr = rates.get("PKR")
        if not pkr:
          return 0

        today = date.today()
        pairs = [("USD", "PKR", float(pkr))]
        for cur in ("AED", "GBP", "EUR", "SAR"):
          val = rates.get(cur)
          if val and float(val) > 0:
            pairs.append((cur, "PKR", float(pkr) / float(val)))

        await db.executemany(
            """
            INSERT INTO common.fx_rates (basecurrency, quotecurrency, ratedate, rate, source)
            VALUES ($1, $2, $3, $4, 'OPEN_ER_API')
            ON CONFLICT (basecurrency, quotecurrency, ratedate)
            DO UPDATE SET rate = EXCLUDED.rate;
            """,
            [(b, q, today, round(r, 6)) for b, q, r in pairs],
        )
        console.log(f"[green]✓ Synced {len(pairs)} live FX rates (USD/PKR={pkr})[/green]")
        return len(pairs)
    except Exception as e:
      console.log(f"[yellow]FX sync skipped: {e}[/yellow]")
      return 0

  async def compute_all_scan_scores(self) -> int:
    """Computes technical + fundamental SCAN scores for all PSX symbols with EOD history."""
    symbols = await db.fetch(
        """
        SELECT s.stockmarketsymbolsid, s.symbol, f.peratio, f.pbratio, f.roepercent,
               f.debttoequity, f.dividendyieldpercent, f.revenuegrowthyoypercent,
               f.profitgrowthyoypercent
        FROM stocks.stockmarketsymbols s
        LEFT JOIN stocks.stock_fundamentals f
          ON f.stockmarketsymbolsid = s.stockmarketsymbolsid
        WHERE s.exchangecode = 'PSX' AND s.isactive = 1;
        """
    )

    updated = 0
    batch = []

    for row in symbols:
      sym_id = row["stockmarketsymbolsid"]
      sym = row["symbol"]
      bars = await db.fetch(
          """
          SELECT close, volume FROM stocks.stockmarketdata
          WHERE exchangecode = 'PSX' AND symbol = $1
          ORDER BY date DESC LIMIT 60;
          """,
          sym,
      )
      if len(bars) < 3:
        continue

      closes = [float(b["close"]) for b in reversed(bars) if b["close"] is not None]
      vols = [float(b["volume"] or 0) for b in reversed(bars)]
      if len(closes) < 3 or closes[-1] <= 0:
        continue

      price = closes[-1]
      sma20 = sum(closes[-20:]) / min(len(closes), 20)
      sma50 = sum(closes[-50:]) / min(len(closes), 50)
      avg_vol = sum(vols[-20:]) / max(1, min(len(vols), 20))
      vol_ratio = (vols[-1] / avg_vol) if avg_vol > 0 else 1.0

      # Simple 14-day RSI
      gains, losses = [], []
      for i in range(1, min(len(closes), 15)):
        diff = closes[-i] - closes[-i - 1]
        if diff >= 0:
          gains.append(diff)
        else:
          losses.append(abs(diff))
      avg_g = sum(gains) / 14.0
      avg_l = sum(losses) / 14.0
      rsi = 100.0 - (100.0 / (1.0 + (avg_g / avg_l))) if avg_l > 0 else 65.0

      reasons = []
      val_score = 50
      if row["peratio"] is not None:
        pe = float(row["peratio"])
        if 0 < pe < 6:
          val_score += 35
          reasons.append(f"Deep value P/E of {pe:.1f}x")
        elif 0 < pe < 10:
          val_score += 20
          reasons.append(f"Attractive P/E of {pe:.1f}x")

      growth_score = 50
      if row["profitgrowthyoypercent"] is not None:
        pg = float(row["profitgrowthyoypercent"])
        if pg >= 25:
          growth_score += 35
          reasons.append(f"Strong earnings growth (+{pg:.1f}% YoY)")
        elif pg >= 10:
          growth_score += 15

      quality_score = 50
      if row["roepercent"] is not None:
        roe = float(row["roepercent"])
        if roe >= 20:
          quality_score += 35
          reasons.append(f"High ROE of {roe:.1f}%")
        elif roe >= 12:
          quality_score += 15

      income_score = 45
      if row["dividendyieldpercent"] is not None:
        dy = float(row["dividendyieldpercent"])
        if dy >= 10:
          income_score += 40
          reasons.append(f"High dividend yield of {dy:.1f}%")
        elif dy >= 6:
          income_score += 25

      mom_score = 50
      if price > sma20:
        mom_score += 18
        reasons.append("Trading above 20-day moving average")
      else:
        mom_score -= 10
      if price > sma50:
        mom_score += 12
      if 45 <= rsi <= 68:
        mom_score += 12
      elif rsi < 32:
        mom_score += 8
        reasons.append(f"Oversold RSI ({rsi:.0f})")
      if vol_ratio > 1.5 and vols[-1] > 10000:
        mom_score += 10
        reasons.append(f"Volume surge ({vol_ratio:.1f}x 20d avg)")

      clamp = lambda x: max(0, min(100, int(round(x))))
      v, g, q, inc, m = (
          clamp(val_score),
          clamp(growth_score),
          clamp(quality_score),
          clamp(income_score),
          clamp(mom_score),
      )
      comp = clamp(v * 0.25 + g * 0.20 + q * 0.20 + inc * 0.15 + m * 0.20)
      signal = (
          "STRONG_BUY"
          if comp >= 80
          else "ACCUMULATE"
          if comp >= 68
          else "HOLD"
          if comp >= 52
          else "WATCH"
          if comp >= 40
          else "CAUTIOUS"
      )
      risk = "LOW" if q >= 70 else ("MEDIUM" if q >= 45 else "HIGH")
      if not reasons:
        reasons.append("Tracked via live PSX EOD price action")

      import json
      batch.append((
          sym_id,
          comp,
          signal,
          risk,
          v,
          g,
          q,
          inc,
          m,
          json.dumps(reasons[:4]),
          round(sma20 * 0.96, 4),
          round(price * 1.08, 4),
      ))
      updated += 1

    if batch:
      await db.executemany(
          """
          INSERT INTO stocks.stock_scan_scores (
              stockmarketsymbolsid, compositescore, signal, risktier,
              valuescore, growthscore, qualityscore, incomescore, momentumscore,
              reasons, supportlevel, resistancelevel
          ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10::jsonb, $11, $12)
          ON CONFLICT (stockmarketsymbolsid) DO UPDATE SET
              compositescore = EXCLUDED.compositescore,
              signal = EXCLUDED.signal,
              risktier = EXCLUDED.risktier,
              valuescore = EXCLUDED.valuescore,
              growthscore = EXCLUDED.growthscore,
              qualityscore = EXCLUDED.qualityscore,
              incomescore = EXCLUDED.incomescore,
              momentumscore = EXCLUDED.momentumscore,
              reasons = EXCLUDED.reasons,
              supportlevel = EXCLUDED.supportlevel,
              resistancelevel = EXCLUDED.resistancelevel,
              scoredat = NOW();
          """,
          batch,
      )

    console.log(f"[bold green]✓ Computed SCAN scores for {updated} PSX equities[/bold green]")
    return updated
