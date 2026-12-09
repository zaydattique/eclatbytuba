#!/usr/bin/env bash
# Local isolated lab measurements, not field CWV or production scores.
set -euo pipefail
[[ "${CI:-}" == true && -x "${LIGHTHOUSE_BIN:-}" ]] || exit 1
mkdir -p lighthouse-evidence
export CHROME_PATH=$(command -v google-chrome || command -v chromium)
for i in {1..45}; do curl -fsS http://127.0.0.1:3300/api/health >/dev/null && break; sleep 2; done
curl -fsS http://127.0.0.1:3300/api/health >/dev/null
for page in / /products/rhode-lip-tint /products/kiko-3d-hydra-lipgloss /products/eclat-everyday-glam-kit /collections/lip-gloss; do
  name=${page#/}; name=${name//\//-}; name=${name:-home}
  for mode in mobile desktop; do
    flags=()
    [[ "$mode" != desktop ]] || flags+=(--preset=desktop)
    "$LIGHTHOUSE_BIN" "http://127.0.0.1:3300$page" "${flags[@]}" --chrome-flags="--headless --no-sandbox" --only-categories=performance,accessibility,best-practices,seo --output=json --output-path="lighthouse-evidence/$name-$mode.json" --quiet
  done
done
python3 - <<'PY'
import glob,json
for f in sorted(glob.glob("lighthouse-evidence/*.json")):
    with open(f) as h:d=json.load(h)
    if d.get("runtimeError"):raise SystemExit(f+": Lighthouse runtime error")
    print(f, {k:round(v["score"]*100) if v["score"] is not None else None for k,v in d["categories"].items()}, {k:d["audits"][k].get("numericValue") for k in ("largest-contentful-paint","cumulative-layout-shift","total-blocking-time")})
PY
echo 'Local synthetic staging reports; catalogue images, third-party scripts and real network/field INP require final production checks.'
