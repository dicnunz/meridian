"""Fragments of the music played by the people on screen.

These takes are performed from game data in tools/cues.js. Instrument
assignments, pitches, lifted dampers, shutters on the organ, hits on
the jazz kit and spatial positions follow the same cues as the action.
"""
from functools import lru_cache
from subprocess import check_output
import numpy as np
from performance import RATE, TAU, empty, ticket, ease, ramp, hz, put, rms, room, band


@lru_cache(maxsize=2)
def bank(name):
    b = check_output(['ffmpeg','-loglevel','error','-i','assets/'+name+'.mp3',
                      '-ar',str(RATE),'-ac','1','-f','f32le','-'])
    return np.frombuffer(b, '<f4').reshape(-1,4*RATE)


def sample(dest, at, data, ratio, hold, decay, gain, pan):
    """Resample only the audible region. A short safety fade precedes
    the bank boundary on very long notes."""
    release = min(3.972/ratio, hold+decay*6)
    t = ticket(release)
    v = np.interp(t*ratio*RATE, np.arange(len(data)), data)
    v *= np.exp(-np.maximum(0,t-hold)/decay)*ease((release-t)/.009)
    put(dest,at,v,gain,pan)


def hall(book):
    out = empty(7)
    upright = bank('harp')
    assert len(upright)==19
    for e in book:
        f = e['midi']
        i = max(0,min(18,round((f-33)/3)))
        rate = 2**((f-33-3*i)/12)
        gain = (.401 if e['hand'] else .348)*e['v']
        # Close perspective from the aisle, looking past the right wrist.
        sample(out,.1+e['t'],upright[i],rate,min(3.41,e['span']+.111),
               .152,gain,.184-.009*(f-60))
    out = band(out,31,12210)
    return out + .301*room(out,3.81,.041,size=1.69)


def stage(song):
    out = empty(7)
    keys = bank('turntable')
    assert len(keys)==len(song['instruments'])
    for e in song['events']:
        k = e['sample']
        pitch = e['key'] + .01*e['detune'] - song['instruments'][k]
        rate = 2**(pitch/12)
        sample(out,.1+e['t'],keys[k],rate,min(3.694/rate,e['hold']),
               song['decay'][k],e['gain'],e['pan'])
    reflected = out.copy()
    for delay,pan,cut,gain in [(.047,-.435,5354,.132),(.137,.551,3224,.065)]:
        put(reflected,delay,band(out,0,cut,order=2),gain,pan)
    return reflected + .168*room(reflected,1.93,.03,size=.62)


def carousel(paper):
    out = empty(7)
    for e in paper['events']:
        stop = e['stop']
        t0 = e['t']
        held = e['held']
        a,r = (.025,.050) if stop==2 else (.011,.034)
        t = ticket(held+r*3.5)
        f = hz(e['key']+.01*e['detune'])
        slope = np.sin(t0*3.784)*.00227
        df = np.interp(t,[0,a+.027,held],[.982,1.,1.+slope])
        phase = TAU/RATE*f*np.cumsum(df)
        v = sum(vol*np.sin(h*phase) for h,vol in enumerate(paper['stops'][stop])
                if h>0 and h*f<17700)
        tremor = .868+.091*np.sin(t0*3.71)+.047*np.cos(9.14*t0)
        env = np.interp(t,[0,a,held],[0.,1.,.863])*np.exp(-2.4*np.maximum(0,t-held)/r)
        put(out,.1+t0,v*env,tremor*e['gain'],e['pan']*.644)
    # Rotate past the organ. Keep the low pipes central.
    t = ticket(7)
    both = out.mean(axis=1)
    rot = .56*np.sin(t*1.043-.77)
    for side in [0,1]:
        out[:,side] *= np.sqrt(1.+(2*side-1)*rot)*.881
        out[:,side] += .263*band(both,0,219)
    reflected = .192*room(out,1.64,.028,size=.53)
    return band(out,18,7950)+reflected


def excerpts(target, cues):
    for k,score,t0,render,volume in [
        ('One Bell','oneBell',40.,hall,.0319),
        ('Flying Mares','paper',80.,carousel,.0348),
        ('Basin Window','basin',95.,stage,.0426)
    ]:
        source = render(cues[score])
        level = rms(source[round(.1*RATE):round(5.1*RATE)])
        assert level > 1.e-4
        print(k,len(cues[score] if score=='oneBell' else cues[score]['events']),
              'events. Raw level',level,'gain',volume/level,flush=True)
        put(target,t0-.1,source,volume/level)
