"""Master the one-minute nine-gameplay-clip cut at the original 60 Hz.
Feed the two passes directly from the checked recordings. No proxy in the export.
"""
import os,sys,time,subprocess,json,hashlib,shutil
from datetime import datetime,timezone
from pathlib import Path
from gate import checksum,probe,inspect
from plan import TOTAL,FPS,edits
from reel import times,decode
from dataclasses import asdict
import numpy as np
from scipy.io import wavfile
from mix import decode_audio

audio=Path('work/reel-mix.wav')
title='Meridian in a Minute'
file=Path('Clips/Meridian-in-a-Minute.mp4')
target=Path('work/meridian-social.mp4')
LOG='work/meridian-rate'
kbps=int(os.getenv('MERIDIAN_RATE','13400'))
prefix=['ffmpeg','-hide_banner','-nostdin','-loglevel','error','-xerror','-y']
raw=['-threads','1','-f','rawvideo','-pix_fmt','yuv420p','-s:v','1920x1080','-framerate','60','-i','pipe:0']
forced=times(edits)
keys=sorted(set(round(FPS*f) for f in forced)|{1238})
all_ids={'sky','bridge','skiff','plane','reef','basil','bat','fluke','orbit'}
source={e.name:e.file for e in edits}
def preflight():
    assert not file.exists()
    assert set(source)==all_ids
    assert TOTAL==3600 and FPS==60 and sum(e.length for e in edits)==TOTAL
    assert len(edits)>9
    for name,m in {e.name:e.metadata for e in edits}.items():
        assert m['video']=='1920x1080' and m['fps']==60 and m['checked']
        assert m['sha256']==checksum(source[name])
    for k,e in enumerate(edits):
        for other in edits[:k]:
            if other.name==e.name: assert (e.start>=other.end or other.start>=e.end)
    assert shutil.disk_usage('.').free>230000000
    rate,track=wavfile.read(audio,mmap=True)
    assert track.shape==(60*48000,2) and rate==48000
    m=json.loads(Path('proof/proxy-reel-edits.json').read_text())
    assert all(all(x[k]==v for k,v in asdict(e).items()) for x,e in zip(m,edits,strict=True))
    print('Inputs checked.',len(edits),'edits from',len(source),'clips.',len(keys)+1,'planned key frames incl. surfacing.')
def feed(args,name,eds=edits):
    started=time.monotonic()
    report=[]
    with subprocess.Popen(args,stdin=subprocess.PIPE,bufsize=1024*768) as proc:
        for j,e in enumerate(eds):
            report.append(decode(e,1920,1080,proc.stdin,False))
            print(name,j+1,e.action,'frames',e.pos,'to',e.pos+e.length-1,'elapsed',round(time.monotonic()-started,2),flush=True)
        proc.stdin.close()
        assert proc.wait()==0
    return report
def passrun(number):
    args=prefix+['-stats_period','3','-progress',f'proof/encode-{number}.txt']+raw
    if number==2:args+=['-i',str(audio)]
    args+=['-map','0:v:0']
    if number==2:args+=['-map','1:a:0']
    args+=['-map_metadata','-1','-c:v','libx264','-pix_fmt','yuv420p','-preset','veryslow',
      '-profile:v','high','-level:v','4.2','-threads:v','4','-filter_threads','1','-refs:v','4','-bf:v','5',
      '-g:v','60','-keyint_min:v','6','-b:v',str(kbps)+'k','-maxrate:v','21000k','-bufsize:v','22500k',
      '-x264-params','aq-mode=3:aq-strength=0.88:qcomp=0.66:rc-lookahead=84:open-gop=0:scenecut=38',
      '-vf','setparams=range=tv:color_primaries=bt709:color_trc=bt709:colorspace=bt709,setsar=1',
      '-force_key_frames',','.join(f'{f/FPS:.9f}' for f in keys),'-fps_mode:v','passthrough',
      '-color_range','tv','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709',
      '-pass:v',str(number),'-passlogfile:v',LOG]
    if number==1:
        args+=['-an','-f','null','-']
    else:
        args+=['-bsf:v','h264_metadata=colour_primaries=1:transfer_characteristics=1:matrix_coefficients=1','-video_track_timescale','60000',
               '-c:a','aac','-profile:a','aac_low','-b:a','256k','-ac','2','-ar','48000',
               '-movflags','+faststart+write_colr','-metadata','title='+title,'-metadata','album=Meridian | Gameplay',
               '-metadata:s:v:0','handler_name=Meridian','-metadata:s:a:0','handler_name=Game audio and original score',str(target)]
    record=feed(args,'pass'+str(number))
    Path('proof/reel-pass'+str(number)+'.json').write_text(json.dumps(record,indent=2))
    return record
def check():
    f=target
    assert not file.exists()
    plan=json.loads(Path('proof/reel-pass2.json').read_text())
    assert plan==json.loads(Path('proof/reel-pass1.json').read_text())
    info=inspect(f,forced,3600,60,out='proof/reel-unsaved.json')
    assert 0<f.stat().st_size<=104857600, f.stat().st_size
    ff=probe(f,'-show_format','-show_streams')
    v,a=ff['streams']
    assert ff['format']['tags']['title']==title
    assert v['codec_tag_string']=='avc1' and v['sample_aspect_ratio']=='1:1' and v['field_order']=='progressive'
    assert v['level']==42 and a['profile']=='LC'
    p=probe(f,'-select_streams','v','-show_packets','-show_entries','packet=pts,size,flags')['packets']
    markers=sorted([s['pts']//1000 for s in p if 'K' in s['flags']])
    assert not (set(keys)-set(markers)),(set(keys)-set(markers))
    x=np.array([int(s['size']) for s in sorted(p,key=lambda x:x['pts'])],dtype=np.int64)
    windows=np.convolve(x,np.ones(60,dtype=int),'valid')*8
    peak=int(max(windows))
    print('Peak one-second rate',peak,'starting frame',np.argmax(windows))
    info['peakOneSecond']=peak
    assert info['bitRate']<25000000
    master=wavfile.read(audio)[1]
    decoded=decode_audio(f)[:len(master)]
    corrs=[float(np.corrcoef(master[:,i],decoded[:,i])[0,1]) for i in range(2)]
    print('Stereo correlations against original mix',corrs)
    assert min(corrs)>.98
    info.update(title=title,capture='reel',name=file.name,transitions=forced,
        checked=datetime.now(timezone.utc).isoformat(),sources={k:v.name for k,v in source.items()},
        soundtrack=checksum(audio),stereoCorrelation=corrs,assignedRate=kbps,passCount=2,keys=markers)
    Path('proof/reel-edits.json').write_text(json.dumps(plan,indent=2))
    f.rename(file)
    Path('proof/reel-review.json').write_text(json.dumps(info,indent=2))
    print('Finished',file,info['bytes'],info['sha256'])
if __name__=='__main__':
    preflight()
    if '--verify' not in sys.argv:
        if '--second' not in sys.argv:passrun(1)
        passrun(2)
    check()
