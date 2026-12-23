import * as T from 'three'
import {trunnion} from './ventPlan.js'
import {shoreline,apron} from './bounds.js'

// Cull long batches by all six support planes in the tangent frame of
// the eye. Each axis has a monotone projection across this narrow tract
// except height at the tangent, which we must check separately.
const R=15000
export function eyeBox(box,dx,dy,dz,local,fat=.04){
 const low=local.min,high=local.max,x0=(dx+low.x)/R,x1=(dx+high.x)/R
 const ax=Math.sin(x0),bx=Math.sin(x1),a=Math.cos(x0),b=Math.cos(x1)
 const far=R-shoreline.y-low.y,near=R-shoreline.y-high.y
 const foot=x0<0&&x1>0?1:Math.max(a,b),crown=Math.min(a,b)
 box.min.set(Math.min(ax*far,ax*near)-fat,dy+low.y+far*(1-foot)-fat,dz+low.z-fat)
 box.max.set(Math.max(bx*far,bx*near)+fat,dy+high.y+near*(1-crown)+fat,dz+high.z+fat)
 return box
}
export function spaceForMotion(geometry,options){
 if(options.drift)return geometry.boundingBox
 const b=geometry.boundingBox.clone()
 if(options.animated){
   if(geometry.name==='oscillator'||geometry.name==='vanes'){
     // All four corners turn about the stem. The front rolled hoop
     // describes a larger horizontal circle than the visible blade.
     b.setFromCenterAndSize(new T.Vector3(...trunnion),new T.Vector3(.674,.531,.674))
   }else if(geometry.name==='extractors'){
     // Allow the whole swept disk, regardless of blade count.
     b.expandByVector(new T.Vector3(.31,.31,.012))
   }else if(geometry.name==='governors'){
     if(geometry.userData.sections){
       for(let cell of geometry.userData.sections[0])b.union(cell.local)
     }else b.expandByVector(new T.Vector3(.434,1.012,.722))
   }else if(geometry.name==='rotor'){
     // The full wheel has already been swept. Allow for its crosshead.
     b.expandByVector(new T.Vector3(.048,.18,.18))
   }else b.expandByVector(new T.Vector3(.048,1.53,.81))
 }
 if(options.sway)b.expandByScalar(.154)
 if(options.liquid)b.expandByVector(new T.Vector3(.87,.53,.87))
 return b
}

// Consecutive shoots share an outline and can move between the detailed
// and the reduced profiles together. Never discard a whole plant merely
// because its roots or the window it spans are behind the camera.
export function windowGroups(parts){
 const result=[]
 for(const part of parts){
   if(!part.options.leaf||part.name!=='garden'&&!part.options.drift&&!part.options.canopy){result.push(part);continue}
   const spans=new Map()
   const data=part.data
   for(let offset=0;offset<data.length;offset+=16){
     const row=Math.floor(data[offset+2]/7.2+(part.options.canopy?.5:0))
     const span=spans.get(row)||[]
     for(let i=offset;i<offset+16;i++)span.push(data[i])
     spans.set(row,span)
   }
   for(let [row,span] of spans){
     result.push({name:part.name+((part.options.drift?4:3)+row),data:new Float32Array(span),options:part.options})
   }
 }
 return result
}

const tiles=new T.Box3(new T.Vector3(-10.903,-1.176,-25.57),new T.Vector3(10.903,.468,25.57))
const outside=new T.Box3(new T.Vector3(apron.west,-.034,apron.top),new T.Vector3(apron.east,.035,apron.bottom))
export function roomMirror(){
 const matrix=new T.Matrix4(),clip=new T.Frustum(),origin=new T.Matrix4()
 return (camera,eye,quay=false)=>{
   // All four far-plane rays may point above a horizontal mirror.
   // Frustum vs. a wide flat box alone cannot always exclude that case.
   const q=camera.matrixWorld.elements,f=camera.projectionMatrix.elements
   if(eye.y>.468&&-q[9]>Math.abs(q[1]/f[0])+Math.abs(q[5]/f[5])+.001)return false
   matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
   matrix.multiply(origin.makeTranslation(-eye.x,-eye.y,-eye.z))
   clip.setFromProjectionMatrix(matrix)
   return clip.intersectsBox(tiles)||(quay&&clip.intersectsBox(outside))
 }
}
