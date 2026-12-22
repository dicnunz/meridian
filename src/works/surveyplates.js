import {folio,labelUV} from './folio.js'
import {M,colour} from './material.js'
import {Z} from './casting.js'
import {nut} from './fittings.js'
const tin=colour(M.porcelain,0xf3eee3)
const steel=colour(M.iron,0x464e4b)
// One sign is printed on a single sheet of metal. Fasteners live just
// inside the unprinted mask. Positive Z is the face of the sign.
export function enamelPlate(g,c,name,w,depth=.026,back=steel){
 const [, ,width,height]=folio[name]
 const h=w*height/width
 const r=Math.min(.013,h*.029)
 g.place(c,()=>{
   g.bevel(0,0,depth*.5,w+.009,h+.009,depth,Math.min(.004,depth*.187),back,1)
   g.plane([0,0,depth],[w,0,0],[0,h,0],tin,labelUV(name,3.5))
   const inset=Math.min(w,h)*.024
   for(let u of [-1,1])for(let v of [-1,1]){
      const x=(w/2-inset)*u,y=(h/2-inset)*v
      g.rod([x,y,depth-.001],[x,y,depth+.002],r*1.267,M.coal,8)
      nut(g,[x,y,depth+.002],Z,r,steel)
   }
 })
}
