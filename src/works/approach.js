import {shoreline} from './bounds.js'
import {shift} from '../roads/frame.js'
// The front elevation faces the road from the farm. This approach carries
// timber and pump components down a shallow S and turns onto the apron.
// Easing the last bend gives a delivery truck room to reverse straight in.
const first=[[-37.288,-25751.271],[-22.712,-25751.036],[-10.742,-25753.184],[4.83,-25756.176]]
const bend=[[4.83,-25756.176],[23.894,-25759.831],[43.729,-25756.812],[43.729,-25780.57]]
function at(points,t){
 const f=1-t,[a,b,c,d]=points
 const sample=j=>f*f*f*a[j]+3*f*f*t*b[j]+3*f*t*t*c[j]+t*t*t*d[j]
 const slope=j=>3*f*f*(b[j]-a[j])+6*t*f*(c[j]-b[j])+3*t*t*(d[j]-c[j])
 const u=slope(0),v=slope(1),s=Math.hypot(u,v)
 return {x:sample(0),z:sample(1),u:u/s,v:v/s}
}
function rows(){
 const out=[]
 let dist=0
 const total=88
 for(let k=0;k<=total;k++){
   const p=k<38?at(first,k/38):at(bend,(k-38)/(total-38))
   if(k){
    const a=out[k-1]
    dist+=Math.hypot(a.x-p.x,a.z-p.z)
    a.dx=p.x-a.x;a.dz=p.z-a.z
    a.lengthInv=1/(a.dx*a.dx+a.dz*a.dz)
   }
   p.s=dist
   p.width=3.476+3.71*Math.pow(Math.max(0,1-dist*.07353),2)+.524*Math.max(0,(k-total+16)/16)
   out.push(p)
 }
 return out
}
export const factoryWay=rows()
export function bySiding(x,z,pad=0){
 if(x< -46-pad||x>51+pad||z< -25789-pad||z> -25742+pad)return false
 for(let i=1;i<factoryWay.length;i++){
   const e=factoryWay[i-1],w=e.width+pad
   const u=x-e.x,v=z-e.z
   if(Math.abs(u)>w+2||Math.abs(v)>w+2)continue
   const t=Math.min(1,Math.max(0,(e.dx*u+e.dz*v)*e.lengthInv))
   if((u-e.dx*t)**2+(v-e.dz*t)**2<w*w)return true
 }
 return false
}
export const roadEnd=shoreline.z+50.43

// The last few metres follow the curved edge of the main road. Keep
// the rendered mesh and tyre sampler on the same cross sections.
export function sectionX(e,dist,z) {
 const x=e.x-e.v*dist
 return e.s<5?x+(1-e.s/5)*(shift(z)-shift(e.z)+.09):x
}

// Tie the approach crown into the county road. Project onto the first
// tangent even on the far side of the end section, where along is clamped
// to zero. Reach level pavement before the chart clip at x = -39.
export function junctionBlend(x,z){
 if(x>=-34)return 1
 const p=factoryWay[0]
 const s=(x-p.x)*p.u+(z-p.z)*p.v
 const t=Math.max(0,Math.min(1,(s+1.46)/2.59))
 return t*t*(3-2*t)
}

// Each wheel samples the same crown used to dress the approach. Interpolate
// along the segment for the widening at the junction and on the last turn.
export function sidingLift(x,z){
 if(x< -39||x>50||z<roadEnd||z> -25743)return 0
 let best=78.1,along=0,width=0
 // The flare tapers rapidly and the course of the centre line changes
 // at each section. Projecting to the nearest segment would skip part
 // of that taper when the closest point changes sides of a joint.
 if(x<-21){
   let a=factoryWay[0],d=(z-a.z)/a.u
   let left=sectionX(a,d,z)
   for(let i=1;i<=18;i++){
     const b=factoryWay[i],r=(z-b.z)/b.u
     const right=sectionX(b,r,z)
     if(right>=x){
       const t=Math.max(0,(x-left)/(right-left))
       const across=d+(r-d)*t
       width=a.width+(b.width-a.width)*t
       best=across*across
       along=a.s+(b.s-a.s)*t
       break
     }
     a=b; d=r; left=right
   }
 }else for(let i=0;i<factoryWay.length-1;i++){
   const e=factoryWay[i],u=x-e.x,v=z-e.z
   if(Math.abs(u)>9.4||Math.abs(v)>9.4)continue
   const k=Math.max(0,Math.min(1,(u*e.dx+v*e.dz)*e.lengthInv))
   const d=(u-k*e.dx)**2+(v-k*e.dz)**2
   if(d>=best)continue
   best=d
   width=e.width+(factoryWay[i+1].width-e.width)*k
   along=e.s+(factoryWay[i+1].s-e.s)*k
 }
 if(width===0)return 0
 // The gravel overlaps the last seven centimetres of the bitumen.
 // Ease both ends so a turning wheel does not pick up a sharp slope
 // change just as it leaves the flare.
 const d=Math.sqrt(best)
 const edge=Math.max(0,Math.min(1,(d-width+.071)/1.061))
 const fade=1-edge*edge*(3-2*edge)
 const crown=.071+.021*Math.max(0,1-d/width)
 const blend=Math.min(1,(factoryWay.at(-1).s-along)/2.763)
 return (.053+(crown-.053)*blend)*fade*junctionBlend(x,z)
}
