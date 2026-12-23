"""Compare the full volume pass against a denser quadrature.

AIR_REFERENCE=1 node tools/valley/air.js qa/deep '*' 258 .541
node tools/valley/air.js qa/march '*' 258 .541
python3 tools/valley/airError.py --moving qa/deep qa/march

Use identical width, density, assets and light. The metric works in 8-bit
luma after the resolve footprint at texel centres. This is a visual proxy
for noise and banding, separate from an in-game render with history.
"""
from pathlib import Path
from argparse import ArgumentParser
from PIL import Image
import numpy as np

p = ArgumentParser(description=__doc__)
p.add_argument('--moving', action='store_true')
p.add_argument('--detail', action='store_true')
p.add_argument('reference', type=Path)
p.add_argument('trials', type=Path, nargs='+')
args = p.parse_args()


def resolve(path):
    y = np.asarray(Image.open(path).convert('L'), np.float32)
    u, blend = (.442, .62) if args.moving else (.799, .677)
    # Four diagonal samples with bilinear texture filtering.
    tiled = np.pad(y, 1, mode='edge')
    col = tiled[:, 1:-1] * (1-u) + (tiled[:, :-2]+tiled[:, 2:]) * (.5*u)
    blur = col[1:-1] * (1-u) + (col[:-2]+col[2:]) * (.5*u)
    return y + blend * (blur-y)


def report(label, delta):
    d = np.abs(delta)
    stats = (delta.mean(), d.mean(), np.sqrt(np.mean(d*d)), *np.percentile(d, [95, 99, 100]))
    print(label, ' '.join('%+.3f' % t for t in stats))


reference = {f.name: resolve(f) for f in sorted(args.reference.glob('*.jpg'))}
assert reference, 'no reference captures'
print('vs', args.reference, 'bias MAE RMS p95 p99 max')
for trial in args.trials:
    differences = []
    for file, expected in reference.items():
        frame = resolve(trial/file)
        assert frame.shape == expected.shape, file
        diff = frame-expected
        if args.detail:
            report(file, diff)
        differences.append(diff)
    report(trial, np.array(differences))
