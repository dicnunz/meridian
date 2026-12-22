"""Fit a distance field from each leg up over the knee onto the flank.
Compute along edges so a near touch at the udder can never catch a knee.
"""
from pathlib import Path
import numpy as np
from scipy.sparse import csr_matrix,diags
from scipy.sparse.csgraph import dijkstra,connected_components
from scipy.sparse.linalg import spsolve

def fit(points,faces,deer=False,dog=False):
    count=len(points)
    edges=np.vstack((faces[:,[0,1]],faces[:,[1,2]],faces[:,[2,0]]))
    edges=np.unique(np.sort(edges,axis=1),axis=0)
    a,b=edges.T
    d=np.linalg.norm(points[a]-points[b],axis=1)
    adj=csr_matrix((d,(a,b)),shape=(count,count))
    graph=adj+adj.T
    x,y,z=points.T
    low=np.where(y<(.233 if dog else .452 if deer else .555))[0]
    _,labels=connected_components(graph[low][:,low],directed=False)
    anchor=np.zeros(count)
    field=np.zeros(count)
    strength=np.ones(count)
    def S(a,b,x):
        t=np.clip((x-a)/(b-a),0,1)
        return t*t*(3-2*t)
    for s in [-1,1]:
        for front in [False,True]:
            h=np.array([s*(.226 if front else .249),.085,.61 if front else -.723])
            if deer:
                h=np.array([s*(.107 if front else .126),.088,.377 if front else -.444])
            if dog:
                h=np.array([s*(.066 if front else .074),.056,.218 if front else -.294])
            near=labels[np.argmin(np.linalg.norm(points[low]-h,axis=1))]
            legs=low[labels==near]
            limb=legs[y[legs]<(.195 if dog else .414 if deer else .501)]
            d=dijkstra(graph,directed=False,indices=limb,min_only=True,limit=.98)
            outside=S(.136,.329,x*s)
            length=.369+.25*outside
            zone=S(.016,.125,x*s)*S(.17,.326,z*(1 if front else -1))
            if deer:
                outside=S(.022,.147,x*s)
                length=.307+.21*outside
                zone=S(.011,.084,x*s)*S(.057,.283,z*(1 if front else -1))
            if dog:
                outside=S(.018,.083,x*s)
                length=.231+.117*outside
                zone=S(.005,.059,x*s)*S(.022,.136,z*(1 if front else -1))
            weight=zone*(1-S(-.021,length,d))
            field=np.maximum(field,weight)
            anchor[limb]=1
    # Screened Laplace diffusion, edge lengths in metres.
    avg=graph.copy()
    avg.data=1./avg.data**2
    degree=np.ravel(avg.sum(axis=1))
    # Near zero on the sternum, full motion below the fetlock.
    rigid=(anchor>0)|(field<1.e-4)
    strength=.675/(.025 if dog else .035 if deer else .037)**2+rigid*1.e6
    solved=spsolve(diags(strength+degree)-avg,strength*field)
    assert (solved>=0).all() and np.max(solved)<1.000001
    return np.rint(255*solved).astype('u1').tobytes()

def main():
    for asset,output,count in [('dairy','pastern',3),('deer','fallow',9),('hounds','stifle',3)]:
      all=[]
      with open('assets/'+asset+'.dat','rb') as f:
        for j in range(count):
            n,m=np.fromfile(f,'<u2',2).astype('i4')
            p=np.fromfile(f,'<i2',n*3).reshape(-1,3)/(32000 if asset=='hounds' else 18000)
            idx=np.fromfile(f,'<u2',m*3).reshape(-1,3)
            all.append(fit(p,idx,asset=='deer',asset=='hounds'))
      Path("assets/"+output+".bin").write_bytes(b''.join(all))
      print([len(v) for v in all])
if __name__=='__main__':
    main()
