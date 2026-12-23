import {F,X,Y,Z,sides,zero,white,steel,nickel,brass,deep,teak,lead,black,
        mul,add,plus,at,TAU,cos,sin,list,round,soft} from './draw.js'

export function horn(B,p,len=.255,width=.036,m=F.chrome,c=nickel){
 const v=len/.255
 B.round(at(p,.008*v),[.031*v,.009*v,len*.391],.453,lead,F.iron,12,4)
 B.round(at(p,.013*v),[.028*v,.008*v,len*.372],.453,c,m,12,4)
 for(let s of sides){
   B.rod(plus(at(p,.017*v),Z,.031*s*v),plus(at(p,.057*v),Z,.035*s*v),.0127*v,c,m,10,.011*v,false)
   B.screw(plus(at(p,.021*v),Z,.067*s*v),.006*v)
 }
 B.rope(list(10,t=>plus(at(p,v*(.052+.012*(2*t-1)**4)),Z,(t-.5)*len)),
   list(10,t=>width*(.394-.173*(2*t-1)**2)),c,m,10)
 for(let s of sides)B.bead(...plus(at(p,.064*v),Z,s*len*.5),.008*v,.008*v,.008*v,c,m,7,4)
}
export function coil(B,p,reach,r,tint=0xcdb995,d=1){
 const n=Math.ceil((reach-.035)/(2*r+.00143)),q=2*r+.00143
 const point=t=>{
   const s=.031+q*t
   return add(p,[s*cos(t*TAU),r+.0018*sin(t*TAU*3),s*sin(t*TAU)])
 }
 B.rope(list(n*28,t=>point(n*t)),r,tint,F.cord,8)
 const end=point(n)
 B.rope(list(17,t=>add(end,[-.029*t*t,.0017*t,.157*t])),r,tint,F.cord,8)
 B.rod(add(end,[-.03,0,.155]),add(end,[-.041,0,.192]),r*1.17,d<0?0x744231:deep,F.cord,10)
}
// Fitted rubber around a small diecast lamp. The cutouts keep both
// nav lights directional and give the chrome bezel a sharp skyline.
export function marker(B,p,s){
 B.turn(p,Y,[[0,.066],[.01,.066],[.022,.051,nickel,F.chrome],[.079,.049,s>0?0x0fd59e:0xff3923,F.glow],
  [.089,.058,nickel,F.chrome],[.103,.044],[.109,.02],[.109,0]],steel,F.chrome,16)
 const a=s>0?.181:Math.PI-.181
 B.patch(18,1,(u,v)=>{
   const t=a+s*3.912*(u-.037)
   return add(p,[.054*cos(t),.02+.061*v,.054*sin(t)])
 },lead,F.iron)
}
