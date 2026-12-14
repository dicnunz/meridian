"""Bind a selection of CC0 MakeHuman clothing to Meridian's rigs.

Only garment shapes, shoes, hands, forearms and the small areas visible
at a neckline or ankle are exported for the fully clothed residents.
"""
from collections import defaultdict
from subprocess import run
from pathlib import Path
import io,re,struct,hashlib
from zipfile import ZipFile
import numpy as np
from PIL import Image
from portraits import system
from faces import source
P=Path('/tmp/meridian-faces')
CLOTHES=['male_casualsuit02','male_casualsuit03','male_casualsuit05','male_casualsuit06','male_elegantsuit01','male_worksuit01','female_casualsuit01','female_sportsuit01']
SHOES=['shoes01','shoes02','shoes03','shoes05']

def readmodel(cache):
    verts=[]
    joints=defaultdict(list)
    quads=[]
    for line in source(cache,'3dobjs/base.obj').read_text().splitlines():
        f=line.split()
        if len(f)<2:continue
        if f[0]=='g':group=f[1]
        if f[0]=='v':verts.append([float(x) for x in f[1:4]])
        if f[0]=='f':
            indices=[int(x.split('/')[0])-1 for x in f[1:]]
            if group=='body':quads.append(indices)
            if group.startswith('joint-'):joints[group[6:]].extend(indices)
    assert len(verts)==19158
    return np.array(verts),np.array(quads),{name:np.unique(v) for name,v in joints.items()}

def avatar(cache,model,build):
    base,quads,joints=model
    p=base.copy()
    for origin in ['african','asian','caucasian']:
        morph=np.loadtxt(source(cache,'targets/macrodetails/'+origin+'-'+build+'-young.target'))
        p[morph[:,0].astype(int)]+=morph[:,1:]/3
    return p,quads,{key:p[index].mean(0) for key,index in joints.items()}


def item_files(archive,name):
    path='clothes/'+name+'/'
    material=archive.read(path+name+'.mhmat').decode()
    binding=archive.read(path+name+'.mhclo').decode()
    assert 'explicitly released as CC0' in material
    assert 'explicitly released as CC0' in binding
    obj=next(l.split()[1] for l in binding.splitlines() if l.startswith('obj_file '))
    return path,material,binding,archive.read(path+obj).decode()

def material_tile(archive,name,size=754):
    path,material,_,_=item_files(archive,name)
    def sampler(prop,mode='RGB'):
        match=next((l.split()[1] for l in material.splitlines() if l.startswith(prop+' ')),None)
        if not match:return None
        tex=Image.open(io.BytesIO(archive.read(path+match)))
        return np.array(tex.convert(mode).resize((size,size),Image.Resampling.LANCZOS),dtype='float32')
    col=sampler('diffuseTexture')
    ao=sampler('aomapTexture','L')
    norms=sampler('normalmapTexture')
    # Continue the original weave across the chest panels. The printed
    # emblems on the reference fabrics are not part of the station's dress.
    patch={
        'male_casualsuit02':(178,56,21,-124,0),
        'female_casualsuit01':(251,75,27,-149,0),
        'male_casualsuit06':(173,53,36,-4,24),
    }.get(name)
    if patch:
        px,py,r,dx,dy=patch
        Y,X=np.indices(col.shape[:2],dtype='float32')*320/size
        radius=(np.hypot(X-px,Y-py) if name!='male_casualsuit06' else
                np.maximum(abs(X-px),abs(Y-py)*2.94))
        w=(1.-ease(r-2,r+2,radius))[:,:,None]
        moved=np.roll(col,(-round(dy*size/320),-round(dx*size/320)),axis=(0,1))
        col=col*(1.-w)+moved*w
        if ao is not None:ao=np.roll(ao,(-round(dy*size/320),-round(dx*size/320)),axis=(0,1))*w[:,:,0]+ao*(1.-w[:,:,0])
        if norms is not None:norms=np.roll(norms,(-round(dy*size/320),-round(dx*size/320)),axis=(0,1))*w+norms*(1.-w)
        if name=='male_casualsuit06':
            # Also remove the small reverse and sleeve marks on white cotton.
            light=np.ptp(col,axis=2)
            area=(Y<118)&(abs(Y-54)<19)&(light>11)
            gray=np.max(col,axis=2)
            col[area]=np.maximum(gray[area,None],184)
    if ao is not None:col*=(.494+.506*(ao[:,:,None]/255.))
    if norms is None:
        norms=np.zeros_like(col)+[128,128,255]
    return np.uint8(np.rint(col)),np.uint8(np.rint(norms))

