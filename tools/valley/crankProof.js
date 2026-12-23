// Work in valve coordinates. This runs the ordinary station timer,
// stride pose, torso, arm and admission uniforms rather than substituting
// an animation path. Compare each wrist sample with the actual crank.
import {Matrix4,Vector3} from 'three'
import assert from 'node:assert/strict'
import {rackAction,stationOrder,gauges,readGauges,handwheel,turnTime,reachTime,releaseTime} from '../../src/works/admission.js'
import {bearings,shoreline as at} from '../../src/works/bounds.js'
import {faceTrail,hikePose} from '../../src/hiking.js'
import {fitShoulders,turnHandle,drawTool} from '../../src/valley/people/reach.js'
import {fieldKit} from '../../src/valley/people/fieldKit.js'
import {handleCenter} from '../../src/valley/people/hands.js'

const rig=Array.from({length:15},()=>new Matrix4())
const V=()=>new Vector3()
const hand=V(),pin=V(),head=V(),forearm=V(),axis=V(),shoulder=V(),elbow=V(),wrist=V(),before=V(),last=V()
const world=new Matrix4(),bank=gauges()
const {abs,sin,cos,max,min,hypot,acos,PI}=Math
let frames=0,targets=0,worst=0,late=0,lengthError=0,elbowSpeed=0,wristSpeed=0,bend=0,miss=0,high=0,close=0
let context=null
function test(id,dx,dz,extra=0,crouch=0,lamp=false){
 const yaw=Math.atan2(-dx,dz)+extra
 const ox=at.x+handwheel.x[id],oz=at.z+bearings[id]+handwheel.z
 const p={x:ox+dx,y:at.y+1.72,z:oz+dz,bob:0,yaw,pitch:-Math.atan2(1.72-handwheel.y,hypot(dx,dz)),mode:'walk',vy:0,now:9.111}
 const h=faceTrail(p)
 h.fold=crouch
 drawTool(h,lamp,p.now)
 const table=stationOrder()
 if(id===2){assert(!rackAction(p,table));return}
 const item=rackAction(p,table)
 if(!item)return
 assert(item.use())
 if(crouch||lamp)assert(!p.valveHand)
 if(!p.valveHand)return
 assert(!rackAction(p,table))
 let start=p.valveHand.at
 assert(abs(start-p.now-reachTime)<1e-6)
 const rate=120
 const around=bank.wheelClosure.value
 const joint=(v,n)=>v.setFromMatrixPosition(rig[n]).applyMatrix4(world)
 for(let closed of [true,false]){
   if(!closed){
     p.now=start+2.337
     assert(rackAction(p,table)?.use())
     start=p.valveHand.at
   }
   targets++
   const total=Math.ceil((reachTime+turnTime+releaseTime)*rate)
   for(let k=0;k<=total;k++){
     const t=k/rate-reachTime
     p.now=start+t
     h.heading=yaw-hypot(extra)*.27*sin((k/total)*PI)
     head.set(p.x,p.y,p.z)
     drawTool(h,false,p.now)
     hikePose(rig,p,p.now)
     fitShoulders(p,rig,head,null)
     world.makeRotationY(PI-h.heading).setPosition(dx,0,dz)
     const holding=turnHandle(p,rig,p.now)
     if(!holding&&t>=0&&t<=turnTime)late++
     frames++
     joint(shoulder,9)
     joint(elbow,10)
     joint(wrist,11)
     if(k>0){
       const ww=wrist.distanceTo(before)*rate
       const el=elbow.distanceTo(last)*rate
       if(el>elbowSpeed)context=[id,dx,dz,extra,k,closed]
       elbowSpeed=max(elbowSpeed,el)
       wristSpeed=max(wristSpeed,ww)
     }
     last.copy(elbow)
     before.copy(wrist)
     if(!holding)continue
     lengthError=max(lengthError,abs(shoulder.distanceTo(elbow)-.303),abs(wrist.distanceTo(elbow)-.259))
     if(t<0||t>turnTime)continue
     readGauges(bank,p.now,table)
     const a=handwheel.angle*around[id]
     pin.set(handwheel.r*cos(a),handwheel.y+handwheel.r*sin(a),.152)
     hand.set(.001*handleCenter[0],0,.001*handleCenter[1]).applyMatrix4(rig[11]).applyMatrix4(world)
     const err=hand.distanceTo(pin)
     if(err>.001)miss++
     worst=max(worst,err)
     forearm.set(0,-1,0).transformDirection(rig[10])
     axis.set(0,-1,0).transformDirection(rig[11])
     const flex=acos(min(1,max(-1,forearm.dot(axis))))*180/PI
     if(flex>80)high++
     bend=max(bend,flex)
     close++
   }
 }
}

for(const id of [0,1,2,3]){
 for(let i=-7;i<=3;i++)for(let k=0;k<10;k++){
   for(const turn of [-.187,.0,.169])test(id,i*.052,.368+k*.029,turn)
 }
 test(id,-.173,.459,.0,.6)
 test(id,-.173,.459,.0,0,true)
}
console.log({targets,frames,close,miss,late,high,bend,worst,lengthError,wristSpeed,elbowSpeed,context})
// Both postures use the same joint. The switch must not leave the lamp
// behind on the spindle, split a triangle or remove fingers with it.
const g=fieldKit(null)
const pieces=g.attributes.piece.array,idx=g.index.array
let lamp=0,glove=0
for(let k=0;k<idx.length;k+=3){
 const tag=pieces[idx[k]]
 assert(tag===pieces[idx[k+1]]&&tag===pieces[idx[k+2]])
 if(tag===43)lamp++
 if(tag===27)glove++
}
console.log({lamp,glove})
assert(lamp>500&&glove>500)
assert(targets>360&&frames>80000)
assert(high===0&&bend<78&&wristSpeed<5.84&&elbowSpeed<5.97)
assert(lengthError<.0001)
assert(!miss&&!late&&worst<.0005)
