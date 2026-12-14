"""Pack CC0 props for a small offline WebGL scene, using metre units."""
from pathlib import Path
import json, subprocess, hashlib, sys
from concurrent.futures import ThreadPoolExecutor

items = [
    'rubber_boots','garden_gloves_01','watering_can_metal_01','garden_hose_wall_mounted_01',
    'mantel_clock_01','wicker_basket_01','food_apple_01','bananas',
    'fishermans_hat','pot_enamel_01','antique_ceramic_vase_01','potted_plant_04',
    'metal_toolbox','wooden_crate_01','wine_barrel_01','wooden_barrels_01',
    'folding_wooden_stool','metal_jerrycan_green','tool_cart','portable_generator',
    'compost_bag_02','watering_can_metal_01','vintage_oil_lamp','metal_tool_chest',
    'boulder_01','rock_07','tree_stump_01','dead_tree_trunk',
    'periwinkle_plant','flower_gazania','flower_heliophila','shrub_01',
    'baseball_01','baseball_bat','wooden_picnic_table','painted_wooden_bench'
]
items[21]='metal_jug'
root=Path('/tmp/meridian-props')
def load_url(url):
    return subprocess.check_output(['curl','-fsSL','--retry','2','--max-time','90',url])
def get(key,entry):
    p=root/key/Path(entry['url']).name
    if not p.is_file() or hashlib.md5(p.read_bytes()).hexdigest()!=entry['md5']:
        data=load_url(entry['url'])
        assert hashlib.md5(data).hexdigest()==entry['md5']
        p.write_bytes(data)
    return p
def inspect(key):
    folder=root/key
    folder.mkdir(exist_ok=True,parents=True)
    info=folder/'sources.json'
    if not info.exists():
        q=json.loads(load_url('https://api.polyhaven.com/files/'+key))
        data=q.get('gltf',{}).get('1k',{}).get('gltf')
        if not data: return key,'no gltf',q.keys()
        info.write_text(json.dumps(data))
    source=json.loads(info.read_text())
    f=get(key,source)
    s=json.loads(f.read_text())
    nodes=s['nodes']
    mat=s['materials']
    meshes=s['meshes']
    assets=[]
    for i,m in enumerate(meshes):
        n=0
        for a in m['primitives']:
            n+=s['accessors'][a['indices']]['count']//3
        assets.append('%s:%s'%(m['name'],n))
    textures=[]
    for m in mat:
        base=m.get('pbrMetallicRoughness',{}).get('baseColorTexture',{}).get('index')
        if base is None:textures.append('solid')
        else:textures.append(s['images'][s['textures'][base]['source']]['uri'])
    return (key,'nodes',len(nodes),'models',len(meshes),assets[:5],textures[:3])

if __name__=='__main__' and '--survey' in sys.argv:
    with ThreadPoolExecutor(4) as pool:
        for query in pool.map(inspect,items):print(*query,flush=True)

# Only include a single specimen where the library supplies variants.
selection={0:[2,3],4:[0],7:[0],15:[0],19:[0],22:[1],28:[1],29:[3],30:[2]}
def inventory(i):
    key=items[i]
    folder=root/key
    if not (folder/'sources.json').exists(): inspect(key)
    source=json.loads((folder/'sources.json').read_text())
    s=json.loads(get(key,source).read_text())
    refs=selection.get(i,list(range(len(s['nodes']))))
    textures={}
    for j in refs:
        node=s['nodes'][j]
        for part in s['meshes'][node['mesh']]['primitives']:
            m=part['material']
            desc=s['materials'][m]
            tex=desc['pbrMetallicRoughness']['baseColorTexture']['index']
            textures[m]=s['images'][s['textures'][tex]['source']]['uri']
    paths={}
    for uri in [s['buffers'][0]['uri'],*set(textures.values())]:
        paths[uri]=get(key,source['include'][uri])
    return key,s,refs,textures,paths

def acquire(i):
    key,s,refs,colors,paths=inventory(i)
    return i,key,len(colors), sum(f.stat().st_size for f in paths.values())

if __name__=='__main__' and '--get' in sys.argv:
    with ThreadPoolExecutor(4) as pool:
        for q in pool.map(acquire,range(len(items))):print(*q,flush=True)

