#!/bin/sh
set -eu
cd "$(dirname "$0")"
scripts="${MINITOOL_SKILL_DIR:-$HOME/.agents/skills/minitool-zip-builder}/scripts"
node "$scripts/write_manifest.mjs" web false
node test.cjs
node "$scripts/audit_artifact.mjs" web
export COPYFILE_DISABLE=1
tmp=$(mktemp -d ./build.XXXXXX)
(cd web && zip -Xq "../$tmp/year-awards.zip" index.html main.css frame.js awards.js main.js stage.jpg tickets.jpg mini_tool.json)
unzip -tq "$tmp/year-awards.zip"
node "$scripts/audit_artifact.mjs" "$tmp/year-awards.zip"
mv "$tmp/year-awards.zip" year-awards.zip
rmdir "$tmp"
