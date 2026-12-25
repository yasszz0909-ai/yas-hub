#!/usr/bin/env bash
set -u
cd /workspace/chats/9d4162ec2841bbd10ade0345
for s in 2 3 4 5; do
  FROM=$(( (s - 1) * 1000 ))
  TO=$(( s * 1000 ))
  OUT="reports/anime-recheck/stage-${s}.json"
  LOG="reports/anime-recheck/stage-${s}.log"
  echo "=== STAGE ${s} start $(date -u +%FT%TZ) ==="
  node scripts/anime-recheck.mjs --from "$FROM" --to "$TO" --out "$OUT" --log "$LOG" --concurrency 32 --delay 0
  # Update README from stage json
  node -e '
    const fs=require("fs");
    const s=process.argv[1];
    const d=JSON.parse(fs.readFileSync(process.argv[2],"utf8"));
    const c=d.counts||{};
    const ok=c.ok||0;
    const gagal=(c["no-stream"]||0)+(c["no-match"]||0)+(c["error"]||0);
    const date=new Date().toISOString().slice(0,10);
    fs.appendFileSync("reports/anime-recheck/README.md", `Tahap ${s}: selesai, ${ok} ok, ${gagal} gagal, ${date}.\n`);
  ' "$s" "$OUT"
  echo "=== STAGE ${s} done $(date -u +%FT%TZ) ==="
done
echo "=== ALL STAGES DONE $(date -u +%FT%TZ) ==="
