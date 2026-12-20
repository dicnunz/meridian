import * as T from 'three'
import {clamp,mix,smooth} from '../land.js'
import {lawn} from './toss.js'
import {limbs} from './points.js'
const {cos,sin,PI}=Math
const stroke=new T.Vector3(),palm=new T.Vector3(),mouth=new T.Vector3()
const elbow=new T.Vector3(),wrist=new T.Vector3(),shoulder=new T.Vector3()
const axis=new T.Vector3(),anchor=new T.Vector3(),point=new T.Vector3()
const local=new T.Vector3(),finger=new T.Vector3()
const rest=new T.Vector3(0,-1,0),quat=new T.Quaternion(),turn=new T.Euler()
const up=new T.Matrix4().makeBasis(
 new T.Vector3(0,1,0),new T.Vector3(0,0,1),new T.Vector3(1,0,0))
const rise=new T.Matrix4(),orient=new T.Matrix4()
function bone(m,from,to){
 axis.subVectors(to,from).normalize()
 m.makeRotationFromQuaternion(quat.setFromUnitVectors(rest,axis)).setPosition(from)
}
// The handler uses the traveller's actual hand, cuff and chosen jacket.
// Compute contact after posing the dog so a stroke and a lifted paw keep
// their point of contact even when the animal tilts or rolls its head.
export function presentHand(m,body,arm,toy,treat){
 const {s,d,phase,stick,reach,press,free,age:t}=m
 const {c,s:b}=s
 const gate=lawn(s,0,s.gate)
 anchor.set(gate.x,s.field(gate.x,gate.z),gate.z)
 const active=press>.003||reach>.002
 const j=body.userData.joints
 const place=(p,k,x,y,z)=>{
    p.set(x,y,z).applyMatrix4(j[k]).multiplyScalar(d.size).applyQuaternion(body.quaternion).add(body.position)
 }
 function fromWorld(to,p) {
    const dx=p.x-anchor.x,dz=p.z-anchor.z
    return to.set(dx*c-dz*b,p.y-anchor.y,dz*c+dx*b)
 }
 function toWorld(to,p){
    const x=p.x,z=p.z
    to.set(x*c+z*b,p.y,z*c-x*b).add(anchor)
 }
 const serve=phase==='aim'||phase==='wind'
 const give=phase==='give'
 place(mouth,3,0,.602,.561)
 if(arm&&active){
    arm.visible=true
    arm.position.copy(anchor)
    arm.rotation.y=s.a
    const h=arm.userData.joints
    let grip=.076,roll=0,yaw=.373,tip=-.077
    // Lightly cup a ball or biscuit. The palm starts below the view.
    const swing=phase==='run'?1:m.throw
    palm.set(.272,-.133,-.213)
    finger.set(.024,-.091,0)
    if(serve||phase==='run'){
       const yo=m.up
       const release=smooth(.191,1,swing)
       const high=.487+.918*yo
       const span=mix(-.324,-.397,release)
       palm.set(.296+.142*sin(swing*PI),mix(high,1.221,release),span+.074*sin(swing*PI))
       palm.y+=.117*sin(swing*PI)
       finger.set(.0536,-.0874,0)
       grip=.774-.485*release
       roll=-.286*(1-release)
       tip=.319*release
       if(phase==='run'){
          palm.z-=.258*smooth(0,.341,t)
          palm.y-=.164*smooth(0,.34,t)
          grip*=1-smooth(0,.153,t)
          tip+=.727*smooth(0,.281,t)
       }
    }else if(give){
       fromWorld(stroke,mouth)
       // Take the ball under the chin and let it roll into the palm.
       palm.set(.294,.473,-.346).lerp(stroke,reach)
       palm.y-=.016*(1-m.hand)*reach
       finger.set(.0544,-.094,.001)
       grip=.111+.642*m.hand
       yaw=.188
    }else if(phase==='paw'){
       const p=limbs[1][3]
       place(stroke,21,p[0],.014,p[2]+.024)
       fromWorld(stroke,stroke)
       // Keep the hand waiting until the paw comes up.
       stroke.y=(Math.max(.224*d.size,stroke.y)-.014)
       stroke.z=Math.max(-.662*d.size,stroke.z)
       palm.set(.317,.182,-.34).lerp(stroke,reach)
       finger.set(.0196,-.079,0)
       yaw=.24
       grip=.173
    }else if(phase==='pet'){
       const wag=m.pet*(.5+.5*sin(8.461*t))
       place(stroke,3,.037-.018*wag,.766+.004*sin(t*5.619),.421-.091*wag)
       fromWorld(stroke,stroke)
       palm.set(.361,.801,-.419).lerp(stroke,reach)
       palm.y+=.163*sin(reach*PI)
       finger.set(.018,-.089,-.008)
       yaw=.384
       tip=.093+.112*wag
       roll=PI-.228
       grip=.144+.068*wag
    }else if(phase==='treat'){
       place(stroke,4,0,.604,.582)
       fromWorld(stroke,stroke)
       stroke.z+=.058
       stroke.y-=.019
       palm.set(.293,.416,-.331).lerp(stroke,reach)
       finger.set(.022,-.091,0)
       tip=.066
       grip=.173
    }
    // Fold behind the camera as the hand leaves the shot.
    palm.x+=.219*(1-press)
    palm.y-=.721*(1-press)
    palm.z+=.126*(1-press)
    rise.makeRotationFromEuler(turn.set(tip,yaw,roll,'YXZ'))
    orient.multiplyMatrices(rise,up)
    wrist.copy(palm).sub(local.copy(finger).applyMatrix4(orient))
    h[11].copy(orient).setPosition(wrist)
    elbow.set(.117,-.111,.205).normalize().multiplyScalar(.259).add(wrist)
    shoulder.set(.077,.062,.273).normalize().multiplyScalar(.303).add(elbow)
    bone(h[10],elbow,wrist)
    bone(h[9],shoulder,elbow)
    h.grasp=grip
    toWorld(point,palm)
    if(phase==='treat'&&t<1.264){
       const nibble=smooth(.914,1.273,t)
       treat.visible=true
       treat.position.copy(point)
       treat.position.y+=.006
       treat.position.lerp(mouth,nibble)
       treat.rotation.set(-PI*.5,s.a+.278,.146,'YXZ')
       treat.scale.setScalar(1-.82*nibble)
    }
 }
 if(serve&&active){
    toy.position.copy(point)
    toy.visible=true
    toy.rotation.set(m.time,.361,s.a)
 }
 if(free||stick>.001){
    toy.visible=true
    toy.position.set(m.ball.x,m.ball.y,m.ball.z).lerp(mouth,stick)
    if(give&&active)toy.position.lerp(point,m.hand)
    toy.rotation.set(m.ball.spin*.563,s.a+m.ball.spin*.127,m.ball.spin*.793)
 }
 if(give){
    toy.visible=active||m.hand<.99
 }
}
