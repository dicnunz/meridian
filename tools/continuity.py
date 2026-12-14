"""Measure scene cuts, luminance and local change in an encoded tour.

For large pans, high motion can simply be part of the shot. The reported
numbers are intended to guide visual inspection of outlier frames.
"""
from pathlib import Path
import numpy as np
import subprocess
import sys
import json


def assess(file, frames=210):
    command = [
        "ffmpeg","-loglevel","error","-threads","2","-i",str(file),
        "-filter_threads","1","-vf","scale=640:360:flags=area,format=gray",
        "-f","rawvideo","-pix_fmt","gray","-"
    ]
    raw = subprocess.check_output(command)
    samples = np.frombuffer(raw,dtype=np.uint8).reshape(-1,360,640)
    assert len(samples) == frames, (file,len(samples))
    levels = samples.mean((1,2))
    width = samples.std((1,2))
    delta = np.abs(np.diff(samples.astype(np.int16),axis=0))
    blocks = delta.reshape(frames-1,18,20,32,20).mean((2,4))
    nearby = .5*(np.roll(blocks,-1,axis=0)+np.roll(blocks,1,axis=0))
    peak = np.maximum(blocks - nearby,0)
    peak[[0,-1]] = 0
    j,y,x = map(int,np.unravel_index(peak.argmax(),peak.shape))
    motion = delta.mean((1,2))
    avg = np.interp(np.arange(frames-1),[0,1,frames-2],[1,1,1])*.01
    for k in [-3,-2,-1,1,2,3]:
        avg += np.roll(motion,k)/6
    highest = motion/avg
    highest[:3]=highest[-3:]=1
    return dict(
        scene=file.stem,
        mean=round(float(levels.mean()),1),
        minSD=round(float(width.min()),1),
        luminance=round(float(np.max(abs(np.diff(levels)))),2),
        freezes=int(np.sum(motion<.025)),
        variation=round(float(np.max(highest)),3),
        at=int(np.argmax(highest))+1,
        peak=round(float(peak[j,y,x]),1),
        patch=[j+1,x,y],
        range=[round(float(x),2) for x in np.percentile(motion,[0,50,100])],
    )


if __name__=="__main__":
    directory=Path(sys.argv[1])
    films=sorted(directory.glob("[0-9][0-9].mp4"))
    metrics=[]
    for path in films:
        data=assess(path)
        metrics.append(data)
        print(data,flush=True)
    (directory/"continuity.json").write_text(json.dumps(metrics,indent=2))

