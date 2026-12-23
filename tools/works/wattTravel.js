// Independent rigid mounts, including a pair on each side of the shaft.
// Angles come from belt travel and force balance, not the vertex program.
import {watt as W,belt as B,openAngle,contactAt} from '../../src/works/wattPlan.js'
import {offset,rates} from '../../src/works/crank.js'
import {sub,X,Y,Z,O} from '../../src/works/casting.js'
export const names=['fixed','takeoff','pulley','head','left upper','right upper','left lower','right lower','left bob','right bob','sleeve']
export function transform(kind,side,index,t,loss){
 const phase=offset[index]+rates[index]*t+Math.PI*.5
 const angle=phase*B.ratio
 const c=Math.cos(angle),s=Math.sin(angle)
 const tilt=openAngle((1-loss)*rates[index])
 const push=W.arm*Math.sin(tilt)*side,up=W.arm*(1-Math.cos(tilt))
 if(kind===0)return p=>p
 if(kind===2||kind===11){
    const a=kind===2?phase:angle,y=kind===2?B.lower:B.upper
    const u=Math.cos(a),v=Math.sin(a)
    return p=>[p[0],y+u*(p[1]-y)-v*p[2],v*(p[1]-y)+u*p[2]]
 }
 if(kind===12)return p=>{
    const [y,z,u,v]=contactAt(phase*B.R+p[2])
    const r=p[1]-B.lower-B.R
    return [p[0],y+u*r,z+v*r]
 }
 return p=>{
   let x=p[0],y=p[1],z=p[2]
   if(kind===16){x+=push;y+=up}
   if(kind===17)y+=2*up
   if(kind===14||kind===15){
     const px=W.x+side*W.pivot
     const py=kind===14?W.y:W.y-2*W.arm
     const a=(kind===14?side:-side)*tilt
     const u=Math.cos(a),v=Math.sin(a)
     const dx=x-px,dy=y-py
     x=px+u*dx-v*dy
     y=py+v*dx+u*dy+(kind===15?2*up:0)
   }
   return [W.x+(x-W.x)*c-z*s,y,(x-W.x)*s+z*c]
 }
}
export function matrices(t,loss){
 const a=[]
 for(const [i,k] of [0,2,11,13,14,14,15,15,16,16,17].entries()){
    const move=transform(k,i%2?1:-1,0,t,loss)
    const d=move(O)
    a.push(...sub(move(X),d),...sub(move(Y),d),...sub(move(Z),d),...d)
 }
 return a
}
