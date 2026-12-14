import subprocess as sp, json,hashlib,pathlib,concurrent.futures
def get(n):
 try:
  def curl(url):return sp.check_output(['curl','-fsSL','--max-time','45',url])
  data=json.loads(curl('https://api.polyhaven.com/files/'+n))['Diffuse']['1k']['jpg']
  f=curl(data['url'])
  assert hashlib.md5(f).hexdigest()==data['md5']
  pathlib.Path('assets/'+n+'.jpg').write_bytes(f)
  print(n,len(f))
 except Exception as e:print(n,e)
with concurrent.futures.ThreadPoolExecutor(4) as ex:list(ex.map(get,'aerial_grass_rock grass_ground asphalt_02 gravel_road bark_brown_02 oak_wood_planks grey_roof_01 aerial_rocks_01'.split()))
