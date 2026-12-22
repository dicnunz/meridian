"""Acquire checked CC0 glTFs for the maintenance crew and yard.
Run from the project root. Files stay in QA, with no runtime networking.
"""
import json
import sys
from concurrent.futures import ThreadPoolExecutor
from hashlib import md5
from pathlib import Path
from subprocess import check_output
from urllib.parse import urlparse

root = Path('qa/works/tmp/stock')
prior = Path('/tmp/meridian-props')
items = '''portable_welding_cart old_drill_press industrial_storage_cart tool_cart
metal_toolbox metal_tool_chest worn_metal_rack old_military_compressor
bench_vice_01 cross_pein_hammer adjustable_wrench combination_wrench pipe_wrench
small_oil_can_01 oil_tin garden_hose_wall_mounted_01 metal_jerrycan_green
metal_stool_01 rubber_boots garden_gloves_01 wooden_crate_01
wooden_broom wooden_bucket_01 power_box_01 portable_generator
metal_office_desk desk_lamp_arm_01 binder_notebook vintage_electric_kettle
painted_wooden_chair_01 vintage_telephone_wall_clock barrel_03'''.split()

def fetch(url):
    parsed = urlparse(url)
    assert parsed.scheme=='https' and parsed.hostname in ('api.polyhaven.com','dl.polyhaven.org','dl.polyhaven.com')
    return check_output(['curl','--max-time','74','-fsSL','--retry','2','--proto','=https',
                         '-A','Meridian valve shop offline scenery build',url])

def get(name):
    folder=root/name
    folder.mkdir(parents=True,exist_ok=True)
    src=folder/'source.json'
    if not src.is_file():
        saved=prior/name/'sources.json'
        if saved.is_file():
            src.write_bytes(saved.read_bytes())
        else:
            data=json.loads(fetch('https://api.polyhaven.com/files/'+name))
            src.write_text(json.dumps(data['gltf']['1k']['gltf'],indent=1))
    metadata=json.loads(src.read_bytes())
    def asset(m):
        base=Path(m['url']).name
        assert base not in ('','.', '..')
        match=lambda b:len(b)==m['size'] and md5(b).hexdigest()==m['md5']
        target=folder/base
        if target.is_file() and match(target.read_bytes()):return target
        old=prior/name/base
        b=old.read_bytes() if old.is_file() and match(old.read_bytes()) else fetch(m['url'])
        assert match(b),name+'/'+base
        target.write_bytes(b)
        return target
    scene=json.loads(asset(metadata).read_bytes())
    tri=sum(scene['accessors'][p['indices']]['count']//3 for m in scene['meshes'] for p in m['primitives'])
    assets=[]
    for f in scene.get('buffers',[]) + scene.get('images',[]):
        m=metadata['include'][f['uri']]
        assets.append(m['size'])
        if '--inspect' not in sys.argv:asset(m)
    return name,len(scene['nodes']),len(scene['meshes']),len(scene['materials']),tri,round(sum(assets)/1048576,2)

def retrieve(k):
    try:return get(k)
    except Exception as exc:return k,'ERROR',str(exc)[:110]

if __name__=='__main__':
    subset=[k for k in sys.argv[1:] if k in items] or items
    with ThreadPoolExecutor(3) as pool:
        for row in pool.map(retrieve,subset):print(*row,flush=True)
