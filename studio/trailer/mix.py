"""
A track sheet for Last Boat Home. Every sound cue points to a Sound recording
or a production sync track. Work internally at 48 kHz in stereo; no synthesis.
"""
from edl import *
import numpy as np
from scipy.signal import butter,sosfilt
from scipy.io.wavfile import read,write
from scipy.ndimage import maximum_filter1d,uniform_filter1d
from functools import lru_cache
import datetime
F=48000
def si(t):return round(F*t)
def db(value):return 10**(value/20)
def dbfs(x):return round(float(20*np.log10(1e-7+np.max(abs(x)))),2)
@lru_cache(None)
def get(name):
 path=Path('masters')/(name+'.wav') if name.islower() else sources/(name+'.wav')
 fs,y=read(path)
 assert fs==F and y.shape[1]==2
 return y.astype(np.float32)/32768 if y.dtype==np.int16 else y
def filter(sound,hz,style):
 return sosfilt(butter(2,hz,btype=style,fs=F,output='sos'),sound,axis=0).astype(np.float32)
def fade(y,i,o):
 for m,d in [(i,y),(o,y[::-1])]:
  n=min(len(d),si(m))
  if n>0:d[:n]*=(.5-.5*np.cos(np.linspace(0,np.pi,n,dtype=np.float32)))[:,None]
def curve(x,a):
 z,v=zip(*a)
 return np.interp(x,z,db(np.array(v))).astype(np.float32)
def widen(y,w):
 m=(y[:,0]+y[:,1])*.5
 s=(y[:,0]-y[:,1])*(.5*w)
 y[:,0],y[:,1]=m+s,m-s
 return y
def cue(name,s,e,dest,level,i=.02,o=.08,hp=None,lp=None,width=1,pan=None,env=None):
 x=get(name)[si(s):si(e)].copy()
 if hp is not None:x=filter(x,hp,'highpass')
 if lp is not None:x=filter(x,lp,'lowpass')
 x*=db(level)
 if width!=1:widen(x,width)
 fade(x,i,o)
 j=si(dest)
 ti=dest+np.arange(len(x),dtype=np.float32)/F
 if env is not None:x*=curve(ti,env)[:,None]
 if pan is not None:
  p=np.linspace(*pan,len(x),dtype=np.float32)
  x[:,0]*=np.sqrt(1-p);x[:,1]*=np.sqrt(1+p)
 a=max(-j,0);b=min(len(x),len(sfx)-j)
 assert b>a,(name,dest)
 sfx[j+a:j+b]+=x[a:b]
 log.append([name,round(dest,4),s,e,level,dbfs(x)])
def sync(n,level,pre=.03,post=.1,**kwargs):
 c=by[n];s=max(0,c.inset-pre)
 cue({'HALL':'HALL','AUTO':'DRIVE','BOAT':'LAUNCH'}[c.reel],s,c.inset+c.duration+post,c.first+s-c.inset,level,**kwargs)
