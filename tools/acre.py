"""An Acre of Sky, for Meridian. Fifty bars of 4/4 across twenty-five cuts."""
import numpy as np
from performance import (Ensemble, RATE, TAU, SEC, hz, put, ramp, ticket, room, band,
                         rms, empty)

BEAT = .875
BAR = 4 * BEAT
# Bass, lower arpeggio, inner voice, upper harmony, colour.
D = (38,45,54,62,64)
DA = (33,45,54,61,64)
DF = (30,45,54,62,69)
B = (35,42,50,57,66)
BN = (35,47,54,62,69)
G = (31,43,50,59,69)
G6 = (31,43,52,59,62)
GM = (31,43,50,59,66)
E = (28,40,50,55,64)
EN = (28,47,52,55,66)
A = (33,45,52,61,64)
AS = (33,45,52,62,64)
AC = (37,45,52,61,69)
FM = (30,42,52,57,64)
AM = (33,45,52,60,67)
C = (36,43,52,59,67)
Bb = (34,41,50,57,65)
bars = [
    D, DA, B, G, DF, AS, GM, E,       # 0.00  Ridge
    B, AC, GM, EN, AM, C, G, DF,      # 28.00  Reservoir
    D, A, BN, GM, G6, FM, DF, E,      # 56.00  Port
    AS, A, B, FM, G6, E, FM, AS,      # 84.00  Rain
    EN, GM, BN, AC, D, (38,47,52,59,68),  # 112.00  Express
    G, DF, B, A, GM, EN, Bb, (36,43,50,55,64), # 133.00  Helios
    (38,45,54,62,69), GM, D, (38,45,54,57,64),
]
# Each pair of bars breathes independently from the level of the soundscape.
levels = np.array([.58,.49,.65,.69,.86,.89,.56,.63,.84,.82,.47,.68,.86,
                   .64,.66,.76,.59,.82,.91,1.07,1.13,.75,.88,1.15,.55])
assert len(bars)*BAR == SEC and len(levels)*2 == len(bars)


def horizon(bus, start, seconds, n, v, across):
    """Slowly separating, almost pure partials beneath the acoustic instruments."""
    t = ticket(seconds)
    f = hz(n)
    env = ramp(t, 0, seconds, min(1.67, seconds*.35), min(2.1, seconds*.39))
    a = np.zeros_like(t)
    for i, (partial, level) in enumerate([(1,.82), (2,.23), (2.996,.092),
                                          (4.008,.049), (6.98,.018)]):
        phase = TAU * (f*partial*t + .023*np.sin(1.42*t+partial))
        a += np.sin(phase+i*.6) * level * (1+.19*np.sin(t*.83+i))
        a += np.sin(phase+.93*t*(1+i*.26)+.67) * level * .48
    put(bus, start, a*env, v, across)


def motion(bus, start, n, v, pan):
    t = ticket(1.32)
    hz0 = hz(n)
    ph = TAU * hz0 * t + np.exp(-t*5.7)*np.sin(TAU*t*hz0*2)*.91
    amp = (np.sin(ph)*.7 + np.sin(2*ph+.13)*.18 + np.sin(3*ph+.8)*.08)
    amp *= ramp(t, 0, t[-1], .009, .55) * np.exp(-t*5.6)
    put(bus, start, amp, v, pan)
    put(bus, start+BEAT*.75, amp, v*.27, -.75*pan)


def glint(bus, start, n, v, pan):
    t = ticket(5.2)
    f = hz(n)
    a = sum(np.sin(TAU*t*f*k+.2)*vol*np.exp(-t*.68*k**.68)
            for k,vol in [(1,1),(2.008,.266),(3.011,.112),(4.96,.048)])
    a *= ramp(t, 0, t[-1], .039, .52)
    for j in range(4):
        put(bus, start+BEAT*j*.75, a, v*.44**j, pan*(-1)**j)


