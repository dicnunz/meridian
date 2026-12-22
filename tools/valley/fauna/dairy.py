"""Blend the musculature of the dairy herd and bake three continuous surfaces.
Run from the project root. Metres, y up, z forward. The medial plane is
sampled once. Claws, lashes, muzzle, pinnae and switch are separately rigged.
"""
from pathlib import Path
import argparse
import struct
import numpy as np
from scipy.interpolate import PchipInterpolator
from scipy.ndimage import gaussian_filter
import vtk
from vtk.util.numpy_support import numpy_to_vtk,vtk_to_numpy

args = argparse.ArgumentParser()
args.add_argument('--spacing',type=float,default=.0075)
args.add_argument('--output',default='assets/dairy.dat')
o=args.parse_args()
dx=o.spacing
h=int(np.ceil(.478/dx))
origin=[-h*dx,-.024,-1.167]
size=(2*h+1,int(1.792/dx),int(2.93/dx))
z,y,x=np.ogrid[:size[2],:size[1],:h+1]
x,y,z=[(a*dx+b).astype('f') for a,b in zip((x,y,z),(0,*origin[1:]))]

def ease(a,b,v):
    t=np.clip((v-a)/(b-a),0.,1.)
    return t*t*(3-2*t)

def g(t):
    return np.exp(-t*t)

def loft(rows,axis=y,move=None,ends=(.014,.021)):
    # Vary the two radii, medial depth and distance from the midline.
    profile=np.array(rows)
    lo,hi=profile[0,0],profile[-1,0]
    d=np.clip(axis,lo,hi)
    u,v,centre,*side=np.moveaxis(PchipInterpolator(profile[:,0],profile[:,1:])(d),-1,0).astype('f')
    px=x-side[0] if side else x
    py=(z if axis is y else y)-centre
    if move:
        px,py=move(axis,px,py,u,v)
    f=(px/u)**2+(py/v)**2
    f+=((axis-d)/np.where(axis<lo,ends[0],ends[1]).astype('f'))**2
    np.sqrt(f,out=f)
    return (f-1.)*np.minimum(u,v)

def merge(a,b,w):
    t=np.clip(1-np.abs(a-b)/w,0,1)
    return np.minimum(a,b)-(.25*w)*t*t

def abdomen(lateral,u,r,w,d):
    # Crest, hooks, hollow of the flank, broad sternum, costal arches.
    top=ease(.25,.95,r/d)
    keel=ease(.33,.96,-r/d)
    crest=g(u/.076)*(.032+.038*g((z-.49)/.279))
    pin=g((u-.238)/.115)*g((z+.768)/.159)
    hollow=g((r-.114)/.151)*g((z+.486+.31*r)/.121)
    muscle=g((z+.729-.41*r)/.134)*g((r-.163)/.184)
    ribs=g((z+.088)/.381)*g((r-.079)/.256)*np.cos(55*(z-.34*r-.36*r*r))
    u=u*(1.+top*.279+keel*.087+.082*hollow-.077*muscle-.012*ribs-.081*pin)
    r=r-(.043+.033*g((z-.564)/.252))*keel-top*(crest+.032*pin)+keel*(.027*g((z-.476)/.217)+.009*g((z+.19)/.114))
    return u,r

def chest(a,u,r,w,d):
    low=ease(.36,.846,-r/d)
    # A loose fold of hide below the throat and shallow curved grooves
    # running down to the brisket from the top of the scapula.
    bib=g(u/.054)*g((a-.802)/.247)*low
    fold=g((a-.863+.377*r)/.218)*g((r-.052)/.207)
    u=u*(1+.207*low-.142*ease(.781,.702,a)*ease(.21,-.17,r)-.023*fold*np.sin(82*a+37*r+23*r*r))
    return u,r+.084*bib-.021*ease(.64,.96,r/d)*g(u/.052)

def cheek(a,u,r,w,d):
    face=ease(.068,.925,r/d)
    side=ease(-.09,.06,r)
    step=g((y-1.314)/.129)
    brow=g((y-1.486)/.035)*g((z-1.316)/.073)
    orbit=g((y-1.445)/.03)*g((z-1.33)/.053)
    ridge=g((y-1.379+.351*(z-1.327))/.038)*g((z-1.37)/.112)
    jaw=g((y-1.241+.32*(z-1.305))/.082)*g((z-1.263)/.144)
    u=u*(1+.283*face*step+.074*side*step-.081*brow+.058*orbit-.127*ridge-.183*jaw)
    r=r+.013*face*step*g((u-.061)/.026)
    return u,r

