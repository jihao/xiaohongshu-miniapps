#!/bin/sh
# Recheck runtime features whenever introducing a new renderer or dependency.
set -eu
cd "$(dirname "$0")/.."
scripts="${MINITOOL_SKILL:-$HOME/.agents/skills/minitool-zip-builder}/scripts"
python3 tools/compile.py
for script in web/*.js; do node --check "$script"; done
node tests/rules.cjs
node tests/ledger.cjs
# DOM, SVG, CSS and visible Canvas 2D prints. No Worker, WASM, offscreen renderer or game engine.
node "$scripts/write_manifest.mjs" web false
node "$scripts/audit_artifact.mjs" web
python3 - <<'PY'
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
root = Path('web')
with ZipFile('night-laundry.zip','w',compression=ZIP_DEFLATED) as archive:
    for p in sorted(root.rglob('*')):
        if p.is_file() and not p.name.startswith('.'):
            archive.write(p,p.relative_to(root))
with ZipFile('night-laundry.zip') as archive:
    assert archive.testzip() is None
    assert 'index.html' in archive.namelist()
    for f in archive.namelist():
        assert archive.read(f) == (root/f).read_bytes()
PY
node "$scripts/audit_artifact.mjs" night-laundry.zip
