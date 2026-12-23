import {ventX,ventY,ventR} from './crank.js'
import {extractor} from './extraction.js'
import {M,colour,tone} from './material.js'
import {PI,TAU,X,Y,Z,add,sub,plus,radial,pseudo} from './casting.js'
import {width as W,length as L,bayLength as B,bayCount,loft} from './bounds.js'
export const eastOpen=2, westOpen=new Set([0,3,6])
const sides=[-1,1]
const cream=tone(M.keystone,1.07)
const cap=11.32
const pier=10.8

// The arch and its spandrel consist entirely of masonry. The light can
// actually pass between the bars and through every part of the opening.
function wedge(g,p,q,r,s,z,d,mat,inner=true,outer=true){
 const at=(v,h)=>[v[0],v[1],h]
 const a=at(p,z+d/2),b=at(q,z+d/2),c=at(r,z+d/2),e=at(s,z+d/2)
 const A=at(p,z-d/2),B=at(q,z-d/2),C=at(r,z-d/2),E=at(s,z-d/2)
 g.face(a,b,c,e,mat);g.face(A,E,C,B,mat)
 if(inner)g.face(A,B,b,a,mat)
 if(outer)g.face(E,e,c,C,mat)
 g.face(B,C,c,b,mat)
 g.face(A,a,e,E,mat)
}
function archPoints(x,y,r,t){
 return [x+r*Math.cos(t),y+r*Math.sin(t)]
}
function spandrel(g,x,y,r,top,mat,stepCount=24){
 for(let i=0;i<stepCount;i++){
  const a=archPoints(x,y,r,PI*i/stepCount),b=archPoints(x,y,r,PI*(i+1)/stepCount)
  const c=[b[0],top],d=[a[0],top]
  // No coincident faces inside the brickwork.
  const p=(a,z)=>[a[0],a[1],z]
  g.face(p(b,.318),p(a,.318),p(d,.318),p(c,.318),mat)
  g.face(p(a,-.318),p(b,-.318),p(c,-.318),p(d,-.318),mat)
  g.face(p(b,-.318),p(a,-.318),p(a,.318),p(b,.318),M.spall)
 }
}
function voussoirs(g,x,y,r,joints,weight=.332,sides=[-1,1]){
 g.accuracy(.65,()=>{
 const rng=pseudo(Math.floor(r*2451)+joints*73)
 for(let side of sides){
  for(let i=0;i<joints;i++){
   const key=(2*i+1===joints)
   const u=PI*i/joints+.0014,v=PI*(i+1)/joints-.0014
   const a=r-(key?.123:.013),b=r+weight+(key?.218:0)
   const p=(r,t)=>archPoints(x,y,r,t)
   const z=side*(key?.398:.348),d=key?.283:.159
   wedge(g,p(a,v),p(a,u),p(b,u),p(b,v),z,d,tone(key?cream:M.keystone,.881+.173*rng()))
  }
  g.ring([x,y,.392*side],Z,r+weight+.052,.068,.077,tone(M.stone,.764),joints*2,0,PI)
  g.ring([x,y,.37*side],Z,r-.052,.102,.172,tone(M.keystone,.938),joints*2,0,PI)
 }
 })
}
function pane(g,q,t,paint){
 const mat=colour(M.glass,paint)
 const [x0,x1,y0,y1]=q
 g.face([x0,y0,t],[x1,y0,t],[x1,y1,t],[x0,y1,t],mat)
}
// Industrial sashes sit on iron pivots. The middle leaf of alternate
// windows leans outward so its reflection and shadow are independent.
function fan(g,x,y,r,base,seed,above=0){
 const rng=pseudo(seed*296)
 const bottom=base+above,depth=.067,h=y-bottom
 const patina=tone(M.green,.83)
 const rails=9
 const dx=2*r/rails
 const panels=Math.max(2,Math.round(h/.734))
 const dy=h/panels
 const glass=[0xc0cabe,0xe7d3a9,0xb6c7c4,0xe0e0cc,0xadc6be,0xd6d4bd,0xbec8b5]
 const sample=()=>glass[(rng()*glass.length)|0]
 g.batch('leaded',{transparent:true,glass:true},()=>{
  g.accuracy(.1,()=>{
   for(let j=0;j<panels;j++){
     for(let i=0;i<rails;i++){
      if(i>=3&&i<6&&j>=1&&j<=2&&panels>3)continue
      const a=x-r+i*dx,l=bottom+dy*j
      pane(g,[a,a+dx,l,l+dy],depth,sample())
     }
   }
   for(let i=0;i<30;i++){
    const a=archPoints(x,y,r,PI*i/30),b=archPoints(x,y,r,PI*(i+1)/30)
    g.face([x,y,depth],[...a,depth],[...b,depth],[x,y,depth],colour(M.glass,i%5===0?0xe5cd92:0xd1d7ce))
   }
  })
 })
 g.batch('sashes',{lowLight:true},()=>{
  g.ring([x,y,depth],Z,r-.086,.176,.198,patina,32,0,PI)
  g.ring([x,y,depth],Z,r-.368,.044,.061,M.bronze,28,0,PI)
  g.ring([x,y,depth],Z,r*.255,.063,.106,patina,18,0,PI)
  const hub=[x,y,depth]
  for(let i=1;i<12;i++){
    const t=PI*i/12
    const p=k=>[x+k*Math.cos(t),y+k*Math.sin(t),depth]
    g.girder(p(.104),p(r-.132),i%3?.081:.092,i%3?.036:.067,patina,Z)
    if(i%3===0)g.rod(p(.11),p(.23),.066,M.brass,10)
  }
  g.rod(plus(hub,Z,-.168),plus(hub,Z,.122),.165,M.bronze,16,true)
  if(h<=.001)return
  g.box(x,y,depth,2*r,.142,.178,patina,12)
  g.box(x,bottom+.05,depth,2*r,.10,.144,patina,12)
  for(let i=0;i<=rails;i++){
    const a=x-r+i*dx
    const w=i%3?.039:.097
    if((i===4||i===5)&&panels>3){
     g.box(a,bottom+.5*dy,depth,w,dy,.074,patina,48)
     g.box(a,bottom+.5*(h+3*dy),depth,w,h-3*dy,.074,patina,48)
    }else g.box(a,bottom+h*.5,depth,w,h,i%3?.074:.153,patina,48)
  }
  for(let i=1;i<panels;i++){
    const v=bottom+i*dy
    if(i===2&&panels>3){
     for(let s of sides)g.box(x+s*dx*3,v,depth,dx*3,.042,.087,patina,12)
    }else g.box(x,v,depth,r*2,i===1||i===3?.079:.044,.094,patina,12)
  }
  if(panels>3){
   const tilt=seed%3===0?.386:seed%3===1?.157:.019
   g.pitch([x,bottom+3*dy,depth],-tilt,()=>{
    for(let i=-1.5;i<=1.5;i++)g.box(dx*i,-dy,0,.047,2*dy,.061,patina,48)
    for(let i=0;i<3;i++)g.box(0,-dy*i,0,dx*3,.058,.07,patina,12)
    g.batch('leaded',()=>{
     for(let i=0;i<3;i++)for(let j=0;j<2;j++)
       pane(g,[dx*(i-1.5),dx*(i-.5),-(j+1)*dy,-j*dy],0,sample())
    })
   })
  }
 })
}
export function sideWindow(g,i,east){
 const r=east?2.54:2.28, spring=east?7.75:8.13
 const ground=east?1.944:5.47,mat=M.masonry
 const sf=east&&i===eastOpen
 const wf=!east&&westOpen.has(i)
 const landing=!east&&(i===1||i===5)
 const open=sf||wf
 const doorWidth=sf?3.41:3.19,doorHeight=sf?3.94:3.29
 const sill=landing?7.247:sf?4.279:ground
 const leg=B*.5-r
 for(const t of sides)g.box(t*(r+leg/2),(cap-.118)*.5,0,leg,cap+.118,.636,mat,t>0?4:8)
 if(landing){
  const h=6.954,w=1.123
  g.box(0,(loft-.112)*.5,0,2*r,loft-.112,.636,mat,12)
  g.box(0,(sill+h)*.5,0,2*r,sill-h,.636,mat,12)
  const rise=h-loft+.112
  for(let s of sides){
    g.box(s*(r+w)/2,h-rise*.5,0,r-w,rise,.636,mat,s>0?4:8)
    g.box(s*(w+.045),(loft+h)*.5,0,.144,h-loft,.787,M.coal,48)
    for(let t of sides){
      g.bevel(s*(w+.096),(loft+h)*.5,t*.383,.194,h-loft,.113,.013,M.green,48)
      g.box(s*(w+.082),loft+.219,t*.394,.256,.438,.138,M.zinc,48)
    }
  }
  g.box(0,h+.043,0,2*w+.488,.165,.842,M.green)
  g.box(0,loft-.071,0,2*r,.154,.679,M.stone,12)
  for(let z of [-.25,-.196,.196,.25])
    g.box(0,loft+.008,z,w*2,.006,.036,M.bronze)
 }else if(!open){
  g.box(0,sill*.5,0,r*2,sill,.636,mat,12)
 }else{
  const ret=r-doorWidth*.5
  g.box(0,(sill+doorHeight)/2,0,2*r,sill-doorHeight,.636,mat,12)
  for(const t of sides){
   g.box(t*(r-ret*.5),doorHeight*.5,0,ret,doorHeight,.636,mat,t>0?4:8)
   g.box(t*(doorWidth*.5+.078),doorHeight*.5,0,.214,doorHeight,.79,M.iron,48)
   g.box(t*(doorWidth*.5+.119),doorHeight*.5,-.424,.312,doorHeight,.129,M.stone,48)
  }
  g.box(0,doorHeight+.074,0,doorWidth+.689,.192,.884,M.keystone,12)
 }
 spandrel(g,0,spring,r,cap,mat)
 for(let t of sides){
  for(let s of sides){
   g.box(t*(r+.102),(spring+sill)*.5,s*.338,.197,spring-sill,.159,M.keystone,48)
   g.box(t*(r+.108),spring-.006,s*.368,.411,.181,.227,cream,0)
   g.box(t*(r+.102),sill+.098,s*.342,.304,.217,.211,M.keystone)
  }
  g.box(t*(r-.064),(spring+sill)*.5,0,.131,spring-sill,.687,M.stone,48)
 }
 g.bevel(0,sill-.035,0,2*r+.576,.183,1.141,.026,cream)
 g.box(0,sill-.174,0,2*r+.269,.128,.951,M.stone)
 voussoirs(g,0,spring,r,21)
 fan(g,0,spring,r-.113,sill+.019,i+(east?1:21))
 // The recessed plinth and glazed dado continue into the next bay.
 for(let t of sides){
  const w=open?(B-doorWidth)*.5:B
  const x=open?t*(B-w)*.5:0
  g.box(x,.487,-.352,w,.974,.104,M.tileDark,12)
  g.box(x,1.008,-.374,w,.082,.142,M.keystone,12)
  g.box(x,1.123,-.342,w,.113,.079,M.sea,12)
  g.box(x,.092,-.416,w,.184,.125,M.coal,12)
  g.box(x,.701,.373,w,1.41,.16,M.stone,12)
  g.box(x,1.425,.394,w,.116,.207,M.keystone,12)
  if(!open)break
 }
}
function pierStack(g,external){
 const s=external?1:-1
 const mat=external?M.spall:M.masonry
 g.box(0,5.646,s*.443,.972,11.306,.652,mat,48)
 const bands=[
  [.0,.278,1.504,.563,M.keystone],[.27,1.28,1.291,.523,M.stone],
  [1.277,1.37,1.392,.568,M.keystone],[1.374,1.463,1.26,.511,M.keystone],
  [7.481,7.571,1.079,.408,M.keystone],[7.57,7.839,1.164,.446,M.stone],
  [7.832,7.94,1.253,.478,M.keystone],[10.253,10.367,1.087,.451,M.keystone],
  [10.35,10.792,1.206,.482,M.stone],[10.782,10.911,1.421,.617,M.keystone],
  [10.903,11.218,1.135,.495,M.iron]]
 for(const [a,b,w,d,k] of bands)g.box(0,(a+b)/2,s*(.412+d*.5),w,b-a,d,k,external?2:1)
 for(let dir of sides){
  g.box(dir*.403,4.504,s*.764,.108,5.97,.104,M.spall,48)
 }
}
function side(g,east){
 const sign=east?1:-1
 for(let i=0;i<bayCount;i++){
   const z=(i-3)*B
   g.yaw([W*sign,0,z],sign*PI*.5,()=>sideWindow(g,i,east))
 }
 g.batch('piers',()=>{
  for(let i=0;i<=bayCount;i++){
   g.yaw([W*sign,0,(i-3.5)*B],sign*PI*.5,()=>{
     pierStack(g,false);pierStack(g,true)
   })
  }
  g.box((W+.318)*sign,10.887,0,.316,.177,L*2,M.keystone,3)
  g.box((W+.384)*sign,11.23,0,.638,.226,L*2+.686,M.keystone,3)
  g.box((W-.417)*sign,11.156,0,.273,.355,L*2,M.green,3)
 })
}
// Wheel window above the old waterside gates. The sun aligns through
// this opening at local noon. Concentric lead and brass work picks
// out the twenty-four survey hours of the station.
function wheel(g){
 const center=8.22,r=4.015
 for(let j=0;j<2;j++){
  g.roll([0,center,0],j*PI,()=>{
   const top=j===0?5.216:4.459
   spandrel(g,0,0,r,top,M.masonry,48)
   voussoirs(g,0,0,r,29,.406)
  })
 }
 g.batch('sashes',()=>{
  const centerPt=[0,center,0], point=(t,r,z=0)=>[Math.cos(t)*r,center+Math.sin(t)*r,z]
  const rings=[
   [3.927,.18,.28,M.green,96],[3.696,.066,.102,M.brass,72],
   [3.081,.11,.172,M.green,72],[2.904,.036,.184,M.brass,72],
   [2.025,.086,.087,M.green,64],[1.308,.111,.212,M.green,48],
   [1.188,.074,.156,M.brass,48],[.311,.123,.228,M.bronze,36]]
  for(let [radius,thick,depth,mat,n] of rings)g.ring(centerPt,Z,radius,thick,depth,mat,n)
  for(let i=0;i<24;i++){
    const t=TAU*i/24,dt=TAU/24
    const brass=i%6===0
    g.girder(point(t,.24),point(t,3.944),.16,i%3===0?.128:.067,M.green,Z)
    g.girder(point(t,3.093,-.124),point(t,3.78,-.124),.054,brass?.128:.074,brass?M.brass:M.bronze,Z)
    g.girder(point(t+.5*dt,2.033),point(t+.5*dt,3.05),.07,.043,M.bronze,Z)
    for(const s of [0,1])g.girder(point(t+s*dt,2.041),point(t+.5*dt,1.277),.042,.031,M.bronze,Z)
    const medallion=point(t+.5*dt,3.386)
    g.ring(medallion,Z,.215,.047,.103,M.bronze,16)
    if(i%2===0)g.rod(plus(medallion,Z,-.097),plus(medallion,Z,.051),.121,M.brass,12,true)
    g.batch('leaded',()=>{
     for(let j=0;j<4;j++){
       const inner=[.196,1.298,2.014,3.045][j],outer=[1.3,2.02,3.062,4.065][j]
       const mat=colour(M.glass,j===3?i%2===0?0x387975:0xc58230:j===0?0xf2cf77:0xddded0)
       g.face(point(t,inner),point(t,outer),point(t+dt,outer),point(t+dt,inner),mat)
     }
    })
  }
  g.lathe(centerPt,Z,[[-.367,0],[-.332,.213],[-.15,.329],[.15,.329],[.312,.17],[.312,0]],M.brass,32)
 })
}
function gable(g,water){
 const x=water?-4.73:4.73,w=water?3.87:6.512,h=water?3.35:4.728
 const r=4.015
 function span(x1,x2,base,top,mat=M.masonry,skip=0){
  if(x2>x1+.004)g.box((x1+x2)/2,(base+top)*.5,0,x2-x1,top-base,.636,mat,skip)
 }
 const a=x-w*.5,b=x+w*.5
 if(water){
  span(-W,a,0,h,M.masonry,16);span(b,W,0,h,M.masonry,16)
  span(-W,W,h,3.761)
  // Both ventilators are cut through the full wall. Air and sunlight
  // have a continuous path through the blades and the safety cage.
  for(const side of sides){
    const u=side*ventX
    span(side>0?r:-W,u-ventR,3.761,11.32)
    span(u+ventR,side>0?W:-r,3.761,11.32)
    for(const half of sides){
      const top=half===1?11.32-ventY:ventY-3.761
      g.roll([u,ventY,0],half===1?0:PI,()=>{
        spandrel(g,0,0,ventR,top,M.masonry,32)
        voussoirs(g,0,0,ventR,13,.24)
      })
    }
  }
  wheel(g)
 }else{
  span(-W,a,0,h,M.masonry,16);span(b,W,0,h,M.masonry,16)
  span(-W,W,h,cap)
  // High intake louvres are a mix of painted boards and blackened steel.
  for(let i=0;i<3;i++){
   const c=(i-1)*4.13
   for(let s of sides){
    g.box(c,8.183,.346*s,3.16,3.239,.14,M.soot)
    g.box(c,6.532,.421*s,3.567,.143,.337,M.stone)
    for(let k=0;k<18;k++)g.pitch([c,6.779+k*.176,.426*s],.326*s,()=>g.box(0,0,0,3.071,.097,.182,M.bridge,12))
    for(let t of sides)g.box(c+1.54*t,8.193,.421*s,.19,3.364,.23,M.green)
   }
  }
 }
 // The gable goes up to a ridge monitor above the main roof.
 const knee=3.68
 const shoulder=u=>11.32+(W-u)*.425
 for(let sign of sides){
  const begin=water?r:0
  const end=water?r:knee
  if(!water)span(sign>0?0:-knee,sign>0?knee:0,11.32,shoulder(knee))
  else span(sign>0?0:-r,sign>0?r:0,13.436,shoulder(r))
  const t=end
  const a=[t,11.32],b=[W,11.32],c=[W,11.321],d=[t,shoulder(t)]
  if(sign>0)wedge(g,a,b,c,d,0,.636,M.masonry)
  else wedge(g,[-W,11.32],[-t,11.32],[-t,d[1]],[-W,11.321],0,.636,M.masonry)
 }
 for(let t of sides){
  const edge=x+w*t*.5
  g.box(edge+.195*t,h*.5,0,.423,h,.93,M.stone)
  g.box(edge+.149*t,h*.5,-.521,.251,h,.351,M.coal)
  g.box(edge+.16*t,.381,-.447,.611,.752,.449,M.keystone)
  g.box(x,h+.1,t*.314,w+.861,.297,.581,M.stone)
 }
}
export function walls(g){
 g.batch('masonry',()=>{
   side(g,true);side(g,false)
   g.yaw([0,0,-L],PI,()=>gable(g,true))
   g.place([0,0,L],()=>gable(g,false))
   g.batch('turbines',{sampling:.56},()=>{
     for(const s of sides)g.place([s*ventX,ventY,-L],()=>extractor(g,s))
   })
 })
}
