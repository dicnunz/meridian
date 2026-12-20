"""Package Meridian's exact standalone release for the web, preserving the original engine and data.
Run python3 glass.py <Meridian.html>. Both editions use relative URLs on the same origin.
"""
import base64, hashlib, json, re, sys
from pathlib import Path
root=Path(__file__).resolve().parent
out=root/'dist'
content=out/'glass'
content.mkdir(exist_ok=True)
sha=lambda value:hashlib.sha256(value).hexdigest()
release=Path(sys.argv[1]).read_bytes()
assert sha(release)=='0de1a6b94d409240104cbf824698af464cec9f6788a28647496da0325dec8990'
origin=''
def emit(suffix,data,kind=''):
    digest=sha(data)
    path='glass/'+kind+digest[:22]+suffix
    if not (out/path).exists() or (out/path).read_bytes()!=data:
        (out/path).write_bytes(data)
    return dict(path='/'+path,length=len(data),sha=digest)
prefix,raw=release.split(b'<script>/*\n# Meridian credits',1)
licenses,raw=(b'/*\n# Meridian credits'+raw).split(b'const files=',1)
values,js=raw.split(b';const WORKSHOP_SOURCE=',1)
js,post=js.rsplit(b'</script>',1)
js=b'const WORKSHOP_SOURCE='+js
data={}
for pair in (b'files='+values).split(b';const '):
    key,member=pair.split(b'=',1)
    assert re.fullmatch(rb'[a-zA-Z]+',key)
    data[key.decode()]=json.loads(member)
images=[]
def store_image(m):
    kind=m[1].decode('ascii')
    raw=base64.b64decode(m[2],validate=True)
    item=emit('.jpg' if kind=='jpeg' else '.'+kind,raw,'entry-')
    item['mime']='data:image/'+kind+';base64,'
    images.append(item)
    return ('@@COVER%d@@'%(len(images)-1)).encode()
tokenized=re.sub(rb'data:image/([\w-]+);base64,([A-Za-z0-9+/=]{4096,})',store_image,prefix)
assert len(images)==4
head=emit('.bin',tokenized+b'<script>'+licenses,'shell-')
binary=bytearray()
def pack(value):
    if isinstance(value,dict):return {k:pack(v) for k,v in value.items()}
    if isinstance(value,list):return [pack(v) for v in value]
    if not isinstance(value,str):return value
    mime,encoded=value.split(',',1) if value.startswith('data:') else ('',value)
    b=base64.b64decode(encoded,validate=True)
    assert base64.b64encode(b).decode()==encoded
    idx=len(binary)
    binary.extend(b)
    return dict(asset=dict(prefix=(mime+',') if mime else '',offset=idx,length=len(b)))
layout=pack(data)
size=2*1024**2
parts=[emit('.bin',binary[i:i+size]) for i in range(0,len(binary),size)]
prelude=licenses+b'window.startMeridian = function({'+','.join(data).encode()+b'}) {\n'
program=prelude+js+b'\n}\n'
code=emit('.js',program,'engine-')
m=dict(parts=parts,layout=layout,head=head,code=code,images=images,jsAt=len(prelude),jsLength=len(js),
    tail='</script>'+post.decode(),fileBytes=len(release),fileSha=sha(release),
    integrity='sha256-'+base64.b64encode(hashlib.sha256(program).digest()).decode())
transfer=(root/'glass-transfer.js').read_text().replace('__RELEASE__',json.dumps(m,separators=(',',':')).replace('</','<\\/'))
assert '</script>' not in transfer
markup=tokenized.decode()
for i,img in enumerate(images):
    markup=markup.replace('@@COVER%d@@'%i,img['path'])
def replace(marker,html):
    global markup
    assert markup.count(marker)==1,marker
    markup=markup.replace(marker,html)
replace('href="data:,"','href="/tour/orbit.svg" type="image/svg+xml"')
cover=emit('.jpg',(root/'release-cover.jpg').read_bytes(),'bellwether-')
meta=f'''
    <meta name="description" content="Explore a rotating world 100 km long. Visit Bellwether, fly over the farmlands or sail the Lantern Islands. Play in your browser or save the whole game in one file.">
    <meta name="theme-color" content="#0b151e">
    <meta property="og:title" content="Meridian · The Glass Quarter">
    <meta property="og:type" content="website">
    <meta property="og:url" content="{origin}/">
    <meta property="og:description" content="A 9,425 km² world in a single HTML file. Play in your browser or take it offline.">
    <meta property="og:image" content="{origin}{cover['path']}">
    <meta property="og:image:alt" content="Two luminous humpback whales above the streets of Bellwether at night.">
    <meta name="twitter:card" content="summary_large_image">
    <meta name="twitter:title" content="Meridian · The Glass Quarter">
    <meta name="twitter:image" content="{origin}{cover['path']}">
    <meta name="twitter:image:alt" content="A humpback whale and calf drawn in lights above Bellwether.">
    <meta name="twitter:description" content="Explore a 9,425 km² world in a single HTML file.">
    <style>{(root/'glass.css').read_text()}</style>
  </head>'''
replace('</head>',meta)
links='''<div class="releaseBar"><nav aria-label="Other ways to explore" class="releaseNav">
 <a href="/360/" target="_blank" rel="noopener" aria-label="Look around in 360 degrees" title="Look around 20 locations in 360 degrees">360°<span> views</span></a>
 <a href="/film/" target="_blank" rel="noopener" title="Watch the film" aria-label="Watch the film"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor"><circle cx="12" cy="12" r="9"/><path d="m10 7.8 6.5 4.2-6.5 4.2z" stroke="none" fill="currentColor"/></svg><span>Watch film</span></a>
 <a href="/download/" target="_blank" rel="noopener" title="Download the game" aria-label="Download the game"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 2v13m-5-5 5 5 5-5M4 16v4h16v-4"/></svg><span>Download</span></a>
</nav>'''
replace('<button id="arrivalSound"',links+'<button id="arrivalSound"')
replace('  </div>\n  <div class="arrivalPanel">','  </div></div>\n  <div class="arrivalPanel">')
replace('Reading terrain and textures</small>','Loading Meridian</small><button hidden id="download-again" type="button">Try again</button><span id="network-line" aria-hidden="true"></span>')
replace('  <noscript>Enable JavaScript to explore Meridian.', '''  <div class="releaseChoices">
    <a href="/360/">Explore 20 places in 360°</a>
    <a href="/film/">Watch the film</a>
  </div>
  <noscript>Enable JavaScript to explore Meridian.''')
replace('<h3>Field guide</h3>','''<h3>Field guide</h3>
      <nav aria-label="Meridian editions" class="releaseRead">
        <a href="/guide/" target="_blank" rel="noopener">Read guide</a>
        <a href="/360/" target="_blank" rel="noopener">360° views</a>
        <a href="/film/" target="_blank" rel="noopener">Watch film</a>
        <a href="/download/" target="_blank" rel="noopener">Download game</a>
        <a href="/first/" target="_blank" rel="noopener">First edition</a>
      </nav>''')
(out/'index.html').write_text(markup+'<script>'+transfer+'</script>'+post.decode())
(out/'download').mkdir(exist_ok=True)
(out/'download'/'index.html').write_text((root/'offline.html').read_text().replace('__SKY__',images[2]['path']).replace('__TRANSFER__',transfer))
print(f'{len(parts)} verified asset packages · {len(binary)} asset bytes · {len(program)} code bytes · {len(markup)} shell characters')
