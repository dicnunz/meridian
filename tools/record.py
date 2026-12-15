"""Make the original record samples. Each instrument occupies a four-second
cell. The music, performance and mix live in src/borough/suites/records.js.
No sound libraries or microphone recordings are required.
"""
import numpy as np
from numpy import pi, sin, cos, exp, tanh
from scipy.signal import butter, sosfilt, lfilter
import subprocess
from pathlib import Path

fs = 32000
rng = np.random.default_rng(5870)
cell = fs * 4
t = np.arange(cell) / fs
sound = []

def pitched(n):
    return 440 * 2 ** ((n - 69)/12)

def noise(cut):
    raw = rng.standard_normal(cell)
    sos = butter(2, cut, 'bandpass', fs=fs, output='sos')
    buf = sosfilt(sos, raw)
    return buf / np.std(buf)

def put(x, level=.74, delay=256):
    x = x.copy()
    x *= np.clip((4-t)*5, 0, 1)
    x[:30] *= np.linspace(0,1,30)
    arr = np.zeros(cell)
    arr[delay:] = x[:-delay]
    arr *= level / np.max(np.abs(arr))
    sound.append(arr)

def body(buf, hz, width):
    # Narrow spruce and cavity modes at fixed frequencies.
    rho = exp(-pi*width/fs)
    r = lfilter([1-rho, 0, rho-1], [1, -2*rho*cos(hz*2*pi/fs), rho*rho],buf)
    return r

for n in (34,41):
    # Stopped roundwound upright bass. The release of the thick string
    # starts slightly sharp. A soft wooden click precedes the sustained note.
    f = pitched(n)
    phase = 2*pi*f*(t + .000671*(1-exp(-t*29)) + .0001*sin(24*t))
    y = 0
    for h in range(1,28):
        partial = h*(1+.000049*h*h)**.5
        gain = sin(.223*pi*h)/h**1.071
        y += gain*sin(partial*phase+.013*h)*exp(-t*(1.52+.39*h))
    y += noise([116,570])*.241*exp(-t*67)
    y += noise([670,3120])*.062*exp(-t*80)
    y = tanh(1.21*y+body(y,104,44)+1.2*body(y,229,86))
    put(y*(1-exp(-t*414)),.90)

# An electric tine and its quieter, detuned companion.
for n in (53,64):
    phi = t*2*pi*pitched(n)
    x = sin(phi + .419*sin(phi*2.003)*exp(-t*1.74)) * exp(-t*1.273)
    x += .287*sin(1.0023*phi+.062)*exp(-t*1.612)
    x += .216*sin(2.012*phi+.514)*exp(-t*6.491)
    x += .211*sin(5.781*phi-.114)*exp(-t*21.231)
    x += .132*noise([411,1363])*exp(-t*129)
    put(tanh(x*.939)*(1-exp(-t*507))*(.937+.063*cos(2*pi*4.37*t)))

# Felt mallet and aluminum bars.
phi = t*2*pi*pitched(72)
x = sin(phi)*exp(-1.288*t)
x += .563*sin(3.9961*phi)*exp(-5.76*t)
x += .146*sin(10.034*phi)*exp(-13.*t)
x += .11*noise([271,4107])*exp(-161*t)
put(x*(1-exp(-247*t))*(.867+.133*cos(2*pi*4.911*t)),.78)

# Thumb-picked roundback, short felt bridge.
phi = t*2*pi*pitched(65)
x = 0
for k in range(1,19):
    x += sin(k*phi*(1+k*k*.000031))*exp(-t*(1.621+.613*k))*sin(pi*.241*k)/k**1.197
x += .21*noise([258,2401])*exp(-t*264)
x += .02*noise([596,3461])*exp(-t*35)
put((x+.64*body(x,347,77))*(1-exp(-503*t)))

# A small reed. Separate resonances for bore, tongue and breath.
phi = 2*pi*pitched(64)*(t-.000823*(1-exp(-t*32))+.00012*sin(29.1*t)*np.clip(t*2.8,0,1))
x = sin(phi)+.117*sin(2*phi)+.228*sin(3*phi)+.099*sin(5*phi+.214)+.027*sin(7*phi)
x += .024*noise([407,1712])+.007*noise([2028,6180])
x += .117*noise([571,1811])*exp(-33*t)
put(x*(1-exp(-47*t))*exp(-t*.39)*(.927+.073*cos(t*27.83)),.72)

# Bowed fifth register. Small offsets at every harmonic, a slow vibrato.
phi = t*2*pi*pitched(57)
x = 0
for k in range(1,14):
    for j in range(3):
        x += sin(k*phi*(1+.0017*(j-1))+.136*sin(16.1*t+j)+rng.random()*pi*2)*exp(-t*(.192+.078*k))/k**1.43
put((x+.021*noise([541,4000]))*(1-exp(-9.38*t)),.78)

# Brushes, cymbals, feathered kick and a single record click.
x = .288*noise([1661,9128])*exp(-t*18.) + .194*noise([391,2813])*exp(-t*32)
x += .238*sin(2*pi*196*t)*exp(-t*27.)+.161*sin(2*pi*297*t)*exp(-t*47)
put(x)
x = .416*noise([5232,11911])*exp(-t*17.5)
for n in range(23):
    x += .041*sin(2*pi*rng.uniform(3121,10733)*t)*exp(-t*rng.uniform(4.4,13.))
put(x)
x = sin(2*pi*(54*t+1.338*(1-exp(-t*69))))*exp(-t*14)
x += .083*noise([184,1302])*exp(-t*52.)
put(tanh(1.44*x),.839)
x = .441*noise([1235,4561])+.13*noise([154,710])
put(x*(1-exp(-t*8.185))*exp(-t*5.073)*(.612+.363*sin(18.7*t)+.111*cos(79*t)))
x = noise([427,3481])*exp(-284*t)
put(x,.392)

final = np.concatenate(sound)
target = Path(__file__).resolve().parents[1]/'assets'/'turntable.mp3'
subprocess.run(['ffmpeg','-loglevel','error','-y','-f','f32le','-ar',str(fs),'-ac','1','-i','pipe:0',
                '-c:a','libmp3lame','-q:a','4','-map_metadata','-1',str(target)],input=final.astype('<f4').tobytes(),check=True)
print('Instruments',len(sound),'seconds',len(final)/fs,'bytes',target.stat().st_size)
