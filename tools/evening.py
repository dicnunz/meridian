"""The Hours Between. Render and check the stereo masters.

Use python tools/chamber.py to populate the verified sample library.
Run python tools/evening.py to render everything into qa/noon. Add
--bundle to update the two in-game stems. Use --remix to retain the
raw takes and change only orchestral balance and the mastering chain.
"""
from pathlib import Path
from subprocess import check_output, run
import argparse
import json
import numpy as np

from performance import RATE, rms, ramp, ticket, band
from score import master, write, loudness
from halfLight import DURATION, piece
from foley import landscape

PARTS = ('strings', 'glass', 'stage', 'field')
TITLE = 'The Hours Between'


def session(directory, remix):
    cue_sheet = check_output(['node', Path(__file__).with_name('cues.js')])
    cues = json.loads(cue_sheet)
    assert cues['duration'] == DURATION
    path = directory/'cues.json'
    if remix:
        assert cue_sheet == path.read_bytes(), 'Re-record against changed time sheet'
    else:
        path.write_bytes(cue_sheet)
        strings, glass, stage = piece(cues)
        field = landscape(cues)
        for key, x in zip(PARTS, (strings, glass, stage, field), strict=True):
            np.save(directory/(key+'.npy'), x)
    return {k: np.load(directory/(k+'.npy')) for k in PARTS}, cues


def encode(source, dest, name, kbps):
    run(['ffmpeg','-loglevel','error','-y','-i',source,'-ar','48000',
         '-c:a','libmp3lame','-b:a',f'{kbps}k','-metadata','album=Meridian',
         '-metadata','title='+name,dest], check=True)
    raw = check_output(['ffmpeg','-loglevel','error','-i',dest,
                        '-ar','48000','-ac','2','-f','f32le','-'])
    y = np.frombuffer(raw,'<f4').reshape(-1,2)
    assert len(y)==RATE*DURATION and np.amax(abs(y))<.996
    print(name,len(y),'decoded stereo frames',round(loudness(y),2),'LUFS',
          'peak',np.amax(abs(y)),flush=True)
    return y


def summary(sound, names):
    # Check the whole file for loss of a channel, harsh overload, silence
    # and isolated clicks. A single source is allowed to sit hard left.
    assert sound.shape == (RATE*DURATION,2)
    assert abs(loudness(sound)+16.8)<.43
    assert np.amax(abs(sound))<.945
    assert max(abs(sound[0]))<.003 and max(abs(sound[-1]))<.003
    per_second = np.mean(sound.reshape(DURATION,-1,2)**2,axis=1)**.5
    assert np.all(per_second[1:-1]>.0034)
    assert np.max(np.abs(np.diff(sound,axis=0))) < .693
    levels=[]
    for i,name in enumerate(names):
        snippet=sound[i*5*RATE:(i+1)*5*RATE]
        sides=np.corrcoef(snippet.T)[0,1]
        spectral={}
        for bandname,lo,hi in [('low',22,148),('body',148,720),
                               ('mid',720,2716),('high',2716,18000)]:
            spectral[bandname]=round(20*np.log10(rms(band(snippet,lo,hi))),3)
        power=round(loudness(snippet),3)
        levels.append(dict(name=name,dbfs=20*np.log10(rms(snippet)),
                           lufs=power,correlation=sides,bands=spectral))
        assert -31<power<-9.8 and sides>-.31
    return levels


def mix(directory, parts, cues, bundle):
    score = parts['strings'] + .899*parts['glass'] + parts['stage']
    air = parts['field']*.958
    # Trim the hiss under the tram and keep the little clicks in the
    # gallery. In the night sky, move below the orchestral tuttis.
    t = ticket(DURATION)
    air *= (1-.159*ramp(t,29.79,35.38,.424,.74)
            -.14*ramp(t,109.,120.,1.071,.917))[:,None]
    film = master(score+air,-16.8)
    levels = summary(film,cues['scenes'])
    (directory/'mix.json').write_text(json.dumps(levels,indent=2)+'\n')
    write(directory/'film.wav',film,DURATION)
    if not bundle:
        return
    # Two stems allow listening in free play without synchronised
    # train, animal and trapeze sounds following the explorer around.
    music=master(score,-16.8)
    ambience=master(air,-28.46)
    write(directory/'score.wav',music,DURATION)
    write(directory/'field.wav',ambience,DURATION)
    a=encode(directory/'score.wav',Path('assets/hours.mp3'),TITLE,160)
    b=encode(directory/'field.wav',Path('assets/air.mp3'),TITLE+' (ambience)',96)
    play=a+b
    print('Live pair',round(loudness(play),2),'LUFS','peak',np.amax(abs(play)))
    assert np.amax(abs(play))<1.32 and abs(loudness(play)+16.8)<1.65


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--directory',type=Path,default=Path('qa/noon'))
    parser.add_argument('--remix',action='store_true')
    parser.add_argument('--bundle',action='store_true')
    args=parser.parse_args()
    args.directory.mkdir(parents=True,exist_ok=True)
    parts,cues=session(args.directory,args.remix)
    mix(args.directory,parts,cues,args.bundle)
