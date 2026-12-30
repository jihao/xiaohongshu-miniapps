#!/bin/sh
set -eu
cd "$(dirname "$0")"
scripts=${MINITOOL_SCRIPTS:-"$HOME/.agents/skills/minitool-zip-builder/scripts"}
for script in web/*.js; do node --check "$script"; done
node --test tests/*.cjs
# On-screen native WebGL and Canvas 2D, no external engine. Reassess if the renderer or dependencies change.
node "$scripts/write_manifest.mjs" web unknown
node "$scripts/write_manifest.mjs" web false
python3 "$scripts/audit_artifact.py" web
python3 - <<'PY'
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
from json import loads
assets = ('index.html','mini_tool.json','style.css','map.svg','race.js','scene.js','tricks.js','fleet.js','island.js','mesh.js','coast.js','rider.js','vehicles.js','effects.js','forest.js','materials.js','gl.js','poster.js','samples.js','sound.js','ranking.js','game.js',
          'audio/wind.mp3','audio/tread.mp3','audio/launch.mp3','audio/landing.mp3','audio/crash.mp3',
          'trail-ground.jpg','trail-plants.png','routes.webp','trees.webp','rider.webp')
with ZipFile('19-downhill.zip', 'w', ZIP_DEFLATED) as package:
    for name in assets:
        package.write(Path('web') / name, name)
with ZipFile('19-downhill.zip') as package:
    assert package.testzip() is None
    assert package.namelist() == list(assets)
    assert loads(package.read('mini_tool.json')) == {'is_high_consumption_scene': False}
    for name in assets[2:]:
        assert ('"./' + name + '"').encode() in package.read('index.html')
PY
python3 "$scripts/audit_artifact.py" 19-downhill.zip
