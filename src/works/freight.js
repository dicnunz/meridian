import {M,colour,tone} from './material.js'
import {TAU,X,Y,Z,add,mul,plus,pseudo} from './casting.js'
import {skid,rotor,packCase} from './dispatch.js'
import {cloths,tarpaulin,crateLinen} from './textile.js'
import {nut} from './fittings.js'
const pair=[-1,1]
const timber=colour(M.timber,0xbf9465)
const oak=colour(M.timber,0x876442)
const rust=colour(M.foundry,0x865139)
const engine=colour(M.green,0x3b6861)
const iron=colour(M.iron,0x3d413f)
const bolt=colour(M.zinc,0x837263)
const bands=colour(M.steel,0x595748)
const peg=(g,p,n,r=.0076)=>g.rod(plus(p,n,-.0017),plus(p,n,.0026),r,bolt,7,true)
function base(g,rand){
 const {w,d,h}=skid
 for(let a=-1;a<=1;a++){
  const x=a*(w*.5-.089)
  g.bevel(x,.016,0,.144,.031,d-.019,.0037,oak,48)
  g.bevel(x,.082,0,.116,.101,d-.037,.004,tone(timber,.669+rand()*.236),48)
  for(let b of pair){
   const pt=mul(Z,b)
   for(let j=0;j<2;j++)peg(g,[x+(j-.5)*.056,.064+.031*j,b*(d*.5-.0184)],pt)
  }
 }
 const dimension=d/13
 for(let k=-6;k<=6;k++){
   const z=k*dimension
   g.bevel(0,h-.018,z,w,.036,dimension-.012,.0042,tone(timber,.699+rand()*.341))
   for(let sign of pair)for(let b of pair)peg(g,[sign*(w*.5-.083),h,z+b*.044],Y)
 }
}
function armature(g,rand){
 const {r,y,z,d}=rotor,C=[0,y,z]
 base(g,rand)
 for(const s of pair){
   const k=s*.382+z
   g.bevel(0,.237,k,1.041,.136,.137,.009,tone(oak,.897),32)
   g.box(0,.318,k,.55,.028,.128,rust,32)
   for(let a of pair){
     const x=a*.406
     // Saddles contact the painted barrel along the chamfer.
     g.bevel(x,.428,k,.234,.249,.125,.013,oak,32)
     g.roll([a*.328,.454,k],-a*.759,()=>g.box(.0,.0,0,.047,.126,.138,iron))
     nut(g,[x,.554,k],Y,.024,M.coal,true)
   }
 }
 const h=d*.5
 g.lathe(C,Z,[[-h,.094],[-h,.382],[-h+.022,.424],[-h+.026,.471],
   [-h+.057,.476],[-h+.094,.443],[-h+.121,.416],[h-.121,.416],
   [h-.074,.474],[h-.029,.474],[h-.026,.442],[h,.391],[h,.087]],engine,36)
 // Cooling ribs follow the barrel between the end bells.
 for(let i=0;i<42;i++){
   const t=i*TAU/42
   g.roll(C,t,()=>g.box(0,.448,0,.015,.079,d-.242,tone(engine,.806+.218*rand()),32))
 }
 for(let s of pair){
   const p=plus(C,Z,s*h),n=mul(Z,s)
   g.lathe(p,n,[[-.016,.343],[.014,.341],[.016,.302],[.026,.301],[.026,.233],
     [.075,.182],[.083,.147],[.104,.142],[.104,.085,M.bronze]],engine,32)
   const k=s<0?.381:.333
   g.lathe(p,n,[[.083,.092],[.121,.091],[.149,.083],[k-.006,.083],[k,.077],[k,.017],[k-.011,.008]],M.steel,24)
   for(let i=0;i<12;i++){
     const a=TAU*i/12
     const q=add(plus(p,n,.014),[.32*Math.cos(a),.32*Math.sin(a),0])
     nut(g,q,n,.0146,bolt)
   }
   if(s<0)continue
   g.ring(plus(p,n,.191),n,.095,.027,.116,iron,24)
   g.ring(plus(p,n,.194),n,.151,.103,.071,engine,24)
   g.ring(plus(p,n,.215),n,.188,.025,.041,M.brass,32)
   for(let i=0;i<8;i++){
     const a=TAU*i/8
     const q=add(plus(p,n,.233),[.143*Math.cos(a),.143*Math.sin(a),0])
     nut(g,q,n,.022,M.steel,true)
   }
 }
 tarpaulin(g)
}
function pack(g,rand){
 const {w,d,h}=packCase
 const beam=colour(M.timber,0xa57c57)
 const a=w*.5,b=d*.5
 for(let i=-1;i<=1;i++){
   g.bevel(i*(a-.163),.063,0,.176,.124,d-.043,.009,oak)
 }
 const core=h-.236
 for(const s of pair){
   for(let j=0;j<5;j++){
     const y=.179+core/5*(j+.5)
     g.bevel(s*(a-.056),y,0,.038,core/5-.003,d-.141,.004,tone(timber,.694+rand()*.281))
     g.bevel(0,y,s*(b-.055),w-.151,core/5-.002,.041,.003,tone(timber,.753+rand()*.216))
   }
   for(let k of pair){
     g.bevel(s*(a-.07),.5*h+.061,k*(b-.094),.118,h-.124,.101,.004,beam)
     g.bevel(s*(a-.019),h*.5+.059,k*(b-.134),.036,h-.147,.093,.004,beam)
     for(let j=0;j<6;j++){
       peg(g,[s*(a-.001),.196+j*.133,k*(b-.134)],mul(X,s),.0094)
       peg(g,[s*(a-.07),.212+j*.127,k*(b-.044)],mul(Z,k),.0098)
     }
   }
   g.girder([s*(a-.016),.206,-.352],[s*(a-.016),h-.057,.353],.031,.071,beam,X)
   for(let j=0;j<2;j++){
     const y=j?h-.079:.184
     g.bevel(0,y,s*(b-.022),w-.03,.115,.036,.004,beam)
   }
 }
 for(let j=0;j<7;j++)g.bevel(0,h-.021,(j-3)*d/7,w-.055,.042,d/7-.004,.004,tone(beam,.814+.259*rand()))
 g.box(0,.149,0,w-.126,.046,d-.118,timber)
 for(let sign of pair){
   const x=sign*.534
   g.box(x,h+.002,0,.032,.0039,d+.0063,bands)
   for(let k of pair){
     g.box(x,(h+.124)*.5,k*(b+.001),.032,h-.124,.0043,bands,16)
     g.bevel(x,.356,k*(b+.008),.048,.082,.012,.002,M.zinc)
   }
 }
 crateLinen(g)
}
export function freight(g){
 const rand=pseudo(342735)
 g.batch('unloading',{sampling:.736},()=>g.yaw([skid.x,0,skid.z],skid.yaw,()=>armature(g,rand)))
 g.batch('stores',{sampling:.763},()=>g.yaw([packCase.x,0,packCase.z],packCase.yaw,()=>pack(g,rand)))
 cloths(g)
}
