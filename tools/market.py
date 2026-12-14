"""Pack licensed CC0 scanned produce and market stall accessories."""
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
import numpy as np
from PIL import Image
import json,subprocess,struct,sys
import objects as models

items="""food_avocado_01 food_lime_01 food_lychee_01 food_pears_asian_01 food_pomegranate_01 food_ginger_01 food_kiwi_01 lemon sweet_potato yellow_onion wicker_basket_02 plastic_crate_02 CoffeeCart_01 hamburger_buns carrot_cake strawberry_chocolate_cake brass_vase_04 ceramic_vase_01 planter_pot_clay outdoor_table_chair_set_01 hand_truck painted_wooden_chair_01 worn_metal_rack""".split()
models.items=items
models.selection={3:[1],10:[0],12:[0,1],13:[1]}
budgets=[638,380,384,521,678,721,416,569,650,503,2500,1512,6451,637,2836,3516,1689,1854,953,4896,3441,724,2965]

def acquire(i):
    name=items[i]
    models.acquire(i)
    more=models.layers(i)
    data=models.Geometry(i)
    print(i,name,data.size.round(4),data.counts,len(data.textures),flush=True)
    return data,more

def pack(rows):
    columns=5
    width=416
    pad=5
    colors=Image.new('RGB',(columns*width,columns*width))
    sheet={}
    def place(path,channels):
        if path in sheet:return sheet[path]
        i=len(sheet)
        x,y=(i%columns)*width,(i//columns)*width
        assert y<colors.height
        image=Image.open(path).convert('RGB')
        if channels and '_arm_' in channels.name:
            ao=np.asarray(Image.open(channels).convert('RGB').getchannel(0).resize(image.size),np.float32)/255.
            image=Image.fromarray(np.uint8(np.asarray(image)*(.211+.789*ao[...,None]**.768)))
        raw=np.asarray(image.resize((width-2*pad,width-2*pad),Image.Resampling.LANCZOS))
        colors.paste(Image.fromarray(np.pad(raw,((pad,pad),(pad,pad),(0,0)),mode='edge')),(x,y))
        sheet[path]=(x,y)
        return x,y
    data=models.root/'market.bin'
    with data.open('wb') as target:
        for model,arm in rows:
            vertices,indices=[],[]
            at=0
            for k,p,n,uv,f in model.components:
                x,y=place(model.textures[k],arm.get(k))
                q=np.clip(uv,0,1)
                q[:,0]=(x+pad+(width-2*pad)*q[:,0])/colors.width
                q[:,1]=1.-(y+pad+(width-2*pad)*q[:,1])/colors.height
                vertices.append(np.column_stack([p,n,q]));indices.append(f+at)
                at+=len(p)
            vertices=np.vstack(vertices).astype('<f4')
            indices=np.vstack(indices).astype('<u4')
            scale=min(1.,1.98/abs(vertices[:,:3]).max())
            vertices[:,:3]*=scale
            assert np.isfinite(vertices).all() and np.max(abs(vertices[:,:3]))<2
            target.write(struct.pack('<II3f',len(vertices),len(indices),*(model.size*scale)))
            target.write(vertices.tobytes())
            target.write(indices.tobytes())
    colors.save('assets/bushels.webp',quality=88,method=5)
    subprocess.run(['node','tools/reduce.js',str(data),'assets/market.dat',json.dumps(budgets)],check=True)

if __name__=='__main__':
    with ThreadPoolExecutor(3) as pool:
        rows=list(pool.map(acquire,range(len(items))))
    print('Material count',len(set(s for m,_ in rows for s in m.textures.values())))
    if '--survey' not in sys.argv:pack(rows)

