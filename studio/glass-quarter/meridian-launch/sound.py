"""Score the 25-second launch film from the original, isolated game music and effects."""
from pathlib import Path
import numpy as np,sys,json
from scipy import signal,ndimage
from scipy.io import wavfile
game=Path(__file__).resolve().parent.parent/'meridian2'
sys.path.insert(0,str(game/'tools'))
import chamber
chamber.LIBRARY=game/'qa/instruments'
from performance import empty,ticket,band,put,ease,ramp,hz,room,TAU,rms,RATE,Ensemble,gust
from halfLight import glass,pipes
from foley import bell,call,breeze
from score import loudness
plan=json.loads(Path('plan.json').read_text())
out=Path('work')
s=25
t=ticket(s)
def get(key):return np.load(game/('qa/noon/'+key+'.npy'),mmap_mode='r')
f=get('field')
strings=get('strings')[-s*RATE:]
glassware=get('glass')[-s*RATE:]
foley=empty(s)
p=Ensemble(s)
effects=empty(s)
middle=empty(s)
marks=empty(s)
beat=.625
def thin_air(at,w,v,pan=1,brilliant=False):
    n=ticket(w)
    mid=.59*w
    phase=TAU*(118*n+.85*w*np.cos(TAU*(n/w-.03)))*1.1
    desc=np.sin(phase)*.404+.207*np.cos(phase*1.99)+.056*np.cos(phase*4.11)
    distance=np.abs((n-mid)/w)
    body=ramp(n,0,w,w*.42,w*.39)*np.exp(-distance**2*27)
    snap=np.exp(-np.abs(n-mid)*19.4/w)
    x=gust(n,69,235)*.41+gust(n,244,855)*.21+desc
    y=gust(n,704,4958 if brilliant else 2102)*(.274 if brilliant else .167)+gust(n,2124,8337)*.069
    put(effects,at-mid,(x*body+y*snap)*ramp(n,0,w,w*.12,w*.22),v,pan*(ease((n/w-.34)*2)-.5)*1.69)
def knock(a,n,v,sharp=1,span=1.28):
    u=ticket(span)
    f=hz(n)
    phase=TAU*f*(u+sharp*.022*(1-np.exp(-u*56)))
    x=(np.sin(phase)+.31*np.sin(phase*2)*np.exp(-u*4)+.111*np.sin(phase*3)*np.exp(-u*8))
    x*=np.exp(-u*3.487/span)*ramp(u,0,span,.003,.429)
    x+=gust(u,36,230)*.18*ramp(u,0,span,.006,.216)*np.exp(-u*13.37)
    x+=gust(u,213,6109)*.073*sharp*ramp(u,0,span,.002,.216)*np.exp(-u*53.34)
    put(middle,a,x,v)
def tick(a,v,pan=0):
    u=ticket(.293)
    tone=(np.cos(TAU*u*1107)+np.sin(TAU*u*734)*.87)*np.exp(-u*76.4)
    tone+=np.sin(TAU*u*218)*np.exp(-u*45.7)+gust(u,2187,10680)*.683*np.exp(-u*104.6)
    put(marks,a,tone*ramp(u,0,u[-1],.001,.03),v,pan)
def sprout(a,d,n,v,pan):
    # A short reversed bowed overtone opens into an attack on each cut.
    u=ticket(d)
    x=0
    for i,frac in enumerate([1,2.004,3.0026,4.008,6.001]):
        phase=TAU*u*hz(n)*frac
        x+=np.sin(phase+.17*np.sin(41*u+.4*i))*[1.,.46,.127,.18,.069][i]
    x=(x+.087*gust(u,68,2760))*ramp(u,0,d,d*.96,d*.06)
    put(middle,a-d,x,v,pan)
# Cut the simulation's stereo environmental tracks on picture. Let the neighbouring
# sound arrive a fraction of a second before the edit; keep each pair on its own bus.
levels={7:1.74,8:1.03,9:2.18,6:1.30,4:1.82,13:1.31,15:1.54,16:1.93,17:1.68,21:1.25,20:1.1,23:0.4}
for i,(start,idx,trim,name) in enumerate(plan[:-1]):
    if idx not in levels:continue
    beg,end=start/30,plan[i+1][0]/30
    lead=.132
    over=.226
    src=idx*5+trim/30-lead
    a,b=round(src*RATE),round((src+end-beg+lead+over)*RATE)
    clip=np.asarray(f[a:b])
    dur=len(clip)/RATE
    vol=ramp(np.arange(len(clip))/RATE,0,dur,lead*1.19,over*1.58)
    put(foley,beg-lead,clip*vol[:,None],levels[idx])
