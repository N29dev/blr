#!/usr/bin/env python3
"""Install the existing recorded BLR_Web_Audio_Pack.zip into simulator/audio."""
import argparse
import json
import re
from pathlib import Path, PurePosixPath
from zipfile import ZipFile

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("pack", type=Path)
args = parser.parse_args()
out = Path(__file__).resolve().parent.parent / "simulator" / "audio"
with ZipFile(args.pack) as z:
    files = {}
    for info in z.infolist():
        if not info.is_dir():
            name = PurePosixPath(info.filename).name
            if name == "manifest.json" or re.fullmatch(r"\d{1,20}\.opus", name):
                if name in files:
                    raise SystemExit(f"Duplicate archive member: {name}")
                files[name] = info
    manifest = files.get("manifest.json")
    if not manifest or manifest.file_size > 2 * 1024 * 1024:
        raise SystemExit("Missing or oversized manifest.json")
    data = json.loads(z.read(manifest))
    if data.get("schema") != 1 or not isinstance(data.get("sounds"), list) or len(data["sounds"]) > 2000:
        raise SystemExit("Unsupported recorded audio pack")
    clips = {}
    for sound in data["sounds"]:
        id = sound.get("id")
        if not isinstance(id, str) or not re.fullmatch(r"\d{1,20}", id):
            continue
        name = id + ".opus"
        if sound.get("file") != name or name not in files:
            continue
        info = files[name]
        if 0 < info.file_size <= 20 * 1024 * 1024:
            clips[name] = info
    if not clips:
        raise SystemExit("No valid recorded Opus clips found")
    out.mkdir(parents=True, exist_ok=True)
    for name, info in clips.items():
        (out / name).write_bytes(z.read(info))
    data["sounds"] = [s for s in data["sounds"] if s.get("file") in clips]
    (out / "manifest.json").write_text(json.dumps(data, ensure_ascii=False), encoding="utf-8")
print(f"Installed {len(clips)} recorded audio clips in {out}")
print("Review the files, then git add simulator/audio and commit/push if you have permission to publish them.")
