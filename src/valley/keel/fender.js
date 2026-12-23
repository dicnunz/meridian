import {fleetNear} from './traffic.js'
import {clamp,wrap} from '../../land.js'
const {sin,cos,hypot,abs,min,max}=Math
// Full beam at the rub rail. Local vectors point along the keel and
// to starboard, respectively. Test every edge of both convex outlines.
export const skiff=[[-2.26,.973],[-1.94,1.088],[.5,1.17],[1.34,1.117],
             [2.57,.85],[3.41,.439],[4.08,.048]]
const sloop=[-1,-.73,-.41,-.16,0,.19,.4,.6,.8,.95,1]
    .map(s=>[6.213*s,1.819*(1-(s<0?.396:.977)*abs(s)**2.02)])
const own=new Float64Array(skiff.length*4),target=new Float64Array(sloop.length*4)
function hull(points,path,x,z,s,c,r){
  let i=0
  function at(u,w){
    points[i++]=x+r*(s*u+c*w)
    points[i++]=z+r*(-c*u+s*w)
  }
  for(let j=0;j<path.length;j++)at(path[j][0],path[j][1])
  for(let j=path.length-1;j>=0;j--)at(path[j][0],-path[j][1])
}
export function separation(x,z,h,o){
  const dx=o.x-x,dz=o.z-z
  if(dx**2+dz**2>11**2)return null
  hull(own,skiff,0,0,sin(h),cos(h),1)
  hull(target,sloop,dx,dz,o.dx,-o.dz,o.scale)
  let gap=Infinity,nx=0,nz=0,px=0,pz=0
  for(const poly of [own,target]){
    for(let i=0,j=poly.length-2;i<poly.length;j=i,i+=2){
      const ex=poly[i]-poly[j],ez=poly[i+1]-poly[j+1]
      const sign=dx*ez-dz*ex>0?-1:1
      const k=sign/hypot(ex,ez),a=ez*k,b=-ex*k
      let low=Infinity,high=-Infinity,index=0
      for(let m=0;m<own.length;m+=2){
        const d=own[m]*a+own[m+1]*b
        if(d<low){low=d;index=m}
      }
      for(let m=0;m<target.length;m+=2)high=max(high,target[m]*a+target[m+1]*b)
      const amount=high-low+.079
      if(amount<0)return null
      if(amount<gap){
        gap=amount;nx=a;nz=b;px=own[index];pz=own[index+1]
      }
    }
  }
  return {nx,nz,gap,px,pz}
}
export function inWay(x,z,h,t){
  let blocked=false
  fleetNear(x,z,t||0,11,o=>{if(separation(x,z,h,o))blocked=true})
  return blocked
}
// The auxiliary is much lighter than a sloop. Resolve the impact against
// the moving side, transfer the tangential part to sway and yaw, damp
// both through the water. A stationary launch can be pushed aside too.
export function fend(p,dt,legal){
  const boat=p.boat
  const free=(x,z,h)=>legal(x,z,h)
  if(boat.sway||boat.kick){
    const s=sin(p.heading),c=cos(p.heading)
    const x=wrap(p.x+c*dt*boat.sway),z=p.z+s*dt*boat.sway
    const turn=boat.kick*dt
    if(free(x,z,p.heading+turn)){
      p.x=x;p.z=z;p.yaw+=turn;p.heading+=turn
    }
    boat.sway*=Math.exp(-dt*1.87)
    boat.kick*=Math.exp(-dt*3.56)
    if(abs(boat.sway)+abs(boat.kick)<.002)boat.sway=boat.kick=0
  }
  fleetNear(p.x,p.z,(p.now||0)+dt,11,o=>{
    const hit=separation(p.x,p.z,p.heading,o)
    if(!hit)return
    const {nx,nz,gap,px,pz}=hit
    const f=sin(p.heading),g=cos(p.heading)
    const along=f*nx-g*nz,across=g*nx+f*nz
    const approach=o.speed*(o.dx*nx+o.dz*nz)-p.v*along-(boat.sway||0)*across
    const response=max(0,approach)*1.137
    const x=wrap(p.x+(gap+.011)*nx),z=p.z+(gap+.011)*nz
    if(free(x,z,p.heading)){p.x=x;p.z=z}
    p.cruise=null
    p.v=clamp(p.v+along*response,-8,24.7)
    boat.sway=clamp((boat.sway||0)+across*response,-8,8)
    boat.kick=clamp((boat.kick||0)+(px*nz-pz*nx)*response*.051,-.98,.98)
    p.roll=clamp((p.roll||0)-across*min(response*.017,.13),-.34,.34)
    if(approach>.77&&(!boat.fender||p.now-boat.fender.t>.39))boat.fender={t:p.now,speed:approach,side:across,x:wrap(p.x+px),z:p.z+pz}
  })
}
