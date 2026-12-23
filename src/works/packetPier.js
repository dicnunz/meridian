// A drained, glazed barrel canopy out over the old steamer landing.
// The doors swing outward to clear the trolley track.
import {shipDoors} from './doors.js'
import {M,colour,tone} from './material.js'
import {X,Y,Z,PI,TAU,plus,pseudo} from './casting.js'
import {tube,nut} from './fittings.js'
import {length as L} from './bounds.js'
import {front,span,columnZ,lipZ} from './portico.js'
const {sin,cos}=Math
const post=columnZ+L,end=lipZ+L,back=-.381,width=span+.282
const pair=[-1,1],iron=colour(M.green,0x1c4142)
const slate=colour(M.bridge,0x264649),cast=colour(M.green,0x2b5558)
const foot=colour(M.steel,0x647372),gold=tone(M.brass,.89)
const head=colour(M.copper,0xad6439),verde=colour(M.verdigris,0x508976)
const black=colour(M.iron,0x2f3431),flint=tone(M.keystone,.791)
const pale=tone(M.keystone,1.089)
const y=x=>4.614-.833*(x/width)**2
function column(g,side){
 const x=side*span
 g.place([x,0,post],()=>{
   g.bevel(0,.139,0,.383,.298,.383,.017,flint,32)
   g.bevel(0,.29,0,.423,.065,.423,.014,pale)
   g.box(0,.346,0,.337,.049,.337,black,32)
   for(const a of pair)for(const b of pair)nut(g,[.131*a,.368,b*.131],Y,.024,M.iron,true)
   // A flared foot, fluted barrel and leaf-shaped bell. No coincident
   // vertical joints in the casting, even in the reflected view.
   g.lathe([0,0,0],Y,[
    [.36,.153],[.394,.157],[.404,.17,foot],[.431,.17],[.441,.159],
    [.479,.142],[.551,.137],[.624,.121],[.674,.119],
    [.689,.13],[.717,.13,head],[.727,.107],[.746,.086],
    [2.571,.084],[2.588,.098],[2.613,.1,gold],[2.631,.087],
    [3.105,.087],[3.132,.124],[3.167,.124],[3.184,.11],
    [3.201,.111],[3.315,.139],[3.349,.17],[3.384,.171],
    [3.401,.19,foot],[3.436,.19],[3.455,.164]],iron,19)
   for(let i=0;i<11;i++){
      const t=TAU*i/11,a=sin(t),b=cos(t)
      g.rod([a*.082,.734,b*.082],[a*.081,2.579,b*.081],.0096,cast,5)
      const points=[[3.178,.092],[3.252,.125],[3.309,.147],[3.37,.155]]
      g.sweep(points.map(([h,r])=>[a*r,h,b*r]),.014,cast,6)
   }
   g.box(0,3.511,0,.331,.144,.334,iron)
   g.box(0,3.586,0,.376,.043,.357,foot)
   for(let a of pair)for(let b of pair)nut(g,[a*.122,3.514,b*.166],[0,0,b],.029,gold)
 })
 // A lead shoe on the wall, and the rainwater pipe against the column.
 g.bevel(x,3.272,-.407,.271,.671,.193,.014,slate)
 g.box(x,3.561,-.466,.364,.081,.256,iron)
 g.girder([x,3.084,-.472],[x,3.636,-1.186],.082,.081,cast,X)
 g.ring([x,3.418,-.655],X,.132,.028,.055,head,19)
 const pipe=x+.229*side
 tube(g,[[x+.35*side,3.705,post+.114],[x+.35*side,3.264,post+.114],
    [pipe,3.264,post+.114],[pipe,.277,post+.114],[pipe,.277,post+.394],
    [pipe,.073,post+.394]],.047,verde,.091,11)
 for(const h of [.471,1.642,2.756]){
   g.ring([pipe,h,post+.114],Y,.05,.014,.065,black,12)
   g.girder([x,h,.061+post],[pipe,h,post+.114],.024,.044,black,Z)
 }
 g.ring([pipe,.086,post+.394],Y,.047,.014,.046,head,12)
 g.box(pipe,.003,post+.394,.284,.027,.276,black,32)
 for(let i=-4;i<=4;i++)g.box(pipe+i*.029,.021,post+.394,.014,.009,.246,M.iron,32)
}
// A rolled rib with a folded brass edge. Its orientation follows the
// continuously changing tangent of the arch across each strip.
function chord(g,z,h,lo,hi,d,paint,side=true){
 const n=32,face=(i,dh,dz)=>{
   const x=(width+(d-.066)*.159)*(2*i/n-1)
   return [x,y(x)+h+dh,z+dz]
 }
 const a=-.5*d,b=.5*d
 for(let j=0;j<n;j++){
   const s=(dy,dz)=>face(j,dy,dz),t=(dy,dz)=>face(j+1,dy,dz)
   if(side){
     g.face(s(lo,b),t(lo,b),t(hi,b),s(hi,b),paint)
     g.face(t(lo,a),s(lo,a),s(hi,a),t(hi,a),paint)
   }
   g.face(s(lo,a),t(lo,a),t(lo,b),s(lo,b),paint)
   g.face(s(hi,b),t(hi,b),t(hi,a),s(hi,a),paint)
   if(j===0)g.face(s(lo,a),s(lo,b),s(hi,b),s(hi,a),paint)
   if(j===n-1)g.face(t(lo,b),t(lo,a),t(hi,a),t(hi,b),paint)
 }
}
function glasswork(g){
 const tint=[0xb7c9ca,0xc8dcd0,0xd5e7d5,0xd3dec8,0xbccdc9]
 const rng=pseudo(6701)
 for(let j=0;j<=4;j++){
   const z=back+(end-back)*j/4
   chord(g,z,0,-.126,.011,.066,cast)
   chord(g,z,0,-.145,-.117,.102,iron)
   if(j===4||j===0)chord(g,z,0,.003,.057,.099,verde)
   if(j===4)chord(g,z-.044,0,-.111,-.086,.027,head)
   if(j===4)break
   const next=back+(end-back)*(j+1)/4
   for(let i=0;i<16;i++){
      const a=-width+width*i/8,b=a+width/8
      const rib=i===0||i===15||i===7||i===8
      const mat=rib?tone(verde,.868+.193*rng()):colour(M.glass,tint[Math.floor(rng()*tint.length)])
      const place=()=>g.face([a,y(a)-.039,z],[b,y(b)-.039,z],
        [b,y(b)-.039,next],[a,y(a)-.039,next],mat)
      if(rib)place()
      else g.batch('leaded',place)
   }
 }
 for(let i=0;i<=16;i++){
   const x=-width+width*i/8,h=y(x)
   g.box(x,h-.043,(back+end)/2,.038,.096,back-end,cast,3)
   g.box(x,h+.013,(back+end)/2,.055,.023,back-end,verde,3)
   if(i===8){
     g.ring([x,h+.021,(back+end)*.5],Z,.079,.012,back-end+.135,verde,12,0,PI)
     for(const z of [end-.075,back+.081])g.rod([0,h+.021,z-.009],[0,h+.021,z+.015],.087,head,16,true)
   }
 }
 for(const s of pair){
   const x=s*span
   const length=back-end
   g.box(x,3.694,(back+end)*.5,.138,.194,length,iron)
   for(const h of [3.609,3.775])g.box(x,h,(back+end)*.5,.236,.046,length+.017,slate)
   for(let j=0;j<4;j++){
     const z=back+(end-back)*(j+.5)*.25
     g.girder([x,3.695,z],[s*(span-.281),y(span-.281)-.034,z],.063,.063,slate,Z)
   }
   const rim=width+.063
   g.ring([rim*s,3.733,(back+end)*.5],Z,.086,.012,length+.11,verde,16,PI,TAU)
   for(const j of pair){
     const x=(rim+j*.084)*s
     g.rod([x,3.733,back+.071],[x,3.733,end-.062],.0157,head,7,true)
   }
   for(let j=0;j<9;j++)g.ring([rim*s,3.733,back+(end-back)*j/8],Z,.098,.016,.026,slate,9,PI,TAU)
   g.rod([rim*s,3.73,end-.051],[rim*s,3.73,end-.067],.089,verde,14,true)
 }
}

