// A contact field in the frame of the glass. The 60 Hz integrator
// never follows the camera. Only rasterisation and upload have a
// distance and device budget.
import * as T from 'three'
import {Runnels} from './runnels.js'

export function paneInputs(){
 return {
   rainFilm:{value:null},paneCopy:{value:null},
   paneLevel:{value:new T.Vector4()},paneAxis:{value:new T.Vector2()}
 }
}

// Borrow the colour that is *already* behind this draw, before the
// window blends. Avoid another geometry, lighting or post process pass.
// Same size and internal format are required for an MSAA resolve.
export function behindGlass(){
 let copy=null
 function dispose(){
   copy?.dispose()
   copy=null
 }
 function read(renderer){
   const source=renderer.getRenderTarget()
   if(source&&(source.textures.length!==1||source.isWebGLCubeRenderTarget||source.texture.format!==T.RGBAFormat))return null
   const gl=renderer.getContext()
   const w=source?.width??gl.drawingBufferWidth,h=source?.height??gl.drawingBufferHeight
   const type=source?.texture.type??T.UnsignedByteType
   if(!w||!h)return null
   if(!copy||copy.width!==w||copy.height!==h||copy.texture.type!==type){
     dispose()
     copy=new T.WebGLRenderTarget(w,h,{
       depthBuffer:false,stencilBuffer:false,samples:0,type,
       generateMipmaps:false,minFilter:T.LinearFilter,magFilter:T.LinearFilter
     })
     copy.texture.name='Meridian window transmission'
   }
   // initRenderTarget temporarily binds its own framebuffer on first
   // use and again after a WebGL context restore.
   if(!renderer.properties.get(copy).__webglFramebuffer){
     renderer.initRenderTarget(copy)
     renderer.setRenderTarget(source)
   }
   const physical=source&&renderer.properties.get(source)
   const from=physical&&(physical.__webglMultisampledFramebuffer||physical.__webglFramebuffer)
   const to=renderer.properties.get(copy).__webglFramebuffer
   if(source&&!from||Array.isArray(from)||!to)return null
   // Only the draw binding is redirected. Keep the renderer's state
   // cache valid by restoring both endpoints to the live target.
   gl.bindFramebuffer(gl.READ_FRAMEBUFFER,from)
   gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,to)
   gl.blitFramebuffer(0,0,w,h,0,0,w,h,gl.COLOR_BUFFER_BIT,gl.NEAREST)
   gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,from)
   return copy
 }
 return {read,dispose}
}
export function rainGlass(u,level=0,seed=12527,roller=null){
 let film,clock=-1,printed=-1,acc=0,tex
 const side=level===2?512:1024
 const copy=behindGlass(),state=u.paneLevel.value
 let damp=0
 const hide=()=>{state.set(0,0,0,0)}
 function release(){
   tex?.dispose()
   copy.dispose()
   u.rainFilm.value=u.paneCopy.value=tex=film=null
   clock=printed=-1
   hide()
 }
 function attend(t,rain,d){
   if(d>7.5){if(film&&Math.abs(t-clock)>6)release();return false}
   if(!rain&&!film)return false
   const jump=clock<0||t<clock-1.e-6||t-clock>.581
   if(jump){
     if(!rain){if(film)release();return false}
     if(!film){
       film=new Runnels(seed,roller)
       tex=new T.DataTexture(new Uint8Array(side*side),side,side,T.RedFormat)
       tex.wrapS=tex.wrapT=T.RepeatWrapping
       tex.generateMipmaps=true
       tex.magFilter=T.LinearFilter
       tex.minFilter=T.LinearMipmapLinearFilter
       tex.name='Window bead height'
       u.rainFilm.value=tex
     }
     const ticks=level===2?8:19
     film.reset(rain,t-ticks/60)
     for(let i=0;i<ticks;i++)film.step(rain)
     acc=0;printed=-1;damp=rain
   }else{
     const dt=Math.max(0,t-clock)
     damp=Math.max(rain,damp*Math.exp(-dt*.178))
     acc+=dt*60
     // Cap catch-up on slow frames. Avoid paying a backlog of dozens
     // of physics ticks simply because the camera returned to glass.
     if(acc>6){film.t=t-.1;acc=6}
     while(acc>=1-1.e-7){film.step(rain);acc--}
   }
   clock=t
   if(!rain&&(damp<.006||!film.count&&film.mark===film.tail)){release();return false}
   const fps=(level===2?20:roller?60:30)/(d<1.8?1:d<4?2:4)
   if(printed<0||t-printed>=1/fps-.00001){
      film.paint(tex.image.data)
      tex.needsUpdate=true
      printed=t
   }
   return true
 }
 function show(renderer,cam,material,d,t,rain){
   if(state.x)material.uniformsNeedUpdate=true
   hide()
   if(!attend(t,rain,d))return
   state.x=Math.min(1,damp*2.3)
   state.y=1/side
   const projection=cam.projectionMatrix.elements
   u.paneAxis.value.set(.5*projection[0],.5*projection[5])
   const image=d<4.4?copy.read(renderer):null
   if(image){
     u.paneCopy.value=image.texture
     state.z=1/image.width;state.w=1/image.height
   }else{
     u.paneCopy.value=null
     copy.dispose()
   }
   material.uniformsNeedUpdate=true
 }
 // Exterior car panels only need the normals, never transmission.
 function reflect(t,rain,d){
   hide()
   if(attend(t,rain,d)){
     state.x=Math.min(1,damp*2.3)
     state.y=1/side
   }
 }
 return {show,hide,release,reflect,summary:()=>film?.budget()}
}
