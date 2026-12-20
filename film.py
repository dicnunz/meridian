"""Prepare the edition's captioned 25-chapter movie using the original accessible theatre."""
import json, shutil, sys
from pathlib import Path
root=Path(__file__).resolve().parent
game,prints=map(Path,sys.argv[1:3])
base=root/'dist/tour'
dst=root/'dist/film'
dst.mkdir(exist_ok=True)
def copy(source, target=None):
    shutil.copyfile(source,dst/(target or source.name))
def replace(source,changes):
    for a,b in changes:
        assert a in source,a
        source=source.replace(a,b)
    return source
cues=json.loads((game/'qa/noon/cues.json').read_text())
assert len(cues['scenes'])==25 and cues['span']==5 and cues['duration']==125
scenes=[{'t':i*5,'place':label} for i,label in enumerate(cues['scenes'])]
stamp=lambda n:f'00:{n//60:02}:{n%60:02}.000'
track='WEBVTT\n\n'+'\n'.join(f"{stamp(s['t'])} --> {stamp(s['t']+5)}\n{s['place']}\n" for s in scenes)
(dst/'scenes.vtt').write_text(track)
copy(game/'Meridian-The-Hours-Between.vtt','english.vtt')
copy(root/'release-cover.jpg','cover.jpg')
for name in ['cinema.css','orbit.svg']:copy(base/name)
(dst/'thumbs').mkdir(exist_ok=True)
for i in range(25):
    name='thumbs/scene-%02d.jpg'%(i+1)
    copy(prints/name,name)
def version(q):
    src=prints/f'Meridian-{q}.mp4'
    size=src.stat().st_size
    assert 3*10**6<size<25*10**6
    copy(src)
    return str(size),str(round(size/1e6))+' MB'
large,largeMB=version('720p')
small,smallMB=version('Mobile')
script=(base/'cinema.js').read_text().split('const $ = id =>',1)[1]
script='"use strict"\nconst scenes = '+json.dumps(scenes,indent=2)+'\n\nconst $ = id =>'+script
(dst/'cinema.js').write_text(replace(script,[('23660622',large),('8934435',small)]))
page=(base/'index.html').read_text()
a=page.index('<meta name="description"')
b=page.index('<link rel="icon"',a)
page=page[:a]+'''<meta name="description" content="Watch The Hours Between, a short film captured in Meridian. Travel from the wheat fields of Haven Ridge to the night sky over Bellwether.">
  <meta property="og:title" content="The Hours Between · Meridian">
  <meta property="og:image" content="/film/cover.jpg">
  <meta name="twitter:card" content="summary_large_image">
  '''+page[b:]
page=replace(page,[('/tour/','/film/'),('An Acre of Sky','The Hours Between'),('PT2M55S','PT2M5S'),('2:55','2:05'),('2 min 55 sec','2 min 5 sec'),
    ('Meridian-Tour-','Meridian-'),('24 MB',largeMB),('9 MB',smallMB),
    ('Meridian-English.vtt','The-Hours-Between-English.vtt'),('Explore Meridian','Play Meridian')])
(dst/'index.html').write_text(page)
print('The Hours Between',large,small,len(scenes),'chapters')
