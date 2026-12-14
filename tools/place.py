"""Scene sound for the recording. All effects are synthesised here."""
import json
from pathlib import Path
import numpy as np
from performance import (RATE, SEC, TAU, gust, rms, band, ramp, ease, ticket,
                         put, room, empty)

rng = np.random.default_rng(21534683)


def oscillator(freq):
    return np.sin(TAU / RATE * np.cumsum(freq))


def chirp(out, start, dur, freq, pan, gain, slope=1):
    t = ticket(dur)
    x = t/dur
    contour = (1 + slope*(.44*x*(1-x)*3-.17*x)+.027*np.sin(45*t))
    phase = TAU / RATE * np.cumsum(freq*contour)
    a = np.sin(phase) + .128*np.sin(phase*2)
    env = np.sin(np.pi*x)**1.5*(.81+.19*np.sin(74*t))
    put(out, start, a*env, gain, pan)
    put(out, start+.091, a*env, gain*.119, -pan)


def impact(out, start, tones, width, v, pan=0., texture=(200,3500)):
    t = ticket(width)
    a = gust(t, *texture)*np.exp(-t*54)*.46
    for i, f in enumerate(tones):
        a += np.sin(t*TAU*f+.18)*np.exp(-t/width*(4.7+1.12*i)) / (1+i*.29)
    a *= ramp(t, 0, width, .0019, .081*width)
    put(out, start, a, v, pan)


def acoustic(out, start, length, freq, gain, pan, rise=.2, release=.27):
    t = ticket(length)
    a = gust(t, *freq)
    w = .81+.14*np.sin(t*2.9+start)+.071*np.sin(t*6.51+.773)
    put(out, start, a*ramp(t, 0, length, rise, release)*w, gain, pan)


def halo(out, scene, lo, hi, v, w=1, overlap=.55):
    start = scene*7-overlap
    l = 7+2*overlap
    for side in (-.91,.91):
        acoustic(out, start, l, (lo,hi), v*.00084, side*w,
                 overlap+.38,overlap+.34)


def air(out):
    # Bass and air turbulence. The vacuum shot deliberately removes both.
    temp = [
        (3.4,206,1.2),(2.1,260,1.1),(3.5,321,2.4),(3.4,332,1.9),
        (7.1,318,1.6),(5.3,238,1.6),(6.2,447,2.3),(3.4,278,1.9),
        (7.1,306,1.4),(8.2,269,2.6),(2.5,136,.32),(3.8,247,1.8),
        (7.6,276,1.8),(3.9,231,2.1),(3.3,183,.92),(7.8,355,1.7),
        (5.6,355,2.4),(9.2,366,1.4),(3.5,205,.72),(7.9,243,1.4),
        (7.8,191,1.7),(3.8,126,.45),(2.6,91,.16),(0,0,0),(3.1,212,1.4)
    ]
    for scene,(amp,cut,air) in enumerate(temp):
        if not amp:
            continue
        halo(out,scene,44,cut,amp,.73)
        halo(out,scene,360,3850,air,.92)
    for t in [.6,2.9,5.2,8.4,12.35,14.51,18.3,21.7,24.53,26.2,
              49.43,51.7,53.38,54.91,77.82,81.7,168.7,170.15]:
        f = rng.uniform(1650,3180)
        pan = rng.uniform(-.9,.91)
        notes = rng.integers(2,6)
        vol = rng.uniform(.0045,.011)
        for i in range(notes):
            l = rng.uniform(.116,.218)
            chirp(out,t,l,f*rng.uniform(.88,1.08),pan,vol*rng.uniform(.65,1.1),
                  1. if i%3 else -.79)
            t += l+rng.uniform(.018,.086)
    for start,duration in [(1.73,1.82),(9.25,2.57),(13.83,7.72),(24.99,2.73),(52.27,3.1)]:
        # Individual dry stalks grazing each other in the breeze.
        for j in range(round(duration*9)):
            t = rng.uniform(0,duration)
            env = np.sin(t/duration*np.pi)**1.1
            width = rng.uniform(.49,1.2)
            acoustic(out,start+t,width,(1420,rng.uniform(4260,9320)),
                     rng.uniform(.00066,.0021)*env,rng.uniform(-.96,.96),width*.36,width*.52)
    # A distant bovine call with breath and a changing mouth resonance.
    t = ticket(2.05)
    f = 83 + 39*ease(t/.59)*(1-ease((t-1.22)/.77)) + 1.19*np.sin(t*26)
    f += 8*gust(t,2,37)*.09
    shape = ramp(t,0,2.04,.41,.73)
    x = sum(oscillator(f*i+.016*i)*np.exp(-.38*(i-1)) for i in range(1,11))
    x += band(x,330,510)*.94 + band(x,770,1080)*.69
    put(out,9.53,(x+gust(t,219,492)*.069)*shape,.0053,-.26)
    # Pump linkage, flapping washing and loose siding at the farm.
    for k in [22.04,25.69]:
        impact(out,k,[372,611,1372],.52,.0038,-.74)
        t = ticket(.43)
        f = rng.uniform(1140,1530)*(1-.166*np.sin(5.8*t)+.019*np.sin(t*109))
        put(out,k+.143,(oscillator(f)+.45*gust(t,1430,2070))*np.sin(np.pi*t/.43)**2,
            .0023,-.72)
    for j in range(5):
        start = 22.12+1.1*j
        acoustic(out,start,.71,(125,630),.0022,.68,.17,.45)


