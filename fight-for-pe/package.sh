#!/bin/sh
set -eu
cd "$(dirname "$0")"
scripts="${MINITOOL_SKILL_DIR:-$HOME/.agents/skills/minitool-zip-builder}/scripts"
node --check web/arcade.js
node --check web/ring.js
node --check web/game.js
node --check web/duel.js
node --check web/teachers.js
node --check web/finisher.js
node --test duel.test.cjs arcade.test.cjs
# This version uses Canvas 2D, no game engine, worker, offscreen rendering or WASM.
node "$scripts/write_manifest.mjs" web false
node "$scripts/audit_artifact.mjs" web
out=$(mktemp -d)
(cd web && zip -q -X "$out/fight-for-pe.zip" index.html arcade.js ring.js game.js duel.js teachers.js finisher.js mini_tool.json *.webp)
node "$scripts/audit_artifact.mjs" "$out/fight-for-pe.zip"
mv "$out/fight-for-pe.zip" ./fight-for-pe.zip
rmdir "$out"
ls -lh fight-for-pe.zip
