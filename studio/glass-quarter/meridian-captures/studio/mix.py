"""Clip sound finish. Preserve the game's stereo image. All clocks in seconds."""
import os
for k in ('OPENBLAS_NUM_THREADS','OMP_NUM_THREADS','MKL_NUM_THREADS'):
    os.environ[k]='1'
from pathlib import Path
import numpy as np
from scipy.signal import sosfilt, sosfiltfilt, butter, resample_poly
from scipy.ndimage import maximum_filter1d,uniform_filter1d
from scipy.io.wavfile import write
import subprocess, json
RATE=48000
def db(x):return 20*np.log10(np.maximum(1e-12,x))
def voltage(x):return 10**(x/20)
def loud(x):
    k=sosfilt(np.array([[1.53512485958697,-2.69169618940638,1.19839281085285,1.,-1.69065929318241,.73248077421585],
           [1.,-2.,1.,1.,-1.99004745483398,.99007225036621]]),x,axis=0)
    energy=np.cumsum(np.r_[0, np.sum(k*k,axis=1)])
    m=(energy[19200::4800]-energy[:-19200:4800])/19200
    integrated=lambda a: float(10*np.log10(max(1e-16,np.mean(a)))-.691) if len(a) else -150.
    p=10*np.log10(np.maximum(1e-16,m))-.691
    l=integrated(m[p>=-70])
    return integrated(m[p>=max(-70,l-10)])
def peak(x):
    return float(db(np.max(np.abs(resample_poly(x,4,1,axis=0)))))
def analyze(x,det=False):
    assert x.ndim==2 and x.shape[1]==2 and np.isfinite(x).all()
    mono=x.mean(axis=1)
    levels=db(np.mean(x**2,axis=0)**.5)
    out=dict(lufs=round(loud(x),3),peak_dbtp=round(peak(x),3),rms=[float(round(k,3)) for k in levels],
             side=float(round(db(np.std(x[:,0]-x[:,1])*.5),3)),mono=float(round(db(np.std(mono)),3)))
    if det:
        f=RATE//4
        q=x[:len(x)//f*f].reshape(-1,f,2)
        lev=db(np.std(q,axis=(1,2)))
        out['eachQuarter']=np.round(lev,1).tolist()
        out['seconds']=len(x)/RATE
        jump=np.max(np.abs(np.diff(x,axis=0)),axis=1)
        out['jumpDb']=float(db(jump.max()))
        out['jumpAt']=np.argmax(jump)/RATE
        out['correlation']=float(np.corrcoef(x.T)[0,1])
    return out
def smooth(x,n):
    return uniform_filter1d(uniform_filter1d(x,n,mode='nearest'),n,mode='nearest')
def keep_peaks(x,threshold=-2.1):
    # A short linked lookahead. Hold the full gain reduction for the
    # lookahead then let a transient recover over 100 ms, at 64 dB/s.
    lim=voltage(threshold)
    hot=np.maximum(db(np.abs(x).max(axis=1)/lim),0)
    if hot.max()==0:return x,hot
    env=maximum_filter1d(hot,int(.016*RATE),mode='nearest')
    fall=np.arange(len(env))*(64/RATE)
    decay=np.maximum.accumulate(env+fall)-fall
    e=smooth(decay,int(RATE*.0044))
    return x*voltage(-e)[:,None],e
def finish(x,target=-17.5,end=.36,attack=.05,sub=23,ceiling=-2.25):
    # Gently remove DC. The audio stems have already passed through the
    # game's spatial processing and mixer. Avoid rebalancing the channels.
    x=np.array(x,dtype=np.float64)
    if sub:x=sosfiltfilt(butter(2,sub,fs=RATE,btype='highpass',output='sos'),x,axis=0)
    for a,length in ((x,attack),(x[::-1],end)):
        n=round(length*RATE)
        if n:a[:n]*=np.sin(np.linspace(0,np.pi/2,n))[:,None]**2
    ref=loud(x)
    assert -100<ref<12, ref
    gain=target-ref
    for i in range(4):
        y,env=keep_peaks(x*voltage(gain),ceiling)
        delta=target-loud(y)
        if abs(delta)<.08 or i==3 or env.mean()>.94 or env.max()>11:break
        gain+=min(.97,delta)
    adjust=min(0.,-.0+ceiling+.3-peak(y))
    y*=voltage(adjust)
    return y,dict(gain=round(gain+adjust,3),limitedMax=round(float(np.max(env)),3),limitedMean=round(float(np.mean(env)),3))
def read_take(name):
    d=json.loads(Path('takes/'+name+'.json').read_text())
    off=round(d['pre']*RATE); length=round(RATE*d['total']/d['fps'])
    x=np.fromfile('takes/'+name+'.f32',dtype='<f4').reshape(-1,2).astype(float)
    assert len(x)>=off+length
    return x[off:off+length],d
def audio(name,settings,trim=0,keep=None):
    x,d=read_take(name)
    x=x[trim*800:][:keep*800 if keep else None]
    meta=analyze(x,True)
    kw=dict(settings)
    if name in ['fluke','moons']:kw.update(attack=.014,end=.86,sub=23)
    if name=='orbit':kw.update(sub=21)
    y,g=finish(x,**kw)
    write('work/'+name+'-mix.wav',RATE,y.astype(np.float32))
    obj=dict(raw=meta,changes=g,finished=analyze(y))
    print('mix',name,meta['lufs'],'->',obj['finished'],'levels',g,flush=True)
    Path('proof/'+name+'-audio.json').write_text(json.dumps(obj,indent=2))
    return obj
def decode_audio(file):
    raw=subprocess.check_output(['ffmpeg','-loglevel','error','-nostdin','-xerror','-threads','1','-i',str(file),'-map','0:a:0','-ar',str(RATE),'-ac','2','-c:a','pcm_f32le','-f','f32le','-'])
    return np.frombuffer(raw,dtype='<f4').reshape(-1,2).astype(float)
if __name__=='__main__':
    import sys
    for name in sys.argv[1:]:
        x,d=read_take(name)
        print(name,analyze(x,True))
