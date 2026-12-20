"""Sound design for The Hours Between.

Wind, seed, wings, steel, valves, leather, ceramics, the tent and the
calls above Victory Lawn. All synthesised. Timings for the two trains,
the car, the trapeze and the attendant's feet come from the simulation.
"""
import numpy as np
from performance import RATE, TAU, ticket, put, band, gust, ramp, ease, empty, room, rms
from place import chirp, impact, acoustic, oscillator

rng = np.random.default_rng(314723)
rand = rng.uniform


def breeze(out, begin, end, cut, level, gusts=2, rise=.6, fall=.9):
    dt = end-begin
    t = ticket(dt)
    for sign in [-1.,1.]:
        breath = np.ones_like(t)*.71
        for _ in range(gusts):
            centre = rand(0,dt)
            width = rand(.41,1.41)
            breath += np.exp(-((t-centre)/width)**2)*rand(.16,.32)
        air = gust(t,*cut)*breath*ramp(t,0,dt,rise,fall)
        put(out,begin,air,level*.731,sign*rand(.69,.97))


def pan_tone(out,start,frequency,strength,width,pan,skew=0):
    t=ticket(width)
    tone=oscillator(frequency*(1+skew*ease(t/width)))
    put(out,start,tone*ramp(t,0,width,.31*width,.48*width),strength,pan)


def bell(out,start,f,level,pan,decay=1.):
    """Flat lip, waist, crown, and the two almost coincident strike tones."""
    t=ticket(decay*3.17)
    x=np.zeros_like(t)
    for partial,loud,tail in [(.501,.51,1.68),(1.,1.,1.91),(1.0028,.581,2.007),
                              (1.195,.34,2.383),(1.501,.39,2.79),(2.014,.47,2.3),
                              (2.683,.28,3.91),(3.118,.18,5.36),(3.968,.26,11.7),
                              (5.72,.12,16.68),(7.198,.072,26.4)]:
        x+=loud*np.exp(-t*tail/decay)*np.sin((f*TAU*partial)*t+rand(.016,.224))
    x+=gust(t,519,4340)*.371*np.exp(-t*112.7)
    x*=ramp(t,0,t[-1],.0029,.19)
    put(out,start,x,level,pan)
    put(out,start+.073,x,level*.236,-pan*.86)


