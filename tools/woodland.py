"""Pack CC0 ground flora and debris with two triangle budgets per specimen.
Run from the project root. Source, mask and binary checksums come from the
Poly Haven manifest. Source caches are shared with objects.py.
"""
import json, struct, subprocess
from concurrent.futures import ThreadPoolExecutor

import numpy as np
from PIL import Image
from scipy.ndimage import distance_transform_edt

import objects as ob

keys = [
    'fern_02', 'nettle_plant', 'grass_bermuda_01', 'grass_medium_01',
    'grass_medium_02', 'weed_plant_02', 'dry_branches_medium_01', 'flower_empodium',
]
# species, node, triangle budget
specimens = [
    (0,0,1540), (0,2,780), (1,4,1300), (2,5,20), (2,12,194),
    (3,3,260), (3,15,62), (4,0,322), (5,0,554), (6,1,892),
    (7,4,244), (3,13,28), (2,16,12), (3,4,267)
]
offset=len(ob.items)
ob.items.extend(keys)
side=672
path=ob.root/'forest.bin'

def material(index):
    item=offset+index
    key=ob.items[item]
    if not (ob.root/key/'sources.json').exists():ob.inspect(key)
    _,_,_,channels,files=ob.inventory(item)
    assert len(channels)==1
    color=Image.open(files[next(iter(channels.values()))]).convert('RGB')
    alpha=None
    maps=ob.root/key/'detail.json'
    if not maps.exists():maps.write_bytes(ob.load_url('https://api.polyhaven.com/files/'+key))
    desc=json.loads(maps.read_bytes())
    if 'Alpha' in desc:
        channel=ob.get(key,desc['Alpha']['1k']['png'])
        alpha=Image.open(channel).convert('L')
    data=np.asarray(color,dtype=np.float32)
    occlusion=ob.layers(item)
    if 0 in occlusion:
        mask=Image.open(occlusion[0]).convert('RGB').getchannel(0)
        source=np.asarray(mask,dtype=np.float32)/255
        data*=.65+.35*source[...,None]
    if alpha:
        # Fill a small collar beyond each cutout so interpolation doesn't
        # pick up the unused black border around narrow stems.
        invisible=np.array(alpha)<104
        dist,refs=distance_transform_edt(invisible,return_indices=True)
        u= (dist<8) & invisible
        data[u]=data[refs[0][u],refs[1][u]]
    tex=Image.fromarray(data.astype('uint8'),'RGB').resize((side,side),Image.Resampling.LANCZOS)
    if alpha:
        coverage=alpha.resize((side,side),Image.Resampling.LANCZOS)
        tex.putalpha(coverage)
    return tex.convert('RGBA')

def sample(stream,index,node,budget):
    item=offset+index
    ob.selection[item]=[node]
    g=ob.Geometry(item)
    assert len(g.components)==1
    _,p,n,uv,faces=g.components[0]
    v=uv.copy()
    assert np.all((v>=-.007)&(v<=1.007))
    v=np.clip(v,.002,.998)
    v[:,0]=(index%4+v[:,0])/4
    v[:,1]=1-(index//4+v[:,1])/2
    vertices=np.column_stack([p,n,v]).astype('<f4')
    stream.write(struct.pack('<II3f',len(vertices),len(faces),*g.size))
    stream.write(vertices.tobytes())
    stream.write(faces.astype('<u4').tobytes())

if __name__=='__main__':
    atlas=Image.new('RGBA',(side*4,side*2))
    with ThreadPoolExecutor(4) as pool:
        for index,tex in enumerate(pool.map(material,range(len(keys)))):
            atlas.paste(tex,(side*(index%4),side*(index//4)))
    with open(path,'wb') as stream:
        for spec in specimens:sample(stream,*spec)
    targets=[limit for key,node,limit in specimens]
    subprocess.run(['node','tools/reduce.js',str(path),'assets/woodland.dat',json.dumps(targets)],check=True)
    atlas.save('assets/bracken.webp',quality=89,method=6,exact=True)

