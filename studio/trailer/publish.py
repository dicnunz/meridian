"""Assemble the checked shot masters on the exact 30fps timebase. Local deliverables only."""
from edl import *
from conform import count
import argparse, subprocess as sp, json, math, os, hashlib, shutil
from datetime import datetime,timezone
album='Meridian'
title='Last Boat Home'
fn='Meridian-Last-Boat-Home'
art=L/'deliver'
art.mkdir(exist_ok=True)
film=art/(fn+'.mp4')
def stamp():return datetime.now(timezone.utc).strftime('%H:%M:%S')
def checkseq(selected):
 groups=0
 for c in selected:
  assert c.out.exists(),c
  count(c,c.out)
  groups+=c.count
 return groups
def assemble(selected=cuts,output=film):
 n=checkseq(selected)
 manifest=masters/'arrange.ffconcat'
 # The audio and the image time bases both divide 48000. Accumulate on whole frames first.
 manifest.write_text('ffconcat version 1.0\n'+''.join(f"file '{c.out.name}'\n" for c in selected))
 tmp=output.with_suffix('.conforming.mp4')
 argv=['ffmpeg','-v','warning','-nostdin','-xerror','-y','-f','concat','-safe','1','-i',manifest,'-i',masters/'final.wav',
 '-map','0:v:0','-map','1:a:0','-map_metadata','-1','-map_chapters','-1','-c:v','copy','-bsf:v','h264_metadata=colour_primaries=1:transfer_characteristics=1:matrix_coefficients=1:video_full_range_flag=0','-color_range','tv','-colorspace','bt709','-color_trc','bt709','-color_primaries','bt709','-tag:v','avc1',
 '-c:a','aac','-profile:a','aac_low','-b:a','320k','-ar','48000','-ac','2','-af','atrim=end_sample='+str(n*1600)+',asetpts=N/SR/TB',
 '-metadata',f'title={album} — {title}','-metadata','album=Meridian · Waterworks','-metadata','comment=Waterworks | Cinematic trailer',
 '-metadata:s:v:0','handler_name=Meridian  •  Picture','-metadata:s:a:0','handler_name=Last Boat Home  •  Stereo',
 '-video_track_timescale','30000','-movflags','+faststart+write_colr','-brand','mp42',tmp]
 print(stamp(),'Joining',len(selected),'shots in',n,'frames',flush=True)
 res=sp.run(argv,stderr=sp.PIPE,stdout=sp.DEVNULL)
 out=res.stderr.decode()
 if out:print(out[:1100])
 if res.returncode:raise ValueError(res.returncode)
 assert 'non-monoton' not in out.lower()
 verify(tmp,n)
 os.replace(tmp,output)
 return output
def jsonprobe(f,*args):
 return json.loads(sp.check_output(['ffprobe','-v','error',*args,'-of','json',f]))
def verify(f,n=1440):
 q=jsonprobe(f,'-show_streams','-show_format')
 assert len(q['streams'])==2
 v,a=q['streams'];D=n/30
 p=[v['width'],v['height'],v['codec_name'],v['pix_fmt'],v['r_frame_rate'],v['avg_frame_rate'],v['profile'],v['level'],v['color_space'],v['color_primaries'],v['color_transfer'],v['color_range'],v.get('sample_aspect_ratio','1:1')]
 assert p==[1920,960,'h264','yuv420p','30/1','30/1','High',41,'bt709','bt709','bt709','tv','1:1'],p
 assert (a['codec_name'],int(a['sample_rate']),a['channels'],a['profile'])==('aac',48000,2,'LC')
 assert int(v['nb_frames'])==n and abs(float(v['duration'])-D)<.00004 and abs(float(a['duration'])-D)<.0015,(v['nb_frames'],a['duration'],v['duration'])
 for s in [a,v]:assert float(s['start_time'])==0
 with open(f,'rb') as fp: start=fp.read(400000)
 assert b'ftyp' in start and 0<start.index(b'moov')<start.index(b'mdat')
 pts=jsonprobe(f,'-show_entries','packet=pts,dts,duration,flags','-select_streams','v')['packets']
 assert len(pts)==n and sorted([int(k['pts']) for k in pts])==list(range(0,n*1000,1000))
 assert all(b['dts']-a['dts']==1000 and b['duration']==1000 for a,b in zip(pts,pts[1:])),[(i,pts[i]) for i in range(n) if pts[i]['duration']!=1000][:10]
 if n==1440:
  assert all(c.at*1000 in [p['pts'] for p in pts if 'K'in p['flags']] for c in cuts)
 print(stamp(),'Verified',n,'frames',round(D,4),'seconds',a['profile'],a['sample_rate'],v['pix_fmt'],'%.3f MB'%(f.stat().st_size/1e6),flush=True)
 return q
if __name__ == "__main__":
 assemble()
