"""Build a frame-exact highlights film from the checked takes, including a QC proxy pass."""
from pathlib import Path
from plan import edits,FPS,TOTAL,Edit
from cutsound import launch
from gate import inspect,probe,checksum
from datetime import datetime,timezone
from dataclasses import asdict
import subprocess,json,sys,math,shutil,hashlib,os
def times(eds):
    times=set()
    for e in eds:
        if e.pos:times.add(e.pos)
        for pos in e.metadata['transitions']:
            k=round(pos*FPS)
            if e.start<k<e.end:times.add(e.pos+k-e.start)
    return [t/FPS for t in sorted(times)]
def decode(e,w,h,output,preview):
    ft=f'{e.src:.8f}'
    stream=['ffmpeg','-loglevel','error','-xerror','-nostdin','-threads','2','-ss',ft,'-i',str(e.file),'-an','-map','0:v:0','-frames:v',str(e.length),'-filter_threads','1']
    if preview:stream+=['-vf',f'scale={w}:{h}:flags=area']
    stream+=['-threads:v','1','-pix_fmt','yuv420p','-fps_mode','passthrough','-c:v','rawvideo','-f','rawvideo','-']
    size=w*h*3//2
    first=last=None
    nb=0
    with subprocess.Popen(stream,stdout=subprocess.PIPE,bufsize=size) as dec:
        while True:
            pic=dec.stdout.read(size)
            if not pic:break
            if len(pic)!=size:raise RuntimeError('Partial frame')
            if nb==0:first=hashlib.sha256(pic).hexdigest()
            if nb==e.length-1:last=hashlib.sha256(pic).hexdigest()
            output.write(pic)
            nb+=1
        assert dec.wait()==0 and nb==e.length,(nb,e)
    return dict(**asdict(e),sourceVideo=e.metadata['sha256'],firstFrame=first,lastFrame=last)
def film(eds,target,audio,title,*,preview=False,w=1920,h=1080,crf=16,peak=32,score=True):
    fps=FPS
    forced=times(eds)
    args=['ffmpeg','-hide_banner','-v','error','-nostdin','-y','-xerror','-threads','1','-f','rawvideo','-pix_fmt','yuv420p','-s:v',f'{w}x{h}','-framerate',str(fps),'-i','pipe:0','-i',str(audio),'-map','0:v:0','-map','1:a:0','-map_metadata','-1',
          '-c:v','libx264','-pix_fmt','yuv420p','-profile:v','high','-level:v','4.2','-preset','veryfast' if preview else 'slow','-threads:v','3','-crf',str(crf),
          '-maxrate',str(peak)+'M','-bufsize',str(round(peak*1.5))+'M','-g',str(fps),'-force_key_frames',','.join(f'{t:.8f}' for t in forced),
          '-vf','setparams=range=tv:color_primaries=bt709:color_trc=bt709:colorspace=bt709,setsar=1',
          '-bsf:v','h264_metadata=colour_primaries=1:transfer_characteristics=1:matrix_coefficients=1',
          '-color_trc','bt709','-color_primaries','bt709','-colorspace','bt709','-color_range','tv','-video_track_timescale','60000','-c:a','aac','-b:a','256k','-ac','2','-ar','48000','-movflags','+faststart+write_colr',
          '-metadata','title='+title,'-metadata','album=Meridian | Gameplay','-metadata:s:v:0','handler_name=Meridian','-metadata:s:a:0','handler_name='+('Game audio and original score' if score else 'Game audio'),str(target)]
    report=[]
    with subprocess.Popen(args,stdin=subprocess.PIPE) as encoder:
        for e in eds:
            print('Splice',e.action,e.name,e.start,e.end,'at',e.pos,flush=True)
            report.append(decode(e,w,h,encoder.stdin,preview))
        encoder.stdin.close()
        if encoder.wait()!=0:raise RuntimeError('Encoder failed')
    return report
def assemble(eds,audio,title,filename,ident,*,total=TOTAL,score=True,preview=False):
    assert all(e.metadata['name']==e.file.name and e.metadata['checked'] for e in eds)
    for name,src in {e.name:e for e in eds}.items():
        assert checksum(src.file)==src.metadata['sha256']
    partial=Path('work')/(ident+('-proxy.mp4' if preview else '-final.mp4'))
    path=Path('Clips')/filename
    if not preview:
        assert shutil.disk_usage('.').free>total/60*4.2e6+40000000
        assert not path.exists()
    w,h=(640,360) if preview else (1920,1080)
    shots=film(eds,partial,audio,title,preview=preview,w=w,h=h,score=score,crf=19 if preview else 16,peak=8 if preview else 32)
    k='proxy-'+ident if preview else ident
    forced=times(eds)
    info=inspect(partial,forced,total,out='proof/'+k+'-review.json',w=w,h=h)
    info.update(title=title,capture=ident,transitions=forced,checked=datetime.now(timezone.utc).isoformat())
    Path('proof/'+k+'-edits.json').write_text(json.dumps(shots,indent=2))
    if not preview:
        info['name']=path.name
        partial.rename(path)
    Path('proof/'+k+'-review.json').write_text(json.dumps(info,indent=2))
    print('Finished',k,info['name'],info['bytes'],flush=True)
    return info
if __name__=='__main__':
    if '--mute-mixer' not in sys.argv:launch()
    assemble(edits,'work/reel-mix.wav','Meridian in a Minute','Meridian-in-a-Minute.mp4','reel',preview='--preview' in sys.argv)
