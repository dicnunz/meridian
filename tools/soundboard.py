"""Generate Meridian's upright piano bank from a struck-string model.

Each neighboring register shares the same starting sample and plays it
at a slightly different speed. No external recordings. The audio sprites
are four seconds apart, starting at MIDI 33, A1, every minor third.
"""
import numpy as np
from pathlib import Path
from scipy.signal import fftconvolve, butter, sosfilt, iirpeak, lfilter
import subprocess

fs = 44100
rng = np.random.default_rng(8145101)
tau = 2 * np.pi


def resonator():
    # Soundboard resonances of an upright in free space. Leave the
    # chamber's different wall returns and geometry for the audio engine.
    t = np.arange(0, .21, 1 / fs)
    h = (rng.normal(size=len(t)) * np.exp(-t * 163)) * .012
    for f, level, rt in [
        (83.3, .006, .059), (114, .011, .039), (169, .016, .042),
        (216, .012, .043), (291, .021, .032), (317, .018, .021),
        (428, .027, .024), (509, .024, .036), (614, .022, .019),
        (824, .036, .013), (1021, .031, .015), (1534, .026, .016),
        (1719, .021, .012), (2091, .017, .014), (3285, .033, .009),
    ]:
        h += level * np.sin(tau * t * f) * np.exp(-t * 4.2/rt)
    h[0] += .97
    h = sosfilt(butter(2, [51, 8133], btype="bandpass", fs=fs, output="sos"), h)
    return h


def struck(n, case):
    t = np.arange(4 * fs) / fs
    f = 440 * 2 ** ((n - 69) / 12)
    stretch = .000152 + .000142 * ((n - 51)/18) ** 2
    note = np.zeros_like(t)
    # Slightly different numbers of wound and steel strings.
    cents = [-.36, .32] if n <= 45 else [-.61, .08, .63]
    for k, detune in enumerate(cents):
        offset = rng.uniform(.00003, .00015)
        for p in range(1, min(44, int(10031 / f))):
            h = p * f * np.sqrt(1 + stretch * (p ** 2 - 1))
            h *= 2 ** ((detune + .084*rng.normal()) / 1200)
            a = np.sin(p * np.pi / (7.2 + (n-50)*.012)) / p ** 1.304
            a *= np.exp(-((h / 4401) ** 1.32))
            a *= rng.uniform(.839, 1.192)
            decay = .527 + .00129 * h + .059 * p + .103 * max(0, (n-53)/10)
            # The initially vertical motion dies away before the
            # coupled horizontal mode leaves its much quieter tail.
            m = int(min(4, 12/decay)*fs)
            x = t[:m]
            inc = 1 - np.exp(-x*(364+.148*h))
            env = .716*np.exp(-x*decay*1.62) + .284*np.exp(-x*decay*.564)
            note[:m] += a * inc * env * np.sin(tau*(x+offset)*h + .097*rng.normal())
    note /= np.max(np.abs(note))
    hit = rng.normal(size=len(t))
    low = sosfilt(butter(2, 967, fs=fs, output="sos"), hit)
    note += .172 * low * np.exp(-t*52) + .037*hit*np.exp(-t*217)
    note += .038*np.sin(t*tau*(147 + rng.normal()*18))*np.exp(-t*41)
    note += .026*np.sin(t*tau*3.03*f)*np.exp(-t*73)
    audio = fftconvolve(note, case)[:len(t)]
    rms = np.sqrt(np.mean(audio[:fs//2]**2))
    audio *= .152 / rms
    audio *= np.minimum(1, (3.98-t).clip(min=0)/.42)
    audio *= np.minimum(1, t/.0008)
    return np.tanh(1.062*audio)*.933


if __name__ == '__main__':
    case = resonator()
    notes = [struck(k, case) for k in range(33,88,3)]
    path = Path('assets/harp.mp3')
    data = np.concatenate(notes).astype('<f4')
    assert np.isfinite(data).all()
    subprocess.run(['ffmpeg', '-hide_banner', '-loglevel', 'error', '-y',
                    '-f','f32le','-ar', str(fs), '-ac','1','-i','pipe:0',
                    '-codec:a','libmp3lame','-q:a','4','-map_metadata','-1',
                    str(path)], input=data.tobytes(), check=True)
    print(f"{len(notes)} registers, {len(data)/fs:.1f} s, {path.stat().st_size} bytes")
