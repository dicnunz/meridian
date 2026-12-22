"""Compare visibility, per-pass costs and appearance for matched poses."""
from pathlib import Path
import numpy as np,json,sys
from PIL import Image
def read(p,k):
 meta=json.loads((p/(k+'.json')).read_text())
 assert not any(meta[m] for m in ('error','errorsInShader','lost'))
 im=np.asarray(Image.open(p/(k+'.jpg')),dtype=np.float32)
 cost=json.loads((p/(k+'-cost.json')).read_text())
 totals=dict(all=0,plant=0,grass=0,marsh=0,mirror=0,objects=0,sky=0,draws=0)
 for part in cost:
    mirror=part['type']=='field' and part.get('mirror',part['target'][:2]==[800,451])
    for name,(draws,tris,ms) in part['rows'].items():
       totals['all']+=tris
       totals['draws']+=draws
       if mirror:totals['mirror']+=tris
       if name.startswith('Wetland'):totals['marsh']+=tris
       if name in ('pasture','undergrowth'):totals['grass']+=tris
       if name in ('objects','sapling'):totals['objects']+=tris
       if part['type']=='local':totals['plant']+=tris
       if name in ('sky','night'):totals['sky']+=tris
 return np.array(meta['eye']+meta['cam']+meta['sun']),im,totals,meta['timings'][-1][-1]
pa,pb=[Path('qa')/v for v in sys.argv[1:3]]
vals={}
for item in sorted(pa.glob('*-cost.json')):
 if not (pb/item.name).exists():continue
 k=item.name.removesuffix('-cost.json')
 a,x,v,s=read(pa,k)
 b,y,w,t=read(pb,k)
 if not np.allclose(a,b):
    print(k,'unmatched!')
    continue
 diff=abs(x-y).mean(axis=2)
 vals[k]=v,w,diff.mean(),np.mean(diff>25),s,t
 if '-v' in sys.argv:print(k,round(w['all']/v['all']*100-100,1),round(float(diff.mean()),3),int(s),int(t))
if not vals:sys.exit('no common views')
print(len(vals),'matched views')
for key in ['all','plant','grass','marsh','objects','mirror','draws']:
 x=sum(i[0][key] for i in vals.values());y=sum(i[1][key] for i in vals.values())
 if x:print('%-9s %10d %10d   %+.2f%%'%(key,x,y,100*(y/x-1)))
print('mean abs RGB error',round(float(np.mean([v[2] for v in vals.values()])),3),'worst % of pixels changed >25:')
print(', '.join('%s %.2f'%(k,100*v[3]) for k,v in sorted(vals.items(),key=lambda kv:-kv[1][3])[:5]))
