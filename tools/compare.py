"""Compare corresponding game frames and CPU costs from two film.js probes."""
from pathlib import Path
import json
import sys
import numpy as np
from PIL import Image

a,b=map(Path,sys.argv[1:3])
def times(path):
    f=path/'timings-0.json'
    return {item['shot']:item['ms']/(1000*item['frames']) for item in json.loads(f.read_text())} if f.exists() else {}

def frame(image):
    return np.array(Image.open(image).convert('RGB'),dtype=np.float32)

def compare(first,second):
    diff=np.abs(first-second)
    luma=second@np.array([.2126,.7152,.0722],dtype=np.float32)
    out=[diff.mean(),(diff.max(axis=2)>32).mean()*100,luma.mean(),luma.std()]
    return out

cost1,cost2=times(a),times(b)
limit=int(sys.argv[3]) if len(sys.argv)>3 else 0
print('shot   before    after    mean diff   diff>32%  luma   spread')
for f in sorted(b.glob('*-0.jpg')):
    j=int(f.name.split('-')[0])
    if j<limit or not (a/f.name).exists():continue
    m,p,y,s=compare(frame(a/f.name),frame(f))
    print(f'{j:02}    {cost1.get(j,0):7.2f}  {cost2.get(j,0):7.2f}       {m:5.2f}      {p:5.2f}   {y:5.1f}    {s:4.1f}')
if cost2 and cost1:
    total1=sum(cost1[k] for k in cost2)
    total2=sum(cost2.values())
    print(f'{len(cost2)} views, {total1:.1f}s to {total2:.1f}s. Change {100*(total2-total1)/total1:+.1f}%.')
    print('Estimated cost in hours at 24 fps',round((sum(cost1.values())*total2/total1)*168/3600,2))

