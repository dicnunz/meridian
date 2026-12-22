"""Continuous rest skin for the dogs in Meridian, in metres.

Build from the project root with python tools/hounds/coat.py.
Paws, collar, pinnae, nose, lower jaw, teeth, eyes and the brush are
separate articulated parts. The positive Z axis points at the nose.
"""
from pathlib import Path
from struct import pack
import numpy as np
from scipy.interpolate import PchipInterpolator
from scipy.ndimage import gaussian_filter
import vtk
from vtk.util.numpy_support import numpy_to_vtk, vtk_to_numpy

spacing = .00317
start = np.array([-.18069, -.01902, -.39942])
shape = (115, 267, 321)
z, y, x = np.ogrid[:shape[2], :shape[1], :shape[0]]
x, y, z = [(step * spacing + a).astype('f') for step, a in zip((x, y, z), start)]
side = np.abs(x)


def sat(t):
    t = np.clip(t, 0., 1.)
    return t * t * (3 - 2 * t)


def volume(rows, axis=y, cap=(.024, .029), edit=None):
    p = np.array(rows)
    h = axis
    across = z if h is y else y
    lo, hi = p[0, 0], p[-1, 0]
    sample = PchipInterpolator(p[:, 0], p[:, 1:])(np.clip(h, lo, hi)).astype('f')
    rx, rv, mv = np.moveaxis(sample, -1, 0)[:3]
    ax = (side - sample[..., 3] if p.shape[1] > 4 else side) / rx
    av = (across - mv) / rv
    if edit:
        ax, av = edit(ax, av, h)
    delta = (h - np.clip(h, lo, hi)) / np.where(h < lo, *cap).astype('f')
    radial = ax * ax + av * av + delta * delta
    return (np.sqrt(radial, out=radial) - 1) * np.minimum(rx, rv)


def add(body, part, reach):
    amount = np.maximum(0., reach - np.abs(body - part))
    body[:] = np.minimum(body, part) - amount * amount * (.25 / reach)


def chest(ax, av, h):
    # The back has a shallower crown than the ribcage. A keel runs down
    # the breast. Tuck the belly into the flank in front of the stifle.
    seam = sat((-av - .061) * 1.14)
    crest = sat((av - .61) * 2.55)
    ax = ax * (1 + .27 * seam + .093 * crest)
    av = av - .032 * crest - .047 * sat((h - .062) * 5) * seam
    return ax, av


def bib(ax, av, h):
    front = sat((av + .4) * .72)
    return ax * (1 + .209 * front), av - .124 * front * sat((.59 - h) * 12.3)


def face(ax, av, h):
    # Dished bridge, bilateral hollow under the brow, and a short
    # channel along the lower lip where the upper jaw meets the nose.
    eye = np.exp(-((h - .475) / .025) ** 2 - ((y - .707) / .017) ** 2)
    brow = np.exp(-((h - .466) / .022) ** 2 - ((y - .724) / .012) ** 2)
    jowl = sat((h - .456) * 21.) * sat((.671 - y) * 19.)
    ax = ax * (1 + .358 * eye - .16 * brow - .18 * jowl)
    av = av - .146 * jowl * np.exp(-(side / .016) ** 2)
    return ax, av


