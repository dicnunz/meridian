// Check the small-wave law, cylinder join and the transfer of slope
// energy from resolved frequencies to the width of the solar highlight.
import assert from 'node:assert/strict'
import {C} from '../../src/land.js'
import {ripples,clearWater,travelField} from '../../src/valley/capillary.js'
import {pseudo} from '../../src/works/casting.js'
const rand=pseudo(811076)
let worst=0,cut=0,sharp=0,projected=0
const smooth=t=>t<=0?0:t>=1?1:t*t*(3-2*t)
const energy=ripples.reduce((sum,w)=>sum+w.slope**2,0)
for(const w of ripples){
 const k=Math.hypot(w.x,w.z)
 assert(Math.abs(w.speed**2-9.18*k-.000074*k**3)<1e-9)
 assert(Math.abs(w.slope-Math.hypot(w.sx,w.sz))<1e-10)
 for(let j=0;j<1536;j++){
   const a=rand()*C*.73,z=rand()*78369-35000,t=rand()*172800
   const phase=x=>w.x*x+w.z*z+w.phase-w.speed*t
   worst=Math.max(worst,Math.abs(Math.sin(phase(a))-Math.sin(phase(a+C))))
 }
}
assert(worst<1e-7)
for(let j=0;j<1536;j++){
 const a=rand()*Math.PI*2,b=rand()*Math.PI*2
 let old=1
 for(let i=0;i<=96;i++){
   const r=.001*1.15**i,s=r*.158
   let sum=0
   for(const w of ripples){
     const dx=r*(w.x*Math.cos(a)+w.z*Math.sin(a))
     const dy=s*(w.x*Math.cos(b)+w.z*Math.sin(b))
     const f=1-smooth((Math.hypot(dx,dy)-1.127)/(4.322-1.127))
     sum+=f*f*w.slope**2
   }
   const open=sum/energy
   assert(open>=0&&open<=old+1e-9)
   old=open
   if(i===0)sharp+=open
   if(i===96)cut+=open
   projected++
 }
}
assert.equal(sharp,1536)
assert(cut<.08)
assert.equal((clearWater.match(/vec4 gradient=/g)||[]).length,3)
assert.equal((travelField.match(/vec4 gradient=/g)||[]).length,2)
console.log({bands:ripples.length,projected,worst,sharp,cut,rms:Math.sqrt(energy*.5)})
