import assert from 'node:assert/strict'
import {crestAt,quays,pointPressure,breakers,sails} from '../../src/valley/audio/waterEar.js'
import {C,wrap} from '../../src/land.js'
import {fleetNear} from '../../src/valley/keel/traffic.js'
import {lakeAt} from '../../src/swell.js'
import {surroundings} from '../../src/valley/audio/air.js'
import {audioFrames} from '../../src/valley/audio/table.js'
const {max,min,abs,sin,cos,hypot,PI}=Math
let crests=0,peak=0,slope=0,travel=0,top=0,count=0,span=0
for(let q of quays){
 const {x,z}=q
 for(let hz of [10,24,60]){
   const step=1/hz,t0=434.318,storm=.873
   for(let k=0;k<72*hz;k++){
     const t=t0+k*step,b=t-step
     const hit=crestAt(x,z,b,t,storm)
     if(!hit)continue
     const {when,height}=hit
     assert(when<=t&&when>=b)
     const l=lakeAt(x,z,when-.0001,storm)
     const m=lakeAt(x,z,when,storm)
     const r=lakeAt(x,z,when+.0001,storm)
     crests++
     slope=max(slope,abs(l.height-r.height)/.0002)
     peak=max(peak,abs(m.height-height))
     top=max(top,height)
     span+=hit.level
   }
 }
}
const a={x:17,y:3,z:61}
for(let i=0;i<73614;i++){
  const angle=i*.117
  const x=a.x+25*sin(angle),z=a.z-24*cos(angle),y=a.y+2.13*sin(angle*.37)
  const l=pointPressure(x,y,z,a,0,37),r=pointPressure(x-C,y,z,a,PI,37)
  assert(l&&r)
  travel=max(travel,abs(l.d-r.d),abs(l.pan+r.pan),abs(l.forward+r.forward))
}
assert(crests>4400&&peak<1e-10&&slope<.0041&&travel<1e-8)
console.log({points:quays.length,crests,peak,slope,travel,top,span})
const wait={x:24.1512,y:4.677,z:-25861.87},terrain=surroundings(wait)
const tallies=[]
for(let rate of [15,30,60,144]){
 let events=[],marks=new Map()
 const add=(key,x,y,z,t,power,v,j,radius,reach)=>{
    assert(power>=0&&power<.68&&v>0&&Number.isInteger(j))
    assert([x,y,z,t,power,v,j,radius,reach].every(Number.isFinite))
    events.push([key,x,y,z,t,j])
    marks.set(key,(marks.get(key)??0)+1)
 }
 for(let i=0;i<53*rate;i++){
    const t=16+i/rate,last=t-1/rate
    breakers(wait,last,t,0,terrain,add)
    fleetNear(wait.x,wait.z,t,79,o=>sails(o,last,t,0,add))
 }
 const stats=Object.fromEntries(marks)
 assert(stats.swash>40&&stats.tackle>1&&stats.canvas>1)
 tallies.push(stats)
 const before=events.length
 breakers(wait,1,9,0,terrain,add)
 breakers(wait,5,5,0,terrain,add)
 breakers(wait,7,5,0,terrain,add)
 assert.equal(events.length,before)
}
console.log(tallies)
for(let t of tallies.slice(1))for(const k of Object.keys(t))assert(abs(t[k]-tallies[0][k])<=1)
const notes=audioFrames()
for(let a of notes){
 let p=0,k=0,delta=0
 for(let i=0;i<a.length;i++){
   p+=a[i]**2
   k=max(k,abs(a[i]))
   if(i)delta=max(delta,abs(a[i]-a[i-1]))
 }
 const rms=Math.sqrt(p/a.length)
 assert(k<.91&&delta<.954&&rms>.012&&rms<.161)
}
console.log('samples',notes.reduce((s,x)=>s+x.length,0))
