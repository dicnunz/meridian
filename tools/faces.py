"""Prepare custom head shapes for the clothed adult walkers.

The MakeHuman hm08 base and adult shape targets are CC0. Each input file
contains its own public-domain declaration. Only the faces and upper neck
are packed here. Arms, clothing, hair and the rigs are procedural.
"""
from pathlib import Path
from collections import defaultdict
import argparse, subprocess, itertools, hashlib
import numpy as np

commit='a8bc2d54ff0ac92e78ff71431b1023eda42bf482'
root='https://raw.githubusercontent.com/makehumancommunity/makehuman/'+commit+'/makehuman/data/'
variants=['-'.join(shape) for shape in itertools.product(('african','asian','caucasian'),('male','female'),('young','old'))]
def source(cache,name):
    path=cache/Path(name).name
    if not path.exists():
        subprocess.run(['curl','-fsSL','--max-time','90',root+name,'-o',str(path)],check=True)
    if 'explicitly released as CC0' not in path.read_text()[:580]:raise ValueError('Missing license for '+path.name)
    return path
def collar_weights(tri,n):
    # Find the open neck boundary on the body mesh, before UV seams
    # create duplicate corners. The first five rows follow the torso.
    edges=np.concatenate((tri[:,[0,1]],tri[:,[1,2]],tri[:,[2,0]]))
    edge,count=np.unique(np.sort(edges,axis=1),axis=0,return_counts=True)
    rim=np.unique(edge[count==1])
    assert len(rim)==48
    level=np.full(n,5,dtype=int)
    level[rim]=0
    for i in range(4):
        next_ring=np.unique(tri[level[tri].min(1)==i])
        level[next_ring]=np.minimum(i+1,level[next_ring])
    return level

def load(cache,anchors=None):
    # The mesh base indexes from 1, the shape deltas index from 0.
    groups=defaultdict(list)
    group=''
    v=[]
    for line in source(cache,'3dobjs/base.obj').read_text().splitlines():
        fields=line.split()
        if not fields:continue
        if fields[0]=='g':group=fields[1]
        if fields[0]=='v':v.append([float(x) for x in fields[1:]])
        if fields[0]=='f':groups[group].append([int(s.split('/')[0])-1 for s in fields[1:]])
    v=np.array(v)
    indices=np.array(groups['body'])
    indices=indices[np.min(v[indices][:,:,1],axis=1)>5.79]
    remap,indices=np.unique(indices.reshape(-1),return_inverse=True)
    quad=indices.reshape(-1,4)
    tri=np.concatenate((quad[:,[0,1,2]],quad[:,[2,3,0]]))
    level=collar_weights(tri,len(remap))
    def shape(name):
        p=v.copy()
        if name:
            delta=np.loadtxt(source(cache,'targets/macrodetails/'+name+'.target'))
            p[delta[:,0].astype(int)]+=delta[:,1:]
        # Register all shapes on the centerline between the eyes.
        eye=np.mean(p[np.unique(groups['joint-l-eye'])],axis=0)
        s=.0315/eye[0]
        if anchors is not None:
            return (p[anchors]-[0,eye[1],eye[2]])*s+[0,.125,.0795]
        q=(p[remap]-[0,eye[1],eye[2]])*s+[0,.125,.0795]
        overlap=np.clip((.022-q[:,1])/.084,0,1)
        q[:,2]+=overlap*.03
        q[:,0]*=1-.16*overlap
        # Shape the neck to meet a shirt or a jacket. The narrowest
        # point sits just under the jaw. Centre the base in the collar.
        for i in range(5):
            m=level==i
            r=q[m]
            angle=np.arctan2(r[:,0],r[:,2]+.003)
            k=[1.,.82,.61,.374,.143][i]
            sx=[.061,.049,.046,.046,.048][i]
            sy=[-.082,-.055,-.034,-.015,.004][i]
            target=np.stack((np.sin(angle)*sx,np.full(len(angle),sy),np.cos(angle)*sx*.958-.012),axis=1)
            q[m]=r*(1.-k)+target*k
        return q
    shapes=np.array([shape(n) for n in variants])
    if anchors is not None:return shapes
    return v[remap],tri,shapes,remap

def normals(p,t):
    n=np.zeros_like(p)
    a,b,c=p[t].transpose(1,0,2)
    face=np.cross(b-a,c-a)
    for i in range(3):np.add.at(n,t[:,i],face)
    return n/(np.linalg.norm(n,axis=1,keepdims=True)+.0000001)
