#!/usr/bin/env bash
# Recheck penuh tahap 1-16 dengan concurrency rendah (4) agar sumber tidak timeout.
set -u
cd /workspace/chats/9d4162ec2841bbd10ade0345
CONC=${CONC:-4}
DELAY=${DELAY:-100}
EXTRA_TOTAL=$(node -e 'console.log(require("./reports/anime-recheck/catalog-extra.json").length)')

for s in 1 2 3 4 5; do
  FROM=$(( (s - 1) * 1000 ))
  TO=$(( s * 1000 ))
  OUT="reports/anime-recheck/stage-${s}.json"
  LOG="reports/anime-recheck/stage-${s}.log"
  echo "=== STAGE ${s} start $(date -u +%FT%TZ) range=${FROM}..${TO} c=${CONC} ==="
  node scripts/anime-recheck.mjs --from "$FROM" --to "$TO" --out "$OUT" --log "$LOG" --concurrency "$CONC" --delay "$DELAY"
  echo "=== STAGE ${s} exit=$? $(date -u +%FT%TZ) ==="
done

MAX_STAGE=$(( 5 + (EXTRA_TOTAL + 999) / 1000 ))
for s in $(seq 6 "$MAX_STAGE"); do
  FROM=$(( (s - 6) * 1000 ))
  TO=$(( FROM + 1000 ))
  if [ "$TO" -gt "$EXTRA_TOTAL" ]; then TO="$EXTRA_TOTAL"; fi
  OUT="reports/anime-recheck/stage-${s}.json"
  LOG="reports/anime-recheck/stage-${s}.log"
  echo "=== STAGE ${s} start $(date -u +%FT%TZ) range=${FROM}..${TO} c=${CONC} ==="
  node scripts/anime-recheck.mjs --from "$FROM" --to "$TO" --out "$OUT" --log "$LOG" --catalog reports/anime-recheck/catalog-extra.json --stage-base 5 --concurrency "$CONC" --delay "$DELAY"
  echo "=== STAGE ${s} exit=$? $(date -u +%FT%TZ) ==="
done

echo "=== ALL STAGES DONE $(date -u +%FT%TZ) ==="
node scripts/summarize-recheck.mjs
echo "=== SUMMARY UPDATED $(date -u +%FT%TZ) ==="
