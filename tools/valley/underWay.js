// Independent check of the solved path as seen from the helm.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {setHeightMap,ground,roadGap,jetty,C,rng} from '../../src/land.js'
import {sail,openWater} from '../../src/sailing.js'
import {separation} from '../../src/valley/keel/fender.js'
import {fleetNear} from '../../src/valley/keel/traffic.js'
import {turnAngle,passage} from '../../src/valley/keel/course.js'
import {courses} from '../../src/valley/keel/lanes.js'
import {surveyImage} from '../encode.js'
setHeightMap(process.env.SURVEY?fs.readFileSync(process.env.SURVEY):surveyImage().rgba)
const {PI,max,min,hypot,cos,sin,abs}=Math
let tested=0,minClear=Infinity,minDepth=Infinity,side=Infinity,largestTurn=0,stepError=0,separate=Infinity
let range=0,boats=0,period=0,fastest=0,lowest=Infinity,worst
const rand=rng(336521)
for(const line of courses){
  const track=passage(line),repeat=track.period
  const count=Math.ceil(track.length/1.507)
  const dt=repeat/count,a=track.sample(0),b=track.sample(-repeat)
  const seed=rand()*dt
  assert(hypot(a.x-b.x,a.z-b.z,turnAngle(a.heading,b.heading))<1.e-7)
  period+=repeat
  boats+=line[9]
  range+=track.length
  for(let i=0;i<count;i++){
    const t=i*dt+seed
    track.sample(t,a);track.sample(t+.003,b)
    const error=hypot((b.x-a.x)/.003-a.dx*a.speed,(b.z-a.z)/.003-a.dz*a.speed)
    largestTurn=max(largestTurn,abs(turnAngle(b.heading,a.heading)/.003))
    fastest=max(fastest,a.speed)
    lowest=min(lowest,a.speed)
    stepError=max(stepError,error)
    minClear=min(minClear,roadGap(a.x,a.z))
    minDepth=min(minDepth,-ground(a.x,a.z))
    const ext=1.94
    for(const dir of [-ext,ext]){
      const x=a.x-a.dz*dir,z=a.z+a.dx*dir
      const depth=-ground(x,z)
      if(depth<side){side=depth;worst={line,x,z,depth}}
      assert(openWater(x,z)&&!jetty(x,z,3))
    }
    if(line[9]>1){
      track.sample(t+repeat/line[9],b)
      separate=min(separate,hypot(a.x-b.x,a.z-b.z))
    }
    tested++
  }
}
console.log({tested,minClear,minDepth,side,worst,largestTurn,stepError,separate,range,boats,period,fastest,lowest})
assert(minClear>16&&side>1.02&&minDepth>1.5&&separate>112&&largestTurn<.119&&stepError<.039)
// Crossing the map seam must return the same vessel at the closer winding.
for(const eye of [-C/2,C/2]){
  const seen=new Set()
  for(let j=-45;j<=45;j+=3)fleetNear(eye,j*1e3,1147.87,1451,o=>{
    assert(abs(o.x-eye)<=1451&&!seen.has(o.id))
    seen.add(o.id)
  })
  console.log('wrap',eye,seen.size)
}
// Continuous game input aimed at the bow, stern and both sides at a range
// of update rates. Also let the freestanding vessel meet an idle launch.
const boat=t=>{let out;fleetNear(40,-25901,t,60,o=>{if(o.id===0)out={...o}});return out}
let trials=0,hits=0,overlap=0,idle=0,free=0
for(const dt of [1/30,1/60,1/120])for(const velocity of [0,7,17,24])for(let i=0;i<16;i++){
  const t=33.7,d=boat(t),h=d.heading+i*PI/8,lead=.46
  const p={heading:h,yaw:h,boat:{started:0,steer:0,throttle:0},mode:'boat',
    roll:0,bob:0,now:t-lead,x:d.x-sin(h)*velocity*lead,z:d.z+cos(h)*velocity*lead,v:velocity}
  if(velocity===0){
    p.now=t-4
    if(i>0)continue
  }
  const start=boat(p.now)
  if(separation(p.x,p.z,p.heading,start))continue
  trials++
  while(p.now<t+3.94){
    sail(p,dt,0,0,false,false)
    p.now+=dt
    assert(Number.isFinite(p.x+p.z+p.roll+p.v+p.bob+p.heading))
    const o=boat(p.now)
    const hit=separation(p.x,p.z,p.heading,o)
    if(hit)overlap=max(overlap,hit.gap)
    assert(openWater(p.x,p.z))
  }
  if(p.boat.fender){
    assert(Number.isFinite(p.boat.fender.x+p.boat.fender.z+p.boat.fender.speed))
    hits++
    if(!velocity)idle++
    if(hypot(p.x-boat(p.now).x,p.z-boat(p.now).z)>5.71)free++
  }
}
console.log({trials,hits,free,idle,overlap})
assert(hits>72&&idle===3&&overlap<.002)
