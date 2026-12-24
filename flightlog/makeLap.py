from pathlib import Path
from hashlib import sha256
from math import pi
import json, re, base64
root=Path('qa')
source=Path(__file__).resolve().parent
html=(source/'lap.html').read_text()
logo=re.search(r'<div class="brand">(<svg.*?</svg>)',Path('lookouts/template.html').read_text())[1]
script=(source/'lap.js').read_text()
game=json.loads(Path('verification.json').read_text())['release']['htmlSha256']
tracks=[]
for k,folder in enumerate(['ringFinal','lapWest']):
    loc=root/folder
    track=json.loads((loc/'track.json').read_text())
    assert track['game']==game and track['complete'] and not track['errors']
    assert track['direction']==('west' if k else 'east') and len(track['columns'])==64 and track['bandCrossings']==1
    assert track['landingErrorM']<.1 and track['horizontalLoopErrorM']<.01 and abs(track['lapDistanceM']-86389)<8
    assert all(not p['lost'] and not p['error'] and p['finite'] for p in track['points'])
    points=[p for p in track['points'] if p['name']!='final-coast']
    assert len(points)==67
    origin=points[0]['x']
    distance=0
    rows=[]
    C=2*pi*15000
    for i,p in enumerate(points):
        if i:
            dx=abs(p['x']-points[i-1]['x'])
            distance+=min(dx,C-dx)/1000
        assert p['drawSize']==[1280,720]
        payload=(loc/(p['name']+'.jpg')).read_bytes()
        assert sha256(payload).hexdigest()==p['sha256']
        row={key:p[key] for key in ['place','alt','coords','x','z']}
        row['dist']=distance
        row['jpg']=base64.b64encode(payload).decode()
        rows.append(row)
    assert abs(distance-C/1000)<.001
    print(track['direction'],len(rows),track['lapDistanceM'],track['landingErrorM'],distance)
    tracks.append(rows)
print('largest day-night offset in metres',max(abs(p['x']-tracks[0][66-i]['x']) if abs(p['x']-tracks[0][66-i]['x'])<C*.5 else C-abs(p['x']-tracks[0][66-i]['x']) for i,p in enumerate(tracks[1])))
data=json.dumps(tracks,separators=(',',':'))
assert '<' not in data
target=root/'lapPage'
target.mkdir(exist_ok=True)
file=target/'index.html'
file.write_text(html.replace('__LOGO__',logo).replace('__SCRIPT__',script).replace('__DATA__',data))
print(sha256(file.read_bytes()).hexdigest(),file.stat().st_size)

