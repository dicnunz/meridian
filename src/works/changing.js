// Drip-drying canvas, the welder's cable and the low return by the
// west door. Local X is along the peg rail. +Z points into the shop.
import {M,tone,colour} from './material.js'
import {PI,TAU,X,Y,Z,add,plus,mul,norm,cross,sub,blend,radial} from './casting.js'
import {nut,tube} from './fittings.js'
import {radiator} from './heating.js'
const both=[-1,1]
const pecan=colour(M.teak,0x734126)
const lead=colour(M.zinc,0x3c3932)
const gilding=colour(M.bronze,0x966935)
const stripe=colour(M.twill,0xb4894c)
const canvas=colour(M.twill,0xb37332)
const selvage=colour(M.twill,0x6e381a)
const flex=colour(M.rubber,0x262222)
const lacquer=colour(M.flywheel,0x75311e)
const center=[-17.402,0,-2.158]
const ease=t=>t<0?0:t>1?1:t*t*(3-2*t)
const width=t=>.148+.136*ease((t-.054)/.317)+.038*t
// Hang the patch pocket on the SAME warp and taper as the body.
// All its corners and the turned lower hem follow the larger folds.
export function apron(u,t){
 const amplitude=.017+.018*t+.013*Math.sin(PI*t)
 const wrinkle=u*(3.738+1.874*t)+.451*Math.cos(3*t)+.77*t
 const drape=.5*(1+Math.cos(t*3.846-.337))
 const twist=.071*u*t+.046*u*Math.sin(5*t-.37)
 const z=.218-.069*t+amplitude*Math.cos(PI*wrinkle)
   +.016*Math.cos(27*u+3*t)+.009*Math.sin(13.575*(t+.16*u)-11*u)+twist
 const y=1.783-.946*t-.056*(1-u*u)*drape*(1-.47*t)
   -.034*Math.sin(PI*(t*1.51+.147*u))*Math.sin(PI*t)+.031*u*t+.0074*Math.cos(12*u+4.37*t)
 return [u*width(t)+.042*t*t-.039*Math.sin(PI*t),y,z]
}
function webbing(g,line,theta){
 let previous
 for(let i=0;i<line.length;i++){
   const t=i/(line.length-1)
   const forward=norm(sub(line[Math.min(line.length-1,i+1)],line[Math.max(0,i-1)]))
   const side=norm(cross(forward,Z))
   const across=radial(side,cross(side,forward),theta(t))
   const depth=cross(forward,across)
   const loop=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v])=>
        plus(plus(line[i],across,u*.012),depth,v*.0016))
   if(previous)for(let k=0;k<4;k++){
     const q=(k+1)%4
     const edge=k%2===1
     g.face(previous[k],previous[q],loop[q],loop[k],edge?stripe:selvage)
   }
   if(i===0)g.face(...loop.slice().reverse(),selvage)
   if(i===line.length-1)g.face(...loop,selvage)
   previous=loop
 }
}
function cloth(g,phase){
 const at=(u,t,d=0)=>plus(apron(u,t),Z,d)
 const n=(u,t)=>norm(cross(sub(at(u+.001,t),at(u-.001,t)),sub(at(u,t-.001),at(u,t+.001))))
 const w=44,h=38
 const mask=(i,j)=>i>=12&&i<=32&&j>=16&&j<=23
 const render=(p,normal,tint,back=false)=>{
   const tex=p.map(a=>[a[0]+.103*a[2],a[1]-.237*a[2]])
   if(back)g.face(...p.slice().reverse(),tint,normal.map(v=>mul(v,-1)).reverse(),tex.reverse())
   else g.face(...p,tint,normal,tex)
 }
 const atGrid=(i,j,d=0)=>at(2*i/w-1,j/h,d)
 const normalGrid=(i,j)=>n(2*i/w-1,j/h)
 const welt=(i,j,a,b)=>{
    const p=atGrid(i,j),q=atGrid(a,b)
    g.face(p,q,plus(q,Z,-.004),plus(p,Z,-.004),selvage)
 }
 const shift=(i,j)=>.003+.019*ease(1-(j-16)/8)*(1.-((i-22)/10)**2)
 for(let i=0;i<w;i++)for(let j=0;j<h;j++){
   const which=[[i,j],[i,j+1],[i+1,j+1],[i+1,j]]
   const p=which.map(([i,j])=>atGrid(i,j))
   const normals=which.map(([i,j])=>normalGrid(i,j))
   const edge=i===0||i===w-1||j===0||j===h-1
   const pigment=edge?tone(selvage,1.381):canvas
   render(p,normals,pigment)
   render(p.map(q=>plus(q,Z,-.004)),normals,tone(pigment,.84),true)
   if(which.every(([i,j])=>mask(i,j))){
      const patch=which.map(([i,j])=>atGrid(i,j,shift(i,j)))
      render(patch,normals,j===16?stripe:tone(canvas,.855))
      for(let k=0;k<4;k++){
        const m=(k+1)%4
        if(i===12&&k===0||j===22&&k===1||i===31&&k===2)g.face(p[k],p[m],patch[m],patch[k],selvage)
      }
   }
   if(!j)welt(i,j,i+1,j)
   if(!i)welt(i,j+1,i,j)
   if(j===h-1)welt(i+1,j+1,i,j+1)
   if(i===w-1)welt(i+1,j,i+1,j+1)
 }
 phase('hem')
 const piping=(f,n,r=.00168,m=stripe)=>{
    g.sweep(Array.from({length:n+1},(_,i)=>f(i/n)),r,m,5)
 }
 for(let s of both){
   piping(t=>at(.935*s,t,.001),h)
   piping(v=>at(2*v-1,s<0?.021:.977,.001),w)
   const rivet=at(.914*s,.025,.0027)
   g.rod(plus(rivet,Z,-.008),plus(rivet,Z,.009),.011,gilding,11,true)
   nut(g,plus(rivet,Z,.008),Z,.0056,M.brass)
   // A separate brass eye at the upper edge of the pocket.
   const pin=plus(atGrid(22+9*s,17),Z,.006)
   g.rod(plus(pin,Z,-.008),plus(pin,Z,.005),.0067,gilding,10,true)
   // Rolled seam, eyelet and two cut lengths of herringbone tape.
   const a=at(.967*s,.322,.003)
   g.rod(plus(a,Z,-.013),plus(a,Z,.031),.0117,gilding,10,true)
   const tail=[]
   phase('tie')
   for(let i=0;i<=26;i++){
      const t=i/26
      const dx=s*(.088*ease((t+.09)*3.2)+.016*Math.sin(4.2*t))+.052*t
      tail.push(add(a,[dx,-t*(.592+s*.104),.021+.054*Math.sin(5.2*t)]))
   }
   webbing(g,tail,t=>.218*s+1.048*Math.sin(t*6.18*s+.26))
   phase('hem')
 }
 phase('band')
 // Cut the neck band on a circular peg. It runs flat across the
 // two brass eyelets and turns a quarter turn at the top.
 const pts=[]
 const a=at(-.914,.025,.027),b=at(.914,.025,.027)
 for(let side of [a,b]){
   g.rod(plus(side,Z,-.022),plus(side,Z,.003),.0115,gilding,12,true)
   nut(g,plus(side,Z,.003),Z,.0075,M.brass)
 }
 const p=[-.021,2.047,.164],q=[.021,2.047,.164]
 for(let i=0;i<12;i++){
   const t=i/12
   pts.push([a[0]+(p[0]-a[0])*ease(t),a[1]+(p[1]-a[1])*t,.164+(a[2]-.164)*(1-ease(t))])
 }
 for(let i=0;i<=10;i++){
   pts.push([-.021*Math.cos(PI*i/10),2.047+.021*Math.sin(PI*i/10),.164])
 }
 for(let i=1;i<=12;i++){
    const t=i/12
    pts.push([q[0]+(b[0]-q[0])*ease(t),q[1]+(b[1]-q[1])*t,.164+(b[2]-.164)*ease(t)])
 }
 webbing(g,pts,t=>1.57*ease((.5-Math.abs(t-.5))/.327))
 phase('hooks')
}
function hatPeg(g,x,z){
 g.bevel(x,2.059,z,.088,.133,.022,.011,lead,2)
 for(let a of both)nut(g,[x,2.059+a*.044,z+.009],Z,.011,M.brass)
 tube(g,[[x,2.052,z],[x,2.052,.246],[x,2.137,.246]],.014,lead,.026,14,6)
 g.lathe([x,2.134,.246],Y,[[-.011,.013],[0,.022],[.013,.021],[.021,.014],[.024,0]],gilding,12)
}
function coil(g){
 const x=.648,y=1.797
 const pts=[]
 // Consecutive loops lie behind one another. Each winding bears
 // on the crook of the hook. Ends carry brass bayonet couplings.
 const chord=(n)=>{
   const a=n*TAU
   const r=.191-.017*Math.cos(a+.22)-.0071*Math.sin(n*.811)
   const z=.103+.0281*n-.014*Math.cos(a+.39)
   const top=2.07792
   return [x+r*Math.sin(a),y+(top-y)*Math.cos(a)+.002*Math.sin(a*2),z]
 }
 for(let i=0;i<=270;i++)pts.push(chord(-.25+i/60))
 const start=pts[0],end=pts.at(-1)
 g.sweep([plus(start,Y,-.511),add(start,[-.014,-.221,-.013]),...pts,add(end,[.002,-.053,.009]),add(end,[-.006,-.347,.022])],
   .0116,flex,9)
 for(const [i,p] of [plus(start,Y,-.511),add(end,[-.006,-.347,.022])].entries()){
   g.lathe(p,Y,[[-.077,0],[-.077,.018],[-.061,.018],[-.06,.021,gilding],
     [-.052,.022],[-.049,.018],[-.047,.02],[-.033,.02],[-.029,.015,gilding],
     [-.025,.015,gilding],[-.019,.019],[-.016,.014],[.007,.014]],i?lacquer:lead,12)
   g.rod(plus(p,Y,-.053),plus(p,Y,-.032),.021,M.brass,6)
 }
 const clasp=chord(4.066)
 g.ring(clasp,X,.014,.006,.008,M.brass,11)
}
export function changing(g,phase=()=>{}){
 phase('hard')
 g.yaw([-17.104,.003,-4.416],PI*.5,()=>radiator(g,16,0x566257,815))
 g.yaw(center,PI*.5,()=>{
    g.bevel(.212,2.066,.031,1.696,.179,.058,.011,pecan,2)
    for(let x of [-.572,.988]){
       nut(g,[x,2.059,.059],Z,.016,gilding,true)
    }
    phase('pegs')
    for(let x of [-.443,0,.359,.648])hatPeg(g,x,.061)
    phase('body')
    cloth(g,phase)
    phase('wire')
    coil(g)
 })
}
