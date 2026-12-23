// Near-body stance and the inspection lamp. Work locally in the frame
// of the hips. Joints 9, 10 and 11 are the right arm, forearm and wrist.
// The model faces local +Z with +X at its left hand.
import { Matrix4, Quaternion, Vector3 } from 'three'
import { handleCenter,emitY } from './hands.js'
import { ease,sat } from './cutting.js'
import { handwheel, turnTime, reachTime, releaseTime } from '../../works/admission.js'
const {sin,cos,hypot,abs,min,max,sqrt,atan2,exp,acos}=Math
const V=()=>new Vector3()
const eye=V(),right=V(),up=V(),forward=V(),start=V(),target=V(),head=V(),prev=V()
const shoulder=V(),elbow=V(),wrist=V(),plane=V(),reach=V(),axis=V(),z=V(),x=V(),y=V()
const pole=V(),normal=V(),hint=V(),dome=V()
const pose=new Matrix4(),match=new Matrix4(),arm=new Matrix4()
const previous=new Quaternion(),next=new Quaternion(),half=new Quaternion(),rightHand=new Quaternion()
export const palmTip=Object.freeze([handleCenter[0]*.001,emitY*.001,handleCenter[1]*.001])
const latch=new Vector3(...palmTip)
export function drawTool(h,active,now){
  if(!h)return false
  const dt=now-h.toolTime
  const goal=active?1:0
  if(dt>=0&&dt<.304){
    h.lift=sat((h.lift||0)+dt*(active?2.813:-3.137))
  }else h.lift=goal
  h.reachTime=dt>0&&dt<.304?dt:.25
  h.toolTime=now
  if(h.lift<=0){h.give=1;return false}
  return true
}
function clearance(p,to,radius,blocked){
  const len=hypot(to.x,to.z)
  if(len<=.26-radius||!blocked)return 1
  const cosH=cos(p.hiker.heading),sinH=sin(p.hiker.heading)
  const dx=(-cosH*to.x+sinH*to.z)/len
  const dz=(-sinH*to.x-cosH*to.z)/len
  const height=p.y+.308
  // Walk outwards through the swept distance. Test the entire last
  // interval. The padded midpoint also sees railings and narrow straps.
  const test=(d,r)=>blocked(p.x+dx*d,height,p.z+dz*d,r)
  const inner=max(.0,.26-radius)
  const n=Math.ceil((len-inner)/.124)
  const step=(len-inner)/n
  for(let i=0;i<n;i++){
    const a=inner+i*step
    if(!test(a+.5*step,radius+.501*step))continue
    let lo=a,hi=a+step
    for(let j=0;j<8;j++){
       const m=(lo+hi)*.5
       if(test((lo+m)*.5,radius+(m-lo)*.501))hi=m
       else lo=m
    }
    return max(.0,lo-.004)/len
  }
  return 1
}
export function fitShoulders(p,m,listener,blocked){
  const h=p.hiker
  const roll=h.heading-p.yaw
  const run=ease(2.1,6.74,h.speed)
  const fold=h.fold||0
  const lean=ease(.335,1.491,-p.pitch)
  const aim=.347+.087*run+.097*fold+.023*h.air
  const want=lean*aim
  const turn=atan2(sin(roll),cos(roll))
  const into=forward.set(sin(turn),0,cos(turn)).multiplyScalar(want)
  const clear=clearance(p,into,.054,blocked)
  const push=want*clear
  listener.x+=sin(p.yaw)*push
  listener.y-=lean*(.04-.027*fold)
  listener.z-=cos(p.yaw)*push
  // Let the feet turn into a sidestep while the chest and shoulders
  // face the line of sight. Close to a wall sit back from the hips.
  const brace=ease(0,.618,h.lift||0)*(.069+.235*run+.392*fold+.101*h.air)
  const lod=min(.738,max(0,want-push)*2.48+brace)
  if(abs(turn)<.00001&&lod<.00001)return
  start.setFromMatrixPosition(m[0])
  pose.makeRotationY(turn).multiply(match.makeRotationX(-lod))
  target.copy(start).applyMatrix4(pose)
  pose.setPosition(target.subVectors(start,target))
  for(let j=0;j<15;j++)if(j===0||j===2||j>=9)m[j].premultiply(pose)
}
function frame(out,a,b,hint){
  y.subVectors(a,b).normalize()
  z.crossVectors(hint,y).normalize()
  if(z.lengthSq()<.51)z.crossVectors(forward,y).normalize()
  x.crossVectors(y,z).normalize()
  out.makeBasis(x,y,z).setPosition(a)
}
function clampDistance(dir,u,v){
  dir.subVectors(v,u)
  const travel=dir.length()
  if(travel<1.e-7)dir.set(0,-1,0)
  else dir.multiplyScalar(1/travel)
  const length=max(.114,min(.554,travel))
  v.copy(u).addScaledVector(dir,length)
  return length
}
function links(m,r,s,weight,crank=false){
  shoulder.setFromMatrixPosition(m[9])
  const d=clampDistance(reach,shoulder,wrist)
  const a=.303,b=.259
  const length=(a*a+d*d-b*b)/(2*d)
  const height=sqrt(max(0,a*a-length*length))
  // Move the elbow slightly outwards as the wrist approaches the face.
  // Choose the pole in the player's chest frame, independent of gait.
  // The hand can pass the far edge of a small orbit. Keep the elbow
  // plane below that cone so its pole cannot cross the line of the arm.
  if(crank)pole.copy(right).multiplyScalar(.342).addScaledVector(up,-.94).addScaledVector(forward,-.632)
  else pole.copy(right).multiplyScalar(.727).addScaledVector(up,-.336).addScaledVector(forward,-.922)
  prev.setFromMatrixPosition(m[10]).sub(shoulder)
  pole.lerpVectors(prev.normalize(),pole.normalize(),weight)
  if(weight<1){
    const arc=sin(weight*Math.PI)
    pole.addScaledVector(right,.54*arc)
    pole.y-=.51*arc
  }
  plane.copy(pole).addScaledVector(reach,-pole.dot(reach)).normalize()
  if(plane.lengthSq()<.9)plane.set(-r,0,-s).addScaledVector(reach,r*reach.x+s*reach.z).normalize()
  elbow.copy(shoulder).addScaledVector(reach,length).addScaledVector(plane,height)
  hint.set(r,0,s)
  normal.setFromMatrixColumn(m[9],0)
  hint.lerpVectors(normal,hint,weight).normalize()
  frame(m[9],shoulder,elbow,hint)
  frame(m[10],elbow,wrist,hint)
}
// On the crank the fingers bear on a freely turning spindle. Track the
// handle around the rim, keeping the wrist level instead of twisting the
// hand through more than a turn. Work from the same stroke as the mesh.
const hole=new Vector3(handleCenter[0]*.001,0,handleCenter[1]*.001)
export function turnHandle(p,m,now,listener){
 const q=p.valveHand
 if(!q)return false
 const t=now-q.at
 if(t< -reachTime||t>turnTime+releaseTime)return false
 const h=p.hiker
 const c=cos(h.heading),s=sin(h.heading)
 const u=ease(0,turnTime,t)
 const a=handwheel.angle*(q.close?u:1-u)
 const dx=q.x+handwheel.r*cos(a)-p.x,dz=q.z+.152-p.z
 // Workshop space of the valve converted into the rotated body frame.
 target.set(-c*dx-s*dz,q.y+handwheel.r*sin(a)-p.y+1.72,s*dx-c*dz)
 forward.set(s,0,c)
 right.set(-c,0,s)
 up.set(0,1,0)
 const bank=-.11+.173*cos(a)-.038*sin(a)
 axis.copy(right).multiplyScalar(-cos(bank)).addScaledVector(up,sin(bank))
 dome.copy(up).multiplyScalar(cos(bank)).addScaledVector(right,sin(bank))
 arm.makeBasis(axis,y.copy(forward).negate(),dome)
 target.sub(prev.copy(hole).applyMatrix4(arm))
 shoulder.setFromMatrixPosition(m[9])
 // Use the full orbit, independent of the current spoke position, to
 // shift the shoulders at the hips. This avoids chasing the point of
 // contact, and keeps a close hand from doubling back on the forearm.
 const across=shoulder.dot(right)-(q.x-p.x+.023)
 const height=shoulder.y-(q.y-p.y+1.72)
 const radius=hypot(across,height)+handwheel.r+.009
 const depth=p.z-q.z-.152-shoulder.dot(forward)
 const limit=sqrt(max(0,.516*.516-radius*radius))
 const targetDepth=min(limit,max(.364,depth))
 const tilt=min(.264,max(-.256,(targetDepth-depth)/.431))
 if((cos(p.yaw-q.yaw)<.633||h.fold>.23||h.air>.2||depth<.082||depth>.655)&&q.release===undefined)q.release=now
 const hold=q.release!==undefined?1-ease(0,.213,now-q.release):1
 const weight=ease(-reachTime,-.116,t)*(1-ease(turnTime+.116,turnTime+releaseTime,t))*hold
 if(weight<=.00001)return false
 // Line the open glove up first, slide it down the stem, then take
 // up the final few millimetres of play before the valve moves.
 const along=ease(-.127,-.011,t)*(1-ease(turnTime+.009,turnTime+.127,t))*hold
 q.pressure=ease(-.089,.0,t)*(1-ease(turnTime,turnTime+.094,t))*hold
 if(abs(tilt)>.00001){
   const shift=tilt*weight
   head.setFromMatrixPosition(m[0])
   pose.makeRotationAxis(right,shift)
   start.copy(head).applyMatrix4(pose)
   pose.setPosition(start.subVectors(head,start))
   for(let j=0;j<15;j++)if(j===0||j===2||j>=9)m[j].premultiply(pose)
   if(listener){
     listener.z+=.207*sin(shift)
     listener.y-=.197*(1-cos(shift))
   }
 }
 // Stepping away releases the handle before the arm can stretch.
 shoulder.setFromMatrixPosition(m[9])
 const d=shoulder.distanceTo(target)
 if((d>.558||d<.124)&&weight>.973&&q.release===undefined)q.release=now
 target.addScaledVector(forward,-.095*(1-along))
 start.setFromMatrixPosition(m[11])
 const arc=sin(weight*Math.PI)
 wrist.lerpVectors(start,target,weight).addScaledVector(right,.126*arc)
 wrist.addScaledVector(forward,-.038*arc)
 wrist.y+=.115*arc
 previous.setFromRotationMatrix(m[11])
 next.setFromRotationMatrix(arm)
 previous.slerp(next,weight).normalize()
 links(m,c,-s,weight,true)
 m[11].makeRotationFromQuaternion(previous).setPosition(wrist)
 return true
}

