"""Contact proof of exact frame numbers from a decoded master, for QC and editing."""
import sys,subprocess,math,json
from pathlib import Path
def review(name,frames=None,cols=None,width=276):
    meta=json.loads(Path('proof/'+name+'-review.json').read_text())
    file=Path('Clips')/meta["name"]
    n=meta["frames"]
    portrait=meta['video'].startswith('1080x')
    if not frames:
        prev=-35; frames=[0,n-1]+[round(s*60) for s in meta.get('transitions',[])]
        for i in range(30,n-20,120 if n>2200 else 67):
            if min(abs(k-i) for k in frames)>20: frames.append(i)
        for k,v in meta['motion']['strongest'][:3]:
            if min(abs(t-k) for t in frames)>15 and v>8.4: frames.append(k)
    frames=list(sorted(set(range(n)).intersection(frames)))
    cols=cols or (6 if portrait else 4)
    rows=math.ceil(len(frames)/cols)
    if portrait:width=162
    out='work/'+name+'-check.jpg'
    which="select='"+'+'.join(f'eq(n,{k})' for k in frames)+"'"
    vf=which+f",scale={width}:-2:flags=area,setsar=1,tile={cols}x{rows}:padding=2:color=0x131416"
    args=['ffmpeg','-nostdin','-v','error','-y','-xerror','-threads','2','-i',str(file),'-map','0:v','-filter_threads','1','-vf',vf,'-frames:v','1','-q:v','2',out]
    subprocess.run(args,check=True)
    print(name,'frames',frames)
    print("  ",meta['video'],'duration',meta['seconds'],meta['bytes']/1e6,'MB',meta['sound']['lufs'],'LUFS',meta['sound']['peak_dbtp'],'dBTP','RMS',meta['sound']['rms'])
    p=meta['motion']
    print("  motion",p['meanMotion'],p['strongest'][:5],'cuts',p['cuts'],'holds',p['holdCount'],'luma',p['lowMean'],p['highMean'],'minimum contrast',p['minContrast'])
    return frames
if __name__=="__main__":
    review(sys.argv[1], list(map(int,sys.argv[2:])))