def garment_mesh(archive,name,p):
    path,mat,bindings,obj=item_files(archive,name)
    dim=[]
    for k,axis in enumerate('xyz'):
        data=next(l.split()[1:] for l in bindings.splitlines() if l.startswith(axis+'_scale'))
        a,b,s=data
        dim.append(abs(p[int(a),k]-p[int(b),k])/float(s))
    weights=[]
    for l in bindings.split('verts 0')[-1].splitlines():
        if l.startswith(('delete_verts','delete_verts 0','delete verts')):break
        f=l.split()
        if not f or not f[0].isdigit():continue
        if len(f)==9:weights.append(list(map(float,f)))
        if len(f)==1:weights.append([int(f[0])]*3+[1,0,0,0,0,0])
    w=np.array(weights)
    coords=np.sum(p[w[:,:3].astype(int)]*w[:,3:6,None],axis=1)+w[:,6:]*dim
    uv=[];corners=[]
    for l in obj.splitlines():
        if l.startswith('vt '):uv.append(list(map(float,l.split()[1:3])))
        if not l.startswith('f '):continue
        f=[[int(i)-1 for i in k.split('/')[:2]] for k in l.split()[1:]]
        for j in range(1,len(f)-1):corners.extend([f[0],f[j],f[j+1]])
    pairs,index=np.unique(corners,axis=0,return_inverse=True)
    assert len(weights)==obj.count('\nv '),(name,len(weights),obj.count('\nv '))
    return coords[pairs[:,0]],index.reshape(-1,3),np.array(uv)[pairs[:,1]]

def measure(p,j):
    root=j['l-upper-leg']*[0,1,1]
    factor=.431/(j['l-shoulder'][1]-root[1])
    return (p-root)*factor,{key:(v-root)*factor for key,v in j.items()}

def survey(cache):
    model=readmodel(cache)
    with ZipFile(cache/'system.zip') as z:
        for kind in ['male','female']:
            p,_,j=avatar(cache,model,kind)
            pp,jj=measure(p,j)
            print(kind,{k:jj['l-'+k].round(3).tolist() for k in ('upper-leg','ankle','shoulder','elbow','hand')})
            for name in CLOTHES+SHOES:
                points,tri,uv=garment_mesh(z,name,p)
                u,_=measure(points,j)
                print(name,len(u),np.round(u.min(0),2),np.round(u.max(0),2),np.round([uv.min(),uv.max()],2))


