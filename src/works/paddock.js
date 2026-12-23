// The service entrance is in the station survey. Geometry and the
// pedestrian / vehicle contact code can query it without a terrain load.
import {factoryWay} from './approach.js'
import {shoreline as E} from './bounds.js'
const {atan2,abs,max,min}=Math
export function stake(index,d){
 const a=factoryWay[index]
 return {x:a.x-E.x-a.v*d,z:a.z-E.z+a.u*d,yaw:atan2(-a.u,-a.v)}
}
export const signs=[
 // name, width, height above road, approach direction
 {x:-72.346,z:92.405,name:'intake',w:2.864,h:1.862,yaw:-.156},
 {...stake(15,5.737),name:'speed',w:.658,h:1.873},
 {...stake(13,-5.596),name:'lane',w:1.658,h:2.321,yaw:.097},
 {...stake(76,-5.38),name:'caution',w:.826,h:1.733,yaw:2.734}
]
export const markerPosts=[16,31,48,57,64,70].map(i=>stake(i,-4.66))
const fence=(begin,end)=>Array.from({length:(end-begin)/2+1},(_,i)=>{
 const j=begin+i*2
 return stake(j,factoryWay[j].width+2.997+.269*Math.sin(j*.214)+.108*Math.sin(j*2.56))
})
export const rails=[fence(20,38),fence(44,84)]
export const poles=[
 {x:-11.49,z:54.364,yaw:.684,high:8.912},
 {x:-34.241,z:56.311,yaw:1.517,high:8.471},
 {x:-64.62,z:59.617,yaw:1.814,high:8.621}
]
export const cabinet={x:-67.214,z:59.591,w:2.923,d:1.642}
const signRoots=signs.flatMap(s=>(s.w>2?[-1,1]:[0]).map(v=>({
 x:s.x+v*s.w*.356*Math.cos(s.yaw),z:s.z-v*s.w*.356*Math.sin(s.yaw)
})))
function segment(x,z,a,b,r){
 const dx=b.x-a.x,dz=b.z-a.z
 const v=min(1,max(0,((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz)))
 return (x-a.x-v*dx)**2+(z-a.z-v*dz)**2<r*r
}
export function roadside(x,y,z,r=.29,driving=false){
 x-=E.x;z-=E.z
 if(x< -76-r||x>17+r||z<50-r||z>95+r||y<.1||y>19)return false
 if(abs(x-cabinet.x)<cabinet.w*.5+r+.13&&abs(z-cabinet.z)<cabinet.d*.5+r+.184&&y<10.1)return true
 for(let p of poles)if((x-p.x)**2+(z-p.z)**2<(r+.179)**2)return true
 for(let p of signRoots)if((x-p.x)**2+(z-p.z)**2<(r+.081)**2)return true
 if(!driving)for(let p of markerPosts)if((x-p.x)**2+(z-p.z)**2<(r+.082)**2)return true
 if(z<53-r)return false
 for(let line of rails){
    for(let i=1;i<line.length;i++){
       const a=line[i-1],b=line[i]
       if(abs(x-b.x)>4+r||abs(z-b.z)>4+r)continue
       if(segment(x,z,a,b,.11+r))return true
    }
 }
 return false
}
