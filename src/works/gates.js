import {M,colour,tone} from './material.js'
import {Y,Z,PI,TAU} from './casting.js'
import {panel} from './indicators.js'
import {nut} from './fittings.js'
import {openWings,lightPosts,gateZ,roadPiers,sidePiers,wallEnds} from './gateplan.js'

const black=colour(M.coal,0x1d2927)
const green=colour(M.green,0x25463e)
const gild=tone(M.brass,.821)
const edge=tone(M.keystone,1.097)
const lampGlass=colour(M.globe,0xfcd493)
const both=[-1,1]

// A course of headers beneath the band, narrower stretchers above.
// A cast foot keeps the lamp and its electrical connection off wet stone.
function pier(g,x,grand){
 const size=grand?.904:.586
 const end=grand?2.494:1.75
 const band=end-.422
 g.place([x,0,gateZ],()=>{
    const square=(b,t,w,material,r=.01)=>g.bevel(0,(b+t)/2,0,size+w,t-b,size+w,r,material,32)
    square(-.031,.164,.219,M.stone,.022)
    square(.164,.433,.133,edge,.024)
    square(.432,.532,.168,M.keystone,.021)
    square(.531,band-.072,-.008,M.spall)
    square(band-.072,band,.097,M.keystone)
    square(band,end,.013,M.masonry)
    square(end,end+.062,.089,M.stone)
    square(end+.062,end+.198,.201,edge,.023)
    square(end+.198,end+.217,.124,M.zinc,.009)
    square(end+.217,end+.289,-.043,M.keystone,.017)
    if(!grand){
      g.lathe([0,end+.288,0],Y,[[0,.156],[.058,.156],[.078,.092],[.117,.091],[.163,.131],
        [.253,.14],[.312,.109],[.364,.062],[.374,0]],M.keystone,14)
      return
    }
    // Perforated vent collar, drainage bevel and ornaments in aged copper.
    for(const side of both){
       g.yaw([0,1.396,side*.447],side>0?0:PI,()=>{
         g.bevel(0,0,.023,.52,.836,.054,.013,M.stone,2)
         g.bevel(0,0,.067,.438,.736,.043,.011,M.verdigris,2)
         g.ring([0,.024,.09],Z,.168,.016,.031,gild,40)
         // Cast water drop and twin ripples.
         const outline=[[0,.171],[.081,.056],[.089,.002],[.074,-.043],[.052,-.067],[0,-.082]]
         for(let i=0;i<outline.length-1;i++)for(let s of both){
           const p=(k,z)=>[s*outline[k][0],outline[k][1],z]
           g.face([0,outline[i][1],.126],p(i,.103),p(i+1,.103),[0,outline[i+1][1],i===outline.length-2?.103:.126],gild)
           g.face(p(i,.103),p(i,.086),p(i+1,.086),p(i+1,.103),M.bronze)
         }
         for(let y of [-.188,-.25]){
           const wave=[]
           for(let j=0;j<=16;j++)wave.push([j*.022-.176,y+.016*Math.sin(j*.707),.09])
           g.sweep(wave,.011,gild,5)
         }
         for(let s of both)for(let a of both)nut(g,[s*.17,a*.319,.087],Z,.014,gild)
       })
    }
 })
}
function beacon(g,p){
 g.place(p,()=>{
   g.lathe([0,0,0],Y,[[-.365,.226],[-.331,.226],[-.314,.184],[-.266,.109],[-.258,.146],[-.209,.139],
      [-.181,.192],[-.149,.201],[-.133,.186,gild],[-.112,.151]],green,16)
   g.lathe([0,0,0],Y,[[-.143,0],[-.143,.14],[-.107,.173],[.071,.191],[.152,.168],[.161,0]],lampGlass,24)
   for(let i=0;i<8;i++){
     const a=TAU*i/8
     g.yaw([0,0,0],a,()=>{
       g.girder([0,-.123,.177],[0,.153,.203],.024,.039,black,[1,0,0])
     })
   }
   g.lathe([0,0,0],Y,[[.128,.156],[.127,.254],[.149,.263],[.158,.262],[.176,.193],
    [.231,.126],[.246,.077],[.268,.078],[.271,.048,gild],[.294,.049,gild],
    [.318,.072,black],[.347,.074],[.385,.029],[.413,.013],[.434,0]],green,20)
 })
}
function spear(g,x,h,l,inset=.0,ornate=false){
 g.box(x,(h+l)*.5,inset,.026,h-l,.027,black,48)
 // A four-sided forged blade catches a different light to the rail.
 const w=ornate?.067:.046,k=ornate?.219:.141
 const tip=[x,h+k,inset],foot=[x,h-.01,inset]
 const profile=[[w,0],[0,.019],[-w,0],[0,-.019],[w,0]].map(([a,b])=>[x+a,h+k*.307,inset+b])
 for(let i=0;i<4;i++){
   g.face(tip,profile[i],profile[i+1],tip,ornate?gild:green)
   g.face(foot,profile[i+1],profile[i],foot,black)
 }
 g.box(x,h-.01,inset,.052,.027,.04,ornate?gild:green)
}
function run(g,a,b){
 const bottom=.578,top=1.591,w=b-a,x=(a+b)/2
 g.box(x,.222,gateZ,w,.481,.34,M.spall,32)
 const n=Math.ceil(w/1.193)
 for(let i=0;i<n;i++)g.bevel(a+(i+.5)*w/n,.517,gateZ,w/n-.003,.119,.449,.019,M.keystone,32)
 for(let h of [bottom+.113,top-.284,top-.073])g.box(x,h,gateZ,w,.043,.061,green,12)
 const count=Math.ceil(w/.17)
 for(let j=1;j<count;j++){
   const u=a+j*w/count
   if(j%13)spear(g,u,top,bottom+.061,gateZ,j%5===0)
   else{
     g.box(u,(bottom+top)*.5,gateZ,.097,top-bottom,.109,black,32)
     g.box(u,bottom+.029,gateZ,.169,.066,.198,M.iron,32)
     g.lathe([u,top,gateZ],Y,[[0,.082],[.041,.082],[.046,.042],[.091,.042],[.146,.066],
       [.224,.026],[.264,0]],green,7)
   }
 }
}
// Two fully folded sections. Transverse stiffener and drop pin face
// into the yard so the hinge clears the gate pier as it rotates.
function wing(g,{x,z,span:w,angle,side}){
 if(side<0)for(let i of [.514,1.773]){
    const u=roadPiers[0]+.286,v=gateZ-.462
    g.box(u,i,v,.233,.274,.063,M.iron)
    g.girder([u,i,v],[x,i,z],.112,.153,black,Y)
    for(const s of both)nut(g,[u+s*.077,i-s*.081,v-.043],[0,0,-1],.027,black)
 }
 g.yaw([x,0,z],angle,()=>{
   const lip=u=>2.096+.132*(.5+.5*Math.cos(u*TAU/w))
   for(let u of [0,w]){
      g.box(u,1.224,0,.098,2.204,.115,green)
      for(let t of [.202,2.133]){
        g.box(u,t,0,.151,.124,.16,green)
        g.box(u,t+.058,0,.163,.023,.173,gild)
      }
   }
   for(let h of [.23,.607,1.864])g.box(w*.5,h,0,w,.061,.084,green,12)
   const bars=28,dx=w/bars
   for(let i=1;i<bars;i++){
     const u=i*dx
     spear(g,u,lip(u)+.061,.26,0,i%7===0)
     g.box(u,.421,0,dx-.007,.323,.043,tone(green,i%2?.877:1.031),48)
     if(i%2===0)for(let t of both)nut(g,[u,.422,t*.019],[0,0,t],.018,gild)
   }
   for(let i=0;i<bars;i++){
     // Shared mitres, including the narrow edge facing the approach.
     const q=(j,h,t)=>[j*dx,lip(j*dx)+.026*h,.04*t]
     for(let s of both){
       g.face(q(i,-1,s),q(i,1,s),q(i+1,1,s),q(i+1,-1,s),green)
       g.face(q(i,s,-1),q(i,s,1),q(i+1,s,1),q(i+1,s,-1),green)
     }
   }
   g.girder([.044,.617,-side*.051],[w-.044,1.863,-side*.051],.039,.082,green,Z)
   for(let i of [.514,1.773]){
     g.rod([0,i-.13,0],[0,i+.139,0],.099,M.bronze,10,true)
     g.rod([0,i-.023,0],[0,i+.032,0],.116,black,12)
     if(side>0){
       g.girder([0,i,0],[-.303,i,side*.289],.112,.153,black,Y)
       g.box(-.32,i,side*.26,.052,.269,.304,M.iron)
     }
     g.box(.289,i,side*.064,.684,.068,.043,M.bronze)
     for(let a of [.087,.273,.511])nut(g,[a,i,side*.08],[0,0,side],.019,black)
   }
   g.rod([w,.017,side*.116],[w,.961,side*.116],.028,M.zinc,9,true)
   for(let i of [.211,.579,.834]){
      g.box(w,i,side*.084,.117,.044,.129,black)
   }
   g.rod([w,.931,side*.116],[w-.206,.931,side*.116],.024,M.rubber,10,true)
   g.box(w,0,side*.116,.211,.038,.208,M.zinc)
   if(side>0)panel(g,[w-.946,1.368,.024],'warning',.74,M.iron)
 })
}
export function lodge(g){
 g.batch('entrance',{sampling:.591},()=>{
   for(let x of roadPiers)pier(g,x,true)
   for(let x of sidePiers)pier(g,x,false)
   for(let p of lightPosts)beacon(g,p)
   for(let w of openWings)wing(g,w)
 })
 g.batch('screen',{sampling:.445,lowLight:true},()=>{
   run(g,wallEnds[0],sidePiers[0]-.261)
   run(g,sidePiers[1]+.261,roadPiers[0]-.446)
   run(g,roadPiers[1]+.446,wallEnds[1])
   for(let x of wallEnds)g.bevel(x,.846,gateZ,.216,1.823,.251,.023,green)
 })
}
