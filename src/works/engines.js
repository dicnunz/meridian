import {M,colour,tone} from './material.js'
import {X,Y,Z,PI,plus} from './casting.js'
import {bearings} from './bounds.js'
import {rodSeats} from './crank.js'
import {flange,nut,rail} from './fittings.js'
import {plinths as bases,shaft,guide} from './mill.js'
import {pillow} from './pillow.js'
import {regulator} from './governor.js'
import {driver} from './flywheel.js'
const both=[-1,1]
const greens=[M.green,colour(M.green,0x28525b),colour(M.green,0x465143),colour(M.green,0x244b45)]
function shoes(g,x,mat,index){
 pillow(g,x,mat,index,bases.indexOf(x))
 for(let s of both){
    let z=s*2.426
    g.bevel(x,.757,z,.893,.343,.932,.043,tone(mat,.74),32)
    const pts=[[.926,.37],[1.032,.37],[1.047,.318],[1.192,.298],[1.222,.336,M.brass],
     [1.267,.336,M.brass],[1.304,.281],[1.396,.241],[4.706,.205],
     [5.256,.235],[5.297,.282],[5.362,.282,M.bronze],[5.374,.244],
     [6.531,.239],[6.734,.337],[6.806,.337],[6.886,.399],[6.969,.399]]
    g.lathe([x,0,z],Y,pts,mat,16)
    for(let j=0;j<4;j++){
     const t=j*PI*.5
     g.rod([x+.238*Math.cos(t),1.413,z+.238*Math.sin(t)],[x+.20*Math.cos(t),4.703,z+.20*Math.sin(t)],.028,mat,8)
    }
    g.box(x,7.043,z,.854,.244,.874,tone(mat,.824))
    g.girder([x,4.931,z],[x,7.117,s*.622],.138,.151,mat,X)
    g.girder([x,1.131,z],[x,2.933,s*.618],.188,.191,mat,X)
  }
 g.box(x,7.156,0,.423,.412,5.727,mat)
 g.box(x,7.39,0,.716,.119,5.733,mat)
}
function cylinder(g,i,n,mat){
 const x=rodSeats[i],r=i?.947:.768
 for(let v of both)guide(g,x,v,mat)
 const origin=[x,7.299,0]
 const bands=[[-.32,.159],[-.139,.159],[-.131,.261,M.bronze],[0,.336],
 [0,1.178],[.212,1.163],[.242,.961],[.379,.961],[.421,1.012],
 [.526,1.012],[.568,.983],[1.893,.983],[1.921,1.048],[2.032,1.048],
 [2.071,.935],[2.162,.861],[2.232,.664],[2.281,.314],[2.284,0]]
 g.lathe(origin,Y,bands.map(([h,m,ink])=>[h,m*r,ink]),mat,28)
 for(let h of [.454,1.286,1.957])g.ring(plus(origin,Y,h),Y,r*1.005,.052,.072,h===1.286?M.bronze:M.brass,24)
 for(let a=0;a<12;a++){
   let u=Math.cos(a*PI/6)*r*1.081,v=Math.sin(a*PI/6)*r*1.081
   nut(g,[x+u,7.514,v],Y,.055,M.iron)
 }
 g.rod([x,9.475,0],[x,9.91,0],.134,M.brass,16,true)
 g.rod([x,9.886,0],[x,9.93,0],.209,M.bronze,16,true)
 for(let s of both){
   g.box(x,8.141,s*r,.288,.596,.189,tone(mat,.857))
   g.box(x,8.141,s*(r+.098),.186,.452,.032,M.brass)
 }
 flange(g,[x,8.333,-1.167],Z,.169,mat,6)
 flange(g,[x,7.826,-1.723],Y,.169,M.bronze,6)
}
function units(g,n){
 const mat=greens[n]
 const at=bearings[n]
 g.place([0,0,at],()=>{
  g.batch('engines',{sampling:.761},()=>{
   const x=-4.075
   g.bevel(x,.218,0,6.746,.438,6.91,.057,M.stone,32)
   g.bevel(x,.491,0,6.661,.171,6.733,.032,M.keystone,32)
   g.box(x,.595,0,6.472,.106,6.51,M.coal,32)
   for(const between of [0,1]){
    const j=rodSeats[between]
    for(const s of both){
     const z=s*2.421
     g.box(j,6.947,z,2.417,.344,.261,mat)
     g.girder([j-1.161,5.426,z],[j+1.161,6.881,z],.144,.173,M.iron,Z)
     g.box(j,7.389,z,2.451,.24,.44,mat)
    }
    cylinder(g,between,n,mat)
   }
   regulator(g,mat)
   for(const b of bases)shoes(g,b,mat,n)
   for(let side of both){
     g.box(-4.013,7.458,side*2.594,6.276,.112,1.215,M.grate)
     g.box(-4.013,7.547,side*3.190,6.287,.087,.048,M.warn)

   }
   rail(g,[[-7.141,7.52,-3.162],[-.958,7.52,-3.162],[-.958,7.52,3.162],[-7.141,7.52,3.162]],mat,M.brass)
   g.box(-1.287,7.456,0,.79,.126,6.19,M.grate)
  })
  driver(g,n,mat)
  for(let j=0;j<2;j++)shaft(g,j,mat)
 })
}
export function engines(g){
 for(let j=0;j<4;j++)units(g,j)
}
