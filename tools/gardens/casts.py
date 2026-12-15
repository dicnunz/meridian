"""Get only the CC0 geometry of the small animals in CREDITS.md.
No network access in the game. To rebuild the baked pieces, run from
the project root followed by node tools/gardens/chase.js.
"""
import hashlib
import json
import subprocess
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from urllib.parse import urlparse

SCULPTURE = {
    'courser': 'horse_statue_01',
    'pearl': 'bronze_whale_statue',
    'wings': 'bronze_ray_statue',
    'keeper': 'concrete_cat_statue',
    'thunder': 'bull_head',
    'august': 'carved_wooden_elephant',
    'mane': 'horse_head',
    'king': 'lion_head',
}
ROOT = Path('qa/casts')

def read(url):
    location = urlparse(url)
    assert location.scheme == 'https' and location.hostname in ('api.polyhaven.com', 'dl.polyhaven.org', 'dl.polyhaven.com')
    return subprocess.check_output(['curl', '-fsSL', '--retry', '2', '--max-time', '51',
        '-A', 'Meridian-Bellwether CC0 scenery build', '--proto', '=https', url])

def download(entry, path):
    if path.is_file() and hashlib.md5(path.read_bytes()).hexdigest() == entry['md5']:
        return path.read_bytes()
    body = read(entry['url'])
    assert hashlib.md5(body).hexdigest() == entry['md5']
    path.write_bytes(body)
    return body

def retrieve(key):
    name = SCULPTURE[key]
    manifest = ROOT / (key + '.source.json')
    if not manifest.is_file():
        table = json.loads(read('https://api.polyhaven.com/files/' + name))
        manifest.write_text(json.dumps(table['gltf']['1k']['gltf'], indent=2))
    metadata = json.loads(manifest.read_text())
    gltf = json.loads(download(metadata, ROOT / (key + '.gltf')))
    assert len(gltf['buffers']) == 1
    download(metadata['include'][gltf['buffers'][0]['uri']], ROOT / (key + '.bin'))
    return key, [m.get('name') for m in gltf['meshes']]

if __name__ == '__main__':
    ROOT.mkdir(exist_ok=True, parents=True)
    with ThreadPoolExecutor(3) as executor:
        for result in executor.map(retrieve, SCULPTURE):
            print(*result,flush=True)
