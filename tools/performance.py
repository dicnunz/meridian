"""The Meridian chamber ensemble for both guided films.

Uses the fixed CC0 sample list in chamber.json. Tune the instruments, find
each bow onset and align the gestures, then mix inside a synthetic hall.
"""
from functools import lru_cache
from pathlib import Path
import json
import re
import warnings
import numpy as np
from scipy import signal
from scipy.io import wavfile
from chamber import LIBRARY, MANIFEST

RATE = 48_000
SEC = 175
TAU = np.pi * 2
RNG = np.random.default_rng(835034)


def ticket(seconds):
    return np.arange(round(RATE * seconds)) / RATE


def empty(seconds=SEC):
    return np.zeros((round(RATE * seconds), 2), dtype=np.float32)


def hz(note):
    return 440 * 2 ** ((note - 69) / 12)


def ease(x):
    return np.sin(np.clip(x, 0, 1) * np.pi * .5) ** 2


def ramp(t, start, end, rise=.12, release=.16):
    return ease((t - start) / rise) * ease((end - t) / release)


def band(data, lo, hi, rate=RATE, order=3):
    cut = [lo, hi] if lo and hi else lo or hi
    mode = "band" if lo and hi else "high" if lo else "low"
    filt = signal.butter(order, cut, fs=rate, btype=mode, output='sos')
    return signal.sosfilt(filt, data, axis=0)


def rms(x):
    return np.sqrt(np.mean(x*x) + 1e-18)


def gust(t, lo, hi, order=3):
    w = band(RNG.standard_normal(len(t)), lo, hi, order=order)
    return w / rms(w)


def balance(x, spread):
    center = (x[:, 0] + x[:, 1]) * .5
    side = x[:, 0] - center
    return np.stack((center + side * spread, center - side * spread), axis=1)


def put(out, start, data, level=1., pan=0.):
    skip, ahead = max(0, -round(start*RATE)), max(0, round(start*RATE))
    n = min(len(data) - skip, len(out) - ahead)
    if n <= 0:
        return
    if not np.isscalar(pan):
        pan = pan[skip:skip+n]
    block = data[skip:skip+n]
    for index, sign in enumerate((-1, 1)):
        channel = block if block.ndim == 1 else block[:, index]
        out[ahead:ahead+n, index] += level * np.sqrt(1. + sign*pan) * channel


def room(a, tail=3., predelay=.034, brightness=5800, size=1.):
    """Diffuse stereo response with sparse arrivals and fast treble decay."""
    rng = np.random.default_rng(427216)
    t = ticket(tail)
    out = np.zeros_like(a)
    for ear in range(2):
        center = a[:, ear] * .79 + a[:, 1-ear] * .48
        ir = np.zeros(len(t))
        for i, (mult, lp) in enumerate([(1.12, 2450), (1.67, brightness), (2.69, 14400)]):
            env = np.exp(-np.maximum(t-predelay, 0)*5.3*mult/tail)
            env *= ease((t-predelay)/(.071 * size))
            ir += band(rng.normal(size=len(t)), 126, lp, order=2) * env * (.88, .42, .18)[i]
        ir /= np.linalg.norm(ir)
        for k in [1, 1.4, 1.81, 2.16, 3.74, 5.26]:
            pos = int((predelay + k * rng.uniform(.017,.023)*size)*RATE)
            ir[pos] += rng.uniform(.16,.29)*(1-.14*k)
        out[:, ear] = signal.oaconvolve(center, ir, mode="full")[:len(a)]
    return out * (rms(a) / rms(out))


def source_pitch(key, stem):
    if key in ('drum', 'metal'):
        return None
    name, sharp, octv = re.search(r"_([A-G])(#?)(\d)_", stem).groups()
    octave = int(octv) + (key not in ('felt','piano','harp'))
    return (octave+1) * 12 + 'C_D_EF_G_A_B'.index(name) + len(sharp)


SOURCES = {k: [(f, source_pitch(k, Path(f).stem)) for f, _, _ in rows]
           for k, rows in MANIFEST["voices"].items()}


