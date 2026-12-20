"""Web companion material from the two published, single-document HTML editions.
Extract existing photographs to allow each panorama to load only its own faces.
"""
import base64, hashlib, json, re, sys
from pathlib import Path
root=Path(__file__).resolve().parent
out=root/'dist'
game=Path(sys.argv[1])
def swap(s,old,new):
    assert old in s,old
    return s.replace(old,new)
def save(folder,encoded,ext):
    raw=base64.b64decode(encoded,validate=True)
    digest=hashlib.sha256(raw).hexdigest()[:22]
    name=folder+'/'+digest+'.'+ext
    if not (out/name).exists() or (out/name).read_bytes()!=raw:
        (out/name).write_bytes(raw)
    return '/'+name
(out/'360').mkdir(exist_ok=True)
(out/'guide').mkdir(exist_ok=True)
def icon(src):
    return swap(src,'<link rel="icon" href="data:,"','<link rel="icon" href="/tour/orbit.svg"')
html=icon((game/'Meridian-Pocket.html').read_text())
tag='<script id="photographs" type="application/json">'
before,rest=html.split(tag)
content,after=rest.split('</script>',1)
plates=json.loads(content)
assert len(plates['views'])==20
for v in plates['views']:
    assert len(v['faces'])==6
    v['preview']=save('360',v['preview'],'webp')
    v['faces']=[save('360',x,'webp') for x in v['faces']]
before=swap(before,"img.src = 'data:image/webp;base64,' + bits","img.src = bits")
before=swap(before,"""  const local =
    location.protocol === 'file:' || ['127.0.0.1', 'localhost', '[::1]'].includes(location.hostname)
""","")
before=swap(before,"""    game.hidden = get('alongside').hidden = !local
    if (local) game.href = 'Meridian.html?' + url""","""    game.hidden = false
    game.href = '/?' + url""")
before=swap(before,'      <small id="alongside" hidden>Keep Meridian.html in the same folder.</small>','')
before=swap(before,'Open <strong>Meridian.html</strong> in the offline package to move through the world yourself.', 'Open the gallery and choose <strong>Play here</strong> to move through the world yourself on a computer with WebGL 2.')
before=swap(before,'<title>Meridian · 360°</title>', '''<title>Meridian · 360°</title>
<meta property="og:title" content="Look around Meridian in 360°">
<meta name="twitter:card" content="summary_large_image">
<meta property="og:image" content="/film/cover.jpg">''')
html=before+tag+json.dumps(plates,separators=(',',':'),ensure_ascii=False)+'</script>'+after
(out/'360/index.html').write_text(html)
guide=icon((game/'Meridian-Field-Guide.html').read_text())
guide=re.sub(r'data:image/(jpeg|webp|png);base64,([a-zA-Z0-9+/=]+)',lambda m:save('guide',m[2],('jpg' if m[1]=='jpeg' else m[1])),guide)
for old,new in [
  ('Open <strong>Meridian.html</strong>','Open <a href="/"><strong>Meridian</strong></a>'),
  ('Open <strong>Meridian-360.html</strong>','Open <a href="/360/"><strong>Meridian 360°</strong></a>'),
  ('For the rendered film, press <b>G</b> during the tour, choose <b>MP4</b> and select <b>Meridian-Travel.mp4</b>. Take control works with either version.',
  'Watch <a href="/film/"><strong>The Hours Between</strong></a> with English captions or play the live tour and take control at any time.'),
  ('Extract the folder. On a Mac, drag Meridian.html into Chrome. Allow time to unpack the terrain and prepare shaders. If files cannot run directly, see the loopback launcher below.',
    'On a computer with WebGL 2, open <a href="/">Meridian</a> in a recent browser. Choose where to start while the world loads. On a Mac, try Chrome with graphics acceleration enabled.'),
  ('Local launcher','Save the game'),
  ('With Python 3.9 or later, open a terminal in the extracted folder. Run <code>python3 play.py --guide</code> on a Mac or Linux, or <code>py play.py --guide</code> on Windows. Leave the terminal open. Press Ctrl+C there to stop.',
    'On the <a href="/download/">download page</a>, choose Prepare download. When the file is verified, save it and open it in a desktop browser. The game and live tour both work offline.'),
  ('The separate 360° gallery uses a 2D canvas. The Pocket version has smaller photographs. For headsets, the optional JPEG set uses 2:1 mono spheres with GPano tags.',
    'Visit the <a href="/360/">360° gallery</a> to turn and listen at twenty viewpoints without WebGL. For a guided visit, watch the <a href="/film/">two-minute film</a>.'),
  ('Full credits, adaptations and licence links are in the Credits folder.', '<a href="/guide/credits.txt">Full credits, adaptations and licences</a>.'),
  ('"Meridian-360.html','"/360/'),('"Meridian.html','"/'),
  ('// This copy of the book is entirely offline. Its only destinations are\n// the printed pages and two neighbouring documents.', '// The index links to guide pages, the game and the photo gallery.'),
  ('</style>','article p a,.intro p a,.tip p a,.credits a,p.small a{color:inherit;text-decoration:underline;text-underline-offset:0.15em}\n</style>'),
]:guide=swap(guide,old,new)
(out/'guide/index.html').write_text(guide)
(out/'guide/credits.txt').write_text('\n\n'.join((game/f).read_text() for f in ['CREDITS.md','THREE-LICENSE.txt','FFLATE-LICENSE.txt']))
print('Web gallery and field guide shell sizes',len(html),len(guide))