def traffic(out):
    # Distances, velocities and pan are exported directly from game traffic.
    curves = json.loads(Path('qa/curves.json').read_text())
    for shot, cars in curves.items():
        scene = int(shot)
        for seed, data in cars:
            frames, dist, pan, speed = np.array(data).T
            if scene==11:
                continue
            t = ticket(7.)
            d = np.interp(t,frames/30,dist)
            near = 1/np.sqrt(1+(d/6.7)**2)
            gate = ramp(t,max(0.,frames[0]/30),min(7.,frames[-1]/30),.11,.15)
            vel = np.interp(t,frames/30,speed)
            direction = np.interp(t,frames/30,pan)
            doppler = 1/(1+np.gradient(d)*RATE/343.)
            curb = int(seed)%5
            note = ((62+curb*3.8)+vel*3.12)*doppler
            motor = oscillator(note) + .53*oscillator(note*1.5) + .18*oscillator(note*3)
            hiss = gust(t,229,2610 if scene!=14 else 810)*np.clip(vel*.055,.15,1.)
            x = (.76*motor+gust(t,75,273)*.61+hiss)*near*gate
            put(out,7*scene,x,.014 if scene==8 else .0071,.89*direction)


def road(out):
    # Rough aggregate and the chain passing around the sprocket.
    halo(out,7,220,1120,3.2,.36,.12)
    for k in range(72):
        t = 49.03+k*.0951
        impact(out,t,[1820,1177,3223],.063,.0016*(1+.59*np.sin(16*t)),.51)
    for k in range(18):
        t = 49.07+.379*k
        impact(out,t,[275,693],.127,.0042,.37)
    for start,base,loud in [(35,61,.0061),(56,98,.0094),(98,77,.0064)]:
        t = ticket(7.44)
        env = ramp(t,0,7.44,.38,.59)
        f = base*(.99+.009*np.sin(t*.86)+.007*np.sin(t*2.26))
        f += .17*gust(t,3,19)
        osc = oscillator(f)+.16*oscillator(3*f)+.41*oscillator(f*2)+.22*oscillator(f*1.5)
        osc += gust(t,69,169)*.74+gust(t,208,642)*.34
        put(out,start-.22,osc*env,loud)
    for j in range(9):
        launch = 56.25+j*.802
        impact(out,launch,[83,112,175],.19,.0064,-.41)
        impact(out,launch+.102,[79,103],.18,.0056,.36)
    halo(out,8,370,1620,4.5,.9,.18)
    # Exterior downpour, then individual drops hitting the roof.
    halo(out,13,850,7200,5.2,.96,.12)
    halo(out,13,467,1790,3.2,.83,.11)
    halo(out,14,251,1206,4.22,.89,.071)
    for i in range(281):
        start = rng.uniform(91.12,104.94)
        roof = start >=98.
        f = rng.uniform(313,830) if roof else rng.uniform(1357,3710)
        d = rng.uniform(.019,.097)
        x = ticket(d)
        hit = (gust(x,f*.71,f*1.32)+.91*oscillator(f*(.9+2.3*x)))
        hit *= ramp(x,0.,d,.0017,d*.75)*np.exp(-16*x)
        put(out,start,hit,rng.uniform(.00091,.00472),rng.uniform(-.96,.94))
    # Use the exact shaft phase of the dashboard model.
    t = ticket(7.)
    theta = (t+98+4)*6.23
    sweep = (.5-.5*np.cos(theta))**1.17
    v = np.sin(theta)
    env = ramp(t,0,7.,.131,.16)
    for off in (-.29,.32):
        rub = (.27*gust(t,196,466)+.51*gust(t,345,1452)+.12*gust(t,1285,3720))
        put(out,98,rub*env*(np.abs(v)**1.33),.0078,.52*sweep+off-.26)
    rub = oscillator(151+39*sweep)+gust(t,137,360)
    put(out,98,rub*env*np.exp(-np.abs(v*4.7)),.0039)
    for j in range(16):
        t0 = np.ceil(6.23*102/np.pi)*np.pi/6.23-4 + j*np.pi/6.23
        if t0<104.95:
            impact(out,t0,[161,274],.126,.0043,.12)



