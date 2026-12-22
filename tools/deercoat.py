"""Build three continuous, retopologized deer hides. Dimensions are metres.

The shape is an implicit blend of elliptical cross-sections. Cloven hooves,
eyes, jaw, antlers, the mobile ears and tail remain separate in doe.js.
Regenerate from the project root with python tools/deercoat.py.
"""
from pathlib import Path
import struct
import numpy as np
from scipy.interpolate import PchipInterpolator
from scipy.ndimage import gaussian_filter
import vtk
from vtk.util.numpy_support import numpy_to_vtk,vtk_to_numpy

spacing=.006
start=np.array([-.288,-.024,-.732])
size=(97,256,291)
z,y,x=np.ogrid[:size[2],:size[1],:size[0]]
x,y,z=[(a*spacing+b).astype('f') for a,b in zip((x,y,z),start)]

def ease(a,b,v):
    t=np.clip((v-a)/(b-a),0.,1.)
    return t*t*(3-2*t)

def section(rows,axis=y,side=0.,ends=(.016,.018),w=1.,d=1.,move=None):
    # Axis length, lateral and vertical radii, then centreline, side.
    p=np.array(rows)
    h=axis
    v=z if axis is y else y
    lo,hi=p[0,0],p[-1,0]
    data=PchipInterpolator(p[:,0],p[:,1:])(np.clip(h,lo,hi)).astype('f')
    width,depth,center=np.moveaxis(data,-1,0)[:3]
    u=x-side if p.shape[-1]<5 else x-data[...,3]
    r=v-center
    if move:u,r=move(u,h,r,width,depth)
    width=width*w;depth=depth*d
    u=u/width
    r=r/depth
    distance=(u*u+r*r)
    distance+=((h-np.clip(h,lo,hi))/np.where(h<lo,ends[0],ends[1]).astype('f'))**2
    np.sqrt(distance,out=distance)
    return (distance-1.)*np.minimum(depth,width)

def merge(a,b,r):
    influence=np.clip(1-np.abs(a-b)/r,0.,1.)
    return np.minimum(a,b)-(.25*r)*influence*influence

def g(a):
    return np.exp(-a*a)

