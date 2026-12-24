"""Coalesce identical copies of the temporary test runner height-field. Operates only on disposable files produced by tools/validate.js. Report original metadata for each coalesced duplicate."""
import json,pathlib,os,hashlib,stat,re,filecmp
from shutil import disk_usage
files=json.load(open("work/possible.json"))
def free(): return disk_usage('.').free
def digest(path):
 with path.open('rb') as f:return hashlib.file_digest(f,'sha256').hexdigest()
items=[]
for a,b,n,h in files:
 if re.fullmatch(r'../meridian2/qa/(world|browser)-[a-zA-Z0-9]{6}/terrain\.rgba',b) and n==16777216 and h.startswith('3ef6a4'):
  items.append((pathlib.Path(b),h))
ref,h=items[0]; m=ref.lstat()
assert stat.S_ISREG(m.st_mode) and h==digest(ref)
start=free()
for name,expected in items[1:]:
 if free()>=1740*1024*1024: break
 curr=name.lstat()
 if curr.st_nlink!=1 or (curr.st_mode,curr.st_gid,curr.st_uid)!=(m.st_mode,m.st_gid,m.st_uid):continue
 assert expected==h and filecmp.cmp(ref,name,shallow=False) and digest(name)==h
 temp=name.with_name('.identical_terrain')
 with open('work/terrain-identical.jsonl','a') as out:
  print(json.dumps(dict(original=str(name),shared=str(ref),sha256=h,mtime_ns=curr.st_mtime_ns)),file=out)
 os.link(ref,temp)
 os.replace(temp,name)
 assert os.path.samefile(name,ref)
 if ref.stat().st_nlink>=4 and free()-start < 5*1024*1024:break
print(f'Identical test caches: {ref.stat().st_nlink} with {round((free()-start)/1048576)} MB saved.')
