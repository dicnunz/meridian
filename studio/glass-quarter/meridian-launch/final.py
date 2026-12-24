"""Feed one raw timeline to one H.264 encoder, resuming the pipe for the last shot."""
from time import monotonic
from pathlib import Path
import subprocess,os,json,sys
from contextlib import ExitStack
src=Path('deliver.py').read_text()
# Reuse the exact picture timing, input list and grade of the check print.
exec(src[:src.index('assert tail.is_file()')])
assert size=='1920x1080' and first==544
filters.append(''.join(join)+f'concat=n={len(join)}:v=1:a=0,settb=1/30,setpts=N[out]')
header=cmd+['-filter_complex',';'.join(filters),'-map','[out]','-pix_fmt','yuv420p','-r','30','-threads','1','-c:v','rawvideo','-f','rawvideo','pipe:1']
encoder=['ffmpeg','-hide_banner','-nostdin','-y','-loglevel','error','-f','rawvideo','-s',size,'-pixel_format','yuv420p','-r','30','-i','pipe:0','-i','work/launch.wav','-map','0:v:0','-map','1:a:0']
bit=src[src.index("'-map_metadata'"):src.index('time=monotonic()')].strip()
encoder+=eval('['+bit)
tailer=['ffmpeg','-v','error','-nostdin','-y','-filter_threads','2','-f','rawvideo','-pixel_format','rgba','-s',size,'-r','30','-i','pipe:0','-vf','scale=iw:ih:flags=lanczos+accurate_rnd+full_chroma_int:in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p,setsar=1','-threads','1','-r','30','-c:v','rawvideo','-f','rawvideo','pipe:1']
t=monotonic()
with subprocess.Popen(encoder,stdin=subprocess.PIPE) as rec:
  subprocess.run(header,stdout=rec.stdin,check=True)
  print('Opening and 11 cuts encoded in',round(monotonic()-t,2),flush=True)
  f=Path('work/aerial.mp4')
  if not f.is_file():
    print('Continue when camera pass is complete',flush=True)
    assert input().strip()=='finish'
  assert f.is_file()
  meta=json.loads(subprocess.check_output(['ffprobe','-v','error','-show_entries','stream=nb_frames,width,height','-of','json',str(f)]))
  assert meta['streams'][0]==dict(width=1920,height=1080,nb_frames='136')
  with subprocess.Popen(['node','title.cjs'],stdout=subprocess.PIPE,env={**os.environ,'REEL':str(f)}) as movie:
    subprocess.run(tailer,stdin=movie.stdout,stdout=rec.stdin,check=True)
    assert movie.wait()==0
  rec.stdin.close()
  assert rec.wait()==0
print('Final 25-second master encoded',round(monotonic()-t,2),flush=True)
subprocess.run([sys.executable,'checkmovie.py',str(output)],check=True)
