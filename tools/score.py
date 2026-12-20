"""Render the performance and soundscape for Meridian's guided tour.

Run python tools/chamber.py and node tools/passby.js /tmp/heights once.
Then run this program with no arguments. Use --remix to reuse rendered
stems or --music to create the bundled music-only MP3 as well.
"""
import argparse
from pathlib import Path
import subprocess
import numpy as np
from scipy import ndimage, signal
from scipy.io import wavfile
from performance import RATE, SEC, ramp, rms, band, ticket
from acre import piece
from place import soundscape


def loudness(a):
    # R128 K-weighted 400 ms blocks at 100 ms intervals and the two gates.
    shelf = [1.53512486,-2.69169619,1.19839281,1.,-1.69065929,.73248077]
    high = [1.,-2.,1.,1.,-1.99004745,.99007225]
    x = signal.sosfilt([shelf,high],a,axis=0)
    sub = (x.reshape(-1,RATE//10,2)**2).sum(axis=2).mean(axis=1)
    windows = np.convolve(sub, np.ones(4)*.25, 'valid')
    abs_gate = 10**((-70+.691)/10)
    rel_gate = np.mean(windows[windows>abs_gate])*.1
    return 10*np.log10(np.mean(windows[windows>max(abs_gate,rel_gate)]))-.691


def master(a, target):
    # Soft downward compression and slow, linked volume riding. Use the
    # identical gain on both channels so passing sounds retain their position.
    seconds = len(a) / RATE
    t = ticket(seconds)
    size = RATE//100
    y = band(a, 26, 17600)
    energy = np.mean(y.reshape(-1,size*2)**2,axis=1)
    gain = np.power(np.maximum(.016, ndimage.gaussian_filter1d(energy, sigma=76)**.5)/.036,-.32)
    hit = np.sqrt(ndimage.gaussian_filter1d(energy, sigma=9))
    gain *= np.maximum(1.,hit/.049)**(-.24)
    y *= np.interp(t,np.arange(gain.size)*.01+.005,gain)[:,None]
    y *= ramp(t,0,seconds,1.68,3.95)[:,None]
    y *= 10**((target-loudness(y))/20)
    for i in range(2):
        # A short look-ahead and release reserve headroom for AAC conversion.
        peak = np.max(np.abs(y.reshape(-1,48*2)),axis=1)
        hold = ndimage.maximum_filter1d(peak, size=40)
        gain = ndimage.gaussian_filter1d(np.minimum(1.,.812/(hold+1.e-9)), 6)
        y *= np.interp(t,np.arange(gain.size)*.001+.0005,gain)[:,None]
        if i==0:
            y *= 10**((target-loudness(y))/20)
    return y


def write(name,a,seconds=SEC):
    assert len(a)==seconds*RATE and np.isfinite(a).all()
    print(name,'LUFS',round(loudness(a),2),'peak',np.amax(np.abs(a)),
          'RMS',rms(a),'correlation',round(np.corrcoef(a.T)[0,1],3),flush=True)
    samples = a.reshape(25, -1)
    print('Shot levels in dBFS', np.round(10*np.log10(np.mean(samples**2,axis=1)),1),flush=True)
    assert np.max(abs(a)) < 1
    rng = np.random.default_rng(4534)
    dither = rng.triangular(-1,0,1,a.shape)
    wavfile.write(name, RATE, np.rint(a*32767+dither).astype(np.int16))


def run():
    parser=argparse.ArgumentParser()
    parser.add_argument('--remix',action='store_true')
    parser.add_argument('--music',action='store_true')
    args=parser.parse_args()
    Path('qa').mkdir(exist_ok=True)
    if not args.remix:
        raw,tones=piece()
        np.save('qa/chamber.npy',raw)
        np.save('qa/tones.npy',tones)
        np.save('qa/field.npy',soundscape())
    raw,tones,field=[np.load(f'qa/{n}.npy') for n in ('chamber','tones','field')]
    score = raw + tones*.87
    if args.music:
        write('qa/acre.wav',master(score,-16.8))
        subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-y',
                        '-i','qa/acre.wav','-ar','48000','-codec:a','libmp3lame',
                        '-b:a','144k','-metadata','title=An Acre of Sky',
                        '-metadata','album=Meridian','assets/acre.mp3'],check=True)
    write('qa/meridian.wav',master(score+.91*field,-16.7))


if __name__=='__main__':
    run()

