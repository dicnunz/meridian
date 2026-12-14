"""Pack two surface slopes and a refracted irradiance field into an RGB texture."""
from pathlib import Path
from PIL import Image
import numpy as np
from scipy import ndimage as ndi

def wavelet(n, seed=61121):
    rng = np.random.default_rng(seed)
    u = np.fft.fftfreq(n) * n
    r = np.hypot(u[:, None], u[None, :])
    spectrum = np.fft.fft2(rng.normal(size=(n, n)))
    spectrum *= (np.exp(-0.5*((r-7.8)/2.19)**2)
                 + 0.084*np.exp(-0.5*((r-15.8)/3.84)**2)
                 + 0.011*np.exp(-0.5*((r-34.3)/5.21)**2))
    field = np.fft.ifft2(spectrum).real
    field /= np.std(field)
    return field

def create(path):
    n = 512
    d = wavelet(n)
    x, z = [(np.roll(d, 1, k) - np.roll(d, -1, k))*.5 for k in (1,0)]
    rgb = np.zeros((n, n, 3))
    rgb[:,:,0] = 128+x*458.
    rgb[:,:,1] = 128+z*458.
    # Integrate a collimated light ray from each subpixel on a smooth
    # two-dimensional wave field. Wrap focus lines across the boundary.
    power = np.zeros(n*n)
    v,u = np.indices((n,n),dtype=float)
    for s in range(6):
        for t in range(6):
            i = u+s/6.-.5
            j = v+t/6.-.5
            dx = ndi.map_coordinates(x, [j,i], order=1, mode='grid-wrap')
            dz = ndi.map_coordinates(z, [j,i], order=1, mode='grid-wrap')
            a = np.rint(i + 88.*dx).astype(int) % n
            b = np.rint(j + 88.*dz).astype(int) % n
            power += np.bincount((a+n*b).ravel(),minlength=n*n)
    q = ndi.gaussian_filter(power.reshape(n,n)/36.,1.05,mode='wrap')
    rgb[:,:,2] = q**.781*74.
    print('Slopes and caustics', rgb.mean(axis=(0,1)), np.quantile(q,[.01,.1,.5,.9,.99,.999]))
    Image.fromarray(np.uint8(np.clip(rgb+.5,0,255))).save(path, optimize=True)

if __name__ == '__main__':
    create(Path(__file__).resolve().parents[1]/'assets'/'ripples.png')

