import * as T from 'three'
import {ground,clamp,smooth,mix,mod} from '../land.js'
import {segment,pivot} from '../gait.js'
import {limbs,legs,ears,brush,breast,pelvis,scruff,skull,throat,mandible,muzzle,tongue} from './points.js'

const {PI,sin,cos,abs,min,max,sqrt,hypot,atan,exp}=Math
const tau=PI*2
const legLength=limbs.map(row=>{
    const span=(a,b)=>new T.Vector3(...row[a]).distanceTo(new T.Vector3(...row[b]))
    const a=span(0,1),b=span(1,2),c=span(2,3)
    return {a,b,c,ratio:(b+c-span(1,3))/(a+b+c-span(0,3))}
})
const A=new T.Vector3(),K=new T.Vector3(),E=new T.Vector3(),F=new T.Vector3(),temp=new T.Vector3()
const lips=new T.Matrix4()
const ray=new T.Vector3(),axis=new T.Vector3()
function hinge(to,a,b,u,v,dir) {
   ray.subVectors(b,a)
   const d=max(1e-6,ray.length())
   const s=clamp((d*d+u*u-v*v)*.5/d,-u,u)
   const r=sqrt(max(0,u*u-s*s))
   axis.set(0,ray.z,-ray.y).normalize()
   to.copy(a).addScaledVector(ray,s/d).addScaledVector(axis,dir*r)
}
function solve(m,k,sit,kick) {
   const front=k<2
   const {a,b,c,ratio}=legLength[k]
   const id=legs+k*4,points=limbs[k]
   const d=F.distanceTo(A),len=a+b+c
   const slack=max(0,len-d)
   const pull=max(1,d/len)
   const fold=front?ratio+.621*kick:mix(ratio,.417,sit)
   const lo=max(abs(b-c)+.0003,abs(a-d)+.0001)
   const hi=min((b+c)*pull,a+d)
   const lower=clamp((b+c)*pull-slack*fold,lo,hi)
   hinge(E,A,F,a*pull,lower,front?-1:1)
   hinge(K,E,F,b*pull,c*pull,front?1:-1)
   if(!front&&sit>.05){
     const weight=smooth(.05,.956,sit)
     E.y+=.043*weight
     E.z-=.022*weight
     K.y=mix(K.y,F.y+.016,weight)
     K.z=mix(K.z,F.z-.122,weight)
   }
   segment(m[id],points[0],points[1],A,E)
   segment(m[id+1],points[1],points[2],E,K)
   segment(m[id+2],points[2],points[3],K,F)
}
export function strideLength(speed) {
   return .406+.392*smooth(.16,1.31,speed)+.436*smooth(.99,2.94,speed)
     +1.117*smooth(2.83,5.991,speed)+max(0,speed-5.988)*.261
}
const walking=[.194,.694,0,.5],trotting=[.5,0,0,.5],bounding=[.521,.636,0,.116]
export function contact(k,cycle,speed) {
    const trot=smooth(.79,2.123,speed)
    const gallop=smooth(2.97,5.428,speed)
    const offset=mix(mix(walking[k],trotting[k],trot),bounding[k],gallop)
    const stance=.621-.251*trot-.201*gallop
    const u=mod(cycle+offset,1)
    const swing=clamp((u-stance)/(1-stance))
    const arch=sin(PI*swing)**2
    // Two legs on diagonally opposite sides share the middle part
    // of support. Swing starts and ends with zero vertical velocity.
    // The foot starts its return faster in a run. Limit the
    // overshoot at each end while matching the planted velocity.
    const ramp=.336-.188*trot-.055*gallop
    const h=min(swing,1-swing)
    const area=h<ramp?.5*h*h/ramp:h-ramp*.5
    const arc=swing<=.5?area/(1-ramp):1-area/(1-ramp)
    const d=stance*.5-u+mix(smooth(0,1,swing),arc,.286+.714*trot)
    return {d,arch,swing,u,stance}
}
function attach(m,k,to,centre,x,y,z,t=0) {
    pivot(m[k],centre,x,y,z,t)
    m[k].premultiply(m[to])
}
export function pose(m,d,time,terrain=ground) {
   const {x=0,y=0,z=0,seed=.5,size=1,yaw=0,phase=0,speed=0}=d
   const {sit=0,play=0,look=0,tilt=0,lower=0,hold=0,perk=0,paw=0,bark=0}=d
   const u=sin(yaw),v=cos(yaw)
   const t=time+60.58*seed
   const gait=speed/size,walk=smooth(.04,.72,gait)
   const run=smooth(.78,2.881,gait),gallop=smooth(2.97,5.428,gait)
   const bound=phase*tau
   const stride=strideLength(gait)
   const quiet=1-walk
   const rest=sit*quiet
   const bow=clamp(play)*quiet
   const mood=d.mood??(.39+.21*run)
   const intent=clamp(perk)
   const bodyTilt=d.turn||0
   const breath=.00293*sin(3.141*t)+.00141*sin(5.712*t+.527)
   function land(a,b) {
      return clamp((terrain(x+size*(v*a+u*b),z+size*(v*b-u*a))-y)/size,-.198,.198)
   }
   const front=land(0,.22),back=land(0,-.291)
   const slope=atan((front-back)/.511)
   const bank=atan((land(.112,0)-land(-.112,0))/.224)
   d.grade=Math.tan(slope)
   d.bank=Math.tan(bank)
   const sway=sin(bound)*walk*(.034-.024*run)
   const bounce=walk*((.009+.006*run)*sin(bound*2-.641)+.047*gallop*sin(bound))
   const pitch=-.93*slope-.66*rest+.492*bow+.018*walk*sin(bound*2)+.145*gallop*cos(bound-.41)
   const roll=.84*bank+sway-bodyTilt*.19+.029*paw
   const height=mix(back,front,.802)+bounce+breath-.007*walk-.026*run+.016*gallop-.011*rest-.236*bow-.011*paw
   pivot(m[0],breast,pitch,.031*walk*cos(bound),roll,height)
   m[0].elements[14]+=-.146*rest+.066*bow
   attach(m,1,0,pelvis,-.301*rest-.052*bow+.119*gallop*cos(bound+.416),.021*sin(bound)*walk,-sway*.76)
   m[1].elements[13]-=.046*rest
   // Counter-rotate the head over a rising breast. A sniff is set by
   // the distance to the ground under the actual tip of the nose.
   let neck=.041+.163*run+.034*cos(t*.931)-.118*intent+.251*rest+.141*bow
   const incline=clamp(tilt,-.64,.68)
   const twist=clamp(look,-1.134,1.134)
   const sniff=clamp(lower)*(1-rest)
   const idle=(1-intent)*(.143*sin(.913*t)+.109*sin(.462*t+2.61))*(1-.79*run)
   const aim=twist+idle
   const cant=.058*sin(.91*t)+.054*twist+.047*intent*sin(2.731*t)
   const nod=.047*sin(t*2.563)+.054*walk*cos(bound)+.053*intent*sin(1.237*t)
   let head=incline+.004-.87*neck-.801*pitch+nod-.116*intent-.092*bark
   head=mix(head,-.604,sniff)
   neck=mix(neck,1.836,sniff)
   function turn(){
     attach(m,2,0,scruff,neck,.53*aim,.294*cant)
     attach(m,3,2,skull,head,.471*aim,cant+.103*intent*sin(.943*t))
   }
   turn()
   if(sniff>.34){
     for(let k=0;k<4;k++){
        const nose=temp.fromArray(muzzle).applyMatrix4(m[3])
        const dy=nose.y-land(nose.x,nose.z)-.044-.009*cos(11.21*t)
        const span=nose.z-A.fromArray(scruff).applyMatrix4(m[0]).z
        neck+=smooth(.59,.97,sniff)*clamp(dy/max(.244,span),-.191,.191)
        turn()
     }
   }
   const gape=d.gape??clamp(.296+.539*mood+.236*run-.468*sniff+.139*sin(11.597*t))
   const pant=mix(.001+.284*gape+.116*bark,.404,hold)
   attach(m,4,3,mandible,pant,0,0)
   attach(m,5,4,tongue,-.042*gape+.049*sin(t*11.597),.031*sin(7.691*t),.066*sin(t*7.638))
   const tuck=(1-smooth(.357,.581,gape)*(1-hold))
   m[5].multiply(lips.makeTranslation(.00157*sin(3.71*t),-.005*tuck,-.077*tuck))
   for(let i=0;i<2;i++){
      const s=i?1:-1
      const flick=sin(17.*t)*max(0,cos(1.71*t+2.928*s))**18
      const move=gallop*.407*sin(bound-.57)+.163*walk*sin(bound*2-.361)
      const warm=d.shape===0
      attach(m,6+i,3,ears[i],(warm?.32:-.18)*flick+.193*run+move*(warm?1:.4),
        s*(-.197*intent+.163*flick-.12*run),
        s*(warm?.037+.053*intent+.061*flick: .066*intent-.163*run-.173*flick))
   }
   // A wave travels down the five bones of the tail.
   for(let i=0;i<5;i++){
      const pulse=sin(t*(8.136+seed*2.779)-.72*i)
      const swing=(.053+.264*mood-.048*gallop)*pulse
      const base=.064*sin(t*1.621+seed+.71*i)+.02*walk*sin(bound-1.12)
      const dy=i===0?.207+.328*mood-.413*run+.897*rest-.37*bow:.027*mood-.087*rest
      attach(m,8+i,i===0?1:7+i,brush[i],dy+base,swing+.39*rest*min(1,3-i),.057*pulse)
   }
   attach(m,13,2,throat,-.044-.274*sin(bound*2)*walk,.016*sin(6.7*t),.14*sin(bound)*walk)
   for(let i=0;i<4;i++){
      const fore=i<2,s=i%2?1:-1
      const [base,,,pad]=limbs[i]
      const step=contact(i,phase,gait)
      const extra=paw*Number(i===1)
      const arch=walk*step.arch
      const move=step.d*stride*walk
      const forward=fore?0.234*bow-.091*rest+.187*extra:.13*rest
      const a=pad[0]+s*((fore?0:.066*gallop)+.014*arch+(fore?.014:.049)*rest+.016*bow+.027*extra)
      const b=pad[2]+forward+move
      const height=land(a,b)
      const high=fore?step.swing:1-step.swing
      const rise=arch*(.062+.022*run+.021*gallop+.029*gallop*smooth(.5,.81,high))+extra*.281
      A.fromArray(base).applyMatrix4(m[fore?0:1])
      A.z+=move*(fore?.287:.144)
      A.z+=fore?.053*gallop*arch:0
      if(!fore)A.x+=.026*s*rest+.041*s*gallop
      F.set(a,height+pad[1]+rise,b)
      solve(m,i,rest,arch)
      const bend=arch*((fore?.794:.573)-.883*step.swing+.277*run)
      const groundPitch=-atan((land(a,b+.046)-land(a,b-.03))/.076)
      const sole=m[legs+i*4+3]
      pivot(sole,pad,groundPitch+bend+.683*extra,0,bank)
      sole.elements[12]+=a-pad[0]
      sole.elements[13]+=F.y-pad[1]
      sole.elements[14]+=b-pad[2]
   }
   return pant
}