def meadows(out):
    # Slow air pressure from take to take, then the dry treble of stalks
    # and the short higher-frequency gust brushing over the lens.
    for a,b,level,cut in [
        (0,4.9,4.721,237),(4,11.4,3.14,317),(8.2,15.3,4.91,194),
        (14.5,20.55,6.81,232),(24.52,30.3,6.67,186),(29.5,35.97,3.614,326),
        (34.9,50.49,2.12,171),(49.68,55.48,1.991,229),(54.7,65.47,3.48,239),
        (64.57,70.5,7.4,235),(69.23,85.44,3.13,316),(89.54,95.38,6.23,257),
        (94.76,104.6,2.717,286),(100.71,118.37,2.908,143),(117.4,125,6.873,225)
    ]:
        breeze(out,a,b,(39,cut),.001*level)
        breeze(out,a,b,(347,3298),.000312*level,3,.76,1.161)
    for t0,duration,n in [(0.,6.7,123),(7.461,2.76,17),(60.12,4.671,24),(123.,2.,27)]:
        for i in range(n):
            at=rand(0,duration)
            width=rand(.133,1.102)
            a=rand(.00063,.00247)*(.62-.51*np.cos(2*np.pi*at/duration))
            acoustic(out,t0+at,width,(rand(824,3551),rand(4880,10012)),a,
                     rand(-.991,.991),width*rand(.17,.524),width*.56)
    for t0,pan in [(1.841,.291),(2.72,-.61),(3.551,.922),(4.239,-.283)]:
        for i in range(11):
            scale=rand(.008,.049)
            acoustic(out,t0+rand(-.041,.102),scale,(1216,6330),rand(.0007,.00175),
                     pan,scale*.36,scale*.48)
    # The same two birds reappear on the lawn with Kite.
    for start,side,base,gain in [(3.4,-.124,1791,.0041),(5.264,.76,2093,.0083),
                                (6.387,-.631,1699,.0068),(8.161,.42,2256,.0091),
                                (11.11,.28,1820,.0047),(60.812,-.62,2073,.0051),
                                (63.81,.651,1746,.0062)]:
        for offset,mul,dur,slope in [(0,1,.13,1.02),(.173,1.13,.188,-.83),
                                     (.409,1.07,.109,.48),(.563,1.45,.21,-.71)]:
            chirp(out,start+offset,dur*rand(.87,1.1),base*mul,side,gain*rand(.7,1.13),slope)
    # Wind pump linkage and vane.
    for i,t0 in enumerate([5.831,7.462,9.068]):
        impact(out,t0,[318,591,864,1472],.316,.0058,-.382)
        t=ticket(.73)
        f=1246-308*np.sin(3.71*t)-63*np.sin(17.1*t)+14*np.sin(172*t)
        x=oscillator(f)+.42*oscillator(f*2.067)+gust(t,1013,1997)*.76
        x*=ramp(t,0,.712,.077,.44)*(.616+.27*np.sin(76*t)+.059*np.sin(127*t))
        put(out,t0+.067,x,.00361,-.42+i*.06)
    # Grain elevator motor with the rattling return of a bucket belt.
    t=ticket(5.33)
    f=98.72+1.43*np.sin(1.811*t)
    env=ramp(t,0,5.33,.669,.91)
    rise=np.sin(16.9*t)*.172+.756
    motor=oscillator(f)+.51*oscillator(f*1.991)+.167*oscillator(f*4.168)
    motor+=gust(t,114,770)*.479+gust(t,720,1981)*.261
    put(out,9.771,motor*env*rise,.0075,np.linspace(.61,-.64,len(t)))
    for j in range(17):
        impact(out,10.316+j*.264+rand(-.006,.006),[207,539],.13,.0035,.52-j*.066)
    bell(out,12.322,587.33,.0163,-.493,1.278)


def machines(out,cues):
    # Each car on the Crown Line has its own narrow-band roller noise.
    # Read the instantaneous distances and directions in the moving frame.
    curves=np.array(cues['highRail'])
    t=ticket(5.78)
    frames=np.arange(150)/30
    a=t-.365
    for i in range(9):
        d=np.interp(a,frames,curves[:,i,0])
        pan=np.interp(a,frames,curves[:,i,1])
        speed=np.interp(a,frames,np.gradient(curves[:,i,0])*30)
        ratio=343./(343.+speed)
        motor=oscillator((78.2+i*.124)*ratio)
        motor+=.389*oscillator((132.3+i*.236)*ratio)
        rush=gust(t,69,479)*.881+gust(t,328,2216)*.301
        rush*=.89+.156*np.sin(t*28.1+i*2.441)
        gain=(222./d)**1.49*ramp(t,0,t[-1],1.368,.449)
        put(out,14.635,(rush+.53*motor)*gain,.00937,pan)
    # Slight compression as the cockpit takes the place of open air.
    t=ticket(5.617)
    f=73.+.614*np.sin(t*1.71)+.46*np.sin(t*3.871)
    engine=.59*oscillator(f)+.216*oscillator(f*1.498)+.583*oscillator(f*2.011)
    engine+=.183*oscillator(f*4.011)+.171*gust(t,573,3691)+.51*gust(t,82,421)
    put(out,19.719,engine*ramp(t,0,5.61,.43,.61),.0092,.029)
    breeze(out,19.865,25.229,(286,1793),.0039,2,.416,.437)
    # Front and rear axle across the 48 m expansion joints seen in
    # src/parkway/macadam.js. Travel read in metres in the road texture.
    for dist in range(48*114,48*118,48):
        at=22.5+(dist-5564.45)/35.77
        for j in [0,1]:
            for side in [-.48,.48]:
                s=at+j*2.737/35.77+side*.011
                impact(out,s,[64.3,96.19,173.8],.218,.013*(1-j*.241),side,(136,1220))
    auto(out,20.983,24.3,6.9,71,.0086,1)
    auto(out,23.94,19.42,5.091,88,.0094,-1)
    # Through traffic passes the stationary viewpoint beside the streetcar.
    auto(out,31.729,11.78,2.98,94,.0147,-1)
    auto(out,34.22,13.42,12.64,86,.0064,1)