@lru_cache(maxsize=128)
def measure(key, index):
    name, nominal = SOURCES[key][index]
    with warnings.catch_warnings():
        warnings.simplefilter('ignore', wavfile.WavFileWarning)
        rate, x = wavfile.read(LIBRARY / name)
    x = x.astype(np.float64)
    if x.ndim == 1:
        x = np.column_stack((x, x))
    x = band(x, 28 if key in ('drum','bow','piano','felt','cello') else 52, None, rate)
    win = rate // 40
    power = (x[:len(x)//win*win].reshape(-1, win*2)**2).mean(1)**.5
    onset = np.argmax(power >= power.max()*.16) * win
    loud = np.convolve(power**2, np.ones(4)/4., 'valid').max()**.5
    x /= max(loud, np.max(np.abs(x))*.104)
    # Find a small tuning offset by measuring the first twelve partials
    # together. A string's loudest component is often its second harmonic.
    pitch = nominal
    if nominal is not None:
        start = onset+round(rate*.023)
        y = x[start:start+round(rate*.98)].mean(1)
        s = np.abs(np.fft.rfft(y*np.hanning(len(y)), 2*rate))
        centers = np.arange(nominal-.36, nominal+.361, .006)
        peak = hz(centers)
        bins = np.arange(len(s)) * .5
        strength = sum(np.interp(peak*h, bins, s)/h**.47 for h in range(1, 13))
        factor = .83 if key not in ('viola','violin','bright','bow') else .43
        pitch += (centers[strength.argmax()]-pitch)*factor
    return rate, x.astype(np.float32), pitch, onset


GAIN = dict(violin=1, bright=.96, bow=1.18, viola=1.04, horn=1.21,
            harp=1.34, piano=1.49, felt=1.6, flute=.96, cello=1.81,
            string=1.53, metal=.79, drum=2.4)
PAN = dict(violin=-.38, bright=-.29, bow=.32, viola=.16, horn=-.13,
           harp=.39, piano=-.07, felt=-.06, flute=.09, cello=.34,
           string=-.43, metal=.36, drum=.08)
BOWED = ('bow', 'viola', 'violin', 'bright', 'horn', 'flute')
SUSTAIN = dict(violin=.59, bright=.31, bow=.46, viola=.44, horn=.48, flute=.19)


@lru_cache(maxsize=156)
def perform(key, midi, take=0):
    if key in ('metal', 'drum'):
        idx = int(midi)
        midi = None
    else:
        choices = SOURCES[key]
        dist = [abs(note - midi) for _, note in choices]
        subset = [i for i, d in enumerate(dist) if d == min(dist)]
        idx = subset[take % len(subset)]
    f, x, pitch, onset = measure(key, idx)
    ratio = f / RATE * (2**((midi - pitch)/12) if pitch is not None else 1.)
    bow = key in BOWED
    offset = min(onset*.85, f*(.42 if bow else .061))
    a = 0 if pitch is None else int(onset-offset)
    pos = np.arange(a, min(a+f*ratio*10.65, len(x)-1), ratio)
    clock = np.arange(len(x))
    y = np.column_stack([np.interp(pos, clock, ch) for ch in x.T])
    if key in ('felt', 'piano'):
        y = band(y, 0, 2820 if key=='felt' else 5580)
    if key in ('bow', 'cello', 'string', 'viola', 'horn') or bow:
        y = band(y, 0, 7890)
    pre = (onset - a)/ratio/RATE if pitch is not None else 0.
    return balance(y, .65 if bow else .82).astype(np.float32), pre


class Ensemble:
    def __init__(self, seconds=SEC):
        self.bus = empty(seconds)
        self.count = 0
        self.rng = np.random.default_rng(728396)

    def play(self, key, start, duration, pitch, amplitude, pan=None, shape=None, release=None):
        if amplitude <= 0:
            return
        self.count += 1
        bow = key in BOWED
        raw, pre = perform(key, pitch, self.count % 2)
        if bow:
            extra = min(SUSTAIN[key]*.81, duration*.2)
            pre += extra
            release = release or min(.72, duration*.28)
            attack = min(duration*.38, SUSTAIN[key]) + pre
        else:
            release = release or (.68 if key in ('harp','piano','felt') else .135)
            attack = .0032
        length = duration + pre + release
        n = min(len(raw), round(length*RATE))
        t = np.arange(n) / RATE
        env = ramp(t, 0, n/RATE, attack, release)
        if bow:
            q = np.clip((t - pre) / duration, 0, 1)
            if shape is None:
                shape = [.68, .88, 1., .95, .72]
            env *= np.interp(q, np.linspace(0, 1, len(shape)), shape)
        if key == 'metal' and pitch in (1,2):
            pre = (0., 3.78, 1.47)[pitch]
        shift = self.rng.uniform(-1., 1.) * (.023 if bow else .011)
        loud = amplitude * GAIN[key] * self.rng.uniform(.96, 1.05)
        side = (PAN[key] if pan is None else pan) + self.rng.uniform(-.022,.022)
        put(self.bus, start - pre + shift, raw[:n]*env[:, None], loud, side)

    def finish(self):
        print('Notes', self.count, 'rms', rms(self.bus), 'peak', np.max(np.abs(self.bus)), flush=True)
        return self.bus + room(self.bus, tail=4.6, size=1.6) * .46

