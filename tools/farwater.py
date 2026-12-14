"""Far Water. A 36 second score for the flight over the cylinder.

Run after chamber.py and overflight.js. Air speed and direction come from
the recorded camera path. Only the score and effects are produced here.
"""
from pathlib import Path
import json
import sys
import numpy as np
from scipy.io import wavfile
from performance import Ensemble, RATE, TAU, empty, gust, put, ramp, rms, ticket, hz
from acre import horizon, glint
from place import acoustic, chirp
import score

SPAN = 36
BEAT = .75
# Roots and upper voices. The piano reaches across an octave on the ascent.
# At the bend the flute picks up the figure and turns it back down.
CHORDS = [
    (33, 45, 52, 61, 71),  # A add 9
    (32, 44, 52, 59, 68),  # E / G#
    (30, 42, 52, 57, 68),  # F# minor 9
    (26, 45, 54, 61, 64),  # D major 9
    (35, 42, 50, 57, 64),  # B minor 11
    (28, 47, 52, 57, 66),  # E suspended
    (30, 42, 52, 61, 69),  # F# minor 7
    (37, 44, 52, 59, 68),  # C# minor 7
    (26, 45, 54, 61, 64),
    (28, 47, 52, 59, 68),
    (33, 45, 54, 61, 64),
    (33, 45, 52, 61, 69),
]
LEVELS = [.36, .46, .57, .77, .78, .90, 1., .85, .71, .60, .49, .30]


def perform():
    ensemble = Ensemble()
    ensemble.bus = empty(SPAN)
    strike = ensemble.play
    silk = empty(SPAN)
    for i, (a, b, c, d, e) in enumerate(CHORDS):
        s = i * 3
        v = LEVELS[i]
        if i < 11:
            for key, gain, pan in [(a, .043, 0), (c, .012, -.38), (e, .006, .44)]:
                horizon(silk, s-.72, 4.81, key, gain*v, pan)
        if i < 10:
            strike('bow', s+.03, 2.89, a+12 if a < 36 else a, .033*v)
            strike('viola', s, 2.84, c, .021*v)
        if 2 <= i < 10:
            strike('violin', s-.05, 2.86, d, .017*v, shape=[.5, .74, .85, 1., .79])
        if i in (3, 5, 6, 8):
            strike('horn', s+.08, 2.8, b, .012*v)
        if i in (2, 4, 6, 8):
            strike('drum', s, 2.2, 0, .012*v)
        if i == 11:
            break
        strike('felt', s+.09, 3.42, b, .023*v)
        # Harp harmonics change hands between the two halves.
        pulse = [c, d, e, d+12] if i < 6 else [d+12, e, d, c]
        if 2 <= i <= 9:
            for n, key in enumerate(pulse):
                strike('harp', s+BEAT*(.49+n), 1.93, key,
                       v*(.011 if n % 2 else .009), .47-.11*n)
        if i in (3, 6, 8, 10):
            glint(silk, s+.18, d+12, v*.012, -.44)
    for key, s, dur, gain in [
        (64, .65, 2.2, .017), (69, 2.12, 1.55, .013), (71, 3.49, 1.91, .015),
        (68, 5.31, 1.74, .012), (69, 6.1, 3.1, .021), (73, 8.37, 1.44, .014),
        (76, 9.16, 3.0, .022), (73, 11.36, 1.67, .016), (71, 12.12, 2.33, .016),
        (69, 13.61, 1.92, .014), (66, 15.08, 2.04, .017), (71, 16.6, 1.92, .016),
        (73, 18.13, 3.11, .017), (69, 20.37, 1.27, .014), (68, 21.12, 3.03, .015),
        (71, 23.34, 1.7, .014), (69, 24.12, 3.19, .016), (66, 26.35, 1.49, .014),
        (64, 27.11, 2.62, .016), (59, 29.31, 1.8, .013), (61, 30.14, 3.6, .018),
        (64, 31.65, 3.1, .011), (57, 33.05, 2.8, .011)
    ]:
        strike('felt' if s < 6 or s > 23 else 'piano', s, dur, key, gain, -.08)
    for i, key in enumerate([76, 73, 71, 69, 68, 64]):
        strike('flute', 18.13+i*1.5, 1.45, key, .012*(1-i*.08), .12)
    return ensemble.finish()+silk


def air(track):
    track = track['frames']
    time = ticket(SPAN)
    out = empty(SPAN)
    keys = np.array([v['t'] for v in track])
    travel = np.array([v['distance'] for v in track])
    bend = np.interp(time, keys, [v['a'] for v in track])
    speed = np.diff(travel)/np.diff(keys)
    motion = np.sqrt(np.interp(time, keys[1:], speed)/np.max(speed))
    # Slow wind turbulence in the cabin and directional air during the turn.
    put(out, 0, gust(time, 34, 109)*(.17+.83*motion), .0094)
    for sign in (-1, 1):
        swish = gust(time, 145, 1450)*(.8+np.sin(2.7*time+.51*sign)*.14)
        put(out, 0, swish*(.18+.82*motion), .0039, .76*sign)
    arc = np.sin(bend)
    phase = TAU/RATE*np.cumsum(hz(40)*(1+.002*np.sin(.9*time)))
    put(out, 0, (.9*np.sin(phase)+.35*np.sin(2*phase+.55))*arc, .018, -.72*np.cos(bend))
    for n in range(2):
        acoustic(out, -.05, 4.54, (270, 2500), .004, -.65+1.31*n, .15, 2.35)
        for j in range(4):
            acoustic(out, 30.15+j*1.47+n*.52, 2.7, (238, 4500), .003, -.7+1.4*n, .96, 1.6)
    for i, key in enumerate([2310, 2145, 2380]):
        chirp(out, .59+i*.25, .183, key, -.47, .006)
    chirp(out, 1.97, .28, 1610, .56, .004)
    return out


def main(path):
    data = json.loads((path/'track.json').read_text())
    assert data['duration'] == SPAN and len(CHORDS)*4*BEAT == SPAN
    score.SEC = SPAN
    audio = score.master(perform()+air(data), -16.9)
    assert len(audio) == SPAN*RATE and np.isfinite(audio).all() and np.max(abs(audio)) < .95
    dither = np.random.default_rng(9031).triangular(-1, 0, 1, audio.shape)
    wavfile.write(path/'Far-Water.wav', RATE, np.rint(32767*audio+dither).astype(np.int16))
    print('LUFS', round(score.loudness(audio),2), 'peak', np.max(abs(audio)), 'RMS', rms(audio))
    print('Correlation', np.corrcoef(audio.T)[0,1], 'seconds', len(audio)/RATE)
    print('Bar levels',np.round(10*np.log10(np.mean(audio.reshape(12,-1)**2,axis=1)),2))


if __name__=='__main__':
    main(Path(sys.argv[1] if len(sys.argv)>1 else 'qa/overflight'))

