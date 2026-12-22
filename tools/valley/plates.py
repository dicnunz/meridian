"""Reproduce the tree texture inputs for tools/grow.sh.

The game doesn't fetch these images. Offline artists can point
MERIDIAN_BOTANY_CACHE at a local directory containing these six jpgs.
"""
from hashlib import sha256
from os import environ
from pathlib import Path
from subprocess import run
from sys import argv


# CC0 photography by Rob Tuytel and Rico Cilliers. See CREDITS.md.
SCANS = [
    ('island_tree_02', 'leaves',
     'f56d762a1507754752abf164cc12acbc1e87ce87fa609ac44b98a1b0037c89d8',
     '554272801b722756a02a32530ea12bae1a2a46fb72c1d294cd2751817ae5ea95'),
    ('fir_tree_01', 'twig',
     '8c0833a10e4fd44498d848cf9e659fe250a3813984cbd679f42430eb98c61fb8',
     '1f0607dd457c32406717daffe5049b1d2248c497589c83795c623c5e8b03e542'),
    ('jacaranda_tree', 'leaves',
     '6fe80c1f514ef690cccefb90b7e559fbd1aa9c8935fdc02523cc8ab83c22f7c2',
     'e040c86c4bd9ce703244e33a6b9cf25d2ac65c618be88178b8be3297f5d41960'),
]


def obtain(cache, plant, part, token, expected):
    dest = cache / (plant + '-' + part + '_' + token + '-1k.jpg')
    if not dest.exists():
        url = (f'https://dl.polyhaven.org/file/ph-assets/Models/jpg/1k/'
               f'{plant}/{plant}_{part}_{token}_1k.jpg')
        data = run(['curl', '--retry', '3', '--max-time', '45', '-fsSL', url],
                   check=True, capture_output=True).stdout
        if sha256(data).hexdigest() != expected:
            raise ValueError(f'Image mismatch for {url}')
        dest.write_bytes(data)
    if sha256(dest.read_bytes()).hexdigest() != expected:
        raise ValueError(f'Unexpected contents in {dest}')
    return dest


def prepare(work):
    cache = Path(environ.get('MERIDIAN_BOTANY_CACHE', work))
    cache.mkdir(exist_ok=True, parents=True)
    for plant, part, rgb, alpha in SCANS:
        target = work / (plant + '.rgba')
        run(['convert', obtain(cache, plant, part, 'diff', rgb),
             obtain(cache, plant, part, 'alpha', alpha),
             '-alpha', 'off', '-compose', 'CopyOpacity', '-composite',
             '-depth', '8', 'rgba:' + str(target)], check=True)
        if target.stat().st_size != 4 * 1024 * 1024:
            raise ValueError(f'Unexpected size of {target}')


if __name__ == '__main__':
    prepare(Path(argv[1]))
