import asyncpg
from typing import Optional, List, Dict, Any, Sequence
from contextlib import asynccontextmanager
from .config import settings


class DatabaseManager:
  """Async PostgreSQL database manager using asyncpg connection pool."""

  def __init__(self):
    self._pool: Optional[asyncpg.Pool] = None

  async def connect(self):
    if not self._pool:
      self._pool = await asyncpg.create_pool(
          dsn=settings.DATABASE_URL, min_size=2, max_size=10
      )

  async def disconnect(self):
    if self._pool:
      await self._pool.close()
      self._pool = None

  @asynccontextmanager
  async def acquire(self):
    if not self._pool:
      await self.connect()
    async with self._pool.acquire() as conn:
      yield conn

  async def execute(self, query: str, *args):
    async with self.acquire() as conn:
      return await conn.execute(query, *args)

  async def fetch(self, query: str, *args) -> List[asyncpg.Record]:
    async with self.acquire() as conn:
      return await conn.fetch(query, *args)

  async def fetchrow(self, query: str, *args) -> Optional[asyncpg.Record]:
    async with self.acquire() as conn:
      return await conn.fetchrow(query, *args)

  async def fetchval(self, query: str, *args) -> Any:
    async with self.acquire() as conn:
      return await conn.fetchval(query, *args)

  async def executemany(self, query: str, args: Sequence[Sequence[Any]]):
    if not args:
      return
    async with self.acquire() as conn:
      return await conn.executemany(query, args)


db = DatabaseManager()