def surface(base,tri):
    x,y,z=base.T;x=abs(x)
    # Shape-dependent vertex shading at the lips, nasolabial crease and nostrils.
    n=normals(base,tri)
    exp=np.exp
    front=np.clip((z-1.13)*4.7,0,1)
    lips=exp(-((x/.219)**4+((y-6.645)/.081)**4))*front
    socket=exp(-(((x-.326)/.245)**2+((y-7.282)/.117)**2))*front
    under=exp(-(((x-.218)/.086)**2+((y-6.867)/.165)**2))*front
    hollow=np.clip((-n[:,2]+.32)*.7,0,.48)*front
    cavity=exp(-(((x-.112)/.066)**2+((y-6.798)/.038)**2))*front*np.clip(-n[:,1],0,1)
    side=np.clip((x-.55)/.24,0,1)
    shade=np.clip(1-.18*socket-.087*under-.33*hollow-.5*cavity-.14*side,.27,1)
    beard=np.clip((6.541+.59*x-y)/.105,0,1)*np.clip((z-.231)*2,0,1)
    moustache=np.clip(np.exp(-(((y-6.744)/.057)**2+(x/.217)**4))*front,0,1)
    return np.stack((shade,lips,np.maximum(beard,moustache)),axis=-1)
def compact(source,step):
    base,tri,shapes,remap=source
    attr=surface(base,tri)
    if not step:return tri,shapes,attr
    centers=shapes.mean(0)
    grid=np.round(centers/step)
    _,inverse,count=np.unique(grid,axis=0,return_inverse=True,return_counts=True)
    def merge(data):
        p=np.zeros((len(count),3))
        np.add.at(p,inverse,data)
        return p/count[:,None]
    faces=inverse[tri]
    a,b,c=faces.T
    faces=faces[(a!=b)&(a!=c)&(b!=c)]
    _,indices=np.unique(np.sort(faces),axis=0,return_index=True)
    return faces[indices],np.array([merge(s) for s in shapes]),merge(attr)

def packed(data):
    tri,shapes,attr=data
    assert np.abs(shapes).max()<.32767
    values=[np.array([shapes.shape[1],len(tri),shapes.shape[0]],'<u2'),
            tri.astype('<u2'),np.round(attr*4095).astype('<u2'),np.round(shapes*100000).astype('<i2')]
    print('vertices',shapes.shape[1],'triangles',len(tri))
    return b''.join(v.tobytes() for v in values)
def expression(cache, source_mesh, group, names):
    base,tri,shapes,remap=source_mesh
    subset=cache/group
    subset.mkdir(exist_ok=True)
    position=np.zeros((remap.max()+1,3))
    for name in names:
        path=source(subset,'targets/expression/units/'+group+'/'+name+'.target')
        delta=np.loadtxt(path)
        delta=delta[delta[:,0]<len(position)]
        position[delta[:,0].astype(int)]+=delta[:,1:]
    reference=shapes.mean(0)
    scale=(np.linalg.norm(reference.std(axis=0))/np.linalg.norm(base.std(axis=0)))
    return position[remap]*scale

def motion(cache, source_mesh):
    # Store only the vertices that move. One set of deltas fits all four
    # age/sex variants, since all of them have the same eye registration.
    blocks=[]
    for group in ['african','asian','caucasian']:
        moves=[['eye-left-closure','eye-right-closure'],
               ['mouth-corner-puller'],['mouth-parling'],
               ['eyebrows-left-up','eyebrows-right-up']]
        for names in moves:
            delta=expression(cache,source_mesh,group,names)
            use=np.nonzero(np.linalg.norm(delta,axis=1)>.000024)[0]
            print(group,names[0],len(use),'peaks in mm',np.round(abs(delta[use]).max(0)*1000,1))
            packed=np.column_stack((use,np.rint(delta[use]*1e5))).astype('<i2')
            blocks.append(np.array([len(use)],'<u2').tobytes()+packed.tobytes())
    return b''.join(blocks)

if __name__=='__main__':
    ap=argparse.ArgumentParser()
    ap.add_argument('--cache',type=Path,default=Path('/tmp/meridian-faces'))
    args=ap.parse_args()
    args.cache.mkdir(exist_ok=True,parents=True)
    data=load(args.cache)
    from portraits import system, uv_mesh, face_atlas, bindings
    mapped,texcoord=uv_mesh(data,args.cache)
    with system(args.cache) as archive:
        atlas=face_atlas(archive,mapped,texcoord,variants)
        level=collar_weights(data[1],len(data[0]))[np.searchsorted(data[3],mapped[3])]
        collar=np.rint(np.array([1.,.913,.692,.419,.178,0.])[level]*65535).astype('<u2').tobytes()
        styles=bindings(archive,lambda ids:load(args.cache,ids))
    encoded=packed(compact(mapped,0))+packed(compact(data,.014))+motion(args.cache,mapped)+atlas+collar+styles
    Path('assets/heads.dat').write_bytes(encoded)
    print(len(encoded),'bytes',hashlib.sha256(encoded).hexdigest())