def body():
    barrel=loft([
      [-1.059,.093,.08,1.162],[-1.026,.214,.232,1.155],
      [-.948,.304,.343,1.126],[-.843,.349,.397,1.087],
      [-.744,.365,.418,1.054],[-.625,.351,.407,1.033],
      [-.487,.346,.422,1.011],[-.356,.364,.455,.982],
      [-.231,.397,.482,.973],[-.062,.407,.493,.963],
      [.089,.398,.484,.978],[.217,.382,.461,.989],
      [.372,.342,.441,1.014],[.491,.313,.431,1.025],
      [.595,.308,.413,1.034],[.701,.275,.384,1.031],
      [.771,.253,.334,1.021],[.834,.203,.25,1.009],
      [.887,.124,.174,1.013],[.918,.038,.055,1.069]
    ],z,abdomen,(.034,.034))
    neck=loft([
      [.409,.156,.205,1.174],[.544,.257,.36,1.108],[.641,.279,.38,1.109],
      [.736,.261,.389,1.126],[.84,.224,.336,1.172],[.952,.19,.283,1.236],
      [1.027,.172,.25,1.283],[1.115,.147,.211,1.338],[1.19,.123,.153,1.396],
      [1.237,.099,.111,1.419]
    ],z,chest,(.09,.031))
    skull=loft([
      [1.033,.05,.063,1.465],[1.065,.093,.091,1.46],
      [1.112,.111,.139,1.428],[1.171,.109,.153,1.395],
      [1.221,.112,.183,1.338],[1.292,.128,.219,1.292],
      [1.346,.134,.232,1.26],[1.406,.152,.224,1.243],
      [1.481,.161,.192,1.224],[1.538,.15,.159,1.204],
      [1.597,.135,.134,1.181],[1.631,.109,.103,1.168],
      [1.654,.065,.06,1.155]
    ],y,cheek,(.017,.019))
    skin=merge(merge(barrel,neck,.143),skull,.056)
    # Foreleg and hindquarter have distinct pastern angles. The
    # inside of the thigh reaches toward the belly, the outside
    # tapers to the hock. Both sets retain the four rig landmarks.
    for front in (True,False):
        arm=([
          [.416,.046,.048,.58,.224],[.475,.063,.069,.579,.224],
          [.53,.065,.077,.556,.217],[.615,.067,.091,.528,.212],
          [.703,.078,.117,.514,.209],[.775,.094,.168,.51,.206],
          [.839,.115,.196,.534,.204],[.911,.124,.212,.559,.205],
          [1.034,.138,.203,.592,.21],[1.112,.134,.194,.601,.204],
          [1.178,.127,.167,.563,.199],[1.278,.11,.157,.503,.183],
          [1.39,.061,.087,.458,.163],[1.461,.02,.029,.447,.141]
        ] if front else [
          [.398,.051,.059,-.838,.246],[.457,.064,.094,-.872,.247],
          [.529,.065,.124,-.834,.25],[.612,.078,.159,-.792,.256],
          [.727,.109,.222,-.719,.238],[.824,.14,.246,-.694,.221],
          [.903,.147,.255,-.686,.222],[1.016,.161,.268,-.708,.22],
          [1.094,.153,.276,-.73,.221],[1.193,.146,.249,-.747,.216],
          [1.292,.129,.207,-.741,.203],[1.402,.089,.117,-.724,.207],
          [1.452,.049,.073,-.718,.186]
        ])
        def muscles(y,u,r,w,d):
            if front:
                bicep=g((y-1.013)/.128)*g((r-.041+.274*(y-1.1))/.094)
                tendons=g((y-.748)/.202)*g((r+.069)/.071)
                crease=g((y-1.154)/.182)*g((r+.071-.331*(y-1.14))/.067)
                return u*(1-.218*bicep+.126*crease-.142*tendons),r
            stifle=g((y-.786)/.213)*g((r-.105-.512*(y-.86))/.127)
            ridge=g((y-.851)/.212)*g((r+.123)/.083)
            crease=g((y-.874)/.191)*g((r+.015)/.07)
            return u*(1.-.154*stifle+.091*crease-.119*ridge),r
        thigh=loft(arm,y,muscles)
        foot=.61 if front else -.723
        knee=.577 if front else -.872
        a=.226 if front else .249
        k=.224 if front else .247
        metacarpal=loft([
          [.061,.041,.041,foot+.005,a],[.092,.054,.059,foot-.006,a],
          [.131,.058,.065,foot-.032,a],[.173,.048,.054,foot-.044,a],
          [.226,.043,.049,foot-.044,a],[.277,.037,.045,(foot+knee)*.5-.016,(a+k)*.5],
          [.366,.041,.05,knee+.021,k],[.423,.051,.061,knee+.01,k],
          [.467,.059,.07,knee,k],[.502,.044,.052,knee,k]
        ])
        arm=merge(thigh,metacarpal,.026)
        skin=merge(skin,arm,.081 if front else .088)
    udder=loft([
      [.416,.055,.083,-.561,.063],[.464,.082,.166,-.562,.058],
      [.533,.099,.209,-.55,.053],[.612,.116,.256,-.56,.05],
      [.724,.128,.263,-.621,.05],[.816,.097,.164,-.603,.049]
    ])
    for u in (-1,1):
        side=.071 if u<0 else .065
        stem=-.566+.098*u
        teat=loft([
          [.351,.014,.013,stem+.017*u,side+.013],[.38,.019,.018,stem+.012*u,side+.009],
          [.421,.022,.022,stem,side],[.477,.044,.047,stem,side]
        ])
        udder=merge(udder,teat,.029)
    return merge(skin,udder,.039)

