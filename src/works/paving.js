import {delivery} from './delivery.js'
import {bearings} from './bounds.js'
import {rates} from './crank.js'
import {M,colour,tone} from './material.js'
import {PI,TAU,X,Y,Z,pseudo} from './casting.js'
import {width as W,length as L,bayLength as B,shoreline} from './bounds.js'
export const tail = { left:.648,right:2.736,level:-.624,ports:[-21.6,-9.6,0,9.6,21.6] }
export const apron={west:-20.4,east:15.61,top:-31.85,bottom:40.37}
const sides=[-1,1]
function drains(g){
 const mid=(tail.left+tail.right)/2,width=tail.right-tail.left
 const rng=pseudo(216)
 for(let s of sides){
  const edge=s>0?tail.right:tail.left
  g.box(edge+s*.337,-1.824,-1.57,.679,3.53,L*2+4.632,M.mire)
  g.box(edge+s*.057,-.294,-1.52,.137,.58,L*2+4.238,M.stone,3)
  g.box(edge+s*.229,-.044,0,.074,.093,L*2,M.brass,3)
  for(let i=0;i<42;i++){
    const z=(i-20.5)*1.2
    const under=tail.ports.some(a=>Math.abs(z-a)<1.19)
    if(!under)g.bevel(edge+s*.093,.023,z,.246,.127,1.197,.014,tone(M.keystone,.768+.219*rng()))
    else g.box(edge+s*.14,-.074,z,.197,.144,1.199,M.coal,3)
  }
  // Waterline mineral staining and cabling recessed in the trench.
  g.rod([edge-s*.073,-.321,-L],[edge-s*.073,-.321,L],.052,M.copper,10)
  for(let i=-15;i<=15;i++)g.box(edge-s*.044,-.351,i*1.606,.153,.166,.047,M.iron)
 }
 g.box(mid,-1.831,-1.1,width,.221,L*2+6.362,M.mire)
 g.batch('runoff',{liquid:true},()=>{
  const rows=398,steps=16
  const q=(x,z)=>[tail.left+width*x/steps,tail.level,L-(2*L+.116)*z/rows]
  for(let i=0;i<rows;i++)for(let j=0;j<steps;j++){
    g.face(q(j,i),q(j+1,i),q(j+1,i+1),q(j,i+1),M.water)
  }
  for(let [k,z0] of bearings.entries()){
    if(!rates[k])continue
    const {x,y,z,bore}=delivery
    const head=z+z0, count=20, lengths=22
    const n=i=>[Math.cos(i*TAU/count),0,Math.sin(i*TAU/count)]
    const p=(i,j)=>[x+n(i)[0]*bore,y+.011-(y+.212-tail.level)*j/lengths,head+n(i)[2]*bore]
    for(let i=0;i<count;i++)for(let j=0;j<lengths;j++){
      g.face(p(i,j),p(i+1,j),p(i+1,j+1),p(i,j+1),M.jet,[n(i),n(i+1),n(i+1),n(i)])
    }
    for(let j=0;j<219;j++){
      const s=(a,b)=>[x+a*.01,tail.level+b*.01,head]
      const c=colour(M.spray,(rng()*16777214)|0)
      g.face(s(-1,-1),s(1,-1),s(1,1),s(-1,1),c,null,[[-1,-1],[1,-1],[1,1],[-1,1]])
    }
  }
 })
 for(let z of tail.ports){
  for(let s of sides){
    g.box(mid,-.133,z+s*1.17,width+.374,.239,.106,M.green)
    g.box(mid,-.026,z+s*1.17,width+.421,.066,.144,M.bronze)
  }
  for(let i=-5;i<=5;i++){
    g.box(mid,-.067,z+i*.205,width+.237,.093,.136,M.grate,12)
    g.box(mid,-.009,z+i*.205,width+.272,.016,.053,M.iron,12)
  }
  for(let i=-4;i<=4;i++)g.box(mid+i*.238,-.119,z,.052,.078,2.34,M.green,3)
 }
}
function flags(g,start,end,dark=false){
 const mat=dark?M.tileDark:M.tile
 const w=end-start
 for(let i=-3;i<=3;i++){
   const z=i*B
   g.box((start+end)*.5,-.113,z,w,.226,B,mat,3|4|8|32)
 }
 g.box((start+end)*.5,-.836,0,w,1.277,L*2,M.stone,16|(start===7.791?8:end===7.791?4:0)|(start===-7.714?8:end===-7.714?4:0))
}
function undercroft(g){
 // The foundation steps down into open water. Situate the soffit above
 // lake level so there is room for a pair of service outfalls.
 const a=apron
 const c=(a.east+a.west)*.5,w=a.east-a.west
 for(let side of sides){
   const h=side>0?a.east-W:-W-a.west
   const x=side>0?a.east-h*.5:a.west+h*.5
   const l=a.bottom-a.top
   g.box(x,-.33,(a.top+a.bottom)*.5,h,.648,l,M.floor)
   g.box(x,-3.283,(a.top+a.bottom)*.5,h-.217,5.542,l-.173,M.stone)
 }
 g.box(0,-.34,(a.bottom+L)*.5,2*W,.639,a.bottom-L,M.floor)
 g.box(0,-3.181,(a.bottom+L)*.5,2*W,5.235,a.bottom-L-.121,M.stone)
 const z=(a.top-L)*.5,d=-a.top-L
 g.box(0,-.201,z,W*2,.393,d,M.floor,1)
 g.box(0,-3.292,z,W*2-.688,5.901,d-.681,M.stone)
 for(let t of sides){
  const x=t>0?a.east:a.west
  g.box(x,-.257,.5*(a.top+a.bottom),.31,.524,a.bottom-a.top+.128,M.keystone)
  g.box(x,-1.663,.5*(a.top+a.bottom),.142,.213,a.bottom-a.top,M.coal)
  g.box(x,-2.803,.5*(a.top+a.bottom),.238,.76,a.bottom-a.top,M.mire)
 }
 g.box(c,-.282,a.top,w+.027,.587,.272,M.stone)
 g.box(c,-1.838,a.top+.041,w-.014,2.818,.184,M.spall)
 g.box(c,-3.191,a.top,w+.013,1.377,.382,M.mire)
}
export function paving(g){
 g.batch('quay',{lowLight:true},()=>undercroft(g))
 g.batch('tiles',{polished:true},()=>{
   flags(g,-W,-7.714,true)
   flags(g,-7.714,tail.left)
   flags(g,tail.right,7.791)
   flags(g,7.791,W,true)
 })
 g.batch('drains',()=>drains(g))
}