# The farm wind and a single measured creak give way to thin air.
clip=f[round(5.556*RATE):round(8.396*RATE)]
put(foley,0,clip*ramp(ticket(2.84),0,2.84,.015,1.31)[:,None],2.14)
breeze(foley,.381,3.941,(71,580),.00708,2,1.27,.614)
breeze(foley,1.18,3.667,(658,5674),.00491,3,.92,.734)
# A low onset, a little of the town's melody and a climb before the clock.
knock(.064,36,.069,.38,2.7)
p.play('felt',.074,2.47,52,.025,-.19)
p.play('felt',.087,1.921,64,.021,.063)
p.play('cello',.243,2.243,48,.014,-.31)
pipes(middle,.148,2.951,36,.023,.041,True,.78)
pipes(middle,2.091,1.68,38,.022,-.113,True,.65)
glass(marks,.695,79,.0075,-.574,length=2.648)
thin_air(2.316,3.019,.0293,-.782,True)
for key,a,d,v,side in [(62,3.742,2.43,.014,-.141),(69,3.757,1.75,.0089,.321),(74,3.772,.932,.0061,-.24)]:
    sprout(a,d,key,v,side)
for i,(at,v) in enumerate([(1.871,.0061),(2.499,.0073),(3.128,.0087),(3.4375,.008)]):
    tick(at,v,(-1)**i*.37)
bell(marks,3.749,587.33,.0238,.086,1.094)
knock(3.749,38,.078,.8,1.48)
tick(3.751,.009,-.22)
# The real piano's sound is lip-synced to a different scene. Answer the bell in
# the key of the short score with the very same piano samples instead.
for a,n,v in [(5.003,50,.016),(5.013,65,.024),(5.05,69,.019),(5.627,72,.022),(5.942,74,.018),(6.239,69,.015)]:
    p.play('piano',a,.974,n,v,.09)
knock(5.001,34,.045,.32,1.91)
for a in [6.277,6.751,7.071]:tick(a,.0066,.34)
thin_air(7.479,.756,.017,.83)
bell(marks,7.553,783.99,.0223,.195,.702)
bell(marks,8.142,783.99,.0162,.119,.583)
for at,key,v in [(7.494,33,.059),(8.744,33,.048),(9.989,31,.09),(11.248,31,.057),(12.499,39,.079),(13.744,39,.056),(14.992,30,.093),(15.625,30,.043),(16.239,30,.035),(17.49,38,.076)]:
    knock(at,key,v,.396)
thin_air(8.728,1.681,.0226,-.9)
thin_air(9.956,1.386,.0184,.71)
pipes(middle,10.018,2.614,43,.013,.058,True)
p.play('cello',10.031,2.278,50,.017,.16)
p.play('cello',12.48,2.336,51,.019,.16)
# A brief wheel ratchet, joined by the trapeze and the moment of flight.
for i in range(8):
    a=11.27+2.4*(1-(1-i/8)**1.467)
    tick(a,.0046+i*.00078,np.sin(i*.7)*.86)