def surface():
    farm=body()
    field=np.concatenate((farm[:,:,1:][:,:,::-1],farm),axis=2)
    field=gaussian_filter(field,sigma=.8)
    assert np.all(field[[0,-1],:,:]>0)
    assert np.all(field[:,[0,-1],:]>0)
    assert np.all(field[:,:,[0,-1]]>0)
    image=vtk.vtkImageData()
    image.SetSpacing(dx,dx,dx)
    image.SetOrigin(*origin)
    image.SetDimensions(*size)
    image.GetPointData().SetScalars(numpy_to_vtk(field.ravel(),deep=True))
    net=vtk.vtkFlyingEdges3D()
    net.SetInputData(image)
    net.SetValue(0,0.)
    net.ComputeNormalsOff()
    net.Update()
    connected=vtk.vtkPolyDataConnectivityFilter()
    connected.SetInputData(net.GetOutput())
    connected.SetExtractionModeToLargestRegion()
    connected.Update()
    scrub=vtk.vtkCleanPolyData()
    scrub.SetInputData(connected.GetOutput())
    scrub.Update()
    return scrub.GetOutput()

def simplify(mesh,n):
    dec=vtk.vtkQuadricDecimation()
    dec.SetInputData(mesh)
    dec.SetTargetReduction(1-n/mesh.GetNumberOfPolys())
    dec.VolumePreservationOn()
    dec.Update()
    result=dec.GetOutput()
    xyz=vtk_to_numpy(result.GetPoints().GetData())
    ids=vtk_to_numpy(result.GetPolys().GetConnectivityArray()).reshape(-1,3)
    # A short pair of fairing steps removes folded slivers left by
    # decimation along the shallow grooves of the shoulder.
    a,b,c=ids.T
    links=np.concatenate((a,b,c))
    count=np.bincount(links,minlength=len(xyz))
    for fraction in (.401,-.255,.37,-.299):
        acc=np.zeros_like(xyz,dtype='d')
        for i,j,k in ((a,b,c),(b,c,a),(c,a,b)):
            np.add.at(acc,i,xyz[j]+xyz[k])
        xyz+=fraction*(acc/(2*count[:,None])-xyz)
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
    mesh=surface()
    print('whole',mesh.GetNumberOfPolys(),flush=True)
    pieces=[simplify(mesh,q) for q in (1654,6812,25564)]
    path=Path(o.output)
    path.write_bytes(b''.join(pieces))
    print(path,path.stat().st_size)
if __name__=='__main__':
    main()
