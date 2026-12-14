"""Prepare a buildless static site from the original Meridian offline page."""
import json, base64, hashlib
from pathlib import Path
from sys import argv
root=Path(__file__).resolve().parent
out=root/'dist'
out.mkdir(exist_ok=True)
original=Path(argv[1]).read_bytes()
expected='8c03d823ab2e845e7474b1d1e82907a9cda94833cdb64b6b56fd8e43074d49bd'
sha=lambda v:hashlib.sha256(v).hexdigest()
assert sha(original)==expected
html,src=original.rsplit(b'<script>',1)
body,foot=src.rsplit(b'</script>',1)
license,parts=body.split(b'const files=',1)
args,program=parts.split(b';(()=>{',1)
args=b'files='+args
program=b'(()=>{'+program
files={}
for decl in args.split(b';const '):
    k,v=decl.split(b'=',1)
    files[k.decode()]=json.loads(v)
binary=bytearray()
def encode(x):
    if isinstance(x,list): return [encode(v) for v in x]
    if isinstance(x,dict): return {k:encode(v) for k,v in x.items()}
    if not isinstance(x,str): return x
    prefix,text=x.split(',',1) if x.startswith('data:') else ('',x)
    start=len(binary)
    decoded=base64.b64decode(text,validate=True)
    assert base64.b64encode(decoded).decode()==text
    binary.extend(decoded)
    return dict(asset=dict(prefix=prefix+',' if prefix else '',offset=start,length=len(decoded)))
layout=encode(files)
chunks=[]
size=2*1024**2
for start in range(0,len(binary),size):
    part=binary[start:start+size]
    path='asset-'+sha(part)[:20]+'.bin'
    (out/path).write_bytes(part)
    chunks.append(dict(path=path,size=len(part),sha256=sha(part)))
recovered=b''.join((out/p['path']).read_bytes() for p in chunks)
def decode(x):
    if isinstance(x,list): return [decode(v) for v in x]
    if isinstance(x,dict) and 'asset' in x:
        a=x['asset']
        return a['prefix']+base64.b64encode(recovered[a['offset']:a['offset']+a['length']]).decode()
    if isinstance(x,dict): return {k:decode(v) for k,v in x.items()}
    return x
assert decode(layout)==files
program=license+b'window.startMeridian = function({'+','.join(files).encode()+b'}) {\n'+program+b'\n}\n'
js='habitat-'+sha(program)[:20]+'.js'
(out/js).write_bytes(program)
manifest=dict(pieces=chunks,layout=layout,program=js,sri='sha256-'+base64.b64encode(hashlib.sha256(program).digest()).decode())
script=(root/'loader.js').read_text().replace('__INDEX__',json.dumps(manifest,separators=(',',':')))
html=html.replace(b'</head>',b'''<style>
#download-again{border-radius:40px;padding:10px 20px;border:1px solid #ffffff80;background:#122531e8;color:#fff;font:500 15px Arial,sans-serif;cursor:pointer}
#download-again:focus-visible{outline:3px solid #ffda94}
#arrival-line{height:3px;width:0;position:absolute;bottom:0;left:0;background:#ffcf84;transition:width .15s ease}
#loadmsg{max-width:min(75vw,440px);line-height:1.5}
.cinema-link{display:inline-flex;align-items:center;color:#ffda94;text-underline-offset:.3em;font-size:14px;min-height:42px}
.cinema-link:hover,.cinema-link:focus-visible{color:white}
#loading .cinema-link{padding:0 16px;border-radius:24px;border:1px solid #ffffff65;background:#08151ebf;text-decoration:none;color:#fff;white-space:nowrap}
@media(min-aspect-ratio:1/1){#loading .cinema-link{margin-left:auto}}
@media(max-width:620px) and (orientation:landscape){#loading .mission{display:none}#loading .approachInfo{flex-wrap:wrap;gap:6px}}
.statusLine:has(#download-again:not([hidden])){flex-wrap:wrap}
@media(max-width:750px){.statusLine:has(#download-again:not([hidden])) .beacon{display:none}}
</style></head>''')
html=html.replace(b'Reading terrain and textures</small>',b'Loading Meridian</small><button id="download-again" type="button" hidden>Retry</button><span id="arrival-line" aria-hidden="true"></span>')
html=html.replace(b'<div id="loading">',b'<div id="loading"><noscript>Enable JavaScript to start Meridian.</noscript>')
film_link=b'<a class="cinema-link" href="tour/" target="_blank" rel="noopener">Watch cinematic tour</a>'
for el in [b'<span class="mission">ORBITAL HABITAT</span>',b'<h3>Field guide</h3>']:
    assert html.count(el)==1
    html=html.replace(el,el+film_link)
html+=b'<script>'+script.encode()+b'</script>'+foot
(out/'index.html').write_bytes(html)
print(len(chunks),'separate files,',len(recovered),'bytes,',len(html),'bytes of HTML, original assets checked.')
print(js,len(program),sha(html))

