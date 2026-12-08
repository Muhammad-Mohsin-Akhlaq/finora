#!/usr/bin/env python3
"""OmniVest Ingestion Engine Entrypoint."""

import sys
from pathlib import Path

# Ensure src parent directory is in sys.path
SRC_DIR = Path(__file__).resolve().parent
PROJECT_DIR = SRC_DIR.parent

if str(PROJECT_DIR) not in sys.path:
  sys.path.insert(0, str(PROJECT_DIR))
if str(SRC_DIR) not in sys.path:
  sys.path.insert(0, str(SRC_DIR))

try:
  from src.cli import app
except ImportError:
  from cli import app

if __name__ == "__main__":
  app()
