"""A stereo master drawn entirely from the stereo game buses.
Run after dub.js. Keep sample positions fixed, including the first and last.
The limiter compares both channels and the reconstructed intersample peaks.
"""
import argparse, hashlib, json
from pathlib import Path
import numpy as np
from scipy import ndimage, signal
from scipy.io import wavfile
from faders import db, meter, open_sound, peak


def gain(db):
    return np.power(10., db/20.)


def ceiling(trace, rate, boost, limit=-1.95):
    # 2.4 dB knee, 11 ms lookahead and hold. On release allow up to
    # 1 dB recovery every 37 ms. Two box filters give a triangular
    # weighting with zero group delay. Their support fits in the hold.
    delta = trace + boost - limit
    half = 1.2
    knee = np.where(delta > half, delta, np.maximum(0, delta+half)**2/(4*half))
    window = 2*int(.011*rate)+1
    envelope = ndimage.maximum_filter1d(knee, size=window)
    rise = np.arange(len(trace))*(26.96/rate)
    envelope = np.maximum.accumulate(envelope+rise)-rise
    t = 2*int(.0042*rate)+1
    smooth = ndimage.uniform_filter1d(ndimage.uniform_filter1d(envelope, t), t)
    return np.maximum(smooth, knee)


def mixdown(source, rate, trims):
    # Stems are pairs of interleaved 32-bit floating point channels.
    # Match the headroom of the wide hall and the closer boots to a
    # stereo file, raise the quiet shore, discard subsonic rumble.
    x = np.einsum('nsc,s->nc', source, gain(np.array(trims)))
    coeff = signal.butter(2, 26.4, fs=rate, btype='highpass', output='sos')
    x = signal.sosfilt(coeff, x, axis=0)
    def ramp(seconds):
        return np.sin(np.linspace(0, np.pi*.5, round(rate*seconds)))**2
    opening, closing = ramp(.033), ramp(.224)
    x[:len(opening)] *= opening[:, None]
    x[-len(closing):] *= closing[::-1, None]
    return x


def pressure(x, rate, target):
    peak4 = signal.resample_poly(x.astype(np.float32), 4, 1, axis=0, window=('kaiser',10.))
    trace = db(np.max(abs(peak4).reshape(-1,4,2), axis=(1,2))).astype(np.float64)
    del peak4
    raw, _ = meter(x, rate)
    boost = target-raw
    for _ in range(5):
        reduction = ceiling(trace, rate, boost)
        y = x*gain(boost-reduction)[:,None]
        lufs, moments = meter(y,rate)
        if abs(lufs-target)<.016:
            break
        boost += target-lufs
    print('Input %.2f LUFS %.2f dBTP. Level %.2f dB.'%(raw, trace.max(), boost))
    summary = {
        'LUFS': float(lufs),
        'dBTP': float(db(peak(y))),
        'gainDB': float(boost),
        'maxReductionDB': float(reduction.max()),
        'meanReductionDB': float(reduction.mean()),
        'reductionOver1pct': float((reduction>1).mean()*100),
        'M400': [round(float(v),2) for v in moments],
        'monoOffsetDB': float(db(np.std(y.mean(axis=1))/np.std(y))),
    }
    return y,summary


def prepare(name, trims=(0,-1.96,1.75,2.93), target=-16):
    root, info, stems = open_sound(name)
    rate = info['sampleRate']
    launch=info['pairs']==['intake','soles','air','lake','engine']
    turnout=bool(info.get('panel'))
    if turnout:
        assert launch and [a[0] for a in info['panel']]==[1,2,3,4]
        # The sharp double catch on the door shares the dry contacts
        # bus with the walker. Balance it against a close motor.
        trims=(2.12,-7.36,4.8,8.3,0)
    elif launch:
        trims=(0,2.93,-.32,6.84,0)
    else:
        assert info['pairs']==['intake','soles','air','lake']
    walk = root.parent/info['name']/'walk.json'
    assert hashlib.sha256(walk.read_bytes()).hexdigest()==info['walk']
    assert info['contacts']==len(json.loads(walk.read_bytes())['contacts'])
    if launch:
        assert info['auxiliary']['peak']>4400 and info['torches']==0 and not info['actions']
        assert info['auxiliary']['samples']>12*rate
    else:
        assert info['torches']==2 and len(info['actions'])==1
    out, proof = pressure(mixdown(stems,rate,trims), rate, target)
    proof.update(sampleRate=rate, samples=len(out), take=info['name'],
                 sourceSHA256=info['sha'], trimsDB=dict(zip(info['pairs'],trims)))
    print('Output %.2f LUFS %.2f dBTP, stereo sum %.2f dB.'%
          (proof['LUFS'], proof['dBTP'], proof['monoOffsetDB']))
    print('Limiter mean %.3f dB peak %.2f dB; above 1 dB for %.2f%% of the file.'%
          (proof['meanReductionDB'],proof['maxReductionDB'],proof['reductionOver1pct']))
    assert out.shape==(info['length'],2) and np.isfinite(out).all()
    assert np.max(np.abs(out[[0,-1],:]))<1e-7
    assert proof['dBTP'] < -1.74 and proof['dBTP'] > -4.1
    assert abs(proof['LUFS']-target)<.09
    assert proof['meanReductionDB']<.23 and proof['maxReductionDB']<5
    assert proof['monoOffsetDB']> -4.1
    file=root/'stereo.wav'
    wavfile.write(file, rate, out.astype(np.float32))
    proof['SHA256']=hashlib.sha256(file.read_bytes()).hexdigest()
    (root/'stereo.json').write_text(json.dumps(proof,indent=2)+'\n')
    return proof


if __name__=='__main__':
    ap=argparse.ArgumentParser(description=__doc__)
    ap.add_argument('name')
    ap.add_argument('--target',type=float,default=-16.)
    args=ap.parse_args()
    prepare(args.name,target=args.target)
