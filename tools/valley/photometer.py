"""Compare captured WebGL headlight lobes and check occlusion in the game."""
from pathlib import Path
from PIL import Image
import sys
import numpy as np
root=Path(sys.argv[1])
def shot(label):
    return np.asarray(Image.open(root/(label+'.jpg')).convert('RGB'),dtype=float)
def luma(x):
    return x @ np.array([.2126,.7152,.0722])
base=luma(shot('dark'))
width=base.shape[1]
rear=(root/'braking.jpg').is_file()
both=luma(shot('braking' if rear else 'cut'))
def energy(label,frame):
    field=luma(shot(label))-frame
    mass=np.maximum(field-5,0)
    row=mass.sum(axis=0)
    x=np.dot(np.arange(width),row)/max(.01,row.sum())/width
    y=np.dot(np.arange(len(field)),mass.sum(axis=1))/max(.01,row.sum())/len(field)
    print(label,'centre',round(x,3),round(y,3),'mean',round(field.mean(),2),
            'high',np.round(np.percentile(field,[95,99,99.9]),1),'area',int((field>14).sum()))
    return (x,y,mass.sum())
l=energy('left',base)
r=energy('right',base)
c=energy('braking' if rear else 'cut',base)
occ=energy('braking',luma(shot('park'))) if rear else energy('open',both)
print('clip',int((both>249).sum()),'delta range',np.round(np.percentile(both-base,[1,50,99]),2))
if '--strict' in sys.argv:
    if not rear: assert l[0]<r[0]
    assert c[2]>max(l[2],r[2]) and min(r[2],l[2])>1000
    assert occ[2]>100
