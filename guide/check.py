"""Check field-guide navigation, page bounds and game map labels."""
from pathlib import Path
import json, argparse, re
import pymupdf as fitz

folder=Path(__file__).resolve().parent
parser=argparse.ArgumentParser()
parser.add_argument('file',nargs='?',type=Path,default=folder/'Meridian-field-guide.pdf')
parser.add_argument('out',nargs='?',type=Path,default=Path('qa/pages'))
parser.add_argument('--scale',type=float,default=1.55)
args=parser.parse_args()
args.out.mkdir(exist_ok=True,parents=True)
data=json.loads((folder/'atlas.json').read_text())
doc=fitz.open(args.file)
toc=doc.get_toc()
assert doc.page_count==16
assert [entry[2] for entry in toc]==list(range(1,17))
all_links=0
issues=[]
targets={}
destinations={p.xref:p.number+1 for p in doc}
for page in doc:
    i=page.number+1
    spans=[s for b in page.get_text('dict',flags=0)['blocks'] for line in b.get('lines',[]) for s in line['spans']]
    for s in spans:
        if not page.rect.contains(fitz.Rect(s['bbox'])):issues.append((i,'text overflow',s['text']))
    text=page.get_text()
    if '\ufffd' in text:issues.append((i,'invalid glyph'))
    links=page.get_links()
    all_links+=len(links)
    pages=[]
    for a in links:
        # Fit destinations may be reported as named links by MuPDF.
        # Check the actual indirect page reference and fit mode.
        kind,raw=doc.xref_get_key(a['xref'],'Dest')
        match=re.fullmatch(r'\[(\d+) 0 R\s*/Fit\]',raw)
        target=destinations.get(int(match.group(1))) if match else None
        if kind!='array' or target is None:issues.append((i,'bad link',a))
        pages.append(target)
        if i in [2,3]:
            title=doc.xref_get_key(a['xref'],'Contents')[1]
            targets.setdefault(title,[]).append(target)
        if not page.rect.contains(a['from']):issues.append((i,'bad area',a))
    if i==2:
        assert len(links)==37
        words=page.get_text('words')
        by_name={p['name']:p['id'] for p in data['places']}
        ids=[]
        for a in links:
            label=doc.xref_get_key(a['xref'],'Contents')[1]
            if label not in by_name:continue
            # Each printed ID should hit the destination named by its link.
            tile=a['from']
            badge=[w[4] for w in words if tile.contains(fitz.Point((w[0]+w[2])/2,(w[1]+w[3])/2))]
            if badge!=[str(by_name[label]).zfill(2)]:issues.append((i,'wrong badge',label,badge))
            ids.extend(badge)
        if sorted(map(int,ids))!=list(range(1,35)):issues.append((i,'map IDs',ids))
    if i==3:
        assert len(links)==37
        for d in data['places']:
            if d['name'] not in text:issues.append((i,'index',d['name']))
    if i>1 and not all(j in pages for j in [2,3,16]):issues.append((i,'footer'))
    page.get_pixmap(matrix=fitz.Matrix(args.scale,args.scale),annots=False).save(args.out/f'{i:02d}.png')
    print(i,len(links),'links,',len(text.split()),'words.')
for d in data['places']:
    v=targets.get(d['name'],[])
    if len(v)!=2 or v[0]!=v[1] or not 4<=v[0]<=14:issues.append(('destination',d['name'],v))
print(len(toc),'outline entries,',all_links,'links,',len(issues),'issues.')
for issue in issues:print(issue)
assert not issues

