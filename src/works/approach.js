import {shoreline} from './bounds.js'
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
