import {M,colour,tone} from './material.js'
import {Z,X,Y,norm,cross,sub,plus,mul,PI,TAU} from './casting.js'
import {nut,tube} from './fittings.js'

const coal=colour(M.grate,0x283537)
const gun=colour(M.green,0x2e4f46)
const pine=colour(M.bridge,0x476463)
const rim=tone(M.steel,.81)
const bronze=colour(M.bronze,0x956237)
const brown=colour(M.copper,0x75341f)
const black=tone(M.iron,.669)
const blade=colour(M.cladding,0x677a75)
const pair=[-1,1]
const {cos,sin}=Math

// A rolled impeller blade. Pitch falls off toward the swept, rounded
// tip so the root and tip can carry comparable axial flow. Opposite
// handed screws keep extracting when the motors counter-rotate.
function aerofoil(g,i,s){
 const rings=[[.124,.104],[.241,.113],[.384,.147],[.564,.193],[.728,.216],
    [.864,.212],[.929,.151],[.956,.096],[.966,.032]]
 const tip=i===0?M.warn:tone(M.zinc,1.167)
 const knots=[-1,-.805,-.417,.171,.676,.933,1]
 function point(r,j,face){
   const [d,w]=rings[r],q=knots[j],z=s*w*q
   const sweep=s*(.224*d-.167*d*d*d)
   const twist=.962-.654*d
   const t=i*TAU/5+sweep+z*cos(twist)/d
   const camber=.049*d*(1-q*q)
   const h=camber+face*(.005+.011*(1.-q*q))+.811*w*q*sin(twist)
   return [d*cos(t),d*sin(t),h]
 }
 const last=knots.length-1,end=rings.length-1
 function normal(a,b,side){
   const f=point(Math.min(end,a+1),b,side),k=point(Math.max(0,a-1),b,side)
   const u=point(a,Math.min(last,b+1),side),v=point(a,Math.max(0,b-1),side)
   return mul(norm(cross(sub(f,k),sub(u,v))),side*s)
 }
 for(let row=0;row<end;row++){
   for(let col=0;col<last;col++){
      const corners=[[row,col],[row+1,col],[row+1,col+1],[row,col+1]]
      const mat=row===end-1?tip:col===last-1?rim:blade
      for(const side of pair){
        const coords=s===side?corners:corners.slice().reverse()
        g.face(...coords.map(([a,b])=>point(a,b,side)),mat,
          coords.map(([a,b])=>normal(a,b,side)))
      }
      const cap=(a,b)=>g.face(point(...a,s),point(...b,s),point(...b,-s),point(...a,-s),rim)
      if(col===0)cap(corners[1],corners[0])
      if(col===last-1)cap(corners[3],corners[2])
      if(row===end-1)cap(corners[2],corners[1])
   }
 }
}
function impeller(g,s){
 g.lathe([0,0,0],Z,[[-.155,.046],[-.148,.115],[-.126,.158],[-.084,.176],
     [.072,.176],[.086,.194,bronze],[.123,.195],[.142,.123],[.151,.046]],gun,23)
 for(let i=0;i<5;i++){
   const a=i*TAU/5
   aerofoil(g,i,s)
   for(const sign of pair){
     const z=sign>0?.137:-.128
     nut(g,[.131*cos(a),.131*sin(a),z],[0,0,sign],.024,rim)
   }
 }
}

function casing(g,s){
 const p=t=>[cos(t),sin(t),0]
 const point=(a,r,z)=>plus([0,0,z],p(a),r)
 // Recessed motors and the stationary spiders bolted to the stone.
 g.rod([0,0,-.317],[0,0,.587],.062,rim,12)
 g.lathe([0,0,0],Z,[[-.349,0],[-.349,.063],[-.309,.094],[-.303,.146],
   [-.227,.142],[-.199,.084],[-.195,.052]],black,18)
 g.lathe([0,0,0],Z,[[.186,.05],[.212,.089],[.231,.145],[.267,.174],
    [.306,.215,brown],[.342,.216],[.358,.183],[.571,.179],[.583,.207],
    [.606,.204],[.645,.157],[.673,.06],[.673,0,black]],pine,19)
 for(let j=0;j<17;j++){
   const t=j*TAU/17
   g.rod(point(t,.18,.347),point(t,.18,.581),.014,gun,5)
 }
 for(const d of pair){
    const z=d*.261
    for(let i=0;i<4;i++){
       const a=i*PI*.5+PI*.25
       g.girder(point(a,.101,z),point(a,1.038,z),.061,.047,gun,Z)
       g.girder(point(a,.162,z+d*.028),point(a,.962,z+d*.028),.022,.069,bronze,Z)
    }
 }
 g.ring([0,0,.024],Z,1.09,.147,.78,gun,54)
 for(const d of pair){
   g.ring([0,0,d*.358],Z,1.036,.062,.132,pine,58)
   g.ring([0,0,d*.421],Z,1.053,.079,.024,brown,56)
   g.ring([0,0,d*.421],Z,1.01,.018,.063,black,56)
   for(let i=0;i<24;i++){
      const t=TAU*(i+.38)/24
      nut(g,point(t,1.056,d*.434),[0,0,d],.021,rim)
   }
 }
 // Guard on the hall side, sloped weather blades above the lake.
 for(let i=0;i<5;i++)g.ring([0,0,.413],Z,.302+.154*i,.016,.017,coal,40)
 for(let i=0;i<14;i++){
   const t=TAU*i/14
   g.rod(point(t,.176,.394),point(t,1.034,.394),.012,pine,6)
 }
 for(let i=-3;i<=3;i++){
   const h=i*.257
   const width=2*Math.sqrt(1.042-h*h)
   g.pitch([0,h,-.472],-.78,()=>{
     g.box(0,0,0,width,.019,.234,gun,12)
     g.box(0,-.009,-.114,width,.041,.015,bronze)
   })
   for(const sign of pair){
      const x=sign*(width*.5-.022)
      g.rod([x,h,-.342],[x,h,-.499],.019,bronze,8,true)
   }
 }
 const t=s>0?PI*.25:PI*.75
 const dir=s
 const cap=point(t,.231,.462)
 g.bevel(...cap,.127,.135,.16,.011,coal)
 tube(g,[cap,point(t,.493,.52),point(t,1.441,.52),
    [dir*1.97,1.03,.52],[dir*1.97,2.531,.52]],.019,black,.11,8)
 g.box(dir*1.963,2.561,.452,.154,.182,.294,coal)
 for(let y of [1.186,2.162]){
   g.rod([dir*1.97,y,.317],[dir*1.97,y,.553],.029,bronze,8,true)
 }
}

export function extractor(g,hand){
 casing(g,hand)
 g.batch('extractors',{animated:true},()=>impeller(g,hand))
}
