// Sweep the glove contact surface against a turning stem and the
// rounded casting at the rim, including the approach and withdrawal.
import assert from 'node:assert/strict'
import {Matrix4,Vector3} from 'three'
import {handwheel,reachTime,releaseTime,stationOrder,rackAction,turnTime} from '../../src/works/admission.js'
import {bearings,shoreline} from '../../src/works/bounds.js'
import {fieldKit} from '../../src/valley/people/fieldKit.js'
import {ease} from '../../src/valley/people/cutting.js'
import {fitShoulders,drawTool,turnHandle} from '../../src/valley/people/reach.js'
import {hikePose,faceTrail} from '../../src/hiking.js'
import {handleCenter} from '../../src/valley/people/hands.js'
const {sin,cos,sqrt,min,max,abs}=Math
const geometry=fieldKit(null)
const v=geometry.attributes.position
const joint=geometry.attributes.piece
const glove=[]
for(let i=0;i<v.count;i++)if(joint.getX(i)===27){
 const u=v.getX(i),y=v.getY(i),w=v.getZ(i)
 const a=u-handleCenter[0]*.001,b=w-handleCenter[1]*.001
 const d=sqrt(a*a+b*b),depth=ease(.031,.057,-y)/max(.0001,d)
 glove.push({u,y,w,a,b,d,depth})
}
let contacts=0,checks=0,deep=0,worst=0,rim=0,example
const m=Array.from({length:15},()=>new Matrix4()),head=new Vector3()
const pose=new Matrix4()
function test(left,back){
 const x=shoreline.x+handwheel.x[1],z=shoreline.z+bearings[1]+handwheel.z
 const p={mode:'walk',x:x+left,z:z+back,y:shoreline.y+1.72,yaw:Math.atan2(-left,back),pitch:-.73,now:11.004,vy:0,bob:0}
 const h=faceTrail(p)
 const lines=stationOrder()
 for(let n=0;n<2;n++){
   if(n)p.now+=.38
   assert(rackAction(p,lines)?.use()&&p.valveHand)
   const stroke=p.valveHand,rate=120
   for(let k=0;k<=Math.ceil(rate*(reachTime+turnTime+releaseTime));k++){
     const t=k/rate-reachTime
     p.now=stroke.at+t
     drawTool(h,false,p.now)
     head.set(p.x,p.y,p.z)
     hikePose(m,p,p.now)
     fitShoulders(p,m,head,null)
     if(!turnHandle(p,m,p.now))continue
     const a=lines[1].loss(p.now,0)*handwheel.angle
     const hx=handwheel.r*cos(a),hy=handwheel.r*sin(a)
     const e=pose.makeRotationY(Math.PI-h.heading).setPosition(left,-handwheel.y,back).multiply(m[11]).elements
     const clear=.029+(.0187-.029)*stroke.pressure
     let near=0
     for(let j=0;j<glove.length;j++){
       const g=glove[j]
       const extra=max(0,clear-.00127-.91*g.d)*g.depth
       const x=g.u+g.a*extra,y=g.y,z=g.w+g.b*extra
       checks++
       const Z=e[2]*x+e[6]*y+e[10]*z+e[14]
       if(Z>.097||Z<-.04)continue
       const X=e[0]*x+e[4]*y+e[8]*z+e[12],Y=e[1]*x+e[5]*y+e[9]*z+e[13]
       const dr=sqrt(X*X+Y*Y)-handwheel.r
       rim=max(rim,.0146-sqrt(dr*dr+Z*Z))
       const dx=X-hx,dy=Y-hy,r=sqrt(dx*dx+dy*dy)
       if(r>.023||Z<.02||Z>.089)continue
       const radius=Z>.083?.0184-.006*(Z-.083)/.006:Z>.077?.0184:Z>.062?.0176+.0007*(Z-.062)/.015:Z>.041?.0176:Z>.031?.018:.012
       const into=radius-r
       if(abs(into)<.00133)near++
       if(into>.001)deep++
       if(into>worst){worst=into;example={left,back,k,j,Z,r}}
     }
     if(t>.006&&t<turnTime-.006){
       assert(near>0)
       contacts+=near
     }
   }
 }
}
for(let [x,z] of [[-.202,.47],[-.16,.518],[-.256,.462],[.0,.50],[.043,.508],[-.063,.397]])test(x,z)
console.log({checks,contacts,deep,worst,rim,example})
assert(!deep&&rim<.0001&&contacts>10000)
