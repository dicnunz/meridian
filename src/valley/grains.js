// A short contact history drives both the transient deformation of
// standing water and the particles thrown out from the edge of the boot.
// Surface coordinates stay in survey precision until the final upload.
import { wrap } from '../land.js'
import { impactLevel } from './rebounds.js'
const { min, max, sin, cos, sqrt, abs, exp, PI } = Math
import {wetReach} from './footWave.js'
export const scatterLimit = 328
export const loose = { splash:0, snow:1, sand:2, shale:3, leaves:4, grass:5 }
const travel = []
const unit = v => min(1, max(0, v))
const rnd = (()=>{
  let n = 0x71cd12
  return () => ((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296)
})()
const seq=Array.from({length:257},()=>{
  const angle=2*PI*rnd(),dir=2*PI*rnd()
  return {x:cos(angle),z:sin(angle),spin:dir,rx:cos(dir),rz:sin(dir),
    grain:rnd(),lift:rnd(),sway:rnd(),heel:rnd(),lag:rnd(),fill:rnd(),roll:rnd(),aim:rnd()}
})
export function clearScatter(){ travel.length=0 }
export function disturb(s, groundY, terrain, high=false){
  const type=s.groundType
  const wet=s.wet
  const tidal=type==='shore'
  const hard=type==='road'||type==='tile'||type==='wood'
  const water=tidal?1:hard?unit((wet-.14)*1.49):0
  let kind=water>0?loose.splash:type==='snow'?loose.snow:type==='sand'?loose.sand:
    type==='gravel'?loose.shale:type==='leaves'?loose.leaves:type==='grass'?loose.grass:-1
  if(kind===-1||s.kind===7)return
  const center=terrain(s.x,s.z)
  // Avoid catching particles on an entirely different floor, high
  // bridge, shelf or retaining wall below the foot.
  const drop=center-groundY
  if(!Number.isFinite(drop)||abs(drop)>.876||high)return
  const level=abs(drop)<.126?center:groundY
  const dx=terrain(wrap(s.x+.177),s.z)-terrain(wrap(s.x-.177),s.z)
  const dz=terrain(s.x,s.z+.177)-terrain(s.x,s.z-.177)
  const gx=Number.isFinite(dx)&&abs(dx)<.201?dx/.354:0
  const gz=Number.isFinite(dz)&&abs(dz)<.201?dz/.354:0
  const y=impactLevel(s.x,s.z,level)
  const advance=sin(s.angle),across=cos(s.angle)
  const flow=unit(max(s.landing||0,1.08*s.impulse-.209))
  const k=(abs(Math.round(s.time*977)+197*s.side+13*(s.serial||0)))%257
  if(travel.length&&travel[0].time>s.time+.02)clearScatter()
  travel.unshift({kind,flow,x:s.x,y,z:s.z,time:s.time,speed:s.speed,side:s.side,k,water,
    landing:s.landing||0,advance,across,gx,gz,wet})
  if(travel.length>12)travel.length=12
}
const weight=[1,1.357,1.98,2.4,.916,1.126]
const radius=[.00261,.00383,.00205,.00431,.0091,.0042]
// Evaluate a throw directly in time. The landing plane is sampled
// at the point of departure. Heavier material has a short second
// flight with a smaller tangential speed on contact.
export function scuffSamples(c,age,emit,fast=false){
  const {kind,flow,water,k,advance:u,across:v}=c
  const liquid=kind===0,flake=kind===4||kind===5
  const fade=liquid?water:kind===1?.934:kind===2||kind===3?1-.476*c.wet:1
  const want=liquid?61:flake?14:31
  const n=min(want,Math.ceil((fast?.647:1)*want*(.218+.931*flow)*fade))
  let count=0
  for(let i=0;i<n;i++){
    const q=seq[(k+71*i)%257]
    const front=q.heel>.464
    const lever=front?.077:-.081
    const t=age-q.lag*.039-(front?.061*(1-c.landing*.8):0)
    if(t<0)continue
    const f=(.391+.729*flow)
    const size=radius[kind]*(.317+.923*q.grain*q.grain)
    const along=lever+.063*q.z
    const side=.055*q.x
    const contactX=u*along+v*side,contactZ=-v*along+u*side
    const impulse=f*(.139+q.lift**2.13*1.53)/sqrt(weight[kind])
    const eject=f*(.197+.741*q.sway)
    const kick=-.237*.61*c.speed*(1-q.roll)*(front?.381:.69)
    const vx=eject*(u*q.z+v*q.x)+u*kick
    const vz=eject*(u*q.x-v*q.z)-v*kick
    const g=flake?5.77:9.81
    const duration=2*impulse/g
    const impact=t-duration
    let height=t*(impulse-.5*g*t),vy=impulse-g*t,drag=1,distance=t,opacity=fade
    if(impact>0){
      if(liquid||kind===1)continue
      const rebound=impulse*(.128+.271*q.roll)
      const dt=min(2*rebound/g,impact)
      drag=dt>=2*rebound/g?0:.473
      distance=duration+dt*.473
      height=dt*(rebound-.5*g*dt)
      vy=drag>0?rebound-g*dt:0
      opacity*=unit((.706-t)*3.83)
    }
    if(t>.709||opacity<.005)continue
    if(flake){
       const a=exp(-2.275*distance)
       distance=(1-a)/2.275
       drag*=a
       opacity*=.941
    }
    const x=contactX+vx*distance,z=contactZ+vz*distance
    const worldY=c.y+c.gx*x+c.gz*z+max(.0,height)+size*.771
    const spin=q.spin+(q.aim-.5)*51*distance
    const flat=flake?cos(q.spin+distance*23.641)*drag:0
    emit(wrap(c.x+x),worldY,c.z+z,size,drag*vx,vy,drag*vz,kind,opacity,q.fill,spin,flat)
    count++
  }
  return count
}
export function recent(eye,now,wave,head,put,fast=false){
  let wet=0,count=0
  for(const c of travel){
     const age=now-c.time
     if(age<0||age>.91)continue
     const dx=wrap(c.x-eye.x),dz=c.z-eye.z
     if(dx*dx+dz*dz+(c.y-eye.y)**2>76)continue
     if(c.water>.012&&wet<wetReach){
        wave.set([dx,dz,age,c.water*(.419+.823*c.flow)],4*wet)
        head.set([c.advance,-c.across,c.side,c.landing],4*wet)
        wet++
     }
     if(age<.709&&count<scatterLimit)count+=scuffSamples(c,age,put,fast)
  }
  return wet
}