def surface(shape):
    buck=shape==0
    young=shape==2
    def ribcage(u,h,r,width,depth):
        belly=ease(.27,.94,-r/depth)
        ridge=ease(.55,.981,r/depth)
        # Soft hollows at the leading end of the haunch and the
        # individual ribs down the forward half of the barrel.
        flank=g((h+.266-.318*r)/.084)*g((r-.013)/.119)
        ribs=g((h-.038)/.236)*g((r-.027)/.167)*np.cos(94*(h-.336*r+.942*r*r))
        u=u*(1+.12*ridge+.186*belly-.056*ease(-.23,-.6,h)+.06*flank+.011*ribs)
        r=r-.018*ridge*(1+ease(.092,.37,h))-(.077 if young else 0.)*belly
        return u,r
    hide=section([
        [-.646,.077,.099,.832],[-.607,.149,.164,.828],[-.535,.181,.192,.82],
        [-.441,.18,.197,.813],[-.371,.166,.187,.795],[-.24,.148,.181,.788],
        [-.147,.16,.203,.767],[-.035,.177,.212,.756],[.081,.172,.228,.744],
        [.17,.16,.229,.745],[.248,.155,.233,.755],[.327,.144,.232,.774],
        [.409,.132,.204,.782],[.475,.081,.14,.792],[.498,.056,.083,.803]
    ],z,w=1.097 if buck else .796 if young else .96,move=ribcage,ends=(.022,.027))

    # Slender throat and muscular forechest. The volume joins below the
    # shoulder blades so the withers stay rounded in the feeding pose.
    def throat(u,h,r,width,depth):
        r=r-.016*ease(.5,.979,r/depth)*ease(.738,.93,h)
        strap=g((r+.042-.261*(h-1.116))/.032)
        fold=g((r-.084-.226*(h-1.016))/.037)
        u=u*(1+.16*ease(.38,1.,r/depth)-.063*strap+.074*fold)
        return u,r
    neck=section([
        [.713,.102,.137,.342],[.79,.156,.174,.354],[.881,.143,.183,.385],
        [.96,.124,.174,.427],[1.042,.102,.151,.486],[1.127,.087,.124,.529],
        [1.204,.079,.111,.572],[1.274,.078,.095,.59],[1.337,.064,.072,.613],
        [1.359,.051,.043,.628]],w=1.163 if buck else .854 if young else 1.,
        d=1.079 if buck else .874 if young else .989,move=throat,ends=(.051,.029))
    hide=merge(hide,neck,.114)
    def cranium(u,h,r,width,depth):
        face=ease(.041,.975,r/depth)
        orbit=g((h-1.294)/.021)*g((z-.719)/.037)
        brow=g((h-1.327+.22*(z-.724))/.017)*g((z-.706)/.061)
        tear=g((h-1.273+.49*(z-.755))/.011)*g((z-.756)/.022)
        cheek=g((h-1.249+.83*(z-.71))/.065)*g((z-.697)/.051)
        ridge=g((h-1.238+.62*(z-.774))/.027)*g((z-.775)/.046)
        taper=g((z-.822)/.077)*g((h-1.213)/.068)
        crest=g((u-.031)/.02)*g((h-1.25)/.121)
        pad=g((z-.878)/.068)*g((h-1.12)/.026)
        upper=g((h-1.178)/.046)*g((z-.902)/.066)
        nose=ease(.848,.956,z)*(1-ease(1.121,1.172,h))
        u=u*(1+.284*face+.098*orbit-.089*brow+.126*tear-.097*cheek-.054*ridge+.18*taper-.163*pad+.357*nose)
        r=r+.011*crest*face+.018*nose+.012*upper
        return u,r
    head=section([
        [1.096,.041,.038,.899],[1.123,.049,.09,.859],[1.159,.051,.131,.805],
        [1.196,.063,.15,.762],[1.234,.078,.15,.733],[1.262,.09,.154,.7],
        [1.302,.091,.139,.68],[1.355,.084,.108,.647],[1.389,.074,.071,.636],
        [1.405,.051,.052,.627]],w=1.054 if young else 1.,move=cranium,ends=(.019,.018))
    hide=merge(hide,head,.044)
    jaw=section([
        [.642,.037,.056,1.187],[.675,.052,.063,1.181],
        [.717,.057,.064,1.16],[.764,.053,.063,1.144],
        [.805,.047,.054,1.128],[.84,.044,.037,1.112],
        [.865,.042,.024,1.109],[.905,.026,.018,1.111]
    ],z,ends=(.018,.022))
    hide=merge(hide,jaw,.026)
    for s in (-1,1):
        for front in (True,False):
            haunch=([
                [.583,.033,.049,.291,.114],[.607,.043,.064,.297,.115],
                [.646,.048,.084,.312,.119],[.704,.055,.112,.339,.117],
                [.754,.057,.115,.364,.11],[.811,.063,.109,.367,.102],
                [.871,.051,.106,.339,.093],[.918,.033,.088,.286,.071]
            ] if front else [
                [.577,.04,.063,-.283,.127],[.604,.052,.091,-.309,.131],
                [.639,.064,.119,-.342,.133],[.692,.073,.145,-.397,.131],
                [.744,.074,.178,-.429,.119],[.816,.082,.175,-.437,.116],
                [.886,.075,.154,-.443,.11],[.931,.051,.111,-.462,.092],
                [.969,.041,.064,-.452,.078]
            ])
            width=1.095 if buck else .857 if young else 1
            def muscles(u,h,r,width,depth):
                if front:
                    taper=g((r-.036+.516*(h-.761))/.038)*g((h-.785)/.139)
                    crease=g((r-.005+.591*(h-.734))/.024)*g((h-.724)/.131)
                    top=g((r+.066-.296*(h-.725))/.027)*g((h-.766)/.093)
                    return u*(1-.23*taper+.134*crease-.176*top),r
                else:
                    thigh=g((r-.094+.32*(h-.739))/.063)*g((h-.75)/.142)
                    shank=g((r+.069-.359*(h-.737))/.078)*g((h-.743)/.129)
                    crease=g((r-.011+.43*(h-.747))/.044)*g((h-.706)/.109)
                    return u*(1-.201*thigh-.17*shank+.161*crease),r
            upper=section([[h,a,b,c,j*s*(.968 if young else 1.)]for h,a,b,c,j in haunch],
                ends=(.031,.044),move=muscles,w=width,d=.881 if young else 1.)
            hide=merge(hide,upper,.077 if front else .092)
            middle=([
                [.314,.024,.028,.381],[.327,.032,.031,.384],[.359,.029,.036,.376],
                [.424,.028,.042,.355],[.514,.036,.05,.334],[.566,.039,.063,.307],
                [.604,.04,.056,.299],[.634,.034,.047,.309]
            ] if front else [
                [.342,.026,.029,-.512],[.361,.034,.039,-.511],[.4,.035,.057,-.487],
                [.482,.041,.071,-.415],[.54,.054,.084,-.354],[.609,.058,.092,-.318],
                [.646,.057,.084,-.329]
            ])
            mid=section(middle,move=lambda u,h,r,w,d: (u*(1.+.169*g((r/d+.32)/.26)),r),side=s*(.114 if front else .14),ends=(.022,.037),w=width**.71)
            hide=merge(hide,mid,.036 if front else .054)
            h,k,f,j=(.326,.383,.377,.114) if front else (.352,-.513,-.444,.141)
            ankle=.107 if front else .126
            lower=section([
                [.035,.027,.029,f+.023,ankle*s],[.053,.024,.026,f+.011,ankle*s],
                [.08,.026,.029,f-.004,ankle*s],[.105,.022,.024,f-.013,ankle*s],
                [.233,.016,.021,(f+k)*.5-.005,(ankle+j)*.5*s],
                [h-.021,.021,.025,k,s*j],[h,.024,.029,k,s*j],[h+.031,.018,.022,k,s*j]
            ],w=width**.58)
            hide=merge(hide,lower,.021)
    field=gaussian_filter(hide,sigma=.711)
    image=vtk.vtkImageData()
    image.SetSpacing(spacing,spacing,spacing)
    image.SetOrigin(*start)
    image.SetDimensions(*size)
    image.GetPointData().SetScalars(numpy_to_vtk(field.ravel(),deep=True))
    net=vtk.vtkFlyingEdges3D()
    net.SetInputData(image)
    net.SetValue(0,0.)
    net.ComputeNormalsOff()
    net.Update()
    return net.GetOutput()

