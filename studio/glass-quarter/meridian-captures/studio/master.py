"""Sound mastering, exact 60 Hz remux and technical QA."""
from pathlib import Path
from mix import audio
from gate import inspect,probe
import json, subprocess, sys, os, shutil
from datetime import datetime,timezone
target={'plane':-17.8,'bridge':-17.4,'sky':-19.3,'basil':-17.75,'bat':-17.3,
        'tram':-18.2,'reef':-19.3,'orbit':-17.9,'fluke':-16.2,'moons':-16.3}
genre='Meridian | Gameplay'
def master(name):
    data=Path('takes')/name
    meta=json.loads(data.with_suffix('.json').read_text())
    base=data.with_suffix('.mkv')
    frames=meta['total']
    assert meta['name']==name and meta['net']>0 and meta['drawTime']>0
    assert meta['game']=='0de1a6b94d409240104cbf824698af464cec9f6788a28647496da0325dec8990'
    fps=meta['fps']
    assert fps==60 and [x['n'] for x in meta['log']]==list(range(frames))
    w,h=meta.get('out',[1920,1080])
    assert (w,h) in [(1920,1080),(1080,1920),(3840,2160)]
    assert len(meta['log'])==frames and meta['width']>=w and meta['height']>=h
    assert meta['option']=='take'
    assert meta['identical']==0,meta['identical']
    title=meta['title']
    slug=title.replace(',','').replace(' ','-').replace('’','').replace("'",'')
    final=Path('Clips')/('Meridian-'+slug+'.mp4')
    partial=Path('work')/(name+'-finish.mp4')
    if final.exists():
        print('Master exists',final,flush=True)
        return
    assert base.exists()
    assert shutil.disk_usage('.').free>base.stat().st_size+39000000
    settings={'target':target.get(name,-17.85)}
    trim={'plane':60,'calibration':60}.get(name,0)
    frames-=trim
    cuts=[float(t)-trim/fps for t in (meta.get('transition') or []) if t*fps>trim]
    audio(name,settings,trim,frames)
    tracks=probe(base,'-show_streams')
    va=tracks['streams'][0]
    b=va['has_b_frames']
    assert va['time_base']=='1/1000' and b==2 and va['avg_frame_rate']=='60/1',va
    bsf='h264_metadata=colour_primaries=1:transfer_characteristics=1:matrix_coefficients=1,setts=pts=round(PTS*60*TB)*1000:dts=(N-2)*1000:duration=1000:time_base=1/60000'
    if trim:
        bsf="noise=drop='lt(n,"+str(trim)+")',"+bsf.replace('pts=round(PTS*60*TB)*','pts=(round(PTS*60*TB)-'+str(trim)+')*')
    mix='work/'+name+'-mix.wav'
    cmd=['ffmpeg','-v','error','-nostdin','-y','-xerror','-threads','2','-i',str(base),'-i',mix,'-map','0:v:0','-map','1:a:0','-map_metadata','-1',
          '-c:v','copy','-bsf:v',bsf,'-color_primaries','bt709','-color_trc','bt709','-colorspace','bt709','-video_track_timescale','60000',
          '-c:a','aac','-b:a','256k','-ar','48000','-ac','2','-movflags','+faststart+write_colr',
          '-metadata','title=Meridian — '+title,'-metadata','album='+genre,
          '-metadata:s:v:0','handler_name=Meridian','-metadata:s:a:0','handler_name=Game audio',
          str(partial)]
    subprocess.run(cmd,check=True)
    info=inspect(partial,cuts,frames,fps,w=w,h=h,out='proof/'+name+'-review.json')
    info['name']=final.name;info['title']=title;info['capture']=name
    info['trim']=trim; info['transitions']=cuts
    info['visit']=meta['url']
    info['checked']=datetime.now(timezone.utc).isoformat()
    info['renderTime']=meta.get('elapsed')
    info['originalBuild']=meta['game']
    info['frameHashes']=len({x['hash'] for x in meta['log']})
    partial.rename(final)
    Path('proof/'+name+'-review.json').write_text(json.dumps(info,indent=2))
    print('Saved',str(final),str(info['bytes']),flush=True)
    Path(mix).unlink()
    # The verified complete master has the original H.264 picture stream.
    if '--release' in sys.argv:
        base.unlink()
if __name__=='__main__':
    for name in sys.argv[1:]:
        if not name.startswith('--'):master(name)