def auto(out,near,speed,miss,freq,gain,sign):
    t=ticket(3.61)
    x=(t-1.871)*speed
    d=np.hypot(x,miss)
    pos=miss/d
    pan=sign*.893*pos
    pitch=343./(343.+speed*x/d)
    f=freq*pitch*(1+.016*t)
    tyre=gust(t,287,1647)+.57*gust(t,636,3342)
    wave=oscillator(f)+.62*oscillator(f*2.012)+.14*oscillator(f*4.18)
    put(out,near-1.871,(tyre*.43+wave)*pos*ramp(t,0,t[-1],.568,.857),gain,pan)


def station(out,cues):
    car=cues['streetcar']
    t=ticket(5.)
    d,pan,speed,door=np.array([np.interp(t,np.arange(150)/30,a) for a in np.array(car['curves']).T])
    field=oscillator(70+29*speed)+.611*oscillator(104+64*speed)
    wire=gust(t,461,2037)*.316+gust(t,2341,3161)*.114
    pressure=door*(1.-door)*4.
    braking=gust(t,1647,1893)*.57+oscillator(1429+61*speed+3*np.sin(94*t))
    y=(field+wire)*(.18+speed*.29)+.593*wire*pressure
    y+=braking*(1-ease((speed-.3)/.91))*ease(speed/.51)*.417
    gain=ramp(t,0,5,.291,.428)*8/d
    put(out,30.,y*gain,.0091,pan)
    # The two warning strokes share the notes heard under the palms.
    bell(out,30.419,783.99,.0191,.213,.721)
    bell(out,31.033,783.99,.0161,.112,.618)
    for e in car['events']:
        at=30+e['t']
        k=e['kind']
        stereo=float(pan[min(len(pan)-1,int(e['t']*RATE))])
        gain=e['level']*.111
        if e['place'] in ('rear','tail'):
            stereo-=.401
            gain*=.54
        if k=='valve':
            acoustic(out,at,.609,(637,5011),.66*gain,stereo,.019,.54)
            impact(out,at,[711,1071],.076,gain,stereo)
        elif k=='swerve':
            acoustic(out,at,.85,(443,1522),.54*gain,stereo,.147,.28)
        elif k=='sole':
            step(out,at,gain,stereo)
        elif k in ('click','tick'):
            impact(out,at,[1441,1625,3164],.126,gain,stereo)
        else:
            impact(out,at,[119,283,517],.19,gain,stereo)
    # Palm Court. Visitors walk at different cadences and to the right
    # there is a second, fainter arrival off the front of the lift bank.
    footsteps=empty(11.65)
    for at,interval,pan0,delta,level,n in [(.673,.547,.16,.037,.0167,9),
        (.04,.434,-.83,.052,.0094,12),(1.324,.587,.64,-.038,.006,15),
        (6.073,.564,-.724,.031,.0047,7)]:
        for i in range(n):
            step(footsteps,at+i*interval+rand(-.023,.023),level*rand(.79,1.09),
                 pan0+delta*i+(-1)**i*.077)
    for e in cues['oneBell']:
        # Action noise and damper key-up, with no struck pitch of its own.
        a=5.27+e['t']
        side=.181-(e['midi']-60)*.009
        impact(footsteps,a,[149,327],.079,.0052*e['v'],side,(139,2204))
        impact(footsteps,a+e['span']+.097,[201,412],.083,.0029,side,(319,1293))
    put(out,34.73,footsteps+.57*room(footsteps,3.917,.049,4327,1.8))
    # The model railway has 25 audible crossings. The radius of each
    # ninety-degree curve shortens the time between adjacent rail ends.
    rail=cues['railway']
    t=ticket(5.427)
    r=rail['speed']/.028
    f=r*47+3.18*np.sin(t*7.191)+.37*np.sin(t*34)
    m=oscillator(f)*.74+oscillator(f*1.992)*.316+gust(t,486,1186)*.596
    m*=ramp(t,0,t[-1],.273,.491)*(.838+.143*np.cos(t*r))
    put(out,44.841,m,.0034,np.linspace(-.19,.13,len(t)))
    for e in rail['events']:
        side=.079+.086*np.sin(e['cell']*23.715)-e['axle']*.832
        gain=rand(.0051,.0119)*(.68 if e['axle']>.1 else 1.11)
        impact(out,45.+e['t'],[525,1024,1482,3134],.104,gain,side,(471,5402))


