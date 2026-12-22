// The vise handle must overhang the bench edge. Cables and the lower
// rack are kept on the wall side, clear of the shop's through aisle.
import {M,colour,tone} from './material.js'
import {X,Y,Z,PI,TAU,plus,radial,add,blend,pseudo} from './casting.js'
import {nut,tube} from './fittings.js'
import {panel} from './indicators.js'
const timber=colour(M.timber,0x926443)
const frame=colour(M.green,0x33433c)
const metal=colour(M.iron,0x424445)
const pair=[-1,1]
export function benches(g){
 g.batch('workshop',{sampling:.838},()=>{
  g.place([8.605,0,9.743],()=>{
    const w=1.131,L=3.132
    const rng=pseudo(5091)
    for(let s of pair){
      const z=s*(.5*L-.194)
      for(let q of pair){
         const x=q*(.5*w-.118)
         g.box(x,.42,z,.096,.836,.095,frame,48)
         g.box(x,.041,z,.126,.087,.129,metal)
         g.box(x,.809,z,.138,.092,.123,metal)
         g.girder([x,.348,z],[x,.758,z-s*.357],.054,.042,frame,X)
         nut(g,[x-.047,.177,z],[-1,0,0],.023,M.bronze)
      }
      g.box(s*(.5*w-.112),.159,0,.082,.067,L-.262,frame,3)
      g.box(s*(.5*w-.09),.776,0,.087,.143,L-.383,frame,3)
      g.box(0,.799,z,w-.189,.122,.124,frame,12)
      g.box(0,.164,z,w-.227,.078,.11,metal)
    }
    for(let j=-2;j<=2;j++){
      g.bevel(j*.225,.883,0,.224,.066,L,.004,tone(timber,.882+.231*rng()))
    }
    g.box(.547,.961,0,.042,.214,L-.011,frame)
    g.box(.552,1.058,0,.062,.022,L+.018,M.steel)
    for(let i=-3;i<=3;i++)g.box(.542,1.,i*.501,.079,.092,.031,metal)
    for(let z of [-1.304,1.302])for(let x of [-.447,-.224,0,.224,.447]){
       g.rod([x,.911,z],[x,.917,z],.0124,M.iron,7,true)
    }
    // Lower shelf leaves the ends open for heavy items.
    g.box(0,.154,-.503,.692,.044,1.291,frame)
  })
 })
}
