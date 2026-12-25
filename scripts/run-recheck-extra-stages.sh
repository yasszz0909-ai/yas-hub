#!/usr/bin/env bash
set -u
cd /workspace/chats/9d4162ec2841bbd10ade0345
TOTAL=$(node -e 'console.log(require("./reports/anime-recheck/catalog-extra.json").length)')
MAX_STAGE=$(( 5 + (TOTAL + 999) / 1000 ))
for s in $(seq 6 "$MAX_STAGE"); do
  FROM=$(( (s - 6) * 1000 ))
  TO=$(( FROM + 1000 ))
  if [ "$TO" -gt "$TOTAL" ]; then TO="$TOTAL"; fi
  OUT="reports/anime-recheck/stage-${s}.json"
  LOG="reports/anime-recheck/stage-${s}.log"
  echo "=== STAGE ${s} start $(date -u +%FT%TZ) range=${FROM}..${TO} ==="
  node scripts/anime-recheck.mjs --from "$FROM" --to "$TO" --out "$OUT" --log "$LOG" --catalog reports/anime-recheck/catalog-extra.json --stage-base 5 --concurrency 32 --delay 0
  echo "=== STAGE ${s} exit=$? $(date -u +%FT%TZ) ==="
done
echo "=== ALL EXTRA STAGES DONE $(date -u +%FT%TZ) ==="
