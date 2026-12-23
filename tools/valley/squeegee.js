import assert from 'node:assert/strict'
import {WaterBlade,stroke,pivots,lengths,layout} from '../../src/motors/cabin/sweep.js'
import {Runnels} from '../../src/valley/runnels.js'
const tau=Math.PI*2
const {axisX,axisY,meter}=layout
const blade=new WaterBlade()
const r=new Runnels(85481,blade)
const start=200943.1181
let worst=0,spill=0,water=0,late=0,seen=0,under=0
let maxRate=0,accel=0,brake=0,passes=0
let fresh=0,old=0
let dist=0,sliding=0,tracks=0
const side=new Uint8Array(512*512)
const bladeSwept=[0,0]
for(let j=0;j<15830;j++){
 const now=start+j/60,wet=j<7977?.758+.233*Math.cos(now*.501):j<8878?.136:j<11218?1:0
 const V=22+20.5*Math.sin(now*.457)
 const previous=blade.sweep
 const theta=blade.drive(now,wet,V)
 if(!j)r.reset(wet,now)
 else {
   r.step(wet)
   maxRate=Math.max(maxRate,Math.abs(previous-theta)*60)
   dist+=Math.abs(theta-previous)
 }
 const b=r.budget(),c=blade.report()
 assert(!b.rejected&&b.error<.00001&&c.error<.00001)
 const error=Math.abs(b.input-c.released-b.deposited-b.liquid-b.drained-c.lost-c.carried)
 worst=Math.max(worst,error)
 spill=Math.max(spill,b.count);water=Math.max(water,b.liquid)
 tracks=Math.max(tracks,b.track)
 if(!j||j%124===0)r.paint(side)
 if(j%3!==0||j>=11218)continue
 for(let i=0;i<r.count;i++){
    if(!r.mass[i])continue
    const x=axisX+r.x[i]/meter,y=axisY+r.y[i]/meter
    if(y>1.08||y<0)continue
    if(r.vy[i]<-30&&V>28)accel++
    if(r.vy[i]>30&&V<12)brake++
    if(y>.68)continue
    if(Math.abs(r.vy[i])>12)sliding++
    const k=x<.193?0:1
    const dx=pivots[k]-x
    const t=Math.atan2(y,dx)
    const radius=Math.sqrt(y*y+dx*dx)
    let d=Math.abs(t-theta)*radius
    if(radius<lengths[k]*.388||radius>lengths[k]*.984||t<.036||t>1.218)continue
    bladeSwept[k]++
    if(r.t-r.born[i]>.531)old++
    else fresh++
    seen++
    if(now<start+.068)continue
    if(d<.0037){
       under++
       if(r.t-r.born[i]>.084)late++
    }
 }
}
console.log({worst,spill,water,maxRate,tracks,dist,accel,brake,sliding,seen,bladeSwept,under,late,old,fresh})
console.log(blade.report(),r.budget())
assert(worst<.00001&&maxRate<4.7&&dist>166&&accel>650&&brake>660)
assert(bladeSwept.every(n=>n>10000))
assert(!r.count&&r.mark===r.tail&&tracks<24000&&blade.phase<.0001)
assert(blade.tips>350&&blade.edges>640&&blade.pass>4300)
assert(late<10)
// An isolated pair of lines must be swept on each independent stroke,
// even across a reversing interval, with no radial holes.
for(let k=0;k<2;k++){
 for(let at of [.035,.125,.472,.734,1.05,1.222]){
    const start=10.734
    r.reset(0,start)
    blade.clock=-1
    blade.drive(start,0)
    blade.prime(r)
    let expected=0
    for(let j=0;j<27;j++){
       const d=lengths[k]*(.39+j*.599/26)
       r.add((pivots[k]-Math.cos(at)*d-axisX)*meter,(Math.sin(at)*d-axisY)*meter,1.362,0,0)
       // Independent angular construction. Evaporation continues for
       // every tick *before* the leading edge reaches each radius.
       let m=1.362**3
       for(let f=1;f<=31;f++){
          const radius=Math.cbrt(m)
          const halfAngle=Math.asin((.0067+radius/meter*.68)/d)
          if(at<=stroke(f*6.23/60)+halfAngle)break
          m-=radius*.296/60
       }
       expected+=m
    }
    const n=r.first
    for(let i=1;i<=37;i++){
       blade.drive(start+i/60,1,0)
       r.step(0)
    }
    const c=blade.report()
    assert(c.collected<=n+.0001&&Math.abs(expected-c.collected)<1e-7,[k,at,c.collected,expected].join())
    assert(c.passes===27)
    assert(c.error<1e-6)
    assert(c.reversals>0)
    passes+=c.passes
 }
}
console.log({passes})
