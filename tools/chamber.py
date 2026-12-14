"""Download only the CC0 instruments used to perform the original score.

Source: VS Chamber Orchestra, Community Edition, Versilian Studios.
Run from the project root. Does not participate in the game build.
"""
import hashlib
import json
from pathlib import Path
import subprocess
from concurrent.futures import ThreadPoolExecutor
from urllib.parse import quote

LIBRARY = Path("qa/instruments")
MANIFEST = json.loads(Path(__file__).with_suffix(".json").read_text())
ROOT = "https://raw.githubusercontent.com/sgossner/VSCO-2-CE/" + MANIFEST["commit"] + "/"


def digest(p):
    data = p.read_bytes()
    return hashlib.sha1(f"blob {len(data)}\0".encode() + data).hexdigest()


def fetch(entry):
    name, size, sha = entry
    destination = LIBRARY / name
    destination.parent.mkdir(exist_ok=True, parents=True)
    if destination.exists() and digest(destination) == sha:
        return
    local = destination.with_suffix(".tmp")
    for ref in (ROOT, "https://raw.githubusercontent.com/sgossner/VSCO-2-CE/master/"):
        result = subprocess.run(
            ["curl", "-fsSL", "--connect-timeout", "12", "--max-time", "75",
             ref + quote(name), "-o", str(local)]
        )
        if not result.returncode and local.stat().st_size == size and digest(local) == sha:
            local.replace(destination)
            print(destination.name, size, flush=True)
            return
    print("Unavailable", name, flush=True)
    return name


if __name__ == "__main__":
    LIBRARY.mkdir(exist_ok=True, parents=True)
    license_path = LIBRARY / "LICENSE"
    subprocess.run(["curl", "-fsSL", "--max-time", "30", ROOT + "LICENSE",
                    "-o", str(license_path)], check=True)
    if "CC0 1.0 Universal" not in license_path.read_text():
        raise ValueError("Unexpected license")
    entries = [entry for v in MANIFEST["voices"].values() for entry in v]
    with ThreadPoolExecutor(max_workers=3) as pool:
        missing = [x for x in pool.map(fetch, entries) if x]
    if missing:
        raise SystemExit("Could not fetch " + ", ".join(missing))
    print("Verified", len(entries), "instrument samples")

