// Workshops behind the west wall. The north bay opens on the quay,
// the central aisle leads to a stair, and a glazed partition encloses
// the engineer's office at the landward end.
import {M,colour,tone} from './material.js'
import {X,Y,Z,PI,TAU,pseudo,plus} from './casting.js'
import {loft as H} from './bounds.js'
import {annex as W,stair as A} from './walkways.js'
import {rail,tube,nut} from './fittings.js'
import {panel} from './indicators.js'
const pair=[-1,1]
const enamel=colour(M.paint,0x46615c)
const pine=colour(M.timber,0x825339)
const blue=colour(M.paint,0x23403d)
const plaster=colour(M.lime,0xc5b595)
const black=colour(M.iron,0x312e28)
const floor=colour(M.tile,0x84735e)
const frame=colour(M.cream,0xcdc2a6)
const spring=3.924
const center=(W.east+W.west)*.5
const width=W.east-W.west

function subdivisions(g,l,r,b,t,z,cols,rows,base,seed,d=.03){
 const rng=pseudo(seed)
 const edge=base===enamel?.065:.039
 for(let i=0;i<=cols;i++){
   const x=l+(r-l)*i/cols
   const heavy=i%3===0||i===cols
   g.box(x,(b+t)/2,z,heavy?edge+.034:edge,t-b,heavy?.095:.069,base,48)
 }
 for(let j=0;j<=rows;j++){
   const y=b+(t-b)*j/rows,border=j===0||j===rows
   g.box((l+r)/2,y,z,r-l,border?.086:.038,border?.125:.079,base,12)
 }
 g.batch('leaded',()=>{
  const shade=[0xc5c4ae,0xc3cec7,0xebcfa0,0xdce2ce,0xb7c3b7,0xd1d1b4]
  for(let i=0;i<cols;i++)for(let j=0;j<rows;j++){
    const x=l+(r-l)*(i+.5)/cols
    const y=b+(t-b)*(j+.5)/rows
    g.plane([x,y,z+d],[(r-l)/cols,0,0],[0,(t-b)/rows,0],colour(M.glass,shade[Math.floor(rng()*6)]))
  }
 })
}
// The reveals are limewashed inside, with the harder brown brick
// exposed on the elevation facing the ferry steps.
function backing(g,a,b,y0,y1){
 const h=y1-y0,c=(a+b)*.5,w=b-a
 if(h<.001||w<.001)return
 const y=(y1+y0)/2
 g.box(c,y,0,w,h,.436,M.masonry,2)
 g.plane([c,y,-.218],[-w,0,0],[0,h,0],plaster)
 if(y0<.011){
   // The returns on the short walls run behind the skirting. Trim
   // the last length to that face so the enamel never flickers.
   const trim=(height,offset,h,d,mat)=>{
     const inset=offset+d*.5-.219
     const l=a< -24?a+inset:a,r=b>24?b-inset:b
     g.box((l+r)*.5,height,-offset,r-l,h,d,mat,12)
   }
   trim(.478,.234,.947,.051,M.tileDark)
   trim(.083,.26,.168,.055,blue)
   trim(.968,.251,.075,.074,enamel)
   g.box(c,.401,.239,w,.812,.087,M.stone,12)
   g.box(c,.827,.257,w,.084,.103,M.keystone,12)
 }
}
function door(g,x,w,h){
 for(let s of pair){
   g.bevel(x+s*(w*.5+.028),h*.5,0,.133,h,.476,.012,blue,48)
   g.box(x+s*(w*.5+.086),h*.5,.243,.202,h,.122,M.keystone,48)
   g.box(x+s*(w*.5+.116),.241,.26,.294,.482,.16,M.stone,32)
   g.box(x+s*(w*.5+.077),h*.5,-.227,.142,h,.094,enamel,48)
   for(let j=0;j<3;j++)g.rod([x+s*w*.479,.431+1.015*j,-.192],
      [x+s*w*.479,.648+1.015*j,-.192],.035,M.bronze,9,true)
 }
 g.bevel(x,h+.057,0,w+.393,.161,.604,.016,M.keystone)
 g.box(x,h-.029,0,w+.003,.076,.392,blue)
 g.box(x,.006,0,w,.015,.502,M.iron,12)
}
function frontage(g,l,r,openings){
 let mark=l
 for(let [x,w,entry] of openings){
   const a=x-w*.5,b=x+w*.5
   backing(g,mark,a,0,spring)
   if(entry){
     backing(g,a,b,3.01,spring)
     door(g,x,w,3.01)
     if(entry!=='quiet')panel(g,[x,3.444,.217],entry,.933,M.coal)
     g.yaw([x,3.339,-.217],PI,()=>panel(g,[0,0,0],'exit',.587,M.green,false))
   }else{
     const sill=1.214,head=3.322
     backing(g,a,b,0,sill)
     backing(g,a,b,head,spring)
     g.bevel(x,sill-.029,0,w+.221,.139,.734,.013,M.keystone)
     g.box(x,sill-.121,0,w+.053,.069,.536,M.stone)
     g.box(x,head+.017,0,w+.409,.137,.562,M.stone)
     for(let s of pair){
        g.box(x+s*(w*.5+.036),(sill+head)/2,.013,.127,head-sill,.457,M.keystone,48)
     }
     subdivisions(g,a+.043,b-.043,sill+.053,head-.072,.087,
       Math.max(3,Math.floor(w/.531)),4,M.green,Math.floor(x*432+1183),-.022)
     const span=(w-.086)/Math.max(3,Math.floor(w/.531))
     for(let s of pair){
        const u=x+s*(w*.5-.043-span)
        g.box(u,1.369,.037,.034,.16,.032,M.bronze)
        g.box(u+.064,1.299,.004,.144,.026,.032,M.bronze)
     }
   }
   mark=b
 }
 backing(g,mark,r,0,spring)
}
function shell(g){
 const l=W.end-.218
 g.yaw([W.west,0,0],-PI*.5,()=>{
   frontage(g,-l,l,[
     [-21.6,2.26,'quiet'],[-16.086,3.546],[-10.372,3.03],[-5.061,3.498],
     [0,2.259,'workshop'],[4.961,3.674],[10.602,3.632],[15.577,2.212],[21.563,4.013]
   ])
   for(let z of [-18.92,-13.203,-7.614,-2.436,2.397,7.732,13.151,18.106]){
     g.box(z,1.96,.237,.37,3.953,.167,M.spall,48)
     g.box(z,.433,.28,.504,.888,.192,M.stone,32)
     g.box(z,3.754,.261,.524,.347,.278,M.keystone,16)
   }
 })
 for(let s of pair){
   g.yaw([center,0,s*W.end],s<0?PI:0,()=>{
     const l=-width*.5-(s>0?.218:0),r=width*.5+(s<0?.218:0)
     if(s<0)frontage(g,l,r,[[-1.994,1.127],[center-W.door,2.049,'quiet'],[2.162,1.253]])
     else frontage(g,l,r,[[-1.373,2.269],[1.158,1.784]])
   })
 }
 // Through bolts for the projecting eaves, and joists over the shop.
 for(let z of [-23.718,-20.116,-16.515,-12.912,-9.315,-5.712,-2.111,1.492,5.081,14.242,17.68,21.283,24.077]){
   g.box(center,spring-.096,z,width,.214,.069,M.coal,12)
   g.box(center,spring-.192,z,width,.036,.171,M.green,12)
   g.box(center,spring-.031,z,width,.052,.163,M.iron,12)
   for(let s of pair){
     const x=center+s*(width*.5-.249)
     g.girder([x,3.316,z],[x-s*.481,3.718,z],.066,.075,enamel,Z)
     g.box(x,3.541,z,.096,.492,.144,M.green)
     g.box(x,3.444,z,.092,.082,.164,M.bronze)
   }
 }
}
function slab(g){
 const left=W.west-.306,right=W.east+.017,D=W.end+.287
 function panel(a,b,u,v,omit){
   g.box((a+b)*.5,(H+spring)*.5,(u+v)*.5,b-a,H-spring,v-u,M.floor,omit)
 }
 const cut=W.insideCut
 panel(left,right,-D,cut,1)
 panel(left,right,A.top,D,2)
 panel(left,W.south-W.slot,cut,A.top,3)
 panel(W.south+W.slot,right,cut,A.top,3)
 for(let s of pair){
   g.plane([W.south,(spring+H)*.5,s>0?cut:A.top],[s*W.slot*2,0,0],[0,H-spring,0],M.stone)
   const x=W.south+s*W.slot
   g.box(x,spring-.07,(A.top+cut)*.5,.123,.148,A.top-cut+.477,oldIron,3)
   g.box(x,H-.094,(A.top+cut)*.5,.083,.181,A.top-cut+.078,M.iron,3)
   g.box((left+right)/2,H-.031,s*(D-.047),right-left,.079,.135,M.zinc,12)
   g.box((left+right)/2,spring-.004,s*(D-.039),right-left,.117,.151,M.keystone,12)
 }
 g.box(W.south,H-.079,cut,.062+2*W.slot,.143,.102,M.zinc,12)
 g.box(left+.023,H-.066,0,.097,.159,2*D+.035,M.zinc)
 g.box(left+.012,spring+.061,0,.148,.177,2*D+.03,M.keystone)
 g.box(left+.013,spring-.053,0,.072,.088,2*D+.046,M.green)
 const a=W.west+.214,b=W.east
 // True tile and parquet floor thickness above the quay.
 const surface=(u,v,h,base)=>{
   g.box((a+b)*.5,h-.037,(u+v)*.5,b-a,.074,v-u,base,47)
 }
 surface(-W.end+.214,W.partition,.003,floor)
 surface(W.partition,W.end-.214,.003,colour(M.timber,0x916248))
 for(let s of pair){
   const x=s<0?a+.178:b-.179
   g.box(x,.004,-3.68,.101,.006,41.924,M.tileDark,47)
 }
}
const oldIron=colour(M.iron,0x3d413e)
function partition(g){
 const x=W.office,b=.774
 g.place([0,0,W.partition],()=>{
   for(const [l,r] of [[W.west+.196,x-b],[x+b,W.east+.012]]){
     const w=r-l,a=(l+r)*.5
     g.box(a,.486,0,w,.969,.112,pine,12)
     g.box(a,.096,0,w,.193,.157,blue,12)
     g.box(a,.941,0,w,.142,.184,enamel,12)
     g.box(a,3.528,0,w,.791,.128,enamel,12)
     const n=Math.max(1,Math.round(w/.498))
     for(let i=0;i<=n;i++){
       const q=l+w*i/n
       g.box(q,.466,0,.061,.843,.146,enamel,48)
     }
     subdivisions(g,l,r,.99,3.153,.013,n,4,enamel,297,-.009)
   }
   for(let s of pair)g.bevel(x+s*b,1.952,0,.114,3.906,.166,.014,enamel,48)
   g.box(x,2.573,0,2*b,.132,.158,enamel,12)
   subdivisions(g,x-b+.032,x+b-.032,2.681,3.183,.011,3,1,enamel,237,-.012)
   g.box(x,3.534,0,b*2,.762,.113,pine,12)
   g.yaw([x,3.462,-.056],PI,()=>panel(g,[0,0,0],'office',1.221,M.bronze))
   g.box(center,3.127,0,width,.086,.178,blue,12)
 })
}
// Thin zinc glazing bars on a sloping dormer, open to air at both ends.
function shed(g){
 const [lo,hi]=W.shed
 const count=14
 const y=x=>6.947+.119*(x-W.west)
 const left=W.west-.369,right=W.east+.195
 const a=left+.023,b=right-.021
 const marks=t=>lo+(hi-lo)*t/count
 for(let i=0;i<=count;i++){
   const z=marks(i),main=i%7===0
   const A=[a,y(a),z],B=[b,y(b),z]
   g.girder(A,B,main?.13:.062,main?.212:.096,main?M.green:oldIron,Z)
   g.girder([a,y(a)+.043,z],[b,y(b)+.043,z],.074,.019,M.zinc,Z)
   if(main){
     const x=W.west+.193
     g.box(x,5.563,z,.102,2.648,.119,enamel,48)
     g.box(x,H+.099,z,.248,.206,.231,M.green)
     g.box(x,6.804,z,.221,.159,.261,black)
     g.girder([x,6.223,z],[x+1.098,6.997,z],.057,.059,M.green,Z)
     g.girder([x,6.516,z],[x+.517,6.962,z],.034,.041,M.bronze,Z)
     g.box(b-.188,y(b-.188)-.124,z,.418,.363,.213,blue,4)
   }
 }
 for(let i=0;i<=5;i++){
   const x=a+(b-a)*i/5
   g.box(x,y(x)-.027,(lo+hi)*.5,.064,.113,hi-lo+.211,M.zinc)
   if(i<5)g.batch('leaded',()=>{
     const v=a+(b-a)*(i+1)/5
     for(let j=0;j<count;j++){
       g.face([x,y(x),marks(j+1)],[v,y(v),marks(j+1)],[v,y(v),marks(j)],[x,y(x),marks(j)],colour(M.glass,j%4?0xbacabc:0xddceb1))
     }
   })
 }
 for(let t of pair){
   const x=t>0?right-.13:left+.132
   g.box(x,y(x)-.185,(lo+hi)*.5,.114,.231,hi-lo+.182,M.green)
   g.box(x,y(x)-.296,(lo+hi)*.5,.247,.037,hi-lo+.256,black)
 }
 const v=lo+.012
 g.ring([left-.036,y(left)-.063,(lo+hi)*.5],Z,.148,.014,hi-lo+.36,M.zinc,16,PI,TAU,X)
 tube(g,[[left-.034,6.683,v],[left-.034,6.451,v],[W.verge-.269,6.331,v],
    [W.verge-.269,4.329,v],[W.verge-.384,4.189,v],[W.verge-.384,.436,v],[W.verge-.599,.22,v]],.081,M.zinc,.099,10,4)
 for(let h of [.65,3.647,5.183,6.148]){
   const x=h>4?W.verge-.269:W.verge-.384
   g.ring([x,h,v],Y,.083,.017,.062,M.iron,10)
   g.box(x+.247,h,v,.505,.029,.028,M.green)
 }
}
export function shop(g){
 g.batch('westWall',{sampling:.83},()=>shell(g))
 g.batch('terrace',{sampling:.762},()=>slab(g))
 g.batch('office',()=>partition(g))
 g.batch('skylight',{sampling:.491},()=>shed(g))
}
