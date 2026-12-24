from route import *
def rise(t,version=1):
 # Pull out from the gate. Ease the yaw at the zenith so the spoke matches the clock.
 c=smoothstep(t)
 a=1/(1+np.exp(-9.26*(t-.642)))
 start=1/(1+np.exp(9.26*.642))
 end=1/(1+np.exp(-9.26*(1-.642)))
 z0=(a-start)/(end-start)
 v=z0**1.68
 y=143.35+v*11342
 z=-25181-18*t+4480*v
 x=5.78-11.44*t+134*v
 yaw=-.034*(1-c)
 pitch=.123-.26*smoothstep((t-.24)/.5)+.14*smoothstep((t-.63)/.37)
 fov=65+3*c
 roll=-.36*np.sin(np.pi*c)
 hour=14.9
 if version==2:
  hour=8.59
  roll=.289*np.sin(np.pi*c)**1.5
  z=-25181-31*t+930*v
  fov=65-6*c
  pitch=.125-.25*smoothstep((t-.24)/.5)+.15*smoothstep((t-.63)/.37)
 return [x,y,z,yaw,pitch,roll,fov,hour,21+t*4]
out('approach',[rise(t,i) for i in [1,2] for t in np.linspace(0,1,13)])
def horizon(t):
 x,y,z,yaw,pitch,roll,fov,hour,clock=rise(t,1)
 f=smoothstep((t-.48)/.52)
 return [x,y,z,yaw-.007*f,pitch-.094*f,roll*.86,fov+f*1.5,8.35,18.62+t*4]
out('up',[horizon(t) for t in np.linspace(0,1,115)])