def water(out):
    # Hear the high spray first, then the pressure and roar under the roof.
    for side in [-1,1]:
        t = ticket(15.63)
        pan = (.29*t/15.63+.43)*side
        env = ramp(t,0.,15.63,1.69,.96)
        curtain = ease((t-7.5)/.37)
        current = .54+.58*ease((t-1.2)/5.8)+.06*np.sin(t*3.13)
        da = gust(t,47,189)*(.53+.62*curtain)
        da += gust(t,276,1022)*(.84-.13*curtain)+gust(t,2710,8344)*(.25-.091*curtain)
        put(out,34.08,da*env*current,.0072,pan)
        for k in range(5):
            acoustic(out,35.09+1.286*k+.32*side,.831,(720,3920),.0038,.89*side,.31,.43)
        for i in range(62):
            t = ticket(rng.uniform(.03,.14))
            f = 1 + t/t[-1]*1.21
            x = oscillator(rng.uniform(345,1960)*f)
            x += gust(t,800,2510)*.32
            put(out,rng.uniform(35.11,48.61),x*np.exp(-22*t)*ramp(t,0,t[-1],.005,.02),
                rng.uniform(.00085,.0037),rng.uniform(.32,.98)*side)
    for k in range(13):
        time = 42.17 + k*.51
        impact(out,time,[141,189,342],.23,.0044,(-1)**k*.23)
        acoustic(out,time-.016,.163,(530,2170),.0013,(-1)**k*.24,.024,.12)