def step(out,t,v,pan):
    pitch=rand(.92,1.11)
    impact(out,t,[103*pitch,196*pitch,301*pitch],.183,v,pan,(116,1588))
    impact(out,t+rand(.077,.12),[162,277],.098,v*.541,pan)
    acoustic(out,t+.067,.168,(1269,3650),v*rand(.097,.259),pan,.083,.076)


def crowd(out,start,duration,level,people,arch=False):
    # A statistical babble with vowel formants. No words or recorded
    # voices. Keep a slight air band above the heavily absorbed room.
    bus=empty(duration)
    for k in range(people):
        base=rand(99,143) if rand()<.47 else rand(162,238)
        x=rand(-.92,.92)
        at=rand(-.64,.42)
        while at<duration-.17:
            syllables=rng.integers(2,7)
            d=rand(.148,.285)
            width=syllables*d
            t=ticket(width)
            pitch=base*rand(.931,1.11)*np.interp(t/width,[0,.4,.83,1],
                     [1.,rand(.91,1.176),rand(.871,1.238),rand(.8,1.22)])
            pitch*=1+.023*np.sin(6.91*t)+.03*np.sin(23.17*t+k)+.013*gust(t,11,34)
            phase=TAU/RATE*np.cumsum(pitch)
            throb=np.cos(phase)+.214*gust(t,411,3600)
            wave=np.maximum(0,throb)**3
            v=wave-.209+.15*np.sin(phase)
            env=(.571+.347*np.sin(t*TAU/d+rand(0,4.63)))*ramp(t,0,width,.082,.173)
            a=.26*v+band(v,rand(326,477),rand(617,931))*.841
            a+=.611*band(v,rand(1020,1320),rand(1561,2181))
            a+=.148*gust(t,2396,3817)*ease(np.sin(t*11.7+1.28))
            put(bus,at,a*env,rand(.49,1.),x)
            at+=width+rand(.19,1.571)
    t=ticket(duration)
    bus=band(bus,157,2793 if arch else 3421,order=2)
    bus+=room(bus,2.074 if arch else 1.511,.034,3420,.768)*(.653 if arch else .304)
    bus*=ramp(t,0,duration,.614,.841)[:,None]
    put(out,start,bus,level/rms(bus))