// Project the filament from the very same transform as the lens.
// This is also used by the fixture tests independent of the renderer.
export function handLamp(U,p,m,now,blocked,live=true,aspect=1.78){
  const h=p.hiker
  const t=ease(0,1,h.lift)
  const ch=cos(h.heading),sh=sin(h.heading)
  const c=cos(h.heading-p.yaw),s=sin(h.heading-p.yaw)
  const v=U.eye.value
  const ox=v.x-p.x,oz=v.z-p.z
  eye.set(-ch*ox-sh*oz,v.y-p.y+1.72,sh*ox-ch*oz)
  const ray=U.torchRay.value
  forward.set(-ch*ray.x-sh*ray.z,ray.y,sh*ray.x-ch*ray.z).normalize()
  right.set(-c,0,s)
  up.crossVectors(right,forward).normalize()
  right.crossVectors(forward,up).normalize()
  const phase=h.gait*6.2831853
  const active=ease(.0,3.2,h.speed)*(1-h.air)
  const run=ease(3,7.7,h.speed)
  const lateral=active*.0183*sin(phase-.173)+.00261*cos(now*2.271)
  const bounce=active*.0167*cos(2*phase-.314)+.00219*sin(now*1.262)
  const d=ease(-.069,-1.457,p.pitch)
  const extend=.583+.373*d+.09*(h.fold||0)*abs(s)*(1.-d)+.017*active*sin(phase-.7)
  const side=.272+.102*d+.105*(h.fold||0)*max(0,-s)*(1.-d)-.046*max(0,min(1,1.52-aspect))+lateral+.013*run
  const below=.237+.046*run+.017*h.air+bounce-.124*d
  const bank=-.263+.071*sin(phase+.137)*active+.023*sin(now*2.13)
  axis.copy(right).multiplyScalar(-cos(bank)).addScaledVector(up,sin(bank))
  dome.copy(up).multiplyScalar(cos(bank)).addScaledVector(right,sin(bank))
  arm.makeBasis(axis,y.copy(forward).negate(),dome)
  head.copy(eye).addScaledVector(forward,extend).addScaledVector(right,side).addScaledVector(up,-below)
  // Retreat promptly, return smoothly. The certified body radius is a
  // starting point. At a free viewpoint the torch can extend beyond it.
  const open=clearance(p,head,.047,blocked)
  const drift=h.give??open
  const give=h.give=min(open,drift+(open-drift)*(1-exp(-13*h.reachTime)))
  head.x*=give
  head.z*=give
  head.y-=.326*(1-give)
  if(give<.977){
    start.setFromMatrixPosition(m[0])
    const hold=ease(.977,.358,give)*ease(0,.473,t)
    pose.makeRotationAxis(hint.set(c,0,-s),-.397*hold)
    pose.premultiply(match.makeRotationY(-.52*hold))
    pose.premultiply(match.makeRotationAxis(hint.set(s,0,c),-.323*hold))
    target.copy(start).applyMatrix4(pose)
    pose.setPosition(target.subVectors(start,target))
    for(let j=0;j<15;j++)if(j===0||j===2||j>=9)m[j].premultiply(pose)
  }
  target.copy(head).sub(prev.copy(latch).applyMatrix4(arm))
  start.setFromMatrixPosition(m[11])
  const rise=sin(t*Math.PI)
  wrist.lerpVectors(start,target,t).addScaledVector(right,.103*rise)
  const sweep=(.109+.248*ease(.201,1.393,p.pitch))*rise*give
  wrist.x+=s*sweep
  wrist.z+=c*sweep
  previous.setFromRotationMatrix(m[11])
  next.setFromRotationMatrix(arm)
  if(t===1)previous.copy(next)
  else{
    // Pass through the low carry on a draw, even when looking straight
    // up. A shortest arc at the antipode would flip the wrist backwards.
    rightHand.setFromAxisAngle(hint.set(0,1,0),atan2(s,c))
    half.setFromAxisAngle(hint.set(1,0,0),-.762-.341*p.pitch)
    rightHand.multiply(half)
    previous.slerp(rightHand,t)
    rightHand.slerp(next,t)
    previous.slerp(rightHand,t).normalize()
  }
  let solve=t
  if(t<1){
    head.copy(latch).applyQuaternion(previous).add(wrist)
    const retract=clearance(p,head,.045,blocked)-1
    solve=max(t,ease(.043,.568,-retract))
    wrist.x+=head.x*retract
    wrist.z+=head.z*retract
    wrist.y-=.269*(1-give)*rise
    forward.set(0,-1,0).applyQuaternion(previous)
  }
  links(m,c,-s,solve)
  m[11].makeRotationFromQuaternion(previous).setPosition(wrist)
  head.copy(latch).applyMatrix4(m[11])
  const light=U.torch.value
  const brightness=live?light.w*ease(.381,.84,h.lift):0
  // A rising lamp beside a door can sweep across an obstruction before
  // it reaches its target. Keep the light on the near side in that case.
  let valid=1
  if(t<1||give<.999||abs(p.pitch)>1.06){
    valid=clearance(p,head,.036,blocked)
    head.x*=valid
    head.z*=valid
  }
  head.sub(eye)
  light.set(-ch*head.x+sh*head.z,head.y,-sh*head.x-ch*head.z,brightness)
  forward.setFromMatrixColumn(m[11],1).negate()
  ray.set(-ch*forward.x+sh*forward.z,forward.y,-sh*forward.x-ch*forward.z).normalize()
  return valid
}
