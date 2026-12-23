import {apron} from './bounds.js'
import {Y,plus,pseudo} from './casting.js'
import {rampElevation as height,split,endLine,sideBollards} from './slope.js'
import {M,colour,tone} from './material.js'
const iron=colour(M.coal,0x1b211f)
const rim=colour(M.zinc,0x706d58)
const black=colour(M.tar,0x131415)
const calcite=colour(M.keystone,0xbcae95)
const lane=M.floor
export function slab(g){
 const {west,east,bottom}=apron
 // A grid line in the elevation survey runs just east of the gate.
 // Keep a full joint on it so the rendered slab has the same drainage
 // channel as the tread, even at the maximum change of sidefall.
 const columns=38,rows=8
 const seam=Math.round(columns*(split-west)/(east-west))
 const section=i=>i<seam?west+(split-west)*i/seam:split+(east-split)*(i-seam)/(columns-seam)
 const q=(x,z)=>[x,height(x,z),z]
 for(let i=0;i<columns;i++){
   const a=section(i),b=section(i+1)
   for(let j=0;j<rows;j++){
     const z=bottom+j*(endLine-bottom)/rows,t=bottom+(j+1)*(endLine-bottom)/rows
     g.face(q(a,z),q(a,t),q(b,t),q(b,z),lane)
   }
   g.face(q(a,bottom),q(b,bottom),[b,-.065,bottom],[a,-.065,bottom],iron)
   g.face(q(a,endLine),q(b,endLine),plus(q(b,endLine),Y,-.143),plus(q(a,endLine),Y,-.143),lane)
   if(i===0||i===columns-1){
     const x=i?b:a
     g.face([x,-3.412,bottom],[x,0,bottom],q(x,endLine),[x,-3.412,endLine],M.stone)
   }
 }
}
function rampEdges(g){
 const {west,east,bottom}=apron
 const n=8,w=(endLine-bottom-.046)/n
 const rng=pseudo(6352)
 for(let x of [west+.153,east-.153]){
   for(let j=0;j<n;j++){
      const z=bottom+(j+.5)*w
      const angle=-Math.atan(height(x,endLine)/(endLine-bottom))
      g.pitch([x,height(x,z),z],angle,()=>{
         g.bevel(0,.087,0,.297,.222,w-.007,.02,tone(calcite,.797+.209*rng()),32)
      })
   }
 }
 for(let [x,z] of sideBollards){
    const y=height(x,z)
    g.lathe([x,y,z],Y,[[-.12,.187],[.103,.187],[.114,.153],[.232,.133],[.247,.106],
       [.531,.092],[.671,.092,M.warn],[.693,.108],[.722,.111],[.786,.094],[.831,.039],[.837,0]],iron,12)
 }
}
function runoff(g){
 const z=49.371,x=4.729
 for(let j=0;j<8;j++){
   const v=x+(j-3.5)*1.143
   const angle=Math.atan(height(v+.5,z)-height(v-.5,z))
   const pitch=-Math.atan(height(v,endLine)/(endLine-apron.bottom))
   // Each segment follows both the wheel grade and the sidefall.
   g.roll([v,height(v,z)+.013,z],angle,()=>{
     g.pitch([0,0,0],pitch,()=>{
       g.box(0,-.019,0,1.142,.041,.372,black,32)
       for(let edge of [-1,1]){
         g.box(0,.004,edge*.183,1.141,.027,.021,rim,32)
         g.box(.547*edge,.004,0,.038,.023,.336,iron,32)
         for(let u of [-1,1])g.rod([.546*edge,.016,.111*u],[.546*edge,.021,.111*u],.014,zinc,6,true)
       }
       for(let k=0;k<23;k++){
         const dx=(k-11)*.0451
         g.box(dx,.006,0,.018,.021,.351,iron,32)
       }
       g.box(0,.004,0,1.074,.019,.028,rim,32)
     })
   })
 }
}
// Inspection covers flush to the level part of the forecourt.
function hatches(g){
 for(let [x,z] of [[-2.447,36.436],[11.774,34.326],[-11.427,28.483]]){
   g.place([x,x>10.8?-.005:-.019,z],()=>{
     g.rod([0,-.023,0],[0,.006,0],.54,iron,38,true)
     g.ring([0,.004,0],Y,.517,.032,.011,rim,36)
     g.rod([0,.004,0],[0,.01,0],.471,tone(M.foundry,.863),36,true)
     for(let r of [.128,.397])g.ring([0,.009,0],Y,r,.017,.013,iron,28)
     for(let s=0;s<24;s++){
       g.yaw([0,0,0],s*Math.PI/12,()=>{
         g.girder([0,.011,.148],[.098,.011,.383],.013,.011,iron,Y)
         if(s%3===0)g.rod([0,.009,.432],[0,.02,.432],.018,iron,6,true)
       })
     }
     for(let m of [-1,1])g.box(.057*m,.013,0,.017,.013,.087,black,32)
   })
 }
}
const zinc=tone(M.iron,1.273)
export function incline(g){
 g.batch('ramp',{sampling:.877},()=>slab(g))
 g.batch('gullies',{sampling:.398},()=>{
    rampEdges(g)
    runoff(g)
    hatches(g)
 })
}
