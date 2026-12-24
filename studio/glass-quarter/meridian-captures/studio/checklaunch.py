"""Post-master image QA. Decode each shot with integer-second preroll and
trim on frame counts independently of the edit's fractional-timestamp seeks.
Verify both edges of every edit by pixel hash and record SSIM at each index.
"""
from pathlib import Path
from gate import checksum
from plan import edits,TOTAL,FPS
from collections import Counter
from dataclasses import asdict
import subprocess,json,hashlib,math
import numpy as np
m=json.loads(Path('proof/reel-review.json').read_text())
file=Path("Clips") / m["name"]
lst=json.loads(Path('proof/reel-edits.json').read_text())
assert m["sha256"]==checksum(file)
checks=[]
scores=[]
bySource=Counter()
def trim(n,count):
    i=n%FPS
    return f'trim=start_frame={i}:end_frame={i+count},setpts=PTS-STARTPTS'
for j,(e,edl) in enumerate(zip(edits,lst,strict=True)):
    assert all(edl[k]==v for k,v in asdict(e).items())
    assert edl['sourceVideo']==e.metadata['sha256']
    if not bySource[e.name]:assert edl['sourceVideo']==checksum(e.file)
    bySource[e.name]+=e.length
    st=Path('proof/tmp-similarity.txt')
    fg=f"[0:v]{trim(e.start,e.length)},split=2[ref][hash];[hash]select='eq(n,0)+eq(n,{e.length-1})'[edge];[1:v]{trim(e.pos,e.length)}[m];[ref][m]ssim=stats_file={st}:shortest=1[q]"
    out=subprocess.check_output(['ffmpeg','-loglevel','error','-y','-xerror','-nostdin','-threads','2',
        '-ss',str(e.start//FPS),'-i',str(e.file),'-threads','2','-ss',str(e.pos//FPS),'-i',str(file),
        '-filter_complex_threads','2','-filter_complex',fg,'-map','[edge]','-an','-threads:v','1','-fps_mode','passthrough','-pix_fmt','yuv420p','-c:v','rawvideo','-f','framehash','-hash','sha256','-',
        '-map','[q]','-threads:v','1','-an','-fps_mode','passthrough','-f','null','/dev/null'])
    frames=[l.split(',')[-1].strip() for l in out.decode().splitlines() if l.startswith('0,')]
    assert frames==[edl['firstFrame'],edl['lastFrame']],(e,frames)
    vals=[]
    for i,line in enumerate(st.read_text().splitlines()):
        raw=dict(v.split(':') for v in line.split() if ':' in v)
        assert int(raw['n'])==i+1
        vals.append(float(raw['All']))
    assert len(vals)==e.length and sum(1 for t in vals if math.isfinite(t))==len(vals)
    check=dict(first=e.pos,name=e.name,frames=e.length,checkedEdgeHashes=frames,
        minimum=min(vals),mean=round(float(np.mean(vals)),6),worstFrame=int(np.argmin(vals))+e.pos)
    scores+=vals
    print(e.action.ljust(30),e.pos,e.length,check['mean'],check['minimum'],check['worstFrame'],flush=True)
    checks.append(check)
assert len(bySource)==9 and len(scores)==TOTAL
st.unlink()
proof=dict(sha256=m['sha256'],frames=len(scores),sourceFrames=bySource,mean=float(np.mean(scores)),
    lowest=min(scores),p01=float(np.quantile(scores,.01)),edits=checks)
print('Compared all',TOTAL,'frames',len(bySource),'clips mean',proof['mean'],'lowest',proof['lowest'],'p01',proof['p01'])
Path('proof/reel-match.json').write_text(json.dumps(proof,indent=2))
assert proof['mean']>.935 and proof['lowest']>.73
