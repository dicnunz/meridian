// An input score for a single continuous free flight. All positions in the clip
// are integrated by the shipped move() path. The calculation below only steers
// the facing and speed slider, plus E, D, Q, W, Shift, like the live controls.
const {sin,cos,exp,atan2,PI,hypot,min,max,round}=Math
const R=15000,dt=1/60,k=1-exp(-4.6*dt),full=2*PI*R
export const up=590,arc=430,down=590,across=up+arc,gate=across+down
const logistic=(u)=>min(1,max(0,u))
const smooth=(a,b,x)=>{const y=logistic((x-a)/(b-a));return y*y*(3-2*y)}
function curve(n,fn,total){
 let values=Array.from({length:n},(_,k)=>fn((k+.5)/n))
 const factor=total*60/values.reduce((a,b)=>a+b,0)
 let residue=0
 return values.map(x=>{
    const goal=x*factor+residue
    const shift=goal>448?7.5:1
    const v=5*max(2,min(90,round(goal/shift/5)))*shift
    residue=goal-v
    return v
 })
}
export function roadAt(r,x){
 let a=0,b=r.x.length-1
 while(a+1<b){let j=(a+b)>>1;if(r.x[j]<x)a=j;else b=j}
 const v=(x-r.x[a])/(r.x[b]-r.x[a])
 const z=r.z[a]+v*(r.z[b]-r.z[a])
 const vx=r.dx[a]+v*(r.dx[b]-r.dx[a])
 const vz=r.dz[a]+v*(r.dz[b]-r.dz[a])
 return {z:z+6.4/vx,face:atan2(vx,-vz)}
}
export function route(start,finish){
 const dist=finish.x+full-start.x, drift=finish.z-start.z,final=finish.y
 const yTarget=13081
 const riseLaw=t=>.000096+t**3.66*(1-t)**1.958
 const lift=curve(up,riseLaw,yTarget-start.y),descend=curve(down,t=>riseLaw(1-t),yTarget-final)
 const radius=R-(start.y+lift.reduce((a,b)=>a+b,0)/60)
 const run=curve(arc,t=>.02+smooth(0,.256,t)*(1-smooth(.747,1,t)),hypot(dist*radius/R,drift)*1.037)
 const speed=[0,...lift,...run,...descend]
 const bend=Array.from({length:arc},(_,i)=>2*(i+.5)/arc-1)
 function sim(a,b,log){
  let x=start.x,z=start.z,y=start.y,vx=0,vy=0,vz=0
  for(let i=1;i<speed.length;i++){
    const v=speed[i]
    const side=i>up&&i<=across
    const angle=side?a+b*bend[i-up-1]:0
    const f=side?0:i<=up?v:-v
    vx+=(v*Number(side)*cos(angle)-vx)*k;vz+=(v*Number(side)*sin(angle)-vz)*k
    vy+=(f-vy)*k;y+=dt*vy
    x+=vx*dt*R/(R-y);z+=vz*dt
    if(log)log.push([x,y,z])
  }
  return [x-(dist+start.x),z-finish.z,y-final]
 }
 let a=atan2(drift,dist*radius/R),b=.57
 for(let turn=0;turn<12;turn++){
    const [u,v]=sim(a,b),ep=1e-5
    if(hypot(u,v)<.0001)break
    const [x,y]=sim(a+ep,b),[w,z]=sim(a,b+ep)
    const det=(x-u)*(z-v)-(w-u)*(y-v)
    a-=ep*((z-v)*u-(w-u)*v)/det
    b-=ep*((x-u)*v-(y-v)*u)/det
 }
 const data=[]
 const residual=sim(a,b,data)
 if(hypot(residual[0],residual[1])>.01||Math.abs(residual[2])>15)throw Error('Route '+residual)
 return {speed,a,b,data,residual}
}
export function angleAt(route,i){
 const u=(i-up-.5)/arc
 return route.a+route.b*(2*u-1)
}
