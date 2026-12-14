from pathlib import Path
import sys,json,statistics
def report(path):
 rows=[json.loads(l) for l in path.read_text().splitlines() if l]
 if not rows:return
 print(path.parent,len(rows),'locations',len(set((r['i'],r['j']) for r in rows)),'runtime',round(sum(r['ms'] for r in rows)*.001))
 for key in ['ms','tris','mem','textures','mean','sd','white','black']:
  a=[r[key] for r in rows];s=sorted(a)
  print(key,'min',s[0],'median',s[len(a)//2],'p95',s[int(len(s)*.95)],'max',s[-1],'/ id',a.index(s[-1]))
 print('anomalies',[r['n'] for r in rows if r['context'] or r['error'] or r['black']>.5 or r['white']>.5 or r['sd']<3 or r.get('failures')])
for p in Path('qa').glob('*/results.ndjson'):report(p)
