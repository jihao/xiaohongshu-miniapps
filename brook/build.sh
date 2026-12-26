#!/bin/sh
set -eu
cd "$(dirname "$0")"
scripts="${MINITOOL_SKILL:-$HOME/.agents/skills/minitool-zip-builder}/scripts"
for file in web/*.js; do node --check "$file"; done
node tools/maps.cjs
node tools/standalone.cjs
# Pure WebGL 1 and visible 2D fallback only. Recheck if adding engines, workers, WASM or offscreen rendering.
node "$scripts/write_manifest.mjs" web unknown
node "$scripts/write_manifest.mjs" web false
node "$scripts/audit_artifact.mjs" web
tempdir=$(mktemp -d)
(cd web && zip -Xq "$tempdir/brook.zip" index.html mini_tool.json style.css river.js foliage.js weather.js water.js camera.js main.js bed.jpg banks.png ripples.png)
node "$scripts/audit_artifact.mjs" "$tempdir/brook.zip"
unzip -tq "$tempdir/brook.zip"
mv "$tempdir/brook.zip" brook.zip
rmdir "$tempdir"
