"""Check every frame, packet, track and sync tolerance before delivery."""
from pathlib import Path
from mix import analyze, decode_audio
import json, subprocess, hashlib, math
import numpy as np
def call(args):
    return subprocess.check_output(args)
def probe(file,*opt):
    return json.loads(call(['ffprobe','-v','error',*opt,'-of','json',str(file)]))
def checksum(path,algo='sha256'):
    return hashlib.file_digest(Path(path).open('rb'),algo).hexdigest()
def inspect(path,cuts=(),n=0,fps=60,allow_holds=0,out=None,w=1920,h=1080):
    path=Path(path)
    assert path.is_file() and path.stat().st_size>100000
    info=probe(path,'-show_streams','-show_format')
    video,audio=info['streams']
    assert video['codec_name']=='h264' and video['profile']=='High' and video['pix_fmt']=='yuv420p'
    assert video['color_space']==video['color_primaries']==video['color_transfer']=='bt709'
    assert video.get('color_range')=='tv'
    assert video['width']==w and video['height']==h
    assert audio['codec_name']=='aac' and audio['channels']==2 and audio['channel_layout']=='stereo' and int(audio['sample_rate'])==48000
    assert video['avg_frame_rate']==video['r_frame_rate']==f'{fps}/1'
    assert audio['start_time']==video['start_time']=='0.000000'
    count=int(video['nb_frames'])
    assert count==n or n==0,(count,n)
    assert abs(float(video['duration'])-count/fps)<.00001
    assert abs(float(audio['duration'])-count/fps)<.0011, (float(audio['duration']),count/fps)
    times=list(probe(path,'-show_packets','-select_streams','v','-show_entries','packet=pts,dts,duration,flags')['packets'])
    assert video['time_base']=='1/60000'
    delta=60000//fps
    assert len(times)==count
    assert np.all(np.sort([v['pts'] for v in times])==delta*np.arange(count))
    assert np.all(np.diff([v['dts'] for v in times])==delta)
    assert all(v['duration']==delta for v in times)
    keys=sorted([v['pts']//delta for v in times if 'K' in v['flags']])
    gop=max(np.diff(keys+[count]))
    assert gop<=fps+1,(gop,fps)
    with path.open('rb') as f:
        head=f.read(2**20)
        assert b'ftyp' in head and 0<head.find(b'moov')<head.find(b'mdat')
    # Decode the whole film with errors fatal. Keep a compact luminance
    # fingerprint of every frame for motion and brightness analysis.
    rw,rh=(144,81) if w>h else (81,144)
    sample=call(['ffmpeg','-hide_banner','-loglevel','error','-xerror','-nostdin','-threads','2','-i',str(path),'-map','0:v:0','-vf',f'scale={rw}:{rh}:flags=area,format=gray','-filter_threads','1','-fps_mode','passthrough','-f','rawvideo','-'])
    v=np.frombuffer(sample,dtype=np.uint8).reshape(-1,rh,rw)
    assert v.shape[0]==count
    avg=v.mean(axis=(1,2))
    mn=int(v.max(axis=(1,2)).min())
    dev=v.std(axis=(1,2))
    change=np.abs(np.diff(v.astype('int16'),axis=0)).mean(axis=(1,2))
    m=np.asarray([round(t*fps) for t in cuts])
    jump=[i for i in list((np.argsort(change)[::-1]+1).astype(int)) if not len(m) or np.min(np.abs(i-m))>1][:10]
    dup=np.flatnonzero(change<=0)+1
    transient=np.flatnonzero(change>19)+1
    def r(a):return round(float(a),3)
    details=dict(lowMean=r(avg.min()),highMean=r(avg.max()),minMax=mn,minContrast=r(dev.min()),
       holdCount=len(dup),holds=dup[:15].tolist(),meanMotion=r(change.mean()),
       strongest=[[int(k),r(change[k-1])] for k in jump],quick=transient[:35].tolist(),cuts=[(int(i),r(change[i-1])) for i in m])
    a=decode_audio(path)
    assert -2<=len(a)-round(48000*count/fps)<1024,(len(a),count)
    measured=analyze(a[:round(48000*count/fps)],True)
    result=dict(name=path.name,sha256=checksum(path),md5=checksum(path,'md5'),bytes=path.stat().st_size,video=f'{w}x{h}',fps=fps,frames=count,gop=int(gop),seconds=count/fps,bitRate=int(video['bit_rate']),audioBitrate=int(audio['bit_rate']),fastStart=True,
       motion=details,sound=measured)
    if out:Path(out).write_text(json.dumps(result,indent=2))
    print('Review',path.name,count,'frames',count/fps,'s,',round(result['bitRate']/1e6,1),'Mbps,',measured['lufs'],'LUFS,',measured['peak_dbtp'],'dBTP,','motion',details['meanMotion'],details['strongest'][:3],len(dup),'identical',flush=True)
    assert len(dup)<=allow_holds and mn>=20 and dev.min()>2,(details,)
    assert -28<measured['lufs']<-12 and measured['peak_dbtp']<-.75,measured['lufs']
    assert min(measured['rms'])>-47
    return result
if __name__=='__main__':
    import sys
    for p in sys.argv[1:]: inspect(p)
