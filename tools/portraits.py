"""Prepare head-only details from the MakeHuman system assets (CC0).

Map the original quad corners to their own UVs before triangulating.
No torso, limb or clothing map is kept. Brows and clipped hair use the
barycentric bindings and dimensional scales supplied with each style.
"""
from pathlib import Path
from zipfile import ZipFile
import hashlib, subprocess, io, re
import numpy as np
from PIL import Image, ImageDraw

SYSTEM='https://files.makehumancommunity.org/asset_packs/makehuman_system_assets/makehuman_system_assets_cc0.zip'
DIGEST='b542127a8e25547c7c29c19f2d1d2adb9a664c80396ecd694095dbc8028a0107'
def system(cache):
    archive=cache/'system.zip'
    if not archive.exists():
        subprocess.run(['curl','-fsSL','--max-time','450',SYSTEM,'-o',str(archive)],check=True)
    with open(archive,'rb') as source:
        assert hashlib.file_digest(source,'sha256').hexdigest()==DIGEST
    return ZipFile(archive)

def uv_mesh(source,cache):
    base,tri,shapes,original=source
    # Preserve the upper neck cut and duplicate vertices on UV seams.
    uv=[];faces=[];group=None
    for l in (cache/'base.obj').read_text().splitlines():
        fields=l.split()
        if not fields:continue
        if fields[0]=='g':group=fields[1]
        if fields[0]=='vt':uv.append([float(s) for s in fields[1:3]])
        if fields[0]=='f' and group=='body':
            faces.append([[int(v)-1 for v in f.split('/')[:2]] for f in fields[1:]])
    f=np.array(faces)
    f=f[np.isin(f[:,:,0],original).all(axis=1)]
    pairs,idx=np.unique(f.reshape(-1,2),axis=0,return_inverse=True)
    idx=idx.reshape(-1,4)
    triangles=np.concatenate((idx[:,[0,1,2]],idx[:,[2,3,0]]))
    points=np.searchsorted(original,pairs[:,0])
    assert np.array_equal(points[triangles],tri)
    texcoord=np.array(uv)[pairs[:,1]]
    return (base[points],triangles,shapes[:,points],original[points]),texcoord


