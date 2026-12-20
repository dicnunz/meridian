"""Recheck the complete, already assembled Meridian distribution.

Run from the release checkout after creating all three ZIPs. Nothing is
published. With --write, write a standard checksum file in the release root.
"""
from argparse import ArgumentParser
from hashlib import sha256
from pathlib import PurePosixPath
from zipfile import ZipFile
import json
from bundle import ROOT, sources, portable, sphere_metadata


def expect(ok, message):
    if not ok:
        raise ValueError(message)


def fingerprint(stream):
    digest = sha256()
    while chunk := stream.read(1024 * 1024):
        digest.update(chunk)
    return digest.hexdigest()


def digest(file):
    with file.open('rb') as stream:
        return fingerprint(stream)


def catalogue(archive, prefix):
    entries = archive.infolist()
    names = {}
    seen = set()
    for item in entries:
        root, sep, name = item.filename.partition('/')
        expect(root == prefix and sep and name, item.filename)
        path = PurePosixPath(name)
        expect(not path.is_absolute() and '..' not in path.parts and path.as_posix() == name, name)
        expect('\\' not in name and ':' not in name and not item.is_dir(), name)
        expect((item.external_attr >> 16) & 0o170000 == 0o100000, name)
        expect(name.casefold() not in seen, 'Ambiguous entry: ' + name)
        seen.add(name.casefold())
        names[name] = item
    return names


def compare(path, prefix, files):
    with ZipFile(path) as archive:
        names = catalogue(archive, prefix)
        expect(names.keys() == files.keys(), f'{path.name} differences {names.keys() ^ files.keys()}')
        for name, file in files.items():
            member = names[name]
            expect(member.file_size == file.stat().st_size, name)
            with archive.open(member) as stream:
                expect(fingerprint(stream) == digest(file), name)
        print(path.name, len(names), 'files match the working tree')


def spheres(path):
    with ZipFile(path) as archive:
        names = catalogue(archive, 'Meridian-photospheres')
        for name, reference in [('CREDITS.md', 'CREDITS.md'), ('START-HERE.txt', 'lookouts/PHOTOSPHERES.txt')]:
            expect(archive.read(names.pop(name)) == (ROOT / reference).read_bytes(), name)
        expect(len(names) == 20, 'Expected 20 panoramic JPGs')
        unique = set()
        for i, name in enumerate(sorted(names), 1):
            expect(name.startswith(f'{i:02}-') and name.endswith('.jpg'), name)
            data = archive.read(names[name])
            expect(sphere_metadata(data) == (8192, 4096), name)
            unique.add(sha256(data).digest())
        expect(len(unique) == 20, 'Duplicate panorama')
        print(path.name, len(unique), 'distinct 8K panoramas with GPano metadata')


def report(name):
    return json.loads((ROOT / 'reports' / (name + '.json')).read_text(encoding='utf-8'))


def check():
    def product(suffix):
        return ROOT / ('Meridian-' + suffix)
    game = ROOT / 'Meridian.html'
    viewer, pocket = product('360.html'), product('Pocket.html')
    guide = product('Field-Guide.pdf')
    master, film = product('The-Hours-Between.mp4'), product('Travel.mp4')
    captions = master.with_suffix('.srt')
    offline, source, photos = [product(name + '.zip') for name in ('offline', 'source', 'photospheres')]
    expect(digest(game) == digest(ROOT / 'dist/index.html'), 'Game mismatch')
    for name, print_file in [('master', master), ('travel', film)]:
        data = report(name)
        expect(data['sha256'] == digest(print_file), 'Outdated decode report for ' + name)
        expect(data['decodedFrames'] == 3750 and data['captionCount'] == data['chapterCount'] == 25, name)
    for name in ('gallery', 'pocket'):
        data = report(name)
        expect(not data['fixture'] and not data['errors'] and data['audible'] == len(data['views']) == 20, name)
    checks = report('world')
    expect(len(checks) == len({c['name'] for c in checks}) == 274 and all(c['ok'] for c in checks), 'World suite')
    expect(len(report('guide')) == 28, 'Guide report')
    expect(guide.read_bytes().startswith(b'%PDF-'), 'PDF header')
    srt = captions.read_text(encoding='utf-8').strip().splitlines()
    vtt = captions.with_suffix('.vtt').read_text(encoding='utf-8').strip().splitlines()
    expect(vtt[:2] == ['WEBVTT', ''], 'WebVTT header')
    expect([i.replace(',', '.') if ' --> ' in i else i for i in srt] == vtt[2:], 'Captions differ')
    print('Game, film reports, captions, guide and gallery counts checked')
    compare(offline, 'Meridian', dict(portable(guide, viewer, film, captions)))
    spheres(photos)
    compare(source, 'meridian-source', dict(sources()))
    release = [game, offline, source, photos, master, film, captions, captions.with_suffix('.vtt'),
               guide, guide.with_suffix('.html'), viewer, pocket]
    return ''.join(f'{digest(file)}  {file.name}\n' for file in sorted(release))


if __name__ == '__main__':
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('--write', action='store_true', help='Write Meridian-SHA256.txt after all comparisons')
    args = parser.parse_args()
    manifest = check()
    target = ROOT / 'Meridian-SHA256.txt'
    if args.write:
        temporary = target.with_suffix('.next.txt')
        temporary.write_text(manifest, encoding='ascii')
        temporary.replace(target)
        print('Wrote', target.name)
    elif target.exists():
        expect(target.read_text(encoding='ascii') == manifest, 'Checksum file differs')
        print(target.name, 'matches')
    else:
        print(manifest, end='')
