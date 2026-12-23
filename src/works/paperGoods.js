// Work sheets, personal correspondence and two framed prints. A brass
// pin on a slotted hook and a taut wire carry the weight of each frame.
import {M,colour,tone} from './material.js'
import {X,PI} from './casting.js'
import {labelUV,folio} from './folio.js'
import {plank} from './fittings.js'
const pair=[-1,1]
const walnut=colour(M.teak,0x6b3b28)
const trim=tone(M.brass,.891)
const finish=colour(M.green,0x21443e)
const parchment=colour(M.paper,0xc3ae94)
const sheet=colour(M.letterpress,0xfffdf8)
function lithograph(g,w,key,top,mat){
 const h=w*folio[key][3]/folio[key][2],f=w/2+.027,c=h/2+.027
 g.bevel(0,0,.021,w+.069,h+.069,.026,.0036,walnut,2)
 g.box(0,0,.034,w+.064,h+.064,.004,parchment,2)
 g.plane([0,0,.0364],[w,0,0],[0,h,0],sheet,labelUV(key,4))
 for(let s of pair){
   plank(g,1+s,()=>g.bevel(0,s*(c+.018),.033,w+.133,.045,.047,.006,mat,2))
   g.bevel(s*(f+.018),0,.033,.044,2*c-.011,.047,.006,mat,50)
   g.box(0,(c-.0019)*s,.052,f*2+.028,.009,.013,trim,2)
   g.box(f*s,0,.052,.009,c*2-.0128,.013,trim,2)
   g.box(f*s,0,.059,.004,c*2+.001,.005,walnut,2)
   g.box(0,c*s,.059,f*2-.005,.004,.005,walnut,2)
   g.rod([s*f,0,.006],[0,c+top,.011],.0027,M.bronze,6)
   g.rod([f*s,.021,.002],[f*s,.021,.013],.009,finish,8)
 }
 g.rod([0,c+top,-.003],[0,c+top,.018],.007,M.steel,9)
 g.rod([0,c+top,.017],[0,c+top,.027],.012,M.bronze,9,true)
}
function post(g){
 // A small landscape card in an easel frame turned toward the chair.
 const w=.187,h=.108
 g.yaw([-14.619,.80431,24.184],PI-.411,()=>{
   g.pitch([0,.0,0],-.218,()=>{
      g.bevel(0,h*.5+.014,0,w+.022,h+.027,.015,.003,walnut)
      g.plane([0,h*.5+.014,.0077],[w,0,0],[0,h,0],sheet,labelUV('picture'))
      for(let s of pair){
        g.box(0,h*.5+.014+s*(h*.5+.002),.008,w+.012,.005,.004,trim,2)
        g.box(s*(w*.5+.002),h*.5+.014,.008,.005,h-.001,.004,trim,2)
      }
      g.box(0,.105,-.009,.043,.011,.006,M.bronze)
   })
   g.girder([0,.105,-.031],[0,.002,-.093],.026,.006,walnut,X,.0013)
 })
 // A ticket and loose note lie beside the watchkeeper's journal.
 g.yaw([-14.578,.80412,23.897],PI-.172,()=>{
    g.box(0,.00054,0,.191,.00108,.111,parchment,32)
    g.plane([0,.00122,0],[.19,0,0],[0,0,-.11],sheet,labelUV('notes'))
 })
 g.yaw([-14.408,.80413,23.961],PI+.316,()=>{
    g.box(0,.00095,0,.132,.0019,.0725,parchment,32)
    g.plane([0,.00204,0],[.131,0,0],[0,0,-.072],sheet,labelUV('permit'))
 })
}
export function wallPrints(g){
 g.batch('watchOffice',()=>{
   g.yaw([-11.813,2.028,24.711],PI,()=>lithograph(g,.561,'moon',.139,walnut))
   g.accuracy(5,()=>post(g))
 })
 g.batch('drill',()=>{
   g.yaw([-17.397,1.974,-7.915],PI*.5,()=>lithograph(g,.731,'rotary',.173,finish))
 })
}
