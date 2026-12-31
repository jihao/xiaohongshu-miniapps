#!/bin/sh
set -eu
cd "$(dirname "$0")"
scripts=${MINITOOL_SCRIPTS:-"$HOME/.agents/skills/minitool-zip-builder/scripts"}
for file in web/*.js; do node --check "$file"; done
node --test tests/*.cjs
# Main-thread Canvas 2D only. Review this flag if adding an engine or worker.
node "$scripts/write_manifest.mjs" web unknown
node "$scripts/write_manifest.mjs" web false
python3 "$scripts/audit_artifact.py" web
python3 - <<'PY'
from zipfile import ZipFile, ZIP_DEFLATED
from pathlib import Path
root = Path("web")
files = ["index.html", "mini_tool.json", "style.css", "physics.js", "ranking.js", "campaign.js", "liquid.js", "grip.png", "paint.js", "cheers.js", "classmates.png", "game.js", "classroom.jpg", "desks.jpg"]
html = (root / "index.html").read_text()
with ZipFile("20-throw-bottle.zip", "w", ZIP_DEFLATED) as archive:
    for file in files:
        if file not in files[:2]:
            assert '"./' + file + '"' in html
        archive.write(root / file, file)
with ZipFile("20-throw-bottle.zip") as archive:
    assert archive.testzip() is None
PY
python3 "$scripts/audit_artifact.py" 20-throw-bottle.zip
