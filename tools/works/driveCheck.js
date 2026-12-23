// Continuity of the two tangent runs, clearance of the screw heads
// and the four-bar linkage over a long sequence of restart speeds.
import {strict as assert} from 'node:assert'
import {Casting,mag,sub,stride} from '../../src/works/casting.js'
import {M} from '../../src/works/material.js'
import {regulator} from '../../src/works/governor.js'
import {prepareMotion,offset,rates} from '../../src/works/crank.js'
import {belt as B,watt as W,contactAt,openAngle} from '../../src/works/wattPlan.js'
import {transform} from './wattTravel.js'

const steps=12000,tau=2*Math.PI
let balance=0,advance=0,normal=0,lift=0,fit=0,arc=0
let min=Infinity,max=0
for(let j=0;j<=steps;j++){
   const f=j/steps
   const a=openAngle(rates[0]*f)
   const w=rates[0]*f*B.ratio
   const lever=W.pivot+W.mass+W.arm*Math.sin(a)
   if(Math.sin(a)>.181001){
      const force=Math.abs(w*w*lever*Math.cos(a)-9.81*Math.sin(a))
      balance=Math.max(balance,force)
   }
   const t=218476.4817+j*.10981
   for(const side of [-1,1]){
      const x=W.x+side*W.pivot
      const p=[x,W.y,0],q=[x,W.y-W.arm,0],r=[x,W.y-2*W.arm,0]
      const rot=k=>transform(k,side,0,t,1-f)
      const top=rot(13),arm=rot(14),lower=rot(15),weight=rot(16),sleeve=rot(17)
      const u=arm(p),v=weight(q),k=sleeve(r)
      fit=Math.max(fit,mag(sub(top(p),u)),mag(sub(arm(q),v)),mag(sub(lower(q),v)),
         mag(sub(lower(r),k)),Math.abs(mag(sub(u,v))-W.arm),Math.abs(mag(sub(v,k))-W.arm))
      const gap=u[1]-k[1]
      min=Math.min(gap,min);max=Math.max(max,gap)
      lift=Math.max(lift,Math.abs(k[1]-r[1]-2*W.arm*(1-Math.cos(a))))
   }
   const s=B.L*f,delta=.000001
   const [y,z,u,v]=contactAt(s)
   const [h,k]=contactAt(s+delta)
   arc+=Math.hypot(y-h,z-k)
   advance=Math.max(advance,Math.abs((y-h)/delta-v),Math.abs((k-z)/delta-u))
   normal=Math.max(normal,Math.abs(u*u+v*v-1))
}
assert(balance<.000018&&fit<1e-11&&lift<1e-11&&min>.184&&max<.611)
assert(advance<.000008&&normal<1e-12)
assert(Math.abs(arc-.000001*(steps+1))<1e-9)
for(const s of [0,B.bottom,B.bottom+B.tangent,B.L-B.tangent]){
   const a=contactAt(s-.0000001),b=contactAt(s+.0000001)
   assert(Math.hypot(a[0]-b[0],a[1]-b[1])<.000000201)
   assert(Math.hypot(a[2]-b[2],a[3]-b[3])<.0000014)
}
const g=new Casting()
g.place([0,0,-14.4],()=>regulator(g,M.green))
const parts=g.finish()
prepareMotion(parts)
const clip=parts.find(a=>a.name==='governors').data
const screws=[]
for(let i=0;i<clip.length;i+=stride){
   if(clip[i+12]!==-12)continue
   const p=[clip[i],clip[i+1],clip[i+2]-clip[i+13]]
   assert(Math.abs(p[0]-B.x)<.036)
   assert(p[1]>B.lower+B.R+.00332&&p[1]<B.lower+B.R+.0092)
   screws.push(p)
}
// The joiner is allowed to indent the leather. It must stay clear of
// the metal flanges and pulley lands throughout its entire circuit.
let crest=Infinity,lap=0,count=0
for(let j=0;j<=800;j++){
   const t=(B.L*(j/800)/B.R-offset[0]-tau*.25)/rates[0]
   const move=transform(12,0,0,t,0)
   const mid=move([B.x,B.lower+B.R,0])
   lap=Math.max(lap,mag(sub(mid,transform(12,0,0,t+B.L/(B.R*rates[0]),0)([B.x,B.lower+B.R,0]))))
   for(const p of screws){
      const [x,y,z]=move(p)
      assert(Math.abs(x-B.x)<.036)
      crest=Math.min(crest,Math.hypot(y-B.lower,z)-B.R,Math.hypot(y-B.upper,z)-B.r)
      count++
   }
}
assert(crest>.00339&&lap<1e-12&&count>4e5)
console.log({steps,advance,normal,balance,fit,lift,min,max,crest,lap,count})
