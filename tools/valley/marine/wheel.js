// The spokes are through-drilled flat bar. Chamfers dress each hole
// from both sides of the wheel. Keep the timber on the exact nominal
// grip radius used by both steering wrists.
import {Shed,F} from './draw.js'
import {helmRadius as radius} from '../../../src/helmPose.js'
const {sin,cos,PI}=Math
const tau=PI*2,teak=0x8d4c2a,wood=0xa35928,ink=0x172225,deep=0x0d2529
const nickel=0xbcc3bf,chrome=0xd5d3c1,brass=0xcb9855,steel=0x56616a
const sides=[-1,1]
function spoke(B,a){
 const c=cos(a),s=sin(a)
 const p=(x,y=0,h=0)=>[x*c-y*s,y*c+x*s,h+.011*sin((.202-x)*9.1)]
 const width=x=>.02138-.056*x
 function strip(start,end,bore=false){
   const r=(end-start)/2,m=start+r,n=bore?12:2
   const x=u=>m-r*cos(PI*u)
   for(const k of sides){
     for(const side of sides){
       B.patch(n,1,(u,v)=>{
         const a=x(u),b=bore?r*sin(PI*u):0
         return p(a,side*(v?width(a)-.00142:b),k*.0043)
       },nickel,3)
       B.patch(n,1,(u,v)=>{
         const a=x(u)
         return p(a,side*(width(a)-.00142*v),k*(.00318+.00112*v))
       },chrome,3)
     }
     B.patch(n,1,(u,v)=>p(x(u),k*width(x(u)),.00318*(2*v-1)),steel,3)
     if(bore){
       const edge=(u,v)=>p(m+cos(tau*u)*v,sin(tau*u)*v)
       B.patch(24,1,(u,v)=>{
         const q=edge(u,v?r:r-.0011)
         q[2]+=k*(.0032+v*.0011)
         return q
       },chrome,3)
       B.patch(24,1,(u,v)=>{
         const q=edge(u,r-.0011)
         q[2]+=k*.0032*v
         return q
       },steel,3)
     }
   }
 }
 let start=.036
 for(let [m,r] of [[.073,.0101],[.1035,.0092],[.1315,.00827],[.157,.00625]]){
   strip(start,m-r)
   strip(m-r,m+r,true)
   start=m+r
 }
 strip(start,.204)
 B.rod(p(.177),p(.197),.0114,nickel,3,18,.0171,false)
 B.rod(p(.174),p(.179),.012,chrome,3,18,.0111,false)
 // A pair of inlaid bands either side of each shoulder.
 for(let k of sides){
   for(let i=0;i<2;i++){
      const t=a+k*(.122+.039*i)
      B.patch(4,24,(u,v)=>{
        const s=t+(u-.5)*(i?.014:.031)
        const g=.0169+.00118*cos(14*s)
        return [(radius+g*cos(tau*v))*cos(s),(radius+g*cos(tau*v))*sin(s),g*sin(tau*v)]
      },i?chrome:brass,3)
   }
 }
}
export function helmWheel(){
 const B=new Shed()
 B.patch(168,26,(u,v)=>{
    const q=tau*u,p=tau*v
    const grip=.016+.00117*cos(14*q)*(.747+.253*cos(p))+.000206*cos(q*21)
    return [(radius+grip*cos(p))*cos(q),(radius+grip*cos(p))*sin(q),grip*sin(p)]
 },(u,v)=>v<.038||v>.961?wood:teak,2)
 for(let i=0;i<3;i++)spoke(B,-PI*.5+i*tau/3)
 const tip=(a,b,r,d,c,m=3)=>B.rod([0,0,a],[0,0,b],r,c,m,52,d,false)
 tip(-.073,-.021,.047,.052,ink,4)
 tip(-.021,.009,.052,.051,nickel)
 tip(.009,.013,.052,.047,chrome)
 B.rod([0,0,.011],[0,0,.024],.053,steel,3,52,.053)
 B.rod([0,0,.024],[0,0,.027],.053,nickel,3,52,.049)
 B.rod([0,0,.027],[0,0,.033],.034,brass,3,52,.03)
 B.rod([0,0,.033],[0,0,.036],.029,deep,0,52,.029)
 for(let i=0;i<6;i++){
   const a=(i+.5)*tau/6
   const at=(r,h)=>[r*cos(a),r*sin(a),h]
   B.rod(at(.0416,.026),at(.0416,.028),.0058,ink,4,12)
   B.rod(at(.0416,.028),at(.0416,.029),.0047,chrome,3,12,.0042)
   B.rod(at(.0416,.029),at(.0416,.02921),.00217,ink,4,6)
 }
 // Inlaid brass pilot's pennant and two fine register marks.
 for(let s of sides){
   B.rod([0,-.016,.0365],[.017*s,.012,.0365],.00161,brass,3)
   B.rod([.017*s,.012,.0365],[.001*s,.004,.0365],.00154,brass,3)
 }
 for(let k=0;k<2;k++){
   const r=.0232+.00181*k
   B.patch(47,5,(a,v)=>[(r+.00053*cos(tau*v))*cos(tau*a),
      (r+.00053*cos(tau*v))*sin(tau*a),.0362+.00053*sin(tau*v)],brass,3)
 }
 for(let i=0;i<B.c.length;i+=4){
    const m=B.c[i+3]
    B.c[i+3]=m===3?(B.c[i+2]<.45?F.bronze:F.chrome):m===4?F.tyre:m===2?F.rim:F.ink
 }
 return B.made()
}
