// A motion cannot cross the space between adjacent crank sets. Split
// the index buffer there and between the hub and crank so that walking
// up to a valve does not submit all four engines to every shadow view.
import {stride} from './casting.js'
import {belt as B,watt as W} from './wattPlan.js'
import {handwheel} from './admission.js'
import {bearings} from './bounds.js'
import {shaftHeight as H,throwRadius as R,rodLength as L,motionCodes} from './crank.js'
const swing=R/L
const lift=Math.sqrt(1-swing*swing)
function grow(b,x,y,z,dx=0,dy=0,dz=0){
 b[0]=Math.min(b[0],x-dx)
 b[1]=Math.min(b[1],y-dy)
 b[2]=Math.min(b[2],z-dz)
 b[3]=Math.max(b[3],x+dx)
 b[4]=Math.max(b[4],y+dy)
 b[5]=Math.max(b[5],z+dz)
}
function include(b,d,i,kind){
 const x=d[i],y=d[i+1],z=d[i+2],origin=d[i+13]
 const u=y-H-R,v=z-origin
 // A pin is exactly circular. In the link's local frame the angle a
 // obeys sin(a)=-R/L*sin(theta), so z can use a much tighter bound
 // near the eye. Always include the unposed geometry as well.
 if(kind===9){
    const spindle=handwheel.x[Math.round((origin+14.4)/9.6)]
    const distance=Math.hypot(x-spindle,y-handwheel.y)
    grow(b,spindle,handwheel.y,z,distance,distance)
 }else if(kind===10){
    const tag=-d[i+12]
    if(tag===11){
       const r=Math.hypot(y-B.upper,v)
       grow(b,x,B.upper,origin,0,r,r)
    }else if(tag===12){
       // A screw head can visit either tangent, including the lowest
       // point of the flywheel about a metre below the unposed part.
       const r=B.R+.012
       grow(b,x,H,origin,0,r,r)
       grow(b,x,B.upper,origin,0,B.r+.012,B.r+.012)
    }else{
       const reach=W.arm+W.pivot+W.mass+W.radius+.005
       grow(b,W.x,W.y-.392,origin,reach,.489,reach)
    }
 }else if(kind<2){
    const r=Math.hypot(y-H,v)
    grow(b,x,H,origin,0,r,r)
 }else if(kind<4){
    const scale=.5*(1+lift)
    grow(b,x,H+scale*u,origin+scale*v,0,
       R+Math.abs(v)*swing+Math.abs(u)*(1-scale),
       R*Math.abs(1-u/L)+Math.abs(v)*(1-scale))
 }else grow(b,x,y-R,z,0,R)
}
export function rotatingSections(part){
 const kind=motionCodes.indexOf(part.name)
 if(kind<0||kind>5&&kind!==9&&kind!==10)return
 const {data:d,indices:src}=part
 const cells=Array.from({length:12},()=>({count:0,at:0,b:[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity]}))
 const bins=new Uint8Array(src.length/3)
 for(let j=0;j<src.length;j+=3){
   const a=src[j]*stride
   const center=d[a+13]
   const k=Math.floor((center+19.2)/9.6)
   if(!Number.isFinite(center)||Math.abs(bearings[k]-center)>.0001)throw Error('Misplaced journal')
   const lane=kind===10?Math.min(2,-d[a+12]-11):kind===0&&d[a]>-.774?Math.hypot(d[a+1]-H,d[a+2]-center)>1.53?2:1:0
   const n=bins[j/3]=k*3+lane
   const cell=cells[n]
   cell.count+=3
   for(let t=0;t<3;t++)include(cell.b,d,src[j+t]*stride,kind)
 }
 const rows=[]
 let ptr=0
 for(const cell of cells){
    if(!cell.count)continue
    cell.at=ptr
    rows.push([ptr,cell.count,...cell.b.map((v,i)=>v+(i<3?-.001:.001))])
    ptr+=cell.count
 }
 const dst=new src.constructor(src.length)
 for(let j=0;j<src.length;j+=3){
    const c=cells[bins[j/3]]
    dst[c.at++]=src[j];dst[c.at++]=src[j+1];dst[c.at++]=src[j+2]
 }
 part.indices=dst
 part.options={...part.options,sections:[rows]}
}
