import assert from 'node:assert/strict'
import {Euler,Matrix4,Vector3,Quaternion} from 'three'
import {umbrella,umbrellaHand,rainTilt} from '../../src/rainGear.js'
import {unfurl,carries} from '../../src/valley/parasol.js'
import {stride} from '../../src/borough/footways/gait.js'
import {smooth} from '../../src/land.js'
const {abs,hypot,min,max,cos,sin}=Math
const parts=Array.from({length:15},()=>new Matrix4())
const n=new Vector3(),head=new Vector3(),P=new Vector3(),angles=new Euler(),rot=new Quaternion()
let floor=Infinity,eye=Infinity,face=Infinity,faceAt,catchAt,groundAt,count=0
const cloth=umbrella(4,2),points=cloth.attributes.position.array,hinges=cloth.attributes.hinge.array
let coverage=0,naked=0,worst=0
for(let k=0;k<24;k++)for(let i=0;i<=72;i++){
  const phase=i/72,amount=smooth(0,.681,phase),fan=smooth(.542,1,phase),push=4*fan*(1-fan)
  for(let j=0;j<34;j++){
     const time=50+k*.079+i*.31+j*.109
     stride(parts,k,time,(j%9)*.201,.761*sin(time),{u:.08*sin(time*.756),v:.145*cos(time*.413)})
     const palm=umbrellaHand(parts,k,time,amount,push)
     rot.setFromEuler(rainTilt(angles,k,time,0,amount,fan,push))
     head.set(0,.163,.021).applyMatrix4(parts[2])
     const reach=.578+.422*amount
     for(let l=0;l<=12;l++){
        n.set(0,l*.091*reach,0).applyQuaternion(rot).add(palm)
        const grade=n.y-.08*sin(time*.756)*n.x-.145*cos(time*.413)*n.z
        if(grade<floor){floor=grade;groundAt=[k,i,j,phase,time]}
        let d=head.distanceTo(n)
        if(d<eye){eye=d;catchAt=[k,i,j,phase,time,l]}
     }
     if(j%8===0)for(let q=0;q<points.length;q+=15){
        const a=hinges[q]*(1-fan),height=points[q+1],radius=hinges[q+1]
        if(!radius)continue
        let y=1.037-((1.037-height)*cos(a)+radius*sin(a))
        let r=(radius*cos(a)-(1.037-height)*sin(a))/radius
        worst=max(worst,abs(radius*radius+(1.037-height)**2-((radius*r)**2+(1.037-y)**2)))
        n.set(points[q]*r,y*reach,points[q+2]*r).applyQuaternion(rot).add(palm)
        if(head.distanceTo(n)<face){face=head.distanceTo(n);faceAt=[k,i,j,q,time,n.toArray(),head.toArray(),r,phase,fan]}
        count++
     }
     if(i===72){
       P.set(0,1,0).applyQuaternion(rot)
       n.copy(head).sub(palm)
       const along=(1.037-P.dot(n))/P.y
       n.y+=along
       n.addScaledVector(P,-1.037)
       if(n.length()>.536)naked++
       coverage=max(coverage,n.length())
     }
  }
}
const poses=24*73*34
const names=new Set(),lowers=new Set(),wardrobe=unfurl()
let accepted=0,rate=0
for(let id=1;id<=680;id++){
   if(!carries(id))continue
   accepted++
   let stage=0,up=false
   for(let step=0;step<1860;step++){
     const t=step/60
     const w=wardrobe.attend(id,t,t<1?0:t<6?.81:0,.701,.747,0)
     assert(w)
     rate=max(rate,60*abs(w.phase-stage))
     if(w.open&&!up){names.add(step);up=true}
     if(up&&!w.open)lowers.add(step)
     if(t>5.81&&t<6)assert.equal(w.phase,1)
     stage=w.phase
   }
   assert(stage===0)
}
wardrobe.trim(33)
assert.equal(wardrobe.count(),0)
console.log({poses,count,worst,floor,eye,face,faceAt,catchAt,groundAt,coverage,naked,accepted,rate,openingFrames:names.size,closingFrames:lowers.size})
assert(rate<=1.14&&names.size>120&&lowers.size>274)
assert(naked===0&&floor>.037&&eye>.179&&face>.171&&worst<1e-10)
