from pydantic_settings import BaseSettings, SettingsConfigDict
from pydantic import Field
import os
from pathlib import Path

# Resolve root .env path
ROOT_ENV_PATH = Path(__file__).resolve().parents[4] / ".env"
LOCAL_ENV_PATH = Path(__file__).resolve().parents[2] / ".env"

ENV_FILE = str(ROOT_ENV_PATH) if ROOT_ENV_PATH.exists() else str(LOCAL_ENV_PATH)


class IngestionSettings(BaseSettings):
  model_config = SettingsConfigDict(
      env_file=ENV_FILE, env_file_encoding="utf-8", extra="ignore"
  )

  DATABASE_URL: str = Field(
      default="postgresql://postgres:postgres@localhost:5432/omnivest"
  )
  INGESTION_SERVICE_PORT: int = Field(default=8000)
  INGESTION_LOG_LEVEL: str = Field(default="INFO")
  INGESTION_CONCURRENCY: int = Field(default=3)

  # Anti-Blocking & Rate-Limiting Delays (in seconds)
  PSX_SCRAPE_DELAY_SECONDS: float = Field(default=0.5)
  MUFAP_SCRAPE_DELAY_SECONDS: float = Field(default=0.5)
  BOOTSTRAP_DELAY_SECONDS: float = Field(default=0.8)
  MAX_RETRIES: int = Field(default=4)
  RETRY_BACKOFF_FACTOR: float = Field(default=1.5)

  # PSX Endpoints
  PSX_SYMBOLS_URL: str = "https://dps.psx.com.pk/symbols"
  PSX_HISTORICAL_URL: str = "https://dps.psx.com.pk/historical"

  # MUFAP Endpoints
  MUFAP_AMC_LIST_URL: str = "https://www.mufap.com.pk/AMC/GetAMCList"
  MUFAP_AMC_FUNDS_URL: str = (
      "https://www.mufap.com.pk/TopHolding/GetFundNameByAMC"
  )
  MUFAP_DAILY_STATS_URL: str = (
      "https://www.mufap.com.pk/Industry/IndustryStatDaily"
  )
  MUFAP_MONTHLY_STATS_URL: str = (
      "https://www.mufap.com.pk/Industry/IndustryStatMonthly"
  )


settings = IngestionSettings()
