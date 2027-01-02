#!/bin/sh
set -eu
cd "$(dirname "$0")"
for file in web/*.js; do node --check "$file"; done
node test.cjs
# Only package runtime files. Always create a fresh archive.
python3 - <<'PY'
from pathlib import Path
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED
from json import loads

web = Path("web")
files = ["index.html", "mini_tool.json", "game.css", "engine.js", "levels.js",
         "game.js", "platform.js", "rewards.js", "poster.js", "poster-art.js", "night.jpg", "awake.jpg",
         "floor.jpg", "cracked-board.svg", "pieces.png"]
manifest = loads((web / "mini_tool.json").read_text())
assert manifest.get("is_high_consumption_scene") is False and len(manifest) == 1
output = Path("midnight-water.zip")
with ZipFile(output, "w") as archive:
    for name in files:
        archive.writestr(ZipInfo(name), (web / name).read_bytes(), compress_type=ZIP_DEFLATED)
with ZipFile(output) as archive:
    assert archive.testzip() is None
    assert archive.namelist() == files
    for name in files:
        assert archive.read(name) == (web / name).read_bytes()
print(output, output.stat().st_size, "bytes")
PY
