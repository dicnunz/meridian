import * as T from 'three'
import {poolSurvey} from './seepage.js'
import {RippleField,pulses} from './filmFlow.js'

export async function wetStone(url,level=0){
 const {width,height,resolution}=poolSurvey
 const image=new Image()
 image.src=url('cistern.webp')
 await image.decode()
 if(image.width!==width||image.height!==height)throw Error('Check settling bed dimensions')
 const canvas=document.createElement('canvas')
 canvas.width=width;canvas.height=height
 const ctx=canvas.getContext('2d',{alpha:false})
 ctx.drawImage(image,0,0)
 image.removeAttribute('src')
 const data=new Uint8Array(ctx.getImageData(0,0,width,height).data.buffer)
 const film=new RippleField(data,[288,224,160][level])
 const bed=new T.DataTexture(data,width,height)
 bed.generateMipmaps=true
 bed.magFilter=T.LinearFilter
 bed.minFilter=T.LinearMipmapLinearFilter
 bed.needsUpdate=true
 const waves=new T.DataTexture(film.slope,film.size,film.size)
 waves.minFilter=waves.magFilter=T.LinearFilter
 waves.needsUpdate=true
 const box=new T.Vector4(0,0,0,0)
 const focus=Array.from({length:12},()=>new T.Vector4())
 const bounds=new T.Vector4()
 let instant=0,n=0
 const crest=(x,z,age,force)=>{
   if(n===12||age<=0||age>.821)return
   focus[n++].set(x,z,age,force)
   const r=.106+.438*age
   bounds.x=Math.min(bounds.x,x-r)
   bounds.y=Math.min(bounds.y,z-r)
   bounds.z=Math.max(bounds.z,x+r)
   bounds.w=Math.max(bounds.w,z+r)
 }
 const impact=(drop,time)=>crest(drop.x,drop.z,instant-time,Math.min(1,.239*drop.vt*drop.fall)*drop.radius*249)
 const uniforms={capillary:{value:focus},capillaryCount:{value:0},capillaryBox:{value:bounds},
   millPond:{value:bed},displacementField:{value:waves},waterWindow:{value:box}}
 function update(eye,t,weather,study=false){
   instant=t;n=0;uniforms.capillaryCount.value=0
   bounds.set(1e5,1e5,-1e5,-1e5)
   const prev=film.revision
   if(eye.y>8.74||!film.update(eye.x,eye.z,t,weather,study)){box.z=0;return}
   box.set((film.left-width*.5)/resolution,(film.top-height*.5)/resolution,resolution/film.size,film.mix)
   for(const {x,z,s,c,t:time,side,power,speed} of film.kicks){
      crest(x-s*.083+.011*side*c,z+c*.083+.011*side*s,t-time,1.592*power)
      crest(x+s*.058-.007*side*c,z-c*.058-.007*side*s,t-time-Math.min(.092,.269/(3+speed)),2.312*power)
   }
   for(const d of film.nearby)pulses(d,t-.821,t,impact)
   uniforms.capillaryCount.value=n
   if(prev!==film.revision)waves.needsUpdate=true
 }
 return {film,uniforms,update}
}
