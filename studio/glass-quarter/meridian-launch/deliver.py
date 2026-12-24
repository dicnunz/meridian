"""Edit at exact frame boundaries. The moving document and logo are an end plate."""
import json,os,subprocess,sys
from pathlib import Path
from fractions import Fraction
from time import monotonic
portrait='--feed' in sys.argv
small='--check' in sys.argv
mode='feed' if portrait else 'wide'
video=Path('work/feed.mp4')
clips=Path('../meridian2/qa/opal')
plan=json.loads(Path('plan.json').read_text())
fps=30
size='1080x1350' if portrait else '1920x1080'
tail=Path('work/'+mode+'.rgba')
first=544
output=Path('Meridian-Launch'+('-Feed' if portrait else '')+'.mp4')
if small:output=Path('work/'+mode+'-audition.mp4')
cmd=['ffmpeg','-v','error','-nostdin','-y','-stats_period','3','-filter_complex_threads','3']
filters=[]
join=[]
num=0
for i,(start,id,trim,place) in enumerate(plan):
    if start>=first:break
    dur=plan[i+1][0]-start
    if portrait:
        # All following vertical angles were composed again in the game.
        if i==0:cmd+=['-threads','3','-i',str(video)]
        idx=0
        if i==0:filters.append('[0:v]split='+str(len(plan)-2)+''.join(f'[p{u}]' for u in range(len(plan)-2)))
        source=f'p{i}'
        trim=start
        num=1
    else:
        file=Path('work/halo.mp4') if id=='halo' else clips/('%02d.mp4'%id)
        assert file.exists() and trim+dur<=150
        cmd+=['-threads','1','-i',str(file)]
        source=f'{num}:v'
        num+=1
    # Light, scene-specific print timing. Keep colour temperature changes from
    # the simulation and hold bright bulbs below an overloaded white point.
    contrast=1.031 if id in {'halo',7,13} else 1.011
    brightness=.008 if id in {4,6,8,9,13,15,16,17,20,21} else .0045
    saturation=1.062 if id in {'halo',7,13} else (1.012 if id in {15,16,17,20,21} else 1.032)
    trim=f'trim=start_frame={trim}:end_frame={trim+dur}'
    grade=f'eq=brightness={brightness}:contrast={contrast}:saturation={saturation}'
    filters.append(f'[{source}]{trim},setpts=PTS-STARTPTS,{grade},setsar=1,settb=1/30,format=yuv420p[a{i}]')
    join.append(f'[a{i}]')
assert tail.is_file() and tail.stat().st_size==4*(750-first)*int(size.split('x')[0])*int(size.split('x')[1])
cmd+=['-f','rawvideo','-pixel_format','rgba','-s',size,'-r','30','-i',str(tail),'-i','work/launch.wav']
filters.append(f'[{num}:v]setpts=PTS-STARTPTS,scale=iw:ih:flags=lanczos+accurate_rnd+full_chroma_int:in_range=full:out_range=tv:out_color_matrix=bt709,setsar=1,settb=1/30,format=yuv420p[tail]')
join.append('[tail]')
filters.append(''.join(join)+f'concat=n={len(join)}:v=1:a=0,settb=1/30,setpts=N'+(',scale=-2:540:flags=lanczos' if small else '')+'[out]')
cmd+=['-filter_complex',';'.join(filters),'-map','[out]','-map',f'{num+1}:a:0','-map_metadata','-1','-sn','-dn','-metadata','title=Meridian · The Glass Quarter','-metadata','comment=Launch trailer · Cinematic captures from Meridian','-c:v','libx264','-preset','veryfast' if small else 'slow','-profile:v','high','-level:v','4.1','-pix_fmt','yuv420p','-r','30','-g','60','-keyint_min','8','-force_key_frames',','.join(str(round(row[0]/fps,6)) for row in plan[1:-1])+',20,22.5','-threads','3','-crf','17' if small else '14.5','-maxrate','20M','-bufsize','22M','-x264-params','aq-mode=3:aq-strength=0.87:ref=4:rc-lookahead=52:bframes=3:deblock=-1,-1','-color_range','tv','-color_primaries','bt709','-colorspace','bt709','-color_trc','bt709','-c:a','aac','-b:a','256k','-ac','2','-ar','48000','-movflags','+faststart+write_colr',str(output)]
time=monotonic()
subprocess.run(cmd,check=True)
info=json.loads(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration,size:stream=codec_name,nb_frames,width,height,duration,r_frame_rate,avg_frame_rate,start_time,profile,color_space','-of','json',str(output)]))
vs,a=info['streams']
assert vs['nb_frames']=='750' and Fraction(vs['r_frame_rate'])==30 and Fraction(vs['avg_frame_rate'])==30
assert float(vs['start_time'])==float(a['start_time'])==0 and float(a['duration'])==float(vs['duration'])==25
assert a['codec_name']=='aac' and vs['codec_name']=='h264'
print('seconds',round(monotonic()-time,2),json.dumps(info))
