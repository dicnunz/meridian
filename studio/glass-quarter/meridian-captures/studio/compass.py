"""A one-minute original cue for the capture reel.
Three notes played at the sky organ open out into the final tutti.
This uses the game's chamber-instrument sampler and its local CC0 sounds.
No game files are written. Time signature 4/4, 128 bpm.
"""
from pathlib import Path
import sys
sys.dont_write_bytecode = True
from mix import np,write,analyze,loud,RATE,voltage,db,finish
from scipy import signal as sig
import json
game=Path('../meridian2').resolve()
sys.path.insert(0,str(game/'tools'))
import performance as inst
inst.LIBRARY=game/'qa/instruments'
from performance import Ensemble,band,ramp,room,put,hz,rms
rng=np.random.default_rng(97609)
B=60/128
bar=4*B
N=32
SEC=60
def time(i,beats=0):return i*bar+beats*B
# bass, tenor, inside voice, upper, open colour
D=(26,45,54,62,69)
D9=(26,45,52,66,69)
D_F=(30,45,50,62,69)
D_A=(33,45,54,62,76)
Ds=(26,45,55,62,69)
A=(33,45,52,61,69)
A4=(33,40,50,59,64)
A6=(33,45,54,61,69)
Am=(33,40,55,60,69)
Bm=(35,42,50,62,69)
Bm9=(35,42,54,61,74)
Bm7=(35,42,57,62,66)
E=(28,47,52,63,71)
Em=(28,43,52,59,66)
Em9=(28,47,55,62,66)
G=(31,43,50,59,69)
G6=(31,43,52,62,71)
Gmaj=(31,43,54,59,74)
C=(36,43,52,60,67)
F=(30,45,52,61,69)
chords=[D9,D9,Bm,G, D_F,Em,G,A4, Bm9,D_A,Gmaj,A6,
        D, D_F, Em9, G6, A4,F,Bm7,G, A, D_F, Em, A4, D9, D9, Bm7, G, D, D_F, G6, D9]
dynamics=[.66,.72,.87,.92,.90,.92,1,1.04, 1.02,.87,.56,.69, .76,.7,.75,.9,
          1,.66,.66,.78,.94,.61,.51,.56, .47,.43, .85,1.065,1.29,1.14,1,.76]
