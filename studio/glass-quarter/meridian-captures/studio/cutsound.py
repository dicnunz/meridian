"""Crossover between the place sounds and the score. Use only captured sound and our own cue."""
from mix import np,json,RATE,read_take,smooth,db,loud,finish,write,voltage,analyze,peak
from scipy.io import wavfile
from scipy.signal import butter,sosfiltfilt
from pathlib import Path
from plan import edits,TOTAL,FPS
import sys
spf=RATE//FPS
def weight(n,rise=True):
    x=np.arange(n)/(max(n-1,1))
    return np.sin((np.pi*.5)*(x if rise else 1-x))
def production(pictures,total,missing=False):
    stems=np.zeros((total*spf,2))
    active=np.zeros(total*spf)
    info=[]
    for j,e in enumerate(pictures):
        # Audio can lead the next picture or continue under it.
        # Each quarter-second transition is power compensated.
        if missing and not e.report.is_file():continue
        m=e.metadata
        src,d=read_take(e.name)
        src=src[int(m.get('trim',0))*spf:]
        assert m['frames']==len(src)//spf and m['title']==d['title']
        start=e.pos*spf
        dur=e.length*spf
        fr=e.start*spf
        pad=min(fr,start,round(e.head*RATE))
        post=min(len(src)-fr-dur,len(active)-dur-start,round(e.tail*RATE))
        assert min(post,pad)>=0
        region=slice(start-pad,start+dur+post)
        clip=src[fr-pad:fr+dur+post]
        length=len(clip)
        # Calculate level on the actual cut. Keep tails even when we cut away.
        voice=sosfiltfilt(butter(2,24,btype='highpass',fs=RATE,output='sos'),clip,axis=0)
        ref=loud(voice[pad:pad+dur])
        if ref<-68:raise RuntimeError('Check low level on '+e.action+': '+str(ref))
        level=e.lev-ref
        w=np.ones(length)
        partin=0 if j==0 else min(.23,pictures[j-1].tail)
        partout=0 if j==len(pictures)-1 else min(.23,pictures[j+1].head)
        head=pad+round(partin*RATE)
        tail=post+round(partout*RATE)
        if head:w[:head]=weight(head)
        if tail:w[-tail:]=weight(tail,False)
        stems[region]+=voice*voltage(level)*w[:,None]
        active[region]+=w*w
        info.append(dict(name=e.name,tc=e.tc,where=e.action,source=e.src,level=e.lev,gain=round(level,3),peak=round(float(db(np.abs(voice).max())+level),3)))
    stems/=np.sqrt(np.maximum(.84,active))[:,None]
    return stems,info

def single(pictures,total,score=None,sample=False):
    sx,info=production(pictures,total,sample)
    if score:
        rate,m=wavfile.read(score)
        assert rate==RATE and m.shape==sx.shape
        music=m.astype(float)*voltage(-17.5-loud(m))
        # A few dB at the music stand for the crack of the bat, the first takeoff,
        # and the two bars with the game's own melody.
        t=np.arange(len(sx))/RATE
        marks=[(0,-.7),(1,.8),(3.2,1.6),(6,-.5),(8,0),(14,0),
               (16.83,0),(18,.35),(19.3,1),(20,-.75),(21.5,.4),(23,-.65),(26,0),
               (26.91,-1.4),(27.08,-3.4),(27.48,-2.0),(28.41,.27),(29.19,-1.4),(29.84,-.7),
               (30.09,.8),(31.23,.51),(32.54,-.42),(33.39,-.85),
               (35,-.5),(37.5,-.3),(39,0),(41,.6),(43,0),(45,-2),(47.8,-1.7),
               (48.76,0),(51.67,.19),(52.6,.75),(54,.34),(56,.06),(58,.47),(60,0)]
        gain=np.interp(t,*zip(*marks))
        music*=voltage(smooth(gain,round(.08*RATE)))[:,None]
        combined=sx+music
    else:combined=sx
    master,lim=finish(combined,target=-16.45,ceiling=-2.1,end=.52,attack=.033,sub=20)
    if score and not sample:
        stats=dict(sound=analyze(master,True),automation=info,limiting=lim,stereoGame=analyze(sx),score=analyze(music))
        Path('proof/reel-audio.json').write_text(json.dumps(stats,indent=2))
    else:stats=dict(sound=analyze(master),limiting=lim,automation=info)
    return master,stats
def launch(preview=False):
    master,stats=single(edits,TOTAL,'work/compass.wav',sample=preview)
    if preview and not stats['automation']:
        print('No material yet')
        return
    print(json.dumps(stats['limiting']))
    print(' '.join(str(k)+':'+str(stats['sound'][k]) for k in ('lufs','peak_dbtp','rms','mono','side')))
    print('peaks:',[(a['name'],a['peak']) for a in stats['automation']])
    write('work/'+('preview' if preview else 'reel')+'-mix.wav',RATE,master.astype(np.float32))
    return master,stats
if __name__=='__main__':launch('--preview' in sys.argv)