// Curved drop braces carry the canopy to the shoe. The smaller scrolls
// and the arched steel rest on the deep inside flange.
function struts(g,side){
 const x=span*side
 const profile=(reach,rise,mat,dir)=>{
  const p=(s,h)=>dir?[x-side*s,h,post]:[x,h,post+s]
  const axis=dir?Z:X
  const b=[p(.097,2.729),p(.238,2.969),p(.427,3.205),p(.773,3.429),p(reach,rise)]
  g.sweep(b,.038,mat,8)
  g.girder(p(.023,2.835),p(reach,rise+.044),.048,.052,iron,axis)
  for(let [a,h,r] of [[.233,3.364,.158],[.437,3.526,.075],[.664,3.533,.057]]){
    g.ring(p(a,h),axis,r,.024,.041,cast,18)
    if(r>.1)g.rod(plus(p(a,h),axis,-.027),plus(p(a,h),axis,.028),.083,head,14,true)
  }
 }
 profile(1.184,3.624,cast,true)
 profile(1.039,3.607,cast,false)
 g.bevel(x,3.008,post,.226,.197,.236,.019,cast)
 g.box(x,2.904,post,.265,.054,.266,foot)
 g.box(x,2.741,post,.219,.127,.232,iron)
 for(let j=0;j<4;j++){
   const a=.392+j*.766,b=.965+j*.766
   const x1=safe(span-a),x2=safe(span-b)
   g.girder([x1,3.704,post],[x2,y(x2)-.073,post],.048,.062,iron,Z)
   g.rod([x1,3.68,post],[x1,y(x1)-.097,post],.019,head,7)
 }
 function safe(u){return Math.max(.006,u)*side}
}
function gable(g){
 const z=post
 const W=2*span
 g.box(0,3.665,z,W,.105,.095,slate,12)
 g.box(0,3.621,z,W+.092,.046,.168,iron,12)
 g.box(0,3.729,z,W+.062,.047,.158,cast,12)
 g.box(0,3.697,z+.058,W,.019,.027,head,12)
 for(const k of pair){
   struts(g,k)
   const x=k*span
   g.girder([.029*k,4.387,z],[x,3.833,z],.071,.071,cast,Z)
   for(let j=0;j<4;j++){
     const u=k*(.397+.755*j)
     g.rod([u,3.676,z+.042],[u,3.676,z+.078],.037,foot,12,true)
     nut(g,[u,3.676,z+.074],Z,.024,gold)
   }
 }
 g.bevel(0,4.396,z,.154,.107,.105,.008,slate)
 chord(g,z,0,-.163,.024,.126,iron)
 chord(g,z,0,-.192,-.156,.167,head)
 for(let i=0;i<2;i++){
   const dz=z+(i?-.095:.095)
   g.ring([0,4.053,dz],Z,.293,.045,.057,slate,27)
   g.ring([0,4.053,dz],Z,.311,.011,.067,gold,27)
   for(let j=0;j<6;j++){
     const t=j*PI/3
     g.rod([0,4.053,dz],[.276*cos(t),4.053+.276*sin(t),dz],.017,cast,6)
   }
 }
 g.rod([0,4.053,z-.149],[0,4.053,z+.149],.102,cast,16,true)
 for(let s of pair)nut(g,[0,4.053,z+s*.149],[0,0,s],.066,head,true)
 g.lathe([0,4.5,end],Y,[[.0,.042],[.165,.072],[.223,.091],[.251,.087],
    [.26,.058],[.377,.034],[.451,.063,gold],[.54,.0,gold]],verde,16)
}
export function packetPier(g){
 g.place([front,0,-L],()=>{
   g.batch('jetty',{sampling:.69},()=>{
     for(const s of pair)column(g,s)
     gable(g)
     glasswork(g)
     shipDoors(g)
   })
 })
}
