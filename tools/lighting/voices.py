"""Make a wordless concourse murmur without recorded voices.
Offline at 24 kHz. Voices differ in the size of their vocal tract, pressure,
breathing, timing and pitch. A few copies in the scene cross asynchronously.
"""
from pathlib import Path
import subprocess
import sys
import numpy as np
from scipy.signal import butter, sosfilt, stft, istft
out = Path(sys.argv[1]) if len(sys.argv) > 1 else Path("assets/court.mp3")
r = np.random.default_rng(62917)
rate = 24000
span = 23
n = rate*span
mix = np.zeros(n)
uniform = r.uniform
vowels = np.array([
    [680,1210,2180], [425,1680,2680], [465,930,2360], [335,2210,2890],
    [640,1760,2450], [410,1190,2125], [319,948,2220], [568,1510,2340],
    [416,1805,2381], [301,1910,2791], [710,1151,2432], [586,1540,2318]
])
choose = lambda: vowels[r.integers(len(vowels))]
def part(f0, length, size, speed, rise):
    # An unvoiced or nasal release in between stressed syllables.
    controls = []
    t=0
    next_vowel=choose()
    shape = uniform(.3,.8)
    while t<length:
        dur = uniform(.092,.267)*speed
        amp = uniform(.23,1)**1.374
        pitch = uniform(-.13,.16)
        a = next_vowel
        b = next_vowel = choose()
        hiss = uniform(0,1)**4
        consonant = uniform(.012,.294)
        for u,gain,frication,inflect,k in [
          (0,consonant,hiss,-.054,.13),(.19,.372*amp+.4*consonant,hiss*.187,.111,.52),
          (.45,amp,.04,.171,.96),(.776,.738*amp,.02,-.013,.89),(.88,.29*amp,hiss*.13,-.023,.51)
        ]:
            s=t+dur*u
            vowel=a*k+(1-k)*b
            controls.append([s,gain,frication,pitch+inflect,*vowel])
        t += dur
    controls.append([t,.0,.0,-.159,*next_vowel])
    controls = np.array(controls)
    time=np.arange(int(t*rate))/rate
    def walk(j,w=time):
        return np.interp(w,controls[:,0],controls[:,j])
    scale=walk(1)
    hiss=walk(2)
    contour=walk(3)
    random_walk=r.normal(size=len(time))
    jitter=sosfilt(butter(1,44,fs=rate,output='sos'),random_walk)*.313
    fundamental=f0*(1.+.411*contour+.214*np.sin(np.pi*time/t)+rise*time/t+jitter*.843)
    saw=np.cumsum(fundamental)/rate
    angle=saw-np.floor(saw)
    # Asymmetric opening and closure. A quiet noisy component provides
    # the broadband sound between successive pulses.
    glottis=(1-np.cos(np.minimum(1,angle/shape)*2*np.pi))*.5
    source=np.diff(glottis,prepend=glottis[0])*35.7
    source+=.048*r.normal(size=len(source))
    source*=scale
    hz,seconds,energy=stft(source,fs=rate,nperseg=512,noverlap=416)
    f=hz.reshape(-1,1)
    transfer=np.ones((len(hz),len(seconds))) * .189
    for i,(gain,bw) in enumerate([(1.12,92),(.68,123),(.391,187)]):
        fc=walk(4+i,seconds)*size
        transfer+=gain/np.sqrt(1+((f-fc)/bw)**2)
    energy*=transfer
    y=istft(energy,fs=rate,nperseg=512,noverlap=416)[1][:len(time)]
    breath=sosfilt(butter(1,[1412,5446],btype='bandpass',fs=rate,output='sos'),random_walk)
    y+=breath*(hiss*.058+scale*.015)
    y*=np.minimum(1,np.minimum(time,t-time)*31)
    return y

# A conversation consists of short, overlapping phrases and long pauses.
for i in range(38):
    size=uniform(.884,1.211)
    f0=uniform(95,134) if size<1.036 else uniform(165,241)
    pressure=uniform(.627,1.12)**2
    speed=uniform(.78,1.212)
    t=uniform(0,2.339)
    tape=np.zeros(n)
    while t<span:
       piece=part(f0*uniform(.912,1.074),uniform(.347,3.206),size,speed,uniform(-.171,.11))
       start=int(t*rate)
       place=(np.arange(len(piece))+start)%n
       tape[place]+=piece*pressure*uniform(.661,1.137)
       t+=len(piece)/rate+uniform(.193,3.144)
    # Colour from a distant talker and a pair of quiet early reflections.
    near=uniform(1357,3721)
    tape=sosfilt(butter(2,[137,near],fs=rate,btype="bandpass",output="sos"),tape)
    mix+=tape
    for delay in [.013,.037,.11,.18]:
       mix+=tape.take((np.arange(n)-int(rate*delay*uniform(.731,1.259)))%n)*uniform(.063,.29)
mix=sosfilt(butter(1,[171,2607],fs=rate,btype="bandpass",output="sos"),mix)
mix=np.tanh(mix*.161/np.std(mix))
for j in range(231):
    k=(1-np.cos(np.pi*j/231))*.5
    d=(mix[j]+mix[-1-j])*.5
    mix[j]=d*(1-k)+mix[j]*k
    mix[-1-j]=d*(1-k)+mix[-1-j]*k
print('seconds',len(mix)/rate,'rms',np.std(mix),'peak',np.max(np.abs(mix)))
subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(rate),'-ac','1','-i','-','-b:a','64k','-map_metadata','-1',str(out)],input=mix.astype('<f4').tobytes(),check=True)
