"""Build an offline archive without changing any artwork. Requires esbuild and zopfli."""
import argparse
import zlib
import zopfli.zlib
import io
import os
import re
import subprocess
from pathlib import Path
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED

ROOT = Path(__file__).resolve().parent
WEB = ROOT / "web"
BASE = 4285155  # 0.14 archive, before the private inbox
LIMIT = BASE + 16 * 1024


def minify(data, *options):
    command = [os.environ.get("ESBUILD", "esbuild"), "--minify", "--charset=utf8", *options]
    return subprocess.run(command, input=data, stdout=subprocess.PIPE, check=True).stdout


def write_entry(archive, name, content):
    # Zopfli emits standard DEFLATE. Exclude the zlib header and Adler checksum.
    raw = zopfli.zlib.compress(content, numiterations=2 if name.endswith(".jpg") else 12)[2:-4]
    entry = ZipInfo(name)
    entry.external_attr = 0o100644 << 16
    entry.CRC = zlib.crc32(content)
    entry.compress_type = ZIP_DEFLATED
    entry.file_size, entry.compress_size = len(content), len(raw)
    entry.header_offset = archive.start_dir
    archive.fp.write(entry.FileHeader())
    archive.fp.write(raw)
    archive.start_dir = archive.fp.tell()
    archive.filelist.append(entry)
    archive.NameToInfo[name] = entry


def package():
    html = (WEB / "index.html").read_text(encoding="utf-8")
    html = html.replace("art/cover.jpg", "cover.jpg")
    scripts = re.findall(r'<script src="([^"]+)"></script>', html)
    code = b'\n;\n'.join((WEB / name).read_bytes() for name in scripts)
    for script in scripts[:-1]:
        html = html.replace(f'<script src="{script}"></script>\n', '')
    files = {"index.html": html.encode(), "mini_tool.json": (WEB / "mini_tool.json").read_bytes(),
             scripts[-1]: minify(code, "--target=es2017", "--format=iife", "--define:FLAT_ART=true"),
             "romance.css": minify((WEB / "romance.css").read_bytes(), "--loader=css", "--target=chrome61")}
    for image in sorted((WEB / "art").rglob("*.jpg")):
        if image.name in files:
            raise ValueError(f"Ambiguous artwork filename: {image.name}")
        files[image.name] = image.read_bytes()
    output = io.BytesIO()
    with ZipFile(output, 'w') as archive:
        for name, data in files.items():
            if name.endswith((".js", ".css", ".jpg")):
                write_entry(archive, name, data)
            else:
                archive.writestr(ZipInfo(name), data, compress_type=ZIP_DEFLATED, compresslevel=9)
    with ZipFile(io.BytesIO(output.getvalue())) as check:
        if set(check.namelist()) != files.keys() or any(check.read(k) != v for k, v in files.items()):
            raise ValueError("Archive verification failed")
    return output.getvalue()


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--preview", type=Path, help="Extract a copy for mobile testing")
    args = parser.parse_args()
    bundle = package()
    print(f"{len(bundle)} bytes ({len(bundle)-BASE:+d} vs 0.14)")
    if args.preview:
        with ZipFile(io.BytesIO(bundle)) as archive:
            archive.extractall(args.preview)
    if len(bundle) > LIMIT:
        raise SystemExit("Over budget. Previous archive kept.")
    (ROOT / "wedding-channel.zip").write_bytes(bundle)
