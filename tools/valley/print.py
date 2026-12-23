"""Mux consecutive RGB game fragments into an SDR, progressive, stereo MP4.
Full-frame accounting is mandatory except for the labelled --proof mode.
No generated pictures, interpolation, retiming, overlays or replacement audio.
"""
from pathlib import Path
import argparse, hashlib, json, math, os, re, subprocess, time
base=Path('qa/works/tmp')
def digest(path):
    with path.open('rb') as f:
        return hashlib.file_digest(f,'sha256').hexdigest()

def read(path):
    return json.loads(path.read_bytes())

def probe(path):
    command=['ffprobe','-v','error','-of','json','-show_format','-show_streams','-show_packets',
       '-show_entries','packet=stream_index,pts,dts,duration,flags,pos,size',str(path)]
    return json.loads(subprocess.check_output(command))

def audio(path):
    command=['ffmpeg','-hide_banner','-nostdin','-vn','-i',str(path),'-map','0:a:0','-af',
       'ebur128=peak=true','-f','null','-']
    out=subprocess.run(command,check=True,capture_output=True,text=True).stderr
    return {label:float(re.findall(pattern,out)[-1]) for label,pattern in [
          ('LUFS',r'I:\s+(-?[0-9.]+) LUFS'),('LRA',r'LRA:\s+(-?[0-9.]+) LU\s'),
          ('dBTP',r'Peak:\s+(-?[0-9.]+) dBFS')]}

def examine(path, width, height, count, fps, check_audio=True):
    data=probe(path)
    video,sound=data['streams']
    assert video['codec_name']=='h264' and video['pix_fmt']=='yuv420p'
    assert [video['width'],video['height']]==[width,height]
    assert video['field_order']=='progressive'
    assert video['color_range']=='tv' and video['chroma_location']=='left'
    assert all(video[k]=='bt709' for k in ['color_transfer','color_primaries','color_space'])
    assert video['avg_frame_rate']==str(fps)+'/1'
    assert int(video['nb_frames'])==count
    assert int(video['start_pts'])==int(sound['start_pts'])==0
    assert sound['codec_name']=='aac' and sound['channel_layout']=='stereo'
    rate=int(sound['sample_rate'])
    assert rate==48000
    assert abs(float(video['duration'])-count/fps)<.00001
    assert abs(float(sound['duration'])-count/fps)<.001
    assert abs(float(data['format']['duration'])-count/fps)<.001
    info={}
    for index,s in enumerate([video,sound]):
        packets=[p for p in data['packets'] if p['stream_index']==index]
        times=sorted(p['pts'] for p in packets)
        shift=packets[0]['dts']
        num,den=map(int,s['time_base'].split('/'))
        cadence=1024 if index else int(den/(num*fps))
        assert len(set(times))==len(times)
        assert all(p['dts']==shift+i*cadence for i,p in enumerate(packets))
        assert all(t==times[0]+i*cadence for i,t in enumerate(times))
        if index==0:
            assert times[0]==0 and len(packets)==count
            assert packets[0]['flags'].startswith('K')
        info[s['codec_name']]={'packets':len(packets),'bps':int(s['bit_rate'])}
    with path.open('rb') as f: pre=f.read(256*1024)
    assert pre.find(b'ftyp')==4 and 0<pre.find(b'moov')<pre.find(b'mdat')
    levels=audio(path)
    if check_audio:
        assert levels['dBTP']<-.4 and abs(levels['LUFS']+16)<.32
    info.update(levels)
    return info

def filtergraph(w,h):
    # Convert RGB once. Use the same display levels as the canvas and
    # let the color matrix, transfer flag and quantization range
    # describe a standard HD video signal.
    return ('zscale=w=%d:h=%d:rangein=full:matrixin=gbr:range=limited:matrix=709:'
            'filter=spline36:chromal=left:dither=error_diffusion,format=yuv420p')%(w,h)

