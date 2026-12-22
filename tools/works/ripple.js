import {strict as assert} from 'node:assert'
import {execFileSync} from 'node:child_process'
import {RippleField,rate,pulses} from '../../src/works/filmFlow.js'
import {trajectory,condensate} from '../../src/works/beads.js'
import {weeps,poolSurvey} from '../../src/works/seepage.js'
const image=execFileSync('ffmpeg',['-v','error','-threads','1','-i','assets/cistern.webp','-pix_fmt','rgba','-f','rawvideo','-'],{maxBuffer:1<<24})
const plate=new RippleField(image)
const {resolution:r,width:W,height:H}=poolSurvey
let impacts=0,minInterval=1e6,overlap=0
for(let d of weeps){
  assert.equal(plate.wet(d.x,d.z,0),1)
  assert.equal(plate.wet(d.x,d.z,1),1)
  const arrival=trajectory(d,0),release=trajectory(d,d.fall)
  assert(Math.abs(arrival.height)<1e-8&&arrival.speed<d.vt&&arrival.speed>0)
  assert(Math.abs(release.height-d.y)<1e-7&&release.speed===0)
  let last=-9
  let ticks=[]
  pulses(d,0,3600,(q,t,j)=>{
    minInterval=Math.min(minInterval,t-last)
    assert(t>last+.338)
    if(t-last<d.fall)overlap++
    last=t;ticks.push(j)
  })
  const split=[]
  for(let j=0;j<3600*rate;j++)pulses(d,j/rate,(j+1)/rate,(q,t,k)=>split.push(k))
  assert.deepEqual(split,ticks)
  impacts+=ticks.length
}
console.log({impacts,overlap,minInterval})
const dry=new RippleField(image)
let near=0,wet=0,passed=0
for(let j=36;j<H-36;j+=11)for(let i=12;i<W-12;i+=11){
 const x=(i+.5-W/2)/r,z=(j+.5-H/2)/r
 const a=dry.wet(x,z,0),b=dry.wet(x,z,1)
 if(dry.sample(x,z,0)>.1)near++
 if(a>.5)wet++
 if(b+.081<a)throw Error('Rain dried a tile at '+x+' '+z)
 passed++
}
assert(near>3000&&wet/near>.12&&wet/near<.39)
const stats=(q)=>{
 const buf=q.current
 let peak=0,ene=0
 for(let i=0;i<buf.length;i++){
   const amp=buf[i]
   peak=Math.max(peak,Math.abs(amp));ene+=amp*amp
   if(!q.tension[i]&&Math.abs(amp)>.0001)throw Error('Wave outside wet area')
 }
 return [peak,ene]
}
for(const n of [288,224,160]){
 const q=new RippleField(image,n)
 q.locate(3.43,18,0,true)
 q.drop(weeps[0])
 let power=0,peak=0
 for(let j=0;j<98;j++){
   q.integrate()
   if(!j||j===5||j===38||j===97){
     const [a,e]=stats(q)
     peak=Math.max(peak,a)
     if(j===5)power=e
     assert(Number.isFinite(e))
     if(j===97)assert(e<power*.081)
   }
 }
 assert(peak>.14&&peak<5.33)
 q.update(3.43,18,5,0)
 const powerBefore=stats(q)[1]
 q.sole(3.43,18,1,1,5.018,3.64,0)
 q.update(3.43,18,5.051,0)
 const before=stats(q)[1]
 q.update(3.94,18,5.051,0)
 const moved=stats(q)[1]
 assert(before>powerBefore+.25)
 assert(Math.abs(before-moved)<1e-4)
 q.update(3.43,18,5.051,0)
 assert(Math.abs(stats(q)[1]-before)<1e-4)
 q.update(3.43,18,0,.28)
 assert(!q.queued.length)
 // Fixed-clock propagation is independent of presentation frequency.
 const fast=new RippleField(image,n),slow=new RippleField(image,n)
 const at=(a,t)=>a.update(3.43,18,t,.281)
 for(let j=0;j<=12*144;j++){at(fast,j/144);if(j%6===0)at(slow,j/144)}
 assert.deepEqual(fast.current,slow.current)
 assert.deepEqual(fast.slope,slow.slope)
 const cost=[]
 for(let j=0;j<601;j++){
    if(j%29===0)fast.sole(3.48,18,j*.047,j%2?1:-1,12+j/60,3,.284)
    let a=performance.now()
    at(fast,12+j/60)
    cost.push(performance.now()-a)
 }
 cost.sort((a,b)=>a-b)
 console.log({n,passed,wet,peak,before,moved,energy:stats(fast)[1],cells:fast.count,median:cost[300],p95:cost[570]})
}

// End-to-end particle upload. Tie the fastest drop to the start of the
// wave, follow a camera through the window boundaries and change weather.
let first
pulses(weeps[0],3.36,4.469,(d,time)=>{first=time})
const viewer={x:3.43,y:1.68,z:18}
const particles=condensate()
particles.update(viewer,first-.005,plate)
const g=particles.geometry
const match=(pred)=>{
 for(let i=0;i<g.instanceCount;i++){
   const q=g.attributes.dropSite
   if(pred(q.getX(i),q.getY(i),q.getZ(i),q.getW(i)))return true
 }
 return false
}
assert(match((x,y,z,r)=>Math.abs(x-3.43)<.002&&Math.abs(z-18)<.002&&y<.058&&r>.003))
particles.update(viewer,first+.058,plate)
assert(match((x,y,z,r)=>Math.hypot(x-3.43,z-18)<.16&&y<.103&&r<.0037))
const test=new RippleField(image,224)
let live=0,maxUse=0
for(let i=0;i<2480;i++){
 const t=i/75,x=4.483+1.167*Math.sin(t),z=18-1.209*t,weather=.46+.45*Math.sin(t*.197)
 if(i%21===0)test.sole(x,z,t,i%2?1:-1,t,4,weather)
 if(test.update(x,z,t,weather))live++
 particles.update({x,y:1.72,z},t,test)
 maxUse=Math.max(maxUse,particles.geometry.instanceCount)
 if(!(i%27)){
   const [peak]=stats(test)
   assert(peak<5.41)
   assert.equal(new Set(test.cells.subarray(0,test.count)).size,test.count)
 }
}
assert(live>320&&maxUse>=20)
console.log({live,maxUse})
