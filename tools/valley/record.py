"""Manual progress receipts for a run that may span multiple sessions."""
from datetime import datetime, timezone
import sys, pathlib
root=pathlib.Path(__file__).resolve().parents[2]
p=root/'qa/lab/ledger.tsv'
if len(sys.argv)>1:
 stamp=datetime.now(timezone.utc).replace(microsecond=0).isoformat().replace('+00:00','Z')
 kind=sys.argv[1]
 assert kind in ('record','start','end','pause','resume')
 msg=' '.join(sys.argv[2:]).replace('\t',' ').replace('\n',' ')
 with p.open('a') as f: print(stamp,kind,msg,sep='\t',file=f)
duration=0
active=False
for entry in p.read_text().splitlines():
 iso,kind,state=entry.split('\t')
 t=datetime.fromisoformat(iso)
 if active:duration+=int((t-prev).total_seconds())
 if kind in ('start','resume'):active=True
 if kind in ('pause','end'):active=False
 prev=t
def clock(s):
 h,r=divmod(s,3600); m,s=divmod(r,60)
 return f'{h:02d}h {m:02d}m {s:02d}s'
print(iso,kind,state)
print('Recorded',clock(duration),'of 48 hours, remaining',clock(172800-duration))