def piece():
    p = Ensemble()
    electronics = empty()
    rng = np.random.default_rng(256658)
    # Bass motion and the chamber section. When the bow crosses a bar line the
    # dynamic envelope continues, rather than starting over at the next cut.
    for i,h in enumerate(bars):
        start = i * BAR
        a,b,c,d,e = h
        v = levels[i//2]
        up = i in [8,10,16,18,24,34,36,38,40,44,46]
        wide = 33 <= i < 48
        felt = i<8 or 20<=i<24 or i>47
        duration = BAR * (.96 if i < 48 else .79)
        if i < 49:
            horizon(electronics,start-.92,5.84,a,v*(.054 if wide else .041),0)
            if i not in (20,21,26,27,28,29):
                horizon(electronics,start-.51,5.1,c,v*.012,-.43)
                horizon(electronics,start-.52,5.64,e,v*.009,.48)
        if i % 2 == 0 or up or i in (5,11,19,23,25,33,37,41,45):
            p.play("felt" if felt else "piano",start,duration,a+12 if a<32 else a,.027*v)
        if i not in (2,3,6,13,20,21,26,27,28,29,49):
            p.play("bow",start,duration,a+12 if a<36 else a,.036*v,
                   shape=[.84,.97,1.,.77,.65] if up else [.62,.74,.94,1.,.78])
        if (4<=i<20 or 22<=i<26 or 30<=i<=47):
            p.play("viola",start-.023,duration,c,.022*v, shape=[.59,.97,1.,.82])
        if i in range(8,12) or i in range(16,20) or 33<=i<=47:
            p.play("violin",start+.022,duration,d,.023*v)
            if i>=36 or up:
                p.play("bright" if wide else "violin",start+.069,duration*.96,e,
                       .018*v, pan=-.13)
        if i in [8,10,18,24,35,36,38,40,41,44,45,46,47]:
            p.play("horn",start-.08,duration,b,.023*v,shape=[.37,.7,1,.86,.6])
        if i in [0,4,6,9,11,12,13,14,15,17,20,21,23,25,32,43,48]:
            notes = [b,c,d,e] if i%3 else [c,d,e,d]
            spacing = [0,.44,.95,1.48] if up or i in (11,12,13) else [.02,.73,1.49,2.5]
            for k,n in enumerate(notes):
                p.play("harp", start+BEAT*spacing[k]+rng.uniform(-.017,.021),
                       1.91,n,v*[.012,.012,.009,.007][k])
        if up:
            p.play("drum",start,3.14,2 if i<38 else 4,.017*v)
            if i>=36 or i in [8,16,24]:
                p.play("metal",start,6.3,1 if i>=38 else 2,.026*v)
        if i==44:
            p.play("metal",start,7.86,0,.009)


    # Rhythmic figures move from the bicycle chain to tyre noise, drain to a
    # muffled cabin heartbeat, then grow into the bowing across the axis.
    for i in [*range(14,20),*range(22,32),*range(34,43),45,46,47]:
        start = i * BAR
        a,b,c,d,e = bars[i]
        v = levels[i//2]
        if 26<=i<32:
            horizon(electronics,start-.47,BAR+.93,b,.015,.21)
        if 26<=i<32 or i in (34,35,36,37):
            for step, n in enumerate([a,b,b+12,c,a+12,b,d,c]):
                hit = [.078,.047,.031,.066,.038,.029,.061,.027][step]
                motion(electronics,start+step*BEAT*.5,n,v*hit,.17*np.sin(step*.91))
            for off in ([0,1.5,3] if i%2==0 else [0,2,2.75]):
                p.play("drum",start+BEAT*off,1.12,0,.008*v)
        if i not in (26,27,28,29):
            for j,(step,n) in enumerate([(0,b),(1.5,c),(2,b),(3,a+12)]):
                if i in (14,15,22,23,30,31,36,37,42,45,47) and j==2:
                    continue
                hit = [.023,.012,.015,.016][j]
                p.play("cello",start+step*BEAT-.013,.78,n,hit*v)
        if i in (16,17,18,24,25,34,35,36,38,39,40,41,46):
            notes = [c+12, d, b+12, e, d, c+12, b+12, d]
            for j, n in enumerate(notes):
                if j in (0,6) and i%4==1:
                    continue
                amp = [.011,.005,.003,.009,.005,.004,.008,.004][j]
                p.play("string",start+BEAT*j*.5,.55,n,amp*v)
            if i%4==0:
                p.play("drum",start+BEAT*3,.74,1,.008*v)

    # Hand-voiced melodies. Each event gives offset and length in beats,
    # concert pitch and dynamics. The rain transforms the theme into half time.
    def line(voice, bar, notes, gain=1, pan=None):
        for beat, length, note, dyn in notes:
            p.play(voice, bar*BAR+beat*BEAT, BEAT*length, note, dyn*.001*gain, pan)

    theme = [(0,1.5,69,28),(1.5,2.4,74,22),(3.5,1.2,71,17),
             (4.5,1.9,66,20),(6.07,2.2,64,16)]
    line("felt",0,[(b+.79,d,n,g) for b,d,n,g in theme],.88)
    line("felt",2,[(1.52,1.41,62,23),(3.03,1.52,69,22),(4.06,2.85,71,19),
                   (6.5,1.5,67,14),(7.22,1.4,66,13)])
    line("flute",4,[(0,1.51,69,16),(1.52,1.47,74,15),(3,.87,71,12),
                   (4.02,1.39,69,13),(5.6,2.4,64,11)],.74)
    line("felt",4,[(.44,1.5,54,21),(2.5,2.13,62,20),(4,1.53,64,18),
                   (6.51,2.1,61,20),(7.55,1.9,57,13)],.94)
    line("violin",6,[(0,2.83,62,17),(3,2.4,59,18),(5.56,1.91,64,16)])
    line("felt",6,[(.53,1.81,67,22),(1.99,1.5,71,16),(3.06,1.47,74,19),
                   (4.06,2.8,76,23),(6.55,1.8,71,15),(7.55,1.5,69,13)])
    line("bright",8,[(0,2.49,74,25),(2.51,1.53,78,20),(4.0,2.55,76,27),
                     (6.52,1.39,69,21),(8.03,1.45,71,19),(9.5,2.33,74,25),
                     (12,1.46,71,18),(13.51,2.03,66,14)])
    line("piano",8,[(.05,3.28,59,22),(2,1.2,66,11),(3,1.2,69,16),
                    (3.97,2.1,73,17),(5.5,1.38,69,12),(6.55,1.43,64,14)])
    line("harp",10,[(1.54,1.2,74,15),(3.09,1.12,79,16),(4,1.89,78,20),
                    (5.52,2.14,76,16),(7.09,1.4,71,14)])
    line("flute",12,[(.51,1.48,72,11),(2.01,2.58,76,15),(4.65,1.53,74,14),
                     (6.2,1.56,71,13)],.85)
    line("felt",12,[(.13,2.22,57,19),(3.06,1.8,60,12),(4,2.31,64,18),
                    (5.49,2.2,67,15),(7.02,1.67,62,15)])
    line("viola",14,[(0,1.5,59,16),(1.54,2.29,62,20),(4.03,1.44,57,21),
                     (5.5,1.25,62,15),(6.82,1.15,64,16)],.91)
    line("piano",14,[(.43,2.1,71,16),(1.51,2.08,74,24),(3.56,1.62,71,16),
                     (5.04,1.94,69,20),(6.47,1.5,66,16),(7.51,.94,64,13)])
    line("violin",16,theme,.83)
    line("piano",16,[(.07,2.21,66,26),(2.5,1.88,69,20),(3.51,1.,71,16),
                     (4.02,2.96,73,21),(6.52,1.15,76,21),(7.51,1.1,73,16),
                     (8.01,2.34,74,31),(10.49,1.17,78,18),(11.51,2.1,79,18),
                     (13.05,1.4,74,22),(14.5,2.,71,18)])
    line("flute",18,[(.03,2.,78,14),(2.08,1.8,74,12),(4.03,2.42,71,13),
                     (6.53,.98,67,9)])
    line("felt",20,[(.79,1.7,62,20),(2.5,1.25,64,15),(3.4,1.2,66,12),
                    (4.06,1.75,69,18),(5.61,1.77,64,12),(7.18,1.6,61,15)])
    line("viola",22,[(0,1.5,62,20),(1.5,1.55,66,19),(3.01,1.55,64,16),
                     (4.58,1.27,59,17),(5.99,1.8,62,17)])
    line("harp",22,[(.01,1.7,69,15),(1.53,1.31,74,15),(3.52,1.17,69,15),
                    (4.57,1.7,67,20),(5.98,1.52,71,15),(7.56,1.35,74,12)])
    line("bright",24,[(0,2.25,76,25),(2.48,1.58,74,20),(4.03,2.44,73,22),
                      (6.5,1.41,69,19)])
    line("piano",24,[(.02,2.76,62,26),(3.1,2.4,64,18),(4,2.46,61,18),
                     (6.54,1.9,57,16)])
    line("felt",26,[(.06,2.49,57,24),(2.98,2.7,62,21),(6.52,2.16,61,17),
                    (9.09,2.22,59,16),(12.11,3.65,55,13)])
    line("viola",28,[(.14,2.33,62,11),(2.54,1.27,59,12),(4.06,3.19,55,13)])
    line("bright",30,[(.06,2.39,66,16),(2.49,1.55,69,17),(4.,2.7,71,20),
                      (6.75,1.08,69,16)])
    line("piano",30,[(.05,1.86,61,26),(1.58,2.67,64,19),(3.51,1.36,66,17),
                     (4.99,1.2,62,17),(6.2,1.93,64,20)])
    line("flute",32,[(.77,2.22,71,13),(3.02,1.12,74,13),(4.14,2.16,79,16),
                     (6.56,1.36,78,11)])
    line("felt",32,[(.59,1.44,64,19),(1.94,2.1,66,21),(4,2.47,67,18),
                    (6.5,1.9,62,16)])
    line("piano",34,[(.04,2.03,59,28),(1.52,1.63,66,23),(3.03,1.61,71,21),
                     (4.08,2.44,73,22),(6.52,1.31,69,22),(7.5,.7,71,17)])
    line("horn",34,[(.48,2.29,50,19),(3.,1.55,54,20),(4.54,2.51,57,21)])
    line("bright",36,[(.04,1.45,74,24),(1.5,2.43,78,23),(4,2.94,76,26),
                      (7,.89,71,23)])
    line("piano",36,[(.03,2.43,66,23),(2.,1.4,69,23),(3.58,1.64,74,23),
                     (4.51,1.5,71,19),(6.04,1.7,68,18),(7.44,1.12,64,17)])
    line("bright",38,[(0,1.49,71,25),(1.5,2.37,74,28),(3.97,1.55,78,27),
                      (5.51,1.32,76,24),(6.85,1.14,74,19),(8.,2.52,81,29),
                      (10.51,1.45,78,26),(12.04,2.56,76,24),(14.52,1.44,73,21)])
    line("piano",38,[(.04,1.52,67,26),(1.51,2.06,71,20),(3.55,1.16,74,19),
                     (4.51,1.43,69,22),(6.02,2.18,66,18),(7.63,1.65,69,18),
                     (8.04,2.49,74,30),(10.53,1.93,71,21),(12.04,3.38,69,20)])
    line("flute",40,[(.26,1.82,78,14),(2.08,1.91,74,15),(4.,2.57,73,13),
                     (6.59,1.27,69,11)])
    line("harp",42,[(.1,1.43,71,21),(1.54,2.4,74,25),(3.44,1.38,71,18),
                    (4.48,2.15,66,23),(6.02,2.18,64,20)])
    line("violin",42,[(.04,2.33,74,17),(2.37,1.58,71,16),(4.08,2.45,66,15),
                      (6.55,1.3,64,16)])
    line("bright",44,[(0,2.46,65,24),(2.51,1.44,69,23),(4.07,2.37,72,28),
                      (6.52,1.45,76,27),(8.04,3.81,78,27),(11.98,2.01,74,23),
                      (14.,1.74,71,18)])
    line("horn",44,[(0,3.47,53,21),(4.12,3.62,55,22),(8.05,1.48,57,23),
                    (9.57,2.45,62,23),(12,3.59,59,19)])
    line("piano",44,[(.02,1.7,58,19),(1.53,1.41,62,22),(2.49,2.01,65,19),
                     (4.03,1.95,67,24),(5.58,1.56,72,24),(7.55,.99,76,19)])
    line("piano",46,theme,1.06)
    line("felt",48,[(.06,1.63,59,21),(1.47,3.95,62,27),(1.54,3.4,54,18),
                    (1.6,3.7,69,14)])
    for i,pitches in [(0,[81,86]),(5,[76,83]),(8,[78,86]),(12,[84]),
                      (18,[81,78]),(26,[86]),(30,[81,76]),(32,[83,78,86]),
                      (36,[81]),(40,[86,90]),(42,[83,88]),(44,[77,81]),
                      (46,[81,86]),(48,[76])]:
        for k, n in enumerate(pitches):
            t = i*BAR + BEAT*(.88+1.55*k)
            if i==48:
                t += 1.65
            glint(electronics,t,n,.0052*levels[i//2]+.0018,(-1)**(i//2+k)*.64)
    return p.finish(), electronics + room(electronics, 6.8, size=2.)*.22

