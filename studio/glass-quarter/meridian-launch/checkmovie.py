"""Read-back QC for both native trailers. Uses the encoded h.264 and AAC, not the timeline."""
from pathlib import Path
from fractions import Fraction
import sys,json,hashlib,subprocess
import numpy as np
from scipy import signal
path=Path(sys.argv[1])
base=Path(__file__).resolve().parent
feed='Feed' in path.stem or 'feed' in path.stem
review=path.name.endswith('audition.mp4')
tag=('portrait' if feed else 'landscape')+('-test' if review else '')
plan=json.loads((base/'plan.json').read_text())
b=path.read_bytes()
assert b[4:8]==b'ftyp' and b.find(b'moov')<b.find(b'mdat')
assert len(b)<500*10**6
qc={'sha256':hashlib.sha256(b).hexdigest(),'bytes':len(b)}
probe=json.loads(subprocess.check_output(['ffprobe','-v','error','-show_streams','-show_format',str(path),'-of','json']))
v,a=probe['streams']
assert v['codec_name']=='h264' and v['profile']=='High' and int(v['level'])<=41
assert v['pix_fmt']=='yuv420p' and v['color_space']=='bt709' and v['color_range']=='tv'
assert a['codec_name']=='aac' and int(a['sample_rate'])==48000 and int(a['channels'])==2
assert Fraction(v['r_frame_rate'])==30 and Fraction(v['avg_frame_rate'])==30
assert int(v['nb_frames'])==750
assert float(v['duration'])==float(a['duration'])==25
assert float(a['start_time'])==float(v['start_time'])==0
assert float(probe['format']['duration'])==25
ratio=(v['width'],v['height'])
assert ratio==(((432,540) if review else (1080,1350)) if feed else ((960,540) if review else (1920,1080)))
qc['size']=ratio
qc['seconds']=25
qc['frames']=750
w,h=(192,240) if feed else (320,180)
raw=['ffmpeg','-v','error','-xerror','-nostdin','-threads','2','-i',str(path)]
mono=subprocess.check_output(raw+['-an','-vf',f'scale={w}:{h}:flags=area,format=gray','-f','rawvideo','-'])
frames=np.frombuffer(mono,dtype=np.uint8).reshape(750,h,w)
means=frames.mean(axis=(1,2))
std=frames.std(axis=(1,2))
changes=np.mean(np.abs(np.diff(frames.astype(np.int16),axis=0)),axis=(1,2))
plevel={str(i):round(float(changes[i-1]),2) for i in [row[0] for row in plan[1:-1]]}
scenePeaks=sorted((int(i+1) for i in changes.argsort()[-14:]))
same=[int(x)+1 for x in np.where(changes[:544]<.06)[0]]
qc.update(cuts=plevel,strongest=scenePeaks,slow=same,dimPoint=[int(means.argmin()),float(means.min())],range=[float(std.min()),float(std.max())])
print('Picture',qc,flush=True)
assert means.min()>3 and std.min()>4
assert not same
assert all(x>9.4 for x in plevel.values())
audio=np.frombuffer(subprocess.check_output(raw+['-vn','-f','f32le','-ac','2','-ar','48000','-']),dtype='<f4').reshape(-1,2)
assert 25*48000<=len(audio)<25*48000+1024
audio=audio[:25*48000]
true=signal.resample_poly(audio,4,1,axis=0)
qc['peak']=float(20*np.log10(np.max(abs(true))))
qc['correlation']=float(np.corrcoef(audio.T)[0,1])
assert np.isfinite(audio).all() and qc['peak']<=-.45 and qc['correlation']>.21
st=np.sqrt(np.mean(audio.reshape(25,-1)**2,axis=1))
assert min(st)>.004
assert max(abs(audio[-128:]).flatten())<.0005
print('Audio',len(audio),'stereo frames, true peak',round(qc['peak'],2),'dBTP, correlation',round(qc['correlation'],3))
Path('work/'+tag+'-quality.json').write_text(json.dumps(qc,indent=2))
samples=[0,40,72,110,114,175,222,234,284,318,338,387,401,433,458,477,534,553,587,603,641,669,698,745]
select='+'.join('eq(n,'+str(n)+')' for n in samples)
layout=(6,4,224,280) if feed else (4,6,336,189)
cols,rows,w,h=layout
subprocess.run(raw+['-y','-vf',f"select='{select}',scale={w}:{h}:flags=lanczos,tile={cols}x{rows}",'-frames:v','1','-q:v','1','work/'+tag+'-gallery.jpg'],check=True)
