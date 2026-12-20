"""Decode and inspect the actual in-game JPEG exports. Optionally collect
the eight photo walk originals in one archive, without re-encoding them.
"""
from argparse import ArgumentParser
from hashlib import sha256
from pathlib import Path
import json
from PIL import Image, ImageStat
from bundle import ROOT, assemble

VIEWS = ('dawn', 'court', 'ridge', 'parade', 'sunwheel', 'watch', 'citrine', 'flight')


def archive_name(view, title):
    if not title.replace(' ', '').isalpha() or not title.isascii():
        raise ValueError(title)
    return f'{VIEWS.index(view)+1:02} - {title}.jpg'


def inspect(folder, build):
    manifest = json.loads((folder / 'results.json').read_text(encoding='utf-8'))
    assert manifest['build'] == sha256((build / 'index.html').read_bytes()).hexdigest()
    assert not manifest['errors'] and manifest['photographs']
    seen = set()
    for record in manifest['photographs']:
        name = record['view']
        assert name.isalpha() and name.isascii()
        path = folder / (name + '.jpg')
        assert path.stat().st_size == record['bytes']
        digest = sha256(path.read_bytes()).hexdigest()
        assert digest not in seen and digest == record['sha256']
        seen.add(digest)
        with Image.open(path) as image:
            image.load()
            assert image.size == (3840, 2160) and image.format == 'JPEG'
            info = image.getexif()
            assert 0x8825 not in info and 0x132 not in info and info[0x10f] == 'Meridian'
            assert info[274] == 1 and info[0x131] == 'Meridian / The Glass Quarter'
            tags = info.get_ifd(0x8769)
            assert (tags[0xa002], tags[0xa003]) == image.size
            optical = float(tags[0x920a])
            assert abs(optical - float(record['lens'].split()[0])) < 0.51
            assert tags[0xa001] == 1
            light = ImageStat.Stat(image.convert('L'))
            assert light.stddev[0] > 13 and 15 < light.mean[0] < 217
            print(name, image.size, info[0x10e], optical, 'mm, mean', round(light.mean[0], 1),
                  'sd', round(light.stddev[0], 1))
    print(len(seen), 'distinct full-resolution exposures')
    return manifest


def share(folder, manifest, output):
    items = manifest['photographs']
    assert len(items) == len(VIEWS) and {r['view'] for r in items} == set(VIEWS)
    files = [(archive_name(r['view'], r['name']), folder / (r['view'] + '.jpg')) for r in items]
    text = [
        'MERIDIAN    /    THE GLASS QUARTER', '',
        'Eight photographs taken with the in-game camera at 3840 × 2160.',
        'Each image retains its virtual lens information. All eight are the',
        'original JPEG downloads. The simulation clock was held for each view.',
        '',
        'To go there yourself, open Meridian-360.html from the game package.',
        'Press M, choose the place, then select Play here. Turn to frame a',
        'view of your own. Shift + P opens the camera in the game.', '',
    ]
    for name, _ in sorted(files):
        text.append(name.removesuffix('.jpg'))
    text.extend(['', 'See CREDITS.md for the asset sources and licences.', ''])
    quick = folder / 'PLACES.txt'
    quick.write_text('\n'.join(text), encoding='utf-8')
    files.extend([('PLACES.txt', quick), ('CREDITS.md', ROOT / 'CREDITS.md')])
    assemble(files, output, 'Meridian-4K/')


if __name__ == '__main__':
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('folder', type=Path)
    parser.add_argument('--build', type=Path, default=ROOT / 'dist')
    parser.add_argument('--zip', type=Path)
    args = parser.parse_args()
    checked = inspect(args.folder, args.build)
    if args.zip:
        share(args.folder, checked, args.zip)
