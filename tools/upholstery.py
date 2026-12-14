"""Meter-scale mesh library for the homes. Regeneration is optional."""
from concurrent.futures import ThreadPoolExecutor
import struct
import json
from pathlib import Path
import subprocess
import numpy as np
from PIL import Image
import objects as library

items = """sofa_02 sofa_03 Sofa_01 painted_wooden_sofa throw_pillows_01
desk_lamp_arm_01 book_encyclopedia_set_01 dining_chair_02 dining_table
modern_coffee_table_01 CoffeeTable_01 modern_arm_chair_01 potted_plant_02 GothicBed_01
alarm_clock_01 electric_stove ClassicNightstand_01 modern_ceiling_lamp_01
Television_01 side_table_01 wooden_bookshelf_worn""".split()
budgets=[2880,4880,3760,3146,2650,2450,2970,3204,1160,2230,3830,3490,6140,4860,1760,3980,1780,2140,1960,1510,3780]
cols,rows,side=6,4,512
library.items=items
library.selection={4:[1],6:list(range(8))}
def acquire(i):
    key=items[i]
    library.acquire(i)
    extra=library.layers(i)
    if i in [1,12]:
        folder=library.root/key
        detail=folder/'detail.json'
        if not detail.is_file():
            detail.write_bytes(library.load_url('https://api.polyhaven.com/files/'+key))
        data=json.loads(detail.read_text())
        for tag in data:
            if 'alpha' in tag.lower() or 'opacity' in tag.lower():
                extra['opacity']=library.get(key,data[tag]['1k']['png'])
                break
    return extra

if __name__=='__main__':
    with ThreadPoolExecutor(3) as pool:
        extras=list(pool.map(acquire,range(len(items))))
    for i,extra in enumerate(extras):
        print(items[i], [path.name for path in extra.values()])


    stream=library.root/'furnishings.bin'
    sheets={}
    canvas=Image.new('RGBA',(cols*side,rows*side))
    pad=4
    def insert(path,i,k):
        if path in sheets:
            return sheets[path]
        extra=extras[i]
        n=len(sheets)
        assert n<cols*rows
        u,v=n%cols*side,n//cols*side
        sheets[path]=(u,v)
        raw=Image.open(path).convert('RGB')
        if k in extra and '_arm_' in extra[k].name:
            ao=np.asarray(Image.open(extra[k]).convert('RGB').getchannel(0).resize(raw.size),np.float32)/255
            raw=Image.fromarray(np.uint8(np.asarray(raw)*(.18+.82*ao[...,None]**.78)))
        raw=raw.convert('RGBA')
        if 'opacity' in extra and (i==1 or 'leaves' in path.name):
            raw.putalpha(Image.open(extra['opacity']).convert('L').resize(raw.size))
        a=np.asarray(raw.resize((side-2*pad,side-2*pad),Image.Resampling.LANCZOS))
        canvas.paste(Image.fromarray(np.pad(a,((pad,pad),(pad,pad),(0,0)),mode='edge')),(u,v))
        return (u,v)
    with stream.open('wb') as fh:
        for i,name in enumerate(items):
            model=library.Geometry(i)
            vertices,indices=[],[]
            first=0
            for k,p,n,uv,f in model.components:
                if i in (14,15) and k==1:continue
                x,y=insert(model.textures[k],i,k)
                q=uv.copy().clip(0,1)
                q[:,0]=(x+pad+(side-2*pad)*q[:,0])/(cols*side)
                q[:,1]=1.-(y+pad+(side-2*pad)*q[:,1])/(rows*side)
                vertices.append(np.column_stack([p,n,q]))
                indices.append(f+first)
                first+=len(q)
            vertices=np.vstack(vertices).astype('<f4')
            indices=np.vstack(indices).astype('<u4')
            # Heights share a signed sixteen-bit, 1/16384 metre scale.
            scale=min(1.,1.989/abs(vertices[:,:3]).max())
            vertices[:,:3]*=scale
            model.size*=scale
            assert abs(vertices[:,:3]).max()<2
            fh.write(struct.pack('<II3f',len(vertices),len(indices),*model.size))
            fh.write(vertices.tobytes())
            fh.write(indices.tobytes())
    canvas.save('assets/velvet.webp',quality=88,method=6)
    subprocess.run(['node','tools/reduce.js',str(stream),'assets/furnishings.dat',json.dumps(budgets)],check=True)

