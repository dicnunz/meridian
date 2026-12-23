// Test the swept velocity separately from the colour reconstruction.
// World and station tangent frames are deliberately different here.
import assert from 'node:assert/strict'
import {Vector4,Vector3,Matrix4,PerspectiveCamera,Matrix3} from 'three'
import {eyeBridge} from '../../src/travelLens.js'
import {flyExposure,previousAngles} from '../../src/valley/flyLens.js'
import {stationOrder} from '../../src/works/admission.js'
import {driveCycle,rates} from '../../src/works/wattPlan.js'
import {shoreline,bearings} from '../../src/works/bounds.js'
import {shaftHeight} from '../../src/works/crank.js'
import {driver} from '../../src/works/flywheel.js'
import {M} from '../../src/works/material.js'
import {Casting,stride} from '../../src/works/casting.js'
const at=new Vector4()
const drive=stationOrder()
const current=new Float32Array(16),old=new Float32Array(16)
const uniforms={},lens=flyExposure(uniforms,eyeBridge)
const camera=new PerspectiveCamera(63,16/9,.02,20000)
const eye=new Vector3(43.53,4.68,-25811.58)
const org=new Vector3(shoreline.x-.386,shoreline.y+shaftHeight,shoreline.z)
let phaseError=0,maxTravel=0,systemError=0,chordError=0,samples=0
const rig=new Casting()
driver(rig,0,M.flywheel)
const wheel=rig.finish().find(v=>v.name==='rotor')
const sites=[]
for(let i=0;i<wheel.data.length;i+=stride){
 const [x,y,z]=wheel.data.subarray(i,i+3)
 sites.push([x+.386,y-shaftHeight,z])
}
const u=new Vector3(),v=new Vector3(),delta=new Vector3(),target=new Vector3()
const local=new Matrix4(),turn=new Matrix3()
const cameraFromPlant=new Matrix4()
for(let i=0;i<drive.length;i++)if(drive[i]){
 drive[i].set(2.081)
 drive[i].set(11.747+i*.28)
}
let distances=[1/12,1/15,1/24,1/30,1/48,1/60,1/120,1/144]
for(let dt of distances)for(let h=0;h<193;h++){
 const t=1.43+h*.1092
 const j=h%4
 previousAngles(at,t,t-dt,drive)
 const before=drive[j]?.clock(t-dt)??t-dt
 const now=drive[j]?.clock(t)??t
 driveCycle(current,j,now,0)
 driveCycle(old,j,before,0)
 const a=at.getComponent(j)
 assert(a<=1e-10&&Math.abs(a)<=Math.abs(rates[j]*dt)+1e-10)
 if(t>8.32&&t<11.741)assert(Math.abs(a)<1e-10)
 const difference=current[4*j]+a-old[4*j]
 phaseError=Math.max(phaseError,Math.abs(Math.atan2(Math.sin(difference),Math.cos(difference))))
 // Compare the shader's projected displacement with a separately
 // calculated pair of machine transforms in the camera frame.
 eye.set(shoreline.x+(h%2?-1:1)*(1.796+(h%37)*.229),shoreline.y+1.756+.11*Math.sin(h),
   shoreline.z+bearings[j]+2.313*Math.cos(h*.837))
 camera.rotation.set(.07*Math.sin(h),h%2?-1.376:1.501,.025*Math.sin(h*.519),'YXZ')
 camera.updateMatrixWorld()
 lens.prepare(camera,eye,t,t-dt,true)
 assert(uniforms.inWheelhouse.value)
 const space=uniforms.spindleSpace.value
 eyeBridge(local,eye,org)
 cameraFromPlant.multiplyMatrices(camera.matrixWorldInverse,local)
 turn.setFromMatrix4(space).transpose()
 const x=a*(1-a*a/6),m=-.5*a*a
 for(let k=h%7;k<sites.length;k+=113){
   const [px,py,pz]=sites[k]
   let s=Math.sin(current[4*j]),c=Math.cos(current[4*j])
   u.set(px,c*py-s*pz,bearings[j]+s*py+c*pz).applyMatrix4(cameraFromPlant)
   s=Math.sin(old[4*j]);c=Math.cos(old[4*j])
   target.set(px,c*py-s*pz,bearings[j]+s*py+c*pz).applyMatrix4(cameraFromPlant)
   v.copy(u).applyMatrix4(space)
   v.z-=bearings[j]
   delta.set(0,m*v.y-x*v.z,x*v.y+m*v.z).applyMatrix3(turn)
   maxTravel=Math.max(maxTravel,delta.length())
   chordError=Math.max(chordError,Math.abs(delta.length()-2*Math.abs(Math.sin(a*.5))*Math.hypot(py,pz)))
   systemError=Math.max(systemError,target.distanceTo(u.add(delta)))
   samples++
 }
}
assert(!lens.prepare(camera,eye,999,1,false))
assert.equal(uniforms.inWheelhouse.value,false)
assert(!lens.prepare(camera,new Vector3(0,0,0),56,55,true))
assert.equal(uniforms.inWheelhouse.value,false)
assert(phaseError<.000001)
assert(chordError<.00002&&systemError<.000024)
console.log({vertices:sites.length,samples,phaseError,maxTravel,systemError,chordError})
