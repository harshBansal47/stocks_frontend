#!/bin/bash
# Build the frontend in place.
#
# This server serves /opt/TradingProjectCombined/stocks_frontend/build directly
# through nginx, so there is no separate copy/upload/decompress step.
#
# Usage:
#   ./deploy.sh           # build the current checkout
#   ./deploy.sh --pull    # git pull --ff-only first, then build

set -euo pipefail

cd "$(dirname "$0")"

if [[ "${1:-}" == "--pull" ]]; then
  echo "Pulling latest changes..."
  git pull --ff-only
fi

echo "Building frontend..."
CI=false npm run build

echo
echo "Build complete: $(pwd)/build"
echo "Nginx serves this directory directly; no reload is required."
