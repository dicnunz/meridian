"""Cabin spectrum and level checks for the eight four-stroke models."""
from pathlib import Path
import numpy as np,sys,json
root=Path(sys.argv[1]) if len(sys.argv)>1 else Path('qa/works/tmp/dyno')
sr=int(sys.argv[2]) if len(sys.argv)>2 else 48000
stats=[]
for m in range(8):
 d=np.fromfile(root/f'unit{m}.f32',dtype='<f4').reshape(8,sr)
 rows=[]
 for i,stream in enumerate(d):
  v=stream[sr//2:]
  f=np.fft.rfftfreq(len(v),1/sr)
  mag=abs(np.fft.rfft(np.hanning(len(v))*v))**2
  p=mag/mag.sum()
  line=10*np.log10(np.maximum(1e-11,p))
  bands=[0,45,105,220,420,875,1760,3700,9000,24000]
  power=[round(10*np.log10(max(1e-9,p[(f>=x)&(f<y)].sum())),1) for x,y in zip(bands,bands[1:])]
  peaks=np.where((p[1:-1]>p[:-2])&(p[1:-1]>p[2:]))[0]+1
  peaks=peaks[np.argsort(-p[peaks])[:5]]
  weight=12194**2*f**4/((f**2+20.6**2)*np.sqrt((f**2+107.7**2)*(f**2+737.9**2))*(f**2+12194**2))
  level=10*np.log10(max(1e-11,(p*weight**2).sum()*np.mean(v**2)))+2
  strong=[f'{int(f[k])}/{-round(line[k])}' for k in peaks]
  rows.append(dict(weight=round(level,1),power=power,peaks=strong))
  if str(m) in (sys.argv[3] if len(sys.argv)>3 else '156') and i in (0,2,3,4):print(m,i,'%5.1f'%level,' '.join('%3d'%a for a in power),' '.join(strong))
 stats.append(rows)
(root/'spectrum.json').write_text(json.dumps(stats))
