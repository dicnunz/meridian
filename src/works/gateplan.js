// Survey points shared by the mason, lamplighter and collision solver.
// The small entrance is wide enough for a bicycle to be walked through.
import {apron} from './bounds.js'
export const gateZ=39.604
export const roadPiers=[-.46,9.918]
export const sidePiers=[-14.917,-12.434]
export const wallEnds=[-20.221,apron.east-.183]
export const lightPosts=roadPiers.map(x=>[x,3.144,gateZ])
export const openWings=roadPiers.map((x,k)=>{
 const side=k*2-1
 // Fold the wing at the visitor bays all the way back. A driver
 // needs the turning circle in front of the workshop. The opposite
 // wing stays by the road, with the warning sign facing arriving cars.
 const angle=side<0?Math.PI-.0987:Math.PI*.5-.0187
 return {x:x-side*.641,z:gateZ-(side<0?.786:.541),span:4.515,angle,side,c:Math.cos(angle),s:Math.sin(angle)}
})
export function turnpike(x,y,z,r){
 if(z<34.319-r||z>40.211+r||y>4.681||y<-.432)return false
 const inside=(l,u)=>x>l-r&&x<u+r
 const dist=Math.abs(z-gateZ)
 if(dist<.241+r&&(
    inside(-20.473,sidePiers[0])||inside(sidePiers[1],roadPiers[0])||inside(roadPiers[1],apron.east+.022)))return true
 if(dist<.582+r&&roadPiers.some(v=>Math.abs(x-v)<.582+r))return true
 if(dist<.387+r&&sidePiers.some(v=>Math.abs(x-v)<.387+r))return true
 for(const {x:u,z:v,span,c,s} of openWings){
   const dx=x-u,dz=z-v
   const a=dx*c-dz*s
   const nearest=Math.min(span,Math.max(0,a))
   if((dx-nearest*c)**2+(dz+nearest*s)**2<(.171+r)**2)return true
 }
 return false
}
