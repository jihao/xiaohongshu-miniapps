#!/bin/sh
set -eu
cd "$(dirname "$0")"
scripts="${MINITOOL_SKILL:-$HOME/.agents/skills/minitool-zip-builder}/scripts"
for script in game/*.js; do node --check "$script"; done
# All levels use ordinary DOM and CSS only. Reassess engine, Worker,
# offscreen rendering and WASM use before bundling a different implementation.
node "$scripts/write_manifest.mjs" game false
python3 "$scripts/audit_artifact.py" game
(
  cd game
  zip -X -q -FS ../glass-hotel.zip index.html game.css game.js share.js cases.js frames.js mini_tool.json art/*.jpg
)
unzip -t glass-hotel.zip
python3 "$scripts/audit_artifact.py" glass-hotel.zip
