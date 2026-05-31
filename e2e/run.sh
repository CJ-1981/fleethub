#!/bin/bash
set -euo pipefail

# ============================================================
# FleetHub E2E Test Runner
#
# Usage:
#   ./e2e/run.sh          — build + test (full workflow)
#   ./e2e/run.sh --fast   — skip build, just run tests
#   ./e2e/run.sh --ui     — open Playwright UI mode
#   ./e2e/run.sh --debug  — run with headed browser + debug
# ============================================================

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
PROJECT_ROOT="$(dirname "$SCRIPT_DIR")"
cd "$PROJECT_ROOT"

MODE="${1:-}"

# Colors
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
BLUE='\033[0;34m'
NC='\033[0m'

log() { echo -e "${BLUE}[e2e]${NC} $1"; }
ok()   { echo -e "${GREEN}[e2e]${NC} ✓ $1"; }
warn() { echo -e "${YELLOW}[e2e]${NC} ⚠ $1"; }
fail() { echo -e "${RED}[e2e]${NC} ✗ $1"; }

# ----------------------------------------------------------
# Step 0: Ensure DB exists
# ----------------------------------------------------------
ensure_db() {
  log "Ensuring database exists..."
  mkdir -p db
  if [ ! -f db/custom.db ]; then
    log "Database not found. Pushing Prisma schema..."
    npx prisma db push --force-reset 2>&1
    ok "Database created"
  fi
}

# ----------------------------------------------------------
# Step 1: Build (skip with --fast)
# ----------------------------------------------------------
build_app() {
  log "Building Next.js application..."
  npx next build 2>&1
  if [ $? -ne 0 ]; then
    fail "Build failed!"
    exit 1
  fi

  log "Copying assets to standalone..."
  cp -r .next/static .next/standalone/.next/static 2>/dev/null || true
  cp -r public .next/standalone/public 2>/dev/null || true
  cp -r db .next/standalone/db 2>/dev/null || true

  ok "Build complete"
}

# ----------------------------------------------------------
# Step 2: Run tests
# ----------------------------------------------------------
run_tests() {
  local extra_args=()

  if [ "$MODE" = "--ui" ]; then
    extra_args=(--ui)
    log "Starting Playwright in UI mode..."
  elif [ "$MODE" = "--debug" ]; then
    extra_args=(--debug --headed)
    log "Starting Playwright in debug mode..."
  else
    extra_args=(--reporter=list)
    log "Running E2E tests..."
  fi

  npx playwright test "${extra_args[@]}"
  local exit_code=$?

  if [ $exit_code -eq 0 ]; then
    ok "All tests passed!"
  else
    fail "Some tests failed (exit code: $exit_code)"
  fi

  return $exit_code
}

# ----------------------------------------------------------
# Main
# ----------------------------------------------------------
log "========================================="
log " FleetHub E2E Test Runner"
log " Mode: ${MODE:-full}"
log "========================================="
echo ""

ensure_db

if [ "$MODE" != "--fast" ] && [ "$MODE" != "--ui" ] && [ "$MODE" != "--debug" ]; then
  build_app
else
  warn "Skipping build (--fast mode)"
  # Still ensure standalone assets are up to date
  cp -r .next/static .next/standalone/.next/static 2>/dev/null || true
  cp -r public .next/standalone/public 2>/dev/null || true
  cp -r db .next/standalone/db 2>/dev/null || true
fi

echo ""
run_tests
exit $?