def articulation(xyz,ids,low):
    # A good fit in the rest pose can still leave a long triangle
    # spanning an entire joint. Split both incident faces together.
    pts=list(xyz)
    tris=[tuple(a) for a in ids.tolist()]
    for stage in range(5):
        longest={}
        for j,f in enumerate(tris):
            for i,a in enumerate(f):
                b=f[(i+1)%3]
                y=min(pts[a][1],pts[b][1])
                if y<.196: cutoff=.054 if low else .041
                elif low and 1.12<y<1.354 and min(pts[a][2],pts[b][2])<.674:cutoff=.068
                elif .694<y<.984 and max(pts[a][2],pts[b][2])>.364:cutoff=.073
                else:continue
                if a<b:
                    distance=np.linalg.norm(pts[a]-pts[b])
                    if distance>cutoff:
                        longest[(a,b)]=distance
        if not longest:break
        needed={}
        for j,f in enumerate(tris):
            for i,a in enumerate(f):
                b=f[(i+1)%3]
                key=(min(a,b),max(a,b))
                if key in longest:
                    needed.setdefault(key,[]).append((j,a,b,f[(i+2)%3]))
        done=set()
        for key in sorted(longest,key=longest.get,reverse=True):
            group=needed[key]
            if any(j in done for j,*_ in group):continue
            u,v=key
            at=len(pts)
            pts.append((pts[u]+pts[v])*.5)
            for j,a,b,c in group:
                tris[j]=(a,at,c)
                tris.append((at,b,c))
                done.add(j)
    return np.asarray(pts),np.array(tris)

def simplify(mesh,n):
    dec=vtk.vtkQuadricDecimation()
    dec.SetInputData(mesh)
    dec.SetTargetReduction(1-n/mesh.GetNumberOfPolys())
    dec.VolumePreservationOn()
    dec.Update()
    result=dec.GetOutput()
    xyz=vtk_to_numpy(result.GetPoints().GetData())
    ids=vtk_to_numpy(result.GetPolys().GetConnectivityArray()).reshape(-1,3)
    xyz,ids=articulation(xyz,ids,n<3200)
    a,b,c=ids.T
    count=np.bincount(ids.ravel(),minlength=len(xyz))
    for coeff in ((.512,-.31,.463,-.22,.42,-.308) if n<3200 else (.367,-.225,.326,-.281)):
        avg=np.zeros_like(xyz,dtype='d')
        for i,j,k in ((a,b,c),(b,c,a),(c,a,b)):
            np.add.at(avg,i,xyz[j]+xyz[k])
        xyz+=coeff*(avg/(2*count[:,None])-xyz)
    a,b,c=xyz[ids].transpose((1,0,2))
    volume=(np.cross(b-a,c-a)*a).sum()/6
    if volume<0:
        ids=ids[:,::-1]
    assert abs(volume)>.05 and len(xyz)<65535
    print(n,len(xyz),len(ids),float(volume),flush=True)
    packed=np.rint(18000*xyz)
    assert np.abs(packed).max()<32766
    return struct.pack('<HH',len(xyz),len(ids))+packed.astype('<i2').tobytes()+ids.astype('<u2').tobytes()

def main():
    pieces=[]
    for i in range(3):
        mesh=surface(i)
        print(i,mesh.GetNumberOfPolys(),flush=True)
        for quality in (2542,4892,16854):
            pieces.append(simplify(mesh,quality))
    path=Path('assets/deer.dat')
    path.write_bytes(b''.join(pieces))
    print(path,path.stat().st_size)

if __name__=='__main__':main()
