// High-tension switchboard, ceramic feed-throughs, knockouts, armoured
// cable runs and the changing lockers against the back of the turbine wall.
import {stamp} from './legend.js'
import {switchbank} from './feeder.js'
import {labelUV} from './folio.js'
import {strip} from './fitter.js'
import {shelfLight} from './addresses.js'
import {spares} from './bins.js'
import {panel as benchPanel} from './pegboard.js'
import {M,tone,colour} from './material.js'
import {PI,TAU,X,Y,Z,plus,blend,add,pseudo} from './casting.js'
import {nut,tube,valve,flange} from './fittings.js'
import {panel,gauge} from './indicators.js'
const pair=[-1,1]
const blue=colour(M.green,0x253d43)
const dark=colour(M.iron,0x292e2e)
const bark=colour(M.rubber,0x28211c)
const leaf=colour(M.cladding,0x61705f)
const yellow=colour(M.warn,0xc09855)
const milk=colour(M.ivory,0xccc7b1)
const slate=colour(M.coal,0x3b3d3b)
const knob=colour(M.enamel,0x171817)
const red=colour(M.enamel,0x812419)
const redBulb=colour(M.lamp,0xb1340f)
const greenBulb=colour(M.lamp,0x42ad70)
const tin=colour(M.iron,0x797267)

