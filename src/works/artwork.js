import {M,tone,colour} from './material.js'
import {folio,labelUV} from './folio.js'
import {X,Y,PI,pseudo} from './casting.js'
import {length as L} from './bounds.js'

const trim=colour(M.enamel,0x153d3a)
const clay=colour(M.stone,0x79735e)
const walnut=colour(M.timber,0x5f3624)
const bronze=tone(M.brass,.738)
const shadow=colour(M.timber,0x39261b)
const paper=colour(M.paper,0xa89973)
const laid=colour(M.letterpress,0xf7ecd7)
const both=[-1,1]

// A civic faience relief made from 576 kiln-fired squares. The image
// is continuous, but each tile catches its own reflection. Keep the
// glaze just proud of the bed, with unprinted returns and visible grout.
export const mural={x:-6.588,y:3.773,z:L-.316,step:.1825}
function tileWall(g){
 const {x,y,z,step:d}=mural
 const w=d*32,h=d*18,m=.00137
 g.yaw([x,y,z],PI,()=>{
   g.box(0,0,.022,w+.152,h+.152,.052,M.spall,2)
   g.box(0,0,.058,w+.021,h+.026,.027,clay,2)
   const rng=pseudo(110825)
   const [[u,v],,[r,t]]=labelUV('tide',2)
   const uv=(x,y)=>[u+(r-u)*(.5+x/w),v+(t-v)*(.5+y/h)]
   g.accuracy(.497,()=>{
     for(let i=0;i<18;i++){
       const b=(i-9)*d+m,top=b+d-2*m
       for(let j=0;j<32;j++){
          const a=(j-16)*d+m,end=a+d-2*m
          const depth=.077+.0031*rng(),twist=(rng()-.5)*.00229
          const p=[a,b,depth],q=[end,b,depth+twist],s=[a,top,depth-twist],r=[end,top,depth]
          const mat=tone(M.faience,.93+rng()*.108)
          g.face(p,q,r,s,mat,null,[uv(a,b),uv(end,b),uv(end,top),uv(a,top)])
          for(let [s0,s1] of [[p,q],[q,r],[r,s],[s,p]]){
            g.face(s1,s0,[s0[0],s0[1],.067],[s1[0],s1[1],.067],clay)
          }
       }
     }
   })
   for(let i of both){
     g.bevel(0,i*(h*.5+.062),.064,w+.259,.111,.131,.01,trim)
     g.box(0,i*(h*.5+.051),.132,w+.268,.012,.009,bronze)
     g.bevel(i*(w*.5+.063),0,.061,.117,h+.016,.122,.009,trim)
     g.box(i*(w*.5+.051),0,.123,.012,h+.025,.009,bronze)
     for(let j of both){
       const x=i*(w*.5+.069),y=j*(h*.5+.07)
       g.rod([x,y,.124],[x,y,.146],.034,bronze,12,true)
     }
   }
   g.bevel(0,-h*.5-.148,.107,w+.346,.087,.247,.014,M.keystone)
 })
}
function print(g,name,y,z,width,roll){
 const h=width*folio[name][3]/folio[name][2]
 const wood=name==='paper'?walnut:name==='pool'?trim:shadow
 g.yaw([-11.117,y,z],-PI*.5,()=>{
   g.roll([0,0,0],roll,()=>{
     const u=width+.073,v=h+.073
     g.box(0,0,.014,u,v,.031,wood,2)
     g.box(0,0,.027,u-.007,v-.007,.009,paper,2)
     g.plane([0,0,.033],[width,0,0],[0,h,0],laid,labelUV(name))
     for(let s of both){
       g.bevel(s*(u*.5-.004),0,.035,.035,v,.051,.0039,wood,48)
       g.bevel(0,s*(v*.5+.011),.035,u+.023,.026,.049,.0031,wood)
       g.box(s*(u*.5-.02),0,.047,.004,v,.01,bronze,48)
       g.box(0,s*(v*.5-.001),.042,u-.041,.003,.014,bronze,12)
     }
   })
 })
}
export function publicArt(g){
 g.batch('tide',{sampling:.736},()=>tileWall(g))
 g.batch('press',{sampling:1.063},()=>{
   print(g,'paper',1.98,-2.519,.518,-.012)
   print(g,'pool',2.196,4.971,.803,.0044)
   print(g,'trees',1.943,16.469,.49,-.022)
 })
}
