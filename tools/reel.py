"""Assemble the tour from the renderer's original 1440p frames.

Use film.js feature 2560 30 and render the score with tools/score.py,
then run python tools/reel.py qa/feature qa/meridian.wav Meridian-tour.mp4.
"""
from pathlib import Path
import argparse
import json
import subprocess
import re
import time


def scene_names():
    data=(Path(__file__).resolve().parent.parent/'src/tour.js').read_text()
    # The shots array indexes camera moves and their place names.
    definition=re.search(r'const shots\s*=\s*\[(.*?)\n\s*\]',data,re.S).group(1)
    names=re.findall(r'\[\s*\d+\s*,\s*["\x27](.*?)["\x27]\s*\]',definition)
    if len(names)!=25:
        raise ValueError('The 25 camera moves do not match the soundtrack')
    return names


descriptions=[
    'Piano and strings. Birds sing above the fields.',
    'A cow lows in the distance.',
    'Dry stalks brush against each other.',
    'The wind pump turns with a creak.',
    'Wind gathers over the water.',
    'A boat motor hums under the roar of the falls.',
    'Footsteps echo behind the falling water.',
    'A bicycle chain ticks. Birds call.',
    'Tyres thump over the bridge joints.',
    'The music opens out over the city.',
    'A hiss of steam. Cups clink amid quiet chatter.',
    'Voices carry from the stands.',
    'Strings rise over the wind.',
    'Rain patters on wet streets. Engines pass.',
    'Wipers sweep across the glass.',
    'The downpour fades away.',
    'Wind across the snow.',
    'A high whine rushes past.',
    'The sound softens to a steady rumble.',
    'A low hum and a series of passing pulses.',
    'A sustained note above the clouds.',
    'Clockwork ticks under the music.',
    'The mechanical sounds recede.',
    'Music alone.',
    'Birdsong returns. The last chord fades.',
]


def stamp(ms):
    return f'00:{ms//60000:02d}:{(ms//1000)%60:02d},{ms%1000:03d}'


def captions(directory,names):
    tags=[';FFMETADATA1','title=Meridian — An Acre of Sky',
          'album=Meridian','comment=Recorded in the interactive habitat. Original score and sound design.']
    sub=[]
    for i,title in enumerate(names):
        tags+=['[CHAPTER]','TIMEBASE=1/1000',f'START={i*7000}',f'END={(i+1)*7000}',f'title={title}']
        sub+=[str(i+1),stamp(i*7000+333)+' --> '+stamp(i*7000+5870),title,'['+descriptions[i]+']','']
    info=directory/'tour.ffmeta'
    info.write_text('\n'.join(tags)+'\n')
    track=directory/'tour.en.srt'
    track.write_text('\n'.join(sub)+'\n')
    return info,track


def run(args):
    names=scene_names()
    folder=args.directory
    scenes=range(len(names))
    fr=30
    count=7*fr
    video=[folder/'frames'/f'2560-{fr}-{j}-{n}.jpg' for j in scenes for n in range(count)]
    if args.test:
        video=[video[j*count+n] for j in (0,2,6,13,17,23) for n in range(60,120)]
    if not all(f.exists() and f.stat().st_size>2000 for f in video):
        raise FileNotFoundError('Some of the tour frames are missing')
    args.file.parent.mkdir(parents=True,exist_ok=True)
    tags,track=captions(folder,names)
    if not args.sound.is_file():raise FileNotFoundError(args.sound)
    seconds=len(video)/fr
    base=['ffmpeg','-y','-hide_banner','-v','error','-filter_threads','2',
          '-threads','2','-f','image2pipe','-framerate','30','-vcodec','mjpeg','-i','pipe:0']
    filters=['scale=1920:1080:flags=lanczos+accurate_rnd:in_range=full:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709',
             'format=yuv420p','setsar=1']
    if not args.test:filters+=['fade=t=out:st=173.4:d=1.57']
    prefix=str(folder/('checklog' if args.test else 'tourlog'))
    codec=['-t',str(seconds),'-map','0:v:0','-vf',','.join(filters),
           '-c:v','libx264','-threads',str(args.threads),'-profile:v','high',
           '-level:v','4.1','-preset',args.preset,'-b:v',str(args.kbps)+'k',
           '-maxrate','22500k','-bufsize','32000k','-pix_fmt','yuv420p',
           '-g','60' if args.test else '210','-keyint_min','15',
           '-force_key_frames','expr:gte(t,n_forced*'+('2' if args.test else '7')+')',
           '-x264-params','aq-mode=3:aq-strength=0.78:rc-lookahead=70:deblock=-1,-1',
           '-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-color_range','tv',
           '-passlogfile',prefix]
    extra=['-i',str(args.sound)]
    last=['-map','1:a:0','-c:a','aac','-b:a','192k','-ar','48000','-ac','2',
          '-metadata:s:a:0','title=An Acre of Sky','-metadata:s:a:0','language=und']
    if not args.test:
        extra+=['-f','ffmetadata','-i',str(tags),'-i',str(track)]
        last+=['-map_metadata','2','-map_chapters','2','-map','3:s:0','-c:s','mov_text',
               '-metadata:s:s:0','language=eng','-metadata:s:s:0','handler_name=Locations and sounds',
               '-disposition:s:0','0']
    temp=args.file.with_suffix('.part.mp4')
    last+=['-movflags','+faststart',str(temp)]
    for n in (1,2):
        if n==1 and args.resume:continue
        start=time.perf_counter()
        cmd=base+([] if n==1 else extra)+codec+['-pass',str(n)]
        cmd+=(['-an','-f','null','-'] if n==1 else last)
        with subprocess.Popen(cmd,stdin=subprocess.PIPE) as pipe:
            for j,f in enumerate(video):
                pipe.stdin.write(f.read_bytes())
                if (j+1)%count==0 or j==len(video)-1:
                    print(f'Pass {n}   {j+1}/{len(video)}   {time.perf_counter()-start:.1f} s',flush=True)
            pipe.stdin.close()
            if pipe.wait()!=0:raise RuntimeError('Video encode failed')
    if not args.test:
        optional = temp.with_suffix('.captioned.mp4')
        subprocess.run(['node', str(Path(__file__).with_name('movieTrack.js')), str(temp), str(optional)], check=True)
        optional.replace(temp)
    data=json.loads(subprocess.check_output(['ffprobe','-loglevel','error','-show_streams',
           '-show_chapters','-show_format','-of','json',str(temp)]))
    assert abs(float(data['format']['duration'])-seconds)<.021
    v,a=data['streams'][:2]
    assert int(v['nb_frames'])==len(video)
    assert (v['width'],v['height'],v['color_range'],v['pix_fmt'])==(1920,1080,'tv','yuv420p')
    assert (a['sample_rate'],a['channels'])==('48000',2)
    if not args.test:
        assert [c['tags']['title'] for c in data['chapters']]==names
        assert any(t.get('codec_name')=='mov_text' and not t['disposition']['default'] for t in data['streams'])
    temp.replace(args.file)
    print(args.file,seconds,args.file.stat().st_size)


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('directory',type=Path)
    parser.add_argument('sound',type=Path)
    parser.add_argument('file',type=Path)
    parser.add_argument('--test',action='store_true')
    parser.add_argument('--resume',action='store_true')
    parser.add_argument('--kbps',type=int,default=7640)
    parser.add_argument('--threads',type=int,default=4)
    parser.add_argument('--preset',default='slow')
    run(parser.parse_args())

