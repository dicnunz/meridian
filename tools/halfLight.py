"""The Hours Between. For bell, piano, harp, winds and chamber orchestra.

The first strain of One Bell winds through the town. A journey of
fifty bars, with little windows onto the three musicians' stages.
The pulse is 96, except for the organ's four bars at 144 in three.
"""
import numpy as np
from performance import Ensemble, RATE, TAU, empty, hz, put, ramp, ticket, room, rms
from solos import excerpts

BEAT = 60/96
BAR = 4*BEAT
SPAN = 2*BAR
DURATION = 125
# Foot, second, tenor, alto and colour. The sustained parts cross over
# on purpose as the contour is passed from one desk to another.
G =   (31,43,50,59,69)
G6 =  (31,43,52,59,62)
D_F = (30,45,50,57,62)
D =   (38,45,54,57,64)
Ds =  (38,45,55,60,64)
D7 =  (38,45,54,60,69)
Em =  (28,47,52,55,62)
E7_G =(32,47,52,56,62)
C =   (36,43,52,59,67)
C_E = (28,43,52,60,67)
C6 =  (36,43,52,57,67)
G_B = (35,43,50,55,62)
Bm =  (35,47,50,57,66)
Bm_F =(30,47,50,59,66)
B7 =  (35,47,51,57,66)
B7_F =(30,47,51,57,63)
Am =  (33,45,52,60,67)
A_C = (37,45,52,57,61)
Fmaj =(29,41,48,57,64)
Bb =  (34,41,50,57,65)
F_A = (33,41,48,55,62)
Gm =  (31,43,50,58,65)
Eb =  (27,43,51,58,62)
Ebm = (30,46,51,58,63)
bars = [
    G,D_F, Em,C, G_B,Bm, Am,Ds, Em,A_C, C,D_F, G6,Bm_F, G,D_F, # 00. First light
    Bm,Em, C,Am, D7,G6, D_F,C_E, C,D_F, Em,D_F, G,B7_F,         # 40. One Bell
    Em,C6, G,D7, Bm,B7, Em,E7_G, Fmaj,Em,                        # 75. The midway
    C,D, Bb,F_A, Gm,Eb, Ebm,D, G6,G6                             # 100. Victory Lawn
]
dynamics = [.53,.55,.62,.78,.94,.97,.55,.51,.44,.63,.64,.56,.51,.96,.95,
            .74,.64,.71,.73,.59,.48,.74,1.,1.08,.55]
assert BAR*len(bars)==SPAN*len(dynamics)==DURATION


def pipes(bus,start,span,n,v,pan,heavy=False,slow=1.):
    """An almost closed organ pipe. The pressure takes a while to
    build and the two ranks drift through a slow interference pattern."""
    t=ticket(span)
    env=ramp(t,0,span,min(.34*span,.79*slow),min(.43*span,1.24*slow))
    base=TAU*t*hz(n)
    y=np.zeros_like(t)
    for j,(k,a) in enumerate([(1.,1.),(2.,.167),(3.003,.153),(5.002,.061),(7.01,.014)]):
        gain=a*(1+.071*np.sin(1.6*t+2.7*j))*env
        phase=base*k+.091*np.sin(5*t+j)*k
        y+=(np.sin(phase)+.47*np.sin(phase+1.52*t*k**.7+.38))*gain
    if heavy:
        y+=(.285*np.sin(base*.5+.2)+.14*np.sin(base*1.498+.628))*env
    put(bus,start,y,v,pan)


def glass(bus,start,n,v,pan=0.,hard=False,length=3.48):
    """Felt mallet on a wine glass. An inharmonic mode at 2.69 times the
    rim frequency dies quickly, leaving a gently beating pair of partials."""
    t=ticket(length)
    f=hz(n)
    strike=.26 if hard else .086
    y=np.zeros_like(t)
    for ratio,level,slope in [(1.,1.,1.),(1.0025,.39,1.19),(2.687,strike,4.87),
                              (4.941,.47*strike,11.9),(6.936,.22*strike,19.1)]:
        if ratio*f<16200:
            y+=level*np.sin(TAU*f*t*ratio)*np.exp(-t*slope*(.986 if hard else .743))
    y*=ramp(t,0,length,.007 if hard else .038,min(.433,length*.27))
    put(bus,start,y,v,pan)
    put(bus,start+.75*BEAT,y,v*.208,-pan*.73)
    if not hard:
        put(bus,start+1.5*BEAT,y,v*.078,pan*.8)


