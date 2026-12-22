// Windfall, river shingle tracked in at the open doors, and fragments
// of friable pointing along the coping. Most of the service lane stays
// swept. Drift accumulates behind the upstand and along the uprights.
import {kitObstacle} from './floorplan.js'
import {M,colour,tone} from './material.js'
import {Y,TAU,pseudo,plus} from './casting.js'
const granite=colour(M.stone,0x81746a)
const gravel=colour(M.stone,0x584333)
const moss=colour(M.mire,0x535624)
const shale=colour(M.coal,0x393632)
const brick=colour(M.cork,0x8c5231)
const stems=colour(M.timber,0x533524)
const plaster=colour(M.lime,0xc4b39a)
const dark=colour(M.soot,0x302721)
const mineral=[granite,gravel,brick,shale,granite,brick,moss,plaster,gravel]
const silt=[dark,moss,shale,gravel,shale,stems,gravel,moss]
const groups=[
 // x, z, span, run, population, tangent of drift, damp
 [3.18,15.67,.22,5.38,124,.013,1],
 [3.14,10.972,.131,2.63,62,.055,0],
 [3.196,5.614,.304,3.421,113,.01,1],
 [3.113,-4.819,.167,3.76,85,.014,0],
 [3.221,-13.36,.223,2.979,68,.017,1],
 [3.15,-18.761,.161,1.851,64,-.021,1],
 [4.137,23.751,.681,2.414,99,.31,0],
 [6.742,24.28,1.23,1.42,82,.718,0],
 [5.818,-23.9,1.42,2.02,124,-.46,0],
 [8.825,-7.515,.756,2.428,119,1.113,0],
 [7.369,-5.461,.662,2.11,77,1.346,0],
 [7.663,-10.676,.488,1.66,48,-.291,0],
 [6.113,4.397,.594,2.64,67,.211,0],
 [9.406,4.217,.33,1.542,119,.063,1],
 [9.583,.224,.52,2.546,79,.141,0],
 [8.516,13.464,1.07,1.881,91,.467,0],
 [9.312,17.748,.626,2.347,93,.176,1],
 [5.477,16.655,1.596,4.15,74,.26,1],
 [6.456,10.649,.903,2.92,52,.12,0],
 [7.307,-17.053,.873,1.761,54,-.27,0],
 [9.527,-18.564,.423,2.524,74,-.02,1],
 [-8.601,21.391,.615,1.727,73,1.086,1],
 [-8.509,-21.091,.357,1.993,49,1.182,0]
]
function pebble(g,x,z,r,paint,rand){
 const n=r>.027?6:r>.016?5:4
 const phase=rand()*TAU,b=r*(.323+.59*rand()),h=b*(.32+.65*rand()),lean=rand()*.72+.224
 const c=Math.cos(phase),s=Math.sin(phase)
 const at=(u,y,w)=>[x+c*u-s*w,y,z+s*u+c*w]
 const foot=[],rim=[]
 for(let i=0;i<n;i++){
   const a=(i+.371*(rand()-.5))*TAU/n
   const k=.772+.222*rand()
   const u=r*Math.cos(a)*k,w=b*Math.sin(a)*k
   foot.push(at(u,-.0006,w))
   rim.push(at(u*(.571+rand()*.398)+r*.092,h*(lean+rand()*.411),w*(.689+rand()*.257)))
 }
 const top=at(r*(rand()-.41)*.45,h*(lean+.43),0)
 const body=tone(paint,.82)
 for(let j=0;j<n;j++){
    const k=(j+1)%n
    g.face(foot[k],foot[j],rim[j],rim[k],body)
    g.face(rim[k],rim[j],top,top,paint)
 }
}
function twig(g,x,z,r,paint,rand){
 const phase=rand()*TAU
 const axis=[Math.cos(phase),0,Math.sin(phase)],gauge=r*.112
 const a=[x,gauge,z],b=plus([x,gauge*1.84,z],axis,r*2.76),c=plus([x,gauge,z],axis,-r*1.53)
 g.rod(c,a,gauge,paint,5,true,gauge*.936)
 g.rod(a,b,gauge,paint,5,true,gauge*.564)
 const p=plus(a,axis,r)
 const q=plus(plus(p,Y,gauge*2.71),[axis[2],0,-axis[0]],r)
 g.rod(p,q,gauge*.74,paint,4,false,gauge*.294)
}
export function gravelField(g){
 const rand=pseudo(8170311)
 const footprints=new Map()
 const key=(x,z)=>x+10000*z
 const place=(x,z,r)=>{
   if(x>9.8||x<3.029&&x>0||Math.abs(z)>25.06)return false
   if(kitObstacle(x,1.72,z,1.66*r))return false
   const u=Math.floor(x*10),w=Math.floor(z*10)
   for(let a=u-1;a<=u+1;a++)for(let b=w-1;b<=w+1;b++){
      const found=footprints.get(key(a,b))
      if(found?.some(([tx,tz,dist])=>(tx-x)**2+(tz-z)**2<.74*(dist+r)**2))return false
   }
   const id=key(u,w)
   const list=footprints.get(id)||[]
   list.push([x,z,r])
   footprints.set(id,list)
   return true
 }
 const deposit=(x,z,scale,wet)=>{
    const m=rand(),a=wet?silt:mineral
    const radius=scale*(.0048+.0272*m**2.74)
    const wood=m>.832&&rand()<.337
    if(!place(x,z,radius*(wood?2.32:1)))return
    const mat=wood?stems:a[Math.floor(rand()*a.length)]
    const hue=tone(mat,.664+rand()*.499)
    if(wood)twig(g,x,z,radius,hue,rand)
    else pebble(g,x,z,radius,hue,rand)
 }
 for(let side of [0,1]){
   g.batch(side?'windfallSouth':'windfallNorth',{lowLight:true,sampling:.526},()=>{
     for(let [u,v,w,d,n,a,wet] of groups){
       if(+(v>0)!==side)continue
       const cs=Math.cos(a),sn=Math.sin(a)
       for(let j=0;j<n;j++){
          const theta=TAU*rand(),rad=rand()**1.21
          const rx=Math.sin(theta)*rad*w,rz=Math.cos(theta)*rad*d
          const x=u+rx*cs+rz*sn,z=v+rz*cs-rx*sn
          deposit(x,z,.847+rand()*.437,wet)
          if(!(j%12))for(let k=0;k<6;k++)deposit(x+(rand()-.5)*.21,z+(rand()-.5)*.26,.68,wet)
       }
     }
   })
 }
}
