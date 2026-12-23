// Rolled copper lips and recessed, removable iron gratings.
import {M,colour,tone} from './material.js'
import {Y,TAU,pseudo,plus} from './casting.js'
import {nut} from './fittings.js'
import {drains} from './conductors.js'
const hard=colour(M.iron,0x3b4441)
const rim=colour(M.bronze,0x946648)
const exposed=colour(M.steel,0x958f77)
const iron=colour(M.iron,0x303430)
const hole=colour(M.pitch,0x0c1413)
const lead=colour(M.verdigris,0x255249)
const oxide=colour(M.copper,0x5e3929)
const sides=[-1,1]

function lip(g,d){
 const axis=[0,d.dy,d.dz],origin=[d.x,d.y,d.z],r=d.r
 const band=d.kind===0?rim:oxide
 const finish=d.kind===0?exposed:rim
 const profile=[
  [-.574,.974],[-.513,1.066],[-.471,1.078],[-.226,1.078],
  [-.193,1.093],[-.179,1.122],[-.096,1.122],[-.081,1.104],
  [-.067,1.086],[.092,1.086,band],[.144,1.134,band],[.171,1.152,finish],
  [.244,1.152,band],[.287,1.113,band],[.321,1.042,finish],[.321,.872,band],
  [.291,.831,finish],[-.234,.831,oxide],[-.722,.793,hole],[-.714,0,hole]
 ].map(([u,v,m])=>[r*u,r*v,m])
 g.lathe(origin,axis,profile,lead,d.kind===0?52:36)
 if(d.kind===0){
   for(let side of sides){
     const p=plus(origin,axis,-.028)
     g.rod(plus(p,[side,0,0],.086),plus(p,[side,0,0],.094),.013,hard,12,true)
     nut(g,plus(p,[side,0,0],.094),[side,0,0],.0098,rim)
   }
 }
}
function grate(g,d){
 const rng=pseudo(18977+d.i*947)
 const count=d.kind===0?11:8
 const w=d.width,b=d.depth
 const halfH=(d.grate-d.deck)*.5
 const rimWidth=.023,bar=(w-2*rimWidth-.014)/count
 g.place([d.x,d.deck,d.shoe],()=>{
    // Beneath the channels only a dark recess is visible. The back
    // of the cover sits just above the cast slab, between the rails.
    g.box(0,.003,0,w-.009,.004,b-.012,hole,32)
    for(let s of sides){
       g.bevel(s*(w-rimWidth)*.5,halfH-.0001,0,rimWidth,2*halfH,b,.0037,iron,32)
       g.bevel(0,halfH-.0003,s*(b-.027)*.5,w-rimWidth*2,.001+halfH*2,.027,.0031,hard,32)
       g.box(0,.008,s*.081,w-.024,.009,.015,iron,32)
       for(let a of sides){
          const p=[s*(w-rimWidth)*.5,2*halfH,a*(b*.5-.027)]
          g.rod(plus(p,Y,-.0013),plus(p,Y,.0005),.0091,hole,14,true)
          g.rod(plus(p,Y,.00048),plus(p,Y,.0014),.0069,a===s?rim:hard,16,true)
          g.yaw(plus(p,Y,.00158),rng()*TAU,()=>g.box(0,0,0,.0021,.00043,.012,hole,32))
       }
    }
    for(let j=0;j<count;j++){
       const x=bar*(j-(count-1)/2)
       const material=tone(j===3&&d.i===1?rim:hard,.81+.399*rng())
       g.bevel(x,halfH+.004,0,bar*.537,2*halfH-.008,b-.053,.0034,material,32)
    }
    // A transverse bearing rib ties the bars together below the feet.
    g.bevel(0,halfH,-.021,w-2*rimWidth,.022,.017,.0028,iron,32)
    for(let k=0;k<2;k++){
       for(let s of sides){
          const x=(k?-.096:.081)*w/.4,z=s*(b-.024)*.5
          g.bevel(x,halfH*2+.00061,z,.026,.0018,.009,.00071,oxide,32)
          g.box(x,halfH*2+.00162,z,.012,.0005,.0057,hole,32)
       }
    }
 })
}
export function gullies(g){
 g.batch('strainers',{sampling:.839},()=>{
    for(const d of drains){lip(g,d);grate(g,d)}
 })
}
