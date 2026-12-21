// Cast stanchions and removable lengths of rail at the screens. The
// posts land on the kerbs, leaving the five proper crossings available.
import {M,tone,colour} from './material.js'
import {PI,TAU,X,Y,Z,norm,sub,add,cross,blend,plus,mul,mag,radial,normalBasis} from './casting.js'
import {tube,nut} from './fittings.js'
import {tail,apron} from './paving.js'
import {length as L,bearings} from './bounds.js'
import {delivery} from './delivery.js'
import {panel} from './indicators.js'

const old=colour(M.green,0x22413d)
const gun=colour(M.iron,0x393936)
const cap=colour(M.rail,0x895e31)
const ivory=colour(M.cream,0xded5bf)
const orange=colour(M.flywheel,0xb94f29)
const hemp=colour(M.cork,0xbb9a6c)
const pair=[-1,1]
export function chain(g,a,b,sag,step=.074,metal=M.rail){
 const d=mag(sub(a,b))
 // Obtain the catenary parameter explicitly instead of stretching
 // the links on the steeper sections at either end.
 let s=2*step,t=16*d
 for(let j=0;j<24;j++){
   const k=(s+t)/2
   if(k*(Math.cosh(.5*d/k)-1)>sag)s=k
   else t=k
 }
 const c=(s+t)/2, w=2*c*Math.sinh(.5*d/c)
 const n=Math.max(2,Math.round(w/step)),l=w/n
 const at=u=>{
   const dx=c*Math.asinh(w*(u-.5)/c)
   return plus(blend(a,b,.5+dx/d),Y,c*(Math.cosh(dx/c)-Math.cosh(.5*d/c)))
 }
 const axis=norm(cross(sub(a,b),Y))
 for(let i=0;i<n;i++){
   const h=at((i+.5)/n)
   const z=norm(sub(at((i+1)/n),at(i/n)))
   const u=i%2?axis:cross(axis,z)
   const path=[]
   for(let k=0;k<=10;k++){
     const angle=k*TAU/10
     path.push(plus(plus(h,z,Math.cos(angle)*.623*l),u,Math.sin(angle)*.292*l))
   }
   g.sweep(path,l*.084,i%8===3?tone(metal,.833):metal,5)
 }
}
function safety(g,start,end,top=.934,flat=false){
 const along=norm(sub(end,start)),across=cross(Y,along)
 const L=mag(sub(end,start))
 const count=Math.ceil(L/(flat?2.679:2.183))
 for(let i=0;i<=count;i++){
   const p=blend(start,end,i/count)
   const extremity=i===0||i===count
   const up=y=>plus(p,Y,y)
   const axis=flat?7:10
   const brass=extremity?M.bronze:gun
   if(flat){
     g.lathe(p,Y,[[0,.078],[.074,.078],[.082,.041],[top,.041],[top+.047,.041],[top+.047,0]],old,axis)
   }else{
     g.lathe(p,Y,[[-.01,.084],[.041,.084],[.053,.054],[.134,.054],[.159,.035],
        [top-.076,.035],[top-.054,.049,brass],[top+.034,.049,brass],[top+.058,.037,brass],[top+.062,0,brass]],old,axis)
     if(extremity){
       const v=up(.04)
       for(let sign of pair)nut(g,plus(v,along,sign*.065),Y,.0127,gun)
       g.rod(up(top-.176),up(top-.117),.0367,ivory,9)
       g.rod(up(top-.111),up(top-.088),.037,M.warn,9)
     }
   }
   const pos=up(top*.522)
   if(!flat)g.rod(plus(pos,along,-.053),plus(pos,along,.053),.0378,brass,9,true)
 }
 for(let h of [.522,1]){
   const a=plus(start,Y,h*top),b=plus(end,Y,h*top)
   g.rod(a,b,h===1?.0317:.019,flat?old:h===1?cap:old,flat?7:12)
 }
 if(flat){
    const pt=plus(blend(start,end,.5),Y,.052)
    g.girder(plus(pt,along,-L*.5),plus(pt,along,L*.5),.025,.087,old,across)
 }else if(L>2.622){
   const p=plus(start,Y,.094),q=plus(end,Y,.094)
   g.girder(p,q,.024,.082,old,across)
 }
}
export function preserver(g,p,r=.309,brand=orange){
 // Four fabric straps, line guides and a braided line with a gentle
 // sag between the straps. Local normal +Z faces the person on deck.
 const step=TAU/36,tau=r*.231
 const pts=[]
 for(let i=0;i<4;i++){
   const a=i*9*step,b=a+step*2
   g.torus(p,Z,r,tau*1.036,ivory,4,10,a,b,X)
   g.torus(p,Z,r,tau,brand,11,10,b,a+9*step,X)
   for(let j=0;j<12;j++){
     const angle=a+step+PI*.5*j/12
     let q=add(p,radial(X,Y,angle,r*(1.264+.127*Math.sin(j*PI/12))))
     q[1]-=r*.081*Math.sin(j*PI/12)
     q[2]+=r*(.041+.032*Math.sin(2*angle))
     pts.push(q)
   }
   const k=add(p,radial(X,Y,a+step,r*1.294))
   g.torus(plus(k,Z,.013),radial(X,Y,a+step+PI*.5),.023,.008,M.bronze,11,5)
 }
 pts.push(pts[0])
 g.sweep(pts,.0118,hemp,7)
}
function hanging(g,x,y,z,orientation){
 g.yaw([x,y,z],orientation,()=>{
   for(let i of pair){
     const u=i*.137
     g.box(u,.163,-.087,.031,.426,.028,M.green)
     tube(g,[[u,.348,-.138],[u,.348,.039],[u,.309,.114]],.014,gun,.044,8,3)
   }
   preserver(g,[0,0,0],.308)
 })
}
function screens(g){
 const sx=tail.right+.101,y=.086
 const starts=[-L+.453,...tail.ports.map(z=>z+1.332)]
 const ends=[...tail.ports.map(z=>z-1.332),L-.453]
 const point=z=>[sx,y-.002,z]
 for(let i=0;i<starts.length;i++){
   const a=starts[i],b=ends[i]
   if(i===3||i===4){
     const gap=i===4?17.655:4.998
     const left=gap-.909,right=gap+.924
     safety(g,point(a),point(left))
     safety(g,point(right),point(b))
     const hinge=(p,sign)=>{
       const q=plus(p,Y,.804)
       g.rod(plus(q,Y,-.027),plus(q,Y,.029),.048,gun,10)
       g.torus(plus(q,Z,.057*sign),X,.034,.009,M.bronze,10,6)
       return plus(q,Z,.061*sign)
     }
     chain(g,hinge(point(left),1),hinge(point(right),-1),i===3?.293:.236,.074,i===3?M.warn:M.iron)
   }else safety(g,point(a),point(b))
 }
 hanging(g,sx+.138,.654,12.173,PI*.5)
 // The lower inspection ladder is embedded into the weir, with both
 // curved handles clear of the leading edges of the tile kerb.
 const z=-4.911,x=tail.left+.182
 for(let s of pair){
   const a=z+s*.304
   tube(g,[[x,-1.36,a],[x,.813,a],[x-.443,.813,a],[x-.443,-.017,a]],.036,M.bronze,.206,14,8)
   g.rod([x-.443,.009,a],[x-.443,.073,a],.072,M.green,10,true)
   g.rod([x,-.121,a],[x-.217,-.121,a],.033,M.green,8)
 }
 for(let j=0;j<5;j++){
   const y=-1.274+.29*j
   g.rod([x,y,z-.301],[x,y,z+.301],.019,gun,10)
 }
 for(let z0 of bearings){
   const x=tail.left-.114,z=z0+delivery.z
   // Low socketed returns stop a tool trolley short of the open
   // service water. The cut-outs leave the outlet flanges room.
   const a=z0-3.114,b=z-.378
   tube(g,[[x,.08,a],[x,.626,a],[x,.626,b],[x,.079,b]],.03,old,.155,9,5)
   for(let q of [a,b,(a+b)*.5]){
     g.rod([x,.077,q],[x,.171,q],.068,M.iron,8,true)
     if(q!==a&&q!==b)g.rod([x,.153,q],[x,.625,q],.032,old,9)
   }
   g.rod([x,.299,a],[x,.299,b],.018,old,7)
 }
 // A small sign can be read from the proper walkway.
 g.yaw([sx+.037,.747,-13.479],PI*.5,()=>{
   for(let u of [-.339,.339])g.box(u,0,-.022,.041,.503,.022,gun)
   panel(g,[0,0,0],'exhaust',.871,M.green,true)
 })
}
function quay(g){
 const x=apron.east,z=apron.top
 for(let t of [apron.west,apron.east]){
   safety(g,[t,.008,z+.198],[t,.008,apron.bottom-.221],1.095,true)
 }
 safety(g,[apron.west+.198,.012,z],[x-.198,.012,z],1.095,true)
 hanging(g,11.72,.672,z+.123,0)
 hanging(g,x-.134,.693,-12.694,-PI*.5)
 hanging(g,apron.west+.137,.689,4.527,PI*.5)
}
export function rails(g){
 g.batch('raceScreens',{sampling:.614},()=>screens(g))
 g.batch('fenders',{sampling:.299,lowLight:true},()=>quay(g))
}
