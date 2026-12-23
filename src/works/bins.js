// Fittings stores behind the portable tool chest. The stock cards
// index the five columns by bay. Trays run in wooden guides and the
// pulled trays still have at least 30 cm in contact with the runners.
import {PI,X,Y,Z,plus,pseudo} from './casting.js'
import {M,colour,tone} from './material.js'
import {labelUV} from './folio.js'
import {stamp} from './legend.js'
import {nut,tube} from './fittings.js'
const both=[-1,1]
const blue=colour(M.coal,0x2a4344)
const dark=colour(M.coal,0x212325)
const faded=colour(M.bridge,0x546964)
const amber=colour(M.bronze,0x916633)
const stock=colour(M.teak,0x875532)
const ash=colour(M.teak,0x987044)
const pulp=colour(M.paper,0x99815d)
const bond=colour(M.paper,0xd4bc8a)
const cork=colour(M.cork,0x7d6246)
const black=colour(M.rubber,0x342c24)
const stockTint=colour(M.letterpress,0xf5f2e4)
function tag(g,x,y,z,t,n,k){
 g.bevel(x,y,z,.106*t,.042*t,.011,.003,amber,2)
 g.box(x,y,z+.006,.082*t,.031*t,.0027,n<.3?pulp:bond,2)
 g.plane([x,y,z+.00758],[.081*t,0,0],[0,.0306*t,0],stockTint,labelUV('tray'+k,4))
 for(let s of both)g.rod([x+.046*t*s,y,z+.005],[x+.046*t*s,y,z+.007],.0023,black,6,true)
}
function handle(g,x,y,z,l){
 const d=.041
 tube(g,[[x-l,y,z],[x-l,y,z+d],[x+l,y,z+d],[x+l,y,z]],.0086,amber,.021,9,4)
 for(let s of both){
   g.rod([x+l*s,y,z-.002],[x+l*s,y,z+.007],.017,M.bronze,10,true)
 }
}
function plinth(g,w){
 g.box(0,.052,-.319,w-.051,.102,.583,dark,32)
 for(let s of both){
   for(let d of [-.106,-.534])g.bevel((.5*w-.044)*s,.06,d,.086,.12,.094,.011,blue,32)
   g.bevel(s*(.5*w-.027),.455,-.346,.057,.756,.622,.006,blue)
 }
 g.box(0,.454,-.338,w-.05,.72,.601,dark,12)
 for(let j=0;j<4;j++){
    const y=.1915+.17*j
    for(let s of both){
       const x=(w*.25-.013)*s
       const metal=j===1&&s===1?faded:tone(blue,.73+.095*j)
       g.bevel(x,y,-.016,w*.5-.067,.163,.055,.011,metal)
       tag(g,x,y+.032,.014,1.15,.54*Math.cos(j+s),30+j*2+(s+1)*.5)
       handle(g,x,y-.028,.011,.088)
    }
 }
 g.bevel(0,.818,-.317,w+.061,.051,.714,.007,stock)
 for(let side of both)g.box(0,.809+side*.012,.041,w+.041,.005,.006,amber,2)
}
function bin(g,id,rng,opened,filled){
 const tint=tone([ash,stock,ash,stock,faded,ash][id%6],.811+.361*rng())
 const fwd=opened?.113+.053*rng():.005
 const h=.133+rng()*.019
 g.place([0,0,fwd],()=>{
   g.bevel(0,h*.5,-.003,.196,h,.028,.0037,tint)
   const y=h-.023
   // Thin turned lip, small dark markings and a rolled brass pull.
   g.bevel(0,y,.016,.182,.017,.017,.004,tint,2)
   for(let a of both)g.rod([a*.077,y,.022],[a*.077,y,.026],.0038,M.zinc,8,true)
   tag(g,0,.043,.014,.87,rng(),id)
   if(!opened)return
   for(let s of both)g.box(s*.092,.054,-.203,.011,.108,.39,cork,3)
   g.box(0,.008,-.202,.178,.016,.385,pulp,35)
   if(!filled)return
   for(let i of both)for(let j of [0,1,2]){
     const p=[i*.037,.016,-.051-.07*j]
     if(id===11||id===23){
       for(let k=0;k<5;k++){
          const m=k%2?M.brass:M.copper
          g.ring(plus(p,Y,k*.014+.0069),Y,.023,.013,.0137,m,10)
       }
     }else{
       g.rod(p,plus(p,Y,.033),.017,M.steel,10,true)
       g.rod(plus(p,Y,.033),plus(p,Y,.081),.009,M.zinc,10,true)
       g.rod(plus(p,Y,.081),plus(p,Y,.11),.022,j?amber:blue,6,true)
     }
   }
 })
}
function drawers(g){
 const w=1.156
 plinth(g,w)
 g.box(0,1.493,-.565,w-.02,1.294,.049,dark,48)
 const lower=.898,step=.183
 for(let s of both){
   g.bevel(s*(w-.042)/2,1.485,-.301,.045,1.286,.59,.005,stock)
   g.bevel(s*.561,1.482,-.006,.048,1.271,.048,.004,ash)
 }
 for(let j=0;j<7;j++){
    const y=lower-.017+j*step
    g.box(0,y,-.274,1.066,.027,.533,stock,13)
    g.box(0,y,-.002,1.071,.027,.011,ash,14)
 }
 g.bevel(0,2.139,-.284,w+.049,.057,.652,.005,stock)
 for(let i=0;i<4;i++){
   let x=(i-1.5)*.214
   for(let j=0;j<6;j++)g.box(x,lower+.074+j*step,-.245,.012,.156,.481,ash,48)
 }
 const rng=pseudo(875)
 g.bevel(0,2.035,-.032,1.066,.148,.075,.005,blue)
 for(let i=0;i<5;i++){
    const x=.214*(i-2)
    g.bevel(x,2.035,.012,.119,.117,.018,.006,amber,2)
    stamp(g,[x,2.035,.0215],[.105,0,0],[0,.105,0],'stock'+i)
    for(let t of both)nut(g,[x+t*.078,2.036,.005],Z,.007,M.bronze)
    for(let j=0;j<6;j++){
       const id=j*5+i
       if(id===7||id===28)continue
       const y=lower+j*step
       g.place([x,y-.003,0],()=>bin(g,id,rng,[2,5,11,18,23].includes(id),id!==18))
    }
 }
 // Mills' parcels stacked on top. The bindings follow every edge.
 for(let [i,[x,y,z,yaw,w,h,d]] of [
   [-.309,2.1675,-.279,-.07,.39,.244,.406],
   [.209,2.1675,-.339,.096,.541,.317,.428],
   [.249,2.4845,-.319,-.19,.362,.168,.291]].entries()){
   g.yaw([x,y,z],yaw,()=>{
     g.bevel(0,h/2,0,w,h,d,.004,tone(i===1?cork:pulp,.93),32)
     g.box(0,h+.0003,0,.041,.001,d,bond,32)
     for(let s of both){
       const u=w*.31*s
       g.box(u,h/2,d/2,.017,h,.003,black,2)
       g.box(u,h/2,-d/2,.017,h,.003,black,1)
       g.box(u,h+.0006,0,.017,.002,d+.001,black,32)
     }
     g.box(.001,h*.54,d/2,.126,.084,.0016,bond,2)
     g.plane([.001,h*.54,d/2+.001],[.125,0,0],[0,.083,0],stockTint,labelUV('delivery'+i,3))
   })
 }
}
export function spares(g){
 g.yaw([-11.969,.003,-5.188],-.5*PI,()=>drawers(g))
}
