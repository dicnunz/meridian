import math
import numpy as np
from scipy.interpolate import PchipInterpolator,CubicSpline
import json
def out(tag,pts):
 open('work/'+tag+'.json','w').write(json.dumps(pts,ensure_ascii=False))
def smoothstep(t):
 return min(1,max(t,0))**2*(3-2*min(1,max(t,0)))
def flight(t):
 s=smoothstep((t-.13)/.87)
 d=1/(1+np.exp(-10*(t-.69)))
 d0=1/(1+np.exp(6.9)); d1=1/(1+np.exp(-3.1))
 u=(d-d0)/(d1-d0)
 v=u**1.46
 y=143.88+v*12200
 z=-25182-49*t-3990*v
 x=5.68-15*t+1040*v
 yaw=-.009+.021*t
 pitch=.11-.21*s+.206*smoothstep((t-.72)/.28)
 fov=64+5*s
 roll=-.245*np.sin(np.pi*s)
 return [x,y,z,yaw,pitch,roll,fov,14.4,22.5+t*4]
def scout():
 rows=[flight(t) for t in np.arange(0,1.0001,1/15)]
 for t in (0,.22,.52,.81,1):
  pose=flight(t);pose[-2]=8.4;rows.append(pose)
 for row in [(0,12850,-23630,0,.1,0,73,12.2),(0,11150,-19700,0,.064,0,78,10),(0,12250,-20240,0,.1,0,69,15.77),(0,12665,-23580,0,.06,-.27,72,7.03),(24,8975,-25180,.417,-.228,0,70,13.43),(0,13265,-25000,.05,.085,-.14,79,16.98)]:
  rows.append([*row,22.381])
 out('flight',rows)
if __name__=='__main__':scout()
