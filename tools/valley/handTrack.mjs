// Drive the hand emitter through a continuous pan, a wrap, the two
// view stops and a full gait. Prove the shadow projection matches it.
import * as T from 'three'
import {handheld} from '../../src/valley/handheld.js'
import {lampUniforms,projectLights,matrixForLight} from '../../src/valley/projection.js'
import assert from 'node:assert/strict'

const at=()=>({mode:'walk',x:36.694,y:4.68,z:-25816.52,yaw:0,pitch:0,bob:0,hiker:{gait:0,speed:0,air:0}})
const U={...lampUniforms(),eye:{value:new T.Vector3()},day:{value:.667},
 torch:{value:new T.Vector4()},torchRay:{value:new T.Vector3()}}
const loc=U.torch.value,F=U.torchRay.value
let trials=0,radius=0,rayError=0,clipError=0,worst=0,settle=0
const pr=new T.Vector4(),last=new T.Vector3(),ref=new Map()
for(const fps of [24,30,60,90,120,144,240]){
 const p=at()
 for(let i=0;i<=fps*11;i++){
   const t=i/fps
   U.eye.value.set(p.x,p.y,p.z)
   p.hiker.speed=Math.min(5,t*2)
   p.hiker.gait=t*1.07
   p.hiker.air=.61*Math.max(0,Math.cos(3*t))
   const a=(t<=3?2.44+t*1.431:t<=5?6.733:t<7?6.733-(t-5)*6.83:-6.927)
   p.yaw=Math.atan2(Math.sin(a),Math.cos(a))
   p.pitch=Math.max(-1.55,Math.min(1.55,1.921*Math.sin(1.29*t)))
   const reset=i===fps*9
   if(reset){p.x+=74;U.eye.value.x=p.x}
   handheld(U,p,t)
   projectLights(U,p,0)
   assert(Number.isFinite(loc.w)&&loc.w>0)
   assert(Math.abs(F.length()-1)<1e-9)
   radius=Math.max(radius,Math.hypot(loc.x,loc.z))
   if(i&&!reset)worst=Math.max(worst,last.angleTo(F))
   last.copy(F)
   const stamp=Math.round(t*24)
   if(fps===24)ref.set(stamp,F.clone())
   else if(t<3.17&&Math.abs(t*24-stamp)<1e-5){
     settle=Math.max(settle,F.angleTo(ref.get(stamp)))
   }
   for(const m of [.041,107]){
     matrixForLight(U.lampFrame.value,U.lampShape.value,0,U.lampView.value,.041,U.lampDepth.value)
     pr.set(loc.x+F.x*m,loc.y+F.y*m,loc.z+F.z*m,1).applyMatrix4(U.lampView.value)
     rayError=Math.max(rayError,Math.hypot(pr.x,pr.y)/pr.w)
     clipError=Math.max(clipError,Math.abs(pr.z/pr.w-(m===.041?-1:1)))
   }
   trials++
 }
}
console.log({trials,radius,rayError,clipError,worst,settle})
assert(rayError<.00001&&clipError<.00001)
assert(radius<.28&&worst<.42&&settle<.017)
