// Go through movement and foot contact, including queued impacts
// between draws and time before the render callback sees the step.
import {shoreline} from '../../src/works/bounds.js'
import {strict as assert} from 'node:assert'
export async function audit(page){
 const result=await page.evaluate(({x,z})=>{
   const {keys,p,move,landAt,frame,settings,scene,renderer}=check
   const {litter}=scene.userData.pumphouse,gl=renderer.getContext()
   let stamp
   scene.traverse(o=>{if(o.material?.uniforms?.leafCast)stamp=o.material.uniforms})
   const bound=stamp?.leafCast?.value===litter.shade.image&&stamp?.driftBox?.value===litter.shade.bounds
   const contacts=[],frames=[],start=Math.max(p.now+1.2,73.27)
   const at=[...litter.rows].map(({x,z})=>[x,z])
   const before={...litter.stats}
   keys.clear();landAt(x+4.681,z+19.962,0,0)
   p.now=start;p.yaw=0;p.pitch=-1.082
   Object.assign(settings,{scale:.667,cycle:0,hour:16.08,weather:0,fov:75})
   function render(){
     const t=performance.now()
     frame(t,undefined,p.now)
     gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4))
     const error=gl.getError()
     const height=Math.max(0,...litter.rows.map(p=>p.y))
     const shift=litter.rows.map((p,i)=>Math.hypot(p.x-at[i][0],p.z-at[i][1]))
     frames.push({t:p.now,dt:performance.now()-t,error,x:p.x-x,z:p.z-z,
       active:litter.active.size,height,moved:shift.filter(d=>d>.002).length,
       largest:Math.max(...shift),version:litter.shade.image.version,...litter.stats})
   }
   render()
   keys.add('KeyW')
   let last=null,hit=null
   for(let j=0;j<290;j++){
     move(1/120)
     const e=p.contactStep
     if(e&&e.serial!==last&&e.time>=start&&e.time<=p.now){
       last=e.serial
       contacts.push({wet:e.wet,x:e.x-x,z:e.z-z,time:e.time,type:e.groundType})
       if(Math.abs(e.z-z-18.589)<.42)hit=e.time
     }
     if(frames.length===1&&hit!==null&&p.now>hit+.09)render()
     if(p.z-z<17.64)break
   }
   keys.clear()
   if(frames.length===1)render()
   for(let j=0;j<190;j++)move(1/120)
   render()
   const types=[gl.SAMPLER_2D,gl.SAMPLER_2D_ARRAY,gl.SAMPLER_3D,gl.SAMPLER_2D_SHADOW,gl.SAMPLER_CUBE]
   const samplers=[]
   for(const a of renderer.info.programs){
      const n=gl.getProgramParameter(a.program,gl.ACTIVE_UNIFORMS),names=[]
      for(let i=0;i<n;i++){
         const q=gl.getActiveUniform(a.program,i)
         if(types.includes(q.type))names.push(q.name)
      }
      if(names.includes('leafCast')||names.includes('nurseryBook'))samplers.push(names)
   }
   return {contacts,frames,before,bound,total:litter.rows.length,lost:gl.isContextLost(),samplers}
 },shoreline)
 const {frames,lost,before,samplers}=result
 console.log(JSON.stringify(result))
 assert(!lost&&frames.every(f=>!f.error))
 assert(result.bound,'Missing leaf shadow texture on the active floor material')
 assert(samplers.some(a=>a.includes('leafCast'))&&samplers.some(a=>a.includes('nurseryBook')))
 assert(frames[1].events>before.events&&frames[1].hit>before.hit)
 assert(frames[1].active>0&&frames[1].height>.001)
 assert(frames[2].active===0&&frames[2].moved>0)
 return {...result,summary:{total:result.total,hit:frames[2].hit-before.hit,height:frames[1].height,shift:frames[2].largest}}
}
