// Motion of the running rims. Recover a point in the plant, wind it
// back by the actual interval travelled, and transform the displacement
// only. The ray already has a path for the camera's own movement.
import {Matrix4,Vector3,Vector4} from 'three'
import {shoreline,bearings} from '../works/bounds.js'
import {shaftHeight,rates} from '../works/crank.js'
import {admissions} from '../works/admission.js'

const centre=-.386
const pivot={x:shoreline.x+centre,y:shoreline.y+shaftHeight,z:shoreline.z}
export function previousAngles(result,now,before,control=admissions){
 for(let i=0;i<4;i++){
   const drive=control[i]
   result.setComponent(i,drive?(drive.clock(before)-drive.clock(now))*rates[i]:0)
 }
 return result
}
export function flyExposure(uniforms,bridge){
 const view=new Matrix4(),origin=new Vector3(),arc=new Vector4()
 uniforms.inWheelhouse={value:false}
 uniforms.spindleSpace={value:view}
 uniforms.sweepRadians={value:arc}
 function prepare(camera,eye,now,prev,accept){
   uniforms.inWheelhouse.value=false
   if(!accept||Math.abs(eye.x-pivot.x)>13.24||Math.abs(eye.z-pivot.z)>26.32||
      eye.y<shoreline.y-.41||eye.y>shoreline.y+9.541)return false
   previousAngles(arc,now,prev)
   bridge(view,pivot,eye).multiply(camera.matrixWorld)
   uniforms.inWheelhouse.value=true
   // An observer standing still near a running wheel can see the
   // motion in the rim too. Skip the pass for a stationary machine,
   // long sight lines or a wheel outside the projected frame.
   const p=camera.projectionMatrix.elements
   for(let i=0;i<4;i++){
      if(Math.abs(arc.getComponent(i))<.00015)continue
      origin.set(pivot.x-eye.x,pivot.y-eye.y,bearings[i]+pivot.z-eye.z)
      if(origin.lengthSq()>98)continue
      origin.applyMatrix4(camera.matrixWorldInverse)
      if(origin.z<1.312&&Math.abs(origin.x)<Math.max(0,-origin.z)/p[0]+3.22&&
        Math.abs(origin.y)<Math.max(0,-origin.z)/p[5]+3.22)return true
   }
   return false
 }
 return {prepare}
}

export const flyMotion=`
uniform mat4 spindleSpace;
uniform vec4 sweepRadians;
uniform bool inWheelhouse;
vec3 previousRotor(vec3 cameraPoint,float margin){
 if(!inWheelhouse||cameraPoint.z< -21.5)return cameraPoint;
 vec3 p=(spindleSpace*vec4(cameraPoint,1.)).xyz;
 if(abs(p.x)>.61||abs(p.y)>3.53||abs(p.z)>17.91)return cameraPoint;
 int j=clamp(int(floor((p.z+19.2)/9.6)),0,3);
 float a=sweepRadians[j];
 vec2 r=p.yz-vec2(0.,float(j)*9.6-14.4);
 float rho=length(r);
 // The rim is 516 mm thick. The swept spoke section tapers to
 // 210 mm. Include the uncertainty in 8-bit log depth, projected
 // onto the shaft. The stone plinth and rail stay fixed.
 float hx=.166+.11*smoothstep(2.414,2.80,rho);
 float radial=1.-smoothstep(3.114,3.141+min(.28,margin),rho);
 float cone=abs(p.x-spindleSpace[3].x)*.024;
 float coverage=1.-smoothstep(hx+.013,hx+.029+min(.216,min(margin,cone+.024)),abs(p.x));
 float estimate=coverage*radial*(1.-smoothstep(12.8,21.5,-cameraPoint.z));
 float c=-.5*a*a,s=a*(1.-a*a/6.);
 vec3 off=vec3(0.,c*r.x-s*r.y,s*r.x+c*r.y);
 return cameraPoint+(off*mat3(spindleSpace))*estimate;
}
`