def source(name,sound,parts=0):
    folder=base/name
    mix=base/sound
    reel=read(folder/'parts.json')
    script=read(folder/'take.json')
    if parts:
        assert 0<parts<=len(reel)
        reel=reel[:parts]
    else:
        check={'turnout':'scanRoad','runabout':'scanWake'}.get(script['plan'].get('kind'),'scanTake')
        subprocess.run(['node','tools/valley/'+check+'.js',name],check=True)
    proof=read(mix/'stereo.json')
    src=mix/'stereo.wav'
    assert digest(src)==proof['SHA256'] and proof['sampleRate']==48000
    if not parts:
        assert proof['take']==name
        assert digest(folder/'walk.json')==read(mix/'pickup.json')['walk']
    fps=script['fps']
    assert proof['samples']==int(script['plan']['seconds']*proof['sampleRate'])
    first=reel[0]
    files=[]
    frames=0
    for r in reel:
        assert r['format']=='gbrp'
        assert (r['width'],r['height'])==(first['width'],first['height'])
        assert r['tick']==frames*script['rate']//fps
        f=folder/r['file']
        assert f.stat().st_size==r['encoded']
        files.append(f)
        frames+=r['n']
    if not parts:assert frames==int(script['plan']['seconds']*fps)
    return files,src,frames,fps,first,script['plan'].get('kind')

def unpack(out,files):
    with out.open('w') as f:
        print('ffconcat version 1.0',file=f)
        for path in files:
            assert re.fullmatch(r'[A-Za-z0-9_./-]+',str(path.resolve()))
            print('file',str(path.resolve()),file=f)

def render(args):
    files,src,frames,fps,first,kind=source(args.name,args.sound,args.proof)
    folder=base/args.dest
    folder.mkdir(parents=True,exist_ok=True)
    parts=folder/'order.ffconcat'
    unpack(parts,files)
    h=args.height or first['height']
    w=round(first['width']*h/first['height'])
    assert h<=first['height'] and w%2==h%2==0
    title={'turnout':'Departure','runabout':'Launch'}.get(kind,'Waterworks')
    label='proof' if args.proof else title
    path=folder/(label+'.mp4')
    temp=path.with_suffix('.encoding.mp4')
    seconds=frames/fps
    vf=filtergraph(w,h)
    # Time bases in all the sources are identical. Leave B-frame
    # reordering to the codec and require contiguous packet times.
    command=['ffmpeg','-v','warning','-hide_banner','-nostdin','-y','-filter_threads','1',
        '-threads','2','-f','concat','-safe','0','-i',str(parts),'-i',str(src),
        '-map','0:v:0','-map','1:a:0','-vf',vf,'-fps_mode','passthrough',
        '-t',str(seconds),'-map_metadata','-1','-map_chapters','-1',
        '-c:v','libx264','-preset',args.preset,'-tune','film','-crf',str(args.crf),
        '-profile:v','high','-g',str(2*fps),'-threads:v',str(args.threads),
        '-x264-params','rc-lookahead=41:aq-mode=3:aq-strength=0.87:colorprim=bt709:transfer=bt709:colormatrix=bt709',
        '-maxrate',args.maxrate,'-bufsize',str(2*int(args.maxrate[:-1]))+'M',
        '-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-color_range','tv',
        '-chroma_sample_location','left','-tag:v','avc1','-c:a','aac','-ac','2',
        '-b:a','256k','-ar','48000','-metadata','title=Meridian | '+title,
        '-movflags','+faststart',str(temp)]
    time0=time.monotonic()
    print('Printing',len(files),'parts',w,h,frames,fps,'fps',flush=True)
    subprocess.run(command,check=True)
    elapsed=round(time.monotonic()-time0,3)
    checks=examine(temp,w,h,frames,fps,not args.proof)
    result=dict(take=args.name,title=title,width=w,height=h,frames=frames,fps=fps,seconds=seconds,filters=vf,
                encodeSeconds=elapsed,bytes=temp.stat().st_size,SHA256=digest(temp),
                encoder={'crf':args.crf,'preset':args.preset,'maxrate':args.maxrate},
                stereo=digest(src),checks=checks)
    print(json.dumps(result,indent=2))
    os.replace(temp,path)
    (folder/(label+'.json')).write_text(json.dumps(result,indent=2)+'\n')
    return result

if __name__=='__main__':
    ap=argparse.ArgumentParser(description=__doc__)
    ap.add_argument('name')
    ap.add_argument('sound')
    ap.add_argument('dest')
    ap.add_argument('--proof',type=int,default=0,help='For testing only, first N completed fragments')
    ap.add_argument('--height',type=int,choices=[1080,1440])
    ap.add_argument('--preset',default='slow',choices=['fast','medium','slow','slower'])
    ap.add_argument('--maxrate',default='76M')
    ap.add_argument('--threads',type=int,default=3)
    ap.add_argument('--crf',type=float,default=14.5)
    render(ap.parse_args())
