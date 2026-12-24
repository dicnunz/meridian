"""Validate frame-accurate edits, even on fractional-second handoffs and reordered B frames."""
from plan import edits, FPS
from dataclasses import replace
from cutsound import single,RATE,write,wavfile,np
from reel import assemble,times
from gate import probe
import json,subprocess,hashlib
from pathlib import Path
source=[x for x in edits if x.name=="plane"]
total=sum(x.length for x in source)
eds=[replace(e,pos=e.pos-source[0].pos) for e in source]
start=source[0].pos*800
assert total==225
rate,m=wavfile.read('work/compass.wav')
write('work/calibration/temp-cut.wav',rate,m[start:start+total*800])
master,stats=single(eds,total,'work/calibration/temp-cut.wav',sample=True)
write('work/calibration/sound-cut.wav',RATE,master.astype(np.float32))
report=assemble(eds,'work/calibration/sound-cut.wav','Source handoff','Meridian-Source-Handoff.mp4','segments',total=total,preview=True)
print('Check',report['frames'])
log=json.loads(Path('proof/proxy-segments-edits.json').read_text())
I=[]
for e in eds:I.extend([e.start,e.end-1])
which="select='"+'+'.join(f'eq(n,{v})' for v in I)+"',scale=640:360:flags=area"
pix=subprocess.check_output(['ffmpeg','-loglevel','error','-xerror','-nostdin','-threads','1','-i',str(eds[0].file),'-map','0:v:0','-vf',which,'-filter_threads','1','-threads:v','1','-fps_mode','passthrough','-pix_fmt','yuv420p','-c:v','rawvideo','-f','rawvideo','-'])
n=640*360*3//2
assert len(pix)==len(I)*n
for i,k in enumerate(I):
    fig=hashlib.sha256(pix[i*n:(i+1)*n]).hexdigest()
    assert fig==log[i//2]['firstFrame' if i%2==0 else 'lastFrame']
print('Identical first and last images on the seek and linear decode for each clip.',I)
