import * as T from 'three'
import {orthographicSun} from './transfer.js'
import {detailLeaf} from './leaves.js'
import {crop,fullRange} from './sections.js'
import {chooseSet} from './locker.js'

// The site projection shares a texel across several centimetres at a
// time. Near a fitting, draw only the solid hand-scale parts once more
// on a short, world-stabilised section. Keeping sash and roof shadows
// on the broad source preserves their penumbra on the surfaces below.
const fittings=new Set(['conductors','maintenance','troubleLight','watchOffice','changing','restore','toolRack','twill','drill','switchgear','lockers','electrics','delivery','instruments',
  'windfallSouth','windfallNorth','lighting','dropCord','raceScreens','workshop','repairLine','toolSteel','unloading','stores','wiping','steps','fenders',
  'entrance','gullies','strainers','screen','porte','dispatch','pipework','consignment','dressing',
  'jetty','gangway','landing','wrap','ironheads','northWall'])
export function closeSun(u,scene,objects,depth,size){
 const extent=3.15,grid=2*extent/Math.max(1,size)
 const bias=new T.Matrix4().makeScale(.5,.5,.5).setPosition(.5,.5,.5)
 const cam=new T.OrthographicCamera(-extent,extent,extent,-extent,.1,10.1)
 const last=new T.Vector3(1e4,0,0),direction=new T.Vector3()
 const offset=new T.Vector3(),basis=new T.Vector3()
 const eligible=objects.filter(o=>o.userData.options.custody||fittings.has(o.name))
 const relevant=eligible.filter(o=>!['lighting','raceScreens','delivery','fenders','windfallNorth','windfallSouth','dressing','northWall'].includes(o.name))
 const tested=new Set(eligible)
 const clip=new T.Frustum(),pm=new T.Matrix4()
 const stats={visits:0,passes:0,draws:0,arcs:0}
 // Use the comparison texture for the daylight contact pass or for
 // lightning, whichever is active. Preserve the large shadow map of the
 // sun at all times. No extra texture unit or recompile on a flash.
 const field=orthographicSun(size||832)
 const {target}=field
 target.depthTexture.name='Fitting and arc shade'
 const arc={foundryFrame:u.detailFrame,quaySun:u.toolSun,siteMetric:u.arcMetric}
 const arcRay=new T.Vector3(),previousRay=new T.Vector3()
 let sampled=-1e5
 function castArc(renderer,pulse,leafDepth,fast){
    const time=u.clock.value
    arcRay.set(pulse.x,pulse.y,pulse.z).normalize()
    u.arcLight.value.set(arcRay.x,arcRay.y,arcRay.z,pulse.w)
    u.toolSun.value=target.depthTexture
    const fresh=time>=sampled&&time-sampled<(fast?.174:.092)&&
      previousRay.distanceToSquared(arcRay)<.000027
    if(fresh){
       u.arcLight.value.set(previousRay.x,previousRay.y,previousRay.z,pulse.w)
       return false
    }
    // During the very short exposure, freeze at the angle used for
    // this depth pass so that a nearby observer cannot slide its penumbra.
    field.fit(arcRay,arc)
    const states=[]
    for(const o of objects){
       const g=o.geometry
       states.push([o.visible,o.material,g.drawRange.start,g.drawRange.count,g.userData.bank])
       const opt=o.userData.options
       o.visible=!opt.transparent&&!opt.liquid
       if(!o.visible)continue
       if(opt.leaf)detailLeaf(g,false)
       if(opt.custody)chooseSet(g,1)
       else fullRange(g)
       o.material=opt.leaf?leafDepth:depth
    }
    // The next close-up must restore both the matrix and its data.
    last.set(1e4,0,0)
    const old=renderer.info.render.calls
    renderer.setRenderTarget(target)
    try{
      renderer.render(scene,field.cam)
      stats.draws+=Math.max(0,renderer.info.render.calls-old)
      stats.arcs++
      sampled=time
      previousRay.copy(arcRay)
    }finally{
      restore(states)
    }
    return true
 }
 function restore(states){
   objects.forEach((o,i)=>{
     const [visible,material,start,count,bank]=states[i]
     o.geometry.userData.bank=bank
     o.visible=visible
     o.material=material
     o.geometry.setDrawRange(start,count)
   })
 }
 function fit(eye,sun){
   cam.position.copy(eye).addScaledVector(sun,5.1)
   cam.lookAt(eye)
   cam.updateMatrixWorld()
   offset.set(0,0,0)
   for(let i=0;i<2;i++){
     basis.setFromMatrixColumn(cam.matrixWorld,i)
     const d=basis.dot(eye)
     offset.addScaledVector(basis,grid*Math.round(d/grid)-d)
   }
   cam.position.add(offset)
   cam.updateMatrixWorld()
   u.detailFrame.value.copy(bias).multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse)
 }
 function update(renderer,eye,sun,pulse,leafDepth,fast=false){
   stats.visits++
   // Bind a valid depth texture even when the fine projection is off.
   // In particular the first frame may open in a different building.
   u.closeRadius.value=0
   u.toolSun.value=u.quaySun.value
   if(pulse?.w>.001&&pulse.y>0&&eye.lengthSq()<155.*155.)return castArc(renderer,pulse,leafDepth,fast)
   u.arcLight.value.set(0,1,0,0)
   sampled=-1e5
   if(!size||u.day.value<=.0001||eye.z< -32||eye.z>43||eye.y>8)return false
   if(!relevant.some(o=>o.geometry.boundingBox?.distanceToPoint(eye)<3.94))return false
   u.toolSun.value=target.depthTexture
   u.closeRadius.value=1/size
   if(last.distanceToSquared(eye)<.34&&direction.distanceToSquared(sun)<3.1e-8)return false
   fit(eye,sun)
   clip.setFromProjectionMatrix(pm.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse))
   const states=[]
   for(const o of objects){
     states.push([o.visible,o.material,o.geometry.drawRange.start,o.geometry.drawRange.count,o.geometry.userData.bank])
     o.visible=tested.has(o)&&o.geometry.boundingBox.distanceToPoint(eye)<6.2
     if(o.visible){
       o.material=depth
       if(o.userData.options.custody)chooseSet(o.geometry,0)
       o.visible=crop(o.geometry,clip)
     }
   }
   const old=renderer.info.render.calls
   renderer.setRenderTarget(target)
   try{
     renderer.render(scene,cam)
     stats.draws+=Math.max(0,renderer.info.render.calls-old)
     stats.passes++
     direction.copy(sun)
     last.copy(eye)
   }finally{
     restore(states)
   }
   return true
 }
 return {stats,update,dispose:()=>target?.dispose()}
}
