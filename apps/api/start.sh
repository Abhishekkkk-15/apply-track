#!/usr/bin/env bash
set -euo pipefail

ROLE="${PROCESS_ROLE:-all}"
RUN_MIGRATIONS="${RUN_MIGRATIONS:-true}"
HOST="${HOST:-0.0.0.0}"
PORT="${PORT:-8000}"

if [ "$RUN_MIGRATIONS" = "true" ] && [ "$ROLE" != "worker" ]; then
  echo "[start.sh] Running database migrations..."
  uv run --no-sync alembic upgrade head
fi

if [ "$ROLE" = "web" ]; then
  echo "[start.sh] Starting FastAPI web server on ${HOST}:${PORT}..."
  exec uv run --no-sync uvicorn app.main:app --host "$HOST" --port "$PORT"
fi

if [ "$ROLE" = "worker" ]; then
  echo "[start.sh] Starting ARQ background worker..."
  exec uv run --no-sync arq app.workers.worker.WorkerSettings
fi

echo "[start.sh] Starting ARQ background worker + FastAPI web server on ${HOST}:${PORT}..."
uv run --no-sync arq app.workers.worker.WorkerSettings &
WORKER_PID=$!

uv run --no-sync uvicorn app.main:app --host "$HOST" --port "$PORT" &
WEB_PID=$!

cleanup() {
  echo "[start.sh] Shutting down processes..."
  kill -TERM "$WORKER_PID" "$WEB_PID" 2>/dev/null || true
  wait "$WORKER_PID" "$WEB_PID" 2>/dev/null || true
}
trap cleanup SIGTERM SIGINT

wait -n "$WORKER_PID" "$WEB_PID"
EXIT_CODE=$?
cleanup
exit "$EXIT_CODE"
