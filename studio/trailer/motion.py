import json,math
from edl import *
def motion():
 for c in cuts:
  if c.video or c.reel=='TITLE':continue
  file=T/'release'/'camera'/(c.reel+'.jsonl')
  if not file.exists():continue
  items={v['index']:v for v in map(json.loads,file.read_text().splitlines())}
  a=[]
  for i in range(c.start,c.start+c.count):
   if i not in items:break
   a.append(items[i])
  if len(a)<3:continue
  distance=sum(math.dist(j['eye'],k['eye'])for j,k in zip(a[1:],a))
  d=[math.dist(j['eye'],k['eye'])*30 for j,k in zip(a[1:],a)]
  angular=[math.degrees(math.hypot(math.remainder(j['v']['yaw']-k['v']['yaw'],2*math.pi)*math.cos(j['v']['pitch']),j['v']['pitch']-k['v']['pitch']))*30 for j,k in zip(a[1:],a)]
  print('%s %d consecutive frames. %.2fm travelled, %.2f–%.2f m/s; angular peak %.2f deg/s, focal range %.2f to %.2f mm. First and last eye %.2f and %.2f.'%(c.name,len(a),distance,min(d),max(d),max(angular),min([v['v']['mm'] for v in a]),max([v['v']['mm'] for v in a]),a[0]['eye'][1],a[-1]['eye'][1]))
  assert all(abs(j['clock']-j['v']['time'])<.00001 for j in a)
if __name__=='__main__':motion()
