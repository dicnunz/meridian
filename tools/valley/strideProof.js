import assert from 'node:assert/strict'
import {Matrix4,Vector3} from 'three'
import {pace,advancePace,lower,eyeMotion,cushion,spring} from '../../src/valley/stride.js'
import {glide} from '../../src/valley/slide.js'
import {faceTrail,hikePose} from '../../src/hiking.js'
import {wrap,C} from '../../src/land.js'

const {sin,cos,abs,min,max,PI,hypot}=Math
let pairs=0,legs=0,slides=0,jumps=0,span=0,err=0,glance=0,stop=0
const h={}
for(const dt of [.004, .0071,.03125,.096,.118,.192,.29,.359,.618,1]){
   for(let i=1;i<=32;i++){
     const cap=1.241+24*i/32,rate=3.937+16*i/32
     for(let j=1;j<=512;j++){
       const start=16.1*j/512
       const d=advancePace(start,rate,cap,dt,h),v=h.dv
       let dv=0,ds=0
       const n=j%8+3
       for(let k=0;k<n;k++){
         ds+=dv*dt/n+advancePace(start-dv,rate,cap,dt/n,h)
         dv+=h.dv
       }
       err=max(err,abs(v-dv),abs(d-ds))
       assert(dv<=start+1e-9&&dv<=cap*dt+1e-9)
       pairs++
     }
   }
}
assert(err<.0000001)
const track={x:0,z:0,vx:0,vz:0}
const basis=x=>x
for(let j=0;j<187;j++)for(let k=0;k<151;k++){
   const theta=2*PI*(j+.017)/187
   const a=cos(theta),b=sin(theta)
   const sway=(k/150-.5)*PI*.968
   const u=cos(theta+sway),v=sin(theta+sway)
   const t=.071+.487*sin(321*j+17*k)**2
   const free=(x,z)=>x*a+z*b<.042
   track.x=track.z=0
   track.vx=u;track.vz=v
   glide(track,h,t*u,t*v,free,basis)
   assert(free(track.x,track.z))
   const advance=track.z*a-track.x*b
   const difference=abs(advance-t*sin(sway))
   glance=max(glance,difference)
   slides++
}
const rates=[18,24,30,36,48,50,60,72,90,120,144,180,240,360]
const make=()=>({x:0,z:0,y:1.72,yaw:0,pitch:0,mode:'walk',vy:0,vx:0,vz:0,now:3})
let minStop=1e9,maxStop=0,minDip=1e9,maxDip=0
for(const hz of rates){
 const p=make(),h=faceTrail(p)
 const dt=1/hz
 for(let j=0;j<hz*3;j++){
   p.now+=dt
   const move=j<hz*2
   pace(p,h,+move,0,true,false,false,dt)
   p.z+=h.dz
   if(j===hz*2-1)stop=p.z
 }
 minStop=min(minStop,stop-p.z);maxStop=max(maxStop,stop-p.z)
 const direction=wrap(C/2-.001)
 p.x=direction;p.z=0;p.vx=6;p.vz=0
 glide(p,h,.474,0,()=>true,wrap)
 assert(abs(wrap(p.x-direction)-.474)<1e-9)
 lower(p,h)
 for(let j=0;j<hz;j++){
    p.now+=dt
    pace(p,h,0,0,false,false,false,dt)
    const y=eyeMotion(p,h,0,dt,0)
    assert(abs(y+.482*h.fold)<.00001)
    assert(h.fold>=0&&h.fold<=1)
    assert(h.nod===0&&h.bank===0&&h.sway===0)
 }
 assert(h.fold>.999)
 lower(p,h)
 const strike=cushion(h,4.63)
 assert(strike>.634&&strike<1)
 let low=0
 for(let j=0;j<hz*2;j++){
   p.now+=dt
   pace(p,h,0,0,false,false,true,dt)
   if(spring(p,h,1.72))jumps++
   eyeMotion(p,h,0,dt,1)
   low=max(low,-h.dip)
 }
 minDip=min(low,minDip);maxDip=max(low,maxDip)
 assert(h.fold<.001&&h.dip===0)
}
assert.equal(jumps,rates.length)
assert(maxStop-minStop<.001&&minStop>1)
const m=Array.from({length:15},()=>new Matrix4())
const joint=i=>new Vector3().setFromMatrixPosition(m[i])
for(let i=0;i<=8;i++)for(let k=0;k<=128;k++)for(let j=0;j<=64;j++){
    const p=make()
    const h=faceTrail(p)
    h.fold=i/8
    h.gait=j/64
    h.speed=k*.061
    h.backing=(j&1)>0
    h.dip=-(sin(j*.076)**2)*.103
    hikePose(m,p,k/91,(x,z)=>.21*x-.18*z)
    for(const k of [3,6]){
       const hip=joint(k),knee=joint(k+1),foot=joint(k+2)
       span=max(span,abs(hip.distanceTo(knee)-.437),abs(knee.distanceTo(foot)-.43))
       legs++
    }
}
console.log({pairs,legs,slides,jumps,span,err,glance,minDip,maxDip,minStop,maxStop})
assert(span<1e-8)
assert(glance<.037)
