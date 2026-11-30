#!/usr/bin/env bash
set -Eeuo pipefail
cd "$(dirname "$0")/.."
python scripts/validate_env.py
python -m compileall -q app
ruff check app tests scripts
ruff format --check app tests scripts
mypy app
for suite in unit integration security billing ai; do
  python -m pytest "tests/$suite" -v --strict-markers
done
docker compose config --quiet
docker compose build
docker compose up -d --wait
python scripts/smoke_test.py
python -m pytest tests/e2e -v --strict-markers
