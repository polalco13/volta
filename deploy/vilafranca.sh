#!/bin/bash
# Publishes Vilafranca as plain files, on a Worker of its own (deploy/vilafranca.json): SITE_URL=https://... bash deploy/vilafranca.sh [--dry-run]
# No rooms and no visitor counter: nobody else is met there.
set -eu; cd "$(dirname "$0")/.."; D=dist-public-vilafranca; rm -rf "$D"
CITY=vilafranca PUBLIC=1 npx vite build --outDir "$D"; node tools/open-check.mjs "$D"
# The portraits and voices of real people were agreed for Barcelona's interviews and podcast. Neither is in this town.
for id in $(node -e "import('./tools/open.mjs').then(m => console.log([...m.publicPortraits.keys()].join(' ')))"); do rm -f "$D"/data-*/heads/"$id".bin; done; rm -rf "$D"/data-*/voices/itnig "$D"/data-*/heads/itnig-presenter.webp
cp deploy/headers.txt "$D/_headers"
# The town's own data changes more often than the rest and keeps its address: the browser asks each time whether it has a new one.
F=$(basename "$D"/data-*); for f in cities/vilafranca/data/*; do n=$(basename "$f"); if [ -d "$f" ]; then n="$n/*"; else n="${n%.json}"; [ "$n" = "$(basename "$f")" ] || n="$n.z"; fi; printf '\n/%s/%s\n  ! Cache-Control\n  Cache-Control: public, no-cache\n' "$F" "$n"; done >> "$D/_headers"
[ "$(grep -c '^/' "$D/_headers")" -le 100 ] || { echo "Cloudflare reads 100 rules of _headers"; exit 1; }
BIG=$(find "$D" -type f -size +25600k | head -3); [ -z "$BIG" ] || { echo "Cloudflare takes files up to 25 MiB; too large: $BIG"; exit 1; }
cd deploy; npx --yes wrangler deploy --config vilafranca.json "$@"
