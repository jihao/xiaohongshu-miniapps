#!/bin/sh
set -eu
cd "$(dirname "$0")"
scripts="${MINITOOL_SCRIPTS:-$HOME/.agents/skills/minitool-zip-builder/scripts}"
node --check web/studio.js
node --check web/portrait.js
node --check web/notes.js
node --check web/reveal.js
node --check web/poster.js
node "$scripts/write_manifest.mjs" web false
node "$scripts/audit_artifact.mjs" web
(cd web && zip -X -q -FS ../flip-portrait.zip index.html studio.css studio.js portrait.js notes.js reveal.js poster.js mini_tool.json shake.wav reward.wav guest.wav art/*.webp)
node "$scripts/audit_artifact.mjs" flip-portrait.zip
unzip -tq flip-portrait.zip
