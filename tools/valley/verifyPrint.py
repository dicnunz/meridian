"""Decode the release, compare saved live GL frames and check stereo timing.

Pass the .mp4 under qa/works/tmp and the audio folder name used with print.py.
The packet and game controls audit runs before the encode in print.py. This
separate test checks what a player sees and hears after decompression.
"""
import argparse
import hashlib
import json
import subprocess
import tempfile
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import signal
from scipy.io import wavfile


def digest(path):
    with path.open('rb') as f:
        return hashlib.file_digest(f, 'sha256').hexdigest()


def read(path):
    return json.loads(path.read_text())


def audio(movie, source, count, rate):
    # Decode without any start-sample adjustment beyond normal AAC priming.
    data = subprocess.check_output([
        'ffmpeg', '-nostdin', '-v', 'error', '-xerror', '-i', str(movie),
        '-map', '0:a', '-vn', '-f', 'f32le', '-'])
    sound = np.frombuffer(data, dtype='<f4').reshape(-1, 2)
    sr, full = wavfile.read(source)
    assert sr == rate and len(full) == count
    assert len(sound) >= count and len(sound) < count+1024
    rows = []
    for side in range(2):
        a = full[:, side].astype(np.float64)
        b = sound[:count, side].astype(np.float64)
        weight = np.linalg.norm(a) * np.linalg.norm(b)
        correlation = signal.correlate(a, b, mode='full', method='fft') / weight
        offset = int(correlation.argmax())+1-count
        match = float(correlation[count-1])
        assert offset == 0 and match > .987, (side, offset, match)
        rows.append(dict(side=side, delaySamples=offset, correlation=match))
    return rows


def compare(frame, path, width, height):
    with Image.open(path) as img:
        assert (width, height) == img.size
        target = np.asarray(img)[:, :, :3]
        weight = np.array((.2126, .7152, .0722), dtype=np.float32)
        ref = target.astype(np.float32) @ weight
    pix = np.frombuffer(frame, dtype=np.uint8).reshape(height, width, 3)
    change = (pix.astype(np.float32) @ weight) - ref
    rmse = float(np.sqrt(np.mean(change * change)))
    bias = float(np.mean(change))
    quality = float(20*np.log10(255.0/max(.00001, rmse)))
    assert abs(bias) < 1.15 and quality > 31.8, (path, bias, quality)
    return dict(psnrY=quality, bias=bias)


def video(movie, folder, meta):
    w, h = meta['width'], meta['height']
    frames = read(folder / 'frames.json')
    assert len(frames) == meta['frames']
    retained = {}
    for i, f in enumerate(frames):
        file = folder / (f['name']+'.png')
        if file.exists():
            assert digest(file) == f['sha']
            retained[i] = file
    assert 0 in retained and len(retained) >= meta['seconds'] // 2
    select = '+'.join('eq(n,%d)' % k for k in retained)
    # Split after decoding. Hash a small luma copy of every picture to
    # detect a frozen frame. At contact times also recover the full RGB.
    vf = ("[0:v:0]split[display][audit];"
          "[display]select='"+select+"',zscale=rangein=limited:matrixin=709:"
          "range=full:matrix=gbr,format=gbrp,format=rgb24[rgb];"
          "[audit]scale=240:136:flags=area,format=gray[id]")
    with tempfile.TemporaryDirectory() as temp:
        hashes = Path(temp) / 'frames.txt'
        cmd = ['ffmpeg', '-nostdin', '-v', 'error', '-xerror', '-threads', '3',
               '-filter_complex_threads', '1', '-i', str(movie), '-filter_complex', vf,
               '-map', '[id]', '-threads', '1', '-fps_mode', 'passthrough',
               '-f', 'framehash', str(hashes),
               '-map', '[rgb]', '-threads', '1', '-fps_mode', 'passthrough',
               '-f', 'rawvideo', '-']
        reports = []
        with subprocess.Popen(cmd, stdout=subprocess.PIPE) as proc:
            try:
                for i, path in retained.items():
                    rgb = proc.stdout.read(w*h*3)
                    assert len(rgb) == w*h*3
                    reports.append(dict(frame=i, **compare(rgb, path, w, h)))
                assert proc.stdout.read(1) == b''
                assert proc.wait() == 0
            finally:
                if proc.poll() is None:
                    proc.kill()
        luma = [line.split(',')[-1] for line in hashes.read_text().splitlines()
                if line and not line.startswith('#')]
    assert len(luma) == len(set(luma)) == meta['frames']
    print(len(luma), 'distinct luma images', len(reports), 'colour checks',
          round(min(x['psnrY'] for x in reports), 2), 'dB worst retained frame')
    return dict(frames=len(luma), colour=reports)


def check(path, sound):
    base = Path('qa/works/tmp')
    meta = read(path.with_suffix('.json'))
    assert digest(path) == meta['SHA256']
    stereo = base/sound/'stereo.wav'
    assert digest(stereo) == meta['stereo']
    report = dict(SHA256=meta['SHA256'])
    report['audio'] = audio(path, stereo, int(48000*meta['seconds']), 48000)
    print(report['audio'], flush=True)
    report['video'] = video(path, base/meta['take'], meta)
    path.with_suffix('.decoded.json').write_text(json.dumps(report, indent=2)+'\n')


if __name__ == '__main__':
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('file', type=Path)
    cli.add_argument('sound')
    args = cli.parse_args()
    check(args.file, args.sound)
