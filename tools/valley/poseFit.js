import { Vector3,Vector4 } from 'three'
import { handLamp,drawTool,fitShoulders } from '../../src/valley/people/reach.js'
import { handheld } from '../../src/valley/handheld.js'
// Local +Z is straight ahead, +X the left arm. The inspection camera
// may be given an arbitrary pose without moving the lamp or shirt.
export function poseFit(m,t,p,v){
  const h=p.hiker
  const yaw=Math.PI+(v.turnHead||0)
  h.heading=Math.PI
  p.yaw=yaw
  const head=new Vector3(0,1.72-.482*h.fold,0)
  const U={eye:{value:head},day:{value:1},torch:{value:new Vector4()},torchRay:{value:new Vector3()}}
  drawTool(h,true,t)
  h.lift=v.progress??1
  const wall=v.wall?((x,y,z,r)=>z+r>v.wall):null
  fitShoulders(p,m,head,wall)
  handheld(U,p,t)
  if(!v.noLamp)handLamp(U,p,m,t,wall,true,v.aspect)
  if(!v.inspect){
      v.from=head.toArray()
      v.to=[head.x+Math.sin(yaw)*Math.cos(p.pitch),head.y+Math.sin(p.pitch),head.z-Math.cos(yaw)*Math.cos(p.pitch)]
  }
}
