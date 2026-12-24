"""Visual review of starts, timing, motion and all shot boundaries."""
import json,sys,math
import subprocess as sp
from pathlib import Path
name=sys.argv[1] if len(sys.argv)>1 else 'proxy-reel'
d=json.load(open(f'proof/{name}-review.json'))
movie=Path('work' if name.startswith('proxy-') else 'Clips') / d["name"]
k=sorted(set([round(60*t) for t in d['transitions']] + [0,3600]))
print('Shots:',len(k)-1,k)
frames=[]
for i,j in zip(k,k[1:]):
    frames+=[i,i+round((j-i)*.31),i+round((j-i)*.675),j-1]
vf="select='"+'+'.join(f'eq(n,{k})' for k in frames)+"',scale=256:144:flags=area,setsar=1,tile=4x6:padding=2:color=0x11181b"
sp.run(['ffmpeg','-xerror','-v','error','-y','-nostdin','-threads','3','-i',str(movie),'-an','-filter_threads','1','-vf',vf,'-fps_mode','passthrough','-c:v','mjpeg','-threads:v','1','-q:v','2','work/'+name+'-strip-%d.jpg'],check=True)
print('Reviewed',len(frames),'pictures')