def pluck(bus,start,n,v,pan):
    t=ticket(.911)
    phase=hz(n)*TAU*t
    kick=.144*np.sin(phase*2)*np.exp(-t*21.66)
    y=np.sin(phase+kick)+.36*np.sin(phase*2.005+.12)+.147*np.sin(phase*3.04)
    y*=ramp(t,0,t[-1],.009,.31)*np.exp(-t*7.89)
    put(bus,start,y,v,pan)


def bed(p,bus):
    """Large phrases. Cross the edit in the long notes, leave space
    around the piano, midway, trapeze and quartet."""
    big = {6,7,8,9,10,11,26,27,28,29,36,42,43,44,45,46,47}
    pulses = {4,5,6,7,8,9,10,11,18,19,20,21,24,25,26,27,28,29,30,31,36,37,
              42,43,44,45,46,47}
    rng=np.random.default_rng(12615)
    for i,(a,b,c,d,e) in enumerate(bars):
        v=dynamics[i//2]
        t=BAR*i
        thick=i in big
        if i in (16,17,32,33,38,39,49):
            continue
        if i in (34,35):
            pipes(bus,t-.27,3.22,a,.034 if i==34 else .018,0)
            continue
        if i not in (15,18,19,24,25,31):
            power=.043 if thick else .032
            pipes(bus,t-.618,3.906,a,v*power,0,heavy=i in (8,26,44,45,47))
        if i in big or i in (0,2,3,12,14,22,23,30,40,41,48):
            pipes(bus,t-.45,3.82,c,v*.0108,.49)
            pipes(bus,t-.28,3.77,d,v*.0096,-.57)
        if i in (1,4,10,15,18,22,24,25,31,48) or thick or i in (36,37,40,41):
            key='felt' if i in (1,4,15,22,48) else 'piano'
            p.play(key,t,2.59,a+12 if a<35 else a,.019*v)
        if i in (0,1,3,6,7,10,11,12,15,20,21,23,25,28,29,30,31,36,37,41,42,43,46,47):
            # An upward sweep across the beats or a slow, partial answer.
            notes=[b,c,d,e,c+12] if i%3 else [c,b+12,e,d,c+12]
            spacing=[.04,.493,1.02,1.53,3.07] if thick else [.01,.723,1.52,2.51,3.53]
            for j,(off,n) in enumerate(zip(spacing,notes)):
                if not thick and j in (3,4) and i%2: continue
                p.play('harp',t+BEAT*off+rng.uniform(-.016,.019),1.47,n,
                       v*[.011,.009,.008,.007,.006][j])
        if i in (2,3,11,14,20,21,22,23,30,32,37,40) or thick:
            p.play('bow',t,2.35,a+12 if a<36 else a,(.028 if thick else .024)*v,
                   shape=[.83,.91,1.,.75] if i%2==0 else [.53,.74,.98,.9,.67])
        if thick or i in (3,5,12,14,20,21,22,30,40,41):
            p.play('viola',t-.028,2.33,c,.019*v,shape=[.48,.83,.96,1.,.73])
        if thick:
            p.play('violin',t+.051,2.29,d,.019*v,pan=-.52,
                   shape=[.71,.79,1.,.98,.81] if i%2==0 else [.82,.97,.79,.64])
            if i not in (6,7,9,29,43):
                p.play('violin',t+.069,2.21,e,.013*v,pan=-.13)
            if i in (8,9,10,11,26,27,28,36,44,45,46,47):
                p.play('horn',t-.087,2.4,b,.022*v,shape=[.48,.71,1.,.88,.74])
        if i in pulses:
            # Three plus three plus two. Reassign the cross accents each
            # alternate bar and let the film's footsteps supply the gaps.
            lower=[(0.,b),(1.5,c),(3.,b)] if i%2==0 else [(0.,b),(1.,a+12),(2.49,c),(3.5,b)]
            small=i in (18,19,20,21,24,25,30,31,37)
            for j,(off,n) in enumerate(lower):
                if i==25 and j>0: break
                gain=[.015,.008,.011,.008][j]*(.82 if small else 1.)
                p.play('cello',t+BEAT*off,.534,n,v*gain)
                if i>=26 and i not in (30,31,37):
                    pluck(bus,t+BEAT*off,a if j==0 else n,.038*v,.081*(-1)**j)
            if i not in (4,5,6,11,20,24,25,31,37,42,43):
                notes=[d,b+12,c+12,e,c+12,d,e,b+12]
                level=[.009,.004,.005,.008,.004,.004,.008,.004]
                for j,n in enumerate(notes):
                    if j in (0,5) and i%2:continue
                    p.play('string',t+.5*j*BEAT,.41,n,level[j]*v)
        if i in (6,8,10,20,26,28,36,42,44,46,48):
            p.play('drum',t,2.37,2 if i<26 else 4,.013*v)
        if i in (6,8,26,36,42,44,46):
            p.play('metal',t,6.63,2 if i in (6,36,42) else 1,.019*v)
        if i in (7,8,9,27,28,44,45,46,47):
            p.play('drum',t+BEAT*(2.5 if i%2 else 3),1.13,i%2,.006*v)
    p.play('metal',110,7.19,0,.0077)
    # A dry hit at the catch. This is exactly six beats and 5 ms.
    p.play('drum',88.755,2.6,3,.012)
    p.play('metal',88.755,1.961,3,.008)
    for i,pitches in [(0,[86]),(1,[81]),(3,[79]),(4,[86,83]),(6,[81]),
                      (8,[83,78]),(10,[79,86]),(14,[81]),(18,[83,88]),
                      (22,[81,86]),(24,[79,86]),(26,[86,83]),(28,[86,83]),
                      (36,[83,78]),(48,[81])]:
        for j,n in enumerate(pitches):
            glass(bus,BAR*i+BEAT*(.72+j*1.761),n,.0069*dynamics[i//2],
                  .67*(-1)**(i//2+j),hard=i in (4,14,18,24))


def melody(p,bus,cues):
    # Offset and length in quarter notes, concert pitch, intensity.
    def line(voice,i,part,gain=1.,pan=None,shape=None):
        for q,d,n,v in part:
            p.play(voice,i*BAR+BEAT*q,d*BEAT,n,v*.001*gain,pan,shape)

    # The first strain travels from the field into the farm's front room.
    bell=[(.01,1.6,71,28),(1.51,.64,69,17),(2.,1.43,67,23),(3.,1.2,62,15),
          (4.,2.63,69,24),(6.01,1.1,62,19),(7.,.67,69,15),(7.49,.71,71,16)]
    line('felt',0,[(q+.438,d,n,v) for q,d,n,v in bell[:6]],1.08)
    line('felt',0,[(.211,2.81,43,16),(.953,1.76,50,11),(2.28,1.64,59,12),
                   (4.52,3.17,54,13),(6.99,1.27,66,15),(7.52,.62,67,17)])
    line('violin',0,[(1.513,2.679,59,10),(4.017,3.424,57,13)])
    line('felt',2,[(0,1.91,71,23),(.064,2.38,52,17),(.516,1.4,59,12),
                   (1.53,.96,74,21),(2.03,1.85,76,24),(3.48,.78,74,16),
                   (4.,2.34,71,21),(5.526,1.96,67,15),(7.01,.92,62,16)])
    line('flute',2,[(.931,1.118,79,9),(2.01,1.49,78,11),
                    (3.51,.78,74,8),(4.02,3.64,76,13)])
    # The pump, mill and viaduct share a little six-note engine.
    for i,notes in [(4,[55,62,59,67,62,71]),(5,[54,62,59,66,62,69]),
                    (6,[52,60,57,67,64,72]),(7,[55,62,60,69,66,74])]:
        for j,n in enumerate(notes):
            k=[.03,.54,1.,1.52,2.52,3.03][j]
            line('felt' if i<6 else 'piano',i,
                 [(k,1.31,n,[17,12,11,15,11,14][j])])
            if j%2==1:
                pluck(bus,i*BAR+BEAT*k+.013,n-12,.013,(-1)**(j//2)*.28)
    line('flute',4,[(.52,1.5,74,14),(2.08,1.38,71,13),(3.518,1.95,69,12),
                    (5.51,1.477,66,9),(7.041,1.64,69,13)])
    line('viola',4,[(.09,2.61,55,14),(2.615,1.33,59,13),(4.03,1.411,57,11),
                    (5.493,2.527,54,13)])
    line('violin',6,[(0.,1.501,72,17),(1.52,.518,71,16),(2.,1.51,69,18),
                     (3.56,1.47,74,22),(5.03,.929,72,17),(6.,1.976,69,14)])
    line('horn',6,[(.042,3.622,52,12),(4.026,1.921,55,15),(6.031,1.94,54,16)])
    # A longer line over the Marigold Ring, answered by a falling horn.
    line('bright',8,[(0,1.97,71,25),(2.,.51,74,19),(2.51,1.46,76,28),
                     (4.006,2.61,81,25),(6.497,1.45,76,20),(7.93,2.511,79,27),
                     (10.495,1.478,76,23),(12.,2.86,74,25),(14.93,.95,69,12)])
    line('flute',8,[(1.52,1.89,67,13),(3.49,1.44,71,11),(5.06,2.33,69,17),
                    (7.52,2.27,67,13),(10.033,1.81,64,14),(12.02,3.51,66,13)])
    line('piano',8,[(.02,2.221,59,16),(1.52,1.36,66,18),(2.52,1.33,71,19),
                    (4.03,2.3,64,17),(5.51,1.26,69,19),(6.47,1.481,73,17),
                    (8.01,2.21,71,19),(9.49,1.41,67,16),(11.06,1.41,62,13),
                    (12.,1.97,69,20),(13.51,1.61,66,15),(15.,.98,62,10)])
    line('horn',10,[(0,2.53,59,17),(2.54,1.45,55,16),(4.03,3.71,54,19)])
    # Two coded bell strokes in the streetcar and a few distinct footsteps
    # lead to the real station piano. Its hands are visible at bar sixteen.
    line('viola',12,[(.03,1.51,59,14),(1.51,1.44,62,16),(3.,1.05,64,13),
                     (4.01,1.52,62,15),(5.54,2.49,59,11)])
    line('harp',12,[(.591,1.54,67,15),(2.058,1.81,71,12),(3.46,1.414,74,14),
                    (4.,1.83,69,16),(6.,1.41,66,11),(7.54,.57,62,9)])
    line('felt',14,bell,.92)
    line('felt',14,[(.52,1.56,50,12),(1.48,1.14,59,11),(2.51,1.344,55,11),
                    (4.52,1.33,50,16),(5.53,1.479,57,14),(6.52,.71,54,11)])

    # Carry the cadence down to table height on a sixteenth-note figure.
    line('felt',18,[(.02,1.52,67,21),(1.,1.41,64,17),(2.019,1.517,60,18),
                    (3.,1.118,67,16),(4.,1.11,69,18),(5.02,1.51,72,20),
                    (6.,1.67,76,21),(7.52,.783,74,13)])
    for i,notes in [(18,[64,67,71,72,76,74,72,71]),(19,[64,69,72,76,81,79,76,72])]:
        for j,n in enumerate(notes):
            line('harp',i,[(.513+.25*j,1.147,n,11.6 if j%4==0 else 7.7)])
            if j%2==0: glass(bus,i*BAR+(.521+.25*j)*BEAT,n+12,.006,.49,True,1.31)
    line('flute',20,[(0,1.42,72,16),(1.47,1.38,69,12),(2.95,.98,66,11),
                     (4.,1.5,71,16),(5.54,1.3,69,12),(7.011,1.66,67,14)])
    line('felt',20,[(.022,1.7,69,19),(2.051,1.33,62,16),(3.53,1.47,66,12),
                    (4.,2.41,67,21),(6.142,1.7,62,14),(7.53,.76,64,11)])
    line('harp',22,[(0,1.71,66,17),(.497,1.193,69,14),(1.514,1.77,74,18),
                    (3.029,1.227,78,12),(4.,2.217,76,17),(5.54,1.614,71,16),
                    (6.513,1.507,67,13),(7.494,1.08,64,9)])
    line('flute',22,[(.619,1.72,81,10),(2.608,1.332,78,10),(4.,3.072,79,12)])
    line('violin',22,[(0,2.019,57,9),(2.07,1.93,62,10),(4.,3.51,60,10)])
    # Kite. Hesitate, tilt the head, answer the bells.
    line('string',24,[(.037,.58,60,13),(.559,.56,64,7),(1.036,.5,67,11),
                      (2.071,.62,71,12),(2.528,.39,69,8),(3.05,.69,67,13),
                      (4.1,.54,62,14),(4.571,.49,66,8),(5.13,.52,69,11),
                      (6.997,.5,62,9),(7.515,.51,66,11)])
    line('felt',24,[(0,1.37,64,19),(1.529,1.57,67,14),(3.529,1.49,62,13),
                    (4.,1.979,66,19),(6.03,1.47,69,16),(7.457,.79,71,13)])
    line('flute',24,[(2.171,1.386,76,8),(4.172,1.129,74,11),(5.515,.931,69,10)])
    # Up the long face of Dawn House and south-west to the fair.
    line('bright',26,[(.041,1.55,74,24),(1.531,.59,71,16),(2.,1.871,79,28),
                      (3.97,2.84,78,28),(6.81,1.21,74,21),(8.,1.99,76,22),
                      (10.033,1.9,74,19),(12.,2.46,75,22),(14.54,1.42,71,19)])
    line('piano',26,[(.017,1.838,67,24),(1.52,1.61,71,21),(2.523,1.665,74,18),
                     (4.037,1.97,69,22),(5.493,1.673,66,18),(7.,.917,62,16),
                     (8.,1.907,71,26),(9.53,1.067,69,16),(10.02,1.79,67,18),
                     (11.,1.227,62,14),(12.017,2.22,69,21),(14.,1.634,66,15)])
    line('flute',28,[(0.,1.46,83,11),(1.548,.689,81,7),(2.048,1.744,79,13),
                     (4.018,1.76,78,11),(6.104,1.663,75,12)])
    for i,notes in [(30,[71,76,79,83,88,86]),(31,[69,72,76,79,81,84])]:
        for j,n in enumerate(notes):
            at=i*BAR+BEAT*(.13+j*2/3)
            glass(bus,at,n,.016 if j in (0,3,5) else .0121,
                  np.sin(2.73+at*2.71)*.62,True,2.62)
            p.play('harp',at+.074,1.04,n-12,.011)
    line('flute',30,[(.05,1.383,76,11),(1.526,.736,74,8),(2.03,1.669,71,12),
                     (4.,1.891,69,14),(6.083,1.838,67,10)])
    line('violin',31,[(0,2.02,60,13),(2.,1.728,64,12)])
    # The catcher waits. The entire melody stretches to the length of
    # the flight. Leave a breath of silence and land on the dominant.
    release=85+cues['comet']['release']
    caught=85+cues['comet']['caught']
    air=caught-release
    p.play('bow',84.96,1.16,47,.023,shape=[.43,.79,1.,.24])
    p.play('piano',85.,1.44,47,.016)
    p.play('piano',85.056,1.32,59,.020)
    p.play('violin',release-.112,air-.24,66,.014,shape=[.42,1.,.89,.74,.11])
    glass(bus,release,78,.026,-.41,length=2.53)
    glass(bus,87.5,83,.014,.38,length=1.24)
    p.play('horn',caught,1.141,51,.019,shape=[1.,.98,.87,.67])
    p.play('cello',caught,.731,47,.023)
    p.play('harp',caught+.032,1.311,59,.021)
    line('bright',36,[(.04,1.86,76,24),(2.,1.474,71,19),(3.51,1.51,69,16),
                      (5.01,1.52,68,18),(6.53,1.43,71,13)])
    line('felt',36,[(.02,1.74,64,19),(1.51,1.622,67,18),(3.,1.369,62,13),
                    (4.01,1.46,64,18),(5.56,1.74,59,14),(6.86,.73,62,12)])
    # The player at the pavilion tips his hat and the sky answers
    # the last note on the vibraphone in the same octave.
    glass(bus,100.,76,.029,-.24,length=4.98)
    glass(bus,101.546,71,.018,.43,length=3.106)
    line('harp',40,[(.45,1.66,52,14),(1.04,2.02,59,12),(1.55,1.41,62,13),
                    (2.18,1.68,67,12),(3.54,1.534,71,16),(4.,2.272,69,21),
                    (6.028,1.57,66,16),(7.521,.811,64,9)])
    line('violin',40,[(0,3.87,59,12),(4.,3.76,57,14)])
    # The first four lead notes are the same pitches played at the sky
    # organ. The jellyfish carry the wave down into B flat.
    sky=cues['sky']
    for e in sky['lead'][:4]:
        at=102.5+e['t']/sky['beat']*BEAT
        glass(bus,at,sky['notes'][e['key']]+12,e['weight']*.0124,.428)
    for i,notes in [(42,[50,53,57,62,65,69,72,74]),(43,[48,53,55,60,62,67,69,72])]:
        for j,n in enumerate(notes):
            at=i*BAR+BEAT*(.5*j+.031)
            v=.015 if j in (0,3,6) else .0105
            p.play('harp',at,1.445,n,v,.19+.269*np.sin(1.84*at))
            glass(bus,at+.078,n+12,.53*v,-.584*np.sin(at*1.19),length=2.76)
    line('flute',42,[(.072,1.821,74,14),(2.,1.673,72,12),
                     (4.,2.023,69,16),(6.,1.73,67,13)])
    line('bright',42,[(.14,2.48,65,14),(2.62,1.416,69,18),
                      (4.,2.487,72,17),(6.51,1.41,74,21)])
    # Two great animals. Let the borrowed E flat minor linger until
    # the D in the bass, and give the last four bars back to the farm.
    line('bright',44,[(0.,1.495,82,29),(1.51,.74,81,19),(2.,1.461,79,24),
                      (3.,1.06,74,15),(4.,2.46,82,26),(6.502,1.53,79,18),
                      (8.,2.871,78,28),(10.509,1.46,75,23),(12.,1.579,76,24),
                      (13.51,1.467,74,22),(15.,1.38,69,20)])
    line('horn',44,[(.044,2.483,58,21),(2.53,1.553,55,19),(4.,2.503,58,23),
                    (6.55,1.381,62,17),(8.,3.8,63,18),(12.,3.733,62,22)])
    line('piano',44,[(0.,2.33,62,21),(1.518,1.67,67,21),(3.,1.017,69,13),
                     (4.01,2.212,70,19),(5.54,1.653,67,16),(6.53,1.71,62,14),
                     (8.,2.014,66,21),(9.521,1.51,63,16),(10.51,1.49,58,17),
                     (12.02,1.98,64,24),(13.53,1.77,62,24),(15.,1.21,57,16)])
    line('flute',46,[(.031,2.49,70,14),(2.537,1.322,66,16),(4.,2.05,69,14)])
    # Three notes and a slow spread of the left hand. Let the pedal go.
    line('felt',48,[(.02,2.586,71,26),(.054,3.804,43,19),(.139,3.56,50,15),
                    (.22,3.65,59,12),(1.578,1.197,69,19),(2.448,4.29,67,24),
                    (2.546,4.263,52,15),(2.645,4.013,62,13)])
    line('viola',48,[(0,4.319,52,13)])
    line('violin',48,[(0,3.648,59,13)])
    glass(bus,121.664,79,.008,-.511)


def piece(cues):
    band=Ensemble(DURATION)
    air=empty(DURATION)
    bed(band,air)
    melody(band,air,cues)
    recital=empty(DURATION)
    excerpts(recital,cues)
    return band.finish(), air+room(air,5.89,size=1.86)*.239,recital