thin_air(13.183,1.462,.0153,.55)
thin_air(14.235,1.891,.0207,-.361,True)
sprout(14.951,1.154,70,.0124,.44)
# The low call is part of the soundtrack to the actual light performance.
whales=get('field')[round(109.648*RATE):round(114.508*RATE)]
put(foley,15.342,whales*ramp(ticket(4.86),0,4.86,.568,.842)[:,None],.947)
pipes(middle,14.88,2.62,42,.016,.067,True)
pipes(middle,17.176,2.917,38,.021,-.02,True)
p.play('horn',15.55,1.862,58,.015,-.11)
p.play('bow',17.51,2.02,38,.026,.186,shape=[.49,.82,1.,.369])
thin_air(18.121,1.31,.017,.94)
# Draw everything back to a single point. No drums under the last three notes.
thin_air(19.584,1.341,.0198,-.51,True)
sprout(19.951,.929,69,.018,-.48)
sprout(19.978,.838,62,.018,.42)
for j in range(4):tick(19.958-.081*j**1.56,.007+.0024*(4-j),.19*(1-j))
tick(20.013,.026,.035)
knock(20.016,31,.074,.737,1.28)
glass(marks,20.041,83,.0076,.309,True,1.54)
# The launch ident can be played by the visitor. Use the exact in-game pitches
# for 6 3 2 1 and the lead voice from src/nocturne/voices.js.
chime=json.loads((out/'four-notes.json').read_text())
assert [c['key'] for c in chime]==[6,3,2,1]
def sky_note(a,entry,weight):
    k=entry['key']-1
    for partial,power,attack,span,drift,settle,swell in [
        (1,.217,.006,3.81,-2,.998,.23),(1.004,.081,.013,2.773,-3,.998,.174),
        (2.003,.072,.003,1.339,3,.999,.121),(2.749,.027,.002,.883,-7,.997,.098),
        (4.018,.036,.0024,.428,6,1.001,.049),(7.88,.022,.0014,.173,-11,.996,.049)]:
        u=ticket(span+.009)
        freq=entry['hz']*partial*2**np.interp(u,[0,.35*span,span],[0,drift/1200,np.log2(settle)])
        angle=TAU*(np.cumsum(freq)-freq[0])/RATE
        peak=(1.-.21*k/7)*power
        amp=np.exp(np.interp(u,[attack,attack+(span-attack)*swell,span],[np.log(peak),np.log(.704*peak),np.log(.000008)]))
        amp*=np.clip(u/attack,0,1)*np.clip((span+.009-u)/.009,0,1)
        put(marks,a,np.sin(angle)*amp,weight,(k-3.5)*.102)
for i,(a,c) in enumerate(zip([22.084,22.295,22.513,22.843],chime)):
    sky_note(a,c,[.111,.128,.129,.151][i])
p.play('felt',22.508,1.71,43,.018,-.11)
p.play('felt',22.842,1.362,50,.014,.17)
pipes(middle,22.083,2.77,43,.008,.012,True,.57)
knock(22.515,31,.041,.133,1.417)
notes=p.finish()
rooms=room(marks,3.34,predelay=.079,brightness=6908,size=1.49)*.417
rooms+=room(middle,3.05,predelay=.035,brightness=4246,size=1.68)*.181
# Mix to stereo and fold the lowest bass to the centre.
original=(strings+glassware*.833)*np.interp(t,[0,1.4,3.44,3.748,5.19,11.43,16.94,19.54,19.938,20.094,22.5,25],[.693,.851,.804,.87,.962,.987,1.,.961,.61,.815,.851,.433])[:,None]
mix=original+.948*marks+middle+.89*notes+.96*effects+.972*foley+rooms
def final(bus,target=-14.1):
    y=band(bus,27,17733)
    bass=band(y[:,1]-y[:,0],None,117,order=2)
    y[:,0]+=bass*.454
    y[:,1]-=bass*.454
    n=RATE//100
    e=np.mean(y.reshape(-1,n*2)**2,axis=1)
    body=np.power(np.maximum(.015,ndimage.gaussian_filter1d(e,sigma=53)**.5)/.043,-.277)
    top=ndimage.gaussian_filter1d(e,sigma=8)**.5
    body*=np.power(np.maximum(1.,top/.056),-.27)
    y*=np.interp(t,np.arange(len(body))*.01+.005,body)[:,None]
    y*=ramp(t,0,s,.015,.776)[:,None]
    for _ in range(3):
        y*=10**((target-loudness(y))/20)
        peak=np.max(abs(y.reshape(-1,96)),axis=1)
        hold=ndimage.maximum_filter1d(peak,size=38)
        gain=ndimage.gaussian_filter1d(np.minimum(1.,.799/(hold+1.e-8)),5)
        y*=np.interp(t,np.arange(gain.size)*.001+.0005,gain)[:,None]
    return y
y=final(mix)
assert len(y)==25*RATE and np.isfinite(y).all() and .62<np.max(abs(y))<.87
assert np.max(abs(y[-128:]))<.0001
print('loudness',loudness(y),'peak',np.max(abs(y)),'correlation',np.corrcoef(y.T)[0,1])
print('dB by second',np.round(10*np.log10(np.mean(y.reshape(25,-1)**2,axis=1)),1))
rng=np.random.default_rng(38113)
dither=rng.triangular(-1,0,1,y.shape)
wavfile.write(out/'launch.wav',RATE,np.rint(y*(2**31-1)+dither).astype(np.int32))
