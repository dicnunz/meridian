// Exercise the field body's actual shoulder and beam transforms outside WebGL.
import assert from 'node:assert/strict'
import { Vector3,Vector4,Matrix4 } from 'three'
import { hikePose,faceTrail } from '../../src/hiking.js'
import { handLamp,drawTool,fitShoulders,palmTip } from '../../src/valley/people/reach.js'
import { handheld } from '../../src/valley/handheld.js'
const {PI,sin,cos,abs,hypot,acos,min,max}=Math
const V=()=>new Vector3(),axis=V(),delta=V(),dir=V(),tip=V(),ray=V()
const head=V(),shoulder=V(),elbow=V(),wrist=V(),last=V(),lastElb=V()
const p={x:-3212.65,y:129.503,z:12903.344,pitch:0,yaw:1.52,bob:0,mode:'walk',vy:0}
const eye=V(),U={eye:{value:eye},day:{value:1},torch:{value:new Vector4()},torchRay:{value:V()}}
const m=Array.from({length:15},()=>new Matrix4())
const Y=V(),F=V()
let error=0,count=0
const trials={}
function test(speed,fold,air,turn,wall=0,bearing=0,action=false,fps=90,aspect=1.78,pan=false){
 const h=faceTrail(p)
 const {heading}=h
 p.yaw=heading+turn
 const wx=sin(p.yaw+bearing),wz=-cos(p.yaw+bearing)
 const d=(x,z)=>(x-p.x)*wx+(z-p.z)*wz
 const blocked=wall?((x,y,z,r)=>d(x,z)+r>wall):null
 const category=pan?'pan':aspect<1?'portrait':action?(wall?'corner':'sweep'):wall?'wall':speed>5?'sprint':fold?'fold':air?'jump':turn?'side':'plain'
 const store=trials[category]??={}
 let prev=0
 const at=(name,num)=>{
    if(num<=(store[name]?.value??-Infinity))return
    store[name]={value:num,where:[speed,fold,air,turn,wall,bearing,h.gait,p.pitch,h.lift,fps]}
 }
 for(let i=0;i<fps*3;i++){
   const t=i/fps
   if(pan){
      p.yaw=heading+turn+sin(1.721*t)*1.227
      h.heading=heading+.843*sin(2.21*t+.147)
   }
   p.pitch=action?1.44*cos(1.+t*3):-1.531+3.062*t/3
   h.gait=t*(speed>5?1.994:1.533)+.153
   h.speed=speed;h.fold=fold;h.air=air;h.turn=0
   const live=!action||t%.957>.288
   if(!drawTool(h,live,t)){
     prev=0;continue
   }
   p.bob=(speed?.027*cos(4*PI*h.gait):0)-.482*h.fold
   eye.set(p.x,p.y+p.bob,p.z)
   hikePose(m,p,t)
   fitShoulders(p,m,eye,blocked)
   handheld(U,p,t)
   Y.copy(U.torchRay.value)
   const valid=handLamp(U,p,m,t,blocked,live,aspect)
   const light=U.torch.value
   const space=(v)=>{
      const {x,y,z}=v,c=cos(h.heading),s=sin(h.heading)
      return v.set(-c*x+s*z,y,-s*x-c*z)
   }
   shoulder.setFromMatrixPosition(m[9])
   elbow.setFromMatrixPosition(m[10])
   wrist.setFromMatrixPosition(m[11])
   error=max(error,abs(elbow.distanceTo(shoulder)-.303),abs(elbow.distanceTo(wrist)-.259))
   for(const j of [9,10,11])error=max(error,abs(m[j].determinant()-1))
   axis.setFromMatrixColumn(m[11],1)
   F.setFromMatrixColumn(m[10],1)
   at('flex',acos(max(-1,min(1,F.dot(axis))))*180/PI)
   ray.copy(axis).negate()
   space(ray)
   error=max(error,ray.distanceTo(U.torchRay.value))
   if(h.lift===1)error=max(error,ray.distanceTo(Y))
   tip.set(...palmTip).applyMatrix4(m[11])
   if(prev){
      at('tip',tip.distanceTo(last)*fps)
      at('elbow',elbow.distanceTo(lastElb)*fps)
   }
   last.copy(tip);lastElb.copy(elbow);prev=1
   space(tip)
   const origin=delta.copy(eye).sub(head.set(p.x,p.y-1.72,p.z)).add(light)
   if(valid===1)error=max(error,origin.distanceTo(tip))
   else at('clamp',origin.distanceTo(tip))
   at('light',-origin.distanceTo(dir.copy(eye).sub(head)))
   if(wall){
     const depth=d(p.x+origin.x,p.z+origin.z)
     at('slack',depth-wall)
     assert(depth+.034<wall,`invalid light ${depth} ${wall} ${p.pitch}`)
     at('glass',d(p.x+tip.x,p.z+tip.z)-wall)
   }
   assert(live||!light.w)
   count++
 }
 p.yaw=1.52
}
for(const speed of [0,1.25,2.837,7.625])
for(const turn of [0,-.661,1.591,-1.47])
for(const [fold,air] of [[0,0],[1,0],[.5,0],[0,1]]){
  if(fold&&speed>2)continue
  test(speed,fold,air,turn)
  test(speed,fold,air,turn,0,0,true,60)
  for(const side of [0,-.437,.611,1.313])
    for(const wall of [.291,.417,.564])test(speed,fold,air,turn,wall,side)
}
for(const fps of [24,30,60,90,144]){
 for(const speed of [0,1.575,7.625])for(const fold of [0,1]){
  if(speed>3&&fold)continue
  test(speed,fold,0,0,.291,.722,true,fps)
  test(speed,fold,0,0,.345,-.435,true,fps)
  test(speed,fold,0,-.114,.357,.43,true,fps,1.78,true)
  test(speed,fold,0,.33,0,0,false,fps,1.78,true)
  test(speed,fold,0,1.53,.386,.716,false,fps,.614)
  test(speed,fold,0,1.53,0,0,false,fps,.614)
 }
}
for(const [name,group] of Object.entries(trials)){
 const drawing=name==='corner'||name==='pan'||name==='sweep'
 assert(group.flex.value < (drawing?87:69),name+' wrist overextended')
 assert(group.tip.value < (drawing?16:8),name+' draw discontinuity')
 assert(group.elbow.value < (drawing?19:10),name+' elbow singularity')
 assert(group.light.value<-.151,name+' lamp crowds the eye')
 if(group.glass)assert(group.glass.value<-.04,name+' lens in wall')
 if(group.clamp)assert(group.clamp.value<.006,name+' origin mismatch')
}
console.log({count,error})
assert(error<1e-7)
for(const [k,v] of Object.entries(trials)){
   const rounded=o=>o.map(n=>+n.toFixed(3))
   console.log(k,Object.entries(v).map(([key,{value,where}])=>key+' '+value.toFixed(3)+(process.argv.includes('-v')?' @'+rounded(where):'')).join(' | '))
}