def town(out,cues):
    for s,d,v,n,arch in [
        (29.81,5.8,.00363,11,False),(34.38,7.89,.00392,13,True),
        (44.91,5.694,.00304,9,True),(49.479,6.136,.00764,19,True),
        (69.89,5.615,.00273,13,False),(74.382,10.83,.00527,18,False),
        (88.929,3.591,.00442,17,True),(94.8,5.419,.00204,7,False)
    ]:
        crowd(out,s,d,v,n,arch)
    for a,stereo,freq in [(50.724,-.713,1486),(51.914,.435,1944),(53.671,.691,1310),
                          (95.18,-.73,1733),(98.76,.625,1268)]:
        for n in range(3):
            f=freq*rand(.98,1.037)
            impact(out,a+n*rand(.059,.124),[f,f*1.873,f*3.17],.247,
                   .0091*(.52**n),stereo,(2771,6173))
    for i in range(8):
        step(out,50.077+.566*i,.0083,.7-i*.161)
    acoustic(out,52.37,1.52,(1532,6230),.0017,.42,.218,.341)
    # A sheet of fine spray and individual resonances of entrained
    # air bubbles. The quieter, closer fall pits the left-hand margin.
    breeze(out,54.574,60.36,(436,2631),.00425,3)
    breeze(out,54.734,60.48,(1528,5493),.00594,7)
    for _ in range(432):
        at=rand(54.793,60.167)
        d=rand(.019,.116)
        f0=rand(470,3162)
        t=ticket(d)
        f=f0*(1.+.436*ease(t/d))
        drop=oscillator(f)+gust(t,2731,5391)*.378
        drop*=ramp(t,0,d,d*.12,d*.53)*np.exp(-2.08*t/d)
        put(out,at,drop,rand(.00131,.00713),rand(-.889,.846))
    fx=cues['kite']
    def field(name,start,multiplier,gain,pan):
        rate=fx['rate']*multiplier
        bank=np.array(fx[name])/32767.
        a=np.interp(ticket(len(bank)/rate)*rate,np.arange(len(bank)),bank)
        put(out,start,a,gain,pan)
    t=60.079
    for j in range(9):
        field('pant',t,rand(.88,1.064),.0241+.0028*j,rand(-.086,.112))
        t+=2*np.pi/11.597+rand(-.021,.013)
    field('jingle',60.623,.923,.009,-.15)
    field('jingle',62.518,1.037,.016,.084)
    field('jingle',64.309,.93,.018,.06)
    # Answer from outside the frame, from the other side of the lawn.
    field('bark',63.57,.861,.042,-.61)
    field('bark',63.799,.851,.007,.33)
    for t in [61.234,62.958,63.991,64.286]:
        acoustic(out,t,.277,(424,3812),.0027,-.207,.069,.174)


def carnival(out,cues):
    # A very distant octave of the Mares organ as the park comes into
    # sight. Carries the strains of the upcoming melody into the edit.
    for e in cues['paper']['events']:
        if e['stop']!=1:continue
        at=70+e['t']
        n=e['key']+12 if at<72.5 else e['key']+9
        f=440*2**((n-69)/12)
        for k in [1,2,3]:
            pan_tone(out,at+.009*k,f*k,.00337/k,e['held']+.12,-.419)
    for i,f in enumerate([659.26,783.99,987.77,1318.51,1567.98,1975.53,2637.02]):
        bell(out,76.421+.203*i,f,.00407*(1-i*.043),.809-.243*i,.469)
    t=ticket(5.623)
    links=np.maximum(0,np.cos(12.141*t+.019*np.sin(.99*t)))**6
    motor=.224*oscillator(82.9+.317*np.sin(4*t))+.867*gust(t,86,472)
    wheel=links*(gust(t,339,1731)+.719*oscillator(407+.896*np.cos(29*t)))
    y=(motor+.839*wheel)*ramp(t,0,t[-1],.636,.518)
    put(out,79.487,y,.00564,.46*np.sin(1.031*t+.572))
    for j in range(18):
        impact(out,79.86+j*.271+rand(-.006,.006),[176,461,732],.132,.00531,.55 if j%2 else -.437)
    # A long inhale, a little friction from the bar, and an exhale.
    show=cues['comet']
    release,caught=85+show['release'],85+show['caught']
    acoustic(out,84.937,release-84.937,(256,958),.0144,-.39,.712,.47)
    acoustic(out,85.307,.931,(882,2561),.0073,.241,.52,.326)
    impact(out,release,[481,1437,1667],.129,.0093,-.52,(582,9145))
    acoustic(out,85.87,1.19,(341,1471),.0061,-.59,.49,.621)
    acoustic(out,88.09,1.131,(156,1104),.0094,.62,.611,.411)
    for at,s in [(caught-.002,-.09),(caught+.013,.16)]:
        impact(out,at,[111,171,458,1747],.34,.0348,s,(283,5043))
        acoustic(out,at,.113,(327,2590),.0147,s,.004,.106)
    impact(out,caught+.046,[94,373,618],.453,.0134,.159)
    # Individual palms, with varied attack, pitch, width, panning and tempo.
    applause=empty(2.89)
    for i in range(83):
        pan=rand(-.933,.933)
        dt=rand(.219,.367)
        at=rand(.126,.53)
        gain=rand(.31,.936)
        while at<2.36:
            width=rand(.047,.093)
            t=ticket(width)
            peak=rand(862,1794)
            clap=gust(t,peak*.77,peak*1.633)*.613+gust(t,413,6637)*.727
            clap*=ramp(t,0,width,rand(.0007,.00241),.42*width)*np.exp(-4.311*t/width)
            put(applause,at,clap,gain,pan)
            at+=dt*rand(.947,1.116)
    applause+=.523*room(applause,1.184,.024,size=.87)
    applause*=ramp(ticket(2.89),0,2.34,.349,1.18)[:,None]
    put(out,caught,applause,.00976/rms(applause))
    for i in range(3):
        t0=90.413+1.32*i
        t=ticket(.783)
        f=341-.87*i-36*np.sin(4.269*t)+7*np.sin(131*t)
        y=oscillator(f)+.36*oscillator(f*2.816)+.676*gust(t,261,1167)
        y*=ramp(t,0,t[-1],.11,.47)*(.77+.096*np.sin(133*t))
        put(out,t0,y,.00394,.362*(-1)**i)
        impact(out,t0+.237,[202,612],.39,.00638,.43)


