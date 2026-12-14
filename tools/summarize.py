from pathlib import Path
import json,sys
def summary(p):
 rows=[json.loads(l) for l in p.read_text().splitlines() if l.endswith('}')]
 if not rows: return
 print(p.parent.name,'renders',len(rows),'locations',len(set((r['i'],r['j']) for r in rows)),'seconds',round(sum(r['ms'] for r in rows)/1000))
 print('pass     n  clock met    alt    mean minsd   ms50   ms95 peakMB maxgeo flags')
 for index in sorted(set(r['pass'] for r in rows)):
  a=[r for r in rows if r['pass']==index]; r=a[0]
  flags=[v['n'] for v in a if v['context'] or v['error'] or v['black']>.5 or v['white']>.5 or v['sd']<3 or v.get('failures')]
  timing=sorted(v['ms'] for v in a)
  print('%4d %5d %6.1f %3d %6d %7.1f %5.1f %6d %6d %6d %6d %3d'%(index,len(a),r['hour'],r['weather'],r['alt'],sum(v['mean'] for v in a)/len(a),min(v['sd'] for v in a),timing[len(a)//2],timing[int(.95*len(a))],max(v.get('heap',0) for v in a),max(v['mem'] for v in a),len(flags)),flags[:8] if flags else '')
 print('webgl or script failures',sum(bool(r['error'] or r['context'] or r.get('failures')) for r in rows))
for path in sorted(Path('qa').glob('*/results.ndjson')):summary(path)
