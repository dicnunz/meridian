"""Create the small in-world television broadcast from completed tour cuts."""
from pathlib import Path
import argparse
import subprocess
from tempfile import TemporaryDirectory

parser=argparse.ArgumentParser()
parser.add_argument('cuts',type=Path)
parser.add_argument('sound',type=Path)
parser.add_argument('--count',type=int,default=25)
parser.add_argument('--output',type=Path,default=Path('assets/habitat.webm'))
args=parser.parse_args()
with TemporaryDirectory() as tmp:
    files=[args.cuts/f'{n:02d}.mp4' for n in range(args.count)]
    for source in files:
        if not source.is_file():
            raise FileNotFoundError(source)
    manifest=Path(tmp)/'scenes.ffconcat'
    manifest.write_text(''.join("file '"+str(s.resolve())+"'\n" for s in files))
    # The room has a 4:3 set with a curved face. Cut a central window
    # from the widescreen film and use narrow-band mono for its speaker.
    fx=('fps=15,crop=1440:1080,'
        'scale=224:168:flags=lanczos:in_range=full:out_range=tv:in_color_matrix=bt709:out_color_matrix=bt709,'
        'setsar=1,format=yuv420p')
    seconds=args.count*7
    audio=f'highpass=f=115,lowpass=f=5920,afade=t=in:d=0.15,afade=t=out:st={seconds-.42}:d=0.42'
    cmds=['ffmpeg','-hide_banner','-v','error','-y','-threads','1','-filter_threads','1',
        '-f','concat','-safe','0','-i',str(manifest),'-i',str(args.sound),'-t',str(seconds),
        '-map','0:v:0','-map','1:a:0','-vf',fx,'-af',audio,'-c:v','libvpx-vp9',
        '-crf','35','-b:v','0','-g','105','-threads','1','-row-mt','1','-cpu-used','4',
        '-color_range','tv','-colorspace','bt709','-color_trc','bt709','-color_primaries','bt709',
        '-c:a','libopus','-b:a','30k','-ac','1','-metadata','title=Meridian | Habitat channel',str(args.output)]
    subprocess.run(cmds,check=True)
    print(args.output,args.output.stat().st_size,seconds,'seconds')
