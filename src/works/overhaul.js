// Bench fitting for the stopped third unit. The bore, ball count and
// pitch of the races follow the sheet above the lamp. Units in metres.
import {X,Y,Z,O,PI,TAU,plus,radial,normalBasis,norm,mul} from './casting.js'
import {M,colour,tone} from './material.js'
import {labelUV} from './folio.js'
const drawing=.045/49
export const bore=.045,pitch=96*drawing,rolling=.01375,housing=144*drawing,qty=17
const next=TAU/qty,both=[-1,1]
const steel=tone(M.steel,1.26)
const ground=colour(M.steel,0x909796)
const green=colour(M.bridge,0x2a5552)
const gilt=colour(M.brass,0xc09954)
const steelBlue=colour(M.coal,0x445257)
const grease=colour(M.rubber,0x211711)
const trim=colour(M.iron,0x6c685a)
const cream=colour(M.letterpress,0xfff9eb)
const crown=.0285
function ball(g,t,r,m){
 const p=radial(X,Y,t,pitch)
 const around=14,n=10
 const basis=(i,j)=>radial(radial(X,Y,i*TAU/around),Z,PI*(j/n-.5))
 for(let j=0;j<n;j++)for(let i=0;i<around;i++){
    const ns=[basis(i,j),basis(i+1,j),basis(i+1,j+1),basis(i,j+1)]
    const a=ns.map(d=>plus(p,d,r))
    g.face(...a,m,ns)
 }
}
function races(g){
 const gap=.00018
 const contact=rolling+gap
 const groove=(outer)=>{
   const arc=[]
   for(let j=-4;j<=4;j++){
      const a=.1991*j
      arc.push([Math.sin(a)*contact*(outer?-1:1),pitch+Math.cos(a)*contact*(outer?1:-1)])
   }
   return arc
 }
 const f=crown
 g.lathe(O,Z,[[-f+.003,bore],[-f,bore+.003],[-f,.069],[-f+.002,.074],
   [-.014,.074],[-.0125,.0756],...groove(false),[.0125,.0756],
   [.014,.074],[f-.003,.074],[f,.071],[f,.048],[f-.003,bore],[-f+.003,bore,ground]],steel,68)
 g.lathe(O,Z,[[-f,.107],[-f,housing-.004],[-f+.004,housing],[f-.004,housing],
    [f,housing-.004],[f,.108],[f-.003,.105],[.013,.105],[.012,.101],
    ...groove(true),[-.012,.101],[-.013,.105],[-f+.003,.105],[-f,.107]],steel,68)
 for(const r of [.052,.066,.110,.113,.126]){
   g.ring([0,0,f+.000108],Z,r,r===.066?.0017:.00083,.00021,r===.113?gilt:ground,68)
 }
}
// The brass band goes OVER each roller before dipping back to the
// rivet. Its inner surface is the measured chord across the sphere.
function retainer(g){
 const w=.0048
 const cap=rolling+.00108
 const s=16
 const lip=(i)=>{
    const dt=next*(i/s-.5),d=Math.sin(dt)*pitch
    return Math.sqrt(Math.max(.0018**2,cap*cap-d*d))
 }
 for(let j=0;j<qty;j++){
   const t=j*next
   ball(g,t,rolling,steel)
   const pin=radial(X,Y,t+.5*next,pitch)
   g.lathe(pin,Z,[[-.005,0],[-.004,.00206],[-.0033,.00206],[.0036,.00206],
     [.0046,.00195],[.0051,.00164],[.0051,0]],trim,8)
   for(let dir of both)for(let i=0;i<s;i++){
     const angle=k=>t+next*(k/s-.5)
     const at=(k,u,v)=>plus(radial(X,Y,angle(k),pitch+u*w*dir),Z,(lip(k)+v)*dir)
     const a=at(i,-1,.0014),b=at(i,1,.0014),c=at(i+1,1,.0014),d=at(i+1,-1,.0014)
     const up=k=>norm(plus(mul(Z,dir),radial(X,Y,angle(k)+PI/2),
       (lip(k-1)-lip(k+1))*s/(2*next*pitch)))
     const start=up(i),end=up(i+1)
     const m=dir>0?gilt:M.bronze
     g.face(a,b,c,d,m,[start,start,end,end])
     g.face(a,d,at(i+1,-1,0),at(i,-1,0),m)
     g.face(b,at(i,1,0),at(i+1,1,0),c,m)
     g.face(at(i,-1,0),at(i+1,-1,0),at(i+1,1,0),at(i,1,0),m)
   }
 }
}
// A 2.5 mm pitch helical crest with a partial first and last turn.
function thread(g,p,axis,base,length,r,mat){
 const pitch=.0025,samples=12
 const [u,v]=normalBasis(axis)
 const point=(t,r,z)=>plus(plus(p,axis,base+pitch*t+z),radial(u,v,t*TAU),r)
 const step=(i)=>{
    const a=i/samples
    const h=r+.0012*Math.min(1,a*1.75,(length/pitch-a)*1.75)
    return [point(a,r-.00042,-.0011),point(a,h,-.00014),
       point(a,h,.00014),point(a,r-.00042,.0011)]
 }
 let old=step(0)
 for(let k=1;k<=Math.floor(length/pitch*samples);k++){
   const q=step(k)
   for(let j=0;j<3;j++)g.face(old[j],q[j],q[j+1],old[j+1],mat)
   old=q
 }
}
// Bore both mounting flanges through to daylight. Each ring runs
// from the square cast edge to a chamfer and then down the bore.
function shoulder(g,x,y,cap){
 const a=.032,b=.0445,top=.039
 const u=x>0?.005:-.005
 const angles=[0,TAU]
 for(let j=1;j<24;j++)angles.push(j*TAU/24)
 for(let side of both)for(let dir of both){
   const corner=Math.atan2(b*dir,a*side-u)
   angles.push(corner<0?corner+TAU:corner)
 }
 angles.sort((a,b)=>a-b)
 const row=t=>{
   const c=Math.cos(t),s=Math.sin(t)
   const l=Math.min((a-u*Math.sign(c))/Math.abs(c),b/Math.abs(s))
   const at=(h,r)=>[x+u+c*r,y+h,-s*r]
   return [at(0,.0104),at(0,l*.921),at(.003,l),at(top-.003,l),at(top,l*.93),
    at(top,.0135),at(top,.0108),at(top-.0018,.0093),at(.0011,.0093),at(0,.0104)]
 }
 const surfaces=[cap?trim:green,green,green,green,cap?green:trim,ground,steel,grease,ground]
 let old=row(0)
 for(let i=1;i<angles.length;i++){
    const p=row(angles[i])
    for(let j=0;j<9;j++)g.face(old[j],p[j],p[j+1],old[j+1],surfaces[j])
    old=p
 }
}
function pedestal(g){
 const ox=colour(M.iron,0x343a35)
 const top=.203
 const p=[0,top,0]
 g.bevel(0,.016,0,.448,.032,.139,.005,green,32)
 g.bevel(0,.043,0,.166,.044,.07,.008,green)
 // Broad ribs rise from the cast foot to either side of the split.
 splitCasting(g,p,true)
 for(let s of both){
    g.girder([s*.169,.026,0],[s*.108,.132,0],.048,.038,green,Z,.006)
    shoulder(g,.164*s,.1645,false)
    const a=[s*.169,top,0]
    // One stud is still in the casting. The other has been removed.
    if(s<0){
       g.lathe(a,Y,[[-.04,.009],[.046,.009],[.047,.0081],[.073,.0081],[.075,.007],[.075,0]],steel,10)
       thread(g,a,Y,.0485,.024,.0081,ground)
    }
    const hole=[.192*s,.031,0]
    g.ring(plus(hole,Y,.002),Y,.017,.011,.005,trim,16)
    g.rod(hole,plus(hole,Y,.0012),.0118,grease,16,true)
    g.ring(p,Z,housing+.013,.014,.089,ox,4,s>0?PI*1.68:PI*1.25,s>0?PI*1.75:PI*1.32,X)
 }
 g.place(p,()=>{
   races(g)
   retainer(g)
 })
}
function splitCasting(g,p,base){
 const r=housing+(base?.000036:.00016),metal=base?ground:trim
 const profile=[[-.0425,r],[-.0425,r+.01,metal],[-.0415,r+.011,metal],
    [-.0415,r+.021],[-.038,r+.024],[.038,r+.024],[.0415,r+.021],
    [.0415,r+.011],[.0425,r+.01,metal],[.0425,r,metal],[-.0425,r,metal]]
 g.lathe(p,Z,profile,green,34,X,base?PI:0,base?TAU:PI)
}
function cover(g){
 splitCasting(g,O,false)
 g.lathe([0,housing+.019,0],Y,[[0,.022],[.017,.022],[.019,.015],
    [.033,.015,gilt],[.036,.009],[.046,.007],[.051,.011,gilt],[.055,.008],[.056,0]],steelBlue,13)
 for(let s of both){
   shoulder(g,.164*s,-.0012,true)
 }
}
// The removed fastener on its side, with two lock washers in reach.
function spindle(g){
 g.lathe(O,X,[[-.047,0],[-.047,.007],[-.045,.008],[-.018,.008],[-.017,.009],[.035,.009],[.036,.015],
     [.038,.016],[.04,.016]],ground,12)
 g.lathe(O,X,[[.039,.015],[.04,.018],[.052,.018],[.053,.016],[.053,0]],steel,6,Y)
 thread(g,O,X,-.0437,.0245,.008,steel)
}
function card(g,key,x,z,t){
 g.yaw([x,.0004,z],t,()=>{
    g.bevel(0,.0008,0,.169,.0016,.119,.00071,M.paper,32)
    g.plane([0,.00184,0],[.168,0,0],[0,0,-.118],cream,labelUV(key))
    for(let i of [0,.0023]){
       g.ring([-.046,.003+i,.041],Y,.011,.005,.0022,i?M.copper:gilt,18)
    }
 })
}
export const block=[-16.593,.8674,-8.111]
export function overhaul(g){
 g.yaw(block,PI*.5-.144,()=>pedestal(g))
 g.yaw([-16.244,.91194,-8.113],PI*.5+.047,()=>g.pitch(O,-PI*.5,()=>cover(g)))
 g.yaw([-16.383,.88528,-7.896],.81,()=>spindle(g))
 for(let [i,x,z] of [[0,-16.464,-7.823],[1,-16.49,-7.888]]){
    g.ring([x,.86987,z],Y,.017,.014,.0048,i?steel:M.copper,20)
 }
 g.yaw([-16.114,.8675,-8.117],PI*.5,()=>card(g,'serviceCard',-.053,-.002,.051))
 g.yaw([-16.813,.8674,-7.872],PI*.5,()=>card(g,'qualityCard',-.014,-.05,-.146))
}
