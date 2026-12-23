// The tiled side hall continues onto the old steam packet landing.
// Coordinates shared by roof, casting and collision.
import {shoreline,length as L} from './bounds.js'
export const front=4.73
export const span=3.146
export const columnZ=-L-5.426
export const lipZ=columnZ-.351
export const knees=[-17.863,-7.017,.012,9.513,14.294]
export const postZ=-31.472
export const seats=[[-.471,-26.188,2.206],[-6.432,-26.169,2.675]]
export const verandaRoof=[shoreline.x+front,shoreline.y+2.07,shoreline.z+.5*(lipZ-L-.18),span+.273,2.54,.5*(-L-.18-lipZ)]
export function porticoCover(x,y,z){
 if(z< -L-.18&&z>lipZ&&Math.abs(x-front)<span+.273&&y>-.59&&y<4.61)return verandaRoof
 return null
}
export const doorStops=[-1,1].map(side=>{
  const theta=Math.PI*.5-side*(side>0?.473:.158)
  return {side,x:1.863*side,z:-.502,theta,c:Math.cos(theta),s:Math.sin(theta)}
})
function swingContact(px,pz,r){
 for(const {x,z,c,s} of doorStops){
   const dx=px-x,dz=pz-z
   const reach=dx*c-dz*s
   // Test the support circle against the closest part of each
   // open door. A padded rectangle catches a passing trolley on the
   // outside of the corner even when the nearest point is clear.
   const end=Math.max(0,-.049-reach,reach-1.859)
   if(end>r)continue
   const cross=Math.abs(dx*s+dz*c)
   const edge=Math.max(0,cross-.074)
   if(end*end+edge*edge<=r*r)return true
   const along=Math.max(0,.184-reach,reach-1.807)
   const handles=Math.max(0,cross-.184)
   if(along*along+handles*handles<=r*r)return true
 }
 return false
}
export function porticoWall(x,y,z,r){
 if(y<2.971&&z<postZ+.871+r){
   for(let k=0;k<knees.length;k++){
     const dx=x-knees[k],dz=z-postZ
     if(Math.hypot(dx,dz)<.239+r)return true
     if(k===1&&Math.abs(dx)<.507+r&&Math.abs(dz-.216)<.191+r&&y<2.125)return true
   }
 }
 if(y<2.978&&z>-26.625-r&&z< -25.72+r){
   for(const [sx,sz,w] of seats){
     if(Math.abs(sx-x)<w*.5+.011+r&&Math.abs(z-sz)<.341+r)return true
   }
 }
 if(z>-L-.286+r||z<columnZ-.611-r||y>5.992)return false
 if(Math.abs(Math.abs(x)-8.6)<.204+r&&z>-L-1.058-r)return true
 const d=Math.abs(x-front)
 if(d>span+.674+r)return false
 if(d<2.973+r&&z>-L-2.391-r&&swingContact(x-front,z+L,r))return true
 const u=d-span
 if(y>2.914&&d>span-.946-r&&Math.abs(z-columnZ)<.231+r)return true
 if(y>3.411&&d>span-.231-r)return true
 if(y>3.495&&Math.abs(z-columnZ)<.183+r)return true
 if(Math.abs(u)<.179+r&&z> -L-.612-r)return true
 if(Math.abs(u)<.211+r&&Math.abs(z-columnZ)<.219+r)return true
 if(Math.abs(u-.228)<.093+r&&Math.abs(z-columnZ-.254)<.229+r)return true
 return false
}
