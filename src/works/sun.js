import * as T from 'three'
import {fullRange} from './sections.js'
import {chooseSet} from './locker.js'
import {detailLeaf} from './leaves.js'

// The static chart is valid for the whole site, from every eye position.
// Reuse its depth to keep the same sun-occlusion test for steelwork, steam,
// dust, foliage and the moving cranks. No additional sampler per fragment.
export function stationShadow(shadow,u,local,objects,depth,leafDepth,level,escort){
 const dir=new T.Vector3(0,-4,0)
 const {target,cam}=shadow
 const base=level<2?target.clone():null
 if(base){
   base.depthTexture.name='Intake fixed depth'
   base.texture.name='Intake fixed'
 }
 target.texture.name='Intake direct'
 let previous=-1e7,nearLast=false
 const counts={static:0,moving:0}
 function render(renderer,buffer,fixed,near){
   for(const o of objects){
     const a=o.userData.options
     const moves=a.animated||a.leaf||a.sway
     o.visible=!a.transparent&&!a.liquid&&(fixed==null||fixed!==!!moves)
     if(!o.visible)continue
     if(a.leaf)detailLeaf(o.geometry,false)
     if(a.custody)chooseSet(o.geometry,near?1:2)
     else fullRange(o.geometry)
     o.material=a.leaf?leafDepth:depth
   }
   renderer.setRenderTarget(buffer)
   if(fixed===true||!escort)renderer.render(local,cam)
   else escort.render(renderer,cam)
 }
 function update(renderer,now,fast,d){
   // Initialise the shared comparison texture once even on a night
   // start. No animated silhouette is needed without a solar source.
   if(counts.moving&&u.day.value<=.0001&&u.worksState.value.z<.5)return false
   const near=d<(nearLast?58:55)
   const refresh=nearLast!==near||dir.distanceToSquared(u.sun.value)>7.32e-8
   const hz=!near?(d>110?1.38:4.6):fast?30:75
   if(!refresh&&now>=previous&&now-previous<.951/hz)return false
   if(refresh||!base){
     shadow.fit(u.sun.value,u)
     dir.copy(u.sun.value)
     nearLast=near
     counts.static++
     if(base){
       renderer.initRenderTarget(target)
       render(renderer,base,true,near)
     }
   }
   const clear=renderer.autoClear
   if(base){
     renderer.setRenderTarget(null)
     renderer.copyTextureToTexture(base.depthTexture,target.depthTexture)
     renderer.autoClear=false
   }
   try{
     render(renderer,target,base?false:null,near)
     counts.moving++
   }finally{
     renderer.autoClear=clear
     for(const o of objects)o.material=o.userData.base
   }
   previous=now
   return true
 }
 return {counts,update,dispose(){base?.dispose()}}
}
