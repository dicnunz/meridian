import {ground,shift} from '../land.js'
import {shoreline} from './bounds.js'
import {factoryWay} from './approach.js'
import {M,colour,tone} from './material.js'
import {pseudo} from './casting.js'
// Use ruled strips for the crown and each shoulder. At the flare,
// the back edge is cut against the actual lane shift, not its tangent.
export function serviceWay(g,distant=false){
 const random=pseudo(4866)
 const worn=colour(M.pitch,0x413e38)
 const gravel=colour(M.floor,0x756553),concrete=tone(M.keystone,.792)
 const paint=colour(M.enamelWay,0xe2d5b5)
 function cross(section,dist,lift=.0){
   let x=section.x-section.v*dist,z=section.z+section.u*dist
   if(section.s<5)x+=Math.max(0,(1-section.s/5))*(shift(z)-shift(section.z)+.09)
   const crown=.071+.021*Math.max(0,1-Math.abs(dist)/section.width)
   const blend=Math.min(1,(factoryWay.at(-1).s-section.s)/2.763)
   let h=ground(x,z)-shoreline.y+.053+(crown-.053)*blend+lift
   return [x-shoreline.x,h,z-shoreline.z]
 }
 function strip(a,b,u,v,mat,lift){
   const p=cross(a,u(a),lift),q=cross(a,v(a),lift)
   const r=cross(b,v(b),lift),s=cross(b,u(b),lift)
   // Keep a continuous arclength and cross-track coordinate at the bend.
   const k=1/mat.repeat
   const uv=[[u(a)*k,a.s*k],[v(a)*k,a.s*k],[v(b)*k,b.s*k],[u(b)*k,b.s*k]]
   if(u(a)<v(a))g.face(p,q,r,s,mat,null,uv)
   else g.face(s,r,q,p,mat,null,uv.reverse())
 }
 if(distant){
   for(let j=0;j<factoryWay.length-1;j+=2){
     strip(factoryWay[j],factoryWay[Math.min(factoryWay.length-1,j+2)],s=>-s.width,s=>s.width,worn,.092)
   }
   return
 }
 g.batch('roadLanding',{noBake:true,siding:true},()=>{
   for(let j=0;j<factoryWay.length-1;j++){
     const a=factoryWay[j],b=factoryWay[j+1]
     for(let side of [-1,1]){
       const tuck=(t,q)=>side*(t.width+q)
       for(let k=0;k<3;k++){
        const u=t=>side*t.width*k/3,v=t=>side*t.width*(k+1)/3
        strip(a,b,u,v,worn,0)
       }
       const fringe=.561+.122*random()
       strip(a,b,t=>tuck(t,0),t=>tuck(t,fringe),gravel,-.021)
       strip(a,b,t=>tuck(t,-.211),t=>tuck(t,-.142),paint,.011)
       const s=cross(a,tuck(a,fringe),-.018),t=cross(b,tuck(b,fringe),-.018)
       const p=cross(a,tuck(a,1.053),-.163),q=cross(b,tuck(b,1.053),-.163)
       g.face(t,s,p,q,gravel)
       if(j>70&&j<87){
         const A=cross(a,tuck(a,.081)),B=cross(b,tuck(b,.081))
         const k=[A[0],A[1]+.048,A[2]],l=[B[0],B[1]+.048,B[2]]
         g.girder(k,l,.146,.154,concrete,[-a.v,0,a.u])
       }
     }
     if(a.s>13&&j<68&&Math.floor(a.s*.336)%2)
      strip(a,b,()=>-.051,()=>.051,colour(M.enamelWay,0xcb9944),.009)
   }
 })
}
