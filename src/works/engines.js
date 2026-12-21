import {M,colour,tone} from './material.js'
import {X,Y,Z,PI,TAU,pseudo,norm,plus,add,mul,radial,blend} from './casting.js'
import {bearings} from './bounds.js'
import {shaftHeight as H,throwRadius as eccentric,rodLength,rodSeats} from './crank.js'
import {flange,elbow,nut,rail,valve,tube} from './fittings.js'
const both=[-1,1]
const bases=[-1.373,-4.013,-6.698]
const greens=[M.green,colour(M.green,0x28525b),colour(M.green,0x465143),colour(M.green,0x244b45)]
const red=[M.flywheel,colour(M.flywheel,0x7c3027),colour(M.flywheel,0x54594c),colour(M.flywheel,0x942d21)]
const darkIron=colour(M.iron,0x313537)
const pale=colour(M.green,0xbaad8b)
const wheelX=-.386
// A cast web has a heavy outer bead and an inset channel, with expanded
// fillets both at its roots and at the rim. Profiles use axial stations.
function spoke(g,angle,mat){
 const point=(radius,width,x)=>[wheelX+x,H+radius*Math.cos(angle)-width*Math.sin(angle),radius*Math.sin(angle)+width*Math.cos(angle)]
 const sweep=(stops,depth,metal)=>{
  for(let i=1;i<stops.length;i++){
   const [a,b]=stops[i-1],[c,d]=stops[i]
   for(let s of both){
    const P=point(a,-b,s*depth),Q=point(c,-d,s*depth),R=point(c,d,s*depth),S=point(a,b,s*depth)
    if(s>0)g.face(P,Q,R,S,metal)
    else g.face(S,R,Q,P,metal)
    if(s>0)g.face(P,point(a,-b,-s*depth),point(c,-d,-s*depth),Q,metal)
    else g.face(S,point(a,b,-s*depth),point(c,d,-s*depth),R,metal)
   }
  }
 }
 sweep([[.392,.237],[.611,.169],[1.412,.121],[2.51,.103],[2.81,.176],[2.925,.252]],.083,mat)
 sweep([[.478,.093],[.673,.068],[2.547,.044],[2.868,.104]],.099,tone(mat,1.15))
}
function driver(g,n,mat){
 const t=red[n]
 const c=[wheelX,H,0]
 const at=(x,r,phi)=>[wheelX+x,H+r*Math.cos(phi),r*Math.sin(phi)]
 g.batch('rotor',{animated:true},()=>{
  g.lathe(c,X,[[-.236,2.788],[-.26,2.85],[-.26,3.007],[-.228,3.078],[-.208,3.111],
      [.238,3.111,darkIron],[.253,3.071,M.steel],[.266,2.816],[.246,2.781],[.192,2.781],
      [.165,2.837],[-.184,2.837],[-.211,2.788],[-.236,2.788]],t,88)
  g.ring(plus(c,X,.274),X,2.976,.033,.029,M.brass,80)
  g.ring(plus(c,X,.272),X,2.877,.032,.026,mat,80)
  g.lathe(c,X,[[-.367,.137],[-.321,.448],[-.181,.495],[.191,.495],[.228,.464],[.289,.421],
    [.31,.406,M.brass],[.311,.224],[.34,.204,M.bronze],[.341,.171,M.steel],[.413,.151,darkIron],[.414,0,M.bronze]],t,40)
  for(let i=0;i<10;i++){
    const a=i*TAU/10
    spoke(g,a,t)
    nut(g,at(.316,.335,a),X,.049,M.steel)
    for(let j=0;j<5;j++)nut(g,at(.272,3.034,a+j*TAU/50),X,.03,M.iron)
    if(i%2===0)g.rod(at(.11,2.697,a),at(.134,2.697,a),.058,M.bronze,8,true)
  }
  // A counterweight and a radial brass score make the speed readable.
  g.ring(c,X,2.669,.338,.269,tone(t,.70),12,PI*.85,PI*1.15,Y)
  g.ring(plus(c,X,.287),X,2.945,.264,.017,M.chalk,2,-.035,.034,Y)
  g.rod(plus(c,X,.397),plus(c,X,.485),.114,M.steel,12,true)
  g.rod(plus(c,X,.478),plus(c,X,.497),.073,M.brass,6,true)
 })
}
function shaft(g,i,mat) {
 const x=rodSeats[i],w=.246,pin=H+eccentric
 const armName=i===0?'linkA':'linkB'
 const jack=i===0?'rodA':'rodB'
 g.batch(i===0?'rotor':'return',{animated:true},()=>{
  g.rod([x-.433,pin,0],[x+.433,pin,0],.144,M.steel,24)
  for(let side of both){
   const px=x+side*.338
   g.bevel(px,H+.174,0,.173,1.161,.406,.073,mat)
   g.rod([px-.091,pin,0],[px+.091,pin,0],.211,M.bronze,18,true)
   g.rod([px-.096,H,0],[px+.096,H,0],.263,M.coal,18,true)
   g.rod([px-side*.041,H,0],[x+side*1.18,H,0],.193,M.steel,18)
   g.box(px,H-.324,0,.19,.466,.509,M.iron)
  }
 })
 g.batch(armName,{animated:true},()=>{
  const center=pin+rodLength
  g.lathe([x,pin,0],Y,[[.051,.189],[.188,.189],[.331,.148],[.479,.086],[rodLength-.361,.067],
    [rodLength-.236,.14],[rodLength-.03,.139]],M.steel,16)
  g.rod([x-w,pin,0],[x+w,pin,0],.216,M.green,24,true)
  g.ring([x+w,pin,0],X,.181,.041,.043,M.brass,24)
  g.rod([x-.149,center,0],[x+.149,center,0],.165,M.bronze,14,true)
 })
 g.batch(jack,{animated:true},()=>{
  const top=pin+rodLength
  g.bevel(x,top,0,.479,.36,.421,.023,mat)
  g.lathe([x,top,0],Y,[[.133,.129],[.271,.129],[.273,.08],[1.716,.08]],M.steel,16)
  for(let s of both){
   g.box(x,top,s*.254,.576,.317,.081,M.brass)
   g.rod([x,s*.142+top,0],[x+.278,s*.142+top,0],.047,M.bronze,8,true)
  }
 })
}
function footing(g,x,y,z,mat,wide=false){
 const base=tone(mat,.672)
 for(const [b,h,w,d,m] of [
  [.018,.076,1.244,1.477,M.iron],[.089,.118,1.127,1.337,base],[.204,.186,.901,1.156,mat],
  [.371,.877,.766,1.019,mat],[1.228,.076,.871,1.114,base],[1.307,.134,1.021,1.248,mat],
 ]){
   g.box(x,y+b+h*.5,z,w,h,d,m,32)
 }
 for(let s of both){
   g.rod([x+s*.432,y+.225,z],[x+s*.432,y+.225,z+.284],.063,M.bronze,6,true)
 }
}
function shoes(g,x,mat,index){
 const c=[x,H,0]
 g.box(x,1.742,0,.879,2.441,1.413,mat)
 g.box(x,2.855,0,1.004,.224,1.646,tone(mat,.784))
 g.box(x,3.034,0,1.087,.204,1.918,mat)
 g.ring(c,X,.414,.359,.866,M.coal,24)
 g.ring(c,X,.28,.157,1.019,M.brass,24)
 g.ring(c,X,.518,.159,.976,mat,14,0,PI,Z)
 g.box(x,H,0,.964,.113,1.52,M.bronze)
 for(let s of both)for(let t of both){
    g.rod([x+s*.351,2.843,t*.652],[x+s*.351,3.543,t*.652],.043,M.steel,8)
    nut(g,[x+s*.351,3.373,t*.652],Y,.078,M.bronze,true)
 }
 g.rod([x,H+.529,0],[x,H+.862,0],.094,M.copper,12,true)
 for(let s of both){
    let z=s*2.426
    g.bevel(x,.757,z,.893,.343,.932,.043,tone(mat,.74),32)
    const pts=[[.926,.37],[1.032,.37],[1.047,.318],[1.192,.298],[1.222,.336,M.brass],
     [1.267,.336,M.brass],[1.304,.281],[1.396,.241],[4.706,.205],
     [5.256,.235],[5.297,.282],[5.362,.282,M.bronze],[5.374,.244],
     [6.531,.239],[6.734,.337],[6.806,.337],[6.886,.399],[6.969,.399]]
    g.lathe([x,0,z],Y,pts,mat,16)
    for(let j=0;j<4;j++){
     const t=j*PI*.5
     g.rod([x+.238*Math.cos(t),1.413,z+.238*Math.sin(t)],[x+.20*Math.cos(t),4.703,z+.20*Math.sin(t)],.028,mat,8)
    }
    g.box(x,7.043,z,.854,.244,.874,tone(mat,.824))
    g.girder([x,4.931,z],[x,7.117,s*.622],.138,.151,mat,X)
    g.girder([x,1.131,z],[x,2.933,s*.618],.188,.191,mat,X)
  }
 g.box(x,7.156,0,.423,.412,5.727,mat)
 g.box(x,7.39,0,.716,.119,5.733,mat)
}
function cylinder(g,i,n,mat){
 const x=rodSeats[i],r=i?.947:.768
 for(let side of both){
   g.box(x,5.891,.377*side,.213,2.39,.119,M.iron)
   g.box(x,5.891,.305*side,.171,2.33,.055,M.steel)
 }
 const origin=[x,7.299,0]
 const bands=[[-.32,.159],[-.139,.159],[-.131,.261,M.bronze],[0,.336],
 [0,1.178],[.212,1.163],[.242,.961],[.379,.961],[.421,1.012],
 [.526,1.012],[.568,.983],[1.893,.983],[1.921,1.048],[2.032,1.048],
 [2.071,.935],[2.162,.861],[2.232,.664],[2.281,.314],[2.284,0]]
 g.lathe(origin,Y,bands.map(([h,m,ink])=>[h,m*r,ink]),mat,28)
 for(let h of [.454,1.286,1.957])g.ring(plus(origin,Y,h),Y,r*1.005,.052,.072,h===1.286?M.bronze:M.brass,24)
 for(let a=0;a<12;a++){
   let u=Math.cos(a*PI/6)*r*1.081,v=Math.sin(a*PI/6)*r*1.081
   nut(g,[x+u,7.522,v],Y,.055,M.iron)
 }
 g.rod([x,9.475,0],[x,9.91,0],.134,M.brass,16,true)
 g.rod([x,9.886,0],[x,9.93,0],.209,M.bronze,16,true)
 for(let s of both){
   g.box(x,8.141,s*r,.288,.596,.189,tone(mat,.857))
   g.box(x,8.141,s*(r+.098),.186,.452,.032,M.brass)
 }
 tube(g,[[x,8.333,-.316],[x,8.33,-1.723],[x,6.458,-1.723],[x-1.184,6.458,-1.723]],.169,M.copper,.298,14,6)
 flange(g,[x,8.333,-1.167],Z,.169,mat,6)
 flange(g,[x,7.826,-1.723],Y,.169,M.bronze,6)
}
function units(g,n){
 const mat=greens[n]
 const at=bearings[n]
 g.place([0,0,at],()=>{
  g.batch('engines',{sampling:.761},()=>{
   const x=-4.039
   g.bevel(x,.218,0,6.821,.438,6.91,.057,M.stone,32)
   g.bevel(x,.491,0,6.661,.171,6.733,.032,M.keystone,32)
   g.box(x,.595,0,6.472,.106,6.51,M.coal,32)
   for(const between of [0,1]){
    const j=rodSeats[between]
    for(const s of both){
     const z=s*2.421
     g.box(j,6.947,z,2.417,.344,.261,mat)
     g.girder([j-1.161,5.426,z],[j+1.161,6.881,z],.144,.173,M.iron,Z)
     g.box(j,7.389,z,2.451,.24,.44,mat)
    }
    cylinder(g,between,n,mat)
   }
   g.rod([-1.724,H,0],[-.347,H,0],.162,M.steel,24)
   for(const b of bases)shoes(g,b,mat,n)
   for(let side of both){
     g.box(-4.013,7.458,side*2.594,6.276,.112,1.215,M.grate)
     g.box(-4.013,7.518,side*3.208,6.276,.092,.059,M.warn)
     rail(g,[[-7.141,7.52,side*3.166],[-.874,7.52,side*3.166]],mat,M.brass)
   }
   rail(g,[[-.958,7.52,-3.162],[-.958,7.52,3.162]],mat,M.brass)
   g.box(-1.287,7.456,0,.79,.126,6.19,M.grate)
   g.rod([-6.5,.76,3.156],[-1.294,.76,3.156],.121,M.copper,12)
  })
  driver(g,n,mat)
  for(let j=0;j<2;j++)shaft(g,j,mat)
 })
}
export function engines(g){
 for(let j=0;j<4;j++)units(g,j)
}
