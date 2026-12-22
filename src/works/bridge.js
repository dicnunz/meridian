// The west gallery is tied to the external stairs and the watch office.
// All rises are 177.5mm, with a 1.3m landing after twelve risers.
import {X,Y,Z,PI,plus,pseudo} from './casting.js'
import {M,tone,colour} from './material.js'
import {loft as H} from './bounds.js'
import {annex as W,stair as A,gallery as G} from './walkways.js'
import {rail,tube,nut} from './fittings.js'
import {panel} from './indicators.js'
const sides=[-1,1]
const old=colour(M.green,0x294744)
const enamel=colour(M.cladding,0x455e5a)
const lead=colour(M.coal,0x34332f)
const dark=colour(M.iron,0x454039)
const rise=H*.5/A.steps
const going=(A.mid-A.base)/A.steps
const D=W.stairHalf
function flight(g,interior){
 const rng=pseudo(interior?431:71)
 const patina=interior?M.paint:M.green
 function landing(a,b,level){
    const l=b-a
    g.box(0,level-.097,a+l/2,2*D,.194,l,M.stone,3)
    g.box(0,(level-.194)*.5,a+l/2,D*2-.193,level-.194,l,M.masonry,51)
 }
 landing(A.mid,A.flat,H/2)
 for(let k=0;k<2;k++){
   const start=k?A.flat:A.base,h=k*H*.5
   for(let i=0;i<A.steps;i++){
     const head=start+i*going
     const t=h+(i+1)*rise
     // Slabs are bedded into the old brick core. A brass insert and
     // two blackened strips pick up the reflections on each nosing.
     const stain=.784+.213*rng()
     g.box(0,t-rise*.5,head+going*.5,2*D,rise,going,tone(interior?M.keystone:M.mire,stain),33)
     g.box(0,t-.018,head-.004,D*2-.012,.041,.034,M.bronze,1)
     g.box(0,t+.002,head+.047,D*2-.126,.004,.019,M.rubber,32)
     if(interior||i%3===1)g.box(0,t+.002,head+.089,D*2-.125,.004,.014,M.rubber,32)
     if(i===0||i===A.steps-1)
        g.box(0,t-.096,head-.003,D*1.664,.053,.009,interior?M.warn:M.ivory,1)
     const low=t-rise
     if(low>.01)g.box(0,low*.5,head+going*.5,2*D-.193,low,going,M.masonry,51)
   }
   for(let s of sides){
     const x=s*D
     g.girder([x,h+.074,start-.037],[x,h+.074+H*.5,start+going*A.steps-.037],
       .065,.167,patina,X)
     g.girder([x,h-.066,start+.175],[x,h-.066+H*.5,start+going*A.steps+.175],
       .048,.127,dark,X)
   }
 }
 for(let s of sides){
   const u=s*D
   g.box(u,H*.5+.016,(A.mid+A.flat)*.5,.068,.137,A.flat-A.mid+.042,patina,3)
   const z=[A.base+.056,A.mid-.123,A.flat+.054,A.top-.122]
   const x=s*(D-.035)
   const h=.949
   for(let k=0;k<2;k++){
     const i=k*2
     for(let j=0;j<=6;j++){
       const a=z[i]+(z[i+1]-z[i])*j/6,b=k*H*.5+rise*(.968+11.01*j/6)
       const p=[x,b,a]
       if(j%2===0){
         g.lathe(p,Y,[[-.113,.056],[.047,.056],[.071,.032],[h-.04,.032],
           [h-.023,.045,M.bronze],[h+.032,.045,M.bronze],[h+.042,.021]],old,8)
       }else g.rod(plus(p,Y,-.092),plus(p,Y,h),.017,M.zinc,7)
     }
   }
   for(let level of [h,h-.493]){
     const cap=level===h
     const path=[[x,rise+level,z[0]-.092],[x,rise+level,z[0]],
         [x,H*.5+level,z[1]],[x,H*.5+level,z[2]-.206],
         [x,H+level,z[3]],[x,H+level,A.top+.057]]
     if(cap)path.unshift([x,rise+level-.209,z[0]-.092])
     if(cap)path.push([x,H+level-.212,A.top+.057])
     tube(g,path,cap?.038:.018,cap?(interior?M.rail:M.bronze):old,.093,cap?11:7,4)
   }
   for(let q of [A.mid,A.flat-.174]){
     g.rod([x,H*.5+.018,q],[x,H*.5+.948,q],.024,old,8)
   }
 }
 // Close the rear and finish the side of the storage void.
 g.box(0,H*.5-.08,A.top-.065,D*2-.059,H-.171,.13,M.spall,18)
 for(let s of sides){
   g.box(s*.714,H*.5-.087,A.top-.142,.091,H-.178,.104,M.green)
   for(let z of [A.mid-.246,A.flat+.321,A.top-.224]){
     const high=z>A.flat+.6?3.816:1.818
     g.box(s*.694,high*.5,z,.104,high,.187,M.spall,48)
     g.box(s*.716,.172,z,.116,.344,.241,M.stone,32)
   }
 }
}
function north(g){
 g.yaw([W.north,0,0],PI,()=>flight(g,false))
 const l=-20.172,a=-W.landing,b=-A.top,w=W.west-l,d=b-a
 const c=l+w*.5,j=(a+b)*.5
 g.box(c,H*.5-.154,j,w-.124,H-.295,d-.091,M.spall,48)
 g.box(c,H-.178,j,w,.293,d,M.stone)
 g.box(c-.142,H-.029,j,w-.328,.058,d-.014,M.floor,32)
 for(let offset of [.228,.32,2.461])g.box(c,offset,j,w-.076,.069,d-.034,M.keystone)
 rail(g,[[W.verge-.032,H,a+.107],[l+.124,H,a+.107],[l+.124,H,b-.075],[W.north-D,H,b-.075]],old,M.rail,1.078)
 rail(g,[[W.north+D,H,b-.075],[W.verge-.132,H,b-.075]],old,M.rail,1.078)
}
function gallery(g){
 const u=G.west,v=G.east,w=v-u,x=(u+v)/2,L=G.end
 const y=H-.083
 // The main girders span three bays at a time. At the piers a series
 // of corbels transfers their weight back into the brickwork.
 for(let i=0;i<=22;i++){
   const a=-L+.108+i*(L-.108)/11
   g.box(x,y-.142,a,w-.119,.231,.047,old,12)
   g.box(x,y-.263,a,w-.11,.028,.156,M.iron,12)
 }
 for(let x1 of [u+.212,x,v-.125]){
   g.box(x1,y-.154,0,.034,.314,L*2-.038,old)
   g.box(x1,y-.307,0,.193,.044,L*2,enamel)
   g.box(x1,y-.019,0,.189,.043,L*2-.014,old)
   for(let j=-5;j<=5;j++)g.box(x1,y-.171,j*3.6,.128,.253,.051,M.iron,48)
 }
 for(let s of sides)for(let j of [3.6,10.8,18]){
    const z=j*s
    const seat=v-.082
    g.box(x,H-.386,z,w-.033,.182,.179,enamel)
    g.box(u+.478,H-.832,z,.089,1.211,.288,M.green)
    g.girder([u+.529,H-1.345,z],[seat-.056,H-.462,z],.093,.154,old,Z)
    for(let side of sides){
      g.girder([u+.53,H-1.345,z+side*.059],[seat-.056,H-.462,z+side*.059],.017,.164,M.iron,Z)
      for(let k=0;k<6;k++){
        const point=[u+.676+k*.301,H-1.271+k*.137,z+side*.068]
        nut(g,point,[0,0,side],.029,M.bronze)
      }
    }
    for(let k=0;k<3;k++){
       const len=.711-.219*k
       g.box(u+.959+k*.473,H-.389-len*.5,z,.047,len,.051,M.iron,48)
    }
    g.ring([u+.744,H-.704,z],Z,.209,.033,.049,M.bronze,16)
 }
 // Standing areas are fully grated underfoot. No alpha cutout is
 // needed to see the watermarks or moving shafts through the slots.
 const left=u+.235,right=v-.237
 g.box(u+.112,H-.04,0,.232,.08,2*L,old)
 g.box(v-.113,H-.032,0,.236,.064,2*L,enamel)
 g.box(v-.037,H-.053,0,.03,.308,2*L-.012,M.green)
 g.box(v-.047,H+.083,0,.044,.052,2*L-.022,M.warn)
 g.accuracy(.311,()=>{
  for(let j=0;j<39;j++){
     const a=left+(right-left)*(j+.5)/39
     g.box(a,H-.032,0,.031,.064,2*L,tone(M.grate,.817+.04*(j%7)),3)
  }
  const n=328
  for(let j=0;j<=n;j++){
     const z=(j/n*2-1)*(L-.032)
     g.box(x,H-.039,z,w-.316,.039,.03,M.iron,12)
  }
 })
 for(let side of sides){
    const t=side*(L-.054)
    g.box(x,H-.046,t,w-.113,.104,.103,old,12)
    for(let k=0;k<2;k++)
      g.box(x,H-.123,side*(G.door-.911+k*1.822),w-.217,.113,.129,M.iron,12)
 }
 const p=v-.091,z=L-.061
 rail(g,[[u+.087,H,z],[p,H,z],[p,H,-z],[u+.087,H,-z]],old,M.rail,1.053,1.711)
 for(let s of sides)g.yaw([u+.072,H+1.61,s*G.door-1.776],PI*.5,
   ()=>panel(g,[0,0,-.074],'gallery',.982,M.iron))
}
export function access(g){
 g.batch('upper',{sampling:.597},()=>gallery(g))
 g.batch('steps',{sampling:.817},()=>{
   g.place([W.south,0,0],()=>flight(g,true))
   north(g)
   rail(g,[[W.verge,H,-W.landing+.027],[W.verge,H,-W.end+.061],
    [-11.344,H,-W.end+.061]],old,M.rail)
   rail(g,[[-11.363,H,W.end-.061],[W.verge,H,W.end-.061],[W.verge,H,-A.top]],old,M.rail)
   const left=W.south-W.slot+.044,right=W.south+W.slot-.044
   rail(g,[[left,H,A.top],[left,H,W.insideCut-.094],[right,H,W.insideCut-.094],[right,H,A.top]],old,M.rail)
 })
}