def render():
    people=Ensemble(SEC)
    play=people.play
    pads=np.zeros_like(people.bus)
    spark=np.zeros_like(people.bus)
    def bell(i,beat,pitch,level=1):
        t=inst.ticket(4.05);f=hz(pitch)
        x=np.zeros_like(t)
        for det,mod,decay,gain in [(1,0,1.238,.55),(2.001,.153,1.21,.19),(3.006,-.17,1.79,.072),(4.097,.29,2.86,.03),(5.316,0,4.26,.013)]:
            x+=gain*np.sin(2*np.pi*f*det*t+.012*np.sin(t*4.8+mod))*np.exp(-t*decay)
        x*=ramp(t,0,4.04,.004,.35)
        put(spark,time(i,beat),np.c_[x,np.roll(x,8)],level*.019,.1)
    def pedal(i,bass,fifth,level,d=.99):
        t=inst.ticket(bar*d+.6)
        center=2*np.pi*hz(bass)*t+1.13*np.sin(t*3.1)
        low=(.79*np.sin(center)+.186*np.sin(2*center+.71)+.067*np.sin(center*4-.34))
        low*=ramp(t,0,bar*d+.594,.117,.563)
        z=2*np.pi*hz(fifth)*t+.221*np.sin(2.69*t)
        high=(.313*np.sin(z+.38)+.12*np.sin(z*2+.75)+.045*np.sin(z*3))
        high*=ramp(t,0,bar*d+.59,.362,.478)
        put(pads,time(i)-.062,np.c_[low+high,low+np.roll(high,53)],.027*level)
    def announce(i,level):
        # Quiet low impact with a soft release, no production sound replacement.
        t=inst.ticket(1.74)
        x=np.sin(2*np.pi*(36.72*t+1.9*(1-np.exp(-t*27))))
        x*=ramp(t,0,1.74,.008,.42)*np.exp(-4.74*t)
        put(pads,time(i)-.01,np.c_[x,x],level*.056)
    def crescendo(i,level,n):
        t=inst.ticket(n)
        x=band(rng.standard_normal((len(t),2)),621,3586)
        env=(ramp(t,0,n,n*.79,.282)*np.exp(1.34*(t-n)/n))
        put(spark,time(i)-n+.224,x*env[:,None],level*.011)
    for i,((a,b,c,d,e),v) in enumerate(zip(chords,dynamics)):
        t=time(i);r=a+12 if a<36 else a
        motor=i in [2,3,4,5,6,7,8,9,12,13,14,15,16,19,20,26,27,28,29,30]
        open=i in [0,1,2,3,4,5,6,7,8,9,10,11,16,17,18,19,20,21,22,23,26,27,28,29,30,31]
        top=i in [6,7,8,15,16,20,26,27,28,29,30]
        if i not in (24,25):
            pedal(i,a,b,.71*v if i<4 or i in (21,22,23,31) else v)
        if open:
            play('bow',t+.017,1.773,r,.021*v,pan=.22,shape=[.39,.79,1,.85,.69])
            play('viola',t-.03,1.763,c,.016*v,pan=.095,shape=[.4,.69,.94,1.,.85])
            play('violin',t+.048,1.728,d,(.0088 if i<5 else .0153)*v,pan=-.49)
        if top:
            play('violin',t+.09,1.779,e,.012*v,pan=.31)
            play('horn',t-.115,1.964,b,.0167*v,pan=-.302)
        if motor:
            gentle=i in (12,13,14,19)
            prompt=[0,1.5,2.5,3.5] if i%2==0 else [0,1,1.5,2.5,3]
            for j,pos in enumerate(prompt):
                m=[r,b,r,r+12,b][j]
                play('cello',t+B*pos,.48,m,v*([.01,.006,.008,.004,.005] if gentle else [.014,.008,.01,.005,.006])[j])
            if i not in (12,13):
                for j,p in enumerate([d,e,d,c,d,e,c,d]):
                    amp=[.006,.0035,.004,.0061,.0031,.0052,.0046,.0024][j]*v
                    play('string',t+j*.5*B,.228,p,amp,pan=-.45+j%3*.16)
        if i<=11 or i in [14,15,18,21,22,23,26,27,29,30]:
            for off,pitch,l in [(.06,b,.009),(1.04,d,.006),(1.515,c+12,.006),(2.528,e,.007),(3.54,d,.0043)]:
                play('harp',t+off*B,1.22,pitch,v*l,pan=.29)
        if i in (0,2,4,6,7,8,11,12,14,16,19,20,26,27,28,29,30,31):
            play('piano' if i in (28,29,30,31) else 'felt',t+.025,1.74,r,.016*v)
        if i in (2,4,6,8,15,16,19,20,26,27,28,29,30):
            play('drum',t,2.09,4 if i in (8,28) else (2 if i<17 else 3),.009*v)
            announce(i,v)
        if i in (2,4,7,8,16,20,27,28):
            play('drum',t+2.47*B,.98,i%2,.0048*v)
        if i in (2,8,16,20,28):
            play('metal',t,6.3,1 if i==28 else 2,.01*v)
            crescendo(i,.77*v,1.836)
    # The drone instrument is left exposed for bars 24-25.
    # Sparse felt piano, answered by a line in the upper strings.
    def phrase(voice,start,items,scale=1,side=-.06):
        for t,pitch,beats,level in items:
            play(voice,time(start,t),beats*B,pitch,.001*level*scale,pan=side)
    phrase('felt',0,[(.02,62,2.43,18),(1,69,1.9,14),(1.52,76,2.86,14),(3,74,2.64,19),
                     (6,69,.89,13),(6.51,66,1.5,11),(8,62,2.29,17),(9,69,1.24,11),(9.5,74,1.76,12),(11,71,2.47,17),(13.02,69,1.27,12),(14.5,66,1.6,11)])
    bell(0,.125,86,.53);bell(2,.031,78,.49)
    phrase('horn',4,[(.06,57,2.803,19),(3.02,54,1.91,17),(5.49,55,1.84,18),(7,59,2.3,18),(10,57,1.75,19),(12,52,2.5,15)],.79,-.23)
    phrase('piano',4,[(.01,62,1.78,17),(.99,69,1.01,11),(1.51,76,2.02,16),(3,74,2.26,19),(5,69,1.36,12),(6,71,1.7,17),(7.51,76,1.74,13),(8,78,2.3,14),(9.55,76,.92,13),(11,74,1.293,12),(12.51,71,1.22,11),(13.5,69,1.78,13),(15.48,66,.677,10)])
    phrase('bright',8,[(0,78,2.89,16),(3,76,2.13,14),(5,74,2.79,14)],.92,-.24)
    bell(8,.01,90,.37);bell(10,.01,83,.62)
    phrase('felt',10,[(.031,62,3.61,18),(2.11,66,2.62,13),(3.04,69,2.631,14),(5,64,1.34,13),(6.5,61,1.46,11),(7.3,64,1.1,11)])
    phrase('flute',12,[(0,74,1.848,14),(2.451,78,.77,9),(3.025,76,1.246,14),(4,74,1.64,12),(5.42,69,1.345,9),(6.631,71,1.32,13),(8,67,2.04,12),(10,71,1.806,12),(12,69,3.173,14)],.82,.066)
    phrase('harp',12,[(0,50,3.1,15),(1.523,54,1.37,13),(2.5,57,2.1,12),(4.04,62,1.183,14),(5.066,69,1.581,9),(6,66,1.59,12),(7.5,57,.8,7),(8,52,1.88,13),(10.02,62,2,11),(11.5,67,1.135,10)])
    phrase('piano',16,[(0,69,2.27,17),(1.54,76,1.7,13),(2.98,74,2.319,17),(5,73,2,16),(7.22,69,2.13,11),(8.02,66,1.781,15),(10,62,1.647,14),(12.53,71,1.114,13),(14.04,69,1.435,13),(15.4,67,.629,10),(16.05,64,1.082,14)])
    phrase('viola',18,[(0,54,2.55,17),(3,50,1.76,16),(5,55,2.382,16),(7.024,59,2.68,19),(10,57,1.957,14)],.79,.302)
    bell(20,0,76,.71)
    phrase('felt',21,[(0,62,2.5,15),(1.061,69,2.41,13),(1.59,76,2.38,13),(3,74,1.512,16),(4.45,71,2.446,14),(7,67,1.945,11),(8,64,3.282,14),(9.5,59,1.985,8)])
    for i,pitch in enumerate([50,57,64,69]):bell(23,3.22+.193*i,pitch,.27)
    phrase('bow',26,[(0,47,3.466,16),(3.41,43,3.627,13),(7,45,1.441,16)],.86,.49)
    phrase('bright',26,[(0,74,2.69,14),(2.39,76,1.791,15),(4,78,2.49,18),(6.46,81,1.209,17),(8.016,86,3.653,19),(11.635,81,2.509,16),(13.943,78,1.709,15),(16,76,3.121,18),(19.016,74,3.87,16)],.93,-.18)
    phrase('horn',28,[(.062,50,3.44,23),(3.751,54,2.128,15),(6,57,2.55,22),(8.15,55,2.04,15),(10,52,1.86,18),(12,50,2.87,19)],.87,.082)
    phrase('piano',26,[(0,62,3.4,19),(.99,69,1.758,14),(1.57,76,2.01,15),(3.013,74,2.71,17),(5.01,78,2.674,16),(6.51,81,1.55,17),
                        (8,86,3.47,17),(8.074,74,2.263,16),(11.011,81,2.04,16),(12.569,78,1.52,18),(14,74,1.66,15),(16,71,2.75,14),(17.44,69,1.419,17),(19.007,64,1.78,14),(20.11,62,2.68,18)])
    bell(28,.12,86,.62);bell(31,.013,81,.6)
    play('metal',time(28),5.816,0,.0063)
    bandtrack=people.finish()
    air=bandtrack+pads+spark+.324*room(spark,tail=5.45,predelay=.038,brightness=7350,size=1.92)
    t=inst.ticket(SEC)
    air*=ramp(t,0,SEC,.205,1.735)[:,None]
    print('dry loudness',loud(air),'rms',rms(air))
    write('work/compass.wav',RATE,air.astype(np.float32))
    return air
if __name__=='__main__':render()
