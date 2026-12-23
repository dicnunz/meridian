import {M,colour,tone} from './material.js'
import {PI,TAU,X,Y,Z,add,plus,radial} from './casting.js'
import {handwheel,closedSet} from './admission.js'
import {nut,tube} from './fittings.js'
import {bearings,length as L,width as W} from './bounds.js'
import {legend,plateUV,stamp} from './legend.js'
const pair=[-1,1]
const bronze=tone(M.bronze,.873)
const nameBlue=colour(M.enamel,0x153837)
const oldBlack=colour(M.enamel,0x222223)
export function panel(g,p,name,width,backing=M.bronze,bolts=true,hole=.036){
  const rect=legend[name],h=width*rect[3]/rect[2]
  const esp=Math.min(.059,.018+.009*width)
  const rim=Math.min(.017,.003+.002*width)
  const pt=plus(p,Z,esp)
  g.bevel(p[0],p[1],p[2]+esp*.5,width+2*rim,h+2*rim,esp,rim,backing,1)
  stamp(g,pt,[width,0,0],[0,h,0],name)
  if(bolts){
    const r=Math.min(.022,h*.034)
    for(let i of pair)for(let k of pair)nut(g,add(pt,[i*width*(.5-hole),k*h*.358,-.133*r]),Z,r,M.brass)
  }
}
function dialFace(g,r,z,name,steps){
 // Polar face laid on an unbroken axis. Use the same radial segments
 // as the covering ring to avoid tiny gaps in a grazing view.
 const [[left,bottom],,[right,top]]=plateUV(name,.5)
 const u=(right+left)*.5,v=(bottom+top)*.5,w=right-u,h=top-v
 const hub=[0,0,z],origin=[u,v]
 const at=t=>[Math.cos(t)*r,Math.sin(t)*r,z]
 const uv=t=>[u+w*Math.cos(t),v+h*Math.sin(t)]
 for(let i=0;i<steps;i++){
   const a=i*TAU/steps,b=(i+1)*TAU/steps
   g.face(hub,at(a),at(b),hub,M.chart,null,[origin,uv(a),uv(b),origin])
 }
}
export function gauge(g,x,y,z,r,index,metal=M.brass){
 const clock=index===4
 const n=clock?64:40
 const k=clock?.58:1
 g.place([x,y,z],()=>{
   const form=[[0,0],[0,1.082],[.087,1.082],[.108,.97],[.441,.971],[.457,1.037,metal],
      [.619,1.038,metal],[.697,.976,metal],[.7,.887,metal],[.596,.875,M.soot]]
   g.lathe([0,0,0],Z,form.map(([z,u,f])=>[z*r*k,u*r,f]),oldBlack,n)
   dialFace(g,r*.886,.598*r*k,clock?'clock':'dial'+index,n)
   if(clock)g.ring([0,0,.347*r],Z,.998*r,.017*r,.089*r,M.brass,n)
   g.rod([0,0,.592*r*k],[0,0,.724*r*k],r*(clock?.026:.048),M.brass,10,true)
   if(!clock){
     g.rod([0,-r*.97,r*.264],[0,-r*1.202,r*.264],.033,metal,6,true)
   }
 })
}
function isolator(g,n,x,b){
 const y=handwheel.y,z=handwheel.z
 const c=[x,y,z]
 const old=colour(M.iron,0x454d4a)
 // Steam cock in the lower manifold. The rear nut backs onto the
 // brass stem and clears the much larger copper outlet beneath it.
 g.lathe(c,Z,[[b-z,.053],[-.239,.056],[-.201,.072],[-.176,.061],
   [-.163,.087],[-.147,.092],[-.139,.092],[-.126,.058],[-.117,.054]],M.bronze,20)
 g.lathe(c,Z,[[-.118,.052],[-.087,.052],[-.079,.048],[-.079,.026]],M.brass,6)
 g.rod([x,y,z-.084],[x,y,z-.026],.024,M.steel,14)
 if(n===closedSet){
   g.lathe(c,Z,[[-.068,.071],[-.043,.071],[-.032,.063],[-.032,0]],old,6)
   nut(g,[x,y,z-.032],Z,.034,M.brass,true)
   return
 }
 const metal=n===1?colour(M.flywheel,0x97301d):n===3?colour(M.flywheel,0xb12c1e):M.flywheel
 g.batch('isolators',{animated:true},()=>{
   g.place(c,()=>{
      const r=handwheel.r
      const p=[0,0,0]
      // The bronze thrust washer bears on the boss. A broken witness
      // stripe and the flatted stem make even a small movement readable.
      g.lathe(p,Z,[[-.047,.027],[-.037,.042],[-.032,.044],[-.027,.044],
        [.012,.044],[.018,.042],[.022,.038],[.023,.0365],[.023,.033],
        [.021,.032],[.021,.028],[.024,.027,bronze],[.024,0]],metal,28)
      g.lathe(p,Z,[[.023,.026],[.026,.028],[.027,.026],[.027,.016]],bronze,26)
      g.lathe(p,Z,[[.0268,.018],[.029,.022],[.039,.022],[.041,.0188],
        [.041,.011],[.04,.01]],M.brass,6,Y)
      g.lathe(p,Z,[[.034,.011],[.041,.011],[.043,.0095],[.043,0]],old,14)
      g.box(.0,.0,.043,.012,.0024,.0004,M.coal,32)
      g.torus(p,Z,r,.0146,metal,72,13)
      for(let i=0;i<5;i++){
         const a=i*TAU/5
         const q=(radius,t,z)=>[radius*Math.cos(a+t),radius*Math.sin(a+t),z]
         g.sweep([q(.032,0,-.012),q(.044,-.061,-.011),q(.054,-.096,-.01),
           q(.081,-.11,-.008),q(.109,-.078,-.004),q(.119,-.053,-.001),q(r,0,0)],
           [.019,.016,.012,.009,.01,.011,.014],metal,12)
         // Rounded casting at each spoke. Leave the top of the boss
         // proud of the torus so no crescent cuts through the end face.
         g.lathe(q(r,0,0),Z,[[-.016,0],[-.016,.012],[-.014,.0156],
            [-.009,.0164],[.01,.0169],[.015,.0158],[.017,.0135],[.018,0]],metal,14)
      }
      // One polished grip and a worn enamel witness.
      const grip=[r,0,0]
      g.lathe(grip,Z,[[.013,.015],[.019,.019],[.022,.019],[.024,.012],
        [.03,.012],[.032,.016,bronze],[.034,.018],[.037,.018],
        [.041,.017],[.062,.0174],[.077,.0183],[.079,.0183,M.brass],
        [.081,.0184],[.083,.0184],[.086,.0177],[.088,.015],[.089,.012,bronze],
        [.089,.011],[.087,.01,old],[.087,.007],[.089,.006,M.brass],[.089,0]],M.steel,20)
      for(let i=0;i<3;i++)g.ring([r,0,.059+i*.003],Z,.0176+.00013*i,.00055,.0011,
        i===0?bronze:old,18,0,TAU)
      g.torus(p,Z,r,.0151,M.ivory,4,13,PI-.059,PI+.041)
      g.torus(p,Z,r,.0152,M.ivory,2,13,PI+.062,PI+.076)
   })
 })
}
function bank(g,n){
 const x=-2.624,y=1.706,z=3.047
 const livery=[M.green,colour(M.green,0x284c58),colour(M.green,0x485244),M.green][n]
 const side=tone(livery,.711)
 for(let s of pair){
   g.box(x+s*.804,1.269,z-.086,.077,1.291,.078,M.iron)
   g.box(x+s*.804,.694,z-.085,.185,.143,.216,side)
   g.box(x+s*.804,1.154,z-.085,.114,.11,.124,M.bronze)
   g.girder([x+s*.804,1.231,z-.12],[x+s*.804,.669,z-.519],.044,.038,side,X)
 }
 g.bevel(x,y+.151,z-.061,1.982,1.258,.232,.041,livery)
 g.bevel(x,y+.123,z+.079,1.874,.99,.068,.022,side)
 g.box(x,y+.784,z,2.074,.042,.488,side)
 g.box(x,y+.763,z+.234,2.077,.055,.032,M.brass)
 for(let i=0;i<4;i++){
    const a=x+(i-1.5)*.439
    const r=(i===1||i===2)?.183:.164
    const t=z+.118
    gauge(g,a,y+.232,t,r,i,i===3?M.steel:M.brass)
    const b=y+.232-r*1.196,c=t+.264*r
    const depth=i&1?-.112:-.034
    tube(g,[[a,b,c],[a,b-.092,c],[a,b-.092,z+depth],[a,.814,z+depth],[a,.799,2.199]],
      .016,M.copper,.041,8,3)
    g.rod([a,b-.062,c],[a,b-.034,c],.028,M.bronze,6)
    if(i===(n+1)%4)isolator(g,n,a,z+depth)
    else{
       g.rod([a,1.088,z+depth],[a,1.193,z+depth],.034,M.brass,10,true)
       g.rod([a,1.141,z+depth],[a,1.141,z+.261],.022,M.copper,9)
       g.lathe([a,1.141,z+.225],Z,[[.006,.031],[.028,.055],[.057,.051],[.059,.03,M.brass],[.067,0]],M.coal,10)
    }
 }
 panel(g,[x,y-.16,z+.118],'tag',.391,M.brass,false)
 for(let s of pair)for(let v of pair)nut(g,[x+s*.887,y+.144+v*.421,z+.113],Z,.022,M.zinc)
 // The name plate is fitted to the centre pair of balusters, away
 // from the path of the flywheel. A struck pump is isolated at source.
 g.yaw([-.937,8.02,0],PI*.5,()=>{
  for(let s of pair)g.box(s*.769,0,.028,.064,1.002,.056,M.iron)
  panel(g,[0,0,.038],'pump'+(n+1),2.204,M.iron)
 })
 if(n===2){
   g.roll([x-.242,y-.141,3.381],-.086,()=>{
     panel(g,[0,0,0],'closed',1.013,M.coal,false)
     for(let s of pair)g.rod([s*.392,.126,0],[s*.461,.927,-.226],.005,M.copper,5)
   })
 }else if(n===3){
    panel(g,[-5.893,.25,3.462],'warning',.545,M.iron,false)
 }
}
export function typography(g){
 g.batch('instruments',{sampling:.694},()=>{
   for(let i=0;i<4;i++)g.place([0,0,bearings[i]],()=>bank(g,i))
 })
 g.batch('enamel',()=>{
   // Civic lettering outside the loading entrance.
   panel(g,[4.73,5.737,L+.317],'header',6.847,nameBlue,true,.024)
   panel(g,[-3.677,2.978,L+.317],'name',2.878,M.bronze)
   panel(g,[-2.756,2.077,-L+.314],'seal',4.336,bronze,true,.027)
   panel(g,[4.73,3.522,-L+.697],'exit',.696,M.green,false)
   g.yaw([0,0,L-.314],PI,()=>{
     gauge(g,2.298,4.871,0,1.076,4,bronze)
     panel(g,[-4.73,5.641,0],'historic',4.172,M.iron)
   })
   for(let z of [0,21.6])g.yaw([-W+.317,z?3.996:3.747,z],PI*.5,
     ()=>panel(g,[0,0,0],z?'office':'workshop',z?1.67:1.777,M.iron))
   g.yaw([W-.324,2.164,-9.824],-PI*.5,()=>{
    panel(g,[0,0,0],'outfall',1.033,M.iron,false)
   })
 })
}
