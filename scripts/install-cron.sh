#!/usr/bin/env bash
# Install (or refresh) the weekly cron entry that runs scripts/weekly-refresh.sh.
# Idempotent: re-running replaces the existing AI4SCI entry, never duplicates.
#
#   Schedule: Mondays 03:17 server time.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
RUNNER="$ROOT/scripts/weekly-refresh.sh"
TAG="# ai-for-science-in weekly refresh"
LINE="17 3 * * 1 $RUNNER $TAG"

chmod +x "$RUNNER"

# Preserve all other crontab lines, drop any prior AI4SCI entry, append ours.
( crontab -l 2>/dev/null | grep -vF "$TAG" || true; echo "$LINE" ) | crontab -

echo "Installed weekly cron:"
crontab -l | grep -F "$TAG"