def face_atlas(archive,source,texcoord,names):
    _,tri,shapes,_=source
    # The main head island is rotated in the UV map. Mask out the neck,
    # inside of the mouth and eyelids. Other islands are never exported.
    valid=(texcoord[:,0]>.62)&(texcoord[:,1]>.144)
    assert valid.sum()==3203
    uv=(texcoord-[.625,.109375])/[.375,.75]
    uv[~valid]=0.
    assert np.max(uv)<1 and np.min(uv)>=0.
    mask=Image.new('L',(768,1536))
    draw=ImageDraw.Draw(mask)
    px=uv*[768,-1536]+[0,1536]
    for t in tri[np.all(valid[tri],axis=1)]:
        draw.polygon([tuple(coord) for coord in px[t]],255)
    # Extend texture coverage just past the edge so the bilinear filter
    # cannot sample an adjacent island along the ears or mouth.
    from scipy.ndimage import maximum_filter
    mask=Image.fromarray(maximum_filter(np.asarray(mask),size=11))
    image=Image.new('RGB',(2048,3072))
    for i,name in enumerate(names):
        group,body,age=name.split('-')
        key='skins/'+age+'_'+group+'_'+body+'/'
        path=next(n for n in archive.namelist() if n.startswith(key) and n.endswith('.mhmat'))
        config=archive.read(path).decode()
        assert 'explicitly released as CC0' in config
        material=next(line.split()[1] for line in config.splitlines() if line.startswith('diffuseTexture'))
        texture=Image.open(io.BytesIO(archive.read(key+material)))
        assert texture.size==(2048,2048)
        face=texture.crop((1280,288,2048,1824)).convert('RGB')
        region=np.array(face,dtype='float32')
        # Encode deviations from the forehead colour. The final tint and
        # the transition from jaw to neck come from each person's palette.
        forehead=region[719:800,326:354,:].reshape(-1,3)
        tint=np.maximum(30,np.median(forehead,axis=0))
        print('tone',i,name,tuple(map(int,tint)))
        ratio=np.clip(region/tint,.014,1.794)
        data=Image.fromarray(np.uint8(np.rint(ratio*141.)))
        tile=Image.new('RGB',face.size,(141,141,141))
        tile.paste(data,mask=mask)
        image.paste(tile.resize((512,1024),Image.Resampling.LANCZOS),((i%4)*512,(2-i//4)*1024))
    image.save('assets/complexion.webp',quality=91,method=5)
    return np.rint(uv*65535).astype('<u2').tobytes()


STYLES=['short01','short02','short03','short04','bob01','bob02','afro01','ponytail01','braid01','long01',
        'eyebrow001','eyebrow003','eyebrow007','eyebrow011','eyelashes01','eyelashes02']
def read_style(archive,name):
    category='eyebrows' if name.startswith('eyebrow') else 'eyelashes' if name.startswith('eyelashes') else 'hair'
    folder=f'{category}/{name}/'
    prefix=folder+name
    file=archive.read(prefix+'.mhclo').decode()
    mat=archive.read(prefix+'.mhmat').decode()
    assert 'explicitly released as CC0' in file and 'explicitly released as CC0' in mat
    scale=[next(l.split()[1:] for l in file.splitlines() if l.startswith(k+'_scale')) for k in 'xyz']
    anchors=[];vertices=[];corners=[]
    for line in file.split('verts 0')[-1].splitlines():
        words=line.split()
        if not words or not words[0].isdigit():continue
        if len(words)==1:
            anchors.append([int(words[0])]*3+[1,0,0,0,0,0])
        elif len(words)==9:
            anchors.append(list(map(float,words)))
    obj=archive.read(prefix+'.obj').decode()
    for line in obj.splitlines():
        words=line.split()
        if not words:continue
        if words[0]=='vt':vertices.append([float(s) for s in words[1:3]])
        if words[0]=='f':
            face=[[int(x)-1 for x in t.split('/')[:2]] for t in words[1:]]
            for i in range(1,len(face)-1):
                corners.extend([face[0],face[i],face[i+1]])
    assert len(anchors)==obj.count('\nv '),(name,len(anchors),obj.count('\nv '))
    pairs,tri=np.unique(corners,axis=0,return_inverse=True)
    uv=np.array(vertices)[pairs[:,1]]
    table=np.array(anchors)[pairs[:,0]]
    tex=next(l.split()[1] for l in mat.splitlines() if l.startswith('diffuseTexture'))
    im=Image.open(io.BytesIO(archive.read(folder+tex))).convert('RGBA')
    tile=np.array(im.resize((508,508),Image.Resampling.LANCZOS))
    value=np.mean(tile[:,:,:3],axis=-1)
    mid=np.maximum(np.median(value[tile[:,:,3]>96]),9)
    intensity=142.*(value+13)/(mid+13)
    tile[:,:,:3]=np.minimum(255,intensity[:,:,None])
    return np.array(scale,float),uv,table,tri.astype('<u2'),Image.fromarray(tile)

def bindings(archive,shape_library):
    # A style has three support vertices per point. Keep a smaller shared
    # library of just the anchors, instead of twelve copies of every style.
    import struct
    source=[read_style(archive,name) for name in STYLES]
    ids=np.unique(np.concatenate([np.r_[s[:,:2].ravel(),t[:,:3].ravel()] for s,uv,t,tris,image in source])).astype(int)
    library=shape_library(ids)
    print('attachments',len(ids),'anchors across',len(source),'styles')
    print('range',library.min(),library.max())
    assert np.abs(library).max()<1.63
    output=[struct.pack('<HH',len(ids),len(source)),np.rint(library*2e4).astype('<i2').tobytes()]
    atlas=Image.new('RGBA',(2048,2048))
    for i,(s,uv,table,tri,image) in enumerate(source):
        pos=np.searchsorted(ids,table[:,:3]).astype(int)
        binding=np.searchsorted(ids,s[:,:2]).astype(int)
        scale=np.array([np.abs(library[:,a,k]-library[:,b,k])/s[k,2] for k,(a,b) in enumerate(binding)]).T
        # Decimetres to metres, quantised to 0.01 mm.
        offset=np.column_stack((pos,np.rint(table[:,3:5]*4096),np.rint(table[:,6:9]*10000)))
        assert np.max(np.abs(offset))<32767
        assert np.allclose(table[:,3:6].sum(axis=1),1,atol=.001)
        x=i%4; y=i//4
        coords=np.clip(uv,0,1)*507+[x*512+2.5,y*512+2.5]
        output.extend([struct.pack('<HH',len(uv),len(tri)//3),
                       np.rint(scale*1e5).astype('<u2').tobytes(),
                       offset.astype('<i2').tobytes(),
                       np.rint(coords*65535/2048).astype('<u2').tobytes(),tri.tobytes()])
        atlas.paste(image,(x*512+2,(3-y)*512+2))
        print(STYLES[i],len(uv),len(tri)//3)
    atlas.save('assets/locks.webp',quality=83,method=5)
    full=b''.join(output)
    medium=subprocess.run(['node','tools/trim.js'],input=full,capture_output=True,check=True).stdout
    return full+medium

