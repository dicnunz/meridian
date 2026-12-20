"""Check 360° JPEGs against the viewer's six independently decoded lenses."""
from base64 import b64decode
from io import BytesIO
import json
from pathlib import Path
import sys
from xml.etree import ElementTree
import numpy as np
from PIL import Image


def inspect(directory, width):
    name = directory / f"capture{width}"
    data = name.with_suffix(".html").read_text().split('<script id="memory" type="application/json">')[1]
    view = json.loads(data.partition('</script>')[0])
    assert len(view["faces"]) == 6 and view["margin"] > 1
    photo = Image.open(name.with_suffix(".jpg"))
    assert photo.size == (width, width // 2)
    xml = ElementTree.fromstring(photo.info['xmp'])
    fields = xml.find('.//{http://www.w3.org/1999/02/22-rdf-syntax-ns#}Description').attrib
    gp = {k.rsplit('}', 1)[1]: v for k, v in fields.items()}
    assert gp['UsePanoramaViewer'] == "True" and gp['ProjectionType'] == 'equirectangular'
    for axis, n in zip(('Width', 'Height'), photo.size, strict=True):
        assert int(gp['FullPano'+axis+'Pixels']) == n == int(gp['CroppedAreaImage'+axis+'Pixels'])
    assert int(gp['SourcePhotosCount']) == 6
    yaw = np.radians(float(gp['PoseHeadingDegrees']))
    assert 0 <= yaw < 2*np.pi and -90 <= float(gp['InitialViewPitchDegrees']) <= 90
    assert gp['PoseHeadingDegrees'] == gp['InitialViewHeadingDegrees']
    assert gp['PosePitchDegrees'] == gp['PoseRollDegrees'] == "0"
    target = np.asarray(photo.convert("RGB"), dtype=np.float32)
    end = np.mean(abs(target[:, 0] - target[:, -1]))
    start = np.mean(abs(target[:, 1] - target[:, 0]))
    assert end < max(14, 5*start), (end, start)
    # Transform from each camera's independent horizontal and vertical
    # bases to longitude and latitude. Compare pixels after JPEG and WebP.
    centre = np.linspace(-.947, .947, 197)
    a, b = np.meshgrid(centre, centre)
    m = np.ones_like(a)
    points = [(a,-b,m), (m,-b,-a), (-a,-b,-m), (-m,-b,a), (a,m,b), (a,-m,-b)]
    stats = []
    for i, (x, y, z) in enumerate(points):
        tile = Image.open(BytesIO(b64decode(view['faces'][i].split(',')[1])))
        assert tile.width == tile.height == 5*width//16
        data = np.asarray(tile.convert("RGB"), dtype=np.float32)
        u = (np.arctan2(x,z)-yaw)/(2*np.pi) + .5
        v = .5 - np.arctan2(y, np.hypot(x,z))/np.pi
        # The exact nadir is a pole shared by the entire final row.
        row = np.clip((v*photo.height).astype(int), 0, photo.height-1)
        master = target[row, (u%1*width).astype(int) % width]
        original = data[((.5 + b*.5/view['margin'])*tile.height).astype(int),
                        ((.5 + a*.5/view['margin'])*tile.width).astype(int)]
        difference = np.abs(master - original)
        mean = difference.mean()
        assert mean < 16, (i, mean)
        stats.append([round(float(mean), 3), round(float(np.quantile(difference, .99)), 2)])
        tile.close()
    print('GPano', width, view['place'], 'wrap', round(float(end),3), 'RGB MAE and p99', stats)
    assert np.std(target) > 8
    photo.close()


if __name__ == '__main__':
    for folder in sys.argv[1:]:
        base = Path(folder)
        for number in [2048] if (base/'capture2048.jpg').exists() else [4096, 5120]:
            inspect(base, number)
