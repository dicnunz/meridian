"""Create the wrapped 4x4 detail atlas from the CC0 Poly Haven sources."""
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import json, hashlib, argparse, subprocess
import numpy as np
from PIL import Image

sources = [
    'wood_planks_grey','plank_flooring_02','wood_table_worn','kitchen_wood',
    'rough_linen','fabric_pattern_05','quatrefoil_jacquard_fabric','fabric_leather_02',
    'painted_plaster_wall','wood_peeling_paint_weathered','brick_wall_003','rustic_stone_wall',
    'withered_grass','reed_roof_04','concrete_floor_worn_02','worn_corrugated_iron',
]

terrain = [
    'leafy_grass','sparse_grass','forest_ground_05','forest_leaves_02',
    'damp_beach_sand','coast_sand_03','dry_river_pebbles','mossy_rock',
    'snow_02','asphalt_snow','dark_rock_02','aerial_rocks_02',
    'farm_soil','worn_asphalt','grass_path_3','coast_sand_rocks_02'
]

def read(url):
    return subprocess.check_output(['curl', '--max-time','45','--retry','2','-fsSL',url])

def download(key):
    if all((cache/(key+t+'.jpg')).exists() for t in ['', '_n']):return
    urls=json.loads(read('https://api.polyhaven.com/files/'+key))
    for name,suffix in [('Diffuse' if 'Diffuse' in urls else 'col_01',''),('nor_gl','_n')]:
        out=cache/(key+suffix+'.jpg')
        if out.exists():continue
        media=urls[name]['1k']['jpg']
        image=read(media['url'])
        if hashlib.md5(image).hexdigest()!=media['md5']:
            raise ValueError('Checksum mismatch for '+key)
        out.write_bytes(image)

if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--cache',type=Path,default=Path('/tmp/meridian-materials'))
    parser.add_argument('--size',type=int,default=640)
    parser.add_argument('--land',action='store_true')
    args=parser.parse_args()
    if args.land:sources=terrain
    cache=args.cache
    cache.mkdir(exist_ok=True,parents=True)
    with ThreadPoolExecutor(4) as pool:
        list(pool.map(download,sources))
    n=args.size
    pad=n//40
    atlas=Image.new('RGB',(n*4,n*4))
    profile=atlas.copy()
    for i,key in enumerate(sources):
        tex=Image.open(cache/(key+'.jpg')).convert('RGB')
        tile=tex.resize((n-2*pad,)*2,Image.Resampling.LANCZOS)
        raw=np.asarray(tile)
        # Normalize each material to middle grey while preserving its color variations.
        rgb=np.clip(raw*(128/raw.mean(axis=(0,1))),0,255)
        if args.land:
            luma=rgb[:,:,[0]]*.28+rgb[:,:,[1]]*.58+rgb[:,:,[2]]*.14
            rgb=rgb*.39+luma*.61
        rgb=rgb.astype(np.uint8)
        wrapped=np.pad(rgb,[(pad,pad),(pad,pad),(0,0)],mode='wrap')
        atlas.paste(Image.fromarray(wrapped),(i%4*n,i//4*n))
        normal=Image.open(cache/(key+'_n.jpg')).convert('RGB')
        tile=normal.resize((n-2*pad,)*2,Image.Resampling.LANCZOS)
        wrapped=np.pad(np.asarray(tile),[(pad,pad),(pad,pad),(0,0)],mode='wrap')
        profile.paste(Image.fromarray(wrapped),(i%4*n,i//4*n))
        print(i,key,int(raw.mean()))
    atlas.save('assets/soil.webp' if args.land else 'assets/mill.webp',quality=83 if args.land else 87,method=6)
    profile.save('assets/roughed.webp' if args.land else 'assets/relief.webp',quality=74 if args.land else 82,method=6)
