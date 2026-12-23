"""Measure the isolated game sound buses and print a stereo mix.
A 400 ms gate at 100 ms intervals, after the BS.1770 shelf and RLB.
Use FFmpeg ebur128 also on the encoded copy for independent verification.
"""
from pathlib import Path
import hashlib,json,sys
import numpy as np
from scipy import signal
from scipy.io import wavfile

def open_sound(name):
    root=Path('qa/works/tmp')/name
    info=json.loads((root/'pickup.json').read_text())
    raw=(root/'pickup.f32').read_bytes()
    assert hashlib.sha256(raw).hexdigest()==info['sha']
    assert info['channels']==2*len(info['pairs'])
    a=np.frombuffer(raw,dtype='<f4').reshape(info['length'],-1,2)
    assert np.isfinite(a).all()
    return root,info,a

def meter(a,rate):
    # Both stereo channels have unit weight. Sum energy after filtering.
    def coeff(f,q):return np.tan(np.pi*f/rate),q
    def den(k,q):
        return np.array([1+k/q+k*k,2*(k*k-1),1-k/q+k*k])
    k,q=coeff(1681.974450955533,.7071752369554196)
    h=10**(3.999843853973347/20)
    b=h**.4996667741545416
    shelf=[h+b*k/q+k*k,2*(k*k-h),h-b*k/q+k*k]
    x=signal.lfilter(shelf,den(k,q),a,axis=0)
    d=den(*coeff(38.13547087602444,.5003270373238773))
    y=signal.lfilter([1.,-2.,1.],d/d[0],x,axis=0)
    e=np.sum(y*y,axis=-1)
    n=rate//10
    grid=e[:len(y)//n*n].reshape(-1,n,*e.shape[1:]).mean(axis=1)
    moment=(grid[:-3]+grid[1:-2]+grid[2:-1]+grid[3:])*.25
    def loud(v):return -.691+10*np.log10(np.maximum(1e-15,v))
    def gated(v,lim):
        mask=loud(v)>lim
        return np.sum(np.where(mask,v,0.),axis=0)/np.maximum(1,mask.sum(axis=0))
    mean=loud(gated(moment,loud(gated(moment,-70))-10))
    return mean,loud(moment)

def db(a):return 20*np.log10(np.maximum(1e-9,np.asarray(a)))
def stats(a,rate,labels,full=True):
    l,r=a[:,:,0],a[:,:,1]
    rms=np.sqrt(np.mean(a*a,axis=(0,2),dtype=np.float64))
    peaks=np.amax(abs(a),axis=(0,2))
    corr=np.mean(l*r,axis=0,dtype=np.float64)/(1e-15+np.mean(l*l,axis=0,dtype=np.float64)**.5*np.mean(r*r,axis=0,dtype=np.float64)**.5)
    mean,mom=meter(a,rate)
    d=np.abs(np.diff(a,axis=0))
    trans=np.argmax(d,axis=0)
    left=np.amax(d,axis=0)
    print('%10s %6s %6s %6s %6s %5s  %s'%('channel','LUFS','dBFS','rms','crest','corr','max step / seconds'))
    for i,name in enumerate(labels):
        k=np.argmax(left[i])
        print('%10s %6.1f %6.1f %6.1f %6.1f %5.2f  %.4f at %.4f'%(name,mean[i],db(peaks[i]),db(rms[i]),db(peaks[i])-db(rms[i]),corr[i],left[i,k],trans[i,k]/rate))
    if full:
        for sec,j in enumerate(range(0,len(mom),20)):
            print('%02d–%02d'%(sec*2,sec*2+2),''.join('%7.1f'%n for n in np.median(mom[j:j+20],axis=0)),' peak %6.1f'%db(abs(a[sec*rate*2:(sec+1)*rate*2,-1]).max()))
    return mean,mom

def peak(a):return np.max(abs(signal.resample_poly(a,4,1,axis=0,window=('kaiser',10.))))
if __name__=='__main__':
    root,info,stems=open_sound(sys.argv[1])
    rate=info['sampleRate']
    total=stems.sum(axis=1)
    mean,mom=stats(np.concatenate((stems,total[:,None,:]),axis=1),rate,info['pairs']+['total'],'--brief' not in sys.argv)
    tp=peak(total)
    scale=min(10**((-16-mean[-1])/20),.832/tp)
    print('true peak (4x)',round(float(db(tp)),2),'dBTP. Static gain',round(float(db(scale)),2),'for',round(float(mean[-1]+db(scale)),2),'LUFS.')
    wavfile.write(root/'balance.wav',rate,(total*scale).astype('float32'))
