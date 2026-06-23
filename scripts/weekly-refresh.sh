#!/usr/bin/env bash
# Weekly autonomous refresh for the AI-for-Science-in-India map.
#
#   1. validate-submissions — fact-check & apply any pending public "report"
#      submissions (corrections / new orgs / new investors) FIRST, so freshly
#      added records are part of the known set before discovery runs.
#   2. update-data --discover — find new orgs/investors (startup-biased) that
#      clear the evidence bar.
#   3. update-data --reeval   — re-score the least-recently-checked orgs and
#      drop any that no longer hold up.
#
# Runs against the local ChatGPT/Codex proxy ($0, web search) via .env.
# Wired to cron by scripts/install-cron.sh. All output is appended to
# logs/weekly-refresh.log.
set -uo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT" || exit 1

mkdir -p logs
LOG="$ROOT/logs/weekly-refresh.log"

# Keep PATH sane under cron (node may live in a version-manager dir).
export PATH="/usr/local/bin:/usr/bin:/bin:$PATH"
command -v node >/dev/null 2>&1 || { echo "$(date -Is) FATAL: node not on PATH" >>"$LOG"; exit 1; }

stamp() { echo "[$(date -Is)] $*" >>"$LOG"; }

stamp "===== weekly refresh start ====="

stamp "--- validate-submissions ---"
npm run --silent validate-submissions >>"$LOG" 2>&1
stamp "validate-submissions exit=$?"

stamp "--- discover (startup-biased) + reevaluate (stale first) ---"
npm run --silent update-data -- --discover 6 --reeval 8 >>"$LOG" 2>&1
stamp "update-data exit=$?"

stamp "===== weekly refresh done ====="

# Trim the log to the last 2000 lines so it never grows unbounded.
tail -n 2000 "$LOG" > "$LOG.tmp" 2>/dev/null && mv "$LOG.tmp" "$LOG"