dest=L/'master'
sfx=np.zeros((F*48,2),np.float32);log=[]
# A low turn of the machinery is present on the very first image.
sync('works',-10.8,post=.22,i=.012,o=.28,hp=53,lp=6500)
sync('shaft',-12.7,pre=.16,post=.13,i=.18,o=.22,hp=58,lp=6100)
cue('texture',.032,5.92,-.013,-9.9,.096,.71,hp=32,lp=7400,width=1.1,env=[(0,-.6),(1.62,0),(2.18,2),(3.84,1),(5.25,-5.9)])
sync('stop',-7.9,pre=.08,post=.42,i=.17,o=.57,hp=40,env=[(3.5,-2),(4.18,0),(5.26,0),(5.76,-5.4)])
cue('texture',5.95,6.39,4.235,-6.25,.023,.037,hp=185,width=.85,pan=(.04,-.08))
cue('texture',6.396,9.01,4.928,-12.9,.03,1.19,hp=142,lp=9300,width=1.14,pan=(-.01,.48))
# Cut the sound of footsteps just before the eye reaches the note.
sync('watch',-10.9,pre=.17,post=.26,i=.18,o=.3,hp=78,lp=5000,env=[(6,0),(7.14,-1),(7.86,-8)])
cue('texture',21.96,24.64,6.03,-5.5,.025,.12,hp=108,lp=11100,pan=(.23,.15))
cue('air',4.16,8.035,7.47,-12,.84,.55,hp=129,lp=4450,pan=(-.2,-.12))
cue('china',.15,3.69,7.938,2.7,.43,.81,lp=8400,pan=(-.1,-.04))
cue('texture',22.01,22.58,9.03,-13,.021,.112,lp=5400,pan=(.135,.21))
cue('texture',22.71,23.5,9.975,-15,.042,.14,lp=4700,pan=(.096,.14))
# A J-cut opens out onto the quay.
sync('door',-10.92,pre=.35,post=.57,i=.45,o=.55,hp=57,width=1.08)
cue('texture',10.51,17.31,10.226,6,.44,1.21,hp=126,width=1.14,env=[(10.2,-4),(11.63,1),(12.94,1),(14.41,0),(16.25,-3.9)])
cue('texture',15.62,21.8,12.295,-1.02,.75,1.1,hp=63,lp=12660,width=1.05,env=[(12.3,-6),(13.8,-1),(16.22,-2.9),(17.89,0)])
cue('air',0,3.46,15.067,-10.4,.047,.36,hp=30,lp=1800,width=.86)
cue('texture',10.4,15.6,15.992,8.85,.6,.85,hp=430,lp=10950,width=.82,pan=(.42,-.22))
cue('air',22.87,25.76,19.146,-6.02,.08,.47,hp=47,width=1.16,pan=(.22,-.11))
# Dock, throttle, wake.
sync('quay',-9.61,pre=.02,post=.25,i=.123,o=.262,hp=43)
cue('LAUNCH',3.34,6.33,20.775,-8.53,.13,.42,hp=43,env=[(21,1),(21.94,.45),(23,-1)])
cue('texture',21.965,22.49,22.032,-8.35,.012,.057,hp=122,lp=8000,pan=(.31,.22))
cue('LAUNCH',6.49,9.36,22.76,-9.76,.36,.083,hp=53,lp=6110,pan=(.18,-.07))
cue('boat',2.92,8.43,20.214,2.45,.9,.153,hp=95,width=1.08,pan=(-.31,.38))
cue('air',22.94,24.115,24.318,-10.4,.042,.085,hp=145,lp=6700,width=.94,pan=(-.3,.34))
# The held breath in the middle. A bell crosses the cut into meadow sounds.
cue('china',8.14,15.99,23.072,33.6,2.45,2.31,hp=232,lp=10400,env=[(25,-7),(25.64,0),(27.84,0),(28.6,-6.3)])
cue('texture',38.54,43.913,24.756,34.3,.82,1.49,hp=221,lp=8560,width=1.21,pan=(.44,-.34))
cue('texture',24.69,27.078,25.373,-9.9,.065,.25,hp=165,lp=6500,width=.81,pan=(-.19,-.12))
# Accelerate out of the musical rest with an outward moving plume of water.
cue('texture',15.61,21.92,26.104,-4.32,1.29,1.04,hp=76,lp=9800,pan=(-.54,.31),env=[(27.4,-16),(28.39,1.2),(29.69,1),(31.53,-1.2)])
cue('boat',7.519,11.97,28.32,2.47,.11,.72,hp=58,lp=8920,width=1.2,pan=(-.43,.51))
cue('LAUNCH',11.349,14.999,28.28234,-9.43,.286,.44,hp=43,lp=5300,width=.89,pan=(.02,.29))
cue('air',4.109,7.934,28.413,-8.12,.72,.4,hp=104,lp=3340,pan=(-.23,0))
# Brass, car lock, starter; match the swell of the engine to the opening lane.
cue('DRIVE',.23,2.31,31.641,-12.4,.25,.427,hp=43,lp=3900)
cue('air',8.015,9.83,32.9,-4.22,.043,.08,hp=39,pan=(-.29,-.23))
cue('air',11.89,17.66,33.955,-4.96,.087,.91,hp=35,width=.91,env=[(34.23,1.47),(35.01,1.33),(36.21,-.8),(37.6,-2)])
sync('gate',-10.3,pre=.22,post=.19,i=.34,o=.38,hp=48,lp=4900)
sync('flight',-10.2,pre=.2,post=.55,i=.3,o=.61,hp=51,width=1.14)
cue('texture',31.58,37.96,33.187,-4.78,.47,.92,hp=38,lp=10000,pan=(-.72,.74))
# Air rises off the fields. A little of the distant bell comes home as well.
cue('china',9.064,15.846,37.54,34.3,1.36,1.03,hp=321,lp=9850,width=1.14)
cue('texture',38.71,43.97,37.895,32.35,.81,.93,hp=194,lp=11900,pan=(-.11,.21))
cue('air',.048,3.433,40.853,-10.02,.52,.46,hp=29,lp=1230,width=.76)
cue('texture',24.771,27.026,41.872,-11.89,.032,.28,hp=108,lp=3550,pan=(.11,.03))
cue('china',8.04,15.935,40.966,32.43,1.75,1.35,hp=199,lp=9600,width=1.07)
cue('air',26.8,28.93,42.245,1.3,.16,.45,hp=1880,lp=7600,pan=(.03,.18))
cue('cup',.086,5.82,42.362,5.82,.151,1.23,hp=77,lp=9100,width=.77,pan=(.02,.09))
cue('china',5.01,6.76,46.211,7.35,.12,.55,hp=145,lp=10900,pan=(-.061,-.085))
# Music track automation, no synthetic elements.
music=get('turn')[:F*48].copy()
music*=curve(np.arange(len(music),dtype=np.float32)/F,[(0,-1.54),(2.33,-1.4),(4.44,1.16),(8,1.73),(10.21,.72),(11.35,-1.2),(15.2,-1.02),(16.17,-.48),(18.34,-.19),(20.1,-1.03),(24,-1.07),(25.56,-.65),(26,3),(27.32,2.11),(28.156,-1.31),(28.48,-1.2),(31.81,-1.6),(34.6,-2.4),(38.5,-1.9),(39.52,-.82),(41.94,-.12),(43,.6),(48,.91)])[:,None]
mix=music+sfx
mix=filter(mix,25,'highpass')
mix*=db(float(__import__('os').environ.get('LEVEL','0.67')))
# Peak-linked, 4 ms lookahead. The energy of the score remains uncompressed.
pk=np.max(abs(mix),axis=1)
env=maximum_filter1d(pk,size=si(.019),origin=-si(.003))
gain=np.minimum(.833/np.maximum(env,1.e-6),1.0)
fast=uniform_filter1d(gain,si(.004))
slow=uniform_filter1d(gain,si(.085))
gain=np.minimum(slow,fast)
mix*=gain[:,None]
fade(mix,.011,.48)
print('peak score',dbfs(music),'effects',dbfs(sfx),'mix',dbfs(mix),'min gain',dbfs(gain.min()),'affected',round((gain<.999).mean()*100,2),'%')
assert np.isfinite(mix).all() and mix.shape==(2304000,2)
write(dest/'final.wav',F,mix.astype('float32'))
write(dest/'sfx.wav',F,sfx.astype('float32'))
with (dest/'cues.csv').open('w') as f:
 print('track,dest,srcIn,srcEnd,db,peak',file=f)
 for q in log:print(*q,sep=',',file=f)