import numpy as np
from scipy.spatial.transform import Rotation
from PIL import Image
import struct
class Geometry:
    def __init__(self,i):
        key,s,refs,colors,paths=inventory(i)
        self.name=key
        self.textures={k:paths[u] for k,u in colors.items()}
        binary=paths[s['buffers'][0]['uri']].read_bytes()
        def value(j):
            a=s['accessors'][j]
            b=s['bufferViews'][a['bufferView']]
            k=b.get('byteOffset',0)+a.get('byteOffset',0)
            n={'SCALAR':1,'VEC3':3,'VEC2':2}[a['type']]
            t={5121:'u1',5123:'<u2',5125:'<u4',5126:'<f4'}[a['componentType']]
            assert 'byteStride' not in b
            return np.frombuffer(binary,t,n*a['count'],k).reshape((-1,n))
        def pose(j,parent=np.eye(4)):
            node=s['nodes'][j]
            m=np.eye(4)
            m[:3,3]=node.get('translation',[0,0,0])
            if 'rotation' in node:m[:3,:3]=Rotation.from_quat(node['rotation']).as_matrix()
            m[:3,:3]*=node.get('scale',[1,1,1])
            if 'matrix' in node:m=np.array(node['matrix']).reshape(4,4).T
            m=parent@m
            yield j,m
            for n in node.get('children',[]):yield from pose(n,m)
        matrices={i:m for root in s['scenes'][s.get('scene',0)]['nodes'] for i,m in pose(root)}
        self.components=[]
        for j in refs:
            node=s['nodes'][j]
            matrix=matrices[j]
            for part in s['meshes'][node['mesh']]['primitives']:
                attrs=part['attributes']
                p=value(attrs['POSITION'])@matrix[:3,:3].T+matrix[:3,3]
                normal=value(attrs['NORMAL'])@np.linalg.inv(matrix[:3,:3])
                normal/=np.maximum(.00001,np.linalg.norm(normal,axis=1,keepdims=True))
                uv=value(attrs['TEXCOORD_0'])
                faces=value(part['indices']).astype(np.int64).reshape((-1,3))
                self.components.append([part['material'],p,normal,uv,faces])
        points=np.vstack([r[1] for r in self.components])
        low,high=points.min(0),points.max(0)
        self.base=.5*(high+low)
        self.base[1]=low[1]
        self.size=high-low
        for r in self.components:r[1]-=self.base
    @property
    def counts(self):
        return sum([len(r[1]) for r in self.components]),sum([len(r[4]) for r in self.components])

if __name__=='__main__' and '--stats' in sys.argv:
    for i,k in enumerate(items):
        record=Geometry(i)
        u=np.vstack([r[3] for r in record.components])
        print(i,k,np.round(record.size,3),record.counts,np.round([u.min(),u.max()],2))

def layers(i):
    key,s,refs,colors,paths=inventory(i)
    out={}
    folder=root/key
    rows=json.loads((folder/'sources.json').read_text())['include']
    for k in colors:
        rough=s['materials'][k]['pbrMetallicRoughness'].get('metallicRoughnessTexture')
        if rough:
            uri=s['images'][s['textures'][rough['index']]['source']]['uri']
            out[k]=get(key,rows[uri])
    if i in (28,30,31):
        f=folder/'detail.json'
        if not f.exists():f.write_bytes(load_url('https://api.polyhaven.com/files/'+key))
        maps=json.loads(f.read_text())
        out['opacity']=get(key,maps['Alpha' if i>28 else 'opacity']['1k']['png'])
    return out

def tiles():
    side=448
    atlas=Image.new('RGBA',(side*7,side*6))
    count=0
    meshdata=(root/'items.bin')
    with meshdata.open('wb') as stream:
        for i,key in enumerate(items):
            g=Geometry(i)
            extra=layers(i)
            slots={}
            for k,path in g.textures.items():
                slots[k]=count
                base=Image.open(path).convert('RGB')
                if k in extra:
                    cover=Image.open(extra[k]).convert('RGB').getchannel(0).resize(base.size)
                    light=np.array(cover).astype(np.float32)/255
                    if light.mean()>.44:
                        color=np.asarray(base)*(.32+.68*light[...,None]**.73)
                        base=Image.fromarray(color.astype(np.uint8))
                if 'opacity' in extra:
                    alpha=Image.open(extra['opacity']).convert('L').resize(base.size)
                    base.putalpha(alpha)
                tex=base.convert('RGBA').resize((side,side),Image.Resampling.LANCZOS)
                atlas.paste(tex,(count%7*side,count//7*side))
                count+=1
            vertices=[]
            triangles=[]
            offset=0
            for k,p,n,u,f in g.components:
                if i==31:
                    # One compact rooted specimen from the row of options.
                    keep=np.all((p[f,0]>-.012)&(p[f,0]<.14),axis=1)
                    used,remap=np.unique(f[keep].ravel(),return_inverse=True)
                    f=remap.reshape(-1,3)
                    p,n,u=p[used],n[used],u[used]
                    low,high=p.min(0),p.max(0)
                    p-=(low+high)*.5
                    p[:,1]+=(high[1]-low[1])*.5
                    g.size=high-low
                u=u.copy()
                u[:,0]=(slots[k]%7+u[:,0])/7
                u[:,1]=1-(slots[k]//7+u[:,1])/6
                vertices.append(np.column_stack([p,n,u]))
                triangles.append(f+offset)
                offset+=len(p)
            packed=np.vstack(vertices).astype('<f4')
            triangles=np.vstack(triangles).astype('<u4')
            assert abs(packed[:,:3]).max()<1.999
            stream.write(struct.pack('<II3f',len(packed),len(triangles),*g.size))
            stream.write(packed.tobytes())
            stream.write(triangles.tobytes())
            print(i,key,np.round(g.size,3),len(packed),len(triangles))
    assert count<=42
    atlas.save('assets/things.webp',quality=88,method=6)
    subprocess.run(['node','tools/reduce.js',str(meshdata)],check=True)
if __name__=='__main__' and '--maps' in sys.argv:
    with ThreadPoolExecutor(4) as pool:
        for result in pool.map(layers,range(len(items))): print(len(result),flush=True)
if __name__=='__main__' and '--pack' in sys.argv:tiles()