def skin():
    body = volume([
        [-.341, .061, .065, .457],
        [-.321, .091, .089, .453],
        [-.289, .109, .105, .449],
        [-.254, .111, .117, .445],
        [-.196, .098, .110, .448],
        [-.146, .094, .105, .450],
        [-.081, .102, .110, .445],
        [-.036, .113, .122, .433],
        [ .037, .126, .144, .420],
        [ .093, .132, .159, .409],
        [ .148, .124, .165, .408],
        [ .201, .106, .162, .416],
        [ .25,  .103, .152, .424],
        [ .291, .092, .127, .436],
        [ .318, .072, .088, .464],
        [ .335, .054, .052, .492],
    ], z, (.018, .019), chest)
    add(body, volume([
        [.396, .08,  .067, .233],
        [.453, .114, .103, .237],
        [.5,   .114, .126, .242],
        [.545, .101, .128, .251],
        [.585, .088, .106, .277],
        [.621, .077, .092, .305],
        [.666, .072, .084, .343],
        [.692, .068, .078, .367],
        [.712, .053, .061, .376]
    ], y, (.016,.029), bib), .07)
    add(body, volume([
        [.308, .033, .054, .686],
        [.342, .064, .08, .685],
        [.368, .077, .091, .684],
        [.395, .081, .091, .683],
        [.422, .079, .084, .68],
        [.449, .069, .076, .675],
        [.463, .065, .064, .674],
        [.477, .054, .05, .67],
        [.495, .048, .039, .664],
        [.529, .041, .034, .666],
        [.553, .037, .031, .665],
        [.572, .029, .026, .664],
        [.58,  .022, .018, .664],
    ], z, (.021,.008), face), .034)
    # Shoulder blade, upper arm, elbow, radius, wrist and pastern.
    add(body, volume([
        [.265, .031, .036, .169, .075],
        [.287, .038, .044, .171, .076],
        [.327, .044, .053, .189, .076],
        [.374, .049, .058, .222, .078],
        [.422, .051, .067, .238, .079],
        [.454, .05,  .076, .226, .079],
        [.497, .046, .079, .198, .077],
        [.537, .036, .054, .168, .07],
    ], cap=(.021,.024)), .04)
    add(body, volume([
        [.038, .02,  .023, .217, .073],
        [.061, .021, .023, .21,  .073],
        [.083, .019, .021, .203, .074],
        [.113, .021, .023, .203, .074],
        [.13,  .022, .024, .199, .074],
        [.163, .02,  .024, .198, .077],
        [.222, .023, .029, .191, .079],
        [.267, .027, .035, .179, .078],
        [.289, .029, .036, .174, .077],
    ], cap=(.014,.027)), .022)
    # Pelvis, thigh, stifle. A hock is set well behind the knee.
    add(body, volume([
        [.258, .033, .049,-.184, .082],
        [.279, .042, .064,-.186, .085],
        [.31,  .051, .079,-.201, .087],
        [.353, .063, .091,-.231, .088],
        [.413, .066, .099,-.245, .084],
        [.454, .061, .097,-.249, .083],
        [.502, .046, .069,-.255, .078],
        [.538, .034, .051,-.258, .056],
    ], cap=(.031,.021)), .039)
    add(body, volume([
        [.136, .019, .022,-.312, .084],
        [.158, .025, .033,-.319, .085],
        [.179, .024, .039,-.309, .085],
        [.196, .025, .042,-.287, .086],
        [.228, .03,  .053,-.252, .086],
        [.261, .035, .064,-.22,  .085],
        [.292, .037, .064,-.199, .083],
    ]), .032)
    add(body, volume([
        [.037, .018, .022,-.292, .081],
        [.054, .02,  .023,-.297, .081],
        [.073, .019, .021,-.305, .082],
        [.117, .017, .021,-.311, .084],
        [.142, .019, .024,-.313, .084],
        [.165, .021, .027,-.315, .086],
    ], cap=(.014,.019)), .018)
    return gaussian_filter(body, .734)


def triangulate(field):
    image = vtk.vtkImageData()
    image.SetSpacing(spacing, spacing, spacing)
    image.SetOrigin(*start)
    image.SetDimensions(*shape)
    image.GetPointData().SetScalars(numpy_to_vtk(field.ravel(), deep=True))
    net = vtk.vtkFlyingEdges3D()
    net.SetInputData(image)
    net.SetValue(0, 0.)
    net.ComputeNormalsOff()
    net.Update()
    return net.GetOutput()


def relax(xyz, idx):
    """Redistribute vertices on the cropped skin around moving joints.
    Quadric simplification can leave very narrow triangles on the long
    straight bones. Relax tangentially, keeping the rest silhouette."""
    a=np.ravel(idx)
    b=np.ravel(idx[:,[1,2,0]])
    count=len(xyz)
    p=xyz.astype('f8')
    w=1 - sat((p[:,1]-.404)/.083)
    # A small amount of normal averaging softens the armpit.
    for i in range(7):
        x,y,z=p[idx].transpose(1,0,2)
        area=np.cross(y-x,z-x)
        normal=np.stack([np.bincount(a,weights=np.repeat(j,3),minlength=count) for j in area.T],axis=-1)
        normal/=np.maximum(1.e-12,np.linalg.norm(normal,axis=1,keepdims=True))
        t=np.stack([np.bincount(a,weights=u,minlength=count) for u in p[b].T],axis=-1)/np.bincount(a,minlength=count)[:,None]-p
        t-=np.sum(normal*t,axis=1,keepdims=True)*normal*.933
        p+=t*(.441*w[:,None])
    return p


def simplify(mesh, n):
    step = vtk.vtkQuadricDecimation()
    step.SetInputData(mesh)
    step.SetTargetReduction(1 - n / mesh.GetNumberOfPolys())
    step.VolumePreservationOn()
    step.Update()
    result = step.GetOutput()
    xyz = vtk_to_numpy(result.GetPoints().GetData())
    idx = vtk_to_numpy(result.GetPolys().GetConnectivityArray()).reshape(-1, 3)
    a, b, c = xyz[idx].transpose((1, 0, 2))
    litre = (np.cross(b-a, c-a) * a).sum() * (1000/6)
    if litre < 0:
        idx = idx[:, ::-1]
    assert 12 < abs(litre) < 53 and len(idx) < 65535
    print(n, len(xyz), len(idx), float(litre), xyz.min(axis=0), xyz.max(axis=0), flush=True)
    coords = np.rint(32000 * relax(xyz,idx))
    return result, pack('<HH', len(xyz), len(idx)) + coords.astype('<i2').tobytes() + idx.astype('<u2').tobytes()


def main():
    mesh = triangulate(skin())
    print(mesh.GetNumberOfPolys(), flush=True)
    packers = []
    for detail in (18632, 5178, 2084):
        mesh, data = simplify(mesh, detail)
        packers.append(data)
    file = Path('assets/hounds.dat')
    file.write_bytes(b''.join(reversed(packers)))
    print(file, file.stat().st_size)


if __name__ == '__main__':
    main()
