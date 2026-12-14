"""Build and re-open a portable game package or an editable source archive."""
import argparse
import json
from xml.etree import ElementTree
from hashlib import sha256
from pathlib import Path
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED

ROOT = Path(__file__).resolve().parents[1]
NOTICES = ("CREDITS.md", "THREE-LICENSE.txt", "FFLATE-LICENSE.txt")


def sources():
    manifest = [
        ".gitignore", ".prettierrc.json", "package.json", "package-lock.json", "README.md", "TESTING.md",
        "START-HERE.txt", "play.py", "fetch.py", "test.json", *NOTICES,
        "guide/atlas.json", "guide/relief.jpg", "guide/README.md", "guide/plates.txt",
        "guide/book.py", "guide/check.py", "guide/crossing.py", "lookouts/PHOTOSPHERES.txt",
        "flightlog/lap.html", "flightlog/lap.js", "flightlog/circuit24.mjs",
        "flightlog/makeLap.py", "flightlog/testLap.mjs"
    ]
    if (ROOT / "verification.json").is_file():
        manifest.append("verification.json")
    for plate in (ROOT / "guide" / "plates.txt").read_text().splitlines():
        manifest.append("guide/plates/" + plate)
    for name in manifest:
        yield name, ROOT / name
    for pattern in ("*.js", "src/*.js", "src/*.css", "src/*.html", "assets/*.*",
                    "assets/landmarks/*.webp", "assets/postcards/*.jpg",
                    "tools/*.js", "tools/*.py", "tools/*.cpp", "tools/*.sh", "tools/chamber.json",
                    "lookouts/*.js", "lookouts/*.html", "lookouts/*.css", "lookouts/plates/*.webp",
                    "lookouts/plates/*.json"):
        for file in ROOT.glob(pattern):
            if file.name not in ("grove.cpp", "grove.png", "leafy_grass.jpg"):
                yield file.relative_to(ROOT).as_posix(), file


def portable(guide, viewer):
    yield "Meridian.html", ROOT / "dist" / "index.html"
    yield "Meridian-Field-Guide.pdf", guide
    yield "Meridian-360.html", viewer
    yield "START-HERE.txt", ROOT / "START-HERE.txt"
    yield "play.py", ROOT / "play.py"
    for name in NOTICES:
        yield "Credits/" + name, ROOT / name


def sphere_metadata(payload):
    """Read the JPEG dimensions and the panorama tags independently of the renderer."""
    assert payload[:2] == b'\xff\xd8' and payload[-2:] == b'\xff\xd9'
    i, tags, size = 2, None, None
    while i < len(payload) and payload[i:i+2] != b'\xff\xda':
        assert payload[i] == 255
        code = payload[i+1]
        length = int.from_bytes(payload[i+2:i+4], 'big')
        assert length >= 2 and i + length + 2 <= len(payload)
        part = payload[i+4:i+2+length]
        if code in (192, 193, 194):
            size = int.from_bytes(part[3:5], 'big'), int.from_bytes(part[1:3], 'big')
        if code == 225 and part.startswith(b'http://ns.adobe.com/xap/1.0/\0'):
            node = ElementTree.fromstring(part.partition(b'\0')[2])
            attributes = node.find('.//{http://www.w3.org/1999/02/22-rdf-syntax-ns#}Description').attrib
            prefix = '{http://ns.google.com/photos/1.0/panorama/}'
            tags = {k[len(prefix):]: v for k, v in attributes.items() if k.startswith(prefix)}
        i += 2 + length
    assert tags and tags['ProjectionType'] == 'equirectangular' and tags['UsePanoramaViewer'] == 'True'
    assert size == (6144, 3072)
    for key in ('FullPano', 'CroppedAreaImage'):
        assert size == tuple(int(tags[key + dim + 'Pixels']) for dim in ('Width', 'Height'))
    assert int(tags['CroppedAreaLeftPixels']) == int(tags['CroppedAreaTopPixels']) == 0
    assert 0 <= float(tags['PoseHeadingDegrees']) == float(tags['InitialViewHeadingDegrees']) < 360
    assert -90 <= float(tags['InitialViewPitchDegrees']) <= 90
    return size


def spheres(folder):
    data = json.loads((folder / 'results.json').read_text())
    assert len(data) == 8 and len(set(d['game'] for d in data)) == 1
    for i, record in enumerate(data, 1):
        name = record['file']
        assert Path(name).name == name and name.startswith(f'{i:02}-') and name.endswith('.jpg')
        file = folder / name
        payload = file.read_bytes()
        assert sha256(payload).hexdigest() == record['sha256']
        assert sphere_metadata(payload) == (record['width'], record['height'])
        assert len(record['check']['faces']) == 6
        yield name, file
    yield 'START-HERE.txt', ROOT / 'lookouts' / 'PHOTOSPHERES.txt'


def assemble(files, output, prefix):
    records = {}
    with ZipFile(output, "w", compression=ZIP_DEFLATED, compresslevel=6) as archive:
        for name, source in sorted(files):
            arc = prefix + name
            assert arc not in records
            payload = source.read_bytes()
            records[arc] = sha256(payload).digest()
            item = ZipInfo(arc, (2026, 12, 13, 0, 0, 0))
            item.create_system = 3
            mode = 0o100755 if name.endswith(".sh") or name == "play.py" else 0o100644
            item.external_attr = mode << 16
            archive.writestr(item, payload, compress_type=ZIP_DEFLATED, compresslevel=6)
    with ZipFile(output) as archive:
        assert sorted(archive.namelist()) == sorted(records)
        for name, digest in records.items():
            assert sha256(archive.read(name)).digest() == digest, name
    print(output.name, len(records), "files,", output.stat().st_size, "bytes.")
    print(sha256(output.read_bytes()).hexdigest())


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("kind", choices=("portable", "source", "spheres"))
    parser.add_argument("output", type=Path)
    parser.add_argument("--guide", type=Path, default=ROOT / "guide/Meridian-field-guide.pdf")
    parser.add_argument("--viewer", type=Path, default=ROOT / "Meridian-360.html")
    parser.add_argument("--spheres", type=Path, default=ROOT / "qa" / "spheres")
    opts = parser.parse_args()
    if opts.kind == "portable":
        assemble(portable(opts.guide, opts.viewer), opts.output, "Meridian/")
    elif opts.kind == "spheres":
        assemble(spheres(opts.spheres), opts.output, "Meridian-photospheres/")
    else:
        assemble(sources(), opts.output, "meridian-source/")

