// The endpoint of each crank link must stay inside its journal through
// a whole turn and at the extremes of the slider stroke.
import {trunnion,swing,armature} from '../../src/works/ventPlan.js'
import assert from 'node:assert/strict'
import {handwheel,closedSet} from '../../src/works/admission.js'
import {bearings,worksPoint} from '../../src/works/bounds.js'
import {pumpBlocks} from '../../src/works/yardstick.js'
import {ventAngle,ventX,ventY,ventR,rates,crankAt,shaftHeight,throwRadius,rodLength} from '../../src/works/crank.js'
import {construct} from '../../src/works/design.js'
import {stride} from '../../src/works/casting.js'
let tracks=0,verts=0,clearances=0
for (let n=0;n<bearings.length;n++){
 for(let j=0;j<2;j++){
  let upper=-Infinity,lower=Infinity
  for(let f=0;f<=4096;f++){
    const t=f*2*Math.PI/(rates[n]||1)/4096
    const a=crankAt(n,t,j),b=crankAt(n,t,1-j)
    assert(Math.abs(Math.hypot(a.z,a.y-shaftHeight)-throwRadius)<1e-10)
    assert(Math.abs(Math.hypot(a.z,a.block-a.y)-rodLength)<1e-10)
    assert(Math.abs(a.block-a.y-rodLength*a.cos)<1e-10)
    assert(Math.abs(a.z+rodLength*a.sin)<1e-10)
    assert(Math.abs(a.z*b.z+(a.y-shaftHeight)*(b.y-shaftHeight))<1e-10)
    assert(a.block>5.52&&a.block<6.71)
    lower=Math.min(lower,a.block);upper=Math.max(upper,a.block)
    tracks++
  }
  if(rates[n])assert(Math.abs(upper-lower-throwRadius*2)<1.e-6)
  else assert.equal(upper,lower)
 }
}
for(const g of construct()){
 if(!g.options.animated)continue
 for(let k=0;k<g.data.length;k+=stride){
   const a=g.data
   if(g.name==='oscillator'||g.name==='vanes'){
     const turn=g.name==='vanes'
     assert.equal(a[k+12],turn?-9:-8)
     assert(Math.abs(a[k+13]-trunnion[1])<1e-6)
     const x=a[k]-trunnion[0],y=a[k+1]-trunnion[1],z=a[k+2]-trunnion[2]
     if(turn)assert(Math.hypot(x,y)<.206)
     for(let p=0;p<52;p++){
       const t=p*.1879,alpha=swing(t),beta=turn?armature(t):0
       const u=Math.cos(beta)*x-Math.sin(beta)*y,v=Math.sin(beta)*x+Math.cos(beta)*y
       const px=u*Math.cos(alpha)+z*Math.sin(alpha)
       const pz=z*Math.cos(alpha)-u*Math.sin(alpha)
       assert(Math.hypot(px,pz)<.335&&Math.abs(v)<.265)
     }
     verts++
     continue
   }
   if(g.name==='governors'){
      assert(a[k+12]>=-17&&a[k+12]<=-11)
      assert(Math.abs(a[k+13]-a[k+2])<.592)
      verts++
      continue
   }
   if(g.name==='isolators'){
     assert.equal(a[k+12],-10)
     const m=Math.round((a[k+13]+14.4)/9.6)
     assert(m>=0&&m<4&&m!==closedSet)
     const radius=Math.hypot(a[k]-handwheel.x[m],a[k+1]-handwheel.y)
     assert(radius<.157&&Math.abs(a[k+2]-a[k+13]-handwheel.z)<.091)
     // The two extrema of the radial projection cover all yaw positions
     // of each vertex about the spindle. Use a point at torso height,
     // and a player-sized capsule grazing the most exposed knurling.
     for(const side of [-1,1]){
       const [x,y,z]=worksPoint(handwheel.x[m]+side*radius,1.72,a[k+2])
       assert(pumpBlocks(x,y,z,0),'exposed crank at '+[m,radius,a[k+2]])
       assert(pumpBlocks(x,y,z+.28,.28),'walk through grip')
       clearances+=2
     }
     verts++
     continue
   }
   if(g.name==='extractors'){
     assert.equal(a[k+12],-7)
     const x=a[k+13]
     assert(Math.abs(Math.abs(x)-ventX)<1e-6)
     const dx=a[k]-x,dy=a[k+1]-ventY,d=Math.hypot(dx,dy)
     assert(d<ventR-.13,`tip at ${d} m`)
     assert(Math.abs(a[k+2]+25.2)<.181)
     for(let p=0;p<12;p++){
       const v=ventAngle(x,p*.321),c=Math.cos(v),s=Math.sin(v)
       assert(Math.abs(Math.hypot(dx*c-dy*s,dx*s+dy*c)-d)<1e-6)
     }
     verts++
     continue
   }
   assert(a[k+12]<0&&a[k+12]>=-6)
   assert(Math.abs(a[k+13]-a[k+2])<3.26)
   if((k/stride)%4)assert.equal(a[k+13],a[k+13-stride])
   verts++
 }
}
console.log('Constrained positions',tracks,'animated vertices',verts)

for(const [i,bay] of bearings.entries()){
 const [x,y,z]=worksPoint(handwheel.x[i],1.72,bay+handwheel.z)
 for(const r of [.234,.28,.31]){
   assert(!pumpBlocks(x,y,z+r+.097,r),'blocked before reaching the crank')
   assert.equal(pumpBlocks(x,y,z+r+.089,r),i!==closedSet,'swept tip')
 }
}
assert(clearances>1000)
console.log('Crank clearance checks',clearances)