function brush(g,p,color,on){
 (g.current.spin??=[]).push({centre:g.p(p),begin:g.current.count,n:10,rows:6})
 g.lathe(p,Z,[[0,.051],[.016,.051],[.029,.038],[.038,.036,color],
    [.048,.032,color],[.053,.016,color],[.054,0,color]],on?M.bronze:dark,10)
}
function lever(g,x,y,a,black=true){
 const pa=[x,y,.018]
 g.rod([x,y,-.03],pa,.126,M.soot,20,true)
 g.ring([x,y,.02],Z,.117,.014,.021,M.brass,20)
 for(let k=0;k<=6;k++){
   const angle=(k-3)*.479
   const pt=[x+.088*Math.sin(angle),y+.088*Math.cos(angle),.021]
   g.rod(plus(pt,Z,-.006),plus(pt,Z,.002),.007,k===0?M.flywheel:milk,6,true)
 }
 g.roll(pa,a,()=>{
   const m=black?knob:red
   g.rod([0,0,.0],[0,0,.059],.043,slate,11,true)
   g.rod([0,0,.057],[0,.153,.148],.015,M.iron,9)
   g.rod([0,.131,.137],[0,.174,.161],.032,m,10,true,.044)
   g.rod([0,.174,.161],[0,.194,.171],.044,m,10,true,.029)
   g.rod([0,.194,.171],[0,.199,.173],.03,M.brass,9,true)
 })
}
function ceramic(g,x,y,z){
 const p=[x,y,z]
 const profile=[[0,.054],[.047,.054],[.064,.029],[.074,.032,milk]]
 for(let j=0;j<3;j++){
   const h=.073+.043*j
   profile.push([h+.006,.064,milk],[h+.017,.064,milk],[h+.03,.042,milk],[h+.044,.029,milk])
 }
 profile.push([.22,.031,M.brass],[.228,.023,M.brass],[.236,0,M.brass])
 g.lathe(p,Y,profile,M.zinc,9)
}
function grille(g,x,y,len,n,height=.029){
  g.box(x,y,0,len+.026,n*height+.007,.009,M.tar,2)
  for(let i=0;i<n;i++){
    const v=y+(i+.5-n/2)*height
    g.pitch([x,v,.009],.365,()=>g.box(0,0,0,len,.009,height*.83,M.iron,12))
  }
}
function relays(g){
 const bay=switchbank.pitch,depth=.52
 const heights=[2.286,2.286,2.601,2.601,2.286,2.286]
 const lab=[blue,blue,leaf,leaf,blue,blue]
 for(let i=0;i<switchbank.cabinets;i++){
   const x=(i-2.5)*bay
   const high=i===2||i===3
   const t=heights[i],color=lab[i]
   g.place([x,0,.0],()=>{
     g.box(0,.102,-.272,bay-.005,.201,.588,slate,32)
     g.box(0,(t+.159)/2,-depth*.5,bay-.003,t-.159,depth,trim)
     g.bevel(0,t-.044,-.243,bay-.005,.061,.573,.008,dark)
     g.bevel(0,(t+.135)*.5,.018,bay-.04,t-.333,.059,.009,color,2)
     g.box(0,1.156,.046,bay-.112,.052,.027,dark)
     g.box(0,2.033,.047,bay-.097,.029,.033,M.brass)
     for(let s of pair){
       for(let h of [.55,1.875]){
         const p=[.412*s,h,.048]
         g.lathe(p,Y,[[-.068,.017],[.069,.017],[.069,0]],M.bronze,8)
       }
       nut(g,[.357*s,t-.176,.046],Z,.019,M.iron)
       nut(g,[.357*s,.297,.046],Z,.021,M.iron)
     }
     if(!high)gauge(g,0,1.787,.046,.202,5,M.brass)
     else{
       for(let j of pair){
         gauge(g,j*.183,1.794,.046,.139,j<0?6:7,M.steel)
       }
       panel(g,[0,2.303,.048],'high',.607,slate,false)
     }
     g.place([0,0,.047],()=>{
       for(let k=0;k<4;k++){
          const color=k===0?redBulb:k===3?greenBulb:k===1?milk:knob
          brush(g,[(k-1.5)*.141,1.347,0],color,k===3)
       }
       lever(g,0,.883,(i===2?-.742:i===3?.72:.314),i%3!==0)
       g.box(0,.623,.003,.262,.067,.014,M.bronze,2)
       stamp(g,[0,.624,.013],[.224,0,0],[0,.039,0],'feed'+i)
       g.box(0,.624,.011,.224,.039,.004,milk,3)
       grille(g,0,.451,.367,6)
     })
     for(let j of [-1,0,1]){
       const u=j*.212,b=-.253
       ceramic(g,u,t,b)
       const h=2.943+(j+1)*.135
       tube(g,[[u,t+.207,b],[u,h,b],[u,h,-.457],[u,3.432,-.457]],.018,
         j===0?M.copper:bark,.064,7,4)
     }
   })
 }
 const span=2.734
 for(let i=0;i<3;i++){
   const h=2.943+i*.135
   g.box(0,h,-.342,2*span,.042,.031,i===1?M.copper:dark)
 }
 for(let j of [-1,0,1]){
   const x=span*j
   g.box(x,3.246,-.402,.069,.784,.052,M.green)
   g.box(x,3.53,-.318,.083,.082,.416,M.iron)
   for(let i=0;i<3;i++)nut(g,[x,2.943+i*.135,-.323],Z,.022,M.bronze)
 }
}
const trim=colour(M.green,0x2b4142)
function cabinet(g){
 const rng=pseudo(116583)
 const bay=.494
 for(let i=0;i<8;i++){
   const a=(i-3.5)*bay
   const paint=tone(i<4?leaf:colour(leaf,0x606665),.773+.27*rng())
   g.place([a,0,0],()=>{
     g.box(0,1.04,-.294,bay-.003,1.856,.614,dark)
     g.box(0,.063,-.319,bay-.009,.126,.559,M.zinc)
     g.bevel(0,1.036,.026,bay-.023,1.819,.058,.008,paint,2)
     g.place([0,0,.056],()=>{
       grille(g,0,1.714,.286,7,.023)
       grille(g,0,.363,.266,4,.021)
       g.box(0,1.493,.004,.141,.061,.011,M.bronze,2)
       g.box(0,1.495,.009,.119,.031,.006,i===5?dark:milk,2)
       if(i!==5)g.plane([0,1.495,.01233],[.117,0,0],[0,.03,0],colour(M.letterpress,0xf7eacb),labelUV('worker'+i,4))
       g.box(.153,1.016,0,.072,.231,.024,M.iron,2)
       tube(g,[[.153,1.087,0],[.153,1.087,.063],[.153,.911,.063],[.153,.911,0]],
         .012,M.bronze,.033,8,4)
       if(i%3!==1){
         g.torus([.148,.968,.051],X,.029,.005,M.brass,12,5)
         g.bevel(.148,.934,.041,.062,.057,.027,.005,i%2?M.bronze:red)
       }
       for(let h of [.267,1.825])g.box(-.229,h,-.031,.025,.131,.049,M.iron)
     })
   })
 }
 g.bevel(0,1.988,-.284,4.005,.053,.685,.009,slate)
}
function feeders(g){
 const line=(x,y,start,end,r,paint)=>{
   g.rod([x,y,start],[x,y,end],r,paint,10,true)
   for(let i=Math.ceil(start/3.6);i<end/3.6;i++){
     const z=i*3.6
     g.rod([x,y,z-.063],[x,y,z+.061],r+.011,slate,9,true)
     if(i%2)g.ring([x,y,z+.121],Z,r+.008,.017,.068,M.brass,9)
   }
 }
 for(const [x,y,h,r,color] of [
   [-12.042,3.449,17.693,.093,trim],[-12.277,3.47,17.711,.047,M.copper],
   [-12.416,3.466,17.727,.033,blackened],[-12.576,3.442,17.708,.043,M.zinc],
   [-14.298,3.619,17.716,.023,blackened]]){
   line(x,y,-24.736,h,r,color)
 }
 line(-15.558,3.592,17.663,24.735,.026,blackened)
 for(let i=0;i<7;i++){
   const z=-21.49+6.142*i
   g.rod([-14.289,3.598,z],[-14.289,3.893,z],.016,dark,7)
   g.box(-14.289,3.745,z,.081,.056,.063,slate)
 }
 g.rod([-15.558,3.562,21.292],[-15.558,3.887,21.292],.016,dark,7)
 const p=[-14.881,7.054,12.427]
 g.rod(p,plus(p,Y,.17),.016,dark,7)
 for(let j=-6;j<=4;j++){
   const z=3.6*j+.346
   g.box(-12.202,3.332,z,1.113,.056,.064,M.iron)
   for(let x of [-11.841,-12.706]){
     g.rod([x,3.322,z],[x,3.927,z],.014,dark,7)
     nut(g,[x,3.312,z],[0,-1,0],.029,M.iron)
   }
   g.box(-14.289,3.763,z,.078,.316,.071,trim)
 }
 // The line drops beside the stairs into a paired isolation manifold.
 for(let i=0;i<2;i++){
   const x=-12.042+i*.214,z=7.336+i*.714
   const r=i?.052:.099,m=i?M.copper:trim
   tube(g,[[x-i*.425,3.46,z-.134],[x,3.41,z],[x,.506,z],[x,.422,z+.236],
     [-11.118,.422,z+.236]],r,m,.134,11,4)
   for(let h of [3.131,1.016]){
     flange(g,[x,h,z],Y,r,m,6,M.bronze,11)
   }
   const q=[x,1.39,z]
   g.rod(plus(q,Y,-.137),plus(q,Y,.149),r*1.317,m,13,true)
   g.rod(plus(q,X,-.291),q,.032,M.steel,11)
   valve(g,plus(q,X,-.288),X,i?.16:.223,i?M.bronze:M.flywheel)
   for(let h of [.682,1.713,2.681]){
     g.box((x-11.118)*.5,h,z,-11.11-x,.063,.051,dark,12)
     g.ring([x,h,z],Y,r+.011,.018,.055,M.zinc,13)
   }
 }
}
const blackened=colour(M.iron,0x323234)
export function electrics(g){
 g.batch('toolRack',{sampling:1.528},()=>{benchPanel(g);spares(g);strip(g,shelfLight)})
 g.batch('switchgear',{sampling:.644},()=>g.yaw([switchbank.x,0,switchbank.z],-PI*.5,()=>relays(g)))
 g.batch('lockers',{sampling:.519},()=>g.yaw([-11.966,0,-7.904],-PI*.5,()=>cabinet(g)))
 g.batch('electrics',{sampling:.491},()=>feeders(g))
}
