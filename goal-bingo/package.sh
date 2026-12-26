#!/bin/sh
set -eu
cd "$(dirname "$0")"
scripts="${MINITOOL_SKILL_DIR:-$HOME/.agents/skills/minitool-zip-builder}/scripts"
node "$scripts/write_manifest.mjs" web false
node --test tests/model.cjs
node "$scripts/audit_artifact.mjs" web
export COPYFILE_DISABLE=1
tmp=$(mktemp -d ./build.XXXXXX)
(cd web && zip -Xq "../$tmp/goal-bingo.zip" index.html main.css art.js bingo.js main.js platform.js poster.js mini_tool.json)
unzip -tq "$tmp/goal-bingo.zip"
node "$scripts/audit_artifact.mjs" "$tmp/goal-bingo.zip"
mv "$tmp/goal-bingo.zip" goal-bingo.zip
rmdir "$tmp"
