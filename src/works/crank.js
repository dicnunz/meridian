// The eccentric, the sliding block and the connecting rod use the same
// two endpoints. Motion stays constrained at either dead centre. The
// cogs and pins are real geometry in the camera and shadow passes.
import {driveMotion,rates,offset} from './wattPlan.js'
import {openSpindle,valveUniforms} from './admission.js'
import {trunnion,pivotShader,circulatorMotion} from './ventPlan.js'
import {bearings} from './bounds.js'
export const shaftHeight=3.321,throwRadius=.591,rodLength=2.794
export const rodSeats=[-2.665,-5.392]
export const motionCodes=['rotor','return','linkA','linkB','rodA','rodB','extractors','oscillator','vanes','isolators','governors']
// Shutters and motor mounts keep the aft propellers just clear of both
// faces of the gable. Their casings share these two axis centres.
export const ventX=6.763,ventY=8.176,ventR=1.143
export const ventSpeed=[-3.734,2.593]
export function ventAngle(x,t){
 return t*ventSpeed[+(x>0)]+.172*Math.sin(1.593*t+x)
}
export {rates,offset}
// Return valve cracking pressure. The room mix uses time at the source.
// The vapour field evaluates the same curve at the age of each parcel.
export const reliefPosition=Object.freeze([-.006,1.179])
export function reliefAt(index,time){
 const phase=rates[index]*time+offset[index]
 if(rates[index]===0)return 0
 const primary=Math.max(0,Math.sin(phase-.217))
 const rebound=Math.max(0,-Math.sin(phase+.041))
 const pressure=.117+.833*primary**5+.173*rebound**7
 return pressure*(.817+.183*Math.cos(.647*time+index*7.41))
}
export function crankAt(index,t,side=0) {
 const theta=t*rates[index]+offset[index]+side*Math.PI*.5
 const z=throwRadius*Math.sin(theta),y=shaftHeight+throwRadius*Math.cos(theta)
 const d=Math.sqrt(rodLength**2-z*z)
 return {theta,y,z,block:y+d,cos:d/rodLength,sin:-z/rodLength}
}
export const machineTransform=`
${valveUniforms}
${pivotShader}
void engineTrack(inout vec3 p,inout vec3 n,vec2 ticket,float t,out vec2 turn){
 turn=vec2(1.,.0);
 if(ticket.x>-.5)return;
 int code=int(-ticket.x+.5);
${circulatorMotion}
 if(code==7){
    float h=t*(ticket.y>0.?${ventSpeed[1]}:${ventSpeed[0]})+.172*sin(1.593*t+ticket.y);
    float c=cos(h),s=sin(h);
    vec2 hub=vec2(ticket.y,${ventY});
    mat2 rotation=mat2(c,s,-s,c);
    p.xy=hub+rotation*(p.xy-hub);
    n.xy=rotation*n.xy;
    return;
 }
 int j=clamp(int(floor((ticket.y+19.2)/9.6)),0,3);
${openSpindle}
${driveMotion}
 float theta=crankState[j].x+((code%2)==0?1.57079633:.0);
 float s=sin(theta),c=cos(theta);
 turn=(code%2)==0?vec2(s,-c):vec2(c,s);
 float cyl=${shaftHeight},r=${throwRadius},bar=${rodLength};
 float z=r*s,y=cyl+r*c,full=sqrt(bar*bar-z*z);
 vec2 origin=vec2(cyl,ticket.y);
 vec2 delta=origin;
 if(code>4){
  p.y+=y+full-(cyl+r+bar);
  return;
 }
 if(code>2){
  origin.x+=r;
  delta=vec2(y,ticket.y+z);
  s=-z/bar;c=full/bar;
 }
 mat2 rot=mat2(c,s,-s,c);
 p.yz=rot*(p.yz-origin)+delta;
 n.yz=rot*n.yz;
}
void engineTrack(inout vec3 p,inout vec3 n,vec2 ticket,float t){
 vec2 turn;
 engineTrack(p,n,ticket,t,turn);
}
`
export function prepareMotion(parts){
 for(const part of parts){
   if(!part.options.animated)continue
   const code=motionCodes.indexOf(part.name)
   if(code<0)throw Error('No mechanism for '+part.name)
   const a=part.data
   for(let j=0;j<a.length;j+=14){
     // Corners split at cell boundaries would pull a wheel apart. The
     // furthest rim remains 1.57 m from the boundary even at full lift.
     const n=Math.max(0,Math.min(3,Math.floor((a[j+2]+19.2)/9.6)))
     a[j+12]=-code-1-(code===10?(a[j+12]<0?-a[j+12]-11:a[j+12]):0)
     a[j+13]=code>=7&&code<=8?trunnion[1]:code===6 ? Math.sign(a[j])*ventX : bearings[n]
   }
 }
}
