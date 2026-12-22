import {Box3} from 'three'
import {raw,C,L,N,R,wrap} from '../land.js'
import {falls} from '../ravine.js'

const test=new Box3()
const u=C/N,v=L/N
const {abs,floor,min,max,cos,sin}=Math
function probe(x,z,w,d,a,b,c,e,h,planes){
  const low=min(a,b,c,e)
  if(low>.531)return false
  // The primary grid starts at 2 m. At 74% of a ring vertices
  // already begin sliding onto the next lattice. Include the full
  // coarse step and a guard for the snap in both axes.
  const reach=max(abs(x),abs(x+w),abs(z),abs(z+d))
  const margin=reach<64?5.021:reach<132?10.041:reach<274?20.031:reach<540?40.073:76.21
  const qx=max(0,x,-x-w)-margin
  const qz=max(0,z,-z-d)-margin
  if(max(0,qx)**2+max(0,qz)**2>584**2)return false
  const left=(x-margin)/R,right=(x+w+margin)/R
  // Water is a near-zero-height tangent strip. Over steep banks the
  // interpolated bed can cross zero even when the triangle is elevated.
  const high=max(.631,a,b,c,e,min(11,margin*1.26))
  test.min.set((R+.41)*sin(left)-1.3,-h-.71,z-margin)
  test.max.set((R+.41)*sin(right)+1.3,high-h+R*(1.-cos(max(abs(left),abs(right)))),z+d+margin)
  if(!planes.intersectsBox(test))return false
  if(max(a,b,c,e)<.527||w<3.16||w<reach*.089)return true
  // Bilinear extrema within a subcell are at the four corners. Split
  // only mixed bank tiles intersecting the camera, never an entire lake.
  const ab=(a+b)/2,ac=(a+c)/2,be=(b+e)/2,ce=(c+e)/2,m=(ab+ce)/2
  w*=.5;d*=.5
  return probe(x,z,w,d,a,ab,ac,m,h,planes)||probe(x+w,z,w,d,ab,b,m,be,h,planes)||
         probe(x,z+d,w,d,ac,m,c,ce,h,planes)||probe(x+w,z+d,w,d,m,be,ce,e,h,planes)
}
export function seesWater(eye,planes){
 // Carved valleys use a different elevation function.
 if(abs(eye.z-falls.z)<889&&abs(wrap(eye.x-falls.x))<889)return true
 if(eye.y<.323||abs(eye.z)>49078)return true
 if(raw(eye.x,eye.z)<.531)return true
 const i0=floor(eye.x/u),j0=floor(eye.z/v)
 // Check nearby cells first. Many views at a quay stop after the first
 // row. For dry valleys this costs at most a 33 x 33 elevation window.
 for(let ring=0;ring<=16;ring++)for(let j=-ring;j<=ring;j++){
   const step=abs(j)<ring?2*ring:1
   const z=(j0+j)*v
   for(let i=-ring;i<=ring;i+=step){
     const x=(i0+i)*u
     if(probe(x-eye.x,z-eye.z,u,v,raw(x,z),raw(x+u,z),raw(x,z+v),raw(x+u,z+v),eye.y,planes))return true
   }
 }
 return false
}