def cafe(out):
    # Distant voices without words. Fold noise and short pulse trains through
    # three formants with independent syllable lengths at each table.
    for j in range(12):
        bass = rng.uniform(105,243)
        side = rng.uniform(-.87,.87)
        starts = rng.uniform(70.,71.3)
        while starts < 76.55:
            dt = rng.uniform(.169,.362)
            t = ticket(dt)
            x = t/dt
            f = bass*(1+np.sin(x*3.6)*.039+rng.uniform(-.14,.21)*x)
            formants = np.array([rng.uniform(240,730),rng.uniform(850,1960),rng.uniform(2010,3127)])
            pulse = np.mod(np.cumsum(f)/RATE,1.)-.5
            w = np.exp(-pulse*pulse/.004)-np.exp(-(pulse-.1)**2/.0021)
            wet = sum(band(w,fc*.846,fc*1.176,order=2)*v for fc,v in zip(formants,[1.,.67,.21]))
            wet += gust(t,2500,4600)*.008
            env = ramp(t,0,dt,dt*.26,dt*.43)
            put(out,starts,wet*env,.011*rng.uniform(.49,.91),side)
            starts += dt + rng.exponential(.21)
    # Steam, a cup and saucer, a spoon and the machine releasing pressure.
    acoustic(out,70.56,1.96,(1602,6540),.0044,.61,.15,.68)
    acoustic(out,71.97,.61,(261,1096),.0052,.4,.03,.55)
    for start,amp in [(70.19,.0037),(72.93,.012),(73.068,.0048),(75.68,.0074)]:
        impact(out,start,[993,2605,3407,3940],.32,amp,-.25)
        impact(out,start+.019,[168,193],.17,amp*.9,-.25)
    for k in range(4):
        impact(out,74.073+k*.169,[2977,4472,5930],.27,.00468,.13)
    # Sparse activity in the distant stand at Larkspur Field.
    for i in range(51):
        t = ticket(rng.uniform(.096,.166))
        p = rng.uniform(-.84,.84)
        a = gust(t,460,2610)*np.exp(-t*87)
        put(out,rng.uniform(79.4,81.6),a*ease(t/.0017),rng.uniform(.0017,.0042),p)
    acoustic(out,78.12,5.32,(390,990),.0024,.49,1.44,3.05)
    for start in [78.32,81.56]:
        impact(out,start,[231,619],.43,.0032,-.71)


def rail(out):
    # A bearing tone sweeps past the wing, then the doors isolate its high end.
    t = ticket(7.56)
    env = ramp(t,0,7.56,.57,.56)
    tone = 241-5.71*t+4.2*np.sin(t*.78)
    motor = oscillator(tone)+oscillator(tone*3)*.21+oscillator(tone*.5)*.8
    whoosh = gust(t,71,238)*.79+gust(t,481,1257)*.55+gust(t,1450,5260)*.14
    put(out,118.64,(whoosh+.33*motor)*env*(1.21-.091*t),.0096,-.32+.105*t)
    halo(out,17,772,1224,4.1,.94,.22)
    t = ticket(7.3)
    gate = ramp(t,0.,7.3,.29,.38)
    line = 104.4+np.sin(.61*t)+.12*np.sin(t*4.51)
    x = .47*oscillator(line)+.21*oscillator(2.025*line)+.8*gust(t,52,183)
    x += gust(t,416,712)*.21
    put(out,125.91,x*gate,.0067,.08)
    for k in range(11):
        start = 126.12+k*.623
        impact(out,start,[68,166,120],.294,.0039,-.43)
        impact(out,start+.094,[69,147,108],.282,.0033,.47)
    # Contact vibration and a slowly moving power harmonic near the axis.
    t = ticket(15.)
    w = ramp(t,0,15.,1.35,.99)
    whine = oscillator(92.5+1.1*np.sin(t*.93))+.19*oscillator(373-.82*t)
    put(out,132.61,(whine*.69+gust(t,46,125))*w,.0058,.31)
    for j in range(6):
        x = ticket(1.69)
        side = (-1)**j
        a = gust(x,185,1466)+oscillator(381-137*x)*.49
        put(out,132.84+j*1.246,a*np.exp(-np.abs(x-.76)*5),.009,.86*side)
    # A clockwork drive under the orrery.
    for j in range(17):
        start = 147.09+j*.397
        impact(out,start,[417,910],.188,.0023 if j%2 else .00341,-.34+.043*j)
    t = ticket(7.9)
    a = gust(t,71,131)*.52+oscillator(186.3+.087*t)
    put(out,146.57,a*ramp(t,0,7.9,1.21,1.57),.0039,.13)


def soundscape():
    out = empty()
    air(out)
    traffic(out)
    water(out)
    road(out)
    rail(out)
    interior = empty()
    cafe(interior)
    out += interior+.49*room(interior,1.47,.011,4980,.83)
    return out + .163*room(out,2.63,.029,4390,1.05)

