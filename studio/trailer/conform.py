#!/usr/bin/python3
from edl import *
import os,sys,subprocess as sp, time, json,shutil
from datetime import datetime,timezone
from math import floor,ceil
F=30; W,H=1920,960
def now():return datetime.now(timezone.utc).strftime('%H:%M:%S')
def run(cmd,**q):return sp.run([str(s) for s in cmd],**q)
def launch(cmd,**q):return sp.Popen([str(s) for s in cmd],**q)
def probe(f):
 x=run(['ffprobe','-v','error','-show_entries','stream=nb_frames,width,height,pix_fmt,codec_name,r_frame_rate,color_range,color_space,duration','-of','json',f],check=True,stdout=sp.PIPE)
 return json.loads(x.stdout)['streams'][0]
def count(c,p):
 v=probe(p)
 assert (int(v['nb_frames']),v['r_frame_rate'],v['width'],v['height'],v['pix_fmt'],v.get('color_space'))==(c.count,'30/1',W,H,'yuv420p','bt709'),(c,v)
 return v
def clipInput(c):
 item=['ffmpeg','-nostdin','-loglevel','error','-y','-threads',2,'-filter_threads',1]
 if c.reel=='TITLE':return ['./tide',c.count]
 if c.reel=='HALL':
  item+=['-ss','%.8f'%(c.start/30),'-i',HALL]
  color=':in_range=tv:in_color_matrix=bt709'
 elif c.video:
  # Split the list by second. Every raw slice begins on an I frame.
  lines=(sources/(c.reel+'.ffconcat')).read_text().splitlines()
  short=sources/(c.name+'.ffconcat')
  start=c.start//30
  short.write_text('\n'.join(lines[:1]+lines[1+start*2:1+2*ceil((c.start+c.count)/30)])+'\n')
  item+=['-f','concat','-safe','0','-i',short]
  color=':in_range=full'
 else:
  d=L/'shots'/c.reel
  for s in range(c.start,c.start+c.count):assert (d/f'{s:04d}.jpg').is_file(),(c.name,s)
  item+=['-f','image2','-framerate',30,'-start_number',c.start,'-i',d/'%04d.jpg']
  color=':in_range=full:in_color_matrix=bt601'
 f=[]
 if c.video and c.reel!='HALL' and c.start%30:f.append('trim=start_frame=%d'%(c.start%30))
 if c.video or c.scale>1:
  w,h=c.size or (1664,832)
  ww=int(w/c.scale/4+.5)*4;hh=ww//2
  ox=int((w-ww)*c.x/2+.5)*2;oy=int((h-hh)*c.y/2+.5)*2
  f.append(f'crop={ww}:{hh}:{ox}:{oy}')
 f+=['scale=1920:960:flags=lanczos+accurate_rnd+full_chroma_int:out_range=full'+color,'format=rgb24','setsar=1','setpts=N/(30*TB)']
 return item+['-an','-threads',1,'-frames:v',c.count,'-vf',','.join(f),'-fps_mode','passthrough','-pix_fmt','rgb24','-f','rawvideo','pipe:1']
def pipeline(c,out,preset,crf):
 a=clipInput(c)
 b=['./print',W,H,*looks[c.grade]] if c.grade in looks else []
 xy=['ffmpeg','-nostdin','-loglevel','error','-y','-filter_threads',1,'-f','rawvideo','-s:v','1920x960','-pix_fmt','rgb24','-r','30','-i','pipe:0','-an','-c:v','libx264','-threads',3,
 '-preset',preset,'-crf',crf,'-maxrate','23600k','-bufsize','33000k','-vf','scale=in_range=full:out_range=tv:out_color_matrix=bt709:flags=bicubic+accurate_rnd+full_chroma_inp,format=yuv420p,setsar=1',
 '-pix_fmt','yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-color_range','tv',
 '-r','30','-g','60','-keyint_min','20','-profile:v','high','-level:v','4.1','-x264-params','aq-mode=3:aq-strength=0.81:deblock=-1,-1:ref=3:bframes=3:open-gop=0:force-cfr=1','-video_track_timescale','30000','-map_metadata','-1',out]
 p=launch(a,stdout=sp.PIPE)
 q=launch(b,stdin=p.stdout,stdout=sp.PIPE) if b else p
 if b:p.stdout.close()
 r=launch(xy,stdin=q.stdout)
 q.stdout.close()
 rc=[r.wait(),q.wait(),p.wait()]
 if any(rc):raise RuntimeError((rc,a,b,xy))
def render(c,force=False):
 dst=c.out
 if dst.exists() and not force:
  try:
   count(c,dst)
   print('Retaining',c.name,flush=True);return
  except:pass
 temp=dst.with_suffix('.temp.mp4')
 preset=os.getenv('SPEED','veryfast')
 crf=os.getenv('CRF','13.75') if c.name!='title' else '12.25'
 print(now(),'Making',c.name,c.reel,c.count,preset,crf,flush=True)
 t=time.monotonic()
 pipeline(c,temp,preset,crf)
 count(c,temp)
 os.replace(temp,dst)
 elapsed=time.monotonic()-t
 report={'when':now(),'shot':c.__dict__,'file':dst.name,'elapsed':round(elapsed,2),'speed':round(c.count/elapsed,2),'look':looks.get(c.grade),'crf':crf,'preset':preset,'Mbps':round(dst.stat().st_size*8/c.duration/1e6,2)}
 print(now(),c.name,round(elapsed,2),'s',report['speed'],'fps',report['Mbps'],'Mbps',flush=True)
 with (L/'master/conform.jsonl').open('a') as f: f.write(json.dumps(report)+'\n')
if __name__=='__main__':
 names=[i for i in sys.argv[1:] if i!='-f'] or list(by)
 for name in names:render(by[name],'-f' in sys.argv)