def materials(archive):
    # Leave a seven pixel gutter for hardware mipmaps and grazing angles.
    color=Image.new('RGB',(3072,2304))
    detail=Image.new('RGB',color.size)
    for i,name in enumerate(CLOTHES+SHOES):
        albedo,relief=material_tile(archive,name)
        for layer,source in [(color,albedo),(detail,relief)]:
            tile=np.pad(source,((7,7),(7,7),(0,0)),mode='edge')
            layer.paste(Image.fromarray(tile),(768*(i%4),768*(2-i//4)))
        print('texture',name)
    color.save('assets/wardrobe.webp',quality=88,method=5)
    detail=detail.resize((1536,1152),Image.Resampling.LANCZOS)
    detail.save('assets/creases.webp',quality=85,method=5)


def ease(a,b,x):
    t=np.clip((x-a)/(b-a),0.,1.)
    return t*t*(3.-2.*t)

def rest_points(points,start,end,origin,l,thickness=1.):
    # Untwist the A-pose into the neutral direction of a game limb.
    d=end-start
    length=np.linalg.norm(d)
    z=d/length
    down=np.array([0,-1,0.])
    k=np.cross(z,down)
    a,b,c=k
    skew=np.array([[0,-c,b],[c,0,-a],[-b,a,0.]])
    rotation=np.eye(3)+skew+(skew@skew)/(1+np.dot(z,down))
    q=(points-start)@rotation.T
    u=-q[:,1]/length
    q*=thickness
    q[:,1]=-l*u
    return q+origin,u

def bind(vertices,j,kind,shoes=False,skin=False):
    raw=vertices.copy()
    sign=np.sign(raw[:,0])
    left=sign>0
    raw[:,0]=abs(raw[:,0])
    x,y,z=raw.T
    shoulder,elbow,wrist,hip,knee,ankle=[j['l-'+k] for k in ('shoulder','elbow','hand','upper-leg','knee','ankle')]
    bones=np.zeros((len(raw),15))
    body=np.zeros_like(raw)
    female=kind=='female'
    torsoWidth=1.036 if not female else 1.097
    body[:,0]=x*torsoWidth
    body[:,1]=y+.904
    body[:,2]=z-(shoulder[2]-.008)*ease(.04,.431,y)
    # Transition from chest to upper arm outwards across the deltoid.
    arm,top=rest_points(raw,shoulder,elbow,[.19,1.335,.008],.303,1.052)
    fore,bottom=rest_points(raw,elbow,wrist,[.19,1.032,.008],.259,1.039)
    articulation=ease(.816,1.149,(top+bottom+1)*.5)
    end=ease(.927,1.124,bottom)
    lower=fore.copy()
    # Reduce the angle of the fingers relative to the relaxed wrist.
    advance=np.clip(bottom-1.,0,1)
    lower[:,2]-=advance*.031
    lower[:,1]+=advance*.039
    lower[:,0]+=advance*.027
    armPose=arm+(lower-arm)*articulation[:,None]
    # A tilted boundary follows the armpit, so the inside of the sleeve
    # shares a line of vertices with the torso during the arm swing.
    frontier=shoulder[0]*.926+.08*np.clip(.44-y,-.12,.25)
    sleeve=ease(frontier-.038,frontier+.064,x)*ease(.053,.147,y)
    sleeve=np.maximum(sleeve,ease(.246,.286,x))
    if skin:sleeve=np.ones(len(x))
    if shoes:sleeve=np.zeros(len(x))
    torso=body+(armPose-body)*sleeve[:,None]
    # The trousers keep a belt line attached to the pelvis. Separate
    # the left and right leg influences gradually below the inseam.
    upper,thigh=rest_points(raw,hip,knee,[.094,.904,0],.437,1.021)
    shin,calf=rest_points(raw,knee,ankle,[.094,.467,0],.43,1.019)
    joint=ease(.804,1.14,(thigh+calf+1)*.5)
    lower=upper+(shin-upper)*joint[:,None]
    leg=(1-ease(-.131,.058,y))*np.maximum(ease(.009,.083,x),1-ease(-.178,-.089,y))
    if skin:leg=np.zeros(len(x))
    belt=1-ease(.031,.18,y)
    final=torso*(1.-leg[:,None])+lower*leg[:,None]
    i=np.arange(len(x))
    side=left.astype(int)*3
    bones[:,0]=(1.-sleeve)*(1.-leg)*(1.-belt)
    bones[:,1]=(1.-sleeve)*(1.-leg)*belt
    bones[i,side+3]=leg*(1.-joint)
    bones[i,side+4]=leg*joint
    bones[i,side+9]=sleeve*(1.-articulation)
    bones[i,side+10]=sleeve*articulation*(1-end)
    bones[i,side+11]=sleeve*articulation*end
    if skin:
        # Draw the proximal end just inside the sleeve seam.
        taper=1.-.209*ease(1.126,1.225,final[:,1])
        final[:,0]=.19+(final[:,0]-.19)*taper
        final[:,2]=.008+(final[:,2]-.008)*taper
    if not skin and not shoes:
        hem=1-ease(.058,.23,final[:,1])
        final[:,1]+=.032*hem
        final[:,0]+=(final[:,0]-.094)*.096*hem
        final[:,2]+=final[:,2]*.096*hem
    if shoes:
        # Anchor the sole at the pavement. The sock blends at the ankle.
        shoe=raw-ankle
        shoe[:,0]*=1.03 if not female else 1.064
        shoe[:,0]+=.094
        shoe[:,1]=(shoe[:,1]-shoe[:,1].min())*.968+.002
        shoe[:,2]*=1.021 if not female else 1.142
        flex=ease(.086,.166,shoe[:,1])
        final=shoe+(shin-shoe)*flex[:,None]
        sock=ease(.086,.139,shoe[:,1])
        final[:,0]-=(final[:,0]-.094)*.3*sock
        final[:,2]*=1.-.285*sock
        bones[:]=0
        bones[i,side+4]=flex
        bones[i,side+5]=1-flex
    final[:,0]*=sign
    indices=np.argsort(-bones,axis=1)[:,:2]
    weights=np.take_along_axis(bones,indices,axis=1)
    weights/=weights.sum(axis=1,keepdims=True)
    assert np.isfinite(weights).all()
    return final,np.column_stack((indices,np.rint(weights[:,1]*255))).astype(np.int16)

def hands(data,joints):
    vertices,quads=data
    center=vertices[quads].mean(1)
    x,y,z=center.T
    # Keep only wrist, hand and forearm geometry. Start just inside
    # the short sleeves, and tag proximal loops for long-sleeved wear.
    include=(abs(x)>joints['l-shoulder'][0]+.026)&(y>-.003)
    quads=quads[include]
    tri=np.concatenate((quads[:,[0,1,2]],quads[:,[2,3,0]]))
    ref,ids=np.unique(tri,return_inverse=True)
    return vertices[ref],ids.reshape(-1,3)

def compact(points,tri,uv,pose):
    assert np.max(abs(points))<1.638
    assert len(points)<65535 and len(tri)<65535
    joints=pose[:,0]+16*pose[:,1]+256*pose[:,2]
    array=np.column_stack([np.rint(points*20000),np.rint(uv*65535),joints])
    head=struct.pack('<HH',len(points),len(tri))
    return head+array.astype('<u2').tobytes()+tri.astype('<u2').tobytes()

def running_top(p,tri,uv,pose):
    # Join the hem of the athletic top to the waist of the leggings.
    # Follow the original seam so no light shows between the fabrics.
    edgeList=np.concatenate([tri[:,[k,(k+1)%3]] for k in range(3)])
    v,ref=np.unique(p.round(5),axis=0,return_inverse=True)
    k,first,count=np.unique(np.sort(ref.flatten()[edgeList]),axis=0,return_index=True,return_counts=True)
    edges=edgeList[first[count==1]]
    i=p[edges].mean(axis=1)
    edges=edges[(i[:,1]>1.118)&(i[:,1]<1.22)&(abs(i[:,0])<.1479)]
    assert len(edges)==40
    start=np.unique(edges)
    ring=np.zeros(len(p),int)
    ring[start]=np.arange(len(start))
    angle=np.arctan2(p[start,0]/.13,(p[start,2]-.028)/.087)
    layers=[p];textures=[uv];faces=[tri];weights=[pose]
    previous=np.arange(len(p))
    for h,width,depth,front,level in [
        (1.128,.132,.092,.027,0),
        (1.123,.132,.094,.023,0),
        (1.081,.135,.094,.018,.18),
        (1.041,.14,.099,.016,.51),
        (1.005,.157,.108,.01,.816),
        (.974,.172,.117,.007,1.),
        (.945,.174,.119,.006,1.),
        (.943,.17,.116,.006,1.),
        (.949,.159,.102,.006,1.),
    ]:
        current=sum(len(x) for x in layers)+ring
        layers.append(np.stack([width*np.sin(angle),np.full(len(angle),h),front+depth*np.cos(angle)],axis=1))
        a,b=edges.T
        faces.append(np.stack([previous[b],previous[a],current[a]],axis=1))
        faces.append(np.stack([current[a],current[b],previous[b]],axis=1))
        mapped=uv[start].copy()
        mapped[:,0]+=(1.177-h)*.507
        mapped[:,1]=np.clip(mapped[:,1],.612,.90)
        textures.append(mapped)
        weights.append(np.tile([0,1,round(255*level)] if level<.5 else [1,0,round(255*(1-level))],(len(start),1)))
        previous=current
    return tuple(np.concatenate(data) for data in (layers,faces,textures,weights))

def build_clothes(archive,cache):
    model=readmodel(cache)
    result=[]
    for kind in ['male','female']:
        p,q,j=avatar(cache,model,kind)
        base,skeleton=measure(p,j)
        for i,name in enumerate(CLOTHES+SHOES):
            positions,tri,uv=garment_mesh(archive,name,p)
            scaled,_=measure(positions,j)
            rest,weights=bind(scaled,skeleton,kind,shoes=i>=len(CLOTHES))
            if name=='female_sportsuit01':
                rest,tri,uv,weights=running_top(rest,tri,uv,weights)
            uvx=(np.clip(uv,0.,1.)*753+7.5)/768
            mapped=(uvx+[i%4,i//4])/[4.,3.]
            if i<8 and i!=5:
                # The sign of the height stores upper vs lower clothing.
                # Split by connected components so a sleeve swinging past
                # the waist keeps the same cloth dye all the way to its cuff.
                _,v=np.unique(rest.round(5),axis=0,return_inverse=True)
                v=v.flatten()
                adj=v[tri]
                attached=np.zeros(v.max()+1,dtype=bool)
                attached[v[rest[:,1]<.5]]=True
                while True:
                    was=attached.sum()
                    attached[adj[attached[adj].any(axis=1)]]=True
                    if attached.sum()==was:break
                assert .85<rest[attached[v],1].max()<1.08
                rest[attached[v],1]*=-1
            result.append(compact(rest,tri,mapped,weights))
            print(kind,name,len(rest),len(tri),'minmax',np.round([rest[:,1].min(),rest[:,1].max()],3))
        points,tri=hands((base,q),skeleton)
        rest,weights=bind(points,skeleton,kind,skin=True)
        print('hand bounds',np.round([rest.min(0),rest.max(0)],3))
        # Suppress the elbow under the long sleeves.
        for cut in [1.209,.809]:
            use=tri[rest[tri,1].mean(1)<cut]
            v,index=np.unique(use,return_inverse=True)
            result.append(compact(rest[v],index.reshape(-1,3),np.zeros((len(v),2)),weights[v]))
    data=run(['node','tools/tailor.js'],input=b''.join(result),capture_output=True,check=True).stdout
    Path('assets/wardrobe.dat').write_bytes(data)
    print(len(data),'bytes',hashlib.sha256(data).hexdigest())

if __name__=='__main__':
    import argparse
    parser=argparse.ArgumentParser()
    parser.add_argument('--cache',type=Path,default=P)
    parser.add_argument('--geometry-only',action='store_true')
    options=parser.parse_args()
    options.cache.mkdir(exist_ok=True,parents=True)
    with system(options.cache) as archive:
        if not options.geometry_only:materials(archive)
        build_clothes(archive,options.cache)