def call(out,start,shape,pan,level):
    dt=shape[-1][0]
    t=ticket(dt)
    f=np.interp(t,*np.array(shape).T)
    f*=1.+.0081*np.sin(17*t)+.0172*np.sin(4.91*t)+.0008*gust(t,5,19)
    phase=np.cumsum(f)*TAU/RATE
    texture=.89+.092*np.sin(2.31*t)+.21*np.sin(8.451*t)+.143*np.cos(21.737*t)
    y=np.sin(phase)+.314*np.sin(phase*2.+.61)+.089*np.sin(phase*3.+.11)
    y+=.318*np.sin(phase*.498)+.073*np.sin(phase*6.02+.217)
    y+=.091*gust(t,179,413)+.052*gust(t,361,1490)
    y*=ramp(t,0,dt,.62,min(.819,dt*.41))*texture
    lr=np.linspace(pan[0],pan[1],len(t))
    put(out,start,y,level,lr)
    put(out,start+.267,y,level*.216,-lr)
    put(out,start+.563,y,level*.164,lr*.571)


def crossing(out):
    # The two singers bend onto pitches passed between the sections of
    # the orchestra. These are synthetic voices, not field recordings.
    whales=empty(13.97)
    call(whales,.16,[(0,79),(.54,98),(.931,111),(1.355,141),(1.819,146.8),
                     (2.265,147.5),(2.968,155.49),(3.410,151),(4.351,116)],
         (-.629,.394),.0187)
    call(whales,3.498,[(0,97),(1.266,116.54),(1.919,139.41),(2.429,158.14)],
         (-.31,.74),.0086)
    call(whales,5.154,[(0,175),(.373,233.1),(.78,308.74),(1.28,315.6),
                       (1.93,279.4),(2.4,281.3),(3.28,293.67),(4.083,225)],
         (.616,-.491),.0147)
    call(whales,8.394,[(0,226),(.628,294.1),(1.716,196)],
         (-.311,.057),.0063)
    put(out,109.671,whales+.59*room(whales,5.97,.076,2791,2.197))
    for j in range(43):
        # Overhead position lights. Sparse motors beneath the chords.
        start=rand(101.3,117.78)
        length=rand(.56,3.457)
        pan=rand(-.86,.86)
        f=rand(239,253)
        pan_tone(out,start,f,rand(.00034,.00116),length,pan,-.062)
        pan_tone(out,start,f*2.01,.000221,length,pan,-.064)


def landscape(cues):
    out=empty(cues['duration'])
    meadows(out)
    machines(out,cues)
    station(out,cues)
    town(out,cues)
    carnival(out,cues)
    crossing(out)
    print('Foley',rms(out), 'peak',np.amax(abs(out)),flush=True)
    return out+.117*room(out,1.611,.026,5314,1.067)
