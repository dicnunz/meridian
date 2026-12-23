import * as T from 'three'
import { wrap } from '../land.js'
import { mesh, shader, U } from '../render.js'
import { recent, scatterLimit } from './grains.js'

import { contactVertex, contactFragment } from './contactLight.js'

// Only the active particles are submitted. Blend their short image
// footprints in scene light. The exposure stretch follows the actual
// projected motion and preserves brightness of small particles.
export function soleContact(){
 const carrier=new T.PlaneGeometry(2,2),scene=new T.InstancedBufferGeometry()
 scene.setIndex(carrier.index)
 scene.setAttribute('position',carrier.attributes.position)
 const attribute=name=>{
   const data=new T.InstancedBufferAttribute(new Float32Array(scatterLimit*4),4)
   data.setUsage(T.DynamicDrawUsage)
   scene.setAttribute(name,data)
   return data
 }
 const loc=attribute('flying'),velocity=attribute('drift'),particle=attribute('facet')
 const inputs=[loc,velocity,particle]
 const m=shader(contactVertex,contactFragment,{side:T.DoubleSide,transparent:true,forceSinglePass:true,depthWrite:false})
 const batch=mesh(scene,m,2.02)
 batch.userData.always=true
 batch.userData.kind='weather'
 batch.name='Path dust and spray'
 batch.visible=false
 scene.instanceCount=0
 const eye=U.eye.value
 let i=0
 function put(x,y,z,r,vx,vy,vz,kind,alpha,colour,spin,flat){
   if(i>=scatterLimit)return
   loc.setXYZW(i,wrap(x-eye.x),y-eye.y,z-eye.z,r)
   velocity.setXYZW(i,vx,vy,vz,kind)
   particle.setXYZW(i,alpha,colour,spin,flat)
   i++
 }
 return (p,fast)=>{
    i=0
    U.wakeCount.value=p.mode==='walk'&&!p.pod&&!p.dive?
       recent(eye,U.clock.value,U.heelMark.value,U.toeMark.value,put,fast):0
    batch.visible=i>0
    scene.instanceCount=i
    if(i===0)return
    for(const input of inputs){
       input.clearUpdateRanges()
       input.addUpdateRange(0,i*4)
       input.needsUpdate=true
    }
 }
}
